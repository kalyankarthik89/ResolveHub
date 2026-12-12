import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import Database from 'better-sqlite3';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createDatabase } from '../src/db/index.js';
import { seedDemoData, seedKnowledgeBase } from '../src/db/seed.js';
import { createSeededTestEnv, loginAs, TEST_DEMO_PASSWORD } from './testHelpers.js';

describe('ResolveHub Microsoft 365 Knowledge Base API', () => {
  let db;
  let app;

  beforeEach(async () => {
    ({ db, app } = await createSeededTestEnv());
  });

  afterEach(() => {
    db.close();
  });

  it('rejects unauthenticated requests to all KB endpoints with 401', async () => {
    const listRes = await request(app).get('/api/kb/articles');
    expect(listRes.status).toBe(401);

    const detailRes = await request(app).get('/api/kb/articles/KB-M365-001');
    expect(detailRes.status).toBe(401);
  });

  it('retrieves all 16 M365 KB articles with pagination, platform/supportLevel filters, and keyword search', async () => {
    const { agent } = await loginAs(app, 'devon.brooks@resolvehub.demo');

    const page1 = await agent.get('/api/kb/articles?limit=10&page=1');
    expect(page1.status).toBe(200);
    expect(page1.body.pagination).toEqual({
      page: 1,
      limit: 10,
      total: 16,
      totalPages: 2,
    });
    expect(page1.body.data).toHaveLength(10);
    expect(page1.body.facets.platforms.length).toBe(5);

    const page2 = await agent.get('/api/kb/articles?limit=10&page=2');
    expect(page2.status).toBe(200);
    expect(page2.body.data).toHaveLength(6);

    const teamsRes = await agent.get(
      '/api/kb/articles?platform=Microsoft%20Teams&supportLevel=L1'
    );
    expect(teamsRes.status).toBe(200);
    expect(teamsRes.body.data.length).toBeGreaterThan(0);
    expect(
      teamsRes.body.data.every(
        (article) => article.platform === 'Microsoft Teams' && article.supportLevel === 'L1'
      )
    ).toBe(true);

    const searchRes = await agent.get('/api/kb/articles?search=Outbox');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.some((article) => article.articleCode === 'KB-M365-008')).toBe(
      true
    );
  });

  it('retrieves individual KB article details by code and numeric ID with required structured fields', async () => {
    const { agent } = await loginAs(app, 'priya.nair@resolvehub.demo');

    const byCode = await agent.get('/api/kb/articles/KB-M365-015');
    expect(byCode.status).toBe(200);
    expect(byCode.body.data).toMatchObject({
      articleCode: 'KB-M365-015',
      platform: 'Microsoft 365 & Entra ID',
      supportLevel: 'L2',
      verificationStatus: 'documentation-based',
    });
    expect(byCode.body.data.confirmedFacts.length).toBeGreaterThan(0);
    expect(byCode.body.data.possibleCauses.length).toBeGreaterThan(0);
    expect(byCode.body.data.diagnosticQuestions.length).toBeGreaterThan(0);
    expect(byCode.body.data.troubleshootingSteps.length).toBeGreaterThan(0);
    expect(byCode.body.data.officialReferences.length).toBeGreaterThan(0);
    expect(byCode.body.data.internalProcedures.length).toBeGreaterThan(0);

    const byNumericId = await agent.get(`/api/kb/articles/${byCode.body.data.id}`);
    expect(byNumericId.status).toBe(200);
    expect(byNumericId.body.data.articleCode).toBe('KB-M365-015');
  });

  it('validates invalid query parameters and handles nonexistent or malformed article IDs cleanly', async () => {
    const { agent } = await loginAs(app, 'marcus.vance@resolvehub.demo');

    const badPlatform = await agent.get('/api/kb/articles?platform=InvalidPlatform');
    expect(badPlatform.status).toBe(400);

    const badSupportLevel = await agent.get('/api/kb/articles?supportLevel=L9');
    expect(badSupportLevel.status).toBe(400);

    const badLimit = await agent.get('/api/kb/articles?limit=500');
    expect(badLimit.status).toBe(400);

    const badIdentifier = await agent.get('/api/kb/articles/not-a-valid-id');
    expect(badIdentifier.status).toBe(400);

    const missingCode = await agent.get('/api/kb/articles/KB-M365-999');
    expect(missingCode.status).toBe(404);

    const missingId = await agent.get('/api/kb/articles/99999');
    expect(missingId.status).toBe(404);
  });

  it('enforces role-based content visibility: strips internal procedures and blocks internal-only articles for requesters', async () => {
    // Add an internal-only runbook fixture to test requester_visible = 0 enforcement
    db.prepare(`
      INSERT INTO kb_articles (
        article_code, platform, title, problem_description,
        confirmed_facts_json, symptoms_json, possible_causes_json,
        diagnostic_questions_json, prerequisites_json, troubleshooting_steps_json,
        expected_outcome, resolution_verification, escalation_conditions_json,
        support_level, required_permissions, applicable_clients_json,
        official_references_json, last_reviewed_at, verification_status,
        internal_procedures_json, internal_escalation_note, requester_visible
      ) VALUES (
        'KB-M365-901', 'Microsoft 365 & Entra ID', 'Internal Escalation Fixture',
        'Internal support-only fixture.', '["Fact"]', '["Symptom"]', '["Cause"]',
        '["Question"]', '["Prereq"]', '[{"stepNumber":1,"title":"Step","osScope":"Web","instructions":["Do"]}]',
        'Outcome', 'Verification', '["Escalate"]', 'L2', 'Admin', '["Web Browser"]',
        '[{"title":"Ref","url":"https://learn.microsoft.com/en-us/troubleshoot/microsoft-365/"}]',
        '2026-12-12', 'simulated', '[{"stepNumber":1,"title":"SecretAdminCheck","requiredRole":"Admin","instructions":["InternalSecretTokenMarker"]}]',
        'InternalQueueOnly', 0
      )
    `).run();

    const { agent: reqAgent } = await loginAs(app, 'hannah.abbott@resolvehub.demo');

    // Requester list excludes requester_visible = 0 and omits internalProcedures/internalEscalationNote
    const reqList = await reqAgent.get('/api/kb/articles?limit=50');
    expect(reqList.status).toBe(200);
    expect(reqList.body.pagination.total).toBe(16);
    expect(reqList.body.data.some((item) => item.articleCode === 'KB-M365-901')).toBe(false);
    for (const item of reqList.body.data) {
      expect(item.internalProcedures).toBeUndefined();
      expect(item.internalEscalationNote).toBeUndefined();
    }

    // Requester detail omits internalProcedures and internalEscalationNote
    const reqDetail = await reqAgent.get('/api/kb/articles/KB-M365-008');
    expect(reqDetail.status).toBe(200);
    expect(reqDetail.body.data.internalProcedures).toBeUndefined();
    expect(reqDetail.body.data.internalEscalationNote).toBeUndefined();

    // Requester cannot infer internal procedure keywords via search
    const internalKeywordSearch = await reqAgent.get('/api/kb/articles?search=Message%20trace');
    expect(internalKeywordSearch.status).toBe(200);
    expect(internalKeywordSearch.body.data.some((a) => a.articleCode === 'KB-M365-008')).toBe(false);

    // Requester receives 403 on requester_visible = 0 runbook
    const forbiddenDetail = await reqAgent.get('/api/kb/articles/KB-M365-901');
    expect(forbiddenDetail.status).toBe(403);

    // Support Agent CAN view the internal runbook and internalProcedures
    const { agent: supportAgent } = await loginAs(app, 'devon.brooks@resolvehub.demo');
    const agentDetail = await supportAgent.get('/api/kb/articles/KB-M365-901');
    expect(agentDetail.status).toBe(200);
    expect(agentDetail.body.data.internalProcedures[0].title).toBe('SecretAdminCheck');
  });

  it('migrates a pre-existing database safely without deleting or resetting existing incidents', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'resolvehub-kb-mig-'));
    const tempDbPath = path.join(tempDir, 'legacy.db');

    try {
      // Create a legacy DB containing only the original 5 tables and a live user-created incident
      const legacyDb = new Database(tempDbPath);
      legacyDb.exec(`
        PRAGMA foreign_keys = ON;
        CREATE TABLE users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          full_name TEXT NOT NULL,
          email TEXT NOT NULL UNIQUE,
          password_hash TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'requester',
          department TEXT,
          job_title TEXT,
          is_active INTEGER NOT NULL DEFAULT 1,
          is_demo INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
          updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
        );
        CREATE TABLE incidents (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          ticket_number TEXT NOT NULL UNIQUE,
          title TEXT NOT NULL,
          description TEXT NOT NULL,
          category TEXT NOT NULL DEFAULT 'other',
          priority TEXT NOT NULL DEFAULT 'medium',
          impact TEXT NOT NULL DEFAULT 'individual',
          urgency TEXT NOT NULL DEFAULT 'medium',
          status TEXT NOT NULL DEFAULT 'open',
          requester_id INTEGER NOT NULL REFERENCES users(id),
          assignee_id INTEGER REFERENCES users(id),
          is_demo INTEGER NOT NULL DEFAULT 0,
          sla_due_at TEXT,
          resolved_at TEXT,
          closed_at TEXT,
          archived_at TEXT,
          created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
          updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
        );
        CREATE TABLE incident_comments (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          incident_id INTEGER NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
          author_id INTEGER NOT NULL REFERENCES users(id),
          body TEXT NOT NULL,
          is_internal INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
        );
        CREATE TABLE incident_audit_logs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          incident_id INTEGER NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
          actor_id INTEGER NOT NULL REFERENCES users(id),
          action TEXT NOT NULL,
          field_name TEXT,
          old_value TEXT,
          new_value TEXT,
          created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
        );
        CREATE TABLE sessions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          token_hash TEXT NOT NULL UNIQUE,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          csrf_token TEXT NOT NULL,
          user_agent TEXT,
          ip_address TEXT,
          expires_at TEXT NOT NULL,
          revoked_at TEXT,
          created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
          last_seen_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
        );
      `);
      legacyDb.close();

      // Seed legacy tables via existing seedDemoData and insert a custom ticket
      const migratedDb1 = createDatabase(tempDbPath);
      await seedDemoData(migratedDb1, { demoPassword: TEST_DEMO_PASSWORD });
      const requester = migratedDb1
        .prepare("SELECT id FROM users WHERE email = 'hannah.abbott@resolvehub.demo'")
        .get();
      migratedDb1
        .prepare(
          "INSERT INTO incidents (ticket_number, title, description, category, priority, requester_id, is_demo) VALUES ('INC-9999', 'Existing Live Ticket', 'Must survive KB migration intact.', 'software', 'high', ?, 0)"
        )
        .run(requester.id);
      migratedDb1.close();

      // Reopen via createDatabase + seedKnowledgeBase
      const migratedDb2 = createDatabase(tempDbPath);
      const kbSummary = seedKnowledgeBase(migratedDb2);
      expect(kbSummary.totalKbArticles).toBe(16);

      const preservedTicket = migratedDb2
        .prepare("SELECT ticket_number, title FROM incidents WHERE ticket_number = 'INC-9999'")
        .get();
      expect(preservedTicket).toEqual({
        ticket_number: 'INC-9999',
        title: 'Existing Live Ticket',
      });

      const migratedApp = createApp({ db: migratedDb2 });
      const { agent } = await loginAs(migratedApp, 'priya.nair@resolvehub.demo');
      const kbRes = await agent.get('/api/kb/articles');
      expect(kbRes.status).toBe(200);
      expect(kbRes.body.pagination.total).toBe(16);
      migratedDb2.close();
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });
});
