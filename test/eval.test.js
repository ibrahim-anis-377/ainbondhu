/* Retrieval quality on the held-out questions in test/eval, and the "not covered yet" check.
   The numbers are floors, so a change that makes search worse fails here. Current results: docs/evaluation.md. */
const test = require('node:test');
const assert = require('node:assert');
delete process.env.GEMINI_API_KEY;
const store = require('../lib/store');
const { retrieve, coverage } = require('../lib/retrieval');

function score(file) {
  const { questions } = require('./eval/' + file);
  return questions.map(q => {
    const hits = retrieve({ issue_type: q.topic, text: q.q }, store.forTopic(q.topic, q.personal_law || ''), 5);
    const ids = hits.map(h => h.id);
    return { q, found: q.covered === false ? null : q.expect.some(id => ids.includes(id)), cov: coverage(hits, q.topic) };
  });
}

test('main set: the right section is in the top 5 for at least 95% of answerable questions', () => {
  const rows = score('questions.json').filter(r => r.q.covered !== false);
  const found = rows.filter(r => r.found).length;
  assert.ok(found / rows.length >= 0.95, found + ' of ' + rows.length + ': ' + rows.filter(r => !r.found).map(r => r.q.q).join(' | '));
});

test('fresh set: at least 85% (this set is never used to tune the word lists)', () => {
  const rows = score('fresh.json');
  const found = rows.filter(r => r.found).length;
  assert.ok(found / rows.length >= 0.85, found + ' of ' + rows.length);
});

test('questions the library does not cover are flagged as weak', () => {
  const out = score('questions.json').filter(r => r.q.covered === false);
  const flagged = out.filter(r => r.cov.level === 'weak').length;
  assert.ok(flagged >= 4, flagged + ' of ' + out.length + ' flagged');
});

test('few answerable questions are flagged as weak', () => {
  const rows = score('questions.json').concat(score('fresh.json')).filter(r => r.q.covered !== false);
  const weak = rows.filter(r => r.cov.level === 'weak').length;
  assert.ok(weak / rows.length <= 0.1, weak + ' of ' + rows.length + ' flagged weak');
});

test('coverage ignores the bonus a core section always gets', () => {
  const issue = 'rent';
  assert.strictEqual(coverage([{ id: 'x', score: 5.5, matched: ['core section for rent', 'ভাড়া'] }], issue).level, 'weak');
  assert.strictEqual(coverage([{ id: 'x', score: 7.5, matched: ['core section for rent', 'ভাড়া'] }], issue).level, 'strong');
  assert.strictEqual(coverage([], issue).level, 'weak');
});

test('the Retrieval agent reports coverage, and logs a gap without the user\'s words', async () => {
  const { runAgent } = require('../lib/agents');
  const logs = []; const orig = console.log; console.log = (...a) => logs.push(a.join(' '));
  let weak, strong;
  try {
    weak = await runAgent('retrieval', { issue_type: 'rent', text: 'Can my landlord stop me from keeping a pet cat' });
    strong = await runAgent('retrieval', { issue_type: 'rent', text: 'বাড়িওয়ালা ভাড়ার রসিদ দিচ্ছে না' });
  } finally { console.log = orig; }
  assert.strictEqual(weak.coverage.level, 'weak');
  assert.strictEqual(strong.coverage.level, 'strong');
  const gap = logs.find(l => l.startsWith('[gap]'));
  assert.ok(gap, 'a gap line is logged');
  assert.ok(!/cat|landlord/i.test(gap), 'the log holds no user text: ' + gap);
});
