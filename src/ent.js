// -----------------------------------------------------------------------------
// Client of the ONE / Open Digital Education platform (Edifice "ENT").
//
// Cloud only: the parent signs in with the same login and password as on the
// school portal, the session cookie is kept in memory (the container rootfs is
// read-only and nothing secret may be written or logged).
//
// The endpoints below are the ones of the platform's web applications
// (conversation, cahier de liaison / schoolbook, agenda / calendar). They are
// grouped in ENDPOINTS and every response is parsed defensively: a platform
// that renames a field degrades one counter instead of breaking the refresh.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'ent' });

export const ENDPOINTS = {
  login: '/auth/login',
  unreadMessages: '/conversation/count/INBOX?unread=true',
  schoolbook: '/schoolbook/list/0/20',
  events: (startIso, endIso) =>
    `/calendar/events?start=${encodeURIComponent(startIso)}&end=${encodeURIComponent(endIso)}`,
};

const REQUEST_TIMEOUT_MS = 15_000;

export class EntAuthError extends Error {}

/**
 * Validate and normalize the platform URL typed by the user: https only, no
 * path, no trailing slash. Throws a readable error otherwise.
 */
export function normalizeBaseUrl(raw) {
  let url;
  try {
    url = new URL(String(raw ?? '').trim());
  } catch {
    throw new Error('The platform address is missing or invalid.');
  }
  if (url.protocol !== 'https:') {
    throw new Error('The platform address must start with https://.');
  }
  return url.origin;
}

// Keep only "name=value" of each Set-Cookie header.
function cookiesFrom(response) {
  const headers =
    typeof response.headers.getSetCookie === 'function'
      ? response.headers.getSetCookie()
      : [response.headers.get('set-cookie')].filter(Boolean);
  return headers.map((header) => header.split(';')[0]);
}

/**
 * Create a client. `fetchImpl` is injectable so the tests never use the network.
 */
export function createEntClient({ baseUrl, login, password, fetchImpl = fetch }) {
  const origin = normalizeBaseUrl(baseUrl);
  let cookie = '';

  async function request(path, options = {}) {
    const response = await fetchImpl(origin + path, {
      redirect: 'manual',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      ...options,
      headers: {
        Accept: 'application/json',
        ...(cookie ? { Cookie: cookie } : {}),
        ...options.headers,
      },
    });
    return response;
  }

  async function signIn() {
    if (!login || !password) {
      throw new EntAuthError('Login and password are required.');
    }
    const response = await request(ENDPOINTS.login, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ email: login, password, callback: '' }).toString(),
    });
    const cookies = cookiesFrom(response);
    // The platform answers a redirect with the session cookie on success, and
    // an error page without it on a bad password.
    if (response.status >= 500) {
      throw new Error(`ENT HTTP ${response.status}`);
    }
    if (!cookies.some((c) => c.startsWith('oneSessionId='))) {
      throw new EntAuthError('Login refused by the platform.');
    }
    cookie = cookies.join('; ');
  }

  async function getJson(path) {
    let response = await request(path);
    if (response.status === 401 || response.status === 302 || response.status === 403) {
      // Expired session: sign in once more, then retry.
      await signIn();
      response = await request(path);
    }
    if (!response.ok) {
      throw new Error(`ENT HTTP ${response.status} on ${path.split('?')[0]}`);
    }
    return response.json();
  }

  return {
    signIn,
    async fetchSummary(now = new Date()) {
      if (!cookie) {
        await signIn();
      }
      const start = new Date(now);
      start.setHours(0, 0, 0, 0);
      const end = new Date(start);
      end.setDate(end.getDate() + 7);
      // Each source is optional: a school may not enable every application.
      const [messages, words, events] = await Promise.all([
        getJson(ENDPOINTS.unreadMessages).catch(skip('conversation')),
        getJson(ENDPOINTS.schoolbook).catch(skip('schoolbook')),
        getJson(ENDPOINTS.events(start.toISOString(), end.toISOString())).catch(skip('agenda')),
      ]);
      return summarize({ messages, words, events }, now);
    },
  };
}

function skip(name) {
  return (err) => {
    if (err instanceof EntAuthError) {
      throw err;
    }
    logger.warn(`${name} unavailable: ${err.message}`);
    return null;
  };
}

const asList = (value) => (Array.isArray(value) ? value : (value?.results ?? []));

export function normalizeWord(raw) {
  return {
    id: String(raw.id ?? raw._id ?? `${raw.title}-${raw.date}`),
    title: String(raw.title ?? raw.name ?? '').trim(),
    author: String(raw.ownerName ?? raw.owner?.displayName ?? raw.sender ?? '').trim(),
    date: String(raw.modified ?? raw.created ?? raw.date ?? ''),
    // The parent has not acknowledged the word yet.
    unread: raw.acknowledged === false || raw.read === false || raw.ack === false,
  };
}

export function normalizeEvent(raw) {
  return {
    id: String(raw.id ?? raw._id ?? `${raw.title}-${raw.startMoment ?? raw.start}`),
    title: String(raw.title ?? '').trim(),
    start: String(raw.startMoment ?? raw.start ?? ''),
    end: String(raw.endMoment ?? raw.end ?? ''),
  };
}

const sameDay = (a, b) => a.toDateString() === b.toDateString();

/**
 * Reduce the raw responses to what the integration publishes.
 */
export function summarize({ messages, words, events }, now = new Date()) {
  const wordList = asList(words).map(normalizeWord);
  const upcoming = asList(events)
    .map(normalizeEvent)
    .filter(
      (e) => e.title && !Number.isNaN(Date.parse(e.start)) && new Date(e.end || e.start) >= now,
    )
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  return {
    unreadMessages: Math.max(0, Math.trunc(Number(messages?.count ?? 0)) || 0),
    words: wordList,
    unreadWords: wordList.filter((w) => w.unread).length,
    eventsToday: upcoming.filter((e) => sameDay(new Date(e.start), now)).length,
    upcoming,
    nextEvent: upcoming[0] ?? null,
  };
}
