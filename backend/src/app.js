import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { getDb } from './db/index.js';
import { forbidden } from './errors/AppError.js';
import { attachSession } from './middleware/auth.js';
import { createCsrfAndOriginMiddleware } from './middleware/csrf.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFoundHandler } from './middleware/notFound.js';
import { createLoginRateLimiter } from './middleware/rateLimit.js';
import { createApiRouter } from './routes/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_DIST_DIR = path.resolve(__dirname, '../../frontend/dist');

export function createApp({ db, loginRateLimitOptions } = {}) {
  const app = express();
  const allowedOrigins = env.corsOrigin
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.disable('x-powered-by');
  if (env.trustProxy) {
    app.set('trust proxy', 1);
  }
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:'],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
        },
      },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(forbidden('Cross-origin request rejected by CORS policy.', 'ORIGIN_REJECTED'));
        }
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
    })
  );

  app.use(express.json({ limit: '256kb' }));

  app.use('/api', (req, _res, next) => {
    req.db = db || getDb();
    next();
  });

  app.use('/api', attachSession);
  app.use('/api', createCsrfAndOriginMiddleware({ allowedOrigins }));

  const loginRateLimiter = createLoginRateLimiter(loginRateLimitOptions);
  app.use('/api', createApiRouter({ loginRateLimiter }));

  app.use('/api', notFoundHandler);

  if (env.isProduction && fs.existsSync(FRONTEND_DIST_DIR)) {
    app.use(express.static(FRONTEND_DIST_DIR));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(FRONTEND_DIST_DIR, 'index.html'));
    });
  } else {
    app.use(notFoundHandler);
  }

  app.use(errorHandler);

  return app;
}

export const app = createApp();
