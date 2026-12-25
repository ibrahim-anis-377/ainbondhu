/* Measures how often retrieval finds the right law section for held-out questions (test/eval/questions.json).
   Run: node scripts/eval-retrieval.js          prints a summary
        node scripts/eval-retrieval.js --detail  prints every question
        node scripts/eval-retrieval.js --json    prints the summary as JSON (used by docs/evaluation.md)
   Retrieval is plain code, so this needs no API key and gives the same result every time. */
const store = require('../lib/store');
const { retrieve, coverage } = require('../lib/retrieval');
const main = require('../test/eval/questions.json').questions;
const fresh = require('../test/eval/fresh.json').questions;

const K = 5; // the app gives the Risk agent the top 5 sections (plus the core sections of the topic)
function run(questions) {
  questions = questions || main;
  const rows = questions.map(q => {
    const sections = store.forTopic(q.topic, q.personal_law || '');
    const hits = retrieve({ issue_type: q.topic, text: q.q }, sections, K);
    const ids = hits.map(h => h.id);
    const cov = coverage(hits, q.topic);
    const covered = q.covered !== false;
    const rank = covered ? Math.min(...q.expect.map(id => { const i = ids.indexOf(id); return i === -1 ? Infinity : i + 1; })) : null;
    return { q, ids, rank, found: covered ? rank !== Infinity : null, cov, best: cov ? cov.best : null };
  });
  const answerable = rows.filter(r => r.q.covered !== false), outside = rows.filter(r => r.q.covered === false);
  const pct = (n, d) => d ? Math.round(1000 * n / d) / 10 : 0;
  const byLang = {};
  answerable.forEach(r => { const l = byLang[r.q.lang] = byLang[r.q.lang] || { n: 0, found: 0 }; l.n++; if (r.found) l.found++; });
  const summary = {
    questions: rows.length,
    answerable: answerable.length,
    found_in_top5: answerable.filter(r => r.found).length,
    found_pct: pct(answerable.filter(r => r.found).length, answerable.length),
    first_pct: pct(answerable.filter(r => r.rank === 1).length, answerable.length),
    by_language: Object.fromEntries(Object.entries(byLang).map(([l, v]) => [l, { questions: v.n, found_pct: pct(v.found, v.n) }])),
    outside: outside.length,
    outside_flagged: outside.filter(r => r.cov.level === 'weak').length,
    answerable_flagged_weak: answerable.filter(r => r.cov.level === 'weak').length
  };
  return { rows, summary };
}

if (require.main === module) {
  const { rows, summary } = run(main);
  const f = run(fresh).summary;
  summary.fresh_set = { questions: f.answerable, found_in_top5: f.found_in_top5, found_pct: f.found_pct, flagged_weak: f.answerable_flagged_weak };
  if (process.argv.includes('--json')) { console.log(JSON.stringify(summary, null, 2)); process.exit(0); }
  if (process.argv.includes('--detail')) rows.forEach(r => console.log((r.q.covered === false ? (r.cov && r.cov.level === 'weak' ? 'WEAK ok ' : 'WEAK no ') : (r.found ? 'found ' + r.rank + ' ' : 'MISSED  ')) + '| best ' + (r.best == null ? '-' : r.best) + ' | ' + r.q.topic + ' | ' + r.q.q + (r.found === false ? '\n          expected ' + r.q.expect.join(' or ') + ', got ' + r.ids.join(', ') : '')));
  console.log(JSON.stringify(summary, null, 2));
}
module.exports = { run };
