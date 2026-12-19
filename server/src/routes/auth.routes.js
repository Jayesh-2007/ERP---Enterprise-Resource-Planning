import { Router } from 'express';
import {
  listStaffController,
  loginController,
  meController,
  signupController,
  updateProfileController,
} from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import {
  loginSchema,
  signupSchema,
  updateProfileSchema,
} from '../services/auth.service.js';

const router = Router();

router.post('/signup', validateRequest(signupSchema), signupController);
router.post('/login', validateRequest(loginSchema), loginController);
router.get('/me', requireAuth, meController);
router.get('/staff', requireAuth, listStaffController);
router.patch(
  '/profile',
  requireAuth,
  validateRequest(updateProfileSchema),
  updateProfileController
);

export default router;
