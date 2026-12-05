// -----------------------------------------------------------------------------
// Device: the school portal of the family. One device, four read-only features
// refreshed by polling: unread messages, unread liaison words, today's events
// and the next agenda event (text).
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

const DEVICE_TYPE = 'ent-account';
// One portal account per integration: the id never changes, even when the user
// edits the login or the platform address.
const PLATFORM_DEVICE_ID = 'family';

export const FEATURE = {
  UNREAD_MESSAGES: 'unread-messages',
  UNREAD_WORDS: 'unread-words',
  EVENTS_TODAY: 'events-today',
  NEXT_EVENT: 'next-event',
};

const counter = (ids, key, name) => ({
  name,
  external_id: ids.feature(key),
  category: DEVICE_FEATURE_CATEGORIES.COUNTER_SENSOR,
  type: DEVICE_FEATURE_TYPES.SENSOR.INTEGER,
  min: 0,
  max: 1000,
  read_only: true,
  has_feedback: false,
  keep_history: true,
});

export const entAccount = {
  key: DEVICE_TYPE,

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  featureExternalId(gladys, key) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).feature(key);
  },

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    return {
      name: 'ONE school portal',
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        counter(ids, FEATURE.UNREAD_MESSAGES, 'Unread messages'),
        counter(ids, FEATURE.UNREAD_WORDS, 'Unread liaison words'),
        counter(ids, FEATURE.EVENTS_TODAY, 'Events today'),
        {
          name: 'Next event',
          external_id: ids.feature(FEATURE.NEXT_EVENT),
          category: DEVICE_FEATURE_CATEGORIES.TEXT,
          type: DEVICE_FEATURE_TYPES.TEXT.TEXT,
          min: 0,
          max: 0,
          read_only: true,
          has_feedback: false,
        },
      ],
    };
  },

  /** States to publish for a summary (see src/ent.js). */
  buildStates(gladys, summary) {
    const id = (key) => entAccount.featureExternalId(gladys, key);
    const states = [
      { device_feature_external_id: id(FEATURE.UNREAD_MESSAGES), state: summary.unreadMessages },
      { device_feature_external_id: id(FEATURE.UNREAD_WORDS), state: summary.unreadWords },
      { device_feature_external_id: id(FEATURE.EVENTS_TODAY), state: summary.eventsToday },
    ];
    if (summary.nextEvent) {
      // A text feature takes `text`, not `state`; title only, trimmed.
      states.push({
        device_feature_external_id: id(FEATURE.NEXT_EVENT),
        text: summary.nextEvent.title.slice(0, 100),
      });
    }
    return states;
  },
};
