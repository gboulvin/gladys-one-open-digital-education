// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration. SDK wiring only: handlers are
// registered BEFORE connect(); the work lives in src/.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig, isConfigured } from './src/config.js';
import { buildDiscoveredDevices } from './src/devices/index.js';
import { entAccount } from './src/devices/ent.js';
import { createService, NOT_CONFIGURED } from './src/service.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS } from './src/widgets.js';

const gladys = new GladysIntegration();
const service = createService();
let config = normalizeConfig();

gladys.onScanRequest(async () => {
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
});

// Read-only device: no onSetValue handler.
gladys.onPoll(async (device) => {
  if (device.external_id !== entAccount.deviceExternalId(gladys)) {
    return;
  }
  if (!(await service.poll(gladys, config))) {
    logger.debug('onPoll skipped (not due or not configured)');
  }
});

// Manifest action: the "Test the connection" button of the Configuration screen.
gladys.onAction('test_connection', async () => {
  if (!isConfigured(config)) {
    return NOT_CONFIGURED;
  }
  const summary = await service.refresh(gladys, config, { emit: false });
  return {
    en: `Connection OK: ${summary.unreadMessages} unread message(s), ${summary.unreadWords} unread word(s).`,
    fr: `Connexion OK : ${summary.unreadMessages} message(s) non lu(s), ${summary.unreadWords} mot(s) non lu(s).`,
    de: `Verbindung OK: ${summary.unreadMessages} ungelesene Nachricht(en), ${summary.unreadWords} ungelesene Mitteilung(en).`,
    es: `Conexión OK: ${summary.unreadMessages} mensaje(s) sin leer, ${summary.unreadWords} aviso(s) sin leer.`,
  };
});

for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, () => handler(gladys, { service, config }));
}

for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config, service }));
  gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, config, service }),
  );
}

gladys.onConfigUpdated(async (newConfig) => {
  config = normalizeConfig(newConfig);
  service.reset();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  if (isConfigured(config)) {
    await service.refresh(gladys, config, { emit: false }).catch((err) => {
      logger.error('Refresh after config update failed', err.message);
    });
  }
});

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
    if (isConfigured(config)) {
      // First read: sets the baseline of the scene triggers.
      await service.refresh(gladys, config).catch((err) => {
        logger.error('First read failed', err.message);
      });
    } else {
      await gladys.setConnectionStatus(false, NOT_CONFIGURED);
    }
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the ONE / Open Digital Education integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
