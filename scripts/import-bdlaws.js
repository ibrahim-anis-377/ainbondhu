/* Builds the law library from the official text saved from bdlaws.minlaw.gov.bd.
   Input:  data/source/acts/<act id>.json  (saved by scripts/fetch-bdlaws.js)
   Output: data/laws/<act id>.json  (the sections of one law) and data/laws/index.json (one record per law)
   Run:    node scripts/import-bdlaws.js
   Re-run it whenever a law is downloaded again, or after a team member marks sections as checked,
   so that the counts in the index are right. Team verification fields are kept. */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const SOURCE = path.join(root, 'data/source/acts');
const OUT = path.join(root, 'data/laws');
const TOPICS = JSON.parse(fs.readFileSync(path.join(root, 'data/issue-types.json'), 'utf8'));

/* The laws to load, in the order they are listed in the app. Topics and core sections are set in data/issue-types.json.
   Every section is loaded unless `include` says otherwise.
   time_limits: a short summary of a limit that the section's own text states. A person must check each one (docs/review-queue.md).
   amended: sections changed by a later law whose new text is not on this law's page.
   Optional: unit: 'article' for a law divided into articles, such as the Constitution. */
const ACTS = {
  748: {
    code: 'prca-1991', act_name: 'Premises Rent Control Act', act_name_bn: 'বাড়ী ভাড়া নিয়ন্ত্রণ আইন', year: 1991,
    time_limits: {
      29: { en: 'Complaints about offences under sections 23, 25, 26 or 27 cannot be brought more than six months after the offence (section 29).', bn: 'ধারা ২৩, ২৫, ২৬ বা ২৭ এর অধীন অপরাধের অভিযোগ অপরাধ সংঘটনের ছয় মাস পর আনা যাবে না (ধারা ২৯)।' }
    }
  },
  1014: {
    code: 'crpa-2009', act_name: 'Consumer Rights Protection Act', act_name_bn: 'ভোক্তা-অধিকার সংরক্ষণ আইন', year: 2009,
    time_limits: {
      60: { en: 'A complaint must be made to the Director General or an authorised officer within 30 days of the cause of action (section 60).', bn: 'কারণ উদ্ভবের ৩০ দিনের মধ্যে মহাপরিচালক বা ক্ষমতাপ্রাপ্ত কর্মকর্তার কাছে অভিযোগ করতে হবে (ধারা ৬০)।' }
    }
  },
  952: {
    code: 'bla-2006', act_name: 'Bangladesh Labour Act', act_name_bn: 'বাংলাদেশ শ্রম আইন', year: 2006,
    amended: { // the 2026 Act replaced the First, Second and Third Schedules, and the page of the main Act shows no schedules
      sections: ['82', '83', '150', '151'], by: 'Bangladesh Labour (Amendment) Act, 2026', by_bn: 'বাংলাদেশ শ্রম (সংশোধন) আইন, ২০২৬', url: 'https://bdlaws.minlaw.gov.bd/act-details-1672.html'
    },
    time_limits: {
      30: { en: 'All final dues must be paid within thirty working days after the job ends (section 30).', bn: 'চাকুরী শেষ হওয়ার পর সর্বোচ্চ ত্রিশ কর্মদিবসের মধ্যে সকল পাওনা পরিশোধ করতে হবে (ধারা ৩০)।' },
      33: { en: 'A complaint about losing a job must be sent to the employer in writing within thirty days of learning of the cause. If the employer does not decide, or the worker disagrees, the complaint must go to the Labour Court within thirty days after that (section 33).', bn: 'চাকুরী হারানোর অভিযোগ কারণ জানার ত্রিশ দিনের মধ্যে লিখিতভাবে মালিকের কাছে পাঠাতে হবে। মালিক সিদ্ধান্ত না দিলে বা শ্রমিক সন্তুষ্ট না হলে এর পরের ত্রিশ দিনের মধ্যে শ্রম আদালতে অভিযোগ করতে হবে (ধারা ৩৩)।' },
      47: { en: 'If the employer was not told before the birth, notice must be given within seven days after it. Where payment depends on proof of the birth, the proof must be given within three months of the birth (section 47).', bn: 'প্রসবের আগে মালিককে জানানো না হলে প্রসবের সাত দিনের মধ্যে নোটিশ দিতে হবে। যে ক্ষেত্রে সুবিধা প্রসবের প্রমাণের উপর নির্ভর করে, সে ক্ষেত্রে প্রসবের তিন মাসের মধ্যে প্রমাণ দিতে হবে (ধারা ৪৭)।' },
      157: { en: 'Notice of a work accident must be given as soon as possible, and the claim must be made within two years of the accident or the death. The Labour Court can accept a late claim if there was a sufficient reason (section 157).', bn: 'দুর্ঘটনার নোটিশ যত শীঘ্র সম্ভব দিতে হবে এবং দুর্ঘটনা বা মৃত্যুর দুই বৎসরের মধ্যে দাবী তুলতে হবে। যথেষ্ট কারণ থাকলে শ্রম আদালত দেরিতে করা দাবীও বিবেচনা করতে পারে (ধারা ১৫৭)।' },
      123: { en: 'Wages must be paid within seven working days after the end of the wage period, and within thirty working days after the job ends (section 123).', bn: 'মজুরীকাল শেষ হওয়ার পর সাত কর্মদিবসের মধ্যে, এবং চাকুরী অবসানের পর ত্রিশ কর্মদিবসের মধ্যে মজুরী পরিশোধ করতে হবে (ধারা ১২৩)।' },
      132: { en: 'An application to the Labour Court for unpaid or deducted wages must be made within twelve months of the date the wages were due or deducted, unless the court accepts a reason for the delay (section 132).', bn: 'মজুরী প্রদেয় হওয়ার বা কর্তনের তারিখ থেকে বারো মাসের মধ্যে শ্রম আদালতে দরখাস্ত করতে হবে, যদি না আদালত দেরির কারণ গ্রহণ করে (ধারা ১৩২)।' }
    }
  },
  292: { // published in English only, so the Bangla name is the English title in Bangla letters
    code: 'rro-1959', act_name: 'Rent Receipt Ordinance', act_name_bn: 'রেন্ট রিসিট অর্ডিন্যান্স', year: 1959
  },
  1127: {
    code: 'fsa-2013', act_name: 'Food Safety Act', act_name_bn: 'নিরাপদ খাদ্য আইন', year: 2013,
    time_limits: {
      66: { en: 'A person who files a case in the Food Court must do so within 30 days of the cause of action (section 66).', bn: 'কেউ নিজে খাদ্য আদালতে মামলা করতে চাইলে কারণ উদ্ভবের ৩০ দিনের মধ্যে করতে হবে (ধারা ৬৬)।' }
    }
  },
  834: {
    code: 'lapa-2000', act_name: 'Legal Aid Services Act', act_name_bn: 'আইনগত সহায়তা প্রদান আইন', year: 2000,
    time_limits: {
      16: { en: 'If an application for legal aid is refused, an appeal to the Director General must be made within 60 days of the decision (section 16).', bn: 'আইনগত সহায়তার আবেদন অগ্রাহ্য হলে সিদ্ধান্তের ৬০ দিনের মধ্যে মহাপরিচালকের কাছে আপীল করতে হবে (ধারা ১৬)।' }
    }
  },
  1674: {
    code: 'lapaa-2026', act_name: 'Legal Aid Services (Amendment) Act', act_name_bn: 'আইনগত সহায়তা প্রদান (সংশোধন) আইন', year: 2026,
    include: n => ['1', '34'].includes(n) // where and when mediation is compulsory, and the schedule of disputes. The page of the main Act already has the rest.
  }
};

