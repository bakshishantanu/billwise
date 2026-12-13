/** Audit events as the API answers them. */

/** @returns {import('../shared/queries.js').AuditEvent} the first invoice made on the demo data */
export const auditEvent = (changes = {}) => ({
  id: '65f0000000000000000000a1',
  at: '2026-12-12T09:00:00.000Z',
  actor: { id: 'u1', name: 'Neha Kulkarni' },
  action: 'invoice.created',
  entity: 'invoice',
  entityId: 'INV-1003',
  before: null,
  after: { soNumber: 'SO-5001', lines: [], totalPaise: 117_720_000 },
  ...changes,
});

const UPS = {
  soNumber: 'SO-5011',
  soLine: 1,
  orderedPart: 'UPS-1K',
  substitutePart: 'UPS-1K5',
  approvedBy: 'Leena Joshi',
  approvedOn: '2026-12-11',
  recordedBy: '65f0000000000000000000f1',
  sourceNote: '',
  active: true,
};

export const approvalRecorded = () =>
  auditEvent({ action: 'substitution.recorded', entity: 'substitution', entityId: '65f0000000000000000000b1', after: UPS });

export const approvalRevoked = () =>
  auditEvent({
    action: 'substitution.revoked',
    entity: 'substitution',
    entityId: '65f0000000000000000000b1',
    before: UPS,
    after: { ...UPS, active: false },
  });

/** @param {string} kind @param {string} refId @param {string} [note] */
export const exceptionHandled = (kind, refId, note = 'Vega collects them on Monday.') =>
  auditEvent({ action: 'exception.handled', entity: 'exception', entityId: `${kind}:${refId}`, after: { kind, refId, note } });

/** @param {object} after the policy that was 45 days and no partial invoices */
export const policyChanged = (after) =>
  auditEvent({
    action: 'customer.policy_changed',
    entity: 'customer',
    entityId: 'DECCAN',
    before: { allowPartialInvoices: false, paymentTermsDays: 45 },
    after: { allowPartialInvoices: false, paymentTermsDays: 45, ...after },
  });

export const fileImported = (counts = {}) =>
  auditEvent({
    action: 'import.completed',
    entity: 'import',
    entityId: 'vega_2026-12-11.csv',
    after: { supplier: 'VEGA', fileDate: '2026-12-11', rowsRead: 1, counted: 1, duplicatesIgnored: 0, ...counts },
  });

/** One page of them. @param {ReturnType<typeof auditEvent>[]} items */
export const auditLog = (items, changes = {}) => ({ items, page: 1, pageSize: 20, total: items.length, ...changes });
