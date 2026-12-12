/**
 * One in-process promise chain: jobs run one at a time, in the order they were
 * added, across all requests (ADR-0003). Dedupe reads the lines counted by
 * earlier jobs, so two imports must never overlap.
 * @param {{ onError: (error: unknown) => void }} options called when a job throws; the next job still runs
 */
export function createSerialQueue({ onError }) {
  let tail = Promise.resolve();
  return {
    /** @param {() => Promise<void>} job */
    enqueue(job) {
      tail = tail.then(job).catch(onError);
    },
    /** Resolves when every job added so far has finished. */
    idle: () => tail,
  };
}
