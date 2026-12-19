import { Router } from 'express';
import {
  createWorkCenterController,
  deleteWorkCenterController,
  listWorkCentersController,
  updateWorkCenterController,
} from '../controllers/workCenter.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import {
  requireAnyModuleAccess,
  requireModuleAccess,
} from '../middleware/rbac.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import {
  createWorkCenterSchema,
  updateWorkCenterSchema,
} from '../services/workCenter.service.js';

const router = Router();

router.use(requireAuth);

router.get(
  '/',
  requireAnyModuleAccess(['bom', 'manufacturing', 'product'], 'view'),
  listWorkCentersController
);
router.post(
  '/',
  requireModuleAccess('bom', 'create'),
  validateRequest(createWorkCenterSchema),
  createWorkCenterController
);
router.patch(
  '/:id',
  requireModuleAccess('bom', 'edit'),
  validateRequest(updateWorkCenterSchema),
  updateWorkCenterController
);
router.delete('/:id', requireModuleAccess('bom', 'delete'), deleteWorkCenterController);

export default router;
