import { describe, expect, it } from 'vitest';
import { createSerialQueue } from '../../../src/modules/shipments/application/serialQueue.js';

const tick = () => new Promise((resolve) => {
  setTimeout(resolve, 5);
});

describe('createSerialQueue', () => {
  it('runs jobs one at a time, in the order they were added', async () => {
    /** @type {string[]} */
    const events = [];
    const queue = createSerialQueue({ onError: () => {} });
    for (const name of ['first', 'second']) {
      queue.enqueue(async () => {
        events.push(`${name} starts`);
        await tick();
        events.push(`${name} ends`);
      });
    }

    await queue.idle();

    expect(events).toEqual(['first starts', 'first ends', 'second starts', 'second ends']);
  });

  it('reports a job that throws and carries on with the next one', async () => {
    /** @type {unknown[]} */
    const errors = [];
    const ran = [];
    const queue = createSerialQueue({ onError: (error) => errors.push(error) });
    const boom = new Error('boom');

    queue.enqueue(async () => {
      throw boom;
    });
    queue.enqueue(async () => {
      ran.push('second');
    });
    await queue.idle().catch(() => {});

    expect(ran).toEqual(['second']);
    expect(errors).toEqual([boom]);
  });
});
