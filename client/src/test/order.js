/** One sales order and its invoice preview, as the API answers them. */

const supplier = { code: 'ARAVALI', name: 'Aravali Distribution' };

const shipment = (changes) => ({
  id: changes.shipmentId,
  shipDate: '2026-11-30',
  carrier: 'BlueDart',
  tracking: 'AD4410287',
  partShipped: 'MON-24',
  qty: 12,
  uom: 'EA',
  counted: true,
  duplicateOf: null,
  ...changes,
});

const FIRST_ROW = { fileName: 'aravali_2026-12-01.csv', rowNumber: 4, shipmentId: 'ARV-30415' };

/** @returns {import('../shared/queries.js').OrderView['lines'][number]} */
export const orderLine = (changes = {}) => ({
  soLine: 1,
  status: 'PARTIALLY_SHIPPED',
  part: 'MON-24',
  description: '24″ monitor',
  unit: 'EA',
  unitPricePaise: 1_375_000,
  lineNote: '',
  ordered: 24,
  shipped: 12,
  invoiced: 0,
  billable: 12,
  billablePaise: 16_500_000,
  invoicedPaise: 0,
  outstandingPaise: 16_500_000,
  holds: [],
  flags: [{ code: 'DUPLICATE_SHIPMENT_IGNORED', qty: 12, explanation: 'A resent row was ignored.' }],
  notes: [],
  trace: {
    poLines: [
      {
        poNumber: 'PO-7003',
        poLine: 10,
        supplier,
        supplierPart: 'MON-24',
        qty: 24,
        uom: 'EA',
        shipmentLines: [
          shipment(FIRST_ROW),
          shipment({ fileName: 'aravali_2026-12-04.csv', rowNumber: 3, shipmentId: 'ARV-30491', counted: false, duplicateOf: FIRST_ROW }),
        ],
      },
    ],
    invoiceLines: [],
  },
  ...changes,
});

/** @returns {import('../shared/queries.js').OrderView} */
export const order = (changes = {}) => ({
  soNumber: 'SO-5002',
  customerPo: 'SGH-IT-4471',
  rep: { id: 'u4', name: 'Kavya Iyer' },
  customer: {
    code: 'SAHYADRI',
    name: 'Sahyadri General Hospital',
    billingContact: { name: 'Anil Kale', email: 'ap@sahyadrihospital.example' },
    policy: { allowPartialInvoices: true, paymentTermsDays: 30 },
  },
  status: { code: 'READY_TO_BILL', label: 'Ready to bill' },
  complete: false,
  warnings: [],
  totals: {
    billablePaise: 16_500_000,
    invoicedPaise: 0,
    outstandingPaise: 16_500_000,
    heldPaise: 0,
    heldByReason: {},
    unvaluedHolds: 0,
  },
  lines: [orderLine()],
  ...changes,
});

/** The same order with everything it shipped held back. */
export const heldOrder = () =>
  order({
    status: { code: 'ON_HOLD', reason: 'SUBSTITUTION_UNAPPROVED', label: 'On hold (wrong part shipped)' },
    totals: { ...order().totals, billablePaise: 0, heldPaise: 16_500_000 },
    lines: [
      orderLine({
        status: 'SUBSTITUTION_UNAPPROVED',
        billable: 0,
        billablePaise: 0,
        flags: [],
        holds: [
          {
            code: 'SUBSTITUTION_UNAPPROVED',
            qty: 12,
            unit: 'EA',
            amountPaise: 16_500_000,
            owner: 'purchasing',
            shippedParts: ['MON-24X'],
            explanation: 'No substitution approval is on record.',
          },
        ],
      }),
    ],
  });

/** @returns {import('../shared/queries.js').InvoicePreview} */
export const preview = (changes = {}) => ({
  soNumber: 'SO-5002',
  customerPo: 'SGH-IT-4471',
  customer: { code: 'SAHYADRI', name: 'Sahyadri General Hospital', billingContact: order().customer.billingContact },
  allowPartialInvoices: true,
  warnings: [],
  lines: [
    {
      soLine: 1,
      part: 'MON-24',
      description: '24″ monitor',
      unit: 'EA',
      qty: 12,
      unitPricePaise: 1_375_000,
      amountPaise: 16_500_000,
      note: '',
    },
    {
      soLine: 2,
      part: 'PH-MTR',
      description: 'pH meter, benchtop',
      unit: 'EA',
      qty: 5,
      unitPricePaise: 1_820_000,
      amountPaise: 9_100_000,
      note: 'ordered PH-MTR, shipped approved substitute PH-MTR-B',
    },
  ],
  totalPaise: 25_600_000,
  ...changes,
});
