/* Users may upload confidential papers such as land deeds. These tests check the promises the About page makes. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { hideIds, hideIdsDeep, HIDDEN } = require('../public/privacy');

test('ID, phone, bank and passport numbers are hidden before sending', () => {
  const cases = [
    ['My NID is 1990123456789', 'My NID is ' + HIDDEN],
    ['NID 8234567890 and smart card', 'NID ' + HIDDEN + ' and smart card'],
    ['জাতীয় পরিচয়পত্র ১৯৯০১২৩৪৫৬৭৮৯', 'জাতীয় পরিচয়পত্র ' + HIDDEN],
    ['call 01712345678 now', 'call ' + HIDDEN + ' now'],
    ['call +880 1712-345678', 'call ' + HIDDEN],
    ['ফোন ০১৭১২৩৪৫৬৭৮', 'ফোন ' + HIDDEN],
    ['account 1234 5678 9012 3', 'account ' + HIDDEN],
    ['passport A01234567', 'passport ' + HIDDEN]
  ];
  for (const [input, want] of cases) assert.strictEqual(hideIds(input), want, input);
});

test('ordinary facts the law needs are kept', () => {
  for (const s of ['Rent BDT 15,000 since 12/03/2024', 'Section 420 of the Penal Code, 1860', 'Paid Tk 25000000 for 5 katha, dag no. 1234, khatian 567', 'Mouza Rampura, JL 45']) {
    assert.strictEqual(hideIds(s), s);
  }
});

test('the file itself and our own ids pass through untouched', () => {
  const input = { text: 'NID 1990123456789', file: { mime: 'image/jpeg', data: '12345678901234567890' }, retrieved_ids: ['x-1234567890123'], list: ['01712345678'] };
  const out = hideIdsDeep(input);
  assert.strictEqual(out.text, 'NID ' + HIDDEN);
  assert.strictEqual(out.file.data, input.file.data);
  assert.deepStrictEqual(out.retrieved_ids, input.retrieved_ids);
  assert.deepStrictEqual(out.list, [HIDDEN]);
});

test('server logs never contain what the user sent, even when the AI fails', async () => {
  const SECRET = 'SECRET-DEED-TEXT-7d1f';
  const lines = [];
  const orig = { error: console.error, log: console.log, warn: console.warn };
  for (const k of Object.keys(orig)) console[k] = (...a) => lines.push(a.map(String).join(' '));
  const realFetch = global.fetch;
  const { runAgent } = require('../lib/agents');
  try {
    process.env.GEMINI_API_KEY = 'test-key';
    // 1. The provider fails and quotes the request back in its error body.
    global.fetch = async (url, opts) => ({ ok: false, status: 400, text: async () => JSON.stringify({ error: { status: 'INVALID_ARGUMENT', message: 'bad request: ' + opts.body } }) });
    for (const agent of ['intake', 'triage', 'document']) {
      await runAgent(agent, { text: SECRET, document_text: SECRET, lang: 'en' }).catch(() => {});
    }
    // 2. The provider answers with text that is not JSON and repeats the input.
    global.fetch = async () => ({ ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: 'not json ' + SECRET }] } }] }) });
    await runAgent('triage', { text: SECRET, lang: 'en' }).catch(() => {});
    // 3. Through the API handler, as on Vercel.
    const handler = require('../api/agent');
    const res = { headers: {}, statusCode: 200, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.statusCode = c; return this; }, json() { return this; }, end() { return this; }, send() { return this; } };
    await Promise.resolve(handler({ method: 'POST', body: { agent: 'intake', input: { text: SECRET, lang: 'en' } }, headers: {} }, res)).catch(() => {});
  } finally {
    Object.assign(console, orig);
    global.fetch = realFetch;
    delete process.env.GEMINI_API_KEY;
  }
  assert.ok(lines.length > 0, 'the failures were logged');
  for (const l of lines) assert.ok(!l.includes(SECRET), 'user text leaked into a log line: ' + l.slice(0, 120));
});

test('security headers are sent by Vercel and the local server', () => {
  const v = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'vercel.json'), 'utf8'));
  const h = Object.fromEntries(v.headers[0].headers.map(x => [x.key, x.value]));
  assert.match(h['Content-Security-Policy'], /script-src 'self';/);
  assert.match(h['Content-Security-Policy'], /frame-ancestors 'none'/);
  assert.match(h['Content-Security-Policy'], /connect-src 'self'/);
  assert.strictEqual(h['Referrer-Policy'], 'no-referrer');
  assert.strictEqual(h['X-Content-Type-Options'], 'nosniff');
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8'), /setSecurityHeaders\(res\)/);
});

test('saved cases never keep the document details, and expire', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'public', 'app.js'), 'utf8');
  assert.match(app, /document: null/);
  assert.match(app, /text: hideIds\(c\.text\)/);
  assert.match(app, /KEEP_DAYS = 30/);
  assert.match(app, /data: null/, 'the uploaded file is forgotten after reading');
  assert.match(app, /input: hideIdsDeep\(input\)/);
});
