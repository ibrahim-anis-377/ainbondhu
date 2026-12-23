/* The download tool, tested with a made-up website. No test here uses the network. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const F = require('../scripts/fetch-bdlaws.js');

const utf16be = s => { const b = Buffer.from('\ufeff' + s, 'utf16le'); b.swap16(); return b; };
const indexRow = (id, title, no, year, cls = '') => `<tr> <td> <a ${cls} href="/act-${id}.html"> ${title} </a> </td> <td> <a href="/act-${id}.html"> ${no} </a> </td> <td> <a href="/act-${id}.html"> ${year} </a> </td> </tr>`;
const INDEX = '<html><body><table>' + [
  indexRow('10', 'The Sample Act, 1950', 'II', '1950'),
  indexRow('20', 'নমুনা আইন, ২০১০', '৫', '২০১০'),
  indexRow('30', 'The Old Act, 1901 [Repealed]', 'I', '1901', 'class="text-style-repealed"'),
  indexRow('40', 'নমুনা (সংশোধন) আইন, ২০২০', '৭', '২০২০')
].join('') + '</table></body></html>\n';
const lawRow = (head, body, chapter = '') => `<div class="row lineremoves "> ${chapter} <div class="col-sm-3 txt-head" style="float: left;"> ${head} </div> <div class="col-sm-9 txt-details" id="sec-dec"> ${body} </div> </div>`;
const lawPage = (title, rows) => `<html><body><h3> ${title} </h3><h4> ( ACT NO. II OF 1950 ) </h4><p class="pull-right publish-date"> [ 1st May, 1950 ] </p>
  <div class="text-center act-role-style"> <strong> An Act about samples. </strong> </div><section class="bg-striped "> ${rows.join('')}
  <hr/> <div> <img src="x.jpg"> </div> <div class="footnoteListAll"> <ul><li>A footnote that is not law text</li></ul> </div></section></body></html>\n`;
const CHAPTER = '<div class="act-chapter-group"> <p class="act-chapter-no"> Chapter I </p> <p class="act-chapter-name" style="x"> BASICS </p> </div>';
const NOTE = "<span class='footnote' title='Was changed in 1973'><span class='word-formet'><sup class='en'><a href='1' >7</a></sup></span></span>";
const PAGES = {
  10: lawPage(NOTE.replace(/<a href='1' >|<\/a>/g, '') + 'The Sample Act, 1950', [
    lawRow('Short title', '1. This is the Sample Act.', CHAPTER),
    lawRow('Rule', `2. A person may<div class="clbr">&nbsp;</div>(a) ask ${NOTE}[in writing]; &amp;<br/>(b) wait&#39;s end.`),
    lawRow('Next', '5A. Later.')
  ]),
  20: lawPage('নমুনা  আইন, ২০১০', [lawRow('শিরোনাম', '<p>১। এই আইন নমুনা আইন নামে অভিহিত হইবে।</p>')]),
  40: lawPage('নমুনা (সংশোধন) আইন, ২০২০', [lawRow('শিরোনাম', '১। এই আইন।')])
};

/* A site that answers from PAGES, with `overrides[id]` answering first (one item for each request). */
function fakeSite(overrides = {}) {
  let clock = 0;
  const calls = [];
  return {
    calls,
    io: {
      now: () => clock,
      sleep: async ms => { clock += ms; },
      get: async url => {
        const id = (/act-details-(\d+)/.exec(url) || [])[1] || 'index';
        calls.push({ id, at: clock });
        clock += 1000;
        const next = (overrides[id] || []).shift();
        if (next instanceof Error) throw next;
        const html = next && next.html !== undefined ? next.html : id === 'index' ? INDEX : PAGES[id];
        return { status: (next && next.status) || 200, type: 'text/html;charset=UTF-16', buf: utf16be(html || '<html></html>') };
      }
    }
  };
}
const tempRoot = t => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'bdlaws-')); t.after(() => fs.rmSync(d, { recursive: true, force: true })); return d; };
const read = (root, f) => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const quiet = () => {};

test('the encoding is taken from the bytes, with or without a mark at the start', () => {
  assert.equal(F.decode(utf16be('<html>আইন</html>'), 'text/html').html, '<html>আইন</html>');
  assert.equal(F.decode(utf16be('\r\n<html>আইন</html>').subarray(2), '').encoding, 'utf-16be');
  assert.equal(F.decode(Buffer.from('<html>আইন</html>'), 'text/html;charset=UTF-8').encoding, 'utf-8');
});

test('the list of laws gives id, title, year, status and amending laws', () => {
  const laws = F.parseIndex(INDEX);
  assert.deepEqual(laws.map(l => [l.id, l.year, l.status, l.amends_only]), [
    ['10', 1950, 'in_force', false], ['20', 2010, 'in_force', false], ['30', 1901, 'repealed', false], ['40', 2020, 'in_force', true]]);
});

test('a law page is read without footnote texts, and amended text keeps its mark', () => {
  const law = F.parseLaw(PAGES[10]);
  assert.equal(law.title, 'The Sample Act, 1950');
  assert.equal(law.preamble, 'An Act about samples.');
  assert.deepEqual(law.sections[0], { head: 'Short title', chapter: 'Chapter I BASICS', body: '1. This is the Sample Act.' });
  assert.equal(law.sections[1].body, "2. A person may\n(a) ask 7[in writing]; &\n(b) wait's end.");
  assert.equal(law.sections[2].chapter, 'Chapter I BASICS');
  assert.ok(!JSON.stringify(law).includes('footnote'));
});

