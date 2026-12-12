import { describe, expect, it } from 'vitest';
import { fixedClock, systemClock, isoDayInIndia } from '../../../src/shared/clock.js';

describe('clock', () => {
  it('a fixed clock always returns the same instant', () => {
    const clock = fixedClock('2026-12-10T09:00:00.000Z');

    expect(clock.now().toISOString()).toBe('2026-12-10T09:00:00.000Z');
    expect(clock.now()).not.toBe(clock.now());
  });

  it('the system clock returns the current time', () => {
    const before = Date.now();
    const now = systemClock.now().getTime();

    expect(now).toBeGreaterThanOrEqual(before);
  });
});

describe('isoDayInIndia', () => {
  it('is the calendar day in India, 5½ hours ahead of UTC', () => {
    expect(isoDayInIndia(new Date('2026-11-30T18:00:00Z'))).toBe('2026-11-30');
    expect(isoDayInIndia(new Date('2026-11-30T18:30:00Z'))).toBe('2026-12-01');
  });
});
