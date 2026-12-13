import { describe, expect, it } from 'vitest';
import { findItem, splitHandled } from '../../../src/modules/exceptions/domain/handled.js';

const outstanding = {
  kind: 'outstanding-po-line',
  refId: 'PO-7013:1',
  poNumber: 'PO-7013',
  poLine: 1,
  supplier: { code: 'VEGA', name: 'Vega Scientific' },
  soNumber: 'SO-5011',
  soLine: 1,
  customerName: 'Western Ghats Research',
  part: 'UPS-1K',
  description: 'UPS 1 kVA',
  ordered: 4,
  arrived: 0,
  outstanding: 4,
  unit: 'EA',
  unconverted: [],
};

/** Every queue empty but the one outstanding PO line. */
const queues = () => ({
  'cancelled-but-shipped': [],
  'unapproved-substitution': [],
  'unmatched-shipment': [],
  'over-shipment': [],
  duplicate: [],
  'outstanding-po-line': [outstanding],
});

const ack = (kind, refId, handledAt, note = 'Asked Vega for a pickup.') => ({
  kind,
  refId,
  note,
  handledBy: { id: 'U-3', name: 'Farhan Ali' },
  handledAt,
});

describe('finding one item', () => {
  it('finds an item by kind and refId, and nothing for another kind', () => {
    expect(findItem(queues(), 'outstanding-po-line', 'PO-7013:1')).toBe(outstanding);
    expect(findItem(queues(), 'over-shipment', 'PO-7013:1')).toBeNull();
  });
});

describe('splitting off what was handled', () => {
  it('moves handled items out of their queue, newest first, and keeps the ones whose item is gone', () => {
    const { queues: open, handled } = splitHandled(queues(), [
      ack('outstanding-po-line', 'PO-7013:1', '2026-12-12T09:00:00.000Z'),
      ack('duplicate', 'gone', '2026-12-12T10:00:00.000Z', 'Checked.'),
    ]);

    expect(open['outstanding-po-line']).toEqual([]);
    expect(handled).toEqual([
      { kind: 'duplicate', refId: 'gone', note: 'Checked.', handledBy: { id: 'U-3', name: 'Farhan Ali' }, handledAt: '2026-12-12T10:00:00.000Z', item: null },
      {
        kind: 'outstanding-po-line',
        refId: 'PO-7013:1',
        note: 'Asked Vega for a pickup.',
        handledBy: { id: 'U-3', name: 'Farhan Ali' },
        handledAt: '2026-12-12T09:00:00.000Z',
        item: outstanding,
      },
    ]);
  });

  it('keeps an item whose refId was handled under another kind', () => {
    const { queues: open } = splitHandled(queues(), [ack('over-shipment', 'PO-7013:1', '2026-12-12T09:00:00.000Z')]);

    expect(open['outstanding-po-line']).toEqual([outstanding]);
  });

  it('leaves every queue in place', () => {
    const { queues: open } = splitHandled(queues(), []);

    expect(open).toEqual(queues());
  });
});
