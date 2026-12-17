import { Router } from 'express';
import {
  getUserController,
  listUsersController,
  rolesMetaController,
  updateUserController,
} from '../controllers/user.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireSystemAdmin } from '../middleware/rbac.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import { adminUpdateUserSchema } from '../services/user.service.js';

const router = Router();

router.use(requireAuth, requireSystemAdmin);

router.get('/meta/roles', rolesMetaController);
router.get('/', listUsersController);
router.get('/:id', getUserController);
router.patch('/:id', validateRequest(adminUpdateUserSchema), updateUserController);

export default router;
