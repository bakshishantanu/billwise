import { describe, expect, it } from 'vitest';
import { createSerialQueue } from '../../../src/modules/shipments/application/serialQueue.js';

const tick = () => new Promise((resolve) => {
  setTimeout(resolve, 5);
});

/** A queue with room to spare, and its one batch of places. @param {(error: unknown) => void} [onError] */
function roomyQueue(onError = () => {}) {
  const queue = createSerialQueue({ capacity: 10, onError });
  return { queue, places: queue.reserve(10) };
}

describe('createSerialQueue', () => {
  it('runs jobs one at a time, in the order they were added', async () => {
    /** @type {string[]} */
    const events = [];
    const { queue, places } = roomyQueue();
    for (const name of ['first', 'second']) {
      places?.enqueue(async () => {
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
    const { queue, places } = roomyQueue((error) => errors.push(error));
    const boom = new Error('boom');

    places?.enqueue(async () => {
      throw boom;
    });
    places?.enqueue(async () => {
      ran.push('second');
    });
    await queue.idle().catch(() => {});

    expect(ran).toEqual(['second']);
    expect(errors).toEqual([boom]);
  });

  it('reserves no places at all when there are too few left', () => {
    const queue = createSerialQueue({ capacity: 3, onError: () => {} });

    expect(queue.reserve(2)).not.toBeNull();
    expect(queue.reserve(2)).toBeNull();
    expect(queue.reserve(1)).not.toBeNull();
  });

  it('frees a place once its job has finished, even one that threw', async () => {
    const queue = createSerialQueue({ capacity: 2, onError: () => {} });
    const places = queue.reserve(2);
    places?.enqueue(tick);
    places?.enqueue(async () => {
      throw new Error('boom');
    });
    expect(queue.reserve(1)).toBeNull();

    await queue.idle();

    expect(queue.reserve(2)).not.toBeNull();
  });

  it('frees the places that were reserved but not used, and only those', () => {
    const queue = createSerialQueue({ capacity: 3, onError: () => {} });
    const places = queue.reserve(3);
    places?.enqueue(tick);

    places?.release();
    places?.release();

    expect(queue.reserve(3)).toBeNull();
    expect(queue.reserve(2)).not.toBeNull();
  });
});
