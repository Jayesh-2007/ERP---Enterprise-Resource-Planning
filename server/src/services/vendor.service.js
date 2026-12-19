import { z } from 'zod';
import { AppError } from '../middleware/error.middleware.js';
import { getNextSequence } from '../models/Counter.js';
import { Vendor } from '../models/Vendor.js';

export const createVendorSchema = z.object({
  name: z.string().trim().min(1, 'Vendor name is required').max(120),
  address: z.string().trim().max(300).optional().default(''),
  email: z.string().trim().email('Invalid email').or(z.literal('')).optional().default(''),
  phone: z.string().trim().max(30).optional().default(''),
});

export const updateVendorSchema = createVendorSchema.partial();

export async function listVendors(search = '') {
  const query = { isActive: true };
  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ name: regex }, { code: regex }, { address: regex }];
  }
  return Vendor.find(query).sort({ name: 1 });
}

export async function getVendorById(id) {
  const vendor = await Vendor.findById(id);
  if (!vendor || !vendor.isActive) throw new AppError('Vendor not found', 404);
  return vendor;
}

export async function createVendor(payload) {
  const existing = await Vendor.findOne({ name: payload.name, isActive: true });
  if (existing) {
    throw new AppError(`Vendor "${payload.name}" already exists`, 409);
  }
  const code = await getNextSequence('vendor', 'VND');
  return Vendor.create({
    code,
    name: payload.name,
    address: payload.address || '',
    email: payload.email || '',
    phone: payload.phone || '',
  });
}

export async function updateVendor(id, payload) {
  const vendor = await Vendor.findById(id);
  if (!vendor || !vendor.isActive) throw new AppError('Vendor not found', 404);

  if (payload.name !== undefined) vendor.name = payload.name;
  if (payload.address !== undefined) vendor.address = payload.address;
  if (payload.email !== undefined) vendor.email = payload.email;
  if (payload.phone !== undefined) vendor.phone = payload.phone;

  await vendor.save();
  return vendor;
}

export async function deleteVendor(id) {
  const vendor = await Vendor.findById(id);
  if (!vendor) throw new AppError('Vendor not found', 404);
  vendor.isActive = false;
  await vendor.save();
  return vendor;
}
