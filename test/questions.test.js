/* Everyday questions in English, Bangla and Banglish must bring up the right section,
   and in every topic a made-up section, a made-up quote and a section of another law must be removed. */
const test = require('node:test');
const assert = require('node:assert');
delete process.env.GEMINI_API_KEY;
const store = require('../lib/store');
const { retrieve } = require('../lib/retrieval');
const { verifyRisks } = require('../lib/verifier');

// topic, question, start of the id of a section that must be found (or, with a leading "-", a part of it)
const QUESTIONS = [
  ['online_abuse', 'how can I get the video removed from facebook', 'csa-2026-s8'],
  ['online_abuse', 'আমার ফেসবুক আইডি হ্যাক হয়েছে', 'csa-2026-s18'],
  ['online_abuse', 'online e protarona kore taka niyeche', 'csa-2026-s22'],
  ['online_abuse', 'can I get compensation', 'csa-2026-s30'],
  ['data_privacy', 'how do I see what data they have about me', 'pdpa-2026-s11'],
  ['data_privacy', 'আমার তথ্য ফাঁস হয়ে গেছে', 'pdpa-2026-s20'],
  ['data_privacy', 'amar tottho bhul ache, thik korte chai', 'pdpa-2026-s12'],
  ['data_privacy', 'where do I complain', 'pdpa-2026-s31'],
  ['money', 'the friend broke our contract', 'ca-1872-s73'],
  ['money', 'তিনি মেসেজে পাওনা স্বীকার করেছেন, তামাদি হবে কি', 'la-1908-s19'],
  ['money', 'bank amar biruddhe ektorofa decree peyeche', 'mlca-2003-s19'],
  ['money', 'I was forced to sign the agreement', 'ca-1872-s15'],
  ['money', 'ব্যাংকের ঋণের মামলায় আপিল করতে চাই', 'mlca-2003-s41'],
  ['money', 'where should I file the case', 'cpc-1908-s20'],
  ['migration', 'what must be in the job contract', 'oema-2013-s22'],
  ['migration', 'বিদেশে আটকে আছি, দেশে ফিরতে চাই', 'oema-2013-s29'],
  ['migration', 'dalal er licence nai', 'oema-2013-s9'],
  ['migration', 'can the government get my money back from the agent', 'oema-2013-s43'],
  ['trafficking', 'where can she get shelter after rescue', 'htms-2026-s52'],
  ['trafficking', 'জোর করে কাজ করাচ্ছে', 'htms-2026-s9'],
  ['trafficking', 'khotipuron pabo ki', 'htms-2026-s46'],
  ['trafficking', 'compensation for the victim', 'htms-2026-s56'],
  ['road_accident', 'the hospital refused treatment after the crash', 'rta-2018-s62'],
  ['road_accident', 'বাসে বেশি ভাড়া নিয়েছে', 'rta-2018-s80'],
  ['road_accident', 'driver er licence chilo na', 'rta-2018-s4'],
  ['road_accident', 'the bus was going too fast', 'rta-2018-s44'],
  ['village_court', 'can I appeal the decision', 'vca-2006-s8'],
  ['village_court', 'উকিল নেওয়া যাবে?', 'vca-2006-s14'],
  ['village_court', 'gram adalot koto taka khotipuron dite pare', 'vca-2006-s7'],
  ['village_court', 'what if someone files a false case', 'vca-2006-s9ক'],
  ['rti', 'what information can they keep secret', 'rti-2009-s7'],
  ['rti', 'কর্মকর্তা তথ্য দেয়নি, জরিমানা হবে?', 'rti-2009-s27'],
  ['rti', 'tottho commission e obhijog korbo kivabe', 'rti-2009-s25'],
  ['birth_registration', 'how do I get a copy of the certificate', 'bdra-2004-s11'],
  ['birth_registration', 'জন্ম নিবন্ধন করতে দেরি হয়েছে', 'bdra-2004-s13'],
  ['birth_registration', 'sonod batil korte chay', 'bdra-2004-s15ক'],
  ['birth_registration', 'baby has no name yet', 'bdra-2004-s10'],
  ['disability', 'the bus did not give me a seat', 'rppd-2013-s32'],
  ['disability', 'প্রতিবন্ধী বলে চাকরি দেয়নি', 'rppd-2013-s35'],
  ['disability', 'school e bhorti ney na', 'rppd-2013-s33'],
  ['disability', 'the building has no ramp', 'rppd-2013-s34'],
  ['arrest', 'police arrested my brother without a warrant', 'crpc-1898-s54'],
  ['arrest', 'পুলিশ রিমান্ডে নিতে চায়', 'crpc-1898-s167'],
  ['arrest', 'bhai ke jamin dite chay na', 'crpc-1898-s497'],
  ['crime_report', 'my phone was stolen', 'pc-1860-s37'],
  ['crime_report', 'আমার মোবাইল চুরি হয়েছে', 'pc-1860-s37'],
  ['crime_report', 'amake marse, haat venge geche', 'pc-1860-s32'],
  ['crime_report', 'neighbour threatens to kill me', 'pc-1860-s50'],
  ['family', 'my husband wants a second marriage', 'mflo-1961-s6'],
  ['family', 'স্বামী ভরণপোষণ দেয় না', 'mflo-1961-s9'],
  ['family', 'talak dile ki korte hoy', 'mflo-1961-s7'],
  ['violence', 'he threw me out of the house, can I go back', '-s15'],
  ['violence', 'স্বামী মারে, সুরক্ষা আদেশ চাই', '-s14'],
  ['violence', 'khotipuron chai', '-s16'],
  ['dowry', 'in-laws demand a motorcycle', '-s3'],
  ['dowry', 'যৌতুকের জন্য মামলা মিথ্যা হলে', '-s6'],
  ['child_marriage', 'my parents want to marry me off, I am 15', 'cmra-2017-s5'],
  ['child_marriage', 'kazi balyobibaho poriyeche', '-s11'],
  ['land_dispute', 'neighbour took my land by force', 'lcpra-2023-s7'],
  ['land_dispute', 'জমির দলিল জাল করেছে', 'lcpra-2023-s5'],
  ['land_deal', 'dolil registry korte koto din', '-s23'],
  ['land_deal', 'developer did not hand over my flat', 'redma-2010-s15'],
  ['inheritance', 'বাবা মারা গেছেন, ভাই জমির ভাগ দেয় না', 'sata-1950-s143B'],
  ['inheritance', 'my father died before my grandfather, do I inherit', 'mflo-1961-s4']
];

