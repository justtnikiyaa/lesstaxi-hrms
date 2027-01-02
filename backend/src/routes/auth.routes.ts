import { Router } from 'express';
import { changePassword, getMe, login, logout } from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth';
import { authRateLimiter } from '../middleware/rateLimit';
import { validate } from '../middleware/validate';
import { changePasswordSchema, loginSchema } from '../validators/auth.validator';
import { emptyBodySchema, emptyQuerySchema } from '../validators/common.validator';

const router = Router();

router.post('/login', authRateLimiter, validate(loginSchema), login);
router.post(
  '/change-password',
  authRateLimiter,
  authenticate,
  validate(changePasswordSchema),
  changePassword,
);
router.get('/me', authenticate, validate(emptyQuerySchema, 'query'), getMe);
router.post('/logout', authenticate, validate(emptyBodySchema), logout);

export default router;
