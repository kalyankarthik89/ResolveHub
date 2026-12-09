import crypto from 'node:crypto';
import 'dotenv/config';

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

const parsedPort = Number.parseInt(process.env.PORT ?? '3001', 10);
const parsedTtl = Number.parseFloat(process.env.SESSION_TTL_HOURS ?? '8');

function resolveSessionSecret() {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured) {
    if (configured.length < 32) {
      throw new Error('SESSION_SECRET must be at least 32 characters long.');
    }
    return configured;
  }

  if (isProduction) {
    throw new Error('SESSION_SECRET environment variable is required in production.');
  }

  // Ephemeral fallback for non-production environments without .env configured
  return crypto.randomBytes(32).toString('hex');
}

export const env = {
  nodeEnv,
  isProduction,
  port: Number.isNaN(parsedPort) ? 3001 : parsedPort,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  dbPath: process.env.DB_PATH || './data/resolvehub.db',
  sessionSecret: resolveSessionSecret(),
  sessionTtlHours: Number.isFinite(parsedTtl) && parsedTtl > 0 ? parsedTtl : 8,
  cookieSecure: process.env.COOKIE_SECURE === 'true' || isProduction,
  trustProxy: process.env.TRUST_PROXY === 'true',
  enableDemoSeed: !isProduction && process.env.ENABLE_DEMO_SEED !== 'false',
  demoSeedPassword: process.env.DEMO_SEED_PASSWORD || '',
};