// Object keys that are numbers are always sorted, so the order is given here.
const ORDER = ['748', '1014', '952', '292', '1127', '834', '1674'];

/* Known conversion errors in the source site's Bangla text (old font conversion).
   Only unambiguous ones are fixed; every fix is counted per section. */
const FIXES = [
  [/ৰ/g, 'ক্ষ'],       // ৰ used for ক্ষ, e.g. ৰতি -> ক্ষতি
  [/রম্্ন|রম্ন/g, 'রু'],     // বিরম্নদ্ধে -> বিরুদ্ধে
  [/সত্দ/g, 'স্ত'],          // দরখাসত্দ -> দরখাস্ত
  [/শিস্ন/g, 'শ্লি'],        // সংশিস্নষ্ট -> সংশ্লিষ্ট
  [/তু্য/g, 'ত্যু'],          // মৃতু্য -> মৃত্যু
  [/বু্য/g, 'ব্যু'],          // ট্রাইবু্যনাল -> ট্রাইব্যুনাল
  [/ঊধের্্ব/g, 'ঊর্ধ্ব'],
  [/নত্দ/g, 'ন্ত'],          // সিদ্ধানত্দ -> সিদ্ধান্ত
  [/ন্ত্ম/g, 'ন্ত'],          // সন্ত্মান -> সন্তান
  [/উলিস্ন/g, 'উল্লি'],       // উলিস্নখিত -> উল্লিখিত
  [/উলেস্ন/g, 'উল্লে'],       // উলেস্নখ -> উল্লেখ
  [/সমপর্ক/g, 'সম্পর্ক'],
  [/সমপ্রসা+রি/g, 'সম্প্রসারি'],
  [/সমপ্রসারণ/g, 'সম্প্রসারণ'],
  [/অা/g, 'আ'],
  [/্্/g, '্'],
  [/৷/g, '।']          // ৷ (currency sign) used as the danda
];

