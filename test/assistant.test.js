/* The AI helper in the header: short answers, picture descriptions, and no law that was not looked up. */
const test = require('node:test');
const assert = require('node:assert');
const { prepared } = require('../public/assistant');

async function ask(input, reply) {
  process.env.GEMINI_API_KEY = 'test-key';
  const realFetch = global.fetch, realLog = console.log;
  let sent;
  console.log = () => {};
  global.fetch = async (url, opts) => { sent = JSON.parse(opts.body); return { ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(reply) }] } }] }) }; };
  try { return { out: await require('../lib/agents').runAgent('assistant', input), sent }; } finally { global.fetch = realFetch; console.log = realLog; delete process.env.GEMINI_API_KEY; }
}

test('the helper sends the chat and picture, and tidies the answer', async () => {
  const { out, sent } = await ask({ text: 'what is this?', lang: 'en', history: [{ role: 'user', text: 'hello' }, { role: 'helper', text: 'Hi!' }], file: { mime: 'image/jpeg', data: 'AAAA' } },
    { description: 'A **rent receipt** for one month.', reply: '', suggestions: ['a', 'b', 'c', 'd'], page: 'evil', danger: 'yes' });
  assert.deepStrictEqual(out, { description: 'A rent receipt for one month.', reply: '', suggestions: ['a', 'b', 'c'], page: null, danger: false });
  assert.strictEqual(sent.contents[0].parts[1].inline_data.data, 'AAAA');
  assert.match(sent.contents[0].parts[0].text, /USER: hello\nHELPER: Hi!/);
});

test('the helper never states a law, court or deadline', async () => {
  const some = await ask({ text: 'my boss did not pay' }, { reply: 'Keep your pay slips. You can complain under section 132 of the Bangladesh Labour Act, 2006.', suggestions: [], page: 'help' });
  assert.strictEqual(some.out.reply, 'Keep your pay slips.');
  assert.strictEqual(some.out.page, 'case');
  const all = await ask({ text: 'বেতন দেয়নি' }, { reply: 'শ্রম আদালতে ৩০ দিনের মধ্যে মামলা করুন।', suggestions: [], page: null });
  assert.match(all.out.reply, /আপনার কেস/);
});

test('the helper rejects empty messages and files that are not pictures', async () => {
  await assert.rejects(() => ask({ text: ' ' }, {}), /Write a message/);
  await assert.rejects(() => ask({ file: { mime: 'application/pdf', data: 'AAAA' } }, {}), /picture/);
  await assert.rejects(() => require('../lib/agents').runAgent('assistant', { text: 'hi' }), /not configured/);
});

test('prepared answers for demo mode', () => {
  const key = s => prepared(s).key;
  assert.deepStrictEqual(['Hi', 'How do I start?', 'Can I scan a document?', 'Which helpline can I call?', 'Where can I read the law?', 'he beats me', 'what is 2+2'].map(key), ['hello', 'start', 'doc', 'help', 'law', 'danger', 'other']);
  assert.deepStrictEqual(['কীভাবে শুরু করব?', 'ডকুমেন্ট স্ক্যান করা যায়?', 'কোন হেল্পলাইনে কল করব?', 'আইন কোথায় পড়ব?'].map(key), ['start', 'doc', 'help', 'law']);
  assert.strictEqual(prepared('', true).key, 'image');
});
