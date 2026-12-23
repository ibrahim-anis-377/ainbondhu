/* Downloads laws from the official Laws of Bangladesh website, one page at a time.
   Output: data/source/laws-list.json      every law on the site: id, title, year, status, whether it only amends another
           data/source/acts/<id>.json      the sections of one law, exactly as published
           data/source/download-log.json   laws that could not be downloaded, and why
           docs/import-report.md           a report for the team, rewritten after every run
   Run:    node scripts/fetch-bdlaws.js --list               only refresh the list of laws
           node scripts/fetch-bdlaws.js --ids 305,476
           node scripts/fetch-bdlaws.js --topic family       topics are in data/source/topic-laws.json
           node scripts/fetch-bdlaws.js --all                shows the size of the job; add --confirm to start it
   Laws already saved are skipped, so a stopped run can simply be started again. --refresh downloads them again.
   This does not add anything to the app. scripts/import-bdlaws.js does that. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { sectionNumber, unnumbered, languageOf } = require('./import-bdlaws.js');

const ROOT = path.join(__dirname, '..');
const SITE = 'https://bdlaws.minlaw.gov.bd/';
const INDEX_URL = SITE + 'laws-of-bangladesh-chronological-index.html';
const GAP_MS = 3000;                 // the shortest wait between two requests
const TIMEOUT_MS = 180000;           // the site is slow, a large law can take more than a minute
const RETRY_WAITS = [15000, 60000];  // two more tries, each after a longer wait
const LIST_MAX_AGE_MS = 7 * 24 * 3600 * 1000;

/* ---------- reading a page ---------- */

/* The site sends UTF-16 big-endian. Read as UTF-8 it silently turns into garbage, so the bytes decide. */
function decode(buf, contentType) {
  let encoding = 'utf-8';
  const head = buf.subarray(0, 4000);
  const zeros = parity => head.filter((b, i) => i % 2 === parity && b === 0).length;
  if (buf[0] === 0xfe && buf[1] === 0xff) encoding = 'utf-16be';
  else if (buf[0] === 0xff && buf[1] === 0xfe) encoding = 'utf-16le';
  else if (zeros(0) > head.length / 8) encoding = 'utf-16be';
  else if (zeros(1) > head.length / 8) encoding = 'utf-16le';
  else if (/utf-16le/i.test(contentType || '')) encoding = 'utf-16le';
  else if (/utf-16/i.test(contentType || '')) encoding = 'utf-16be';
  return { html: new TextDecoder(encoding).decode(buf), encoding };
}

const isComplete = html => /<\/html>\s*$/i.test(html);

const ENTITIES = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’', ndash: '–', mdash: '—', hellip: '…', frac12: '½', frac14: '¼', frac34: '¾', times: '×', divide: '÷', deg: '°', pound: '£', sect: '§', middot: '·', bull: '•', zwj: '\u200d', zwnj: '\u200c' };
const entity = (all, name) => {
  if (name[0] === '#') {
    const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : all;
  }
  return Object.hasOwn(ENTITIES, name) ? ENTITIES[name] : all;
};

