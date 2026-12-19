import { Router } from 'express';
import {
  createBomController,
  deleteBomController,
  getBomController,
  listBomsController,
  updateBomController,
} from '../controllers/bom.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import {
  requireAnyModuleAccess,
  requireModuleAccess,
} from '../middleware/rbac.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import { createBomSchema, updateBomSchema } from '../services/bom.service.js';

const router = Router();

router.use(requireAuth);

router.get(
  '/',
  requireAnyModuleAccess(['bom', 'manufacturing', 'product'], 'view'),
  listBomsController
);
router.get(
  '/:id',
  requireAnyModuleAccess(['bom', 'manufacturing', 'product'], 'view'),
  getBomController
);
router.post(
  '/',
  requireModuleAccess('bom', 'create'),
  validateRequest(createBomSchema),
  createBomController
);
router.patch(
  '/:id',
  requireModuleAccess('bom', 'edit'),
  validateRequest(updateBomSchema),
  updateBomController
);
router.delete('/:id', requireModuleAccess('bom', 'delete'), deleteBomController);

export default router;