for (const [topic, question, want] of QUESTIONS) {
  test('question: ' + topic + ': ' + question, () => {
    const choice = (store.topics.find(t => t.id === topic).personal_laws || {}).muslim ? 'muslim' : undefined;
    const ids = retrieve({ issue_type: topic, text: question }, store.forTopic(topic, choice), 5).map(r => r.id);
    assert.ok(ids.some(id => want.startsWith('-') ? id.includes(want) : id.startsWith(want)), want + ' is not among ' + ids.join(', '));
  });
}

for (const topic of store.topics) {
  test('false citations are removed: ' + topic.id, () => {
    const id = topic.core_sections[0], entry = store.byIds([id])[0];
    const check = (why, more) => verifyRisks([Object.assign({ title: 'x', why_it_matters: why, citation_id: id }, more)], store.all(), [id], store.laws);
    assert.strictEqual(check('See section 9999.').removed.length, 1, 'a section that does not exist');
    assert.strictEqual(check('ধারা ৯৯৯৯ দেখুন।').removed.length, 1, 'the same in Bangla');
    assert.ok(!check('It matters.', { quote: 'these words are not in any law' }).risks[0].quote, 'a made-up quote');
    const other = store.laws.find(l => l.id !== entry.act_id && /Act$/.test(l.act_name));
    assert.strictEqual(check('Section ' + entry.section + ' of the ' + other.act_name + ' applies.').removed.length, 1, 'the section of another law');
    assert.ok(!check('It matters.', { citation_id: 'made-up-1999-s1' }).risks.some(r => r.verified_citation), 'an id that does not exist');
  });
}
