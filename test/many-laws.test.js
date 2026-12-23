/* Tests for a library of many laws: storage, laws published in English, lettered sections,
   and citations that name the wrong law. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
delete process.env.GEMINI_API_KEY;
const store = require('../lib/store');
const server = require('../server');
const { retrieve } = require('../lib/retrieval');
const { verifyRisks, verifyMemo } = require('../lib/verifier');
const { runAgent, library } = require('../lib/agents');
const { sectionNumber, clean, buildSections, indexRecord } = require('../scripts/import-bdlaws');

const penal = require('./fixtures/penal-code-sample.json');
const penalCfg = { code: 'pc-1860', act_name: 'Penal Code', act_name_bn: 'দণ্ডবিধি', year: 1860, include: () => true };
const penalSections = buildSections(penal, penalCfg, {}, []);
const penalLaw = indexRecord(penal, penalCfg, penalSections, []);
const laws = store.laws.concat(penalLaw);
const sections = store.all().concat(penalSections);
const check = (why, id, more) => verifyRisks([Object.assign({ title: 'x', why_it_matters: why, citation_id: id }, more)], sections, [id], laws);
const kept = (why, id) => assert.deepStrictEqual(check(why, id).removed, [], why);
const dropped = (why, id) => assert.strictEqual(check(why, id).removed.length, 1, why);

/* ---------- storage ---------- */

test('the index agrees with the law files and the topics', () => {
  for (const law of store.laws) {
    const list = store.act(law.id);
    assert.strictEqual(law.section_count, list.length, law.act_name);
    assert.strictEqual(law.verified_count, list.filter(e => e.verified_by).length, law.act_name + ': run node scripts/import-bdlaws.js after marking sections as checked');
    assert.ok(list.every(e => e.act_id === law.id && e.lang === law.lang && e.id.startsWith(law.code + '-s')));
    assert.deepStrictEqual(law.topics, store.topics.filter(t => t.laws.includes(law.id)).map(t => t.id));
  }
  const files = fs.readdirSync(path.join(__dirname, '../data/laws')).filter(f => f !== 'index.json').map(f => f.replace('.json', ''));
  assert.deepStrictEqual(files.sort(), store.laws.map(l => l.id).sort());
});

test('every topic is complete and points to laws and core sections that exist', () => {
  for (const t of store.topics) {
    for (const key of ['label_en', 'label_bn', 'scope_en', 'scope_bn', 'triage_hint']) assert.ok(t[key], t.id + ' ' + key);
    assert.strictEqual(t.evidence_en.length, t.evidence_bn.length);
    assert.ok(t.laws.length && t.laws.every(id => store.act(id)), t.id + ' laws');
    assert.ok(t.helplines.length);
    assert.ok(['letter', 'authority', 'helper_note', 'none'].includes(t.draft_type));
    assert.ok(['standard', 'sensitive'].includes(t.safety));
    const core = t.laws.flatMap(id => store.act(id)).filter(e => e.core.includes(t.id)).map(e => e.id);
    assert.deepStrictEqual(core.sort(), [...t.core_sections].sort());
    assert.ok(fs.existsSync(path.join(__dirname, '../data/search-words', t.id + '.json')), t.id + ' has search words');
  }
});

test('sections are found by id, and only listed laws can be opened', () => {
  assert.deepStrictEqual(store.byIds(['prca-1991-s10', 'crpa-2009-s60', 'nope', undefined, 'prca-1991-s999']).map(e => e.id).sort(), ['crpa-2009-s60', 'prca-1991-s10']);
  for (const bad of ['../issue-types', 'index', '__proto__', 'constructor', '', '748.json', 748, null]) assert.strictEqual(store.act(bad), null, String(bad));
});

test('the library request sends no law text, and one law can be fetched on its own', async () => {
  const lib = library();
  assert.ok(!lib.statutes);
  assert.ok(!/text_bn/.test(JSON.stringify(lib.laws)));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port + '/api/library';
  try {
    const all = await (await fetch(base)).json();
    assert.strictEqual(all.laws.length, store.laws.length);
    const rent = await (await fetch(base + '?act=748')).json();
    assert.deepStrictEqual(rent.sections, store.act('748'));
    for (const bad of ['999999', '../source/bdlaws-official-bangla', '..%2Fissue-types', 'index', '']) assert.strictEqual((await fetch(base + '?act=' + bad)).status, 404, bad);
  } finally { server.close(); server.closeAllConnections(); }
});