test('missing section numbers are reported as ranges', () => {
  assert.deepEqual(F.numberGaps(['1', '2', '5A', '9', '9ক']), ['3-4', '6-8']);
  assert.deepEqual(F.numberGaps(['2', '3']), ['1']);
});

test('a run saves the law, waits between pages, writes the report, and skips saved laws next time', async t => {
  const root = tempRoot(t), site = fakeSite();
  const r = await F.run(['--ids', '10,20'], { root, io: site.io, say: quiet });
  assert.deepEqual(r.done, ['10', '20']);
  for (let i = 1; i < site.calls.length; i++) assert.ok(site.calls[i].at - site.calls[i - 1].at >= F.GAP_MS + 1000);
  const law = read(root, 'data/source/acts/10.json');
  assert.equal(law.encoding, 'utf-16be');
  assert.match(law.sha256, /^[0-9a-f]{64}$/);
  assert.match(law.url, /act-details-10\.html$/);
  assert.equal(law.lang, 'en');
  const report = fs.readFileSync(path.join(root, 'docs/import-report.md'), 'utf8');
  assert.match(report, /\| Downloaded \| 2 \|/);
  assert.match(report, /Missing numbers: 3-4/);
  const before = site.calls.length;
  const again = await F.run(['--ids', '10,20'], { root, io: site.io, say: quiet });
  assert.deepEqual(again.skipped, ['10', '20']);
  assert.equal(site.calls.length, before);
});

test('a page that is cut off is tried three times with longer waits, and never saved', async t => {
  const root = tempRoot(t), cut = { html: PAGES[10].slice(0, -30) }, site = fakeSite({ 10: [cut, cut, cut] });
  const r = await F.run(['--ids', '10,20'], { root, io: site.io, say: quiet });
  assert.deepEqual([r.failed, r.done], [['10'], ['20']]);
  const tries = site.calls.filter(c => c.id === '10');
  assert.equal(tries.length, 3);
  assert.ok(tries[1].at - tries[0].at >= F.RETRY_WAITS[0] && tries[2].at - tries[1].at >= F.RETRY_WAITS[1]);
  assert.ok(!fs.existsSync(path.join(root, 'data/source/acts/10.json')));
  assert.equal(read(root, 'data/source/download-log.json')['10'].kind, 'incomplete');
  assert.match(fs.readFileSync(path.join(root, 'docs/import-report.md'), 'utf8'), /Incomplete[^|]*\| 1 \|/);
  await F.run(['--ids', '10'], { root, io: site.io, say: quiet });
  assert.deepEqual(read(root, 'data/source/download-log.json'), {});
});

test('a busy site or a lost connection is tried again', async t => {
  const site = fakeSite({ 10: [{ status: 503 }, new Error('socket hang up')] });
  const r = await F.run(['--ids', '10'], { root: tempRoot(t), io: site.io, say: quiet });
  assert.deepEqual(r.done, ['10']);
});

for (const status of [403, 429]) test('a ' + status + ' answer stops the whole run at once', async t => {
  const root = tempRoot(t), site = fakeSite({ 20: [{ status }] });
  const r = await F.run(['--ids', '10,20,40'], { root, io: site.io, say: quiet });
  assert.deepEqual(r.done, ['10']);
  assert.ok(r.stopped);
  assert.deepEqual(site.calls.map(c => c.id), ['index', '10', '20']);
  assert.match(fs.readFileSync(path.join(root, 'docs/import-report.md'), 'utf8'), /stopped early/);
});

test('a page for a different law, or without sections, is not saved', async t => {
  const root = tempRoot(t), site = fakeSite({ 10: [{ html: PAGES[20] }], 20: [{ html: lawPage('নমুনা আইন, ২০১০', []) }] });
  const r = await F.run(['--ids', '10,20'], { root, io: site.io, say: quiet });
  assert.deepEqual(r.failed, ['10', '20']);
  assert.ok(!fs.existsSync(path.join(root, 'data/source/acts')));
});

test('--all only explains the size of the job until it is confirmed, and leaves out repealed laws', async t => {
  const root = tempRoot(t), site = fakeSite(), said = [];
  await F.run(['--all'], { root, io: site.io, say: s => said.push(s) });
  assert.deepEqual(site.calls.map(c => c.id), ['index']);
  assert.match(said.join('\n'), /download 3 laws.*Nothing was downloaded/);
  const r = await F.run(['--all', '--confirm'], { root, io: site.io, say: quiet });
  assert.deepEqual(r.done, ['10', '20', '40']);
});

test('unknown options, topics and ids are refused before anything is downloaded', async t => {
  const list = { laws: F.parseIndex(INDEX) };
  assert.throws(() => F.parseArgs(['--everything']), /Not understood/);
  assert.throws(() => F.parseArgs(['--ids', '1', '--all']), /exactly one/);
  assert.throws(() => F.chooseIds({ ids: '10,../../x' }, list, {}), /Not on the official list/);
  assert.throws(() => F.chooseIds({ topic: 'constructor' }, list, { family: { laws: [] } }), /No topic/);
});

test('every law in the topic list is on the saved official list', () => {
  const topics = require('../data/source/topic-laws.json');
  const known = new Set(require('../data/source/laws-list.json').laws.map(l => l.id));
  for (const [name, topic] of Object.entries(topics)) for (const law of topic.laws) assert.ok(known.has(law.id), name + ' ' + law.id);
});
