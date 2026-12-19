import {
  createBom,
  deleteBom,
  getBomById,
  listBoms,
  updateBom,
} from '../services/bom.service.js';

export async function listBomsController(req, res, next) {
  try {
    const boms = await listBoms({
      search: req.query.search || '',
      finishedProductId: req.query.finishedProductId || '',
    });
    res.json({ ok: true, boms });
  } catch (error) {
    next(error);
  }
}

export async function getBomController(req, res, next) {
  try {
    const bom = await getBomById(req.params.id);
    res.json({ ok: true, bom });
  } catch (error) {
    next(error);
  }
}

export async function createBomController(req, res, next) {
  try {
    const bom = await createBom(req.body);
    res.status(201).json({ ok: true, bom });
  } catch (error) {
    next(error);
  }
}

export async function updateBomController(req, res, next) {
  try {
    const bom = await updateBom(req.params.id, req.body);
    res.json({ ok: true, bom });
  } catch (error) {
    next(error);
  }
}

export async function deleteBomController(req, res, next) {
  try {
    const bom = await deleteBom(req.params.id);
    res.json({ ok: true, bom });
  } catch (error) {
    next(error);
  }
}
