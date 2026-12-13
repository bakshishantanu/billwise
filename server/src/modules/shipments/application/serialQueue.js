/**
 * Places in the queue, held for jobs still to be added.
 * @typedef {object} Places
 * @property {(job: () => Promise<void>) => void} enqueue uses one place; it is free again when the job has finished
 * @property {() => void} release gives back the places not used
 */

/**
 * One in-process promise chain: jobs run one at a time, in the order they were
 * added, across all requests (ADR-0003). Dedupe reads the lines counted by
 * earlier jobs, so two imports must never overlap.
 *
 * It holds at most `capacity` jobs, the running one included. Places are
 * reserved before any job is added, so whoever has several jobs gets room for
 * all of them or none.
 * @param {{ capacity: number, onError: (error: unknown) => void }} options
 *   `onError` is called when a job throws; the next job still runs
 */
export function createSerialQueue({ capacity, onError }) {
  let tail = Promise.resolve();
  let free = capacity;
  return {
    /**
     * @param {number} count
     * @returns {Places | null} null when fewer than `count` places are free
     */
    reserve(count) {
      if (count > free) {
        return null;
      }
      free -= count;
      let unused = count;
      return {
        enqueue(job) {
          unused -= 1;
          tail = tail
            .then(job)
            .catch(onError)
            .finally(() => {
              free += 1;
            });
        },
        release() {
          free += unused;
          unused = 0;
        },
      };
    },
    /** Resolves when every job added so far has finished. */
    idle: () => tail,
  };
}
