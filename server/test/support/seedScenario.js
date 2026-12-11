/**
 * Test-only loader: reads data/seed (and optional demo files) straight from
 * disk and builds the rules engine's inputs, with no database. It mirrors what
 * the seed script and import pipeline will do: parse money as paise, normalise
 * supplier part numbers, and drop duplicate shipment lines by dedupe key.
 */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'csv-parse/sync';
import { parsePaise } from '../../src/modules/billing/domain/money.js';
import { dedupeKey, normalisePart } from '../../src/modules/shipments/domain/shipmentLine.js';

export const DATA_DIR = path.resolve(import.meta.dirname, '../../../data');
const SEED_DIR = path.join(DATA_DIR, 'seed');
const SHIPMENT_FILE = /^[a-z]+_(\d{4}-\d{2}-\d{2})\.csv$/;

/** @typedef {import('../../src/modules/billing/domain/index.js').BillabilityInput} BillabilityInput */

/**
 * @param {string} file
 * @returns {Array<Record<string, string>>}
 */
function readCsv(file) {
  return parse(readFileSync(file, 'utf8'), { columns: true, skip_empty_lines: true, trim: true });
}

/**
 * @param {string} name
 * @returns {any}
 */
function readJson(name) {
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

  const seedShipmentFiles = readdirSync(SEED_DIR)
    .filter((name) => SHIPMENT_FILE.test(name))
    .map((name) => path.join(SEED_DIR, name))
    .toSorted((a, b) => fileDate(a).localeCompare(fileDate(b)) || a.localeCompare(b));

  /** @type {BillabilityInput['shipmentLines']} */
  const counted = [];
  /** @type {Array<{ file: string, shipmentId: string, key: string }>} */
  const duplicates = [];
  /** @type {Array<{ file: string, poNumber: string, poLine: number }>} */
  const unmatched = [];
  const seenKeys = new Set();
  for (const file of [...seedShipmentFiles, ...extraShipmentFiles]) {
    for (const row of readCsv(file)) {
      const line = {
        supplier: row.supplier,
        tracking: row.tracking,
        poNumber: row.po_number,
        poLine: Number(row.po_line),
        partShipped: row.part_shipped,
        qty: Number(row.qty),
        shipDate: row.ship_date,
      };
      if (!poLineKeys.has(`${line.poNumber}|${line.poLine}`)) {
        unmatched.push({ file: path.basename(file), poNumber: line.poNumber, poLine: line.poLine });
        continue;
      }
      const key = dedupeKey(line);
      if (seenKeys.has(key)) {
        duplicates.push({ file: path.basename(file), shipmentId: row.shipment_id, key });
        continue;
      }
      seenKeys.add(key);
      counted.push({
        poNumber: line.poNumber,
        poLine: line.poLine,
        partShipped: line.partShipped,
        normalisedPart: normalisePart(line.partShipped, prefixOf.get(row.supplier) ?? ''),
        qty: line.qty,
        uom: row.uom,
      });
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

  return { soNumbers: [...orders.keys()].toSorted(), inputsFor, duplicates, unmatched, legacySheet };
}
