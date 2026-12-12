import { describe, expect, it } from 'vitest';
import { FIELD, heightAt, RIBBONS } from './chequePattern.js';

const everyX = Array.from({ length: 59 }, (_, step) => step * 20);
const line = (ribbon, strand, seconds) => everyX.map((x) => heightAt(ribbon, strand, x, seconds));

describe('the cheque pattern', () => {
  it('is never still: every strand is somewhere else a second later', () => {
    for (const ribbon of RIBBONS) {
      const now = line(ribbon, 3, 10);
      const later = line(ribbon, 3, 11);
      expect(Math.max(...now.map((height, at) => Math.abs(height - later[at])))).toBeGreaterThan(4);
    }
  });

  it('flows: from one frame to the next nothing jumps', () => {
    for (const ribbon of RIBBONS) {
      const now = line(ribbon, 3, 10);
      const next = line(ribbon, 3, 10 + 1 / 60);
      expect(Math.max(...now.map((height, at) => Math.abs(height - next[at])))).toBeLessThan(1.5);
    }
  });

  it('stays on the paper, also after an hour', () => {
    for (const ribbon of RIBBONS) {
      for (const seconds of [0, 60, 3600]) {
        for (let strand = 0; strand < ribbon.strands; strand += 1) {
          for (const height of line(ribbon, strand, seconds)) {
            expect(height).toBeGreaterThan(0);
            expect(height).toBeLessThan(FIELD.height);
          }
        }
      }
    }
  });
});
