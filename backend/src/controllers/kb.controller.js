import { getKbArticleDetail, getKbArticlesList } from '../services/kb.service.js';

export function listKbArticlesHandler(req, res) {
  const result = getKbArticlesList(req.db, req.user, req.query);
  res.status(200).json(result);
}

export function getKbArticleHandler(req, res) {
  const article = getKbArticleDetail(req.db, req.user, req.params.id);
  res.status(200).json({ data: article });
}
