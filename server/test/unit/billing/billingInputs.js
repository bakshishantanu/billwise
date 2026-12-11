/**
 * Small builders for engine inputs, so each test states only what matters.
 * Every SO line N gets one PO line (PO-9001, line N × 10) for the same part.
 */

/** @typedef {import('../../../src/modules/billing/domain/index.js').BillabilityInput} BillabilityInput */

export const PO = 'PO-9001';

/**
 * @param {Partial<import('../../../src/modules/billing/domain/index.js').SoLine>} [overrides]
 * @returns {import('../../../src/modules/billing/domain/index.js').SoLine}
 */
export function soLine(overrides = {}) {
  return {
    soLine: 1,
    part: 'WID-1',
    description: 'Widget, blue',
    qty: 10,
    unit: 'EA',
    unitPricePaise: 10_000,
    status: 'open',
    ...overrides,
  };
}

/**
 * A counted shipment line against SO line `soLineNo`'s PO line.
 * @param {number} soLineNo
 * @param {number} qty
 * @param {{ part?: string, normalisedPart?: string, uom?: string, poNumber?: string, poLine?: number }} [options]
 */
export function ship(soLineNo, qty, options = {}) {
  const part = options.part ?? 'WID-1';
  return {
    poNumber: options.poNumber ?? PO,
    poLine: options.poLine ?? soLineNo * 10,
    partShipped: part,
    normalisedPart: options.normalisedPart ?? part,
    qty,
    uom: options.uom ?? 'EA',
  };
}

/**
 * @param {number} soLineNo
 * @param {number} qty
 */
export function invoiced(soLineNo, qty) {
  return { soNumber: 'SO-1', soLine: soLineNo, qty };
}

/**
 * @param {object} [options]
 * @param {ReturnType<typeof soLine>[]} [options.lines]
 * @param {ReturnType<typeof ship>[]} [options.shipments]
 * @param {ReturnType<typeof invoiced>[]} [options.invoices]
 * @param {BillabilityInput['approvals']} [options.approvals]
 * @param {BillabilityInput['conversions']} [options.conversions]
 * @param {boolean} [options.allowPartialInvoices]
 * @param {BillabilityInput['customer']['billingContact']} [options.billingContact]
 * @returns {BillabilityInput}
 */
export function inputs({
  lines = [soLine()],
  shipments = [],
  invoices = [],
  approvals = [],
  conversions = [],
  allowPartialInvoices = true,
  billingContact = { name: 'Asha', email: 'asha@example.com' },
} = {}) {
  return {
    order: { soNumber: 'SO-1', customerCode: 'ACME', lines },
    customer: { code: 'ACME', name: 'Acme Labs', billingContact, policy: { allowPartialInvoices } },
    poLines: lines.map((line) => ({
      poNumber: PO,
      poLine: line.soLine * 10,
      soNumber: 'SO-1',
      soLine: line.soLine,
      part: line.part,
      supplierPart: `VG-${line.part}`,
    })),
    shipmentLines: shipments,
    invoiceLines: invoices,
    approvals,
    conversions,
  };
}
