/**
 * What counts as handled: an item whose kind and refId have an acknowledgement.
 * @typedef {import('./queues.js').Kind} Kind
 * @typedef {import('./queues.js').Item} Item
 * @typedef {import('./queues.js').Queues} Queues
 */

/**
 * @typedef {object} Ack
 * @property {Kind} kind
 * @property {string} refId
 * @property {string} note
 * @property {{ id: string, name: string }} handledBy
 * @property {string} handledAt ISO time
 */

/** @typedef {Ack & { item: Item | null }} HandledItem `item` is null once nothing matches the refId any more */

/** @param {{ kind: Kind, refId: string }} item */
const ackKey = ({ kind, refId }) => `${kind}|${refId}`;

/**
 * @param {Queues} queues
 * @param {Kind} kind
 * @param {string} refId
 * @returns {Item | null}
 */
export function findItem(queues, kind, refId) {
  /** @type {Item[]} */
  const items = queues[kind];
  return items.find((item) => item.refId === refId) ?? null;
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
  /** @template {Item} T @param {T[]} items */
  const open = (items) => items.filter((item) => !acked.has(ackKey(item)));
  /** @type {Queues} */
  const left = {
    'cancelled-but-shipped': open(queues['cancelled-but-shipped']),
    'unapproved-substitution': open(queues['unapproved-substitution']),
    'unmatched-shipment': open(queues['unmatched-shipment']),
    'over-shipment': open(queues['over-shipment']),
    duplicate: open(queues.duplicate),
    'outstanding-po-line': open(queues['outstanding-po-line']),
  };
  const handled = acks
    .map((ack) => ({ ...ack, item: findItem(queues, ack.kind, ack.refId) }))
    .toSorted((a, b) => b.handledAt.localeCompare(a.handledAt));
  return { queues: left, handled };
}
