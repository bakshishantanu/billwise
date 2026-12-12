/**
 * The purchasing exceptions queues (design §7.6), worked out afresh from the
 * rules engine's figures and the shipment rows. Nothing here is stored except
 * the acknowledgements, which only decide what counts as handled.
 *
 * The types below describe only what this module reads; the billing and
 * shipments modules hand over values of these shapes.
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
 * @typedef {object} Line
 * @property {number} soLine
 * @property {string} part
 * @property {string} description
 * @property {string} unit
 * @property {boolean} cancelled
 * @property {number} ordered
 * @property {number} shipped counted, in `unit`
 * @property {Array<{ code: string, qty: number, unit: string, explanation: string }>} holds
 * @property {Array<{ code: string, qty?: number, explanation: string }>} flags
 */

/**
 * @typedef {object} Row
 * @property {string} id
 * @property {string} fileName
 * @property {number} rowNumber
 * @property {string} shipmentId
 * @property {string} partShipped
 * @property {string} normalisedPart
 * @property {number} qty
 * @property {string} uom
 * @property {string} shipDate
 * @property {string} tracking
 * @property {boolean} counted
 * @property {{ fileName: string, rowNumber: number, shipmentId: string } | null} duplicateOf
 */

/**
 * @typedef {object} PoLine
 * @property {string} poNumber
 * @property {number} poLine
 * @property {number} soLine
 * @property {string} supplierCode
 * @property {Row[]} shipmentLines
 */

/**
 * @typedef {object} Order
 * @property {string} soNumber
 * @property {string} customerName
 * @property {Line[]} lines
 * @property {PoLine[]} poLines
 */

/**
 * @typedef {object} UnmatchedRow
 * @property {string} id
 * @property {string} supplier supplier code
 * @property {string} fileName
 * @property {number} rowNumber
 * @property {string} shipmentId
 * @property {string} poNumber
 * @property {number} poLine
 * @property {string} partShipped
 * @property {number} qty
 * @property {string} uom
 * @property {string} shipDate
 * @property {string} tracking
 */

/** @typedef {{ code: string, name: string }} Supplier */

/** @typedef {{ kind: Kind, refId: string } & Record<string, unknown>} Item */

/** @typedef {Record<Kind, Item[]>} Queues */

/**
 * @typedef {object} Ack
 * @property {Kind} kind
 * @property {string} refId
 * @property {string} note
 * @property {{ id: string, name: string }} handledBy
 * @property {string} handledAt ISO time
 */

