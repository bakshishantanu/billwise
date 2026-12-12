import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startImportApp } from '../support/importHarness.js';
import { loadSeedScenario } from '../support/seedScenario.js';

const SEED_FILES = [
  'seed/aravali_2026-12-01.csv',
  'seed/vega_2026-12-02.csv',
  'seed/aravali_2026-12-04.csv',
  'seed/aravali_2026-12-07.csv',
  'seed/vega_2026-12-08.csv',
];

/** @param {{ shipmentId?: string, dedupeKey: string, normalisedPart: string, uom: string }} line */
const identity = (line) => [line.shipmentId, line.dedupeKey, line.normalisedPart, line.uom].join(' ');

describe('seed parity', () => {
  /** @type {Awaited<ReturnType<typeof startImportApp>>} */
  let api;

  beforeAll(async () => {
    api = await startImportApp('seed-parity');
    await api.reset();
  });
  afterAll(() => api.connection.close());

  it('counts the same shipment lines as the seed loader the engine tests use', async () => {
    await api.upload(...SEED_FILES);

    const imported = (await api.shipmentLines()).filter((line) => line.matchStatus === 'matched' && !line.duplicateOf);
    expect(imported).toHaveLength(19);
    expect(imported.map(identity).toSorted()).toEqual(loadSeedScenario().counted.map(identity).toSorted());
  });
});
