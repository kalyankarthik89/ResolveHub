import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createDatabase } from '../src/db/index.js';
import { hashPassword } from '../src/security/crypto.js';
import { createSeededTestEnv, loginAs, TEST_DEMO_PASSWORD } from './testHelpers.js';

describe('Dashboard & Analytics API (SQLite Aggregations & RBAC)', () => {
  let db;
  let app;

  beforeEach(async () => {
    ({ db, app } = await createSeededTestEnv());
  });

  afterEach(() => {
    db.close();
  });

  it('rejects unauthenticated requests to all dashboard and analytics endpoints', async () => {
    expect((await request(app).get('/api/dashboard/summary')).status).toBe(401);
    expect((await request(app).get('/api/analytics/trends')).status).toBe(401);
    expect((await request(app).get('/api/analytics/distribution')).status).toBe(401);
    expect((await request(app).get('/api/analytics/sla')).status).toBe(401);
    expect((await request(app).get('/api/analytics/team-workload')).status).toBe(401);
  });

  it('enforces requester restrictions: personal dashboard only and 403 on analytics endpoints', async () => {
    const sophia = await loginAs(app, 'sophia.patel@resolvehub.demo');
    const marcus = await loginAs(app, 'marcus.vance@resolvehub.demo');

    // Add an internal note on Sophia's INC-1001 to ensure recentActivity does not leak it
    await marcus.agent
      .post('/api/incidents/1/comments')
      .set('X-CSRF-Token', marcus.csrfToken)
      .send({ body: 'Internal triage note', isInternal: true });

    const dashRes = await sophia.agent.get('/api/dashboard/summary');
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.scope).toBe('personal');
    expect(dashRes.body.data.metrics.unassignedCount).toBeNull();
    // Sophia owns 12 of 30 seeded incidents
    expect(dashRes.body.data.metrics.totalActive).toBe(12);
    expect(
      dashRes.body.data.recentActivity.some((a) => a.newValue === 'Internal work note added')
    ).toBe(false);
    for (const item of dashRes.body.data.recentActivity) {
      expect(item).not.toHaveProperty('actorRole');
    }

    // All global analytics endpoints must forbid requester
    expect((await sophia.agent.get('/api/analytics/trends')).status).toBe(403);
    expect((await sophia.agent.get('/api/analytics/distribution')).status).toBe(403);
    expect((await sophia.agent.get('/api/analytics/sla')).status).toBe(403);
    expect((await sophia.agent.get('/api/analytics/team-workload')).status).toBe(403);
  });

  it('computes exact summary, SLA, resolution time, and team workload against controlled fixtures', async () => {
    // Build an isolated DB with controlled timestamps
    db.close();
    db = createDatabase(':memory:');
    const passwordHash = await hashPassword(TEST_DEMO_PASSWORD);
    db.prepare(
      `INSERT INTO users (id, full_name, email, password_hash, role, department, is_active)
       VALUES (1, 'Admin One', 'admin@test.local', ?, 'admin', 'IT', 1),
              (2, 'Agent Alpha', 'alpha@test.local', ?, 'agent', 'Network', 1),
              (3, 'Requester Beta', 'beta@test.local', ?, 'requester', 'Finance', 1)`
    ).run(passwordHash, passwordHash, passwordHash);

    const nowMs = Date.now();
    const isoOffset = (hours) =>
      new Date(nowMs + hours * 3600_000).toISOString().replace(/\.\d{3}Z$/, 'Z');

    // 1. Open, critical, overdue unresolved (due 2h ago)
    // 2. In progress, high, approaching SLA (due in 6h), assigned to Agent Alpha
    // 3. Resolved on time (created 10h ago, resolved 6h ago -> 4h resolution, due 2h ago -> on time!)
    // 4. Closed late (created 20h ago, resolved 2h ago -> 18h resolution, due 10h ago -> late!)
    // 5. Archived open ticket (must be excluded from ALL metrics!)
    db.prepare(
      `INSERT INTO incidents (
         id, ticket_number, title, description, category, priority, status,
         requester_id, assignee_id, is_demo, sla_due_at, resolved_at, closed_at, archived_at, created_at, updated_at
       ) VALUES
       (1, 'INC-2001', 'Overdue critical', 'Desc 1234567890', 'network', 'critical', 'open', 3, NULL, 0, ?, NULL, NULL, NULL, ?, ?),
       (2, 'INC-2002', 'Approaching high', 'Desc 1234567890', 'vpn', 'high', 'in_progress', 3, 2, 0, ?, NULL, NULL, NULL, ?, ?),
       (3, 'INC-2003', 'Resolved on time', 'Desc 1234567890', 'software', 'medium', 'resolved', 3, 2, 0, ?, ?, NULL, NULL, ?, ?),
       (4, 'INC-2004', 'Closed late', 'Desc 1234567890', 'access', 'high', 'closed', 3, 2, 0, ?, ?, ?, NULL, ?, ?),
       (5, 'INC-2005', 'Archived ignored', 'Desc 1234567890', 'other', 'critical', 'open', 3, 2, 0, ?, NULL, NULL, ?, ?, ?)`
    ).run(
      isoOffset(-2), isoOffset(-10), isoOffset(-10),
      isoOffset(6), isoOffset(-2), isoOffset(-2),
      isoOffset(-2), isoOffset(-6), isoOffset(-10), isoOffset(-6),
      isoOffset(-10), isoOffset(-2), isoOffset(-1), isoOffset(-20), isoOffset(-1),
      isoOffset(-5), isoOffset(-1), isoOffset(-15), isoOffset(-1)
    );

    app = createApp({ db });
    const admin = await loginAs(app, 'admin@test.local');
    const agent = await loginAs(app, 'alpha@test.local');

    const summaryRes = await admin.agent.get('/api/dashboard/summary');
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.data.metrics).toMatchObject({
      totalActive: 4,
      openCount: 1,
      inProgressCount: 1,
      unresolvedCount: 2,
      resolvedCount: 1,
      closedCount: 1,
      resolvedAndClosedCount: 2,
      criticalUnresolvedCount: 1,
      unassignedCount: 1,
      overdueUnresolvedCount: 1,
      approachingSlaCount: 1,
      resolvedOnTimeCount: 1,
      resolvedLateCount: 1,
      slaComplianceRate: 50,
      // Average of 4h and 18h = 11h (unresolved tickets excluded!)
      avgResolutionHours: 11,
    });

    // Agent summary includes personal active assigned count
    const agentSummary = await agent.agent.get('/api/dashboard/summary');
    expect(agentSummary.status).toBe(200);
    expect(agentSummary.body.data.scope).toBe('operational');
    expect(agentSummary.body.data.metrics.myAssignedActiveCount).toBe(1);

    // SLA breakdown by priority
    const slaRes = await admin.agent.get('/api/analytics/sla?range=30d');
    expect(slaRes.status).toBe(200);
    expect(slaRes.body.data.summary.slaComplianceRate).toBe(50);
    const highSla = slaRes.body.data.byPriority.find((p) => p.priority === 'high');
    expect(highSla).toMatchObject({
      priority: 'high',
      total: 2,
      resolvedCount: 1,
      onTimeCount: 0,
      lateCount: 1,
      complianceRate: 0,
    });

    // Team workload excludes archived ticket #5
    const workloadRes = await admin.agent.get('/api/analytics/team-workload?range=all');
    expect(workloadRes.status).toBe(200);
    expect(workloadRes.body.data.unassignedActiveCount).toBe(1);
    expect(workloadRes.body.data.unassignedCriticalCount).toBe(1);
    const alphaWorkload = workloadRes.body.data.agents.find((a) => a.userId === 2);
    expect(alphaWorkload).toMatchObject({
      activeAssignedCount: 1,
      resolvedAssignedCount: 2,
      overdueAssignedCount: 0,
      totalAssignedCount: 3,
    });

    // Trends and distribution
    const trendsRes = await admin.agent.get('/api/analytics/trends?range=30d');
    expect(trendsRes.status).toBe(200);
    expect(Array.isArray(trendsRes.body.data.series)).toBe(true);
    const totalCreatedInTrends = trendsRes.body.data.series.reduce((sum, d) => sum + d.created, 0);
    expect(totalCreatedInTrends).toBe(4);

    const distRes = await admin.agent.get('/api/analytics/distribution?range=all');
    expect(distRes.status).toBe(200);
    expect(distRes.body.data.byStatus.find((s) => s.status === 'open').count).toBe(1);
  });

  it('handles empty datasets safely with zero counts and null rates, and rejects invalid date filters', async () => {
    db.close();
    db = createDatabase(':memory:');
    const passwordHash = await hashPassword(TEST_DEMO_PASSWORD);
    db.prepare(
      `INSERT INTO users (id, full_name, email, password_hash, role, department, is_active)
       VALUES (1, 'Admin Empty', 'empty@test.local', ?, 'admin', 'IT', 1)`
    ).run(passwordHash);
    app = createApp({ db });
    const admin = await loginAs(app, 'empty@test.local');

    const summaryRes = await admin.agent.get('/api/dashboard/summary');
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.data.metrics).toMatchObject({
      totalActive: 0,
      unresolvedCount: 0,
      slaComplianceRate: null,
      avgResolutionHours: null,
    });
    expect(summaryRes.body.data.attentionQueue).toEqual([]);

    expect((await admin.agent.get('/api/analytics/sla')).body.data.summary.slaComplianceRate).toBeNull();
    expect((await admin.agent.get('/api/analytics/trends')).body.data.series).toEqual([]);

    // Invalid date filters rejected cleanly
    expect((await admin.agent.get('/api/analytics/trends?range=invalid')).status).toBe(400);
    expect((await admin.agent.get('/api/analytics/trends?startDate=2026-02-30')).status).toBe(400);
    expect(
      (await admin.agent.get('/api/analytics/trends?startDate=2026-12-10&endDate=2026-12-01')).status
    ).toBe(400);
  });

  it('filters summary and analytics accurately between 7d and all date ranges', async () => {
    db.close();
    db = createDatabase(':memory:');
    const passwordHash = await hashPassword(TEST_DEMO_PASSWORD);
    db.prepare(
      `INSERT INTO users (id, full_name, email, password_hash, role, department, is_active)
       VALUES (1, 'Admin Range', 'range@test.local', ?, 'admin', 'IT', 1)`
    ).run(passwordHash);

    const nowMs = Date.now();
    const daysAgoIso = (days) =>
      new Date(nowMs - days * 86400_000).toISOString().replace(/\.\d{3}Z$/, 'Z');

    db.prepare(
      `INSERT INTO incidents (
         id, ticket_number, title, description, category, priority, status,
         requester_id, is_demo, created_at, updated_at
       ) VALUES
       (1, 'INC-3001', 'Recent 2d incident', 'Recent incident within 7d window', 'network', 'high', 'open', 1, 0, ?, ?),
       (2, 'INC-3002', 'Older 15d incident', 'Older incident outside 7d window', 'vpn', 'low', 'open', 1, 0, ?, ?)`
    ).run(daysAgoIso(2), daysAgoIso(2), daysAgoIso(15), daysAgoIso(15));

    app = createApp({ db });
    const admin = await loginAs(app, 'range@test.local');

    const res7d = await admin.agent.get('/api/dashboard/summary?range=7d');
    expect(res7d.status).toBe(200);
    expect(res7d.body.data.metrics.totalActive).toBe(1);

    const resAll = await admin.agent.get('/api/dashboard/summary?range=all');
    expect(resAll.status).toBe(200);
    expect(resAll.body.data.metrics.totalActive).toBe(2);
  });
});
