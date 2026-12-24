/* The AI helper in the header: short answers, picture descriptions, and no law that was not looked up. */
const test = require('node:test');
const assert = require('node:assert');
const { prepared } = require('../public/assistant');

async function ask(input, reply) {
  process.env.GEMINI_API_KEY = 'test-key';
  const realFetch = global.fetch, realLog = console.log;
  let sent; const replies = [].concat(reply); let calls = 0;
  console.log = () => {};
  global.fetch = async (url, opts) => { sent = JSON.parse(opts.body); return { ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(replies[Math.min(calls++, replies.length - 1)]) }] } }] }) }; };
  try { return { out: await require('../lib/agents').runAgent('assistant', input), sent, calls }; } finally { global.fetch = realFetch; console.log = realLog; delete process.env.GEMINI_API_KEY; }
}

test('the helper sends the chat and picture, and tidies the answer', async () => {
  const { out, sent } = await ask({ text: 'what is this?', lang: 'en', history: [{ role: 'user', text: 'hello' }, { role: 'helper', text: 'Hi!' }], file: { mime: 'image/jpeg', data: 'AAAA' } },
    { description: 'A **rent receipt** for one month.', reply: '', suggestions: ['a', 'b', 'c', 'd'], page: 'evil', danger: 'yes' });
  assert.deepStrictEqual(out, { description: 'A rent receipt for one month.', reply: '', suggestions: ['a', 'b', 'c'], page: null, danger: false });
  assert.strictEqual(sent.contents[0].parts[1].inline_data.data, 'AAAA');
  assert.match(sent.contents[0].parts[0].text, /USER: hello\nHELPER: Hi!/);
});

test('the helper knows the page names people see, and drops suggestions with stray letters', async () => {
  global.window = {}; require('../public/i18n'); const S = global.window.AB_STRINGS; delete global.window;
  const english = (await ask({ text: 'my case' }, { reply: 'OK.' })).sent.system_instruction.parts[0].text;
  const { out, sent } = await ask({ text: 'কেস' }, { reply: 'ঠিক আছে।', suggestions: ['কে\u0a38 খুলব', 'আচ্ছা।'], page: null });
  assert.deepStrictEqual(out.suggestions, ['আচ্ছা।']);
  const system = sent.system_instruction.parts[0].text;
  for (const key of ['case_title', 'nav_samples', 'nav_help', 'nav_library', 'nav_about_app', 'nav_cases', 'nav_login']) for (const [lang, prompt] of [['en', english], ['bn', system]]) assert.ok(prompt.includes('"' + S[lang][key] + '"'), key + ' ' + lang);
});

test('the case page is always called by its menu name', async () => {
  const say = async (text, reply) => (await ask({ text }, { reply })).out.reply;
  for (const name of ['the case page', 'our case page', "our 'case' page", 'your case page', 'the Your case page']) assert.strictEqual(await say('hello', 'Look at ' + name + ' now.'), 'Look at the Your case page now.');
  assert.strictEqual(await say('hello', 'Open Your case.'), 'Open Your case.');
  assert.strictEqual(await say('কেস', "আমাদের 'case' পেজে যান।"), 'আমাদের আপনার কেস পেজে যান।');
});

test('the answer language follows the message, and a wrong answer is asked for again', async () => {
  const lang = async (text, site) => /only in Bangla/.test((await ask({ text, lang: site }, [{ reply: 'x' }])).sent.system_instruction.parts[0].text) ? 'bn' : 'en';
  assert.deepStrictEqual([await lang('how can I check my rent agreement?', 'bn'), await lang('ami ki phone diye scan korte pari?', 'en'), await lang('আইন কোথায়?', 'en'), await lang('ok', 'bn'), await lang('ok', 'en')], ['en', 'bn', 'bn', 'bn', 'en']);
  const retried = await ask({ text: 'আইন কোথায় পড়ব?' }, [{ reply: 'আইনের официальный পাঠ।' }, { reply: 'আইন লাইব্রেরি দেখুন।' }]);
  assert.strictEqual(retried.out.reply, 'আইন লাইব্রেরি দেখুন।'); assert.strictEqual(retried.calls, 2);
  assert.strictEqual((await ask({ text: 'hello' }, [{ reply: 'হ্যালো' }, { reply: 'Hi!' }])).out.reply, 'Hi!');
  assert.strictEqual((await ask({ text: 'hello' }, { reply: 'Hi!' })).calls, 1);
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
