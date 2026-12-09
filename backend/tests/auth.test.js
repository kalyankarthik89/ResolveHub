import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '../src/security/crypto.js';
import { createSeededTestEnv, loginAs, TEST_DEMO_PASSWORD } from './testHelpers.js';

describe('Authentication, Sessions, CSRF & RBAC Security', () => {
  let db;
  let app;

  beforeEach(async () => {
    ({ db, app } = await createSeededTestEnv({
      loginRateLimitOptions: { windowMs: 60_000, maxAttempts: 5 },
    }));
  });

  afterEach(() => {
    db.close();
  });

  it('hashes passwords with scrypt and verifies securely', async () => {
    const hash = await hashPassword('StrongPass#2026');
    expect(hash).toMatch(/^scrypt\$N=16384,r=8,p=1\$/);
    expect(hash).not.toContain('StrongPass#2026');
    expect(await verifyPassword('StrongPass#2026', hash)).toBe(true);
    expect(await verifyPassword('WrongPass#2026', hash)).toBe(false);
  });

  it('rejects unauthenticated requests to protected API endpoints', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/incidents')).status).toBe(401);
    expect((await request(app).get('/api/incidents/1')).status).toBe(401);
    expect((await request(app).get('/api/users')).status).toBe(401);
    expect(
      (await request(app).post('/api/incidents').send({ title: 'Test', description: 'Test description 123', category: 'other' })).status
    ).toBe(401);
  });

  it('logs in with HttpOnly session cookie, returns generic invalid credential errors, and rate-limits brute force', async () => {
    const agent = request.agent(app);

    const badPass = await agent.post('/api/auth/login').send({
      email: 'priya.nair@resolvehub.demo',
      password: 'WrongPassword123!',
    });
    expect(badPass.status).toBe(401);
    expect(badPass.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(badPass.body.error.message).toBe('Invalid email or password.');

    const unknownUser = await agent.post('/api/auth/login').send({
      email: 'nobody@resolvehub.demo',
      password: 'WrongPassword123!',
    });
    expect(unknownUser.status).toBe(401);
    expect(unknownUser.body.error.message).toBe('Invalid email or password.');

    const goodLogin = await agent.post('/api/auth/login').send({
      email: 'priya.nair@resolvehub.demo',
      password: TEST_DEMO_PASSWORD,
    });
    expect(goodLogin.status).toBe(200);
    expect(goodLogin.body.data.user.email).toBe('priya.nair@resolvehub.demo');
    expect(goodLogin.body.data.user).not.toHaveProperty('passwordHash');
    expect(typeof goodLogin.body.data.csrfToken).toBe('string');

    const setCookieHeader = goodLogin.headers['set-cookie']?.join('; ') || '';
    expect(setCookieHeader).toContain('resolvehub_sid=');
    expect(setCookieHeader).toContain('HttpOnly');
    expect(setCookieHeader).toContain('SameSite=Lax');

    // Trigger rate limit (maxAttempts = 5)
    for (let i = 0; i < 3; i += 1) {
      await request(app).post('/api/auth/login').send({
        email: 'ratelimit@resolvehub.demo',
        password: 'wrong',
      });
    }
    const fourth = await request(app).post('/api/auth/login').send({
      email: 'ratelimit@resolvehub.demo',
      password: 'wrong',
    });
    expect(fourth.status).toBe(200 - 200 + 401);
    await request(app).post('/api/auth/login').send({
      email: 'ratelimit@resolvehub.demo',
      password: 'wrong',
    });
    const sixth = await request(app).post('/api/auth/login').send({
      email: 'ratelimit@resolvehub.demo',
      password: 'wrong',
    });
    expect(sixth.status).toBe(429);
    expect(sixth.body.error.code).toBe('RATE_LIMITED');
  });

  it('invalidates session on logout and rejects expired sessions', async () => {
    const session = await loginAs(app, 'priya.nair@resolvehub.demo');

    const meBefore = await session.agent.get('/api/auth/me');
    expect(meBefore.status).toBe(200);

    const logoutRes = await session.agent
      .post('/api/auth/logout')
      .set('X-CSRF-Token', session.csrfToken);
    expect(logoutRes.status).toBe(200);

    const meAfterLogout = await session.agent.get('/api/auth/me');
    expect(meAfterLogout.status).toBe(401);

    // Expired session check
    const secondSession = await loginAs(app, 'marcus.vance@resolvehub.demo');
    db.prepare("UPDATE sessions SET expires_at = '2020-01-01T00:00:00Z' WHERE user_id = ?").run(
      secondSession.user.id
    );
    const expiredMe = await secondSession.agent.get('/api/auth/me');
    expect(expiredMe.status).toBe(401);
  });

  it('rejects missing/invalid CSRF tokens and disallowed cross-origin state-changing requests', async () => {
    const session = await loginAs(app, 'priya.nair@resolvehub.demo');

    const missingCsrf = await session.agent.post('/api/incidents').send({
      title: 'Missing CSRF token test',
      description: 'Should fail with 403 CSRF_TOKEN_INVALID.',
      category: 'network',
    });
    expect(missingCsrf.status).toBe(403);
    expect(missingCsrf.body.error.code).toBe('CSRF_TOKEN_INVALID');

    const badCsrf = await session.agent
      .post('/api/incidents')
      .set('X-CSRF-Token', 'forged-token')
      .send({
        title: 'Forged CSRF token test',
        description: 'Should fail with 403 CSRF_TOKEN_INVALID.',
        category: 'network',
      });
    expect(badCsrf.status).toBe(403);
    expect(badCsrf.body.error.code).toBe('CSRF_TOKEN_INVALID');

    const badOrigin = await session.agent
      .post('/api/incidents')
      .set('Origin', 'https://attacker.example')
      .set('X-CSRF-Token', session.csrfToken)
      .send({
        title: 'Cross origin attack',
        description: 'Should fail with 403 ORIGIN_REJECTED.',
        category: 'network',
      });
    expect(badOrigin.status).toBe(403);
    expect(badOrigin.body.error.code).toBe('ORIGIN_REJECTED');
  });

  it('enforces requester ownership, blocks cross-user IDOR, and hides internal notes', async () => {
    const sophia = await loginAs(app, 'sophia.patel@resolvehub.demo');
    const hannah = await loginAs(app, 'hannah.abbott@resolvehub.demo');
    const marcus = await loginAs(app, 'marcus.vance@resolvehub.demo');

    // Sophia creates an incident for herself
    const createRes = await sophia.agent
      .post('/api/incidents')
      .set('X-CSRF-Token', sophia.csrfToken)
      .send({
        title: 'Sophia workstation VPN issue',
        description: 'Tunnel drops every 10 minutes on MacBook Air.',
        category: 'vpn',
      });
    expect(createRes.status).toBe(201);
    const sophiaIncidentId = createRes.body.data.id;

    // Requester cannot assign incidents directly
    const assignAttempt = await sophia.agent
      .post('/api/incidents')
      .set('X-CSRF-Token', sophia.csrfToken)
      .send({
        title: 'Attempt self-assign on create',
        description: 'Requester should not be allowed to set assigneeId.',
        category: 'vpn',
        assigneeId: marcus.user.id,
      });
    expect(assignAttempt.status).toBe(403);

    // Requester list only contains Sophia's own incidents
    const sophiaList = await sophia.agent.get('/api/incidents?limit=100');
    expect(sophiaList.status).toBe(200);
    expect(sophiaList.body.data.every((inc) => inc.requesterId === sophia.user.id)).toBe(true);

    // Cross-user IDOR rejection: Hannah cannot access Sophia's incident or nested resources
    expect((await hannah.agent.get(`/api/incidents/${sophiaIncidentId}`)).status).toBe(403);
    expect((await hannah.agent.get(`/api/incidents/${sophiaIncidentId}/comments`)).status).toBe(403);
    expect((await hannah.agent.get(`/api/incidents/${sophiaIncidentId}/audit-logs`)).status).toBe(403);
    expect(
      (
        await hannah.agent
          .post(`/api/incidents/${sophiaIncidentId}/comments`)
          .set('X-CSRF-Token', hannah.csrfToken)
          .send({ body: 'Unauthorized comment' })
      ).status
    ).toBe(403);

    // Agent adds an internal note and a public comment to Sophia's incident
    await marcus.agent
      .post(`/api/incidents/${sophiaIncidentId}/comments`)
      .set('X-CSRF-Token', marcus.csrfToken)
      .send({ body: 'Internal escalation to tier-3.', isInternal: true });
    await marcus.agent
      .post(`/api/incidents/${sophiaIncidentId}/comments`)
      .set('X-CSRF-Token', marcus.csrfToken)
      .send({ body: 'We are investigating your VPN session.', isInternal: false });

    // Sophia cannot view internal notes or internal-note audit entries
    const sophiaDetail = await sophia.agent.get(`/api/incidents/${sophiaIncidentId}`);
    expect(sophiaDetail.status).toBe(200);
    expect(sophiaDetail.body.data.comments).toHaveLength(1);
    expect(sophiaDetail.body.data.comments[0].body).toBe('We are investigating your VPN session.');
    expect(
      sophiaDetail.body.data.auditLogs.some((l) => l.newValue === 'Internal work note added')
    ).toBe(false);

    const sophiaComments = await sophia.agent.get(`/api/incidents/${sophiaIncidentId}/comments`);
    expect(sophiaComments.body.data).toHaveLength(1);

    // Requester cannot post internal notes, update workflow, archive, or read user directory
    expect(
      (
        await sophia.agent
          .post(`/api/incidents/${sophiaIncidentId}/comments`)
          .set('X-CSRF-Token', sophia.csrfToken)
          .send({ body: 'Trying internal flag', isInternal: true })
      ).status
    ).toBe(403);
    expect(
      (
        await sophia.agent
          .patch(`/api/incidents/${sophiaIncidentId}`)
          .set('X-CSRF-Token', sophia.csrfToken)
          .send({ status: 'resolved' })
      ).status
    ).toBe(403);
    expect(
      (
        await sophia.agent
          .delete(`/api/incidents/${sophiaIncidentId}`)
          .set('X-CSRF-Token', sophia.csrfToken)
      ).status
    ).toBe(403);
    expect((await sophia.agent.get('/api/users')).status).toBe(403);
  });

  it('enforces support agent assignment rules and rejects unauthorized archiving', async () => {
    const marcus = await loginAs(app, 'marcus.vance@resolvehub.demo');
    const elena = await loginAs(app, 'elena.rostova@resolvehub.demo');

    // Agent sees minimal assignable directory without email
    const dirRes = await marcus.agent.get('/api/users');
    expect(dirRes.status).toBe(200);
    expect(dirRes.body.data.every((u) => ['admin', 'agent'].includes(u.role))).toBe(true);
    expect(dirRes.body.data[0]).not.toHaveProperty('email');

    // Agent cannot archive incidents
    const archiveAttempt = await marcus.agent
      .delete('/api/incidents/1')
      .set('X-CSRF-Token', marcus.csrfToken);
    expect(archiveAttempt.status).toBe(403);

    // INC-1001 is assigned to Marcus; Elena cannot modify Marcus's ticket
    const elenaEditMarcus = await elena.agent
      .patch('/api/incidents/1')
      .set('X-CSRF-Token', elena.csrfToken)
      .send({ status: 'resolved' });
    expect(elenaEditMarcus.status).toBe(403);

    // Marcus can update INC-1001 assigned to him
    const marcusEditOwn = await marcus.agent
      .patch('/api/incidents/1')
      .set('X-CSRF-Token', marcus.csrfToken)
      .send({ status: 'resolved' });
    expect(marcusEditOwn.status).toBe(200);

    // INC-1003 is unassigned; Elena can claim it to herself
    const claimRes = await elena.agent
      .patch('/api/incidents/3')
      .set('X-CSRF-Token', elena.csrfToken)
      .send({ assigneeId: elena.user.id, status: 'in_progress' });
    expect(claimRes.status).toBe(200);
    expect(claimRes.body.data.assigneeId).toBe(elena.user.id);
  });

  it('rejects actor, requester, and author identity spoofing', async () => {
    const sophia = await loginAs(app, 'sophia.patel@resolvehub.demo');
    const marcus = await loginAs(app, 'marcus.vance@resolvehub.demo');

    const spoofCreate = await sophia.agent
      .post('/api/incidents')
      .set('X-CSRF-Token', sophia.csrfToken)
      .send({
        title: 'Spoofed requester ticket',
        description: 'Attempting to create incident impersonating another user.',
        category: 'other',
        requesterId: marcus.user.id,
      });
    expect(spoofCreate.status).toBe(403);
    expect(spoofCreate.body.error.code).toBe('IDENTITY_SPOOFING_REJECTED');

    const spoofPatch = await marcus.agent
      .patch('/api/incidents/1')
      .set('X-CSRF-Token', marcus.csrfToken)
      .send({
        status: 'resolved',
        actorId: sophia.user.id,
      });
    expect(spoofPatch.status).toBe(403);
    expect(spoofPatch.body.error.code).toBe('IDENTITY_SPOOFING_REJECTED');

    const spoofComment = await marcus.agent
      .post('/api/incidents/1/comments')
      .set('X-CSRF-Token', marcus.csrfToken)
      .send({
        body: 'Spoofed comment author',
        authorId: sophia.user.id,
      });
    expect(spoofComment.status).toBe(403);
    expect(spoofComment.body.error.code).toBe('IDENTITY_SPOOFING_REJECTED');
  });

  it('enforces admin-only user management, protects last active admin, and revokes sessions on privilege change', async () => {
    const admin = await loginAs(app, 'priya.nair@resolvehub.demo');
    const agent = await loginAs(app, 'marcus.vance@resolvehub.demo');

    // Non-admin cannot create or modify users
    expect(
      (
        await agent.agent
          .post('/api/users')
          .set('X-CSRF-Token', agent.csrfToken)
          .send({
            fullName: 'Unauthorized User',
            email: 'unauth@resolvehub.demo',
            password: 'StrongPassword#2026',
            role: 'agent',
          })
      ).status
    ).toBe(403);

    expect(
      (
        await agent.agent
          .patch(`/api/users/${agent.user.id}`)
          .set('X-CSRF-Token', agent.csrfToken)
          .send({ role: 'admin' })
      ).status
    ).toBe(403);

    // Protect last active admin from demotion or deactivation
    const demoteLastAdmin = await admin.agent
      .patch(`/api/users/${admin.user.id}`)
      .set('X-CSRF-Token', admin.csrfToken)
      .send({ role: 'agent' });
    expect(demoteLastAdmin.status).toBe(409);
    expect(demoteLastAdmin.body.error.code).toBe('LAST_ADMIN_PROTECTED');

    const deactivateLastAdmin = await admin.agent
      .patch(`/api/users/${admin.user.id}`)
      .set('X-CSRF-Token', admin.csrfToken)
      .send({ isActive: false });
    expect(deactivateLastAdmin.status).toBe(409);
    expect(deactivateLastAdmin.body.error.code).toBe('LAST_ADMIN_PROTECTED');

    // Admin creates a new user and promotes/demotes Marcus, invalidating Marcus's active session
    const createdUserRes = await admin.agent
      .post('/api/users')
      .set('X-CSRF-Token', admin.csrfToken)
      .send({
        fullName: 'Nadia Chen',
        email: 'nadia.chen@resolvehub.demo',
        password: 'NadiaStrong#2026',
        role: 'agent',
        department: 'Cloud Operations',
        jobTitle: 'SRE Specialist',
      });
    expect(createdUserRes.status).toBe(201);

    const changeMarcusRole = await admin.agent
      .patch(`/api/users/${agent.user.id}`)
      .set('X-CSRF-Token', admin.csrfToken)
      .send({ role: 'requester' });
    expect(changeMarcusRole.status).toBe(200);

    // Marcus's previous session must now be invalidated!
    const marcusAfterPrivilegeChange = await agent.agent.get('/api/auth/me');
    expect(marcusAfterPrivilegeChange.status).toBe(401);
  });

  it('allows authenticated password change and revokes prior sessions', async () => {
    const session1 = await loginAs(app, 'devon.brooks@resolvehub.demo');
    const session2 = await loginAs(app, 'devon.brooks@resolvehub.demo');

    const changeRes = await session1.agent
      .post('/api/auth/change-password')
      .set('X-CSRF-Token', session1.csrfToken)
      .send({
        currentPassword: TEST_DEMO_PASSWORD,
        newPassword: 'DevonNewPass#2026',
      });
    expect(changeRes.status).toBe(200);
    expect(changeRes.body.data.passwordChanged).toBe(true);

    // Old session 2 must be invalidated
    expect((await session2.agent.get('/api/auth/me')).status).toBe(401);

    // New password works for login
    const relogin = await loginAs(app, 'devon.brooks@resolvehub.demo', 'DevonNewPass#2026');
    expect(relogin.user.email).toBe('devon.brooks@resolvehub.demo');
  });

  it('rejects login and existing sessions when a user account is deactivated', async () => {
    const admin = await loginAs(app, 'priya.nair@resolvehub.demo');
    const sophia = await loginAs(app, 'sophia.patel@resolvehub.demo');

    const deactivateRes = await admin.agent
      .patch(`/api/users/${sophia.user.id}`)
      .set('X-CSRF-Token', admin.csrfToken)
      .send({ isActive: false });
    expect(deactivateRes.status).toBe(200);
    expect(deactivateRes.body.data.isActive).toBe(false);

    // Existing session is rejected immediately
    expect((await sophia.agent.get('/api/auth/me')).status).toBe(401);

    // Subsequent login attempt returns generic 401
    const loginAttempt = await request(app).post('/api/auth/login').send({
      email: 'sophia.patel@resolvehub.demo',
      password: TEST_DEMO_PASSWORD,
    });
    expect(loginAttempt.status).toBe(401);
    expect(loginAttempt.body.error.message).toBe('Invalid email or password.');
  });
});
