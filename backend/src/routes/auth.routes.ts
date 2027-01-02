import { Router } from 'express';
import { changePassword, getMe, login, logout, updateMe } from '../controllers/auth.controller';
import { authenticate, requirePasswordChanged } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  changePasswordSchema,
  loginSchema,
  updateProfileSchema,
} from '../validators/auth.validator';
import { emptyBodySchema, emptyQuerySchema } from '../validators/common.validator';

const router = Router();

router.post('/login', validate(loginSchema), login);
router.post('/change-password', authenticate, validate(changePasswordSchema), changePassword);
router.get('/me', authenticate, validate(emptyQuerySchema, 'query'), getMe);
router.patch('/me', authenticate, requirePasswordChanged, validate(updateProfileSchema), updateMe);
router.post('/logout', authenticate, validate(emptyBodySchema), logout);

export default router;
