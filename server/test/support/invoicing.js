import { randomUUID } from 'node:crypto';

/**
 * Invoice requests as Neha (billing) on a seeded app.
 * @param {Awaited<ReturnType<typeof import('./seededApp.js').startSeededApp>>} api
 */
export function invoicingOn(api) {
  const model = (name) => api.connection.model(name);
  return {
    /**
     * @param {string} soNumber
     * @param {Array<[soLine: number, qty: number]>} lines
     * @param {string} [key] a new one unless given
     */
    create: (soNumber, lines, key = randomUUID()) =>
      api
        .signedIn('neha')
        .post('/api/invoices')
        .set('Idempotency-Key', key)
        .send({ soNumber, lines: lines.map(([soLine, qty]) => ({ soLine, qty })) }),

    /** Numbers of the invoices created since the seed data was loaded. */
    created: async () => {
      const invoices = await model('Invoice').find({ idempotencyKey: { $exists: true } }).sort({ invoiceNumber: 1 });
      return invoices.map((invoice) => invoice.invoiceNumber);
    },

    auditEvents: () => model('AuditEvent').find().select('-_id -__v').lean(),

    /** Forgets every invoice created since the seed data was loaded. */
    reset: async () => {
      await model('Invoice').deleteMany({ idempotencyKey: { $exists: true } });
      await model('AuditEvent').deleteMany({});
      await model('Counter').updateOne({ _id: 'invoice' }, { seq: 1002 });
    },
  };
}
