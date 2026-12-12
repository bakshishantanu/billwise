const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * @param {number} paise whole paise
 * @returns {string} e.g. "₹17,41,806.00"
 */
export const formatMoney = (paise) => rupees.format(paise / 100);

/**
 * Reads the day as written. Going through `Date` could move it to the day
 * before or after, depending on the time zone.
 * @param {string} day YYYY-MM-DD
 * @returns {string} e.g. "10 Dec 2026"
 */
export function formatDate(day) {
  const [year, month, date] = day.split('-').map(Number);
  return `${date} ${MONTHS[month - 1]} ${year}`;
}

const signedRupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', signDisplay: 'exceptZero' });

/**
 * A difference, with its sign.
 * @param {number} paise whole paise
 * @returns {string} e.g. "+₹3,34,000.00", "−₹2,18,800.00", "₹0.00"
 */
export const formatDifference = (paise) => signedRupees.format(paise / 100).replace('-', '−');

const OFFICE = 'Asia/Kolkata';
const officeDay = new Intl.DateTimeFormat('en-CA', { timeZone: OFFICE });
const officeTime = new Intl.DateTimeFormat('en-GB', { timeZone: OFFICE, hour: 'numeric', minute: '2-digit', hour12: true });

/**
 * A moment, in the office's own time.
 * @param {string} instant ISO 8601
 * @returns {string} e.g. "11 Dec 2026, 6:10 pm"
 */
export function formatMoment(instant) {
  const date = new Date(instant);
  return `${formatDate(officeDay.format(date))}, ${officeTime.format(date)}`;
}

const counts = new Intl.NumberFormat('en-IN');

/** @param {number} count @returns {string} e.g. "1,284" */
export const formatCount = (count) => counts.format(count);

/**
 * @param {number} count
 * @param {string} one
 * @param {string} [many]
 * @returns {string} e.g. "1 sales order", "7 sales orders"
 */
export const countOf = (count, one, many = `${one}s`) => `${formatCount(count)} ${count === 1 ? one : many}`;
