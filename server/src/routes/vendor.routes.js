import { Router } from 'express';
import {
  createVendorController,
  deleteVendorController,
  getVendorController,
  listVendorsController,
  updateVendorController,
} from '../controllers/vendor.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import {
  requireAnyModuleAccess,
  requireModuleAccess,
} from '../middleware/rbac.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import { createVendorSchema, updateVendorSchema } from '../services/vendor.service.js';

const router = Router();

router.use(requireAuth);

router.get(
  '/',
  requireAnyModuleAccess(['purchase', 'product', 'sales'], 'view'),
  listVendorsController
);
router.get(
  '/:id',
  requireAnyModuleAccess(['purchase', 'product'], 'view'),
  getVendorController
);
router.post(
  '/',
  requireModuleAccess('purchase', 'create'),
  validateRequest(createVendorSchema),
  createVendorController
);
router.patch(
  '/:id',
  requireModuleAccess('purchase', 'edit'),
  validateRequest(updateVendorSchema),
  updateVendorController
);
router.delete('/:id', requireModuleAccess('purchase', 'delete'), deleteVendorController);

export default router;
