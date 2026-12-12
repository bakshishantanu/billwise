import { describe, expect, it } from 'vitest';
import { nothingToInvoice } from './nothingToInvoice.js';

const order = (code, totals = {}) => ({
  status: { code },
  totals: { billablePaise: 0, invoicedPaise: 0, heldPaise: 0, unvaluedHolds: 0, heldByReason: {}, ...totals },
  lines: [],
});

const held = (code, ...holds) => ({ ...order(code), lines: [{ holds: holds.map((hold) => ({ code: hold })) }] });

describe('nothingToInvoice', () => {
  it('is null when something can be invoiced', () => {
    expect(nothingToInvoice(order('READY_TO_BILL', { billablePaise: 100 }))).toBeNull();
  });

  it.each([
    ['WAITING_ON_SUPPLIER', 'The supplier has not shipped anything yet.'],
    ['PARTLY_SHIPPED', 'Everything shipped so far is already invoiced.'],
    ['BILLED', 'This order is fully invoiced.'],
    ['CANCELLED', 'This order is cancelled.'],
  ])('says why for %s', (code, reason) => {
    expect(nothingToInvoice(order(code))).toBe(reason);
  });

  it('names what holds the goods back, each reason once', () => {
    expect(nothingToInvoice(held('ON_HOLD', 'HELD_CUSTOMER_POLICY', 'HELD_CUSTOMER_POLICY'))).toBe(
      'What has shipped is held back: waiting for whole order.',
    );
    expect(nothingToInvoice(held('PARTLY_SHIPPED', 'UNKNOWN_UOM', 'SUBSTITUTION_UNAPPROVED'))).toBe(
      'What has shipped is held back: unit not recognised, wrong part shipped.',
    );
  });

  it('a cancelled or billed order says so, even with goods held', () => {
    expect(nothingToInvoice(held('CANCELLED', 'CANCELLED_BUT_SHIPPED'))).toBe('This order is cancelled.');
    expect(nothingToInvoice(held('BILLED', 'CANCELLED_BUT_SHIPPED'))).toBe('This order is fully invoiced.');
  });
});