function toText(html) {
  return html
    .replace(/<!--[\s\S]*?-->|<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, '')
    // A footnote number is kept only before a bracket, where it marks amended text and the importer expects it.
    .replace(/<sup[^>]*>\s*(?:<a[^>]*>)?\s*([\d০-৯]+)\s*(?:<\/a>)?\s*<\/sup>((?:\s*<\/span>)*)(\s*\[)?/gi, (m, n, close, bracket) => close + (bracket ? n + bracket : ''))
    .replace(/<\/t[dh]>\s*(?=<t[dh])/gi, ' | ')
    .replace(/<br\s*\/?>|<\/(?:p|div|tr|li|h\d|table)>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&(#x?[0-9a-f]+|[a-z][a-z0-9]*);/gi, entity)
    .replace(/[ \t\r\u00a0]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{2,}/g, '\n').trim();
}
const oneLine = html => toText(html).replace(/\s+/g, ' ').trim();
const first = (html, re) => { const m = re.exec(html); return m ? oneLine(m[1]) : ''; };
const digits = s => String(s).replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d));

function parseIndex(html) {
  const laws = new Map();
  for (const row of html.match(/<tr[\s\S]*?<\/tr>/gi) || []) {
    const link = /href="\/?act-(\d+)\.html"/.exec(row);
    if (!link) continue;
    const cells = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(m => oneLine(m[1]));
    const title = cells[0] || '';
    const year = /\d{4}/.exec(digits(cells[2] || '')) || /\d{4}(?!.*\d{4})/.exec(digits(title));
    laws.set(link[1], {
      id: link[1], title, number: cells[1] || '', year: year ? Number(year[0]) : null,
      status: /text-style-repealed/.test(row) || /\[\s*(?:repealed|রহিত)\s*\]/i.test(title) ? 'repealed' : 'in_force',
      amends_only: /\((?:[^()]*\s)?(?:amendment|সংশোধন)\s*\)/i.test(title.normalize('NFC')) // some titles store the vowel ো as two signs
    });
  }
  return [...laws.values()];
}

/* Titles differ between the index and the law page in spacing, invisible characters and the repealed tag. */
const titleKey = t => String(t).normalize('NFC').replace(/\[\s*(?:repealed|রহিত)\s*\]/gi, '').replace(/[^\p{L}\p{M}\p{N}]/gu, '').toLowerCase();

function parseLaw(html) {
  const title = first(html, /<h3[^>]*>([\s\S]*?)<\/h3>/i);
  const end = html.lastIndexOf('<div class="footnoteListAll');
  const parts = html.slice(0, end < 0 ? html.length : end).split(/<div class="row lineremoves\s*">/);
  const sections = [];
  let chapter = '';
  for (const row of parts.slice(1)) {
    const headAt = row.search(/<div[^>]*txt-head/), bodyAt = row.search(/<div[^>]*txt-details/);
    const group = row.slice(0, headAt < 0 ? 0 : headAt);
    if (/act-chapter-group/.test(group)) {
      chapter = [first(group, /act-chapter-no"[^>]*>([\s\S]*?)<\/p>/), first(group, /act-chapter-name"[^>]*>([\s\S]*?)<\/p>/)].filter(Boolean).join(' ') || oneLine(group);
    }
    sections.push({
      head: headAt < 0 ? '' : oneLine(row.slice(headAt, bodyAt > headAt ? bodyAt : undefined)),
      chapter,
      body: toText(bodyAt < 0 ? (headAt < 0 ? row : '') : row.slice(bodyAt))
    });
  }
  // The purpose of the law, printed above the first section of Bangla laws.
  const intro = parts[0].slice(Math.max(0, parts[0].search(/<div class="[^"]*act-role-style/)));
  return {
    title, act_no: first(html, /<h4[^>]*>([\s\S]*?)<\/h4>/i), published: first(html, /publish-date"[^>]*>([\s\S]*?)<\/p>/i),
    preamble: /act-role-style/.test(parts[0]) ? toText(intro.replace(/<section[^>]*$/, '')) : '', sections
  };
}

/* ---------- checking what was read ---------- */

/* Missing numbers, as ranges: [1, 2, 5, 9] -> ["3-4", "6-8"]. */
function numberGaps(numbers) {
  const have = [...new Set(numbers.map(n => parseInt(n, 10)))].sort((a, b) => a - b);
  const gaps = [];
  let last = 0;
  for (const n of have) {
    if (n > last + 1) gaps.push(n - 1 === last + 1 ? String(n - 1) : (last + 1) + '-' + (n - 1));
    last = n;
  }
  return gaps;
}

function checkSections(sections) {
  const numbers = sections.map(s => sectionNumber(s.body)).filter(Boolean);
  return {
    numbered: numbers.length,
    gaps: numberGaps(numbers),
    repeated: [...new Set(numbers.filter((n, i) => numbers.indexOf(n) !== i))],
    unnumbered: sections.filter(s => !sectionNumber(s.body) && !unnumbered(s.head)).length,
    empty: sections.filter(s => !s.body).length,
    markup_left: sections.filter(s => /<\/?[a-z][^<]*$|(?:class|title|style|href)\s*=\s*['"]/i.test(s.body)).length
  };
}

/* ---------- downloading ---------- */

class SiteRefused extends Error {}
class Problem extends Error { constructor(kind, message) { super(message); this.kind = kind; } }

async function httpGet(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { 'User-Agent': 'AinBondhu law import (one page at a time)' } });
  return { status: res.status, type: res.headers.get('content-type') || '', buf: Buffer.from(await res.arrayBuffer()) };
}

/* Every request goes through one of these, so that the waits hold for retries too. */
function makeReader({ get = httpGet, sleep = ms => new Promise(r => setTimeout(r, ms)), now = Date.now } = {}) {
  let lastEnd = -Infinity;
  return async function readPage(url) {
    let problem;
    for (let attempt = 0; attempt <= RETRY_WAITS.length; attempt++) {
      const wait = attempt ? RETRY_WAITS[attempt - 1] : lastEnd + GAP_MS - now();
      if (wait > 0) await sleep(wait);
      let res;
      try { res = await get(url); } catch (e) {
        problem = new Problem('failed', e.name === 'TimeoutError' ? 'No full answer in ' + TIMEOUT_MS / 1000 + ' seconds' : 'Network error: ' + ((e.cause && e.cause.code) || e.message));
      }
      lastEnd = now();
      if (!res) continue;
      if (res.status === 403 || res.status === 429) throw new SiteRefused('The website answered ' + res.status + '. It does not want more requests now.');
      if (res.status >= 500) { problem = new Problem('failed', 'The website answered ' + res.status); continue; }
      if (res.status !== 200) throw new Problem('failed', 'The website answered ' + res.status);
      const { html, encoding } = decode(res.buf, res.type);
      if (!isComplete(html)) { problem = new Problem('incomplete', 'The page was cut off (' + res.buf.length + ' bytes received)'); continue; }
      return { html, encoding, sha256: crypto.createHash('sha256').update(res.buf).digest('hex') };
    }
    throw problem;
  };
}

async function fetchLaw(law, readPage) {
  const url = SITE + 'act-details-' + law.id + '.html';
  const page = await readPage(url);
  const parsed = parseLaw(page.html);
  if (titleKey(parsed.title) !== titleKey(law.title)) throw new Problem('failed', 'The page is titled "' + parsed.title + '", but the list says "' + law.title + '"');
  if (!parsed.sections.length) throw new Problem('failed', 'The page is complete, but no sections were found on it');
  const checks = checkSections(parsed.sections);
  if (checks.markup_left) throw new Problem('failed', 'Page code was left in the text of ' + checks.markup_left + ' sections');
  return {
    id: law.id, url, title: parsed.title, year: law.year, status: law.status, amends_only: law.amends_only,
    act_no: parsed.act_no, published: parsed.published, lang: languageOf(parsed.sections), extracted_at: new Date().toISOString(),
    encoding: page.encoding, sha256: page.sha256, preamble: parsed.preamble, checks, sections: parsed.sections
  };
}

/* ---------- files ---------- */

const files = root => ({
  list: path.join(root, 'data/source/laws-list.json'), acts: path.join(root, 'data/source/acts'),
  log: path.join(root, 'data/source/download-log.json'), topics: path.join(root, 'data/source/topic-laws.json'),
  report: path.join(root, 'docs/import-report.md')
});
const readJson = (file, fallback) => fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : fallback;
/* Written under another name first, so that a stopped run never leaves half a file. */
function save(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file + '.part', text);
  fs.renameSync(file + '.part', file);
}
const saveJson = (file, value) => save(file, JSON.stringify(value, null, 1) + '\n');

