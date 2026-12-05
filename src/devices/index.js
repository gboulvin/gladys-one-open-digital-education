// Registry of the device blueprints (one file per device type).
import { entAccount } from './ent.js';

export const DEVICE_BLUEPRINTS = [entAccount];

export function buildDiscoveredDevices(gladys, config) {
  return DEVICE_BLUEPRINTS.map((bp) => bp.buildDevice(gladys, config));
}
