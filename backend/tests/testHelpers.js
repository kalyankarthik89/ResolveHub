import request from 'supertest';
import { createApp } from '../src/app.js';
import { createDatabase } from '../src/db/index.js';
import { seedDemoData, seedKnowledgeBase, seedM365Scenarios } from '../src/db/seed.js';

export const TEST_DEMO_PASSWORD = 'TestSuite#Password2026';

export async function createSeededTestEnv({
  loginRateLimitOptions,
  includeSimulatedScenarios = false,
  dbPath = ':memory:',
} = {}) {
  const db = createDatabase(dbPath);
  await seedDemoData(db, { demoPassword: TEST_DEMO_PASSWORD });
  seedKnowledgeBase(db);
  if (includeSimulatedScenarios) {
    seedM365Scenarios(db);
  }
  const app = createApp({ db, loginRateLimitOptions });
  return { db, app };
}

export async function loginAs(app, email, password = TEST_DEMO_PASSWORD) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({ email, password });
  if (res.status !== 200) {
    throw new Error(`Test login failed for ${email}: HTTP ${res.status} ${JSON.stringify(res.body)}`);
  }
  return {
    agent,
    csrfToken: res.body.data.csrfToken,
    user: res.body.data.user,
  };
}
