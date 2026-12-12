import { AppError } from '../../../shared/errors.js';
import { invoiceListItem, invoicePreview, invoiceView } from './invoiceViews.js';

/**
 * Reads invoices, and the invoice an order could get now.
 * @param {{
 *   loadOrder: import('./loadOrder.js').LoadOrder,
 *   listSalesOrders: import('./ports.js').ListSalesOrders,
 *   findCustomers: (codes: string[]) => Promise<Map<string, { code: string, name: string }>>,
 *   invoices: Pick<import('./ports.js').Invoices, 'findByNumber' | 'list'>
 * }} deps
 */
export function createReadInvoices({ loadOrder, listSalesOrders, findCustomers, invoices }) {
  return {
    /**
     * @param {import('./ports.js').Viewer} viewer
     * @param {string} soNumber
     */
    previewInvoice: async (viewer, soNumber) => {
      const preview = invoicePreview(await loadOrder(viewer, soNumber));
      if (preview.lines.length === 0) {
        throw new AppError('NOTHING_BILLABLE', 'Nothing on this order can be invoiced right now.', { status: 409 });
      }
      return preview;
    },

    /**
     * @param {import('./ports.js').Viewer} viewer
     * @param {{ page: number, pageSize: number }} query
     * @returns {Promise<import('./views.js').InvoiceListView>}
     */
    listInvoices: async (viewer, { page, pageSize }) => {
      const { items, total } = await invoices.list({ page, pageSize });
      const orders = await listSalesOrders(viewer);
      const customerCodes = new Map(orders.map((order) => [order.soNumber, order.customerCode]));
      const customers = await findCustomers([...new Set(customerCodes.values())]);
      return {
        items: items.map((invoice) => invoiceListItem(invoice, customers.get(customerCodes.get(invoice.soNumber)))),
        page,
        pageSize,
        total,
      };
    },

    /**
     * @param {import('./ports.js').Viewer} viewer
     * @param {string} invoiceNumber
     */
    getInvoice: async (viewer, invoiceNumber) => {
      const invoice = await invoices.findByNumber(invoiceNumber);
      if (!invoice) {
        throw new AppError('NOT_FOUND', 'No invoice with this number.', { status: 404 });
      }
      return invoiceView(invoice, await loadOrder(viewer, invoice.soNumber));
    },
  };
}
