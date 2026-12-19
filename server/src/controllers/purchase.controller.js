import {
  cancelPurchaseOrder,
  confirmPurchaseOrder,
  createPurchaseOrder,
  getPurchaseOrderById,
  listPurchaseOrders,
  receivePurchaseOrder,
  updatePurchaseOrder,
} from '../services/purchase.service.js';

export async function listPurchaseOrdersController(req, res, next) {
  try {
    const purchaseOrders = await listPurchaseOrders({
      search: req.query.search || '',
      status: req.query.status || '',
      mine: req.query.mine === 'true',
      userId: req.user?._id,
    });
    res.json({ ok: true, purchaseOrders });
  } catch (error) {
    next(error);
  }
}

export async function getPurchaseOrderController(req, res, next) {
  try {
    const purchaseOrder = await getPurchaseOrderById(req.params.id);
    res.json({ ok: true, purchaseOrder });
  } catch (error) {
    next(error);
  }
}

export async function createPurchaseOrderController(req, res, next) {
  try {
    const purchaseOrder = await createPurchaseOrder(req.body, req.user);
    res.status(201).json({ ok: true, purchaseOrder });
  } catch (error) {
    next(error);
  }
}

export async function updatePurchaseOrderController(req, res, next) {
  try {
    const purchaseOrder = await updatePurchaseOrder(req.params.id, req.body);
    res.json({ ok: true, purchaseOrder });
  } catch (error) {
    next(error);
  }
}

export async function confirmPurchaseOrderController(req, res, next) {
  try {
    const purchaseOrder = await confirmPurchaseOrder(req.params.id);
    res.json({ ok: true, purchaseOrder });
  } catch (error) {
    next(error);
  }
}

export async function receivePurchaseOrderController(req, res, next) {
  try {
    const purchaseOrder = await receivePurchaseOrder(req.params.id, req.body, req.user);
    res.json({ ok: true, purchaseOrder });
  } catch (error) {
    next(error);
  }
}

export async function cancelPurchaseOrderController(req, res, next) {
  try {
    const purchaseOrder = await cancelPurchaseOrder(req.params.id);
    res.json({ ok: true, purchaseOrder });
  } catch (error) {
    next(error);
  }
}
