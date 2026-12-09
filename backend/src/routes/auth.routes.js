import { Router } from 'express';
import {
  changePasswordHandler,
  loginHandler,
  logoutHandler,
  meHandler,
} from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';

export function createAuthRouter({ loginRateLimiter }) {
  const router = Router();

  router.post('/login', loginRateLimiter, loginHandler);
  router.post('/logout', logoutHandler);
  router.get('/me', requireAuth, meHandler);
  router.post('/change-password', requireAuth, changePasswordHandler);

  return router;
}
