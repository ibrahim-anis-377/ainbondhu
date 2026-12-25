/* Verifier agent: deterministic checks that every legal claim is grounded in
   the statute library. No AI model is involved in this step.
   Works in Node (module.exports) and in the browser (window.ABLib). */
(function (root) {
  var BN_DIGITS = '০১২৩৪৫৬৭৮৯';
  function toAsciiDigits(s) {
    return String(s || '').replace(/[০-৯]/g, function (d) { return String(BN_DIGITS.indexOf(d)); });
  }
  function tidy(s) {
    return toAsciiDigits(String(s || '').normalize('NFC'))
      .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
  }
  function norm(s) { return tidy(s).toLowerCase(); }
  function splitSentences(text) {
    return String(text || '').split(/(?<=[.!?।])\s+|\n+/).filter(function (s) { return s.trim(); });
  }

  /* Courts and tribunals. Each row lists the names of one court in both languages, so an
     English sentence can be checked against a Bangla law and the other way round. */
  var COURTS = [
    ['labour court', 'শ্রম আদালত'],
    ['labour appellate tribunal', 'শ্রম আপীল ট্রাইব্যুনাল', 'শ্রম আপিল ট্রাইব্যুনাল'],
    ['high court', 'হাইকোর্ট'],
    ['supreme court', 'সুপ্রিম কোর্ট', 'সুপ্রীম কোর্ট'],
    ['appellate division', 'আপীল বিভাগ', 'আপিল বিভাগ'],
    ['district court', 'district judge', 'জেলা জজ'],
    ['sessions court', 'session court', 'court of session', 'sessions judge', 'দায়রা আদালত', 'দায়রা জজ'],
    ['magistrate court', "magistrate's court", 'magistrates court', 'ম্যাজিস্ট্রেট আদালত'],
    ['civil court', 'দেওয়ানী আদালত', 'দেওয়ানি আদালত'],
    ['criminal court', 'ফৌজদারী আদালত', 'ফৌজদারি আদালত'],
    ['consumer court', 'ভোক্তা আদালত'],
    ['family court', 'পারিবারিক আদালত'],
    ['village court', 'গ্রাম আদালত'],
    ['money loan court', 'artha rin adalat', 'অর্থ ঋণ আদালত', 'অর্থঋণ আদালত'],
    ["children's court", 'children court', 'juvenile court', 'শিশু আদালত'],
    ['small causes court', 'court of small causes', 'স্মল কজেস কোর্ট'],
    ['cyber tribunal', 'সাইবার ট্রাইব্যুনাল'],
    ['administrative tribunal', 'প্রশাসনিক ট্রাইব্যুনাল'],
    ['land survey tribunal', 'ল্যান্ড সার্ভে ট্রাইব্যুনাল', 'ভূমি জরিপ ট্রাইব্যুনাল'],
    ['women and children repression prevention tribunal', 'নারী ও শিশু নির্যাতন দমন ট্রাইব্যুনাল'],
    ['human trafficking tribunal', 'মানব পাচার অপরাধ দমন ট্রাইব্যুনাল']
  ].map(function (names) { return names.map(norm); });

  var ACT_WORD = { en: '(?:act|ordinance|rules|code)', bn: '(?:আইন|অধ্যাদেশ|বিধিমালা)' };
  // A section number may end in a letter: 10A, 120B, 10ক, 21খ.
  var EN_NUM = '\\d+(?:[a-z]{1,2}(?![a-z])|[ক-হ](?![ঀ-৿]))?', BN_NUM = '\\d+(?:[ক-হ](?![ঀ-৿]))?';
  var NUMBERS = new RegExp('\\d+(?:[a-z]{1,2}(?![a-z])|[ক-হ](?![ঀ-৿]))?', 'g');
  // The rest of a list ("sections 23, 25 or 26"), without running on into an amount or a period ("section 10, 2 months").
  var EN_MORE = '(?:\\s*(?:,\\s*(?:and|or)?|and|or|to|&|-|–)\\s*' + EN_NUM + '(?!\\d|\\s*(?:%|per\\s?cent|taka|working|days?|months?|years?)))*';
  var BN_MORE = '(?:\\s*(?:,|ও|এবং|বা|থেকে|হইতে|-|–)\\s*' + BN_NUM + '(?!\\d|\\s*(?:%|শতাংশ|টাকা|হাজার|লক্ষ|লাখ|কর্ম|দিন|দিবস|মাস|বছর|বৎসর|জন|টি)))*';
  var UNITS = [
    { unit: 'section', re: new RegExp('\\b(?:section|sec\\.|u/s)\\s*(' + EN_NUM + ')', 'g') },
    { unit: 'section', re: new RegExp('\\b(?:sections|secs\\.)\\s*(' + EN_NUM + EN_MORE + ')', 'g') },
    { unit: 'article', re: new RegExp('\\b(?:article|art\\.)\\s*(' + EN_NUM + ')', 'g') },
    { unit: 'article', re: new RegExp('\\b(?:articles|arts\\.)\\s*(' + EN_NUM + EN_MORE + ')', 'g') },
    { unit: 'section', re: new RegExp('ধারা\\s*(' + BN_NUM + BN_MORE + ')', 'g') },
    { unit: 'article', re: new RegExp('অনুচ্ছেদ\\s*(' + BN_NUM + BN_MORE + ')', 'g') },
    { unit: 'section', re: new RegExp('(' + BN_NUM + ')\\s*(?:নং\\s*)?ধারা', 'g') },
    { unit: 'article', re: new RegExp('(' + BN_NUM + ')\\s*(?:নং\\s*)?অনুচ্ছেদ', 'g') }
  ];
  var ACT_YEAR = [
    { lang: 'en', re: new RegExp('\\b' + ACT_WORD.en + '\\b,?\\s*(?:of\\s*)?(\\d{4})', 'g') },
    { lang: 'bn', re: new RegExp(ACT_WORD.bn + ',?\\s*(\\d{4})', 'g') }
  ];
  var DEADLINES = [
    /\bwithin\s+(\d+)\s*(?:working\s+)?(?:day|month|year)s?/g,
    /(\d+)\s*(?:কর্ম)?(?:দিন|দিবস|মাস|বছর)(?:ের)?\s*মধ্যে/g
  ];

  function each(re, s, fn) { re.lastIndex = 0; var m; while ((m = re.exec(s)) !== null) fn(m); }

  /* A law's name for comparing: no "the", no hyphens, one spelling of the long and short vowels. */
  function lawName(s) {
    return norm(s).replace(/^the /, '').replace(/[-,]/g, ' ').replace(/ী/g, 'ি').replace(/ূ/g, 'ু').replace(/\s+/g, ' ').trim();
  }

  /* Every law name in the library, longest first, so a short name inside a long one is not counted. Worked out once per list. */
  var nameCache = new WeakMap();
  function namesOf(laws) {
    if (!laws) return [];
    if (!nameCache.has(laws)) {
      var seen = {};
      laws.forEach(function (l) { [l.act_name, l.act_name_bn].forEach(function (n) { if (n) seen[lawName(n)] = true; }); });
      nameCache.set(laws, Object.keys(seen).sort(function (a, b) { return b.length - a.length; }));
    }
    return nameCache.get(laws);
  }

  /* Where the sentence names a law, either one from the library or "... Act, 1930". */
  function findActs(s, laws) {
    var plain = s.replace(/[-,]/g, ' ').replace(/ী/g, 'ি').replace(/ূ/g, 'ু'); // same length as s, so positions agree
    var taken = [], acts = [];
    var free = function (a, b) { return !taken.some(function (x) { return a < x[1] && b > x[0]; }); };
    namesOf(laws).forEach(function (n) {
      if (plain.indexOf(n) === -1) return;
      var re = new RegExp((/^[a-z]/.test(n) ? '\\b' : '(?:^|[^ঀ-৿])') + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+') + '(?:\\s+(?:of\\s+)?(\\d{4}))?', 'g');
      each(re, plain, function (m) {
        var a = m.index, b = a + m[0].length;
        if (!free(a, b)) return;
        taken.push([a, b]); acts.push({ at: a, end: b, name: n, year: m[1] || null, raw: s.slice(a, b).trim() });
      });
    });
    ACT_YEAR.forEach(function (p) {
      each(p.re, s, function (m) {
        var a = m.index, b = a + m[0].length;
        if (!free(a, b)) return;
        taken.push([a, b]); acts.push({ at: a, end: b, name: null, lang: p.lang, before: s.slice(0, a), year: m[1], raw: m[0] });
      });
    });
    return acts.sort(function (x, y) { return x.at - y.at; });
  }

  /* Which law a section number belongs to: "section 10 of the X Act", or the law named last before it. */
  function actFor(ref, acts) {
    var after = acts.filter(function (a) { return a.at >= ref.end; })[0];
    var before = acts.filter(function (a) { return a.end <= ref.at; }).pop();
    if (after && ref.english && /^[\s,()\d]*(?:of|under|in)\s+(?:the\s+)?(?:[a-z'-]+\s+){0,6}$/.test(ref.sentence.slice(ref.end, after.at) + ' ')) return after;
    return before || after || null;
  }

  function findReferences(sentence, laws) {
    var shown = tidy(sentence), s = shown.toLowerCase(); // `shown` keeps the capitals, for the report
    var acts = findActs(s, laws);
    var refs = acts.map(function (a) { return { kind: 'act', value: a.year || a.name, act: a, raw: shown.slice(a.at, a.end).trim() }; });
    UNITS.forEach(function (u) {
      each(u.re, s, function (m) {
        var ref = { at: m.index, end: m.index + m[0].length, english: /^[a-z]/.test(m[0]), sentence: s };
        if (acts.some(function (a) { return ref.at < a.end && ref.end > a.at; })) return; // "আইন, 2006 ধারা": 2006 is the year
        var act = actFor(ref, acts);
        var numbers = m[1].match(NUMBERS) || [];
        numbers.forEach(function (n) { refs.push({ kind: 'section', unit: u.unit, value: n, act: act, listed: numbers.length > 1, raw: shown.slice(ref.at, ref.end).trim() }); });
      });
    });
    DEADLINES.forEach(function (re) { each(re, s, function (m) { refs.push({ kind: 'deadline', value: m[1], raw: shown.slice(m.index, m.index + m[0].length) }); }); });
    COURTS.forEach(function (names) {
      var hit = names.filter(function (n) { return hasName(s, n); })[0];
      if (hit) refs.push({ kind: 'court', value: hit, names: names, raw: hit });
    });
    return refs;
  }
  function hasName(s, name) {
    return /^[a-z]/.test(name) ? new RegExp('\\b' + name + 's?\\b').test(s) : s.indexOf(name) !== -1;
  }

  // Number words used in the laws, so "within 7 days" can match "সাত কর্মদিবসের মধ্যে" or "within seven days".
  var BN_WORDS = [['ত্রিশ', 30], ['নব্বই', 90], ['ষাট', 60], ['পনের', 15], ['বারো', 12], ['বার', 12], ['দশ', 10], ['সাত', 7], ['ছয়', 6], ['ছয়', 6], ['পাঁচ', 5], ['চার', 4], ['তিন', 3], ['দুই', 2], ['এক', 1]];
  var EN_UNITS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
  var EN_TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
  var EN_NUMBER = new RegExp('(hundred(?: and)? )?\\b(?:(' + Object.keys(EN_TENS).join('|') + ')(?:[ -](one|two|three|four|five|six|seven|eight|nine))?|(' + Object.keys(EN_UNITS).join('|') + '))\\b(?! hundred)', 'g');
  function withNumberWords(s) {
    var out = s;
    BN_WORDS.forEach(function (p) { out = out.split(p[0] + ' ').join(p[1] + ' '); });
    return out.replace(EN_NUMBER, function (all, hundred, tens, unit, small) {
      if (hundred) return all; // "one hundred and twenty days" is not "20 days"
      return String(small ? EN_UNITS[small] : EN_TENS[tens] + (unit ? EN_UNITS[unit] : 0));
    });
  }
  function entryText(e) {
    var t = norm([e.act_name, e.act_name_bn, e.year, e.section, e.heading, e.text_en, e.text_bn, e.time_limit_en, e.time_limit_bn].join(' '));
    return t + ' ' + withNumberWords(t);
  }

  /** Is the law named in the sentence the law this entry comes from? */
  function sameAct(act, e) {
    if (act.year && String(e.year) !== act.year) return false;
    if (act.name) return act.name === lawName(e.act_name) || act.name === lawName(e.act_name_bn);
    // A name that is not in the library's list, such as "Sale of Goods Act, 1930": compare the words before "Act".
    var name = lawName(act.lang === 'bn' ? e.act_name_bn : e.act_name).split(' ');
    var said = lawName(act.before).split(' ').filter(Boolean);
    if (act.lang === 'bn') { var last = said[said.length - 1]; return !last || /^(?:এই|উক্ত|সেই|এ)$/.test(last) || name.indexOf(last) !== -1; }
    said = said[said.length - 1];
    return !said || /^(?:the|this|that|said|same)$/.test(said) || name.indexOf(said) !== -1;
  }

  /* Section 54A of a law in English is ধারা ৫৪ক in Bangla: the added letters follow the order of each alphabet. */
  var BN_LETTERS = 'কখগঘঙচছজঝঞ';
  function sectionKey(v) {
    return String(v).toLowerCase().replace(/^(\d+)([ক-ঞ])$/, function (all, n, l) { return n + 'abcdefghij'.charAt(BN_LETTERS.indexOf(l)); });
  }

  /** Is this reference supported by at least one of the allowed entries? */
  function supported(ref, entries) {
    return entries.some(function (e) {
      if (ref.kind === 'section') {
        // The section and the law must match the same entry: section 10 of one law is not section 10 of another.
        if (ref.act && !sameAct(ref.act, e)) return false;
        if ((e.unit === 'article') !== (ref.unit === 'article')) return false;
        if (sectionKey(e.section) === sectionKey(ref.value)) return true;
        // A list such as "sections 23, 25 or 26" is also fine when the cited section itself lists those numbers.
        return ref.listed && findReferences([e.text_bn, e.text_en, e.time_limit_en, e.time_limit_bn].join('\n')).some(function (r) { return r.kind === 'section' && r.listed && r.value === ref.value; });
      }
      var hay = entryText(e);
      if (ref.kind === 'act') return sameAct(ref.act, e) || hay.indexOf(norm(ref.raw)) !== -1;
      if (ref.kind === 'deadline') return hay.indexOf(norm(ref.raw)) !== -1 || new RegExp('(^|[^\\d])' + ref.value + '\\s*(?:\\([^)]{0,20}\\)\\s*)?(?:working\\s+|কর্ম\\s*)?(?:day|month|year|দিন|দিবস|মাস|বছর|বৎসর)').test(hay);
      return ref.names.some(function (n) { return hasName(hay, n); });
    });
  }

  /** Remove sentences that contain unsupported legal references. */
  function scrub(text, entries, where, removed, laws) {
    if (!text) return text;
    var kept = [];
    var before = removed.length;
    splitSentences(text).forEach(function (sentence) {
      var bad = findReferences(sentence, laws).filter(function (r) { return !supported(r, entries); });
      if (bad.length) {
        var raws = bad.map(function (b) { return b.raw; }).filter(function (x, i, a) { return a.indexOf(x) === i; });
        removed.push({ where: where, text: sentence.trim(), reason: 'Legal reference not found in the cited library entries: ' + raws.join(', ') });
      } else kept.push(sentence.trim());
    });
    if (removed.length === before) return text; // nothing removed: keep original formatting
    return kept.join(String(text).indexOf('\n') !== -1 ? '\n' : ' ');
  }

  /**
   * Verify risk cards.
   * @param {Array} risks output of the Risk agent
   * @param {Array} library section records; must include every cited section that exists
   * @param {string[]} retrievedIds ids the Retrieval agent supplied to the Risk agent
   * @param {Array} [laws] every law in the library (its index), so that a law named by mistake is recognised
   */
  function verifyRisks(risks, library, retrievedIds, laws) {
    var byId = {};
    (library || []).forEach(function (e) { byId[e.id] = e; });
    laws = laws || library;
    var removed = [];
    var checked = 0;
    var out = [];
    (risks || []).forEach(function (r, i) {
      var where = 'Risk ' + (i + 1) + ': ' + (r.title || '');
      var risk = Object.assign({}, r);
      var entry = null;
      if (risk.citation_id) {
        checked++;
        entry = Object.prototype.hasOwnProperty.call(byId, risk.citation_id) ? byId[risk.citation_id] : null;
        if (!entry || (retrievedIds && retrievedIds.indexOf(risk.citation_id) === -1)) {
          removed.push({ where: where, text: (risk.why_it_matters || '') + ' [cited: ' + risk.citation_id + ']', reason: entry ? 'Cited entry was not supplied by the Retrieval agent.' : 'Cited entry does not exist in the statute library.' });
          return; // drop the whole claim
        }
        if (risk.quote) {
          checked++;
          if (entryText(entry).indexOf(norm(risk.quote)) === -1) {
            removed.push({ where: where, text: 'Quote: "' + risk.quote + '"', reason: 'Quoted words do not appear in the cited entry.' });
            risk.quote = null;
          }
        }
      }
      risk.why_it_matters = scrub(risk.why_it_matters, entry ? [entry] : [], where, removed, laws);
      risk.title = scrub(risk.title, entry ? [entry] : [], where, removed, laws) || risk.title;
      if (!risk.why_it_matters) return; // nothing left after scrubbing
      risk.verified_citation = !!entry;
      out.push(risk);
    });
    return { risks: out, removed: removed, checked: checked };
  }

  /** Verify memo text against the entries cited by verified risks. */
  function verifyMemo(memo, library, citedIds, laws) {
    var entries = (library || []).filter(function (e) { return (citedIds || []).indexOf(e.id) !== -1; });
    laws = laws || library;
    var removed = [];
    var m = Object.assign({}, memo);
    // Internal section ids such as [const-bd-s33] mean nothing to the user; remove them quietly.
    var noIds = function (x) { return typeof x === 'string' ? x.replace(/\s*\[(?:[a-z]+(?:-[a-z0-9]+)*-s[0-9A-Za-z\u0980-\u09FF]+(?:,\s*)?)+\]/g, '').trim() : x; };
    m.summary = noIds(m.summary);
    ['facts', 'next_steps'].forEach(function (key) { m[key] = (m[key] || []).map(noIds); });
    m.summary = scrub(m.summary, entries, 'Memo summary', removed, laws);
    ['facts', 'next_steps'].forEach(function (key) {
      m[key] = (m[key] || []).map(function (line) { return scrub(line, entries, 'Memo ' + key.replace('_', ' '), removed, laws); }).filter(Boolean);
    });
    m.draft_complaint = scrub(m.draft_complaint, entries, 'Draft complaint', removed, laws);
    return { memo: m, removed: removed };
  }

  var api = { verifyRisks: verifyRisks, verifyMemo: verifyMemo, findReferences: findReferences };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.ABLib = root.ABLib || {}; root.ABLib.verifyRisks = verifyRisks; root.ABLib.verifyMemo = verifyMemo; }
})(typeof window !== 'undefined' ? window : globalThis);
