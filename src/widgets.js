// Dashboard widget: the school overview (live counters, next events, refresh).
import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { entAccount, FEATURE } from './devices/ent.js';
import { isConfigured } from './config.js';
import { NOT_CONFIGURED } from './service.js';

const logger = createLogger({ name: 'widgets' });

export const SCHOOL_OVERVIEW_WIDGET = 'school_overview';
const REFRESH_ACTION = 'refresh';
const MAX_EVENTS = 3;

const timeOf = (iso, language) =>
  new Date(iso).toLocaleString(language, {
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: process.env.TZ || undefined,
  });

export const WIDGETS = {
  [SCHOOL_OVERVIEW_WIDGET]: {
    async get(gladys, { config, service, language = 'en' }) {
      if (!isConfigured(config)) {
        return {
          ttl_seconds: 300,
          components: [{ type: 'text', text: NOT_CONFIGURED }],
        };
      }
      const last = service.last;
      const tile = (key, label, icon) => ({
        type: 'value',
        label,
        icon,
        device_feature: entAccount.featureExternalId(gladys, key),
      });
      const components = [
        tile(
          FEATURE.UNREAD_MESSAGES,
          { en: 'Messages', fr: 'Messages', de: 'Nachrichten', es: 'Mensajes' },
          'mail',
        ),
        tile(
          FEATURE.UNREAD_WORDS,
          { en: 'Words', fr: 'Mots', de: 'Mitteilungen', es: 'Avisos' },
          'book-open',
        ),
        tile(
          FEATURE.EVENTS_TODAY,
          { en: 'Today', fr: "Aujourd'hui", de: 'Heute', es: 'Hoy' },
          'calendar',
        ),
      ];
      const events = (last?.upcoming ?? []).slice(0, MAX_EVENTS);
      components.push({
        type: 'status',
        items: events.length
          ? events.map((event) => ({
              label: event.title.slice(0, 40),
              icon: 'clock',
              value: timeOf(event.start, language).slice(0, 24),
              color: WIDGET_COLORS.NEUTRAL,
            }))
          : [
              {
                label: { en: 'Agenda', fr: 'Agenda', de: 'Kalender', es: 'Agenda' },
                icon: 'calendar',
                value: {
                  en: 'Nothing planned',
                  fr: 'Rien de prévu',
                  de: 'Nichts geplant',
                  es: 'Nada previsto',
                },
                color: WIDGET_COLORS.SUCCESS,
              },
            ],
      });
      components.push({
        type: 'button',
        label: { en: 'Refresh', fr: 'Actualiser', de: 'Aktualisieren', es: 'Actualizar' },
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: REFRESH_ACTION },
      });
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey, config, service }) {
      logger.info(`onWidgetAction <- ${SCHOOL_OVERVIEW_WIDGET}.${actionKey}`);
      if (actionKey === REFRESH_ACTION) {
        await service.refresh(gladys, config, { emit: false });
        return { en: 'Updated.', fr: 'Mis à jour.', de: 'Aktualisiert.', es: 'Actualizado.' };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};
