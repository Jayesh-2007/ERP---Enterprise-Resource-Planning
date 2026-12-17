import mongoose from 'mongoose';

const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 },
});

export const Counter = mongoose.model('Counter', counterSchema);

/**
 * Generate sequential ERP reference codes (e.g., PROD-000001, SO-000001, MO-000001).
 */
export async function getNextSequence(key, prefix, session = null) {
  const counter = await Counter.findByIdAndUpdate(
    key,
    { $inc: { seq: 1 } },
    { new: true, upsert: true, session }
  );
  const padded = String(counter.seq).padStart(6, '0');
  return `${prefix}-${padded}`;
}
