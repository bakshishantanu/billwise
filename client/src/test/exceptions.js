/** Exception items as the API answers them, shaped like the seed's. */

const VEGA = { code: 'VEGA', name: 'Vega Scientific' };
const ARAVALI = { code: 'ARAVALI', name: 'Aravali Distribution' };

export const cancelledButShipped = (changes = {}) => ({
  kind: 'cancelled-but-shipped',
  refId: 'SO-5004:2',
  soNumber: 'SO-5004',
  soLine: 2,
  customerName: 'Pune Municipal Labs',
  part: 'LBL-PRN',
  description: 'Label printer',
  suppliers: [{ ...VEGA, poNumber: 'PO-7005', poLine: 2 }],
  held: [{ qty: 2, unit: 'EA' }],
  explanation: 'Line 2 was cancelled, but 2 × label printer were shipped. They need to go back to the supplier.',
  ...changes,
});

export const unapprovedSubstitution = (changes = {}) => ({
  kind: 'unapproved-substitution',
  refId: 'SO-5011:1',
  soNumber: 'SO-5011',
  soLine: 1,
  customerName: 'Western Ghats Research',
  part: 'UPS-1K',
  description: 'UPS 1 kVA',
  suppliers: [{ ...VEGA, poNumber: 'PO-7013', poLine: 1 }],
  shippedParts: ['VG-UPS-1K5'],
  held: [{ qty: 4, unit: 'EA' }],
  explanation: 'VG-UPS-1K5 shipped instead of the ordered UPS-1K.',
  ...changes,
});

export const duplicate = (changes = {}) => ({
  kind: 'duplicate',
  refId: '65f0000000000000000000aa',
  soNumber: 'SO-5002',
  soLine: 1,
  poNumber: 'PO-7003',
  poLine: 10,
  supplier: ARAVALI,
  fileName: 'aravali_2026-12-04.csv',
  rowNumber: 3,
  shipmentId: 'ARV-30491',
  partShipped: 'MON-24',
  qty: 12,
  uom: 'EA',
  shipDate: '2026-11-30',
  tracking: 'AD4410287',
  duplicateOf: { fileName: 'aravali_2026-12-01.csv', rowNumber: 2, shipmentId: 'ARV-30410' },
  ...changes,
});

export const unmatchedShipment = (changes = {}) => ({
  kind: 'unmatched-shipment',
  refId: '65f0000000000000000000bb',
  supplier: ARAVALI,
  fileName: 'aravali_2026-12-11.csv',
  rowNumber: 2,
  shipmentId: 'ARV-30602',
  poNumber: 'PO-7999',
  poLine: 1,
  partShipped: 'LBL-PRN',
  qty: 1,
  uom: 'EA',
  shipDate: '2026-12-10',
  tracking: 'AD4411780',
  ...changes,
});

export const overShipment = (changes = {}) => ({
  kind: 'over-shipment',
  refId: 'SO-5002:2',
  soNumber: 'SO-5002',
  soLine: 2,
  customerName: 'Sahyadri General Hospital',
  part: 'UPS-1K',
  description: 'UPS 1 kVA',
  suppliers: [{ ...ARAVALI, poNumber: 'PO-7003', poLine: 20 }],
  ordered: 10,
  shipped: 12,
  excess: 2,
  unit: 'EA',
  explanation: '12 shipped against 10 ordered.',
  ...changes,
});

export const outstandingPoLine = (changes = {}) => ({
  kind: 'outstanding-po-line',
  refId: 'PO-7002:1',
  poNumber: 'PO-7002',
  poLine: 1,
  supplier: VEGA,
  soNumber: 'SO-5001',
  soLine: 2,
  customerName: 'Deccan Institute of Science',
  part: 'DCK-USBC',
  description: 'USB-C dock',
  ordered: 6,
  arrived: 0,
  outstanding: 6,
  unit: 'EA',
  unconverted: [],
  ...changes,
});

/** The answer of GET /api/exceptions. */
export const exceptionList = ({ queues = {}, handled = [] } = {}) => ({
  queues: {
    'cancelled-but-shipped': [],
    'unapproved-substitution': [],
    'unmatched-shipment': [],
    'over-shipment': [],
    duplicate: [],
    'outstanding-po-line': [],
    ...queues,
  },
  handled,
});

/** What the seed data gives. */
export const seedExceptions = () =>
  exceptionList({
    queues: {
      'cancelled-but-shipped': [cancelledButShipped()],
      'unapproved-substitution': [unapprovedSubstitution()],
      duplicate: [duplicate()],
      'outstanding-po-line': [
        outstandingPoLine({ refId: 'PO-7003:10', poNumber: 'PO-7003', poLine: 10, supplier: ARAVALI, soNumber: 'SO-5002', part: 'MON-24', ordered: 24, arrived: 12, outstanding: 12 }),
        outstandingPoLine(),
      ],
    },
  });
