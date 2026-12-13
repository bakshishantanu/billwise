import { describe, expect, it } from 'vitest';
import {
  approvalRecorded,
  approvalRevoked,
  auditEvent,
  exceptionHandled,
  fileImported,
  policyChanged,
} from '../../test/audit.js';
import { describeChange } from './describeChange.js';

/** The sentence as it reads, with each link in brackets. */
const sentence = (event) =>
  describeChange(event)
    .map((part) => (typeof part === 'string' ? part : `[${Object.entries(part)[0].join(' ')}]`))
    .join('');

describe('what changed, in one sentence', () => {
  it.each([
    ['an invoice', auditEvent(), 'Created invoice [invoice INV-1003] for [order SO-5001], ₹11,77,200.00'],
    ['an approval', approvalRecorded(), 'Approved UPS-1K5 instead of UPS-1K on [order SO-5011], line 1'],
    [
      'an approval taken back',
      approvalRevoked(),
      'Took back the approval of UPS-1K5 instead of UPS-1K on [order SO-5011], line 1',
    ],
    [
      'both parts of a policy',
      policyChanged({ allowPartialInvoices: true, paymentTermsDays: 30 }),
      'Changed the billing policy of [customer DECCAN]: partial invoices not accepted → accepted; payment terms 45 → 30 days',
    ],
    [
      'only the partial invoices',
      policyChanged({ allowPartialInvoices: true }),
      'Changed the billing policy of [customer DECCAN]: partial invoices not accepted → accepted',
    ],
    [
      'only the payment terms',
      policyChanged({ paymentTermsDays: 1 }),
      'Changed the billing policy of [customer DECCAN]: payment terms 45 → 1 day',
    ],
    ['a file', fileImported(), 'Imported vega_2026-12-11.csv: 1 row counted'],
    [
      'a file with repeated rows',
      fileImported({ rowsRead: 1202, counted: 1200, duplicatesIgnored: 2 }),
      'Imported vega_2026-12-11.csv: 1,200 of 1,202 rows counted, 2 duplicates ignored',
    ],
    [
      'a file with a row that matches no PO line',
      fileImported({ rowsRead: 3, counted: 2 }),
      'Imported vega_2026-12-11.csv: 2 of 3 rows counted',
    ],
    [
      'an exception on an order line',
      exceptionHandled('cancelled-but-shipped', 'SO-5004:2'),
      'Marked [order SO-5004], line 2 as handled (Cancelled but shipped): Vega collects them on Monday.',
    ],
    [
      'an exception on a PO line, which has no page',
      exceptionHandled('outstanding-po-line', 'PO-7002:1'),
      'Marked PO-7002, line 1 as handled (Outstanding PO lines): Vega collects them on Monday.',
    ],
    [
      'an exception on a shipment row, without its id',
      exceptionHandled('duplicate', '65f0000000000000000000c1'),
      'Marked a shipment row as handled (Duplicates): Vega collects them on Monday.',
    ],
  ])('names %s', (_what, event, expected) => {
    expect(sentence(event)).toBe(expected);
  });

  it('leaves a number in a note as the plain text it is', () => {
    expect(sentence(exceptionHandled('over-shipment', 'SO-5002:2', 'Same as SO-5004 <b>once</b>'))).toBe(
      'Marked [order SO-5002], line 2 as handled (Over-shipments): Same as SO-5004 <b>once</b>',
    );
  });
});
