import mongoose from 'mongoose';

export const LEDGER_MOVEMENT_TYPES = [
  'OPENING_STOCK',
  'MANUAL_ADJUSTMENT',
  'PURCHASE_RECEIVE',
  'SALES_RESERVE',
  'SALES_RELEASE',
  'SALES_DELIVER',
  'MO_RESERVE',
  'MO_RELEASE',
  'MO_CONSUME',
  'MO_PRODUCE',
];

const stockLedgerSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    productReference: { type: String, required: true },
    productName: { type: String, required: true },
    movementType: {
      type: String,
      enum: LEDGER_MOVEMENT_TYPES,
      required: true,
    },
    quantityDelta: {
      type: Number,
      required: true,
    },
    reservedDelta: {
      type: Number,
      default: 0,
    },
    onHandBefore: { type: Number, required: true },
    onHandAfter: { type: Number, required: true },
    reservedBefore: { type: Number, required: true },
    reservedAfter: { type: Number, required: true },
    freeToUseAfter: { type: Number, required: true },
    referenceType: {
      type: String,
      enum: ['Product', 'PurchaseOrder', 'SalesOrder', 'ManufacturingOrder'],
      default: 'Product',
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    referenceCode: {
      type: String,
      default: '',
    },
    note: {
      type: String,
      trim: true,
      default: '',
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    performedByName: {
      type: String,
      default: 'System',
    },
  },
  { timestamps: true }
);

stockLedgerSchema.index({ product: 1, createdAt: -1 });

export const StockLedger = mongoose.model('StockLedger', stockLedgerSchema);
