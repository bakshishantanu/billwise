import { describe, expect, it } from 'vitest';
import { classifyShipmentLines } from '../../../src/modules/shipments/domain/classifyShipmentLines.js';

/** @typedef {import('../../../src/modules/shipments/domain/classifyShipmentLines.js').ParsedShipmentLine} ParsedShipmentLine */

/** The PO lines Billwise knows about in these tests. */
const KNOWN = new Set(['PO-7003|10', 'PO-7003|20', 'PO-7001|1']);
/**
 * @param {string} poNumber
 * @param {number} poLine
 */
const isKnownPoLine = (poNumber, poLine) => KNOWN.has(`${poNumber}|${poLine}`);

/**
 * PO-7003/10 MON-24 ×12 on tracking AD4410287, shipped 2026-11-30.
 * @param {string} id
 * @param {Partial<ParsedShipmentLine>} [overrides]
 * @returns {ParsedShipmentLine}
 */
function shipped(id, overrides = {}) {
  return {
    id,
    rowNumber: 2,
    supplier: 'ARAVALI',
    tracking: 'AD4410287',
    poNumber: 'PO-7003',
    poLine: 10,
    partShipped: 'MON-24',
    qty: 12,
    uom: 'EA',
    shipDate: '2026-11-30',
    ...overrides,
  };
}

/** @param {Partial<Parameters<typeof classifyShipmentLines>[0]>} input */
const classify = (input) =>
  classifyShipmentLines({ fileDate: '2026-12-01', partPrefix: '', lines: [], previous: [], isKnownPoLine, ...input });

describe('classifyShipmentLines', () => {
  it('counts a new line on a known PO line and normalises its part', () => {
    const [line] = classify({ partPrefix: 'VG-', lines: [shipped('a', { partShipped: 'VG-MON-24' })] });
    expect(line).toMatchObject({
      id: 'a',
      matchStatus: 'matched',
      counted: true,
      duplicateOf: null,
      normalisedPart: 'MON-24',
      dedupeKey: 'ARAVALI|AD4410287|PO-7003|10|VG-MON-24|12|2026-11-30',
      duplicateWarning: false,
    });
  });

  it('marks a line on an unknown PO line unmatched and does not count it', () => {
    const [line] = classify({ lines: [shipped('a', { poNumber: 'PO-7999', poLine: 1 })] });
    expect(line).toMatchObject({ matchStatus: 'unmatched', counted: false, duplicateOf: null });
  });

  it('ignores an outage resend of a line counted in an earlier file, and raises the warning sign', () => {
    const [line] = classify({
      fileDate: '2026-12-04',
      lines: [shipped('resend', { shipmentId: 'ARV-30491' })],
      previous: [shipped('original', { shipmentId: 'ARV-30415' })],
    });
    expect(line).toMatchObject({ counted: false, duplicateOf: 'original', duplicateWarning: true });
  });

  it('ignores a repeat of a line earlier in the same file', () => {
    const lines = classify({ lines: [shipped('first'), shipped('second', { rowNumber: 3 })] });
    expect(lines.map(({ counted, duplicateOf }) => ({ counted, duplicateOf }))).toEqual([
      { counted: true, duplicateOf: null },
      { counted: false, duplicateOf: 'first' },
    ]);
  });

  it('counts two different boxes on one tracking number', () => {
    const lines = classify({
      lines: [
        shipped('box1', { poNumber: 'PO-7001', poLine: 1, partShipped: 'CHR-14', qty: 24 }),
        shipped('box2', { poNumber: 'PO-7001', poLine: 1, partShipped: 'CHR-14', qty: 16 }),
      ],
    });
    expect(lines.map((line) => line.counted)).toEqual([true, true]);
    expect(lines.map((line) => line.duplicateWarning)).toEqual([false, false]);
  });

  it('raises no warning when the ship date is not before the file date', () => {
    const [line] = classify({
      fileDate: '2026-11-30',
      lines: [shipped('new', { qty: 3 })],
      previous: [shipped('original')],
    });
    expect(line).toMatchObject({ counted: true, duplicateWarning: false });
  });

  it('raises the warning for a new quantity on a tracking number seen in an earlier file', () => {
    const [line] = classify({ fileDate: '2026-12-04', lines: [shipped('odd', { qty: 5 })], previous: [shipped('original')] });
    expect(line).toMatchObject({ counted: true, duplicateWarning: true });
  });

  it('does not treat an unmatched earlier line as an original', () => {
    const unknown = { poNumber: 'PO-7999', poLine: 1 };
    const [, second] = classify({ lines: [shipped('a', unknown), shipped('b', unknown)] });
    expect(second).toMatchObject({ matchStatus: 'unmatched', duplicateOf: null });
  });

  it('leaves its inputs unchanged', () => {
    const previous = [shipped('original')];
    const lines = [shipped('resend')];
    classify({ fileDate: '2026-12-04', lines, previous });
    expect(previous).toEqual([shipped('original')]);
    expect(lines).toEqual([shipped('resend')]);
  });
});
