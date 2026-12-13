import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { hashPassword } from '../src/modules/auth/adapters/bcryptPasswords.js';
import { userModel } from '../src/modules/auth/adapters/userModel.js';
import { counterModel } from '../src/modules/billing/adapters/counterModel.js';
import { invoiceModel } from '../src/modules/billing/adapters/invoiceModel.js';
import { legacySheetModel, legacySheetRowModel } from '../src/modules/billing/adapters/legacySheetModel.js';
import { parsePaise, sumPaise } from '../src/modules/billing/domain/index.js';
import { customerModel } from '../src/modules/catalog/adapters/customerModel.js';
import { supplierModel } from '../src/modules/catalog/adapters/supplierModel.js';
import { unitConversionModel } from '../src/modules/catalog/adapters/unitConversionModel.js';
import { purchaseOrderModel } from '../src/modules/orders/adapters/purchaseOrderModel.js';
import { salesOrderModel } from '../src/modules/orders/adapters/salesOrderModel.js';
import { approvalModel } from '../src/modules/substitutions/adapters/approvalModel.js';
import { readSeedCsv, readSeedJson, seedShipmentFiles } from './seedFiles.js';

/** @typedef {import('mongoose').Connection} Connection */

/** Every demo user signs in with this. */
const DEMO_PASSWORD = 'Billwise@2026';

/**
 * Fills an empty database from `data/seed/`. Shipment files go through the real
 * import, oldest first, so duplicates are found as they would be in use.
 * @param {{ connection: Connection, useCases: Pick<import('../src/app.js').UseCases, 'imports'> }} deps
 */
export async function loadSeed({ connection, useCases }) {
  const userIds = await loadUsers(connection);
  await customerModel(connection).insertMany(readSeedJson('customers.json'));
  await unitConversionModel(connection).insertMany(readSeedJson('unit-conversions.json'));
  await loadSuppliersAndPurchaseOrders(connection);
  await loadSalesOrders(connection, userIds);
  await loadInvoices(connection);
  await loadApprovals(connection, userIds);
  await loadShipmentFiles(useCases.imports);
  await loadLegacySheet(connection);
  // Keep this last: the counter is the sign that everything before it was loaded.
  await counterModel(connection).create({ _id: 'invoice', seq: readSeedJson('counters.json').invoice });
}

/**
 * The part of the seed data a shipment file is checked against.
 * @param {Connection} connection
 */
export async function loadSuppliersAndPurchaseOrders(connection) {
  await supplierModel(connection).insertMany(readSeedJson('suppliers.json'));
  const orders = Map.groupBy(readSeedCsv('purchase-orders.csv'), (row) => row.po_number);
  await purchaseOrderModel(connection).insertMany(
    [...orders].map(([poNumber, rows]) => ({
      poNumber,
      supplier: rows[0].supplier,
      lines: rows.map((row) => ({
        poLine: Number(row.po_line),
        soNumber: row.so_number,
        soLine: Number(row.so_line),
        supplierPart: row.supplier_part,
        part: row.part,
        qty: Number(row.qty),
        uom: row.uom,
        unitCostPaise: parsePaise(row.unit_cost),
      })),
    })),
  );
}

/** @typedef {(email: string) => import('mongoose').Types.ObjectId} UserIds user id by email */

/**
 * @param {Connection} connection
 * @returns {Promise<UserIds>}
 */
async function loadUsers(connection) {
  // One hash for everyone: hashing is slow on purpose.
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  /** @type {Array<{ name: string, email: string, role: string }>} */
  const people = readSeedJson('users.json');
  const users = await userModel(connection).insertMany(people.map((person) => ({ ...person, passwordHash })));
  const ids = new Map(users.map((user) => [user.email, user._id]));
  return (email) => {
    const id = ids.get(email);
    if (!id) {
      throw new Error(`The seed data names ${email}, who is not in users.json`);
    }
    return id;
  };
}

/**
 * @param {Connection} connection
 * @param {UserIds} userIds
 */
async function loadSalesOrders(connection, userIds) {
  const orders = Map.groupBy(readSeedCsv('sales-orders.csv'), (row) => row.so_number);
  await salesOrderModel(connection).insertMany(
    [...orders].map(([soNumber, rows]) => ({
      soNumber,
      customerCode: rows[0].customer_code,
      customerPo: rows[0].customer_po,
      repId: userIds(rows[0].rep),
      lines: rows.map((row) => ({
        soLine: Number(row.so_line),
        part: row.part,
        description: row.description,
        qty: Number(row.qty),
        unit: row.unit,
        unitPricePaise: parsePaise(row.unit_price),
        status: row.line_status,
        note: row.line_note,
      })),
    })),
  );
}

/**
 * The invoices sent before Billwise. Like every invoice they are stored whole,
 * so what `invoices.csv` leaves out comes from the sales order.
 * @param {Connection} connection
 */
async function loadInvoices(connection) {
  const orders = Map.groupBy(readSeedCsv('sales-orders.csv'), (row) => row.so_number);
  const customerNames = new Map(readSeedJson('customers.json').map(({ code, name }) => [code, name]));
  const invoices = Map.groupBy(readSeedCsv('invoices.csv'), (row) => row.invoice_no);
  await invoiceModel(connection).insertMany(
    [...invoices].map(([invoiceNumber, rows]) => {
      const [{ so_number: soNumber, invoice_date: invoiceDate }] = rows;
      const order = orders.get(soNumber);
      const [{ customer_po: customerPo, customer_code: code }] = order;
      return {
        invoiceNumber,
        soNumber,
        customerPo,
        customer: { code, name: customerNames.get(code) },
        invoiceDate,
        lines: rows.map((row) => {
          const { part, description, unit } = order.find((line) => line.so_line === row.so_line);
          return {
            soLine: Number(row.so_line),
            part,
            description,
            unit,
            qty: Number(row.qty),
            unitPricePaise: parsePaise(row.unit_price),
            amountPaise: parsePaise(row.amount),
          };
        }),
        totalPaise: sumPaise(rows.map((row) => parsePaise(row.amount))),
      };
    }),
  );
}

/** @param {Connection} connection */
async function loadLegacySheet(connection) {
  await legacySheetModel(connection).create({ _id: 'sheet', asOf: readSeedJson('legacy-sheet-meta.json').asOf });
  await legacySheetRowModel(connection).insertMany(
    readSeedCsv('legacy-sheet.csv').map((row) => ({
      soNumber: row.so_number,
      billablePaise: parsePaise(row.billable_now),
      note: row.note,
    })),
  );
}

/**
 * @param {Connection} connection
 * @param {UserIds} userIds
 */
async function loadApprovals(connection, userIds) {
  /** @type {Array<{ recordedBy: string }>} */
  const approvals = readSeedJson('substitution-approvals.json');
  await approvalModel(connection).insertMany(
    approvals.map((approval) => ({ ...approval, recordedBy: userIds(approval.recordedBy) })),
  );
}

/** @param {import('../src/app.js').UseCases['imports']} imports */
async function loadShipmentFiles({ importShipmentFiles, waitForImports, getImportJob }) {
  const files = seedShipmentFiles().map(async (file) => ({ fileName: path.basename(file), content: await readFile(file) }));
  const uploads = await importShipmentFiles({ files: await Promise.all(files) });
  await waitForImports();
  for (const { fileId, fileName } of uploads) {
    const job = await getImportJob(fileId);
    if (job?.status !== 'completed') {
      throw new Error(`Seed file ${fileName} was not imported (${job?.status}): ${job?.error}`);
    }
  }
}
