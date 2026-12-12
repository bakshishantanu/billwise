import { supplierModel } from './supplierModel.js';

/**
 * @param {import('mongoose').Connection} connection
 * @returns {import('../application/findSupplier.js').Suppliers}
 */
export function createMongoSuppliers(connection) {
  const Supplier = supplierModel(connection);
  return {
    async findByCode(code) {
      const supplier = await Supplier.findOne({ code }).lean();
      return supplier && { code: supplier.code, name: supplier.name, partPrefix: supplier.partPrefix };
    },
  };
}
