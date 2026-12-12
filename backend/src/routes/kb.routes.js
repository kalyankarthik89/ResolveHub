import { Router } from 'express';
import { getKbArticleHandler, listKbArticlesHandler } from '../controllers/kb.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/articles', listKbArticlesHandler);
router.get('/articles/:id', getKbArticleHandler);

export default router;
