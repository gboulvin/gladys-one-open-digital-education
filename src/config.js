// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. This module provides the defaults and normalizes the object
// received from the SDK, so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values of the manifest.
export const DEFAULT_CONFIG = {
  server_url: '',
  login: '',
  password: '',
  // Seconds between two reads of the platform. Gladys polls at most once a
  // minute: slower intervals are applied by skipping polls (see service.js).
  poll_frequency: 900,
};

export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    server_url: String(raw.server_url ?? '').trim(),
    login: String(raw.login ?? '').trim(),
    password: String(raw.password ?? ''),
    poll_frequency: Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency),
  };
}

export const isConfigured = (config) =>
  Boolean(config.server_url && config.login && config.password);
