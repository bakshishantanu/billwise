import { describe, expect, it } from 'vitest';
import { queryOrders } from '../../../src/modules/billing/application/orderListQuery.js';

/**
 * A computed order as the list sees it.
 * @param {string} soNumber
 * @param {{ customer?: object, rep?: object, suppliers?: object[], status?: object, totals?: object, customerPo?: string, parts?: string[] }} [overrides]
 */
const row = (soNumber, { parts = [], ...overrides } = {}) => ({
  item: {
    soNumber,
    customerPo: 'ref',
    customer: { code: 'C', name: 'Customer' },
    rep: { id: 'r1', name: 'Rep' },
    suppliers: [],
    status: { code: 'BILLED', label: 'Billed' },
    totals: { billablePaise: 0, heldPaise: 0, outstandingPaise: 0 },
    ...overrides,
  },
  parts,
});

/**
 * @param {string} soNumber
 * @param {string} name the customer's
 */
const named = (soNumber, name) => row(soNumber, { customer: { code: 'C', name } });

/**
 * @param {string} soNumber
 * @param {object} totals
 */
const worth = (soNumber, totals) =>
  row(soNumber, { totals: { billablePaise: 0, heldPaise: 0, outstandingPaise: 0, ...totals } });

/**
 * The SO numbers a query finds, in order.
 * @param {ReturnType<typeof row>[]} rows
 * @param {object} query
 */
const find = (rows, query) =>
  queryOrders(rows, { page: 1, pageSize: 20, sort: 'soNumber', ...query }).items.map((item) => item.soNumber);

describe('order list query', () => {
  it('keeps orders with the wanted status', () => {
    const ready = { code: 'READY_TO_BILL', label: 'Ready to bill' };
    const rows = [row('SO-1'), row('SO-2', { status: ready })];

    expect(find(rows, { status: 'READY_TO_BILL' })).toEqual(['SO-2']);
    expect(find(rows, {})).toEqual(['SO-1', 'SO-2']);
  });

  it("keeps one customer's orders", () => {
    const rows = [row('SO-1', { customer: { code: 'C1', name: 'One' } }), row('SO-2', { customer: { code: 'C2', name: 'Two' } })];

    expect(find(rows, { customer: 'C2' })).toEqual(['SO-2']);
  });

  it("keeps one rep's orders", () => {
    const rows = [row('SO-1', { rep: { id: 'r1', name: 'A' } }), row('SO-2', { rep: { id: 'r2', name: 'B' } })];

    expect(find(rows, { rep: 'r2' })).toEqual(['SO-2']);
  });

  it('keeps orders that buy from a supplier, also among others', () => {
    const vega = { code: 'VEGA', name: 'Vega Scientific' };
    const aravali = { code: 'ARAVALI', name: 'Aravali Distribution' };
    const rows = [row('SO-1', { suppliers: [aravali] }), row('SO-2', { suppliers: [aravali, vega] })];

    expect(find(rows, { supplier: 'VEGA' })).toEqual(['SO-2']);
  });

  it.each([
    ['SO number', 'so-2'],
    ['customer name', 'konkan AGRI'],
    ['customer PO reference', 'po/77'],
    ['ordered part number', 'ph-m'],
  ])('searches the %s, whatever the case', (_field, q) => {
    const rows = [
      row('SO-1', { parts: ['MON-24'] }),
      row('SO-2', {
        customer: { code: 'K', name: 'Konkan Agricultural University' },
        customerPo: 'KAU-PO/77-1',
        parts: ['PIP-200', 'PH-MTR'],
      }),
    ];

    expect(find(rows, { q })).toEqual(['SO-2']);
  });

  it('searches for plain text, not a pattern', () => {
    const rows = [row('SO-1', { customerPo: 'A(1).x' }), row('SO-2', { customerPo: 'A1yx' })];

    expect(find(rows, { q: '(1).' })).toEqual(['SO-1']);
    expect(find(rows, { q: 'A.*x' })).toEqual([]);
  });

  it('needs every filter given to hold', () => {
    const rows = [row('SO-1', { rep: { id: 'r2', name: 'B' } }), row('SO-2', { rep: { id: 'r2', name: 'B' }, parts: ['P-9'] })];

    expect(find(rows, { rep: 'r2', q: 'p-9' })).toEqual(['SO-2']);
    expect(find(rows, { rep: 'r1', q: 'p-9' })).toEqual([]);
  });

  it('sorts by SO number', () => {
    const rows = [row('SO-3'), row('SO-1'), row('SO-2')];

    expect(find(rows, { sort: 'soNumber' })).toEqual(['SO-1', 'SO-2', 'SO-3']);
  });

  it('sorts by customer name', () => {
    const rows = [named('SO-1', 'Sahyadri'), named('SO-2', 'Bhima'), named('SO-3', 'Konkan')];

    expect(find(rows, { sort: 'customer' })).toEqual(['SO-2', 'SO-3', 'SO-1']);
  });

  it.each([
    ['billable', 'billablePaise'],
    ['held', 'heldPaise'],
    ['outstanding', 'outstandingPaise'],
  ])('sorts by %s amount', (sort, field) => {
    const rows = [worth('SO-1', { [field]: 900 }), worth('SO-2', { [field]: 50 }), worth('SO-3', { [field]: 1000 })];

    expect(find(rows, { sort })).toEqual(['SO-2', 'SO-1', 'SO-3']);
  });

  it('sorts the other way with a minus, keeping ties in SO-number order', () => {
    const rows = [named('SO-2', 'Bhima'), named('SO-1', 'Bhima'), named('SO-3', 'Konkan')];

    expect(find(rows, { sort: '-customer' })).toEqual(['SO-3', 'SO-1', 'SO-2']);
    expect(find(rows, { sort: '-soNumber' })).toEqual(['SO-3', 'SO-2', 'SO-1']);
  });

  it('cuts the sorted orders into pages that never overlap, also across a tie', () => {
    const rows = ['SO-4', 'SO-2', 'SO-5', 'SO-1', 'SO-3'].map((soNumber) => row(soNumber));
    const page = (number) => queryOrders(rows, { page: number, pageSize: 2, sort: '-billable' });

    expect(page(1)).toMatchObject({ page: 1, pageSize: 2, total: 5 });
    expect([1, 2, 3, 4].map((number) => page(number).items.map((item) => item.soNumber))).toEqual([
      ['SO-1', 'SO-2'],
      ['SO-3', 'SO-4'],
      ['SO-5'],
      [],
    ]);
  });
});
