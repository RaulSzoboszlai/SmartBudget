import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe, it } from 'node:test';
import mysql from 'mysql2/promise';
import { app } from '../src/app.js';
import { env } from '../src/config/env.js';
import { connectionOptions, pool } from '../src/db/pool.js';
import { seed } from '../src/db/seed.js';

let server;
let baseUrl;
let demoToken;

async function resetDatabase() {
  const conn = await mysql.createConnection({ ...connectionOptions, multipleStatements: true });
  try {
    await conn.query(
      'CREATE DATABASE IF NOT EXISTS ?? CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci',
      [env.db.name]
    );
    await conn.query('USE ??', [env.db.name]);
    const schema = await readFile(new URL('../src/db/schema.sql', import.meta.url), 'utf8');
    await conn.query(schema);
    await conn.beginTransaction();
    await seed(conn);
    await conn.commit();
  } catch (err) {
    await conn.rollback().catch(() => {});
    throw err;
  } finally {
    await conn.end();
  }
}

async function api(method, path, { token, body, raw = false } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (raw) {
    const buf = new Uint8Array(await res.arrayBuffer());
    const hasBom = buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf;
    const text = new TextDecoder('utf-8').decode(buf);
    return { status: res.status, headers: res.headers, text, hasBom };
  }

  const text = await res.text();
  const json = text ? JSON.parse(text) : null;
  return { status: res.status, headers: res.headers, json };
}

function getMonthDates() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const mm = String(m + 1).padStart(2, '0');
  const lastDay = new Date(y, m + 1, 0).getDate();
  return {
    today: `${y}-${mm}-${String(now.getDate()).padStart(2, '0')}`,
    first: `${y}-${mm}-01`,
    last: `${y}-${mm}-${String(lastDay).padStart(2, '0')}`,
  };
}

