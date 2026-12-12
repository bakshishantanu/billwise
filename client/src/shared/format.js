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

/**
 * @param {number} count
 * @param {string} one
 * @param {string} [many]
 * @returns {string} e.g. "1 sales order", "7 sales orders"
 */
export const countOf = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
