import { Schema } from 'mongoose';

const salesOrderLineSchema = new Schema(
  {
    soLine: { type: Number, required: true },
    part: { type: String, required: true },
    description: { type: String, required: true },
    qty: { type: Number, required: true },
    unit: { type: String, required: true },
    unitPricePaise: { type: Number, required: true },
    status: { type: String, enum: ['open', 'cancelled'], required: true },
    note: { type: String, default: '' },
  },
  { _id: false },
);

const salesOrderSchema = new Schema({
  soNumber: { type: String, required: true, unique: true },
  customerCode: { type: String, required: true, index: true },
  customerPo: { type: String, required: true },
  repId: { type: Schema.Types.ObjectId, required: true, index: true },
  lines: [salesOrderLineSchema],
});

/** @param {import('mongoose').Connection} connection */
export const salesOrderModel = (connection) => connection.model('SalesOrder', salesOrderSchema);
