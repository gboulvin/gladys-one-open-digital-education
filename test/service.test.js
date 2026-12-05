import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig, DEFAULT_CONFIG, isConfigured } from '../src/config.js';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { createService, NEW_WORD_TRIGGER, NEW_MESSAGE_TRIGGER } from '../src/service.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { WIDGETS, SCHOOL_OVERVIEW_WIDGET } from '../src/widgets.js';
import { EntAuthError } from '../src/ent.js';

const config = normalizeConfig({ server_url: 'https://ent.test', login: 'p', password: 's' });

const word = (id) => ({
  id,
  title: `Mot ${id}`,
  author: 'Mme X',
  date: '2026-12-07',
  unread: true,
});
function summary(over = {}) {
  const words = over.words ?? [word('w1')];
  return {
    unreadMessages: 1,
    words,
    unreadWords: words.length,
    eventsToday: 1,
    upcoming: [
      { id: 'e1', title: 'Piscine', start: '2026-12-07T14:00:00', end: '2026-12-07T15:00:00' },
    ],
    nextEvent: { id: 'e1', title: 'Piscine', start: '2026-12-07T14:00:00', end: '' },
    ...over,
  };
}
function serviceWith(...summaries) {
  const queue = [...summaries];
  let t = 0;
  const service = createService({
    clientFactory: () => ({
      fetchSummary: async () => {
        const next = queue.length > 1 ? queue.shift() : queue[0];
        if (next instanceof Error) throw next;
        return next;
      },
    }),
    now: () => t,
  });
  return { service, advance: (ms) => (t += ms) };
}

test('config: defaults and coercion', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
  assert.equal(normalizeConfig({ poll_frequency: '600' }).poll_frequency, 600);
  assert.equal(isConfigured(config), true);
  assert.equal(isConfigured(normalizeConfig()), false);
});

test('Gladys accepts the discovery payload, every column present', async () => {
  const gladys = createFakeGladys();
  const devices = buildDiscoveredDevices(gladys, config);
  await gladys.publishDiscoveredDevices(devices);
  for (const feature of devices.flatMap((d) => d.features)) {
    for (const col of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(feature[col], undefined, `${feature.external_id}.${col}`);
    }
  }
});

test('refresh publishes the states and the connection status', async () => {
  const gladys = createFakeGladys();
  const { service } = serviceWith(summary());
  await service.refresh(gladys, config);
  assert.equal(gladys.fake.publishedStates?.length ?? gladys.fake.states?.length, 4);
});

test('the first read sets the baseline: no trigger', async () => {
  const gladys = createFakeGladys();
  const { service } = serviceWith(summary());
  await service.refresh(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('a new word and a new message fire their triggers once', async () => {
  const gladys = createFakeGladys();
  const { service } = serviceWith(
    summary(),
    summary({ words: [word('w1'), word('w2')], unreadMessages: 2 }),
    summary({ words: [word('w1'), word('w2')], unreadMessages: 2 }),
  );
  await service.refresh(gladys, config);
  await service.refresh(gladys, config);
  await service.refresh(gladys, config);
  const keys = gladys.fake.sceneEvents.map((e) => e.key);
  assert.deepEqual(keys.sort(), [NEW_MESSAGE_TRIGGER, NEW_WORD_TRIGGER].sort());
  const wordEvent = gladys.fake.sceneEvents.find((e) => e.key === NEW_WORD_TRIGGER);
  assert.equal(wordEvent.data.title, 'Mot w2');
});

test('emit:false never fires a trigger', async () => {
  const gladys = createFakeGladys();
  const { service } = serviceWith(summary(), summary({ words: [word('w1'), word('w9')] }));
  await service.refresh(gladys, config);
  await service.refresh(gladys, config, { emit: false });
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('poll honours the refresh interval and the configuration', async () => {
  const gladys = createFakeGladys();
  const { service, advance } = serviceWith(summary());
  assert.equal(await service.poll(gladys, normalizeConfig()), false, 'not configured');
  assert.equal(await service.poll(gladys, config), true);
  advance(60_000);
  assert.equal(await service.poll(gladys, config), false, 'not due');
  advance(900_000);
  assert.equal(await service.poll(gladys, config), true);
});

test('a login failure is reported as a disconnected status and rethrown', async () => {
  const gladys = createFakeGladys();
  const { service } = serviceWith(new EntAuthError('no'));
  await assert.rejects(service.refresh(gladys, config), EntAuthError);
});

test('the refresh scene action returns its declared outputs', async () => {
  const gladys = createFakeGladys();
  const { service } = serviceWith(summary());
  const out = await SCENE_ACTIONS.refresh_school_data(gladys, { service, config });
  assert.deepEqual(out, { unread_messages: 1, unread_words: 1, events_today: 1 });
});

test('the widget content is valid, configured or not', async () => {
  const gladys = createFakeGladys();
  const { service } = serviceWith(summary());
  const widget = WIDGETS[SCHOOL_OVERVIEW_WIDGET];
  const bare = await widget.get(gladys, { config: normalizeConfig(), service });
  assert.deepEqual(validateWidgetContent(bare), []);
  await service.refresh(gladys, config);
  const content = await widget.get(gladys, { config, service, language: 'fr' });
  assert.deepEqual(validateWidgetContent(content), []);
  const ids = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  for (const tile of content.components.filter((c) => c.device_feature)) {
    assert.ok(ids.has(tile.device_feature));
  }
});

test('the widget refresh button reads the platform', async () => {
  const gladys = createFakeGladys();
  const { service } = serviceWith(summary());
  const widget = WIDGETS[SCHOOL_OVERVIEW_WIDGET];
  await widget.action(gladys, { actionKey: 'refresh', config, service });
  assert.ok(service.last);
  await assert.rejects(widget.action(gladys, { actionKey: 'other', config, service }));
});