async function getList(at, readPage, refresh) {
  const saved = readJson(at.list, null);
  if (saved && !refresh && Date.now() - Date.parse(saved.downloaded_at) < LIST_MAX_AGE_MS) return saved;
  const page = await readPage(INDEX_URL);
  const laws = parseIndex(page.html);
  if (laws.length < (saved ? saved.laws.length * 0.9 : 1)) throw new Problem('failed', 'Only ' + laws.length + ' laws were found in the list, so it was not saved');
  const list = { url: INDEX_URL, downloaded_at: new Date().toISOString(), encoding: page.encoding, sha256: page.sha256, laws };
  saveJson(at.list, list);
  return list;
}

const savedLaws = at => (fs.existsSync(at.acts) ? fs.readdirSync(at.acts) : []).filter(f => /^\d+\.json$/.test(f)).sort((a, b) => parseInt(a, 10) - parseInt(b, 10)).map(f => readJson(path.join(at.acts, f)));

/* Downloads the given laws in order. Returns what happened; a refusal by the site ends the run. */
async function downloadLaws(ids, list, at, readPage, { refresh = false, say = console.log } = {}) {
  const byId = new Map(list.laws.map(l => [l.id, l]));
  const log = readJson(at.log, {});
  const result = { done: [], skipped: [], failed: [], stopped: null };
  for (const id of ids) {
    const file = path.join(at.acts, id + '.json');
    if (!refresh && fs.existsSync(file)) { result.skipped.push(id); continue; }
    const law = byId.get(id);
    try {
      const saved = await fetchLaw(law, readPage);
      saveJson(file, saved);
      delete log[id];
      result.done.push(id);
      say('  ' + id + '  ' + saved.title + ': ' + saved.checks.numbered + ' numbered sections');
    } catch (e) {
      if (e instanceof SiteRefused) { result.stopped = e.message; say('STOPPED. ' + e.message); break; }
      if (!(e instanceof Problem)) throw e;
      log[id] = { title: law.title, kind: e.kind, reason: e.message, at: new Date().toISOString() };
      result.failed.push(id);
      say('  ' + id + '  ' + law.title + ': NOT SAVED. ' + e.message);
    }
    saveJson(at.log, log);
  }
  return result;
}