const BN = '০১২৩৪৫৬৭৮৯';
const ascii = s => s.replace(/[০-৯]/g, d => String(BN.indexOf(d)));

/* The number at the start of a section: 10, 10ক, 21খ, 10A, 120B. Footnote marks such as "3[" or "72[73[" may come first, or a stray full stop. */
function sectionNumber(body) {
  const m = ascii(String(body || '').slice(0, 60)).match(/^[\s.]*(?:\d+\s*\[\s*)*(\d+(?:[ক-হ]{1,2}|[A-Z]{1,2})?)\s*[।.৷]/);
  return m ? m[1] : null;
}

/* Rows without a number: the preamble and schedules, recognised by their heading. */
function unnumbered(head) {
  if (/^\s*(?:preamble|প্রস্তাবনা)/i.test(head)) return 'preamble';
  if (/^\s*(?:the\s+)?(?:\w+\s+)?schedule\b/i.test(head) || /^\s*(?:\S+\s+)?তফসিল/.test(head)) return 'schedule';
  return null;
}

/* A section that a later law removed is shown only as "[***]". It has no number, so it must not be joined to the section before it. */
const removed = row => /^[\s\d০-৯[\]*]*\*[\s\d০-৯[\]*]*$/.test(String(row.body || ''));

/* The language of the official text itself. Older laws are published in English only. */
function languageOf(sections) {
  const text = sections.map(s => s.body).join(' ');
  const bangla = (text.match(/[ঀ-৿]/g) || []).length;
  const latin = (text.match(/[A-Za-z]/g) || []).length;
  return bangla >= latin ? 'bn' : 'en';
}

function clean(text, lang) {
  let fixes = 0;
  let out = String(text || '');
  if (lang !== 'en') for (const [re, rep] of FIXES) out = out.replace(re, () => { fixes++; return rep; });
  // Footnote reference numbers from the source page, e.g. "158[" -> "[" (the brackets mark amended text).
  for (let i = 0; i < 2; i++) out = out.replace(/(^|[^\d])\d{1,3}\[\s*/g, (m, pre) => pre + '['); // twice for nested ones like 44[45[
  out = out.replace(/[ \t]+\n/g, '\n').replace(/\n{2,}/g, '\n').trim();
  return { text: out, fixes };
}

/* On the official site a long section can continue in rows of its own, with a margin note but no number
   (for example section 115 of the Penal Code). Join them to their section, so no law text is lost. */
function joinRows(rows) {
  const out = [], unread = [];
  for (const row of rows) {
    if (removed(row)) continue;
    if (sectionNumber(row.body) || unnumbered(row.head)) out.push({ ...row });
    else if (out.length) out[out.length - 1].body += '\n' + [row.head, row.body].map(x => String(x || '').trim()).filter(Boolean).join('\n');
    else unread.push(row);
  }
  return { rows: out, unread };
}

/* Turns one downloaded law into section records. `kept` holds what the team has already checked. */
function buildSections(act, cfg, kept, topics) {
  const lang = cfg.lang || languageOf(act.sections);
  const { rows, unread } = joinRows(act.sections);
  if (unread.length) throw new Error('Law ' + act.id + ': ' + unread.length + ' rows at the start could not be read, the first is "' + unread[0].head + '".');
  const mine = topics.filter(t => t.laws.includes(String(act.id)));
  const schedules = rows.filter(s => !sectionNumber(s.body) && unnumbered(s.head) === 'schedule').length;
  let schedule = 0;
  const entries = [];
  for (const s of rows) {
    let n = sectionNumber(s.body);
    let unit = cfg.unit || 'section';
    if (!n) {
      unit = unnumbered(s.head);
      n = unit === 'schedule' && schedules > 1 ? 'schedule-' + (++schedule) : unit;
    }
    if (cfg.include && !cfg.include(n)) continue;
    const body = clean(s.body, lang);
    const head = clean(s.head.replace(/[।৷]\s*$/, ''), lang);
    const id = cfg.code + '-s' + n;
    const tl = (cfg.time_limits || {})[n];
    const entry = {
      id,
      act_id: String(act.id),
      lang,
      act_name: cfg.act_name,
      act_name_bn: cfg.act_name_bn,
      year: cfg.year,
      section: n,
      heading: head.text,
      chapter: clean(s.chapter, lang).text,
      text_bn: lang === 'bn' ? body.text : '',
      text_en: lang === 'en' ? body.text : '',
      source_url: act.url,
      source_type: 'official',
      source_note: 'Official ' + (lang === 'bn' ? 'Bangla' : 'English') + ' text from the Laws of Bangladesh website, extracted ' + String(act.extracted_at).slice(0, 10) + '. ' + (body.fixes + head.fixes) + ' known font-conversion errors corrected for display.',
      verified_by: '',
      verified_on: '',
      issue_types: mine.map(t => t.id),
      core: mine.filter(t => t.core_sections.includes(id)).map(t => t.id) // the topics this section is always offered for
    };
    if (unit !== 'section') entry.unit = unit;
    if (tl) { entry.time_limit_en = tl.en; entry.time_limit_bn = tl.bn; entry.time_limit_is_summary = true; entry.time_limit_checked = false; }
    if (cfg.amended && cfg.amended.sections.includes(n)) entry.amended_by = { name: cfg.amended.by, name_bn: cfg.amended.by_bn, url: cfg.amended.url };
    const k = kept[id];
    if (k) { // keep a team member's checks, and their English translation of a Bangla law
      if (tl && k.time_limit_checked && k.time_limit_en === tl.en && k.time_limit_bn === tl.bn) entry.time_limit_checked = true;
      entry.verified_by = k.verified_by; entry.verified_on = k.verified_on;
      if (lang === 'bn' && k.text_en) entry.text_en = k.text_en;
    }
    entries.push(entry);
  }
  return entries;
}

/* The small record that is sent to every browser. */
function indexRecord(act, cfg, sections, topics) {
  return {
    id: String(act.id), code: cfg.code, act_name: cfg.act_name, act_name_bn: cfg.act_name_bn, year: cfg.year,
    lang: sections[0].lang, status: 'in_force', section_count: sections.length, verified_count: sections.filter(e => e.verified_by).length,
    source_url: act.url, source_note: sections[0].source_note.replace(/ \d+ known.*$/, ''),
    topics: topics.filter(t => t.laws.includes(String(act.id))).map(t => t.id)
  };
}

function readPrevious(id) {
  const file = path.join(OUT, id + '.json');
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : []; // a damaged file stops the import, so checks are never lost
}

function main() {
  const ready = [];
  for (const id of ORDER) {
    const cfg = ACTS[id], file = path.join(SOURCE, id + '.json');
    if (!fs.existsSync(file)) throw new Error('Law ' + id + ' is not downloaded yet. Run: node scripts/fetch-bdlaws.js --ids ' + id);
    const act = JSON.parse(fs.readFileSync(file, 'utf8'));
    const kept = {};
    readPrevious(act.id).forEach(e => { if (e.verified_by || e.time_limit_checked) kept[e.id] = e; });
    const sections = buildSections(act, cfg, kept, TOPICS);
    if (!sections.length) throw new Error('No sections were read for law ' + act.id + ' (' + cfg.act_name + ').');
    if (new Set(sections.map(e => e.id)).size !== sections.length) throw new Error('Two sections share one id in law ' + act.id + '.');
    ready.push({ act, cfg, sections });
  }
  fs.mkdirSync(OUT, { recursive: true });
  ready.forEach(r => fs.writeFileSync(path.join(OUT, r.act.id + '.json'), JSON.stringify(r.sections, null, 2) + '\n'));
  const index = ready.map(r => indexRecord(r.act, r.cfg, r.sections, TOPICS));
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 2) + '\n');
  console.log('Wrote ' + index.reduce((n, l) => n + l.section_count, 0) + ' sections from ' + index.length + ' laws to data/laws/');
  index.forEach(l => console.log('  ' + l.act_name + ': ' + l.section_count + ' (' + l.verified_count + ' checked)'));
}

if (require.main === module) main();
module.exports = { sectionNumber, unnumbered, joinRows, languageOf, clean, buildSections, indexRecord };