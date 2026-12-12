import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createDatabase } from '../src/db/index.js';
import { expect, it } from 'vitest';
import { seedM365Scenarios } from '../src/db/seed.js';
import { createSeededTestEnv, loginAs } from './testHelpers.js';

it('takes a simulated Teams incident from triage to verified resolution', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'resolvehub-m365-'));
  const dbPath = join(dir, 'lab.db');
  const { db, app } = await createSeededTestEnv({ includeSimulatedScenarios: true, dbPath });
  try {
    const { agent, csrfToken } = await loginAs(app, 'devon.brooks@resolvehub.demo');
    const { id } = db.prepare("SELECT id FROM incidents WHERE ticket_number = 'SIM-1001'").get();
    const path = `/api/incidents/${id}`;
    const csrf = { 'X-CSRF-Token': csrfToken };
    const scenarios = await agent.get('/api/m365/scenarios').expect(200);
    expect(scenarios.body.data).toHaveLength(12);
    await agent.put(path + '/triage').send({}).expect(403);
    await agent.put(path + '/triage').set(csrf).send({
      affectedPlatform: 'Microsoft Teams', businessImpact: 'individual', urgency: 'high',
      evidenceSource: 'simulated', diagnosticNotes: 'Desktop sign-in fails. Web works.',
    }).expect(200);
    expect(seedM365Scenarios(db).insertedSimulatedIncidents).toBe(0);
    const triage = await agent.get(path + '/triage').expect(200);
    expect(triage.body.data.triage.diagnosticNotes).toBe('Desktop sign-in fails. Web works.');

    const recs = await agent.get('/api/kb/recommendations').query({ incidentId: id }).expect(200);
    const article = { articleCode: 'KB-M365-001' };
    expect(recs.body.data).toContainEqual(expect.objectContaining(article));
    await agent.post(path + '/kb-links').set(csrf).send(article).expect(201);
    const started = await agent.post(path + '/diagnostics').set(csrf).send(article).expect(201);
    const session = started.body.data;
    const step = session.steps[0];
    await agent.patch(`${path}/diagnostics/${session.id}/steps/${step.id}`).set(csrf)
      .send({ status: 'completed', findingNote: 'Web sign-in succeeded.' }).expect(200);
    const diagnostics = await agent.get(path + '/diagnostics').expect(200);
    expect(diagnostics.body.data[0].steps[0].findingNote).toBe('Web sign-in succeeded.');

    await agent.post(path + '/escalations').set(csrf).send({
      affectedService: 'Teams', impact: 'individual', urgency: 'high',
      issueSummary: 'Desktop sign-in loop', diagnosticStepsCompleted: 'Compared desktop and web',
      findings: 'Web works', actionsAttempted: 'Restarted client', remainingBlockers: 'Desktop login',
      requiredPermissions: 'L2 review', escalationDestination: 'Microsoft Teams support',
    }).expect(201);
    await agent.put(path + '/resolution').set(csrf).send({
      causeType: 'suspected_cause', causeSummary: 'Stale local credentials',
      stepsPerformed: 'Reauthenticated desktop client', resolutionAction: 'Renewed desktop session',
      verificationMethod: 'Repeated sign-in after restart', userConfirmationStatus: 'confirmed_by_user',
      finalOutcome: 'resolved', markIncidentResolved: true,
    }).expect(200);
    const detail = await agent.get(path).expect(200);
    expect(detail.body.data).toMatchObject({
      status: 'resolved', isSimulated: true, m365Platform: 'Microsoft Teams', scenarioRef: 'SCN-M365-001',
    });
    expect(detail.body.data.auditLogs.map(log => log.action)).toEqual(expect.arrayContaining([
      'triage_updated', 'kb_linked', 'diagnostic_step_updated', 'escalated', 'resolution_verified',
    ]));
    const analytics = await agent.get('/api/analytics/m365-support').expect(200);
    expect(analytics.body.data.diagnostics.completedSteps).toBe(1);
    const requester = await loginAs(app, 'carlos.mendez@resolvehub.demo');
    await requester.agent.get(path + '/triage').expect(403);
    const publicDetail = await requester.agent.get(path).expect(200);
    expect(publicDetail.body.data.auditLogs.map(log => log.action)).not.toContain('escalated');
    db.close();
    const reopened = createDatabase(dbPath);
    try {
      const saved = reopened.prepare('SELECT status, finding_note FROM incident_diagnostic_steps WHERE id = ?').get(step.id);
      expect(saved).toEqual({ status: 'completed', finding_note: 'Web sign-in succeeded.' });
      expect(reopened.pragma('foreign_key_check')).toEqual([]);
    } finally {
      reopened.close();
    }
  } finally {
    if (db.open) db.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
