import { AppError } from '../../../shared/errors.js';

/**
 * Takes an approval back: goods shipped under it are held again. Refused once
 * any of them is invoiced, because the invoice would then bill goods the
 * customer never agreed to. The record itself stays.
 * @param {{
 *   approvals: Pick<import('./ports.js').Approvals, 'findById' | 'deactivate'>,
 *   isSubstituteInvoiced: import('./ports.js').IsSubstituteInvoiced,
 *   recordAuditEvent: import('../../audit/application/recordAuditEvent.js').RecordAuditEvent,
 *   inTransaction: import('./ports.js').InTransaction
 * }} deps
 */
export function createRevokeApproval({ approvals, isSubstituteInvoiced, recordAuditEvent, inTransaction }) {
  /**
   * @param {import('./ports.js').Viewer} viewer
   * @param {string} id
   * @returns {Promise<import('./ports.js').StoredApproval>}
   */
  return (viewer, id) =>
    inTransaction(async (session) => {
      const stored = await approvals.findById(id, session);
      if (!stored) {
        throw new AppError('NOT_FOUND', 'No substitute approval with this id.', { status: 404 });
      }
      const { id: entityId, ...before } = stored;
      if (!before.active) {
        throw new AppError('ALREADY_REVOKED', 'This approval is already revoked.', { status: 409 });
      }
      if (await isSubstituteInvoiced(viewer, before, session)) {
        const { substitutePart, soNumber, soLine } = before;
        const message = `${substitutePart} on ${soNumber} line ${soLine} is already invoiced, so its approval can't be revoked.`;
        throw new AppError('SUBSTITUTE_INVOICED', message, { status: 409 });
      }
      await approvals.deactivate(id, session);
      const after = { ...before, active: false };
      await recordAuditEvent(
        { actorId: viewer.id, action: 'substitution.revoked', entity: 'substitution', entityId, before, after },
        session,
      );
      return { id: entityId, ...after };
    });
}
