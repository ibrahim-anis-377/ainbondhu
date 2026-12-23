/* Tests for the topics on losing a job, maternity, injury at work and free legal aid, for food safety,
   and for the notice that mediation may be required first. All questions are made up. */
const test = require('node:test');
const assert = require('node:assert');
delete process.env.GEMINI_API_KEY;
const store = require('../lib/store');
const { retrieve } = require('../lib/retrieval');
const { verifyRisks } = require('../lib/verifier');
const { runAgent } = require('../lib/agents');
const { sectionNumber, joinRows, buildSections } = require('../scripts/import-bdlaws');
const samples = require('../data/samples.json');

const found = (topic, text) => retrieve({ issue_type: topic, text }, store.forTopic(topic), 5).map(r => r.id);
const QUESTIONS = [
  ['rent', 'prca-1991-s7', 'landlord wants to raise the rent', 'বাড়িওয়ালা ভাড়া বাড়াতে চায়', 'bariwala vara barate chay'],
  ['job_loss', 'bla-2006-s20', 'the factory retrenched 50 workers', 'কারখানা ৫০ জনকে ছাঁটাই করেছে', 'factory theke chatai koreche'],
  ['job_loss', 'bla-2006-s27', 'I resigned after five years', 'পাঁচ বছর পর পদত্যাগ করেছি', 'ami istofa diyechi'],
  ['job_loss', 'bla-2006-s23', 'I was dismissed for misconduct', 'আমাকে বরখাস্ত করেছে', 'amake borkhasto koreche'],
  ['maternity', 'bla-2006-s46', 'I am pregnant and they refuse maternity leave', 'আমি গর্ভবতী, ছুটি দিচ্ছে না', 'ami gorbhoboti, chuti dicche na'],
  ['work_injury', 'bla-2006-s150', 'my hand was injured in a machine', 'মেশিনে হাতে আঘাত পেয়েছি', 'machine e durghotona hoyeche'],
  ['consumer', 'fsa-2013-s34', 'the restaurant sold rotten food', 'রেস্টুরেন্ট পচা খাবার দিয়েছে', 'pocha khabar diyeche'],
  ['legal_aid', 'lapa-2000-s16', 'my application was refused', 'আমার আবেদন নাকচ করেছে', 'free ukil er jonno abedon korbo'],
  ['legal_aid', 'lapa-2000-s21খ', 'is mediation compulsory before a case', 'মামলার আগে সালিশ কি বাধ্যতামূলক', 'mamlar age salish lagbe ki']
];
for (const [topic, id, ...asked] of QUESTIONS) {
  test('questions in English, Bangla and Banglish find ' + id, () => {
    for (const q of asked) assert.ok(found(topic, q).includes(id), q + ' -> ' + found(topic, q).join(', '));
  });
}

test('a section is a core section only for its own topic', () => {
  assert.ok(!found('maternity', 'leave').includes('bla-2006-s123'));
  assert.ok(!found('wages', 'salary not paid').includes('bla-2006-s150'));
});

test('a rare word counts for more than a common one', () => {
  const made = (id, heading) => ({ id, lang: 'bn', heading, text_bn: '', issue_types: ['t'] });
  const list = [made('common-1', 'শ্রমিক'), made('common-2', 'শ্রমিক'), made('common-3', 'শ্রমিক'), made('rare', 'ছাঁটাই')];
  assert.strictEqual(retrieve({ issue_type: 't', text: 'শ্রমিক ছাঁটাই' }, list)[0].id, 'rare');
});

for (const s of samples.filter(x => ['job_loss', 'maternity', 'work_injury', 'legal_aid'].includes(x.issue_type))) {
  test('a false citation is removed: ' + s.issue_type, () => {
    const real = s.outputs.en.risk.risks[0], entry = store.byIds([real.citation_id]);
    const check = more => verifyRisks([{ ...real, ...more }], entry, [real.citation_id], store.laws);
    assert.strictEqual(check({}).removed.length, 0);
    assert.strictEqual(check({ citation_id: 'made-up-s1' }).risks.length, 0);
    assert.strictEqual(check({ why_it_matters: 'Section 999 of this Act protects you.' }).removed.length, 1);
    assert.strictEqual(check({ why_it_matters: 'You must act within 17 days.' }).removed.length, 1);
    assert.strictEqual(check({ quote: 'made-up words' }).risks[0].quote, null);
  });
}

