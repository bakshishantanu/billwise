import { describe, expect, it } from 'vitest';
import { orderItem } from '../../test/orders.js';
import { changeSearch, changeView, clearSearch, filterChoices, hasFilters, nextSort, readSearch } from './orderSearch.js';

const params = (text) => new URLSearchParams(text);

describe('reading the address', () => {
  it('passes on what the API knows, and only that', () => {
    expect(readSearch(params('status=ON_HOLD&q=pune&utm=x&page=2')).toString()).toBe('status=ON_HOLD&q=pune&page=2');
  });

  it('knows whether anything narrows the list', () => {
    expect(hasFilters(params('sort=-held&page=2'))).toBe(false);
    expect(hasFilters(params('supplier=VEGA'))).toBe(true);
    expect(hasFilters(params('q='))).toBe(false);
  });
});

describe('changing the address', () => {
  it('goes back to the first page when a filter changes', () => {
    expect(changeSearch(params('page=3&sort=customer'), { status: 'BILLED' }).toString()).toBe('sort=customer&status=BILLED');
  });

  it('takes away an empty choice and keeps the rest', () => {
    expect(changeSearch(params('status=BILLED&rep=u1'), { status: null }).toString()).toBe('rep=u1');
  });

  it('keeps the filters when the page changes, and leaves out page 1', () => {
    expect(changeSearch(params('rep=u1'), { page: '2' }).toString()).toBe('rep=u1&page=2');
    expect(changeSearch(params('rep=u1&page=2'), { page: '1' }).toString()).toBe('rep=u1');
  });
});

describe('the view in the address', () => {
  it('is not for the orders API, nor a filter', () => {
    expect(readSearch(params('view=table&rep=u1')).toString()).toBe('rep=u1');
    expect(hasFilters(params('view=table'))).toBe(false);
  });

  it('stays when the orders are filtered, sorted, paged or all shown again', () => {
    expect(changeSearch(params('view=table'), { status: 'BILLED' }).toString()).toBe('view=table&status=BILLED');
    expect(changeSearch(params('view=table'), { sort: '-held' }).toString()).toBe('view=table&sort=-held');
    expect(changeSearch(params('view=table'), { page: '2' }).toString()).toBe('view=table&page=2');
    expect(clearSearch(params('view=table&status=BILLED&sort=-held&page=2')).toString()).toBe('view=table');
  });

  it('changes without touching the orders, and is left out for the chart', () => {
    expect(changeView(params('rep=u1&page=2'), 'table').toString()).toBe('rep=u1&page=2&view=table');
    expect(changeView(params('rep=u1&page=2&view=table'), 'chart').toString()).toBe('rep=u1&page=2');
  });
});

describe('sorting', () => {
  it('starts text columns at A and amounts at the largest', () => {
    expect(nextSort(null, 'customer')).toBe('customer');
    expect(nextSort(null, 'billable')).toBe('-billable');
  });

  it('turns round on a second click', () => {
    expect(nextSort('customer', 'customer')).toBe('-customer');
    expect(nextSort('-held', 'held')).toBe('held');
    expect(nextSort('held', 'held')).toBe('-held');
  });
});

describe('filter choices', () => {
  it('lists each customer, rep and supplier once, by name', () => {
    const items = [
      orderItem(),
      orderItem({
        soNumber: 'SO-5001',
        customer: { code: 'DECCAN', name: 'Deccan Institute of Science' },
        suppliers: [
          { code: 'VEGA', name: 'Vega Scientific' },
          { code: 'ARAVALI', name: 'Aravali Distribution' },
        ],
      }),
    ];
    expect(filterChoices(items)).toEqual({
      customers: [
        { value: 'DECCAN', label: 'Deccan Institute of Science' },
        { value: 'PUNEML', label: 'Pune Municipal Labs' },
      ],
      reps: [{ value: 'u3', label: 'Rohan Desai' }],
      suppliers: [
        { value: 'ARAVALI', label: 'Aravali Distribution' },
        { value: 'VEGA', label: 'Vega Scientific' },
      ],
    });
  });
});
