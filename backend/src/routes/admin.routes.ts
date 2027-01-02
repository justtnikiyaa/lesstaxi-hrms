import { Router } from 'express';
import {
  activateAdmin,
  createAdmin,
  deactivateAdmin,
  getAdminById,
  listAdmins,
  resetAdminPassword,
  updateAdmin,
} from '../controllers/admin.controller';
import { authenticate, requirePasswordChanged, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  adminIdParamSchema,
  createAdminSchema,
  listAdminsQuerySchema,
  updateAdminSchema,
} from '../validators/admin.validator';
import { emptyBodySchema } from '../validators/common.validator';

const router = Router();

// Admin account management is strictly restricted to Super Administrators.
router.use(authenticate, requirePasswordChanged, requireRole('super_admin'));

router.post('/', validate(createAdminSchema), createAdmin);
router.get('/', validate(listAdminsQuerySchema, 'query'), listAdmins);
router.get('/:id', validate(adminIdParamSchema, 'params'), getAdminById);
router.put(
  '/:id',
  validate(adminIdParamSchema, 'params'),
  validate(updateAdminSchema),
  updateAdmin,
);
router.patch(
  '/:id/deactivate',
  validate(adminIdParamSchema, 'params'),
  validate(emptyBodySchema),
  deactivateAdmin,
);
router.patch(
  '/:id/activate',
  validate(adminIdParamSchema, 'params'),
  validate(emptyBodySchema),
  activateAdmin,
);
router.post(
  '/:id/reset-password',
  validate(adminIdParamSchema, 'params'),
  validate(emptyBodySchema),
  resetAdminPassword,
);

export default router;
