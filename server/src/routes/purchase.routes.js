import { Router } from 'express';
import {
  cancelPurchaseOrderController,
  confirmPurchaseOrderController,
  createPurchaseOrderController,
  getPurchaseOrderController,
  listPurchaseOrdersController,
  receivePurchaseOrderController,
  updatePurchaseOrderController,
} from '../controllers/purchase.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireModuleAccess } from '../middleware/rbac.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import {
  createPurchaseOrderSchema,
  receivePurchaseOrderSchema,
  updatePurchaseOrderSchema,
} from '../services/purchase.service.js';

const router = Router();

router.use(requireAuth);

router.get('/', requireModuleAccess('purchase', 'view'), listPurchaseOrdersController);
router.get('/:id', requireModuleAccess('purchase', 'view'), getPurchaseOrderController);
router.post(
  '/',
  requireModuleAccess('purchase', 'create'),
  validateRequest(createPurchaseOrderSchema),
  createPurchaseOrderController
);
router.patch(
  '/:id',
  requireModuleAccess('purchase', 'edit'),
  validateRequest(updatePurchaseOrderSchema),
  updatePurchaseOrderController
);
router.post(
  '/:id/confirm',
  requireModuleAccess('purchase', 'approve'),
  confirmPurchaseOrderController
);
router.post(
  '/:id/receive',
  requireModuleAccess('purchase', 'edit'),
  validateRequest(receivePurchaseOrderSchema),
  receivePurchaseOrderController
);
router.post(
  '/:id/cancel',
  requireModuleAccess('purchase', 'approve'),
  cancelPurchaseOrderController
);

export default router;
