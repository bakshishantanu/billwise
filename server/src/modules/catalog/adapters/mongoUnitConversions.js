import { unitConversionModel } from './unitConversionModel.js';

/**
 * @param {import('mongoose').Connection} connection
 * @returns {import('../application/listUnitConversions.js').UnitConversions}
 */
export function createMongoUnitConversions(connection) {
  const UnitConversion = unitConversionModel(connection);
  return {
    list: async () => UnitConversion.find().select('-_id part fromUnit toUnit factor').lean(),
  };
}
