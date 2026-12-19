import mongoose from 'mongoose';

const workCenterSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 20,
    },
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 100,
    },
    location: {
      type: String,
      trim: true,
      default: 'Main Factory Floor',
    },
    hourlyCost: {
      type: Number,
      min: 0,
      default: 0,
    },
    capacityPerDay: {
      type: Number,
      min: 1,
      default: 8,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export const WorkCenter = mongoose.model('WorkCenter', workCenterSchema);
