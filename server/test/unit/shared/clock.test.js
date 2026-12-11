import { describe, expect, it } from 'vitest';
import { fixedClock, systemClock } from '../../../src/shared/clock.js';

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