/* ---------- importing ---------- */

test('section numbers are read in Bangla and English, with letters', () => {
  assert.strictEqual(sectionNumber('১০। কোন ব্যক্তি'), '10');
  assert.strictEqual(sectionNumber('১০ক। কোন ব্যক্তি'), '10ক');
  assert.strictEqual(sectionNumber('৩[২১খ। কতিপয় ক্ষেত্রে'), '21খ');
  assert.strictEqual(sectionNumber('5. Nothing in this Act'), '5');
  assert.strictEqual(sectionNumber('120A. When two or more'), '120A');
  assert.strictEqual(sectionNumber('12[ 4AA. Text'), '4AA');
  assert.strictEqual(sectionNumber('.\n301. If a person'), '301');
  assert.strictEqual(sectionNumber('WHEREAS it is expedient'), null);
  assert.strictEqual(sectionNumber('(1) In 1971. Something'), null);
});

test('a law published in English is stored as English, and its text is not altered', () => {
  assert.ok(penalSections.every(e => e.lang === 'en' && e.text_en && e.text_bn === ''));
  assert.match(penalSections[0].source_note, /Official English text/);
  assert.strictEqual(penalSections.find(e => e.section === 'preamble').unit, 'preamble');
  assert.ok(penalSections.some(e => e.id === 'pc-1860-s120A'));
  assert.strictEqual(clean('ৰতি', 'bn').text, 'ক্ষতি');
  assert.strictEqual(clean('ৰতি', 'en').text, 'ৰতি', 'Bangla font fixes are not applied to English laws');
  assert.ok(!penalSections.some(e => /\d\[/.test(e.text_en)), 'footnote numbers are removed');
});

test('text that continues in rows without a number is kept with its section', () => {
  const loose = penal.sections.filter(s => !sectionNumber(s.body) && s.head !== 'Preamble');
  assert.ok(loose.length > 0, 'the fixture has such rows');
  const all = penalSections.map(e => e.text_en).join('\n');
  for (const row of loose) assert.ok(all.includes(clean(row.body, 'en').text), row.head);
  assert.throws(() => buildSections({ id: '1', sections: [{ head: 'x', chapter: '', body: 'lost text' }] }, penalCfg, {}, []), /could not be read/);
});

test('articles and schedules get their own kind, and a team check survives a new import', () => {
  const act = { id: '9', url: 'u', extracted_at: '2026-01-01', sections: [{ head: 'Equality', chapter: '', body: '27. All citizens are equal.' }, { head: 'First Schedule', chapter: '', body: 'List one' }, { head: 'Second Schedule', chapter: '', body: 'List two' }] };
  const list = buildSections(act, { ...penalCfg, code: 'c', unit: 'article' }, { 'c-s27': { verified_by: 'A', verified_on: '2026-02-02' } }, []);
  assert.deepStrictEqual(list.map(e => [e.section, e.unit]), [['27', 'article'], ['schedule-1', 'schedule'], ['schedule-2', 'schedule']]);
  assert.strictEqual(list[0].verified_by, 'A');
  assert.strictEqual(list[1].verified_by, '');
});

/* ---------- searching ---------- */

test('laws in English are found from English, Bangla and Banglish questions', () => {
  const made = (id, heading, text) => ({ id, lang: 'en', heading, text_en: text, text_bn: '', issue_types: ['t'] });
  const list = [made('a', 'Receipt for rent', 'Every landlord shall give the tenant a receipt for rent paid.'), made('b', 'Wages', 'A worker shall receive wages each month.'), made('c', 'Parents', 'Current parentage and different matters.')];
  for (const q of ['my landlord gives no rent receipts', 'bariwala vara ney kintu roshid dey na', 'বাড়িওয়ালা ভাড়ার রসিদ দেয় না']) assert.strictEqual(retrieve({ issue_type: 't', text: q }, list)[0].id, 'a', q);
  assert.deepStrictEqual(retrieve({ issue_type: 't', text: 'rent' }, list).map(r => r.id), ['a'], '"rent" does not match "parent" or "different"');
  assert.strictEqual(retrieve({ text: 'criminal conspiracy' }, penalSections)[0].id, 'pc-1860-s120A');
  assert.deepStrictEqual(retrieve({ text: 'weather today' }, penalSections), []);
});

/* ---------- checking citations ---------- */

test('section 10 of one law does not pass as section 10 of another', () => {
  kept('Section 10 of the Premises Rent Control Act, 1991 limits the advance.', 'prca-1991-s10');
  kept('Under the Premises Rent Control Act 1991, section 10 limits the advance.', 'prca-1991-s10');
  kept('বাড়ী ভাড়া নিয়ন্ত্রণ আইন, ১৯৯১ এর ধারা ১০ অনুযায়ী অগ্রিম সীমিত।', 'prca-1991-s10');
  kept('বাড়ি ভাড়া নিয়ন্ত্রণ আইনের ১০ ধারা অনুযায়ী অগ্রিম সীমিত।', 'prca-1991-s10');
  dropped('Section 10 of the Bangladesh Labour Act limits the advance.', 'prca-1991-s10');
  dropped('Section 10 of the Consumer Rights Protection Act, 2009 limits the advance.', 'prca-1991-s10');
  dropped('Section 10 of the Contract Act, 1991 limits the advance.', 'prca-1991-s10');
  dropped('বাংলাদেশ শ্রম আইন, ২০০৬ এর ধারা ১০ অনুযায়ী অগ্রিম সীমিত।', 'prca-1991-s10');
  dropped('বাংলাদেশ শ্রম আইন, ২০০৬ ধারা ১০ অনুযায়ী অগ্রিম সীমিত।', 'prca-1991-s10');
  dropped('Section 5 of the Premises Rent Control Act applies.', 'pc-1860-s5');
});

test('with two laws cited, each section must go with its own law', () => {
  const memo = text => verifyMemo({ summary: text }, sections, ['prca-1991-s10', 'crpa-2009-s60'], laws).removed.length;
  assert.strictEqual(memo('See section 10 of the Premises Rent Control Act and section 60 of the Consumer Rights Protection Act.'), 0);
  assert.strictEqual(memo('See section 60 of the Premises Rent Control Act and section 10 of the Consumer Rights Protection Act.'), 1);
  assert.strictEqual(memo('বাড়ী ভাড়া নিয়ন্ত্রণ আইনের ধারা ১০ এবং ভোক্তা অধিকার সংরক্ষণ আইনের ধারা ৬০ দেখুন।'), 0);
  assert.strictEqual(memo('বাড়ী ভাড়া নিয়ন্ত্রণ আইনের ধারা ৬০ এবং ভোক্তা অধিকার সংরক্ষণ আইনের ধারা ১০ দেখুন।'), 1);
});

test('lettered sections, lists and articles are checked', () => {
  kept('Section 120A of the Penal Code, 1860 defines it.', 'pc-1860-s120A');
  dropped('Section 120 of the Penal Code defines it.', 'pc-1860-s120A');
  dropped('Section 120B of the Penal Code defines it.', 'pc-1860-s120A');
  dropped('ধারা ১০ক অনুযায়ী অগ্রিম সীমিত।', 'prca-1991-s10');
  dropped('১১ ধারা অনুযায়ী অগ্রিম সীমিত।', 'prca-1991-s10');
  dropped('Sections 10 and 14 limit the advance.', 'prca-1991-s10');
  dropped('Article 10 limits the advance.', 'prca-1991-s10');
  kept('Section 10 limits it, 2 months at most is common.', 'prca-1991-s10');
  kept('ধারা ১০, ৩ মাসের অগ্রিম নেওয়া হয়েছে।', 'prca-1991-s10');
  kept('Complaints under sections 23, 25, 26 or 27 have a limit.', 'prca-1991-s29');
  const article = [{ id: 'c-s27', act_name: 'Constitution', act_name_bn: 'সংবিধান', year: 1972, section: '27', unit: 'article', text_en: 'All are equal.' }];
  assert.strictEqual(verifyRisks([{ title: 'x', why_it_matters: 'Article 27 says so.', citation_id: 'c-s27' }], article, ['c-s27']).removed.length, 0);
  assert.strictEqual(verifyRisks([{ title: 'x', why_it_matters: 'Section 27 says so.', citation_id: 'c-s27' }], article, ['c-s27']).removed.length, 1);
});

test('courts and tribunals are checked across languages', () => {
  kept('You can apply to the Labour Court.', 'bla-2006-s132');
  kept('শ্রম আদালতে আবেদন করা যায়।', 'bla-2006-s132');
  for (const name of ['Family Court', 'Cyber Tribunal', 'Village Court', 'Money Loan Court', "Children's Court", 'Administrative Tribunal']) dropped('You can apply to the ' + name + '.', 'bla-2006-s132');
  for (const name of ['পারিবারিক আদালতে', 'সাইবার ট্রাইব্যুনালে', 'গ্রাম আদালতে', 'দেওয়ানি আদালতে']) dropped(name + ' আবেদন করা যায়।', 'bla-2006-s132');
});

test('time limits written in English words are understood', () => {
  const law = [{ id: 'e-s1', act_name: 'Test Act', year: 1900, section: '1', lang: 'en', text_en: 'File within thirty days, or within one hundred and twenty days on appeal, or twenty-one days for others.' }];
  const removed = why => verifyRisks([{ title: 'x', why_it_matters: why, citation_id: 'e-s1' }], law, ['e-s1']).removed.length;
  assert.strictEqual(removed('File within 30 days.'), 0);
  assert.strictEqual(removed('File within 21 days.'), 0);
  assert.strictEqual(removed('File within 20 days.'), 1);
  assert.strictEqual(removed('File within 45 days.'), 1);
});

test('quotes are checked against the English text of an English law', () => {
  const quote = q => check('It is defined.', 'pc-1860-s120A', { quote: q }).risks[0].quote;
  assert.strictEqual(quote('two or more persons agree'), 'two or more persons agree');
  assert.strictEqual(quote('three or more persons agree'), null);
});

test('the AI model is given the official text of an English law, shortened if it is very long', async () => {
  const long = { ...penalSections.find(e => e.section === '5'), id: 'pc-1860-s5', text_en: 'START ' + 'x'.repeat(9000) };
  const realByIds = store.byIds, realFetch = global.fetch, realLog = console.log;
  process.env.GEMINI_API_KEY = 'test-key'; console.log = () => {};
  let prompt = '';
  store.byIds = () => [long];
  global.fetch = async (url, opts) => { prompt = JSON.parse(opts.body).contents[0].parts[0].text; return { ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"risks":[]}' }] } }] }) }; };
  try {
    await runAgent('risk', { text: 't', lang: 'en', retrieved_ids: ['pc-1860-s5'] });
    assert.match(prompt, /"official_text":"START x+"/);
    assert.ok(prompt.length < 7000, 'length ' + prompt.length);
  } finally { store.byIds = realByIds; global.fetch = realFetch; console.log = realLog; delete process.env.GEMINI_API_KEY; }
});

test('section 54A of a law in English may be written as ধারা ৫৪ক, but no other letter or law passes', () => {
  const list = store.byIds(['tpa-1882-s54A']);
  const removed = text => verifyMemo({ summary: text }, list, ['tpa-1882-s54A'], store.laws).removed.length;
  assert.strictEqual(removed('সম্পত্তি হস্তান্তর আইনের ধারা ৫৪ক অনুযায়ী চুক্তি নিবন্ধিত হতে হবে।'), 0);
  assert.strictEqual(removed('সম্পত্তি হস্তান্তর আইনের ধারা ৫৪খ অনুযায়ী চুক্তি নিবন্ধিত হতে হবে।'), 1);
  assert.strictEqual(removed('সম্পত্তি হস্তান্তর আইনের ধারা ৫৪ অনুযায়ী চুক্তি নিবন্ধিত হতে হবে।'), 1);
  assert.strictEqual(removed('নিবন্ধন আইনের ধারা ৫৪ক অনুযায়ী চুক্তি নিবন্ধিত হতে হবে।'), 1);
});

test('religious law is used only when the user chose it', () => {
  for (const t of store.topics.filter(t => t.personal_laws)) {
    const limited = new Set(Object.values(t.personal_laws).flat());
    for (const id of limited) assert.ok(t.laws.includes(id), t.id + ' ' + id);
    for (const none of [undefined, 'unsure', 'constructor']) assert.ok(store.forTopic(t.id, none).every(e => !limited.has(e.act_id)), t.id);
    for (const [choice, ids] of Object.entries(t.personal_laws)) {
      assert.deepStrictEqual([...new Set(store.forTopic(t.id, choice).map(e => e.act_id))].filter(id => limited.has(id)).sort(), [...ids].sort());
    }
  }
});
