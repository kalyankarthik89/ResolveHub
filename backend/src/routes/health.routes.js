import { Router } from 'express';
import { env } from '../config/env.js';
import { getDatabaseStatus } from '../db/index.js';

const router = Router();

router.get('/', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'resolvehub-api',
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Number(process.uptime().toFixed(2)),
    database: getDatabaseStatus(req.db),
  });
});

export default router;
