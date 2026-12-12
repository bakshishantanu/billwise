import { describe, expect, it } from 'vitest';
import { countAsOf } from '../../../src/modules/shipments/domain/countAsOf.js';

/**
 * A stored shipment line, named by its id.
 * @param {string} id
 * @param {string} fileDate
 * @param {object} [overrides]
 */
const stored = (id, fileDate, overrides = {}) => ({
  id,
  fileDate,
  matchStatus: /** @type {const} */ ('matched'),
  duplicateOf: null,
  ...overrides,
});

/**
 * What became of each line: "counted", "ignored", or the id of the line it repeats.
 * @param {ReturnType<typeof countAsOf>} lines
 */
const outcomes = (lines) =>
  Object.fromEntries(lines.map(({ id, counted, original }) => [id, counted ? 'counted' : (original?.id ?? 'ignored')]));

describe('counting shipment lines as of a day', () => {
  it('counts the repeat when the line it repeats is in a later-dated file', () => {
    const lines = [stored('late', '2026-12-09', { duplicateOf: 'first' }), stored('first', '2026-12-11')];

    expect(outcomes(countAsOf(lines, '2026-12-10'))).toEqual({ late: 'counted' });
  });

  it('counts one line of a shipment sent three times, and points the other at it', () => {
    const lines = [
      stored('second', '2026-12-08', { duplicateOf: 'first' }),
      stored('third', '2026-12-09', { duplicateOf: 'first' }),
      stored('first', '2026-12-11'),
    ];

    expect(outcomes(countAsOf(lines, '2026-12-10'))).toEqual({ second: 'counted', third: 'second' });
  });

  it('keeps the line chosen on import when it is known that day, even if a repeat has an older file date', () => {
    const lines = [stored('late', '2026-12-08', { duplicateOf: 'first' }), stored('first', '2026-12-09')];

    expect(outcomes(countAsOf(lines, '2026-12-10'))).toEqual({ late: 'first', first: 'counted' });
  });

  it('takes every file when no day is given', () => {
    const lines = [stored('late', '2026-12-09', { duplicateOf: 'first' }), stored('first', '2026-12-11')];

    expect(outcomes(countAsOf(lines))).toEqual({ late: 'first', first: 'counted' });
  });

  it('never counts an unmatched line, and says it repeats nothing', () => {
    expect(outcomes(countAsOf([stored('stray', '2026-12-09', { matchStatus: 'unmatched' })], '2026-12-10'))).toEqual({
      stray: 'ignored',
    });
  });
});
