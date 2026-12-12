/** @type {import('../shared/queries.js').InvoiceView} */
export const invoice = {
  invoiceNumber: 'INV-1001',
  invoiceDate: '2026-12-03',
  soNumber: 'SO-5010',
  customerPo: 'KAU/LAB/26-0907',
  customer: { code: 'KONKAN', name: 'Konkan Agricultural University' },
  lines: [
    {
      soLine: 1,
      part: 'CEN-MINI',
      description: 'Mini centrifuge, 6-place',
      unit: 'EA',
      qty: 2,
      unitPricePaise: 2_490_000,
      amountPaise: 4_980_000,
      note: 'shipped approved substitute',
    },
  ],
  totalPaise: 4_980_000,
};