/* ---------- report ---------- */

const cell = s => String(s).replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
const short = list => list.length > 12 ? list.slice(0, 12).join(', ') + ' and ' + (list.length - 12) + ' more' : list.join(', ');

function buildReport(list, laws, log, stopped) {
  const count = f => list.laws.filter(f).length;
  const failures = Object.entries(log);
  const notes = c => [
    c.gaps.length && 'Missing numbers: ' + short(c.gaps), c.repeated.length && 'Repeated numbers: ' + short(c.repeated),
    c.unnumbered && 'Rows without a number: ' + c.unnumbered, c.empty && 'Empty rows: ' + c.empty
  ].filter(Boolean).join('. ');
  const out = [
    '# Import report', '',
    'Written by `scripts/fetch-bdlaws.js`. Do not edit it by hand. Downloading a law does not add it to the app, and nobody has checked these texts yet.', '',
    '| | Laws |', '|---|---|',
    '| On the official list (' + list.downloaded_at.slice(0, 10) + ') | ' + list.laws.length + ' |',
    '| Marked repealed on the list | ' + count(l => l.status === 'repealed') + ' |',
    '| Not marked repealed | ' + count(l => l.status !== 'repealed') + ' |',
    '| Of those, only amend another law | ' + count(l => l.status !== 'repealed' && l.amends_only) + ' |',
    '| Downloaded | ' + laws.length + ' |',
    '| Failed | ' + failures.filter(([, f]) => f.kind === 'failed').length + ' |',
    '| Incomplete (page cut off, not saved) | ' + failures.filter(([, f]) => f.kind === 'incomplete').length + ' |', ''
  ];
  if (stopped) out.push('**The last run stopped early.** ' + stopped, '');
  if (failures.length) {
    out.push('## Not downloaded', '', '| Id | Law | Reason |', '|---|---|---|');
    failures.forEach(([id, f]) => out.push('| ' + id + ' | ' + cell(f.title) + ' | ' + cell(f.reason) + ' |'));
    out.push('');
  }
  out.push('## Downloaded', '',
    'A missing number is not always an error: the site leaves out some repealed sections. A person should compare each one with the official page. Numbers can repeat when a schedule or an amending law has numbered paragraphs of its own.', '',
    '| Id | Law | Language | Numbered sections | To check |', '|---|---|---|---|---|');
  laws.forEach(l => out.push('| [' + l.id + '](' + l.url + ') | ' + cell(l.title) + (l.status === 'repealed' ? ' (repealed)' : '') + ' | ' + (l.lang === 'bn' ? 'Bangla' : 'English') + ' | ' + l.checks.numbered + ' | ' + cell(notes(l.checks)) + ' |'));
  return out.join('\n') + '\n';
}

