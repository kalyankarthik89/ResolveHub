import { createApp } from './app.js';
import { env } from './config/env.js';
import { closeDb, initDatabase } from './db/index.js';
import { seedDemoData, seedKnowledgeBase, seedM365Scenarios } from './db/seed.js';

async function bootstrap() {
  const db = initDatabase();
  seedKnowledgeBase(db);

  if (env.enableDemoSeed && env.demoSeedPassword) {
    const seedSummary = await seedDemoData(db);
    const scenarioSummary = seedM365Scenarios(db);
    if (
      seedSummary.insertedIncidents > 0 ||
      seedSummary.upgradedUsers > 0 ||
      scenarioSummary.insertedSimulatedIncidents > 0
    ) {
      console.log('ResolveHub local demo seed sync:', { ...seedSummary, ...scenarioSummary });
    }
  }

  const app = createApp({ db });

  const server = app.listen(env.port, () => {
    console.log(`ResolveHub API listening on http://localhost:${env.port} (${env.nodeEnv})`);
  });

  function shutdown(signal) {
    console.log(`Received ${signal}. Shutting down ResolveHub API gracefully...`);
    server.close(() => {
      closeDb();
      process.exit(0);
    });
  }

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  console.error('Failed to start ResolveHub API:', err.message);
  closeDb();
  process.exit(1);
});
