// -----------------------------------------------------------------------------
// Refresh logic shared by the poll, the manifest action, the scene action and
// the widget: read the platform, publish the states, fire the scene triggers.
// -----------------------------------------------------------------------------

import { createLogger, DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createEntClient, EntAuthError } from './ent.js';
import { isConfigured } from './config.js';
import { entAccount } from './devices/ent.js';

const logger = createLogger({ name: 'service' });

// Scene trigger keys, as declared in the manifest. Keys are forever.
export const NEW_WORD_TRIGGER = 'new_schoolbook_word';
export const NEW_MESSAGE_TRIGGER = 'new_message';
export const SCENE_TRIGGER_KEYS = [NEW_WORD_TRIGGER, NEW_MESSAGE_TRIGGER];

// Never flood the scenes after a long outage.
const MAX_WORD_EVENTS = 5;

// Gladys' poll ticks drift by a few milliseconds.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

export const NOT_CONFIGURED = {
  en: 'Fill in the platform address, login and password first.',
  fr: "Renseignez d'abord l'adresse de la plateforme, l'identifiant et le mot de passe.",
  de: 'Tragen Sie zuerst Plattformadresse, Benutzername und Passwort ein.',
  es: 'Rellene primero la dirección de la plataforma, el usuario y la contraseña.',
};

/**
 * @param {{ clientFactory?: Function, now?: () => number }} [options]
 */
export function createService({ clientFactory = createEntClient, now = () => Date.now() } = {}) {
  let client = null;
  let clientKey = '';
  // Last summary read, for the widget.
  let last = null;
  let lastReadAt;
  // Baseline for the triggers: null until the first read, so that the words
  // already on the platform do not all fire at startup.
  let seenWordIds = null;
  let lastUnreadMessages = null;

  function clientFor(config) {
    const key = `${config.server_url}|${config.login}|${config.password}`;
    if (!client || key !== clientKey) {
      client = clientFactory({
        baseUrl: config.server_url,
        login: config.login,
        password: config.password,
      });
      clientKey = key;
    }
    return client;
  }

  async function fireTriggers(gladys, summary) {
    if (seenWordIds !== null) {
      const fresh = summary.words.filter((w) => !seenWordIds.has(w.id)).slice(0, MAX_WORD_EVENTS);
      for (const word of fresh) {
        await gladys.publishSceneEvent(NEW_WORD_TRIGGER, {
          title: word.title,
          author: word.author,
          date: word.date,
        });
      }
      if (summary.unreadMessages > lastUnreadMessages) {
        await gladys.publishSceneEvent(NEW_MESSAGE_TRIGGER, { unread: summary.unreadMessages });
      }
    }
    seenWordIds = new Set(summary.words.map((w) => w.id));
    lastUnreadMessages = summary.unreadMessages;
  }

  return {
    get last() {
      return last;
    },

    /** Forget the session and the baselines (config changed). */
    reset() {
      client = null;
      clientKey = '';
    },

    /**
     * Read the platform and publish. `emit: false` (scene action, widget
     * button) leaves the trigger baselines alone: a scene action must never
     * fire a scene event, and the next poll will still see the news.
     */
    async refresh(gladys, config, { emit = true } = {}) {
      if (!isConfigured(config)) {
        throw new Error(NOT_CONFIGURED.en);
      }
      let summary;
      try {
        summary = await clientFor(config).fetchSummary();
      } catch (err) {
        await gladys
          .setConnectionStatus(false, {
            en:
              err instanceof EntAuthError
                ? 'Login refused: check the credentials.'
                : 'The platform is unreachable.',
            fr:
              err instanceof EntAuthError
                ? 'Connexion refusée : vérifiez les identifiants.'
                : 'La plateforme est injoignable.',
            de:
              err instanceof EntAuthError
                ? 'Anmeldung abgelehnt: Zugangsdaten prüfen.'
                : 'Die Plattform ist nicht erreichbar.',
            es:
              err instanceof EntAuthError
                ? 'Acceso rechazado: compruebe las credenciales.'
                : 'La plataforma no está accesible.',
          })
          .catch(() => {});
        throw err;
      }
      last = summary;
      lastReadAt = now();
      await gladys.publishStates(entAccount.buildStates(gladys, summary));
      if (emit) {
        await fireTriggers(gladys, summary);
      }
      await gladys.setConnectionStatus(true);
      gladys.requestWidgetRefresh('school_overview');
      logger.info(
        `Read: ${summary.unreadMessages} message(s), ${summary.unreadWords} word(s), ${summary.eventsToday} event(s) today`,
      );
      return summary;
    },

    /** `onPoll` dispatcher: honours the user's refresh interval. */
    async poll(gladys, config) {
      if (!isConfigured(config)) {
        return false;
      }
      if (
        lastReadAt !== undefined &&
        now() - lastReadAt < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
      ) {
        return false;
      }
      await this.refresh(gladys, config);
      return true;
    },
  };
}
