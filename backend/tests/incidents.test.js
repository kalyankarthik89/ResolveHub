import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createDatabase } from '../src/db/index.js';
import { seedDemoData } from '../src/db/seed.js';
import { createSeededTestEnv, loginAs, TEST_DEMO_PASSWORD } from './testHelpers.js';

describe('ResolveHub Incident Management & Users API (Authenticated)', () => {
  let db;
  let app;
  let adminSession;

  beforeEach(async () => {
    ({ db, app } = await createSeededTestEnv());
    adminSession = await loginAs(app, 'priya.nair@resolvehub.demo');
  });

  afterEach(() => {
    db.close();
  });

  it('GET /api/users returns seeded team members for admin without password hashes', async () => {
    const res = await adminSession.agent.get('/api/users?assignable=true');

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(5);
    for (const user of res.body.data) {
      expect(['admin', 'agent']).toContain(user.role);
      expect(user).not.toHaveProperty('passwordHash');
      expect(user).not.toHaveProperty('password_hash');
    }
  });

  it('GET /api/incidents supports pagination, search, filters, and sorting', async () => {
    const page1 = await adminSession.agent.get('/api/incidents?page=1&limit=10');
    expect(page1.status).toBe(200);
    expect(page1.body.data).toHaveLength(10);
    expect(page1.body.pagination).toEqual({
      page: 1,
      limit: 10,
      total: 30,
      totalPages: 3,
    });

    const filtered = await adminSession.agent.get(
      '/api/incidents?category=vpn&priority=critical&status=open'
    );
    expect(filtered.status).toBe(200);
    expect(filtered.body.data.length).toBeGreaterThanOrEqual(1);
    for (const inc of filtered.body.data) {
      expect(inc.category).toBe('vpn');
      expect(inc.priority).toBe('critical');
      expect(inc.status).toBe('open');
      expect(inc.isDemo).toBe(true);
    }

    const searched = await adminSession.agent.get(
      '/api/incidents?search=AnyConnect&sortBy=priority&sortOrder=asc'
    );
    expect(searched.status).toBe(200);
    expect(searched.body.data.some((inc) => inc.title.includes('AnyConnect'))).toBe(true);
  });

  it('POST /api/incidents creates a real user incident with audit log and SLA target', async () => {
    const usersRes = await adminSession.agent.get('/api/users?assignable=true');
    const agentUser = usersRes.body.data.find((u) => u.role === 'agent');

    const res = await adminSession.agent
      .post('/api/incidents')
      .set('X-CSRF-Token', adminSession.csrfToken)
      .send({
        title: 'Core VPN concentrator certificate alert',
        description: 'Monitoring detected imminent certificate expiry on primary gateway node 02.',
        category: 'vpn',
        priority: 'high',
        impact: 'enterprise',
        urgency: 'high',
        assigneeId: agentUser.id,
      });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      ticketNumber: 'INC-1031',
      title: 'Core VPN concentrator certificate alert',
      category: 'vpn',
      priority: 'high',
      status: 'open',
      requesterId: adminSession.user.id,
      assigneeId: agentUser.id,
      isDemo: false,
    });
    expect(res.body.data.slaDueAt).toBeTruthy();
    expect(res.body.data.auditLogs.length).toBeGreaterThanOrEqual(2);
    expect(res.body.data.auditLogs.some((log) => log.action === 'created')).toBe(true);
  });

  it('GET /api/incidents/:id retrieves full details, comments, and audit logs', async () => {
    const res = await adminSession.agent.get('/api/incidents/1');

    expect(res.status).toBe(200);
    expect(res.body.data.ticketNumber).toBe('INC-1001');
    expect(res.body.data.requester).toHaveProperty('fullName');
    expect(Array.isArray(res.body.data.comments)).toBe(true);
    expect(Array.isArray(res.body.data.auditLogs)).toBe(true);
  });

  it('PATCH /api/incidents/:id updates fields, maintains timestamps, and writes audit logs', async () => {
    const createRes = await adminSession.agent
      .post('/api/incidents')
      .set('X-CSRF-Token', adminSession.csrfToken)
      .send({
        title: 'Switch port PoE budget exceeded on Floor 2',
        description: 'Access points on IDF 2B are cycling due to insufficient PoE+ power allocation.',
        category: 'network',
        priority: 'medium',
      });
    const incidentId = createRes.body.data.id;

    const toInProgress = await adminSession.agent
      .patch(`/api/incidents/${incidentId}`)
      .set('X-CSRF-Token', adminSession.csrfToken)
      .send({ status: 'in_progress', priority: 'high' });
    expect(toInProgress.status).toBe(200);
    expect(toInProgress.body.data.status).toBe('in_progress');
    expect(toInProgress.body.data.priority).toBe('high');

    const toResolved = await adminSession.agent
      .patch(`/api/incidents/${incidentId}`)
      .set('X-CSRF-Token', adminSession.csrfToken)
      .send({ status: 'resolved' });
    expect(toResolved.status).toBe(200);
    expect(toResolved.body.data.resolvedAt).toBeTruthy();
    expect(toResolved.body.data.closedAt).toBeNull();

    const toClosed = await adminSession.agent
      .patch(`/api/incidents/${incidentId}`)
      .set('X-CSRF-Token', adminSession.csrfToken)
      .send({ status: 'closed' });
    expect(toClosed.status).toBe(200);
    expect(toClosed.body.data.closedAt).toBeTruthy();

    const logsRes = await adminSession.agent.get(`/api/incidents/${incidentId}/audit-logs`);
    expect(logsRes.status).toBe(200);
    expect(
      logsRes.body.data.some((l) => l.action === 'status_changed' && l.newValue === 'resolved')
    ).toBe(true);
    expect(
      logsRes.body.data.some((l) => l.action === 'priority_changed' && l.newValue === 'high')
    ).toBe(true);
  });

  it('validates status workflow transitions and rejects invalid transitions', async () => {
    const createRes = await adminSession.agent
      .post('/api/incidents')
      .set('X-CSRF-Token', adminSession.csrfToken)
      .send({
        title: 'Printer spooler stuck on Marketing floor',
        description: 'Network print queue is holding 14 jobs with spooler service unresponsive.',
        category: 'hardware',
        priority: 'low',
      });
    const incidentId = createRes.body.data.id;

    await adminSession.agent
      .patch(`/api/incidents/${incidentId}`)
      .set('X-CSRF-Token', adminSession.csrfToken)
      .send({ status: 'closed' });

    const invalidReopenToOpen = await adminSession.agent
      .patch(`/api/incidents/${incidentId}`)
      .set('X-CSRF-Token', adminSession.csrfToken)
      .send({ status: 'open' });
    expect(invalidReopenToOpen.status).toBe(422);
    expect(invalidReopenToOpen.body.error.code).toBe('INVALID_STATUS_TRANSITION');

    const invalidToResolved = await adminSession.agent
      .patch(`/api/incidents/${incidentId}`)
      .set('X-CSRF-Token', adminSession.csrfToken)
      .send({ status: 'resolved' });
    expect(invalidToResolved.status).toBe(422);

    const validReopen = await adminSession.agent
      .patch(`/api/incidents/${incidentId}`)
      .set('X-CSRF-Token', adminSession.csrfToken)
      .send({ status: 'in_progress' });
    expect(validReopen.status).toBe(200);
    expect(validReopen.body.data.resolvedAt).toBeNull();
    expect(validReopen.body.data.closedAt).toBeNull();
  });

  it('rejects invalid input, SQL sort columns, non-agent assignees, and missing incidents', async () => {
    const badCreate = await adminSession.agent
      .post('/api/incidents')
      .set('X-CSRF-Token', adminSession.csrfToken)
      .send({
        title: 'Hi',
        description: 'Short',
        category: 'invalid_category',
      });
    expect(badCreate.status).toBe(400);
    expect(badCreate.body.error.code).toBe('VALIDATION_ERROR');

    const badSort = await adminSession.agent.get('/api/incidents?sortBy=DROP_TABLE');
    expect(badSort.status).toBe(400);

    const badLimit = await adminSession.agent.get('/api/incidents?limit=500');
    expect(badLimit.status).toBe(400);

    const requesterUser = db
      .prepare("SELECT id FROM users WHERE role = 'requester' LIMIT 1")
      .get();
    const assignRequester = await adminSession.agent
      .post('/api/incidents')
      .set('X-CSRF-Token', adminSession.csrfToken)
      .send({
        title: 'Valid title for assignee check',
        description: 'Testing that a requester cannot be assigned as support engineer.',
        category: 'software',
        assigneeId: requesterUser.id,
      });
    expect(assignRequester.status).toBe(400);

    const missing = await adminSession.agent.get('/api/incidents/99999');
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('INCIDENT_NOT_FOUND');

    const badId = await adminSession.agent.get('/api/incidents/not-a-number');
    expect(badId.status).toBe(400);
  });

  it('POST & GET /api/incidents/:id/comments persist comments and record audit activity', async () => {
    const createRes = await adminSession.agent
      .post('/api/incidents/1/comments')
      .set('X-CSRF-Token', adminSession.csrfToken)
      .send({
        body: 'Verified optical power levels on distribution uplink.',
        isInternal: true,
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.body).toBe('Verified optical power levels on distribution uplink.');
    expect(createRes.body.data.isInternal).toBe(true);
    expect(createRes.body.data.authorId).toBe(adminSession.user.id);

    const listRes = await adminSession.agent.get('/api/incidents/1/comments');
    expect(listRes.status).toBe(200);
    expect(
      listRes.body.data.some((c) => c.body === 'Verified optical power levels on distribution uplink.')
    ).toBe(true);

    const logsRes = await adminSession.agent.get('/api/incidents/1/audit-logs');
    expect(logsRes.body.data.some((l) => l.action === 'commented')).toBe(true);
  });

  it('DELETE /api/incidents/:id archives the incident while retaining audit logs', async () => {
    const createRes = await adminSession.agent
      .post('/api/incidents')
      .set('X-CSRF-Token', adminSession.csrfToken)
      .send({
        title: 'Temporary test outage ticket',
        description: 'Created specifically to verify soft-archive retention policy behavior.',
        category: 'other',
        priority: 'low',
      });
    const id = createRes.body.data.id;

    const delRes = await adminSession.agent
      .delete(`/api/incidents/${id}`)
      .set('X-CSRF-Token', adminSession.csrfToken);
    expect(delRes.status).toBe(200);
    expect(delRes.body.data.archived).toBe(true);

    const getRes = await adminSession.agent.get(`/api/incidents/${id}`);
    expect(getRes.status).toBe(404);

    const listRes = await adminSession.agent.get('/api/incidents?limit=100');
    expect(listRes.body.data.some((inc) => inc.id === id)).toBe(false);

    const archivedLogs = db
      .prepare("SELECT action FROM incident_audit_logs WHERE incident_id = ? AND action = 'archived'")
      .all(id);
    expect(archivedLogs).toHaveLength(1);
  });

  it('persists newly created incidents across database reopen without overwriting passwords or user records', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'resolvehub-persist-'));
    const tempDbPath = path.join(tempDir, 'test.db');

    try {
      const db1 = createDatabase(tempDbPath);
      await seedDemoData(db1, { demoPassword: TEST_DEMO_PASSWORD });
      const app1 = createApp({ db: db1 });

      const session1 = await loginAs(app1, 'priya.nair@resolvehub.demo');
      const createRes = await session1.agent
        .post('/api/incidents')
        .set('X-CSRF-Token', session1.csrfToken)
        .send({
          title: 'Persisted WAN failover verification ticket',
          description: 'Ensuring SQLite WAL file retains user-created incidents across restarts.',
          category: 'network',
          priority: 'high',
        });
      expect(createRes.status).toBe(201);
      const createdId = createRes.body.data.id;
      db1.close();

      // Reopen file DB and verify idempotent reseed preserves existing passwords & incidents
      const db2 = createDatabase(tempDbPath);
      const reseedSummary = await seedDemoData(db2, { demoPassword: 'DifferentPassword#999' });
      expect(reseedSummary.insertedIncidents).toBe(0);
      expect(reseedSummary.upgradedUsers).toBe(0);

      const app2 = createApp({ db: db2 });
      const session2 = await loginAs(app2, 'priya.nair@resolvehub.demo', TEST_DEMO_PASSWORD);
      const fetched = await session2.agent.get(`/api/incidents/${createdId}`);
      expect(fetched.status).toBe(200);
      expect(fetched.body.data.title).toBe('Persisted WAN failover verification ticket');
      expect(fetched.body.data.isDemo).toBe(false);
      db2.close();
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });
});
