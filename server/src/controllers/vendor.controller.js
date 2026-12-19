import {
  createVendor,
  deleteVendor,
  getVendorById,
  listVendors,
  updateVendor,
} from '../services/vendor.service.js';

export async function listVendorsController(req, res, next) {
  try {
    const vendors = await listVendors(req.query.search || '');
    res.json({ ok: true, vendors });
  } catch (error) {
    next(error);
  }
}

export async function getVendorController(req, res, next) {
  try {
    const vendor = await getVendorById(req.params.id);
    res.json({ ok: true, vendor });
  } catch (error) {
    next(error);
  }
}

export async function createVendorController(req, res, next) {
  try {
    const vendor = await createVendor(req.body);
    res.status(201).json({ ok: true, vendor });
  } catch (error) {
    next(error);
  }
}

export async function updateVendorController(req, res, next) {
  try {
    const vendor = await updateVendor(req.params.id, req.body);
    res.json({ ok: true, vendor });
  } catch (error) {
    next(error);
  }
}

export async function deleteVendorController(req, res, next) {
  try {
    const vendor = await deleteVendor(req.params.id);
    res.json({ ok: true, vendor });
  } catch (error) {
    next(error);
  }
}
