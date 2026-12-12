const SMALL = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen',
  'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen',
];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

const CRORE = 10_000_000;
const LAKH = 100_000;
const THOUSAND = 1000;

/** @param {number} number 0 to 99 */
function belowHundred(number) {
  if (number < 20) {
    return SMALL[number];
  }
  const ones = number % 10;
  return ones ? `${TENS[Math.floor(number / 10)]}-${SMALL[ones]}` : TENS[number / 10];
}

/**
 * Indian grouping: crore, lakh, thousand, hundred.
 * @param {number} number a whole number, 0 or more
 * @returns {string}
 */
function inWords(number) {
  if (number < 100) {
    return belowHundred(number);
  }
  const rest = number % 100;
  const groups = [
    { count: Math.floor(number / CRORE), name: 'crore' },
    { count: Math.floor((number % CRORE) / LAKH), name: 'lakh' },
    { count: Math.floor((number % LAKH) / THOUSAND), name: 'thousand' },
    { count: Math.floor((number % THOUSAND) / 100), name: 'hundred' },
  ];
  const words = groups.flatMap(({ count, name }) => (count ? [`${inWords(count)} ${name}`] : []));
  return rest ? `${words.join(' ')} and ${belowHundred(rest)}` : words.join(' ');
}

/**
 * An amount the way a cheque spells it out.
 * @param {number} paise
 * @returns {string} e.g. "Rupees seventeen lakh forty-one thousand eight hundred and six only"
 */
export function amountInWords(paise) {
  const rupees = Math.floor(paise / 100);
  const rest = paise % 100;
  const parts = [];
  if (rupees || !rest) {
    parts.push(`${rupees === 1 ? 'rupee' : 'rupees'} ${inWords(rupees)}`);
  }
  if (rest) {
    parts.push(`paise ${belowHundred(rest)}`);
  }
  const text = parts.join(' and ');
  return `${text[0].toUpperCase()}${text.slice(1)} only`;
}
