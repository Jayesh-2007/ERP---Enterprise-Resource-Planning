import mongoose from 'mongoose';

const bomComponentSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0.0001,
    },
    unit: {
      type: String,
      trim: true,
      default: 'Units',
    },
  },
  { _id: false }
);

const bomOperationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    workCenter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'WorkCenter',
      required: true,
    },
    expectedDurationMinutes: {
      type: Number,
      required: true,
      min: 1,
    },
    sequence: {
      type: Number,
      default: 1,
    },
  },
  { _id: false }
);

const bomSchema = new mongoose.Schema(
  {
    bomNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 24,
    },
    reference: {
      type: String,
      trim: true,
      maxlength: 8,
      default: '',
    },
    finishedProduct: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0.0001,
      default: 1,
    },
    unit: {
      type: String,
      trim: true,
      default: 'Units',
    },
    components: {
      type: [bomComponentSchema],
      default: [],
    },
    operations: {
      type: [bomOperationSchema],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export const Bom = mongoose.model('Bom', bomSchema);
