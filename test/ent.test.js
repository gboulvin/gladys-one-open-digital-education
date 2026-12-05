import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEntClient, normalizeBaseUrl, summarize, EntAuthError } from '../src/ent.js';

const NOW = new Date('2026-12-07T09:00:00');

function fakeFetch({ loginOk = true, routes = {} } = {}) {
  const calls = [];
  const impl = async (url, options = {}) => {
    calls.push({ url, options });
    const path = url.replace('https://ent.test', '');
    if (path === '/auth/login') {
      return new Response('', {
        status: 302,
        headers: loginOk ? { 'set-cookie': 'oneSessionId=abc; Path=/; HttpOnly' } : {},
      });
    }
    const key = Object.keys(routes).find((k) => path.startsWith(k));
    if (!key) return new Response('nope', { status: 404 });
    return Response.json(routes[key]);
  };
  impl.calls = calls;
  return impl;
}

const routes = {
  '/conversation/count': { count: 3 },
  '/schoolbook/list': [
    { id: 'w1', title: 'Sortie', ownerName: 'Mme Dupont', acknowledged: false },
    { id: 'w2', title: 'Vieux mot', acknowledged: true },
  ],
  '/calendar/events': [
    {
      id: 'e2',
      title: 'Réunion',
      startMoment: '2026-12-08T18:00:00',
      endMoment: '2026-12-08T19:00:00',
    },
    {
      id: 'e1',
      title: 'Piscine',
      startMoment: '2026-12-07T14:00:00',
      endMoment: '2026-12-07T15:00:00',
    },
    {
      id: 'e0',
      title: 'Passé',
      startMoment: '2026-12-07T07:00:00',
      endMoment: '2026-12-07T08:00:00',
    },
  ],
};

test('normalizeBaseUrl accepts https only and keeps the origin', () => {
  assert.equal(normalizeBaseUrl(' https://ent.test/some/path '), 'https://ent.test');
  assert.throws(() => normalizeBaseUrl('http://ent.test'));
  assert.throws(() => normalizeBaseUrl(''));
});

test('summarize counts and sorts', () => {
  const s = summarize(
    {
      messages: routes['/conversation/count'],
      words: routes['/schoolbook/list'],
      events: routes['/calendar/events'],
    },
    NOW,
  );
  assert.equal(s.unreadMessages, 3);
  assert.equal(s.unreadWords, 1);
  assert.equal(s.eventsToday, 1, 'past events do not count');
  assert.equal(s.nextEvent.title, 'Piscine');
});

test('summarize survives empty and malformed responses', () => {
  const s = summarize({ messages: null, words: null, events: { nope: 1 } }, NOW);
  assert.equal(s.unreadMessages, 0);
  assert.equal(s.nextEvent, null);
});

test('the client signs in, sends the session cookie and summarizes', async () => {
  const fetchImpl = fakeFetch({ routes });
  const client = createEntClient({
    baseUrl: 'https://ent.test',
    login: 'p',
    password: 's',
    fetchImpl,
  });
  const s = await client.fetchSummary(NOW);
  assert.equal(s.unreadMessages, 3);
  const api = fetchImpl.calls.filter((c) => !c.url.endsWith('/auth/login'));
  assert.ok(api.length === 3 && api.every((c) => c.options.headers.Cookie === 'oneSessionId=abc'));
});

test('a refused login is an EntAuthError', async () => {
  const client = createEntClient({
    baseUrl: 'https://ent.test',
    login: 'p',
    password: 'bad',
    fetchImpl: fakeFetch({ loginOk: false, routes }),
  });
  await assert.rejects(client.fetchSummary(NOW), EntAuthError);
});

test('an application the school does not enable only zeroes its counter', async () => {
  const client = createEntClient({
    baseUrl: 'https://ent.test',
    login: 'p',
    password: 's',
    fetchImpl: fakeFetch({ routes: { '/conversation/count': { count: 2 } } }),
  });
  const s = await client.fetchSummary(NOW);
  assert.equal(s.unreadMessages, 2);
  assert.equal(s.unreadWords, 0);
});
