import { Router } from 'express';
import {
  adjustProductStockController,
  createProductController,
  deleteProductController,
  getProductController,
  listProductsController,
  productLedgerController,
  recentLedgerController,
  updateProductController,
} from '../controllers/product.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireModuleAccess } from '../middleware/rbac.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import {
  adjustStockSchema,
  createProductSchema,
  updateProductSchema,
} from '../services/product.service.js';

const router = Router();

router.use(requireAuth);

router.get('/ledger/recent', requireModuleAccess('product', 'view'), recentLedgerController);
router.get('/', requireModuleAccess('product', 'view'), listProductsController);
router.get('/:id', requireModuleAccess('product', 'view'), getProductController);
router.get('/:id/ledger', requireModuleAccess('product', 'view'), productLedgerController);
router.post(
  '/',
  requireModuleAccess('product', 'create'),
  validateRequest(createProductSchema),
  createProductController
);
router.patch(
  '/:id',
  requireModuleAccess('product', 'edit'),
  validateRequest(updateProductSchema),
  updateProductController
);
router.post(
  '/:id/adjust-stock',
  requireModuleAccess('product', 'edit'),
  validateRequest(adjustStockSchema),
  adjustProductStockController
);
router.delete('/:id', requireModuleAccess('product', 'delete'), deleteProductController);

export default router;
