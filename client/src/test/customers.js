/** @returns {import('../shared/queries.js').Customer} one customer, as the API answers it */
export const customer = (changes = {}) => ({
  code: 'DECCAN',
  name: 'Deccan Institute of Science',
  billingContact: { name: 'Meera Joshi', email: 'accounts@deccanscience.example' },
  billingNotes: 'One invoice per order.\nAP rejects partial invoices.',
  policy: { allowPartialInvoices: false, paymentTermsDays: 45 },
  ...changes,
});

/** One page of them. @param {ReturnType<typeof customer>[]} items */
export const customerList = (items) => ({ items, page: 1, pageSize: 20, total: items.length });
