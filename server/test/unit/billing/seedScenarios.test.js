import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { computeOrderBillability, formatInr } from '../../../src/modules/billing/domain/index.js';
import { DATA_DIR } from '../../../seed/seedFiles.js';
import { GOLDEN_FIGURES } from '../../support/goldenFigures.js';
import { loadSeedScenario } from '../../support/seedScenario.js';

/**
 * The engine and the data/seed files must agree with design §9 before any
 * database is involved. (The golden test later repeats this through the real
 * import pipeline and a memory replica set.)
 */

/** @param {ReturnType<typeof loadSeedScenario>} scenario */
const computeAll = (scenario) =>
  new Map(scenario.soNumbers.map((so) => [so, computeOrderBillability(scenario.inputsFor(so))]));

describe('seed scenarios (design §9)', () => {
  const scenario = loadSeedScenario();
  const results = computeAll(scenario);

  it('loads the 11 sales orders', () => {
    expect(scenario.soNumbers).toEqual(Object.keys(GOLDEN_FIGURES));
  });

  it('finds exactly one duplicate: the outage resend of tracking AD4410287', () => {
    expect(scenario.duplicates).toEqual([
      { id: 'aravali_2026-12-04.csv#3', shipmentId: 'ARV-30491', duplicateOf: 'aravali_2026-12-01.csv#4' },
    ]);
    expect(scenario.unmatched).toEqual([]);
  });

  it.each(Object.entries(GOLDEN_FIGURES))('%s: billable and held amounts match', (so, expected) => {
    const totals = results.get(so)?.totals;
    expect({ billable: totals?.billablePaise, held: totals?.heldByReason }).toEqual(expected);
  });

  it('totals ₹17,41,806.00 billable', () => {
    const total = [...results.values()].reduce((sum, result) => sum + result.totals.billablePaise, 0);
    expect(formatInr(total)).toBe('₹17,41,806.00');
  });

  it('shows each planted scenario on the right line', () => {
    /** @param {string} so */
    const statuses = (so) => results.get(so)?.lines.map((line) => line.status);
    expect(statuses('SO-5001')).toEqual(['HELD_CUSTOMER_POLICY', 'NOT_SHIPPED']);
    expect(statuses('SO-5004')).toEqual(['BILLABLE', 'CANCELLED_BUT_SHIPPED']);
    expect(statuses('SO-5009')).toEqual(['NOT_SHIPPED']);
    expect(statuses('SO-5010')).toEqual(['INVOICED']);
    expect(statuses('SO-5011')).toEqual(['SUBSTITUTION_UNAPPROVED']);
    expect(results.get('SO-5003')?.lines[0].notes).toEqual(['ordered PH-MTR, shipped approved substitute PH-MTR-B']);
    expect(results.get('SO-5005')?.lines[0].flags.map((flag) => flag.code)).toEqual(['UOM_CONVERTED']);
    expect(results.get('SO-5006')?.lines.map((line) => line.billable)).toEqual([18, 6]);
    expect(results.get('SO-5007')?.lines.map((line) => line.billable)).toEqual([4, 1]);
    expect(results.get('SO-5008')?.warnings.map((warning) => warning.code)).toEqual(['MISSING_BILLING_CONTACT']);
    expect(results.get('SO-5011')?.repStatus.label).toBe('On hold (wrong part shipped)');
  });

  it('gives Deccan the PRD §7 explanation with ₹11,77,200.00', () => {
    expect(results.get('SO-5001')?.lines[0].holds[0].explanation).toBe(
      'Deccan Institute of Science does not accept partial invoices. Line 2 (6 × USB-C dock) has not shipped yet, ' +
        'so the 40 × Chromebook 14″ already shipped are held. ' +
        '₹11,77,200.00 will become billable as one invoice once line 2 ships.',
    );
  });

  it('matches the legacy sheet total and its five planted differences', () => {
    const sheetTotal = scenario.legacySheet.reduce((sum, row) => sum + row.billablePaise, 0);
    expect(formatInr(sheetTotal)).toBe('₹16,26,606.00');
    const differences = Object.fromEntries(
      scenario.legacySheet
        .map((row) => [row.soNumber, row.billablePaise - (results.get(row.soNumber)?.totals.billablePaise ?? 0)])
        .filter(([, difference]) => difference !== 0),
    );
    expect(differences).toEqual({
      'SO-5002': 16_500_000,
      'SO-5003': -9_100_000,
      'SO-5004': 2_260_000,
      'SO-5005': -24_300_000,
      'SO-5011': 3_120_000,
    });
  });
});

describe('demo uploads (design §9)', () => {
  const demo = loadSeedScenario([
    path.join(DATA_DIR, 'demo', 'vega_2026-12-11.csv'),
    path.join(DATA_DIR, 'demo', 'aravali_2026-12-11.csv'),
  ]);
  const results = computeAll(demo);

  it('makes SO-5001 billable as one ₹11,77,200.00 invoice and the total ₹29,19,006.00', () => {
    expect(formatInr(results.get('SO-5001')?.totals.billablePaise ?? 0)).toBe('₹11,77,200.00');
    const total = [...results.values()].reduce((sum, result) => sum + result.totals.billablePaise, 0);
    expect(formatInr(total)).toBe('₹29,19,006.00');
  });

  it('plants the three warnings: unknown PO, unknown unit, over-shipment', () => {
    expect(demo.unmatched).toEqual([{ id: 'aravali_2026-12-11.csv#2', poNumber: 'PO-7999', poLine: 1 }]);
    expect(results.get('SO-5005')?.lines[1].holds.map((hold) => hold.code)).toEqual(['UNKNOWN_UOM']);
    const ups = results.get('SO-5002')?.lines.find((line) => line.soLine === 2);
    expect(ups).toMatchObject({ shipped: 12, billable: 10 });
    expect(ups?.flags.map((flag) => flag.code)).toEqual(['OVER_SHIPPED']);
  });
});
