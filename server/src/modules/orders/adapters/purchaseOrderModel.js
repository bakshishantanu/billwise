import { Schema } from 'mongoose';

const purchaseOrderLineSchema = new Schema(
  {
    // The supplier's own numbering: it can have gaps (10, 20) and is never an index.
    poLine: { type: Number, required: true },
    soNumber: { type: String, required: true },
    soLine: { type: Number, required: true },
    supplierPart: { type: String, required: true },
    part: { type: String, required: true },
    qty: { type: Number, required: true },
    uom: { type: String, required: true },
    unitCostPaise: { type: Number, required: true },
  },
  { _id: false },
);

const purchaseOrderSchema = new Schema({
  poNumber: { type: String, required: true, unique: true },
  supplier: { type: String, required: true },
  lines: [purchaseOrderLineSchema],
});
purchaseOrderSchema.index({ 'lines.soNumber': 1 });

/** @param {import('mongoose').Connection} connection */
export const purchaseOrderModel = (connection) => connection.model('PurchaseOrder', purchaseOrderSchema);
