/* The traffic topic, and "general" questions outside the topics, which are searched across the whole library. */
const test = require('node:test');
const assert = require('node:assert');
delete process.env.GEMINI_API_KEY;
const store = require('../lib/store');
const { retrieve, coverage } = require('../lib/retrieval');

const top = (topic, q, k = 7) => retrieve({ issue_type: topic, text: q }, store.forTopic(topic, ''), k).map(h => h.id);

test('traffic: vehicle seizure, papers, spot fines and the complaint copy are found', () => {
  assert.ok(top('traffic', 'Police took my car for overspeeding and did not give any receipt').includes('rta-2018-s115'));
  assert.ok(top('traffic', 'sergeant fined me on the spot, do I get a receipt').includes('rta-2018-s113'));
  assert.ok(top('traffic', 'traffic sergeant amar bike dhorse kagoj niye geche').includes('rta-2018-s111'));
  assert.ok(top('traffic', 'পুলিশ গাড়ি ডাম্পিং ইয়ার্ডে পাঠিয়েছে, কীভাবে ছাড়াবো').includes('rta-2018-s115'));
  assert.ok(top('traffic', 'They did not give me a copy of the case for driving without licence', 12).includes('rta-2018-s108'));
});

test('general questions search every law except religion-specific family law', () => {
  const secs = store.forTopic('general', '');
  assert.ok(secs.length > 3500);
  const limited = new Set(store.topics.filter(t => t.personal_laws).flatMap(t => Object.values(t.personal_laws).flat()));
  assert.ok(limited.size > 0);
  assert.ok(!secs.some(e => limited.has(e.act_id)), 'no religion-specific family law');
  assert.ok(secs.every(e => e.core === false));
});

test('general: a good match is answered, a weak one is "not covered"', () => {
  const run = q => { const h = retrieve({ issue_type: 'general', text: q }, store.forTopic('general', ''), 5); return { ids: h.map(x => x.id), level: coverage(h, 'general').level }; };
  const food = run('খাবারে ভেজাল দিলে কী শাস্তি');
  assert.strictEqual(food.level, 'strong');
  assert.ok(food.ids.some(id => id.startsWith('fsa-2013')), food.ids.join(','));
  for (const q of ['Which crypto should I buy', 'How do I get a passport', 'Is it legal to smoke in a public place']) assert.strictEqual(run(q).level, 'weak', q);
});

test('general questions get private notes, and the Risk agent is told not to stretch unrelated law', async () => {
  process.env.GEMINI_API_KEY = 'test-key';
  const realFetch = global.fetch;
  const prompts = [];
  global.fetch = async (url, opts) => {
    const text = JSON.parse(opts.body).contents[0].parts[0].text; prompts.push(text);
    const out = /Memo agent/.test(text) ? { summary: 's', facts: [], next_steps: [], draft_complaint: 'notes' } : { risks: [] };
    return { ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(out) }] } }] }) };
  };
  try {
    const { runAgent } = require('../lib/agents');
    await runAgent('risk', { text: 't', triage: { issue_type: 'general' }, retrieved_ids: ['fsa-2013-s28'], lang: 'en' }).catch(() => {});
    await runAgent('memo', { text: 't', triage: { issue_type: 'general' }, risks: [], lang: 'en' });
    assert.ok(prompts.some(p => /GENERAL QUESTION/.test(p)), 'risk prompt warns about whole-library matches');
    assert.ok(prompts.some(p => /private notes/.test(p)), 'memo writes private notes, not a letter');
  } finally { global.fetch = realFetch; delete process.env.GEMINI_API_KEY; }
});