before(async () => {
  await resetDatabase();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}/api`;
      resolve();
    });
  });

  const login = await api('POST', '/auth/login', {
    body: { email: 'demo@smartbudget.ro', password: 'parola123' },
  });
  assert.equal(login.status, 200);
  demoToken = login.json.token;
});

after(async () => {
  await resetDatabase();
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await pool.end();
});

describe('Health', () => {
  it('GET /api/health -> 200 { status: "ok" }', async () => {
    const res = await api('GET', '/health');
    assert.equal(res.status, 200);
    assert.deepEqual(res.json, { status: 'ok' });
  });
});

describe('Auth (UC1 + erori)', () => {
  const testEmail = 'test.uc1@smartbudget.ro';
  const testPassword = 'parolaTest1';
  let verificationCode;

  it('POST /api/auth/register cu email nou -> 201 si genereaza cod de 6 cifre', async () => {
    const res = await api('POST', '/auth/register', {
      body: { email: testEmail, password: testPassword },
    });
    assert.equal(res.status, 201);
    assert.equal(res.json.email, testEmail);

    const [rows] = await pool.query(
      `SELECT vc.code
       FROM verification_codes vc
       JOIN users u ON u.id = vc.user_id
       WHERE u.email = ?
       ORDER BY vc.id DESC
       LIMIT 1`,
      [testEmail]
    );
    assert.equal(rows.length, 1);
    assert.match(rows[0].code, /^\d{6}$/);
    verificationCode = rows[0].code;
  });

  it('POST /api/auth/login inainte de verificare -> 403', async () => {
    const res = await api('POST', '/auth/login', {
      body: { email: testEmail, password: testPassword },
    });
    assert.equal(res.status, 403);
    assert.ok(res.json.error?.message);
  });

  it('POST /api/auth/verify cu cod gresit -> 400 (fields.code)', async () => {
    const res = await api('POST', '/auth/verify', {
      body: { email: testEmail, code: '000000' },
    });
    assert.equal(res.status, 400);
    assert.ok(res.json.error?.fields?.code);
  });

  it('POST /api/auth/verify cu cod corect -> 200 cu token si user', async () => {
    const res = await api('POST', '/auth/verify', {
      body: { email: testEmail, code: verificationCode },
    });
    assert.equal(res.status, 200);
    assert.ok(res.json.token);
    assert.equal(res.json.user.email, testEmail);
  });

  it('POST /api/auth/register din nou cu acelasi email -> 409 (fields.email)', async () => {
    const res = await api('POST', '/auth/register', {
      body: { email: testEmail, password: testPassword },
    });
    assert.equal(res.status, 409);
    assert.ok(res.json.error?.fields?.email);
  });

  it('POST /api/auth/login cu parola gresita -> 401', async () => {
    const res = await api('POST', '/auth/login', {
      body: { email: 'demo@smartbudget.ro', password: 'gresit' },
    });
    assert.equal(res.status, 401);
  });

  it('GET /api/dashboard fara token -> 401', async () => {
    const res = await api('GET', '/dashboard');
    assert.equal(res.status, 401);
  });
});

describe('Categorii', () => {
  let createdCatId;
  let usedCustomCatId;

  it('GET /api/categories include predefinite si custom', async () => {
    const res = await api('GET', '/categories', { token: demoToken });
    assert.equal(res.status, 200);
    assert.ok(res.json.some((c) => !c.isCustom));
    const cursuri = res.json.find((c) => c.isCustom && c.name === 'Cursuri');
    assert.ok(cursuri);
    usedCustomCatId = cursuri.id;
  });

  it('POST /api/categories creeaza categorie custom -> 201', async () => {
    const res = await api('POST', '/categories', {
      token: demoToken,
      body: { name: 'TestCat', type: 'expense' },
    });
    assert.equal(res.status, 201);
    assert.equal(res.json.isCustom, true);
    createdCatId = res.json.id;
  });

  it('POST /api/categories duplicat (case-insensitive) -> 409', async () => {
    const res = await api('POST', '/categories', {
      token: demoToken,
      body: { name: 'testcat', type: 'expense' },
    });
    assert.equal(res.status, 409);
  });

  it('DELETE /api/categories/:id pe predefinita -> 403', async () => {
    const res = await api('DELETE', '/categories/1', { token: demoToken });
    assert.equal(res.status, 403);
  });

  it('DELETE /api/categories/:id pe categorie folosita -> 409', async () => {
    const res = await api('DELETE', `/categories/${usedCustomCatId}`, { token: demoToken });
    assert.equal(res.status, 409);
  });

  it('DELETE /api/categories/:id pe categorie nefolosita -> 204', async () => {
    const res = await api('DELETE', `/categories/${createdCatId}`, { token: demoToken });
    assert.equal(res.status, 204);
  });
});

describe('Tranzactii (UC2 + erori)', () => {
  const { today, last } = getMonthDates();
  let createdTxId;

  it('POST /api/transactions cu suma 0 -> 400 (fields.amount)', async () => {
    const res = await api('POST', '/transactions', {
      token: demoToken,
      body: {
        type: 'expense',
        amount: 0,
        date: today,
        description: 'Zero',
        categoryIds: [1],
        recurring: null,
        profileId: null,
      },
    });
    assert.equal(res.status, 400);
    assert.ok(res.json.error?.fields?.amount);
  });

  it('POST /api/transactions fara categorii -> 400 (fields.categoryIds)', async () => {
    const res = await api('POST', '/transactions', {
      token: demoToken,
      body: {
        type: 'expense',
        amount: 50,
        date: today,
        description: 'Fara categorii',
        categoryIds: [],
        recurring: null,
        profileId: null,
      },
    });
    assert.equal(res.status, 400);
    assert.ok(res.json.error?.fields?.categoryIds);
  });

  it('POST /api/transactions valida cu 2 categorii + recurring -> 201 si tipuri corecte', async () => {
    const res = await api('POST', '/transactions', {
      token: demoToken,
      body: {
        type: 'expense',
        amount: 125.5,
        date: today,
        description: 'Test API multi-cat rec',
        categoryIds: [1, 3],
        recurring: { frequency: 'monthly', nextDueDate: last },
        profileId: null,
      },
    });
    assert.equal(res.status, 201);
    assert.equal(typeof res.json.amount, 'number');
    assert.equal(res.json.amount, 125.5);
    assert.match(res.json.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(res.json.categories.length, 2);
    assert.equal(res.json.recurring?.frequency, 'monthly');
    createdTxId = res.json.id;
  });

  it('GET /api/transactions cu filtre combinate -> 200', async () => {
    const res = await api(
      'GET',
      '/transactions?search=Test+API&type=expense&categoryId=1&minAmount=100&maxAmount=200',
      { token: demoToken }
    );
    assert.equal(res.status, 200);
    assert.ok(res.json.items.some((t) => t.id === createdTxId));
    assert.equal(res.json.summary.count, 1);
  });

  it('PUT /api/transactions/:id modifica suma si categoriile -> 200', async () => {
    const res = await api('PUT', `/transactions/${createdTxId}`, {
      token: demoToken,
      body: {
        type: 'expense',
        amount: 140,
        date: today,
        description: 'Test API editat',
        categoryIds: [2, 3],
        recurring: null,
        profileId: null,
      },
    });
    assert.equal(res.status, 200);
    assert.equal(res.json.amount, 140);
    assert.equal(res.json.categories.length, 2);
  });

  it('DELETE /api/transactions/:id -> 204', async () => {
    const res = await api('DELETE', `/transactions/${createdTxId}`, { token: demoToken });
    assert.equal(res.status, 204);
  });

  it('GET /api/transactions/999999 -> 404', async () => {
    const res = await api('GET', '/transactions/999999', { token: demoToken });
    assert.equal(res.status, 404);
  });
});

describe('Bugete si Dashboard (UC3 + erori)', () => {
  const { today, first, last } = getMonthDates();
  let testCatId;
  let testBudgetId;
  const createdTxIds = [];

  it('POST /api/budgets cu limitAmount <= 0 -> 400', async () => {
    const res = await api('POST', '/budgets', {
      token: demoToken,
      body: { name: 'Invalid', limitAmount: 0, startDate: first, endDate: last, categoryIds: [7] },
    });
    assert.equal(res.status, 400);
    assert.ok(res.json.error?.fields?.limitAmount);
  });

  it('POST /api/budgets cu startDate > endDate -> 400', async () => {
    const res = await api('POST', '/budgets', {
      token: demoToken,
      body: { name: 'InvalidDates', limitAmount: 500, startDate: last, endDate: first, categoryIds: [7] },
    });
    assert.equal(res.status, 400);
    assert.ok(res.json.error?.fields?.endDate);
  });

  it('Buget nou trece prin ok -> warning (>=80%) -> exceeded (>=100%)', async () => {
    const cat = await api('POST', '/categories', {
      token: demoToken,
      body: { name: 'BugetTestCat', type: 'expense' },
    });
    assert.equal(cat.status, 201);
    testCatId = cat.json.id;

    const b = await api('POST', '/budgets', {
      token: demoToken,
      body: { name: 'Buget Test', limitAmount: 100, startDate: first, endDate: last, categoryIds: [testCatId] },
    });
    assert.equal(b.status, 201);
    assert.equal(b.json.status, 'ok');
    assert.equal(b.json.spent, 0);
    testBudgetId = b.json.id;

    const tx1 = await api('POST', '/transactions', {
      token: demoToken,
      body: {
        type: 'expense',
        amount: 85,
        date: today,
        description: 'Prag warning',
        categoryIds: [testCatId],
        recurring: null,
        profileId: null,
      },
    });
    assert.equal(tx1.status, 201);
    createdTxIds.push(tx1.json.id);

    const bWarn = await api('GET', `/budgets/${testBudgetId}`, { token: demoToken });
    assert.equal(bWarn.status, 200);
    assert.equal(bWarn.json.status, 'warning');
    assert.equal(bWarn.json.percent, 85);

    const tx2 = await api('POST', '/transactions', {
      token: demoToken,
      body: {
        type: 'expense',
        amount: 25,
        date: today,
        description: 'Prag exceeded',
        categoryIds: [testCatId],
        recurring: null,
        profileId: null,
      },
    });
    assert.equal(tx2.status, 201);
    createdTxIds.push(tx2.json.id);

    const bExc = await api('GET', `/budgets/${testBudgetId}`, { token: demoToken });
    assert.equal(bExc.status, 200);
    assert.equal(bExc.json.status, 'exceeded');
    assert.equal(bExc.json.percent, 110);
  });

  it('GET /api/dashboard returneaza sume, 5 tranzactii recente si alerte ordonate (exceeded primele)', async () => {
    const res = await api('GET', '/dashboard', { token: demoToken });
    assert.equal(res.status, 200);
    assert.equal(typeof res.json.balance, 'number');
    assert.equal(typeof res.json.monthIncome, 'number');
    assert.equal(typeof res.json.monthExpense, 'number');
    assert.equal(res.json.recentTransactions.length, 5);

    const statuses = res.json.alerts.map((a) => a.status);
    const firstWarning = statuses.indexOf('warning');
    const lastExceeded = statuses.lastIndexOf('exceeded');
    assert.ok(firstWarning === -1 || lastExceeded < firstWarning);
  });

  it('PUT si DELETE pe bugetul de test -> 200 / 204', async () => {
    const putRes = await api('PUT', `/budgets/${testBudgetId}`, {
      token: demoToken,
      body: { name: 'Buget Test Editat', limitAmount: 200, startDate: first, endDate: last, categoryIds: [testCatId] },
    });
    assert.equal(putRes.status, 200);
    assert.equal(putRes.json.limitAmount, 200);
    assert.equal(putRes.json.status, 'ok');

    const delRes = await api('DELETE', `/budgets/${testBudgetId}`, { token: demoToken });
    assert.equal(delRes.status, 204);

    for (const id of createdTxIds) {
      await api('DELETE', `/transactions/${id}`, { token: demoToken });
    }
    await api('DELETE', `/categories/${testCatId}`, { token: demoToken });
  });
});

describe('Statistici si Export CSV (UC4 + erori)', () => {
  const { first, last } = getMonthDates();

  it('GET /api/stats cu from > to -> 400', async () => {
    const res = await api('GET', `/stats?from=${last}&to=${first}`, { token: demoToken });
    assert.equal(res.status, 400);
  });

  it('GET /api/stats pe interval valid -> 200 cu summary, byCategory, byDay', async () => {
    const res = await api('GET', `/stats?from=${first}&to=${last}`, { token: demoToken });
    assert.equal(res.status, 200);
    assert.equal(res.json.summary.income, 3500);
    assert.equal(res.json.summary.expense, 2360);
    assert.equal(res.json.summary.difference, 1140);
    assert.ok(Array.isArray(res.json.byCategory) && res.json.byCategory.length > 0);
    assert.ok(Array.isArray(res.json.byDay) && res.json.byDay.length > 0);
  });

  it('GET /api/export/csv -> 200, text/csv, BOM UTF-8, antet si sinteza', async () => {
    const res = await api('GET', `/export/csv?from=${first}&to=${last}`, {
      token: demoToken,
      raw: true,
    });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') || '', /text\/csv/i);
    assert.equal(res.hasBom, true);

    const lines = res.text.replace(/^\uFEFF/, '').trim().split(/\r?\n/);
    assert.equal(lines[0], 'Data,Tip,Descriere,Categorii,Suma');
    assert.ok(lines.some((l) => l.startsWith('Venituri,,,,3500')));
    assert.ok(lines.some((l) => l.startsWith('Cheltuieli,,,,2360')));
    assert.ok(lines.some((l) => l.startsWith('Diferență,,,,1140')));
  });
});
