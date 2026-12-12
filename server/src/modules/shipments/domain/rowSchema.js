/**
 * The rules a shipment file must pass before anything is imported (design
 * §7.2). One error is enough to reject the whole file, and every error is
 * reported so the file can be fixed in one go.
 */

/**
 * @typedef {object} RowError
 * @property {number | null} rowNumber counting the header as row 1; null when the error is about the file itself
 * @property {string} field the column, "row" for the whole row, or "fileName"
 * @property {string} message
 */

/** @typedef {{ header: string[], records: Array<{ rowNumber: number, values: string[] }> }} ParsedFile cells are trimmed */

/** @typedef {{ supplier: string, fileDate: string }} NamedFile what the file name promises */

/**
 * One valid row: a shipment line before it has an id.
 * @typedef {Omit<import('./classifyShipmentLines.js').ParsedShipmentLine, 'id'> & {
 *   fileDate: string, shipmentId: string, shipLine: number, carrier: string
 * }} ShipmentFileLine
 */

/** The columns of every shipment file (PRD §11.4). */
const COLUMNS = [
  'file_date',
  'supplier',
  'shipment_id',
  'ship_line',
  'po_number',
  'po_line',
  'part_shipped',
  'qty',
  'uom',
  'ship_date',
  'carrier',
  'tracking',
];

/** The header is row 1, so the first record is row 2. */
const HEADER_ROW = 1;

/**
 * Every column exactly once, in any order.
 * @param {string[]} header
 */
function headerErrors(header) {
  const missing = COLUMNS.filter((column) => !header.includes(column));
  const extra = header.filter((column) => !COLUMNS.includes(column));
  const repeated = COLUMNS.filter((column) => header.indexOf(column) !== header.lastIndexOf(column));
  return [
    ...missing.map((column) => ({ column, problem: 'is missing' })),
    ...extra.map((column) => ({ column, problem: 'is not expected' })),
    ...repeated.map((column) => ({ column, problem: 'appears more than once' })),
  ].map(({ column, problem }) => ({
    rowNumber: HEADER_ROW,
    field: column,
    message: `The column "${column}" ${problem}.`,
  }));
}

/**
 * A real calendar day: the round trip catches dates like 2026-02-30.
 * @param {string} value
 */
function isIsoDate(value) {
  const day = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(day.getTime()) && day.toISOString().slice(0, 10) === value;
}

/** @param {string} value */
const dateProblem = (value) => (isIsoDate(value) ? null : `"${value}" is not a real date (YYYY-MM-DD).`);

const FILE_NAME = /^([a-z0-9]+)_(\d{4}-\d{2}-\d{2})\.csv$/;

/**
 * The supplier and date a shipment file's name promises, or null when the
 * name is not `<supplier>_<YYYY-MM-DD>.csv` in lowercase with a real date.
 * @param {string} fileName
 * @returns {NamedFile | null}
 */
export function parseFileName(fileName) {
  const [, code, fileDate] = FILE_NAME.exec(fileName) ?? [];
  return code && fileDate && isIsoDate(fileDate) ? { supplier: code.toUpperCase(), fileDate } : null;
}

/** Columns a row may leave empty: the carrier is only information. */
const OPTIONAL = new Set(['carrier']);

/**
 * Digits only, so "1e3", "-4" and "12.5" are refused rather than reinterpreted.
 * @param {string} value
 */
const wholeNumberProblem = (value) =>
  /^\d+$/.test(value) && Number(value) > 0 ? null : `"${value}" is not a positive whole number.`;

/** No real shipment line is this large; a bigger qty is a typo or a pasted id. */
const MAX_QTY = 1_000_000;

/** @param {string} value */
const qtyProblem = (value) =>
  wholeNumberProblem(value) ?? (Number(value) > MAX_QTY ? 'qty is more than 1,000,000; please check it.' : null);

/**
 * What else a filled-in cell must satisfy, by column: the problem, or null.
 * @type {Record<string, (value: string, named: NamedFile | null) => string | null>}
 */
const CELL_RULES = {
  supplier: (value, named) =>
    named && value.toUpperCase() !== named.supplier
      ? `"${value}" does not match the supplier in the file name, ${named.supplier}.`
      : null,
  file_date: (value, named) =>
    named && value !== named.fileDate
      ? `"${value}" does not match the date in the file name, ${named.fileDate}.`
      : dateProblem(value),
  ship_line: wholeNumberProblem,
  po_line: wholeNumberProblem,
  qty: qtyProblem,
  ship_date: dateProblem,
};

/**
 * Everything wrong with one row, at most one error per cell.
 * @param {Record<string, string>} row cells by column
 * @param {NamedFile | null} named null when the file name is wrong
 * @returns {Array<{ field: string, message: string }>}
 */
function rowErrors(row, named) {
  return COLUMNS.flatMap((field) => {
    const value = row[field];
    if (value === '') {
      return OPTIONAL.has(field) ? [] : [{ field, message: 'This field is required.' }];
    }
    const message = CELL_RULES[field]?.(value, named);
    return message ? [{ field, message }] : [];
  });
}

/**
 * @param {number} rowNumber
 * @param {Record<string, string>} row cells by column
 * @returns {ShipmentFileLine}
 */
function toLine(rowNumber, row) {
  return {
    rowNumber,
    fileDate: row.file_date,
    supplier: row.supplier.toUpperCase(),
    shipmentId: row.shipment_id,
    shipLine: Number(row.ship_line),
    poNumber: row.po_number,
    poLine: Number(row.po_line),
    partShipped: row.part_shipped,
    qty: Number(row.qty),
    uom: row.uom,
    shipDate: row.ship_date,
    carrier: row.carrier,
    tracking: row.tracking,
  };
}

/**
 * Checks one shipment file and reads its lines (design §7.2).
 * @param {ParsedFile & { fileName: string }} file
 * @returns {(NamedFile & { lines: ShipmentFileLine[] }) | { errors: RowError[] }}
 */
export function validateShipmentFile({ fileName, header, records }) {
  /** @type {RowError[]} */
  const errors = [];
  const named = parseFileName(fileName);
  if (!named) {
    errors.push({
      rowNumber: null,
      field: 'fileName',
      message: `"${fileName}" must be named <supplier>_<YYYY-MM-DD>.csv in lowercase, e.g. aravali_2026-12-11.csv.`,
    });
  }
  const columnErrors = headerErrors(header);
  if (columnErrors.length > 0) {
    // Without the right columns the rows can't be read, so they aren't checked.
    return { errors: [...errors, ...columnErrors] };
  }
  const lines = [];
  for (const { rowNumber, values } of records) {
    if (values.length !== header.length) {
      const message = `The row has ${values.length} values; the header has ${header.length} columns.`;
      errors.push({ rowNumber, field: 'row', message });
      continue;
    }
    const row = Object.fromEntries(header.map((column, index) => [column, values[index]]));
    const problems = rowErrors(row, named);
    if (problems.length > 0) {
      errors.push(...problems.map((problem) => ({ rowNumber, ...problem })));
    } else {
      lines.push(toLine(rowNumber, row));
    }
  }
  return named && errors.length === 0 ? { ...named, lines } : { errors };
}
