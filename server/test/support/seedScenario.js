/**
 * Test-only loader: reads data/seed (and optional demo files) straight from
 * disk and builds the rules engine's inputs, with no database. Shipment lines
 * go through the shipments domain's classifier, as the import pipeline's do.
 */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'csv-parse/sync';
import { parsePaise } from '../../src/modules/billing/domain/money.js';
import { classifyShipmentLines } from '../../src/modules/shipments/domain/classifyShipmentLines.js';

export const DATA_DIR = path.resolve(import.meta.dirname, '../../../data');
export const SEED_DIR = path.join(DATA_DIR, 'seed');
const SHIPMENT_FILE = /^[a-z]+_(\d{4}-\d{2}-\d{2})\.csv$/;

/** @typedef {import('../../src/modules/billing/domain/index.js').BillabilityInput} BillabilityInput */

/**
 * @param {string} file
 * @returns {Array<Record<string, string>>}
 */
export function readCsv(file) {
  return parse(readFileSync(file, 'utf8'), { columns: true, skip_empty_lines: true, trim: true });
}

/**
 * @param {string} name
 * @returns {any}
 */
export function readJson(name) {
  return JSON.parse(readFileSync(path.join(SEED_DIR, name), 'utf8'));
}

/** @param {string} file */
const fileDate = (file) => SHIPMENT_FILE.exec(path.basename(file))?.[1] ?? '';

/**
 * @param {string[]} [extraShipmentFiles] absolute paths imported after the seed files (e.g. demo uploads)
 */
export function loadSeedScenario(extraShipmentFiles = []) {
  /** @type {Array<{ code: string, name: string, billingContact: { name: string, email: string } | null, policy: { allowPartialInvoices: boolean } }>} */
  const customers = readJson('customers.json');
  /** @type {Array<{ code: string, partPrefix: string }>} */
  const suppliers = readJson('suppliers.json');
  const prefixOf = new Map(suppliers.map((supplier) => [supplier.code, supplier.partPrefix]));

  /** @type {Map<string, BillabilityInput['order']>} */
  const orders = new Map();
  for (const row of readCsv(path.join(SEED_DIR, 'sales-orders.csv'))) {
    const order = orders.get(row.so_number) ?? { soNumber: row.so_number, customerCode: row.customer_code, lines: [] };
    order.lines.push({
      soLine: Number(row.so_line),
      part: row.part,
      description: row.description,
      qty: Number(row.qty),
      unit: row.unit,
      unitPricePaise: parsePaise(row.unit_price),
      status: row.line_status === 'cancelled' ? 'cancelled' : 'open',
    });
    orders.set(row.so_number, order);
  }

  const poLines = readCsv(path.join(SEED_DIR, 'purchase-orders.csv')).map((row) => ({
    poNumber: row.po_number,
    poLine: Number(row.po_line),
    soNumber: row.so_number,
    soLine: Number(row.so_line),
    part: row.part,
    supplierPart: row.supplier_part,
  }));
  const poLineKeys = new Set(poLines.map((po) => `${po.poNumber}|${po.poLine}`));
  /**
   * @param {string} poNumber
   * @param {number} poLine
   */
  const isKnownPoLine = (poNumber, poLine) => poLineKeys.has(`${poNumber}|${poLine}`);

  const seedShipmentFiles = readdirSync(SEED_DIR)
    .filter((name) => SHIPMENT_FILE.test(name))
    .map((name) => path.join(SEED_DIR, name))
    .toSorted((a, b) => fileDate(a).localeCompare(fileDate(b)) || a.localeCompare(b));

  /** @type {ReturnType<typeof classifyShipmentLines>} */
  const counted = [];
  /** @type {Array<{ id: string, shipmentId: string | undefined, duplicateOf: string | null }>} */
  const duplicates = [];
  /** @type {Array<{ id: string, poNumber: string, poLine: number }>} */
  const unmatched = [];
  for (const file of [...seedShipmentFiles, ...extraShipmentFiles]) {
    const name = path.basename(file);
    const fileLines = readCsv(file).map((row, index) => ({
      id: `${name}#${index + 2}`,
      rowNumber: index + 2,
      supplier: row.supplier,
      shipmentId: row.shipment_id,
      tracking: row.tracking,
      poNumber: row.po_number,
      poLine: Number(row.po_line),
      partShipped: row.part_shipped,
      qty: Number(row.qty),
      uom: row.uom,
      shipDate: row.ship_date,
    }));
    const lines = classifyShipmentLines({
      fileDate: fileDate(file),
      partPrefix: prefixOf.get(fileLines[0]?.supplier ?? '') ?? '',
      lines: fileLines,
      previous: counted,
      isKnownPoLine,
    });
    for (const line of lines) {
      if (line.counted) {
        counted.push(line);
      } else if (line.matchStatus === 'unmatched') {
        unmatched.push({ id: line.id, poNumber: line.poNumber, poLine: line.poLine });
      } else {
        duplicates.push({ id: line.id, shipmentId: line.shipmentId, duplicateOf: line.duplicateOf });
      }
    }
  }

  const invoiceLines = readCsv(path.join(SEED_DIR, 'invoices.csv')).map((row) => ({
    soNumber: row.so_number,
    soLine: Number(row.so_line),
    qty: Number(row.qty),
  }));
  /** @type {BillabilityInput['approvals']} */
  const approvals = readJson('substitution-approvals.json');
  /** @type {BillabilityInput['conversions']} */
  const conversions = readJson('unit-conversions.json');
  const legacySheet = readCsv(path.join(SEED_DIR, 'legacy-sheet.csv')).map((row) => ({
    soNumber: row.so_number,
    billablePaise: parsePaise(row.billable_now),
  }));

  /**
   * @param {string} soNumber
   * @returns {BillabilityInput}
   */
  function inputsFor(soNumber) {
    const order = orders.get(soNumber);
    const customer = customers.find((candidate) => candidate.code === order?.customerCode);
    if (!order || !customer) {
      throw new Error(`No seed order or customer for ${soNumber}`);
    }
    const orderPoLines = poLines.filter((po) => po.soNumber === soNumber);
    const orderPoKeys = new Set(orderPoLines.map((po) => `${po.poNumber}|${po.poLine}`));
    return {
      order,
      customer,
      poLines: orderPoLines,
      shipmentLines: counted.filter((line) => orderPoKeys.has(`${line.poNumber}|${line.poLine}`)),
      invoiceLines: invoiceLines.filter((line) => line.soNumber === soNumber),
      approvals: approvals.filter((approval) => approval.soNumber === soNumber),
      conversions,
    };
  }

  return { soNumbers: [...orders.keys()].toSorted(), inputsFor, counted, duplicates, unmatched, legacySheet };
}
