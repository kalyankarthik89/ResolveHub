import { Router } from 'express';
import {
  createUserHandler,
  listUsersHandler,
  updateUserHandler,
} from '../controllers/user.controller.js';
import { requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/', requireRole('admin', 'agent'), listUsersHandler);
router.post('/', requireRole('admin'), createUserHandler);
router.patch('/:id', requireRole('admin'), updateUserHandler);

export default router;
