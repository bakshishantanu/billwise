/**
 * @typedef {object} SalesOrderLine
 * @property {number} soLine
 * @property {string} part
 * @property {string} description
 * @property {number} qty
 * @property {string} unit
 * @property {number} unitPricePaise
 * @property {'open' | 'cancelled'} status
 * @property {string} note
 */

/**
 * @typedef {object} SalesOrder
 * @property {string} soNumber
 * @property {string} customerCode
 * @property {string} customerPo
 * @property {string} repId
 * @property {SalesOrderLine[]} lines in SO-line order
 */

/**
 * Port: where sales orders are kept.
 * @typedef {object} SalesOrders
 * @property {(filter: { soNumber?: string, repId?: string }) => Promise<SalesOrder[]>} find by SO number
 */

/** @typedef {{ id: string, role: string }} Viewer who is asking */

/**
 * A sales rep sees only their own sales orders; everyone else sees all.
 * @param {Viewer} viewer
 */
const visibleTo = ({ id, role }) => (role === 'sales_rep' ? { repId: id } : {});

/**
 * The only way to read sales orders, always on somebody's behalf.
 * @param {{ salesOrders: SalesOrders }} ports
 */
export function createReadSalesOrders({ salesOrders }) {
  return {
    /**
     * Every sales order the viewer may see.
     * @param {Viewer} viewer
     */
    listSalesOrders: async (viewer) => salesOrders.find(visibleTo(viewer)),

    /**
     * One sales order, or null when it doesn't exist or the viewer may not see
     * it: the two cases can't be told apart.
     * @param {Viewer} viewer
     * @param {string} soNumber
     * @returns {Promise<SalesOrder | null>}
     */
    getSalesOrder: async (viewer, soNumber) => {
      const [order] = await salesOrders.find({ ...visibleTo(viewer), soNumber });
      return order ?? null;
    },
  };
}
