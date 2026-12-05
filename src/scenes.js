// Scene actions. Triggers are fired by the service (src/service.js).
// A scene action never fires a scene event (it would loop through scenes).
import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  async refresh_school_data(gladys, { service, config }) {
    logger.info('Scene action refresh_school_data');
    const summary = await service.refresh(gladys, config, { emit: false });
    return {
      unread_messages: summary.unreadMessages,
      unread_words: summary.unreadWords,
      events_today: summary.eventsToday,
    };
  },
};
