import {
  createWorkCenter,
  deleteWorkCenter,
  listWorkCenters,
  updateWorkCenter,
} from '../services/workCenter.service.js';

export async function listWorkCentersController(req, res, next) {
  try {
    const workCenters = await listWorkCenters(req.query.search || '');
    res.json({ ok: true, workCenters });
  } catch (error) {
    next(error);
  }
}

export async function createWorkCenterController(req, res, next) {
  try {
    const workCenter = await createWorkCenter(req.body);
    res.status(201).json({ ok: true, workCenter });
  } catch (error) {
    next(error);
  }
}

export async function updateWorkCenterController(req, res, next) {
  try {
    const workCenter = await updateWorkCenter(req.params.id, req.body);
    res.json({ ok: true, workCenter });
  } catch (error) {
    next(error);
  }
}

export async function deleteWorkCenterController(req, res, next) {
  try {
    const workCenter = await deleteWorkCenter(req.params.id);
    res.json({ ok: true, workCenter });
  } catch (error) {
    next(error);
  }
}
