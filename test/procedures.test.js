/* "Where to go next" steps (data/procedures.json): every step and office must point to real sections of the statute
   library, every topic must have steps in both languages, and only checked phone numbers may appear. */
const test = require('node:test');
const assert = require('node:assert');
delete process.env.GEMINI_API_KEY;
const store = require('../lib/store');
const procedures = require('../lib/procedures');
const { data } = procedures;

// Phone numbers checked against official or official-portal pages (see docs/data_source.md).
const CHECKED_PHONES = ['999', '109', '1098', '16430', '16121', '16357'];

test('every topic has where-to-go steps in English and Bangla', () => {
  for (const t of store.topics) {
    const p = data.topics[t.id];
    assert.ok(p, 'no steps for ' + t.id);
    assert.ok(p.steps.length >= 1, t.id);
    for (const s of p.steps) {
      assert.ok(s.en && s.en.length > 10, t.id + ': English step');
      assert.ok(/[\u0980-\u09FF]/.test(s.bn), t.id + ': Bangla step');
    }
  }
});

test('every section named in a step or office is in the statute library and belongs to that topic', () => {
  for (const [topic, p] of Object.entries(data.topics)) {
    const allowed = new Set(store.forTopic(topic, 'muslim').concat(store.forTopic(topic, 'hindu'), store.forTopic(topic, 'christian'), store.forTopic(topic, '')).map(e => e.id));
    for (const s of p.steps) for (const id of s.sections) {
      assert.ok(store.byIds([id])[0], topic + ': unknown section ' + id);
      // General procedure (the Code of Criminal Procedure, the Constitution, the Legal Aid Act) may be cited from any topic.
      const general = /^(crpc-1898|const-bd|lapa-2000)-/.test(id);
      assert.ok(allowed.has(id) || general, topic + ': ' + id + ' is not one of the laws of this topic');
    }
  }
  for (const [k, o] of Object.entries(data.offices)) for (const id of o.sections || []) assert.ok(store.byIds([id])[0], k + ': unknown section ' + id);
});

test('offices exist, have a source, and use only checked phone numbers', () => {
  for (const [topic, p] of Object.entries(data.topics)) for (const k of p.offices) assert.ok(data.offices[k], topic + ': unknown office ' + k);
  for (const [k, o] of Object.entries(data.offices)) {
    assert.ok(o.name_en && /[\u0980-\u09FF]/.test(o.name_bn), k + ': names');
    assert.ok(o.source, k + ': source');
    if (o.phone) assert.ok(CHECKED_PHONES.includes(o.phone), k + ': phone ' + o.phone + ' is not on the checked list');
    if (o.web) assert.match(o.web, /^https:\/\/[a-z0-9.-]+\.gov\.bd\b/, k + ': official .gov.bd website');
  }
  // Any helpline-like number written in a step must be a checked one.
  for (const p of Object.values(data.topics)) for (const st of p.steps) {
    const ascii = (st.en + ' ' + st.bn).replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d));
    for (const num of ascii.match(/\b(999|10\d{1,2}|16\d{3})\b/g) || []) assert.ok(CHECKED_PHONES.includes(num), 'unchecked number in a step: ' + num);
  }
});

test('time limits written in steps match the cited sections', () => {
  const words = { '30': ['ত্রিশ', '৩০', 'thirty'], '60': ['৬০', 'ষাট', 'sixty'], '12': ['বারো', '১২', 'twelve'], '45': ['৪৫', 'পঁয়তাল্লিশ'], '7': ['৭', 'সাত'], '24': ['চব্বিশ', 'twenty-four'], '2': ['২ (দুই)', 'দুই'] };
  for (const [topic, p] of Object.entries(data.topics)) for (const s of p.steps) {
    const m = s.en.match(/\b(\d+) (days|working days|months|hours)\b/);
    if (!m || !s.sections.length) continue;
    const text = store.byIds(s.sections).map(e => (e.text_bn || '') + ' ' + (e.text_en || '')).join(' ');
    assert.ok((words[m[1]] || [m[1]]).some(w => text.includes(w)), topic + ': "' + m[0] + '" not found in ' + s.sections.join(', '));
  }
});

test('the library sent to the browser carries the steps with section details, and the Memo prompt gets them', () => {
  const { library } = require('../lib/agents');
  const lib = library();
  const wages = lib.procedures.topics.wages;
  assert.ok(wages.steps.some(s => s.sections.some(e => e.id === 'bla-2006-s132' && e.section === '132' && e.source_url)));
  assert.strictEqual(lib.procedures.offices.dncrp.phone, '16121');
  const prompt = procedures.forPrompt('family', 'en', 'hindu');
  assert.ok(!/Arbitration Council/.test(prompt), 'Muslim-law step left out for other personal laws');
  assert.ok(/Arbitration Council/.test(procedures.forPrompt('family', 'en', 'muslim')));
});

test('internal section ids never reach the user in memo steps', () => {
  const { verifyMemo } = require('../lib/verifier');
  const r = verifyMemo({ summary: 's', facts: [], next_steps: ['Go to the magistrate. [const-bd-s33, crpc-1898-s61]', 'Call 16430. [lapa-2000-s16]'], draft_complaint: '' }, [], []);
  assert.deepStrictEqual(r.memo.next_steps, ['Go to the magistrate.', 'Call 16430.']);
  assert.ok(!/\[/.test(procedures.forPrompt('arrest', 'en', '')), 'prompt steps carry no ids');
});
