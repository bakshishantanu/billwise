import { describe, expect, it } from 'vitest';
import { importJob } from '../../test/imports.js';
import { findingsOf } from './findings.js';

describe('findings of an import', () => {
  it('has none when every row is counted', () => {
    expect(findingsOf(importJob())).toEqual([]);
  });

  it('names the row and column of an error', () => {
    const errors = [{ rowNumber: 3, field: 'qty', message: '"two" is not a positive whole number.' }];
    expect(findingsOf(importJob({ status: 'failed', report: { errors } }))).toEqual([
      { kind: 'error', label: 'Error in qty', rows: [3], text: '"two" is not a positive whole number.' },
    ]);
  });

  it('keeps an error about the whole file without a row', () => {
    const errors = [{ rowNumber: null, field: 'fileName', message: 'There is no supplier with the code ACME.' }];
    expect(findingsOf(importJob({ status: 'failed', report: { errors } }))).toMatchObject([
      { label: 'Error in the file name', rows: [], text: 'There is no supplier with the code ACME.' },
    ]);
  });

  it('says once that a resent row was ignored, with its tracking number', () => {
    const report = {
      duplicatesIgnored: [{ rowNumber: 3, duplicateOf: 'line-1' }],
      duplicateWarnings: [{ rowNumber: 3, tracking: 'AD4410287' }],
    };
    expect(findingsOf(importJob({ report }))).toEqual([
      {
        kind: 'quiet',
        label: 'Duplicate, ignored',
        rows: [3],
        text: 'This shipment was already counted from an earlier row (tracking AD4410287).',
      },
    ]);
  });

  it('asks to check a counted row whose tracking number was seen before', () => {
    const report = { duplicateWarnings: [{ rowNumber: 5, tracking: 'BD1' }] };
    expect(findingsOf(importJob({ report }))).toMatchObject([{ kind: 'warning', label: 'Possible duplicate', rows: [5] }]);
  });

  it('names a purchase order Billwise does not know', () => {
    const report = { unmatched: [{ rowNumber: 2, poNumber: 'PO-7999', poLine: 1 }] };
    expect(findingsOf(importJob({ report }))).toMatchObject([
      { kind: 'warning', label: 'Unknown purchase order', rows: [2], text: 'Billwise has no PO-7999, line 1 for this supplier, so this row is not counted.' },
    ]);
  });

  it('passes on what the rules say about the order lines', () => {
    const lineWarnings = [
      { code: 'OVER_SHIPPED', soNumber: 'SO-5002', soLine: 2, rowNumbers: [4], explanation: '12 shipped against 10 ordered.' },
      { code: 'UNKNOWN_UOM', soNumber: 'SO-5005', soLine: 2, rowNumbers: [3], explanation: '2 PK shipped.' },
    ];
    expect(findingsOf(importJob({ lineWarnings }))).toEqual([
      {
        kind: 'warning',
        label: 'More shipped than ordered',
        rows: [4],
        text: '12 shipped against 10 ordered.',
        order: { soNumber: 'SO-5002', soLine: 2 },
      },
      { kind: 'hold', label: 'Unit not recognised', rows: [3], text: '2 PK shipped.', order: { soNumber: 'SO-5005', soLine: 2 } },
    ]);
  });
});
