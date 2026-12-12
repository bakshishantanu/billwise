import { supplierModel } from './supplierModel.js';

const FIELDS = '-_id code name partPrefix';

/**
 * @param {import('mongoose').Connection} connection
 * @returns {import('../application/findSupplier.js').Suppliers}
 */
export function createMongoSuppliers(connection) {
  const Supplier = supplierModel(connection);
  return {
    async findByCode(code) {
      return Supplier.findOne({ code }).select(FIELDS).lean();
    },
    async findByCodes(codes) {
      return Supplier.find({ code: { $in: codes } })
        .select(FIELDS)
        .lean();
    },
  };
}
