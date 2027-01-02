import { Router } from 'express';
import {
  activateEmployee,
  createEmployee,
  deactivateEmployee,
  getEmployeeById,
  listEmployees,
  resetEmployeePassword,
  updateEmployee,
} from '../controllers/employee.controller';
import { authenticate, requirePasswordChanged, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { emptyBodySchema } from '../validators/common.validator';
import {
  createEmployeeSchema,
  employeeIdParamSchema,
  listEmployeesQuerySchema,
  updateEmployeeSchema,
} from '../validators/employee.validator';

const router = Router();

// Every employee management endpoint is restricted to authenticated admins and super admins.
router.use(authenticate, requirePasswordChanged, requireRole('super_admin', 'admin'));

router.post('/', validate(createEmployeeSchema), createEmployee);
router.get('/', validate(listEmployeesQuerySchema, 'query'), listEmployees);
router.get('/:id', validate(employeeIdParamSchema, 'params'), getEmployeeById);
router.put(
  '/:id',
  validate(employeeIdParamSchema, 'params'),
  validate(updateEmployeeSchema),
  updateEmployee,
);
router.patch(
  '/:id/deactivate',
  validate(employeeIdParamSchema, 'params'),
  validate(emptyBodySchema),
  deactivateEmployee,
);
router.patch(
  '/:id/activate',
  validate(employeeIdParamSchema, 'params'),
  validate(emptyBodySchema),
  activateEmployee,
);
router.post(
  '/:id/reset-password',
  validate(employeeIdParamSchema, 'params'),
  validate(emptyBodySchema),
  resetEmployeePassword,
);

export default router;
