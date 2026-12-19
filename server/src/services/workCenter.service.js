import { z } from 'zod';
import { AppError } from '../middleware/error.middleware.js';
import { getNextSequence } from '../models/Counter.js';
import { WorkCenter } from '../models/WorkCenter.js';

export const createWorkCenterSchema = z.object({
  code: z.string().trim().max(20).optional(),
  name: z.string().trim().min(1, 'Work Center name is required').max(100),
  location: z.string().trim().max(120).optional().default('Main Factory Floor'),
  hourlyCost: z.coerce.number().min(0).default(0),
  capacityPerDay: z.coerce.number().int().min(1).default(8),
});

export const updateWorkCenterSchema = createWorkCenterSchema.partial();

export async function listWorkCenters(search = '') {
  const query = { isActive: true };
  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ name: regex }, { code: regex }, { location: regex }];
  }
  return WorkCenter.find(query).sort({ name: 1 });
}

export async function createWorkCenter(payload) {
  const existingName = await WorkCenter.findOne({ name: payload.name, isActive: true });
  if (existingName) {
    throw new AppError(`Work Center "${payload.name}" already exists`, 409);
  }

  const code = payload.code?.trim() || (await getNextSequence('workCenter', 'WC'));
  const existingCode = await WorkCenter.findOne({ code });
  if (existingCode) {
    throw new AppError(`Work Center code ${code} already exists`, 409);
  }

  return WorkCenter.create({
    code,
    name: payload.name,
    location: payload.location || 'Main Factory Floor',
    hourlyCost: payload.hourlyCost ?? 0,
    capacityPerDay: payload.capacityPerDay ?? 8,
  });
}

export async function updateWorkCenter(id, payload) {
  const wc = await WorkCenter.findById(id);
  if (!wc || !wc.isActive) throw new AppError('Work Center not found', 404);

  if (payload.name !== undefined) wc.name = payload.name;
  if (payload.location !== undefined) wc.location = payload.location;
  if (payload.hourlyCost !== undefined) wc.hourlyCost = payload.hourlyCost;
  if (payload.capacityPerDay !== undefined) wc.capacityPerDay = payload.capacityPerDay;

  await wc.save();
  return wc;
}

export async function deleteWorkCenter(id) {
  const wc = await WorkCenter.findById(id);
  if (!wc) throw new AppError('Work Center not found', 404);
  wc.isActive = false;
  await wc.save();
  return wc;
}