/* ---------- command line ---------- */

function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (['--list', '--all', '--confirm', '--refresh'].includes(a)) opts[a.slice(2)] = true;
    else if ((a === '--ids' || a === '--topic') && argv[i + 1] && !argv[i + 1].startsWith('--')) opts[a.slice(2)] = argv[++i];
    else throw new Error('Not understood: ' + a);
  }
  if (['list', 'ids', 'topic', 'all'].filter(k => opts[k]).length !== 1) throw new Error('Use exactly one of --list, --ids 305,476, --topic family or --all.');
  return opts;
}

function chooseIds(opts, list, topics) {
  if (opts.all) return list.laws.filter(l => l.status !== 'repealed').map(l => l.id);
  if (opts.topic && !Object.hasOwn(topics, opts.topic)) throw new Error('No topic "' + opts.topic + '". Topics: ' + Object.keys(topics).join(', '));
  const ids = [...new Set(opts.topic ? topics[opts.topic].laws.map(l => l.id) : opts.ids.split(',').map(s => s.trim()).filter(Boolean))];
  const known = new Set(list.laws.map(l => l.id));
  const unknown = ids.filter(id => !known.has(id));
  if (unknown.length || !ids.length) throw new Error('Not on the official list: ' + (unknown.join(', ') || '(no ids given)'));
  return ids;
}

async function run(argv, { root = ROOT, io, say = console.log } = {}) {
  const opts = parseArgs(argv);
  const at = files(root);
  const readPage = makeReader(io);
  const list = await getList(at, readPage, opts.list || opts.refresh);
  say(list.laws.length + ' laws on the official list (' + list.downloaded_at.slice(0, 10) + ')');
  let result = { done: [], skipped: [], failed: [], stopped: null };
  if (!opts.list) {
    const ids = chooseIds(opts, list, readJson(at.topics, {}));
    if (opts.all && !opts.confirm) {
      const left = ids.filter(id => opts.refresh || !fs.existsSync(path.join(at.acts, id + '.json'))).length;
      say('--all would download ' + left + ' laws that are not marked repealed. At 10 to 60 seconds each that is about ' + Math.ceil(left / 360) + ' to ' + Math.ceil(left / 60) + ' hours. Nothing was downloaded. Add --confirm to start.');
      return result;
    }
    result = await downloadLaws(ids, list, at, readPage, { refresh: opts.refresh, say });
    say('Downloaded ' + result.done.length + ', already saved ' + result.skipped.length + ', not saved ' + result.failed.length);
  }
  save(at.report, buildReport(list, savedLaws(at), readJson(at.log, {}), result.stopped));
  return result;
}

if (require.main === module) {
  run(process.argv.slice(2)).then(r => { if (r.stopped || r.failed.length) process.exitCode = 1; }, e => { console.error(e.message); process.exitCode = 1; });
}
module.exports = { decode, isComplete, toText, parseIndex, parseLaw, titleKey, numberGaps, checkSections, makeReader, parseArgs, chooseIds, buildReport, run, GAP_MS, RETRY_WAITS };