/** @typedef {Ack & { item: Item | null }} HandledItem `item` is null once nothing matches the refId any more */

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
  /** @param {string} code @returns {Supplier} */
  const supplier = (code) => ({ code, name: supplierNames.get(code) ?? code });

  const lines = orders.flatMap((order) =>
    order.lines.map((line) => ({
      order,
      line,
      poLines: order.poLines.filter((poLine) => poLine.soLine === line.soLine),
    })),
  );

  /**
   * What every line-based item says about its SO line.
   * @param {typeof lines[number]} entry
   * @param {Kind} kind
   */
  const lineItem = ({ order, line, poLines }, kind) => ({
    kind,
    refId: `${order.soNumber}:${line.soLine}`,
    soNumber: order.soNumber,
    soLine: line.soLine,
    customerName: order.customerName,
    part: line.part,
    description: line.description,
    suppliers: poLines.map(({ supplierCode, poNumber, poLine }) => ({ ...supplier(supplierCode), poNumber, poLine })),
  });

  /**
   * An item for each line holding quantity under `code`.
   * @param {Kind} kind
   * @param {string} code
   * @param {(entry: typeof lines[number]) => Record<string, unknown>} [extra]
   */
  const heldUnder = (kind, code, extra = () => ({})) =>
    lines.flatMap((entry) => {
      const holds = entry.line.holds.filter((hold) => hold.code === code);
      if (holds.length === 0) {
        return [];
      }
      return [
        {
          ...lineItem(entry, kind),
          ...extra(entry),
          held: holds.map(({ qty, unit }) => ({ qty, unit })),
          explanation: holds.map((hold) => hold.explanation).join(' '),
        },
      ];
    });

  return {
    'cancelled-but-shipped': heldUnder('cancelled-but-shipped', 'CANCELLED_BUT_SHIPPED'),
    'unapproved-substitution': heldUnder('unapproved-substitution', 'SUBSTITUTION_UNAPPROVED', ({ line, poLines }) => ({
      shippedParts: [
        ...new Set(
          poLines
            .flatMap((poLine) => poLine.shipmentLines)
            .filter((row) => row.counted && row.normalisedPart.toUpperCase() !== line.part.toUpperCase())
            .map((row) => row.partShipped),
        ),
      ],
    })),
    'unmatched-shipment': unmatched.map((row) => ({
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
    })),
    'over-shipment': lines.flatMap((entry) =>
      entry.line.flags
        .filter((flag) => flag.code === 'OVER_SHIPPED')
        .map((flag) => ({
          ...lineItem(entry, 'over-shipment'),
          ordered: entry.line.ordered,
          shipped: entry.line.shipped,
          excess: flag.qty ?? entry.line.shipped - entry.line.ordered,
          unit: entry.line.unit,
          explanation: flag.explanation,
        })),
    ),
    duplicate: lines.flatMap(({ order, line, poLines }) =>
      poLines.flatMap((poLine) =>
        poLine.shipmentLines
          .filter((row) => row.duplicateOf)
          .map(({ id, fileName, rowNumber, shipmentId, partShipped, qty, uom, shipDate, tracking, duplicateOf }) => ({
            kind: 'duplicate',
            refId: id,
            soNumber: order.soNumber,
            soLine: line.soLine,
            poNumber: poLine.poNumber,
            poLine: poLine.poLine,
            supplier: supplier(poLine.supplierCode),
            fileName,
            rowNumber,
            shipmentId,
            partShipped,
            qty,
            uom,
            shipDate,
            tracking,
            duplicateOf,
          })),
      ),
    ),
    'outstanding-po-line': lines
      .filter(({ line }) => !line.cancelled && line.shipped < line.ordered)
      .flatMap(({ order, line, poLines }) =>
        poLines.map((poLine) => ({
          kind: 'outstanding-po-line',
          refId: `${poLine.poNumber}:${poLine.poLine}`,
          poNumber: poLine.poNumber,
          poLine: poLine.poLine,
          supplier: supplier(poLine.supplierCode),
          soNumber: order.soNumber,
          soLine: line.soLine,
          customerName: order.customerName,
          part: line.part,
          description: line.description,
          ordered: line.ordered,
          shipped: line.shipped,
          outstanding: line.ordered - line.shipped,
          unit: line.unit,
        })),
      )
      .toSorted(
        (a, b) =>
          a.supplier.name.localeCompare(b.supplier.name) || a.poNumber.localeCompare(b.poNumber) || a.poLine - b.poLine,
      ),
  };
}

/**
 * @param {Queues} queues
 * @param {Kind} kind
 * @param {string} refId
 * @returns {Item | null}
 */
export function findItem(queues, kind, refId) {
  return queues[kind].find((item) => item.refId === refId) ?? null;
}

/**
 * Moves every acknowledged item out of its queue into `handled`, newest first.
 * An acknowledgement stays even when its item has since gone.
 * @param {Queues} queues
 * @param {Ack[]} acks
 * @returns {{ queues: Queues, handled: HandledItem[] }}
 */
export function splitHandled(queues, acks) {
  const acked = new Set(acks.map(ackKey));
  /** @type {Queues} */
  const open = { ...queues };
  for (const kind of KINDS) {
    open[kind] = queues[kind].filter((item) => !acked.has(ackKey(item)));
  }
  const handled = acks
    .map((ack) => ({ ...ack, item: findItem(queues, ack.kind, ack.refId) }))
    .toSorted((a, b) => b.handledAt.localeCompare(a.handledAt));
  return { queues: open, handled };
}

/** @param {{ kind: Kind, refId: string }} item */
const ackKey = ({ kind, refId }) => `${kind}|${refId}`;
