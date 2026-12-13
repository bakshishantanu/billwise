/**
 * The purchasing exceptions queues (design §7.6), worked out afresh from the
 * rules engine's figures and the shipment rows. Nothing here is stored except
 * the acknowledgements, which only decide what counts as handled.
 *
 * The facts come from billing and shipments; their types are imported for
 * documentation only, so the domain still runs on plain values.
 */

export const KINDS = /** @type {const} */ ([
  'cancelled-but-shipped',
  'unapproved-substitution',
  'unmatched-shipment',
  'over-shipment',
  'duplicate',
  'outstanding-po-line',
]);

/** @typedef {typeof KINDS[number]} Kind */

/**
 * @typedef {import('../../billing/application/listOrderFigures.js').OrderFigures} Order
 * @typedef {import('../../billing/application/listOrderFigures.js').LineFigures} Line
 * @typedef {import('../../billing/application/listOrderFigures.js').PoLineFigures} PoLine
 * @typedef {import('../../billing/application/listOrderFigures.js').ShipmentRow} Row
 * @typedef {import('../../shipments/application/ports.js').UnmatchedShipmentLine} UnmatchedRow
 */

/** @typedef {{ code: string, name: string }} Supplier */
/** @typedef {{ qty: number, unit: string }} Quantity */

/**
 * What every item about an SO line says about it.
 * @typedef {object} LineFacts
 * @property {string} soNumber
 * @property {number} soLine
 * @property {string} customerName
 * @property {string} part
 * @property {string} description
 * @property {Array<Supplier & { poNumber: string, poLine: number }>} suppliers who it was bought from
 */

/**
 * @typedef {{ kind: 'cancelled-but-shipped', refId: string, held: Quantity[], explanation: string } & LineFacts} CancelledButShippedItem
 * @typedef {{ kind: 'unapproved-substitution', refId: string, held: Quantity[], explanation: string, shippedParts: string[] } & LineFacts} UnapprovedSubstitutionItem
 * @typedef {{ kind: 'over-shipment', refId: string, ordered: number, shipped: number, excess: number, unit: string, explanation: string } & LineFacts} OverShipmentItem
 */

/**
 * @typedef {object} UnmatchedShipmentItem
 * @property {'unmatched-shipment'} kind
 * @property {string} refId the row's id
 * @property {Supplier} supplier
 * @property {string} fileName
 * @property {number} rowNumber
 * @property {string} shipmentId
 * @property {string} poNumber the PO it names, which doesn't exist
 * @property {number} poLine
 * @property {string} partShipped
 * @property {number} qty
 * @property {string} uom
 * @property {string} shipDate
 * @property {string} tracking
 */

/**
 * @typedef {object} DuplicateItem
 * @property {'duplicate'} kind
 * @property {string} refId the repeated row's id
 * @property {string} soNumber
 * @property {number} soLine
 * @property {string} poNumber
 * @property {number} poLine
 * @property {Supplier} supplier
 * @property {string} fileName
 * @property {number} rowNumber
 * @property {string} shipmentId
 * @property {string} partShipped
 * @property {number} qty
 * @property {string} uom
 * @property {string} shipDate
 * @property {string} tracking
 * @property {{ fileName: string, rowNumber: number, shipmentId: string }} duplicateOf the row it repeats
 */

/**
 * @typedef {object} OutstandingPoLineItem
 * @property {'outstanding-po-line'} kind
 * @property {string} refId `PO:line`
 * @property {string} poNumber
 * @property {number} poLine
 * @property {Supplier} supplier
 * @property {string} soNumber
 * @property {number} soLine
 * @property {string} customerName
 * @property {string} part
 * @property {string} description
 * @property {number} ordered on the PO line, in `unit`
 * @property {number} arrived in `unit`
 * @property {number} outstanding still to come, in `unit`
 * @property {string} unit the PO line's unit
 * @property {Quantity[]} unconverted rows that came in a unit that can't be put in `unit`; not in `arrived`
 */

/**
 * @typedef {CancelledButShippedItem | UnapprovedSubstitutionItem | UnmatchedShipmentItem
 *   | OverShipmentItem | DuplicateItem | OutstandingPoLineItem} Item
 */

