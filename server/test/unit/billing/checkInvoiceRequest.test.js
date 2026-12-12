import { describe, expect, it } from 'vitest';
import { checkInvoiceRequest } from '../../../src/modules/billing/domain/index.js';

const billable = [
  { soLine: 1, qty: 12 },
  { soLine: 2, qty: 10 },
];

/**
 * @param {Array<[soLine: number, qty: number]>} lines
 * @param {{ allowPartialInvoices?: boolean }} [policy]
 */
const check = (lines, { allowPartialInvoices = true } = {}) =>
  checkInvoiceRequest({ requested: lines.map(([soLine, qty]) => ({ soLine, qty })), billable, allowPartialInvoices });

describe('checking an invoice request', () => {

  it('refuses more than is billable on a line', () => {
    expect(check([[1, 13]])).toBe('BILLABLE_CHANGED');
  });

  it('refuses a line that has nothing billable', () => {
    expect(check([[1, 12], [3, 1]])).toBe('BILLABLE_CHANGED');
  });

  it('accepts every line in full, or less of some', () => {
    expect(check([[1, 12], [2, 10]])).toBeNull();
    expect(check([[1, 5]])).toBeNull();
  });

  it('refuses to leave a line out when the customer takes no partial invoices', () => {
    expect(check([[1, 12]], { allowPartialInvoices: false })).toBe('PARTIAL_NOT_ALLOWED');
  });

  it('refuses to lower a quantity when the customer takes no partial invoices', () => {
    expect(check([[1, 12], [2, 9]], { allowPartialInvoices: false })).toBe('PARTIAL_NOT_ALLOWED');
  });

  it('accepts the whole order for that customer, in any line order', () => {
    expect(check([[2, 10], [1, 12]], { allowPartialInvoices: false })).toBeNull();
  });

  it('says the figures changed before it says the invoice is partial', () => {
    expect(check([[1, 13]], { allowPartialInvoices: false })).toBe('BILLABLE_CHANGED');
  });
});
