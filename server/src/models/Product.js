import mongoose from 'mongoose';

export const PROCUREMENT_METHODS = ['Purchase', 'Manufacturing'];
export const PROCUREMENT_STRATEGIES = ['MTS', 'MTO'];

const productSchema = new mongoose.Schema(
  {
    reference: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 24,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    unit: {
      type: String,
      trim: true,
      default: 'Units',
    },
    category: {
      type: String,
      trim: true,
      default: 'Furniture',
    },
    isRawMaterial: {
      type: Boolean,
      default: false,
    },
    salesPrice: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    costPrice: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    onHandQty: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    reservedQty: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    procureOnDemand: {
      type: Boolean,
      default: false,
    },
    procurementMethod: {
      type: String,
      enum: [...PROCUREMENT_METHODS, null],
      default: null,
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      default: null,
    },
    vendorName: {
      type: String,
      trim: true,
      default: '',
    },
    bomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bom',
      default: null,
    },
    bomReference: {
      type: String,
      trim: true,
      default: '',
    },
    imageDataUrl: {
      type: String,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

productSchema.virtual('freeToUseQty').get(function getFreeToUse() {
  return Math.max(0, Number((this.onHandQty - this.reservedQty).toFixed(4)));
});

productSchema.virtual('procurementStrategy').get(function getStrategy() {
  return this.procureOnDemand ? 'MTO' : 'MTS';
});

export const Product = mongoose.model('Product', productSchema);