/**
 * @typedef {{
 *   'cancelled-but-shipped': CancelledButShippedItem[],
 *   'unapproved-substitution': UnapprovedSubstitutionItem[],
 *   'unmatched-shipment': UnmatchedShipmentItem[],
 *   'over-shipment': OverShipmentItem[],
 *   duplicate: DuplicateItem[],
 *   'outstanding-po-line': OutstandingPoLineItem[]
 * }} Queues
 */

/**
 * An SO line with its order and the PO lines bought for it.
 * @typedef {{ order: Order, line: Line, poLines: PoLine[] }} Entry
 */

/** @typedef {(code: string) => Supplier} NameSupplier */

/**
 * Every supplier code the queues will name.
 * @param {{ orders: Order[], unmatched: Array<Pick<UnmatchedRow, 'supplier'>> }} facts
 * @returns {string[]}
 */
export function supplierCodes({ orders, unmatched }) {
  return [
    ...new Set([
      ...orders.flatMap((order) => order.poLines.map((poLine) => poLine.supplierCode)),
      ...unmatched.map((row) => row.supplier),
    ]),
  ];
}

/**
 * @param {{ orders: Order[], unmatched: UnmatchedRow[], supplierNames: Map<string, string> }} facts
 * @returns {Queues}
 */
export function deriveQueues({ orders, unmatched, supplierNames }) {
  /** @type {NameSupplier} */
  const supplier = (code) => ({ code, name: supplierNames.get(code) ?? code });
  /** @type {Entry[]} */
  const entries = orders.flatMap((order) =>
    order.lines.map((line) => ({ order, line, poLines: order.poLines.filter((poLine) => poLine.soLine === line.soLine) })),
  );
  return {
    'cancelled-but-shipped': cancelledButShipped(entries, supplier),
    'unapproved-substitution': unapprovedSubstitutions(entries, supplier),
    'unmatched-shipment': unmatched.map((row) => unmatchedShipment(row, supplier)),
    'over-shipment': overShipments(entries, supplier),
    duplicate: duplicates(entries, supplier),
    'outstanding-po-line': outstandingPoLines(entries, supplier),
  };
}

/**
 * @param {Entry} entry
 * @param {NameSupplier} supplier
 * @returns {LineFacts}
 */
const lineFacts = ({ order, line, poLines }, supplier) => ({
  soNumber: order.soNumber,
  soLine: line.soLine,
  customerName: order.customerName,
  part: line.part,
  description: line.description,
  suppliers: poLines.map(({ supplierCode, poNumber, poLine }) => ({ ...supplier(supplierCode), poNumber, poLine })),
});

/** @param {Entry} entry */
const lineRef = ({ order, line }) => `${order.soNumber}:${line.soLine}`;

/**
 * The line's holds under `code`, as one held list and one explanation.
 * @param {Line} line
 * @param {import('../../billing/domain/index.js').Hold['code']} code
 */
function heldUnder(line, code) {
  const holds = line.holds.filter((hold) => hold.code === code);
  return {
    holds,
    held: holds.map(({ qty, unit }) => ({ qty, unit })),
    explanation: holds.map((hold) => hold.explanation).join(' '),
  };
}

/**
 * @param {Entry[]} entries
 * @param {NameSupplier} supplier
 * @returns {CancelledButShippedItem[]}
 */
function cancelledButShipped(entries, supplier) {
  return entries.flatMap((entry) => {
    const { holds, held, explanation } = heldUnder(entry.line, 'CANCELLED_BUT_SHIPPED');
    return holds.length === 0
      ? []
      : [{ kind: 'cancelled-but-shipped', refId: lineRef(entry), ...lineFacts(entry, supplier), held, explanation }];
  });
}

/**
 * The parts that came instead are the engine's: only unapproved ones are held.
 * @param {Entry[]} entries
 * @param {NameSupplier} supplier
 * @returns {UnapprovedSubstitutionItem[]}
 */
