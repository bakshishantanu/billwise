import { describe, expect, it } from 'vitest';
import { changeLine, chosenLines, newDraft, problemWith, totalPaise } from './draft.js';

const preview = {
  soNumber: 'SO-5002',
  allowPartialInvoices: true,
  lines: [
    { soLine: 1, qty: 12, unitPricePaise: 1_375_000 },
    { soLine: 2, qty: 10, unitPricePaise: 780_050 },
  ],
};

describe('invoice draft', () => {
  it('starts with everything that can be invoiced, and a key of its own', () => {
    const draft = newDraft(preview);
    expect(chosenLines(draft)).toEqual([
      { soLine: 1, qty: 12 },
      { soLine: 2, qty: 10 },
    ]);
    expect(totalPaise(draft)).toBe(24_300_500);
    expect(draft.key).toMatch(/^[0-9a-f-]{36}$/);
    expect(newDraft(preview).key).not.toBe(draft.key);
  });

  it('lowers a quantity and keeps the key', () => {
    const first = newDraft(preview);
    const draft = changeLine(first, 1, { qty: 5 });
    expect(chosenLines(draft)[0]).toEqual({ soLine: 1, qty: 5 });
    expect(totalPaise(draft)).toBe(14_675_500);
    expect(draft.key).toBe(first.key);
  });

  it('leaves a line out, and takes it back as it was', () => {
    const lowered = changeLine(newDraft(preview), 2, { qty: 3 });
    const without = changeLine(lowered, 2, { included: false });
    expect(chosenLines(without)).toEqual([{ soLine: 1, qty: 12 }]);
    expect(chosenLines(changeLine(without, 2, { included: true }))[1]).toEqual({ soLine: 2, qty: 3 });
  });

  it('needs a line, and a whole quantity within what can be invoiced on each', () => {
    const draft = newDraft(preview);
    expect(problemWith(draft)).toBeNull();
    const none = changeLine(changeLine(draft, 1, { included: false }), 2, { included: false });
    expect(problemWith(none)).toBe('Choose at least one line.');
    for (const qty of ['', 0, 13, 1.5]) {
      expect(problemWith(changeLine(draft, 1, { qty }))).toBe('Line 1 needs a whole quantity from 1 to 12.');
    }
    expect(problemWith(changeLine(draft, 1, { qty: '', included: false }))).toBeNull();
  });

  it('counts an unfinished quantity as nothing', () => {
    expect(totalPaise(changeLine(newDraft(preview), 1, { qty: '' }))).toBe(7_800_500);
  });
});
