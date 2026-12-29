import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'hemocare-'));
process.env.DB_PATH = join(dir, 'test.db');
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret';

let server, base, token, db;

async function api(path, method = 'GET', body) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

before(async () => {
  const { default: app } = await import('../src/app.js');
  ({ default: db } = await import('../src/config/db.js'));
  const { createUser } = await import('../src/services/auth.service.js');
  await createUser({ email: 't@t.dz', username: 't', fullName: 'Test User', password: 'password123', role: 'Admin' });
  server = app.listen(0);
  base = `http://localhost:${server.address().port}/api`;
});

after(() => {
  server.close();
  db.close();
  rmSync(dir, { recursive: true, force: true });
});

const today = new Date().toISOString().slice(0, 10);
const donor = { first_name: 'Amina', last_name: 'Benali', date_of_birth: '1990-03-15', sex: 'F', address: '', phone: '', blood_type: 'O+' };
const bag = (over) => ({ numero: '1/2026', datePrelevement: today, site: 'Fixe', type: 'Rég', donorId: 1, ...over });

test('login is required, then works', async () => {
  assert.equal((await api('/donors')).status, 401);
  assert.equal((await api('/auth/login', 'POST', { email: 't@t.dz', password: 'nope' })).status, 401);
  const res = await api('/auth/login', 'POST', { email: 't@t.dz', password: 'password123' });
  assert.deepEqual(res.body.user, { id: 1, email: 't@t.dz', name: 'Test User', role: 'Admin' });
  token = res.body.token;
});

test('donors', async () => {
  assert.equal((await api('/donors', 'POST', donor)).status, 201);
  assert.equal((await api('/donors', 'POST', { ...donor, date_of_birth: '' })).status, 400);
  assert.equal((await api('/donors/1', 'PUT', { ...donor, phone: '0550' })).body.phone, '0550');
  assert.equal((await api('/donors')).body.length, 1);
  assert.equal((await api('/donors/99')).status, 404);
});

test('bags: create, number collision, issue', async () => {
  const first = (await api('/bags', 'POST', bag())).body;
  assert.equal(first.groupage, 'O Pos');
  assert.equal(first.status, 'Disponible');
  assert.equal((await api('/bags', 'POST', bag())).body.numero, '2/2026');
  assert.equal((await api('/donors/1/donations')).body.length, 2);

  const out = { dateSortie: today, service: 'Clinique' };
  assert.equal((await api('/bags/1/issue', 'PATCH', out)).body.status, 'Sorti');
  assert.equal((await api('/bags/1/issue', 'PATCH', out)).status, 409);
});

test('an expired bag can only be discarded', async () => {
  const old = (await api('/bags', 'POST', bag({ numero: '3/2026', datePrelevement: '2020-01-01' }))).body;
  assert.equal(old.status, 'Périmé');
  const res = await api(`/bags/${old.id}/issue`, 'PATCH', { dateSortie: '2020-01-02', service: 'Clinique' });
  assert.equal(res.status, 409);
  assert.equal((await api(`/bags/${old.id}/issue`, 'PATCH', { dateSortie: today, service: 'Périmé' })).status, 200);
});

test('questionnaire eligibility', async () => {
  const { body: questions } = await api('/questionnaire');
  const answers = Object.fromEntries(questions.map((q) => [q.numero, q.numero === 1 ? 'Oui' : 'Non']));
  assert.equal((await api('/questionnaire/validate', 'POST', { answers })).body.eligible, true);
  assert.equal((await api('/questionnaire/validate', 'POST', { answers: { ...answers, 2: 'Oui' } })).body.eligible, false);
  assert.equal((await api('/questionnaire/validate', 'POST', { answers: {} })).status, 400);
});

test('stats and settings', async () => {
  const stats = (await api(`/stats?du=2000-01-01&au=${today}`)).body;
  assert.equal(stats.parSite[0].count, 3);
  assert.equal((await api('/settings', 'PUT', { dureePeremptionJours: 42 })).body.dureePeremptionJours, 42);
});