function unapprovedSubstitutions(entries, supplier) {
  return entries.flatMap((entry) => {
    const { holds, held, explanation } = heldUnder(entry.line, 'SUBSTITUTION_UNAPPROVED');
    if (holds.length === 0) {
      return [];
    }
    const shippedParts = [...new Set(holds.flatMap((hold) => hold.shippedParts ?? []))];
    return [{ kind: 'unapproved-substitution', refId: lineRef(entry), ...lineFacts(entry, supplier), held, explanation, shippedParts }];
  });
}

/**
 * @param {UnmatchedRow} row
 * @param {NameSupplier} supplier
 * @returns {UnmatchedShipmentItem}
 */
const unmatchedShipment = (row, supplier) => ({
  kind: 'unmatched-shipment',
  refId: row.id,
  supplier: supplier(row.supplier),
  fileName: row.fileName,
  rowNumber: row.rowNumber,
  shipmentId: row.shipmentId,
  poNumber: row.poNumber,
  poLine: row.poLine,
  partShipped: row.partShipped,
  qty: row.qty,
  uom: row.uom,
  shipDate: row.shipDate,
  tracking: row.tracking,
});

/**
 * @param {Entry[]} entries
 * @param {NameSupplier} supplier
 * @returns {OverShipmentItem[]}
 */
function overShipments(entries, supplier) {
  return entries.flatMap((entry) => {
    const { ordered, shipped, unit, flags } = entry.line;
    return flags
      .filter((flag) => flag.code === 'OVER_SHIPPED')
      .map((flag) => ({
        kind: /** @type {const} */ ('over-shipment'),
        refId: lineRef(entry),
        ...lineFacts(entry, supplier),
        ordered,
        shipped,
        excess: flag.qty ?? shipped - ordered,
        unit,
        explanation: flag.explanation,
      }));
  });
}

/**
 * @param {Entry[]} entries
 * @param {NameSupplier} supplier
 * @returns {DuplicateItem[]}
 */
function duplicates(entries, supplier) {
  return entries.flatMap(({ order, line, poLines }) =>
    poLines.flatMap((poLine) =>
      poLine.shipmentLines.flatMap(({ id, duplicateOf, ...row }) =>
        duplicateOf
          ? [
              {
                kind: /** @type {const} */ ('duplicate'),
                refId: id,
                soNumber: order.soNumber,
                soLine: line.soLine,
                poNumber: poLine.poNumber,
                poLine: poLine.poLine,
                supplier: supplier(poLine.supplierCode),
                fileName: row.fileName,
                rowNumber: row.rowNumber,
                shipmentId: row.shipmentId,
                partShipped: row.partShipped,
                qty: row.qty,
                uom: row.uom,
                shipDate: row.shipDate,
                tracking: row.tracking,
                duplicateOf,
              },
            ]
          : [],
      ),
    ),
  );
}

/**
 * A PO line is outstanding while less has arrived against it than it ordered,
 * and its SO line still wants the goods. Its own figures count, not the SO
 * line's: one SO line can be bought on several POs.
 * @param {Entry[]} entries
 * @param {NameSupplier} supplier
 * @returns {OutstandingPoLineItem[]}
 */
function outstandingPoLines(entries, supplier) {
  return entries
    .filter(({ line }) => !line.cancelled)
    .flatMap(({ order, line, poLines }) =>
      poLines
        .filter(({ arrival }) => arrival.arrived < arrival.ordered)
        .map(({ poNumber, poLine, supplierCode, arrival }) => ({
          kind: /** @type {const} */ ('outstanding-po-line'),
          refId: `${poNumber}:${poLine}`,
          poNumber,
          poLine,
          supplier: supplier(supplierCode),
          soNumber: order.soNumber,
          soLine: line.soLine,
          customerName: order.customerName,
          part: line.part,
          description: line.description,
          ordered: arrival.ordered,
          arrived: arrival.arrived,
          outstanding: arrival.ordered - arrival.arrived,
          unit: arrival.unit,
          unconverted: arrival.unconverted,
        })),
    )
    .toSorted((a, b) => a.supplier.name.localeCompare(b.supplier.name) || a.poNumber.localeCompare(b.poNumber) || a.poLine - b.poLine);
}
