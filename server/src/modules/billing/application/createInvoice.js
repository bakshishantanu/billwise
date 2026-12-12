import { isoDayInIndia } from '../../../shared/clock.js';
import { AppError } from '../../../shared/errors.js';
import { checkInvoiceRequest } from '../domain/index.js';
import { billableQuantities, invoiceLines, invoicePreview, totalOf } from './invoiceViews.js';

/**
 * @typedef {object} InvoiceRequest
 * @property {string} soNumber
 * @property {Array<{ soLine: number, qty: number }>} lines at most one entry per SO line
 */

/**
 * Creates an invoice for billable quantities of one sales order (design §7.4).
 * @param {{
 *   loadOrder: import('./loadOrder.js').LoadOrder,
 *   invoices: Pick<import('./ports.js').Invoices, 'findByKey' | 'takeNumber' | 'insert'>,
 *   recordAuditEvent: import('../../audit/application/recordAuditEvent.js').RecordAuditEvent,
 *   inTransaction: import('./ports.js').InTransaction,
 *   clock: import('../../../shared/clock.js').Clock
 * }} deps
 */
export function createCreateInvoice({ loadOrder, invoices, recordAuditEvent, inTransaction, clock }) {
  /**
   * The answer when this key already has an invoice, or null when it has none.
   * @param {string} key
   * @param {InvoiceRequest} request
   */
  async function earlierAnswer(key, request) {
    const earlier = await invoices.findByKey(key);
    if (!earlier) {
      return null;
    }
    if (!isSameRequest(earlier, request)) {
      throw new AppError('IDEMPOTENCY_KEY_REUSED', 'This request key was already used for a different invoice.', {
        status: 409,
      });
    }
    return { invoice: earlier, created: false };
  }

  /**
   * The number comes first because taking it is also the lock. Of two creates at
   * once, one has to wait for the other to commit and then starts again from the
   * top, so the figures it reads include the other's invoice. Taken last, both
   * could read the same quantity as billable, and bill it twice. A failed check
   * leaves no gap: the number goes back when the transaction is undone.
   * @param {import('./ports.js').Viewer} viewer
   * @param {string} key
   * @param {InvoiceRequest} request
   */
  const createNew = (viewer, key, request) =>
    inTransaction(async (session) => {
      const invoiceNumber = await invoices.takeNumber(session);
      const loaded = await loadOrder(viewer, request.soNumber);
      assertInvoiceable(loaded, request);
      const { soNumber, customerPo } = loaded.order;
      const { code, name } = loaded.customer;
      const lines = invoiceLines(loaded, request.lines);
      const totalPaise = totalOf(lines);
      const createdAt = clock.now();
      const invoice = {
        invoiceNumber,
        soNumber,
        customerPo,
        customer: { code, name },
        invoiceDate: isoDayInIndia(createdAt),
        lines,
        totalPaise,
      };
      await invoices.insert(invoice, { idempotencyKey: key, createdBy: viewer.id, createdAt }, session);
      await recordAuditEvent(
        {
          actorId: viewer.id,
          action: 'invoice.created',
          entity: 'invoice',
          entityId: invoiceNumber,
          before: null,
          after: { soNumber, lines, totalPaise },
        },
        session,
      );
      return invoice;
    });

  /**
   * @param {import('./ports.js').Viewer} viewer
   * @param {string} key idempotency key
   * @param {InvoiceRequest} request
   * @returns {Promise<{ invoice: import('./views.js').InvoiceView, created: boolean }>}
   */
  return async (viewer, key, request) => {
    const earlier = await earlierAnswer(key, request);
    if (earlier) {
      return earlier;
    }
    try {
      return { invoice: await createNew(viewer, key, request), created: true };
    } catch (error) {
      // A request with the same key may have won the race. Then this one failed on
      // the key, or on quantities the winner used up; either way it gets that invoice.
      const winner = await earlierAnswer(key, request);
      if (winner) {
        return winner;
      }
      throw error;
    }
  };
}

/**
 * @param {import('./loadBillability.js').OrderWithBillability} loaded
 * @param {InvoiceRequest} request
 */
function assertInvoiceable(loaded, request) {
  const problem = checkInvoiceRequest({
    requested: request.lines,
    billable: billableQuantities(loaded),
    allowPartialInvoices: loaded.customer.policy.allowPartialInvoices,
  });
  if (problem === 'BILLABLE_CHANGED') {
    throw new AppError('BILLABLE_CHANGED', 'What can be invoiced on this order has changed. Review the new figures.', {
      status: 409,
      details: [invoicePreview(loaded)],
    });
  }
  if (problem === 'PARTIAL_NOT_ALLOWED') {
    const { name } = loaded.customer;
    const message = `${name} does not accept partial invoices: invoice every billable line in full.`;
    throw new AppError('VALIDATION_FAILED', message, { status: 422, details: [{ path: 'body.lines', message }] });
  }
}

/**
 * Lines by number, then quantity, so the order they were sent in doesn't matter.
 * @param {InvoiceRequest['lines']} lines
 */
const quantitiesKey = (lines) =>
  lines
    .map(({ soLine, qty }) => `${soLine}×${qty}`)
    .toSorted()
    .join();

/**
 * @param {import('./ports.js').Invoice} invoice
 * @param {InvoiceRequest} request
 */
const isSameRequest = (invoice, request) =>
  invoice.soNumber === request.soNumber && quantitiesKey(invoice.lines) === quantitiesKey(request.lines);
