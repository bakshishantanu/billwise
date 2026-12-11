import { describe, expect, it } from 'vitest';
import { dedupeKey, normalisePart, trackingKey } from '../../../src/modules/shipments/domain/shipmentLine.js';

const original = {
  supplier: 'ARAVALI',
  shipmentId: 'ARV-30415',
  tracking: 'AD4410287',
  poNumber: 'PO-7003',
  poLine: 10,
  partShipped: 'MON-24',
  qty: 12,
  shipDate: '2026-11-30',
};

describe('dedupeKey', () => {
  it('joins supplier, tracking, PO line, part, qty and ship date', () => {
    expect(dedupeKey(original)).toBe('ARAVALI|AD4410287|PO-7003|10|MON-24|12|2026-11-30');
  });

  it('ignores the shipment id, so an outage resend gets the same key', () => {
    const resend = { ...original, shipmentId: 'ARV-30491' };
    expect(dedupeKey(resend)).toBe(dedupeKey(original));
  });

  it.each([
    ['tracking', 'AD4410999'],
    ['poLine', 20],
    ['partShipped', 'UPS-1K'],
    ['qty', 11],
    ['shipDate', '2026-12-01'],
    ['supplier', 'VEGA'],
  ])('changes when %s changes', (field, value) => {
    expect(dedupeKey({ ...original, [field]: value })).not.toBe(dedupeKey(original));
  });

  it('is not fooled by stray spaces or letter case', () => {
    const messy = { ...original, supplier: 'aravali ', tracking: ' ad4410287', partShipped: 'mon-24' };
    expect(dedupeKey(messy)).toBe(dedupeKey(original));
  });
});

describe('trackingKey', () => {
  it('is the supplier and tracking number, cleaned the same way as the dedupe key', () => {
    expect(trackingKey(original)).toBe('ARAVALI|AD4410287');
    expect(trackingKey({ supplier: ' aravali ', tracking: 'ad4410287 ' })).toBe('ARAVALI|AD4410287');
  });
});

describe('normalisePart', () => {
  it("strips the supplier's prefix", () => {
    expect(normalisePart('VG-CEN-MINI', 'VG-')).toBe('CEN-MINI');
  });

  it('leaves a part without the prefix alone', () => {
    expect(normalisePart('CEN-MINI', 'VG-')).toBe('CEN-MINI');
  });

  it('leaves the part alone when the supplier has no prefix', () => {
    expect(normalisePart('PH-MTR-B', '')).toBe('PH-MTR-B');
  });

  it('strips only a leading prefix, once', () => {
    expect(normalisePart('VG-VG-X', 'VG-')).toBe('VG-X');
    expect(normalisePart('ABC-VG-1', 'VG-')).toBe('ABC-VG-1');
  });

  it('trims and upper-cases', () => {
    expect(normalisePart(' vg-ups-1k5 ', 'VG-')).toBe('UPS-1K5');
  });
});
