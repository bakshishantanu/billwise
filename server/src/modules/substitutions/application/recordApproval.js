import { isoDayInIndia } from '../../../shared/clock.js';
import { AppError } from '../../../shared/errors.js';

/** @typedef {Pick<import('./ports.js').SubstitutionApproval, 'soNumber' | 'soLine' | 'substitutePart' | 'approvedBy' | 'approvedOn' | 'sourceNote'>} ApprovalRequest */

/**
 * Records that a customer accepts a substitute part on one SO line. Goods held
 * because of that part count from the next read on: no figure is stored.
 * @param {{
 *   approvals: Pick<import('./ports.js').Approvals, 'insert'>,
 *   getSalesOrder: (viewer: import('./ports.js').Viewer, soNumber: string) => Promise<import('./ports.js').SalesOrder | null>,
 *   findPoLines: (soNumbers: string[]) => Promise<import('./ports.js').PoLine[]>,
 *   findOwnPartNumber: import('./ports.js').FindOwnPartNumber,
 *   recordAuditEvent: import('../../audit/application/recordAuditEvent.js').RecordAuditEvent,
 *   inTransaction: import('./ports.js').InTransaction,
 *   clock: import('../../../shared/clock.js').Clock
 * }} deps
 */
export function createRecordApproval({
  approvals,
  getSalesOrder,
  findPoLines,
  findOwnPartNumber,
  recordAuditEvent,
  inTransaction,
  clock,
}) {
  /**
   * The substitute as the rules engine will compare it. People copy part
   * numbers from the supplier's papers, so its prefix may still be on.
   * @param {ApprovalRequest} request
   */
  async function ownPartNumber({ soNumber, soLine, substitutePart }) {
    const poLines = await findPoLines([soNumber]);
    const suppliers = new Set(poLines.filter((line) => line.soLine === soLine).map((line) => line.supplierCode));
    let part = substitutePart.toUpperCase();
    for (const supplier of suppliers) {
      part = await findOwnPartNumber(part, supplier);
    }
    return part;
  }

  /**
   * @param {import('./ports.js').Viewer} viewer
   * @param {ApprovalRequest} request
   * @returns {Promise<import('./ports.js').StoredApproval>}
   */
  return async (viewer, request) => {
    const { soNumber, soLine, approvedBy, approvedOn, sourceNote } = request;
    if (approvedOn > isoDayInIndia(clock.now())) {
      throw invalid('approvedOn', 'The approval date is in the future.');
    }
    const order = await getSalesOrder(viewer, soNumber);
    if (!order) {
      throw invalid('soNumber', 'No sales order with this number.');
    }
    const line = order.lines.find((candidate) => candidate.soLine === soLine);
    if (!line) {
      throw invalid('soLine', `${soNumber} has no line ${soLine}.`);
    }
    if (line.status === 'cancelled') {
      throw invalid('soLine', `Line ${soLine} is cancelled, so nothing on it can be billed.`);
    }
    const substitutePart = await ownPartNumber(request);
    if (substitutePart === '' || substitutePart === line.part.toUpperCase()) {
      throw invalid('substitutePart', `Give the part that came instead of ${line.part}.`);
    }
    const approval = {
      soNumber,
      soLine,
      orderedPart: line.part,
      substitutePart,
      approvedBy,
      approvedOn,
      recordedBy: viewer.id,
      sourceNote,
      active: true,
    };

    return inTransaction(async (session) => {
      const stored = await approvals.insert(approval, session);
      if (!stored) {
        const message = `${substitutePart} is already approved for ${soNumber} line ${soLine}.`;
        throw new AppError('ALREADY_APPROVED', message, { status: 409 });
      }
      await recordAuditEvent(
        {
          actorId: viewer.id,
          action: 'substitution.recorded',
          entity: 'substitution',
          entityId: stored.id,
          before: null,
          after: approval,
        },
        session,
      );
      return stored;
    });
  };
}

/**
 * @param {keyof ApprovalRequest} field
 * @param {string} message
 */
const invalid = (field, message) =>
  new AppError('VALIDATION_FAILED', message, { status: 422, details: [{ path: `body.${field}`, message }] });
