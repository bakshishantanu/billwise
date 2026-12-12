/**
 * The only source of "now" for application code; domain code receives dates
 * from it instead of calling Date.now() (design §6.2).
 * @typedef {object} Clock
 * @property {() => Date} now
 */

/** @type {Clock} */
export const systemClock = { now: () => new Date() };

/**
 * A clock stuck at one instant, for tests and reproducible runs.
 * @param {string | Date} instant
 * @returns {Clock}
 */
export function fixedClock(instant) {
  const time = new Date(instant).getTime();
  return { now: () => new Date(time) };
}

const INDIA_DAY = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * The calendar day in India at an instant, as an ISO day (YYYY-MM-DD).
 * Invoices are dated in India time, wherever the server runs.
 * @param {Date} instant
 */
export const isoDayInIndia = (instant) => INDIA_DAY.format(instant);