test('a section with a Bangla letter is checked in an English sentence too', () => {
  const check = (id, why) => verifyRisks([{ title: 'x', why_it_matters: why, citation_id: id }], store.byIds([id]), [id], store.laws).removed.length;
  assert.strictEqual(check('lapa-2000-s21খ', 'Section 21খ asks for mediation first.'), 0);
  assert.strictEqual(check('lapa-2000-s21খ', 'Section 21গ asks for mediation first.'), 1);
  assert.strictEqual(check('prca-1991-s10', 'Section 10ক limits the advance.'), 1, '10ক is not section 10');
});

test('the mediation notice is given only for disputes in the schedule', async () => {
  for (const t of store.topics) {
    const out = await runAgent('retrieval', { issue_type: t.id, text: 'help' });
    assert.deepStrictEqual(out.pre_case_mediation.map(e => e.id), t.id === 'rent' ? ['lapa-2000-s21খ', 'lapaa-2026-s34', 'lapaa-2026-s1'] : [], t.id);
  }
  const [schedule] = store.byIds(['lapaa-2026-s34']);
  assert.ok(schedule.text_bn.includes('ভাড়া নিয়ন্ত্রণ আইন, ১৯৯১'.normalize('NFC')) || schedule.text_bn.normalize('NFC').includes('ভাড়া নিয়ন্ত্রণ আইন, ১৯৯১'.normalize('NFC')));
});

test('a time limit is marked as unchecked until a person has checked it, and the check survives a new import', () => {
  const limits = store.all().filter(e => e.time_limit_en);
  assert.ok(limits.length >= 8);
  assert.ok(limits.every(e => e.time_limit_bn && e.time_limit_is_summary === true && typeof e.time_limit_checked === 'boolean'));
  const act = { id: '9', url: 'u', extracted_at: '2026-01-01', sections: [{ head: 'Time', chapter: '', body: '5. Within thirty days.' }] };
  const cfg = { code: 'c', act_name: 'X', act_name_bn: 'X', year: 2000, time_limits: { 5: { en: 'a', bn: 'b' } } };
  assert.strictEqual(buildSections(act, cfg, {}, [])[0].time_limit_checked, false);
  assert.strictEqual(buildSections(act, cfg, { 'c-s5': { time_limit_checked: true, time_limit_en: 'a', time_limit_bn: 'b' } }, [])[0].time_limit_checked, true);
  assert.strictEqual(buildSections(act, cfg, { 'c-s5': { time_limit_checked: true, time_limit_en: 'old', time_limit_bn: 'b' } }, [])[0].time_limit_checked, false, 'a changed summary must be checked again');
});

test('sections whose new text is not on the page carry an amendment notice', () => {
  assert.deepStrictEqual(store.all().filter(e => e.amended_by).map(e => e.id), ['bla-2006-s82', 'bla-2006-s83', 'bla-2006-s150', 'bla-2006-s151']);
});

test('several footnote marks before a number are read, and a removed section is not joined to the one before it', () => {
  assert.strictEqual(sectionNumber('72[73[২১খ। (১) আপাতত'), '21খ');
  const { rows } = joinRows([{ head: 'A', body: '1. Text' }, { head: '[বিলুপ্ত]', body: '221[***]' }, { head: 'B', body: '3. More' }]);
  assert.deepStrictEqual(rows.map(r => r.body), ['1. Text', '3. More']);
});

test('the memo is told to write to the office for legal aid, and to the other party for work', async () => {
  const realFetch = global.fetch, realLog = console.log; const prompts = [];
  process.env.GEMINI_API_KEY = 'test-key'; console.log = () => {};
  global.fetch = async (url, opts) => { prompts.push(JSON.parse(opts.body).contents[0].parts[0].text); return { ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"summary":"s","facts":[],"next_steps":[],"draft_complaint":"d"}' }] } }] }) }; };
  try {
    for (const issue_type of ['legal_aid', 'job_loss']) await runAgent('memo', { text: 't', lang: 'en', risks: [], triage: { issue_type } });
    assert.match(prompts[0], /application from the user to the office/);
    assert.match(prompts[1], /complaint from the user to the other party/);
  } finally { global.fetch = realFetch; console.log = realLog; delete process.env.GEMINI_API_KEY; }
});
