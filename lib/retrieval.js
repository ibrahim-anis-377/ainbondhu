/* Retrieval agent: deterministic search over the statute library (official text).
   Questions may be in English, Bangla or Banglish. Before matching, everyday words are expanded
   to the legal terms used in the law: Bangla terms for Bangla laws, English terms for English laws.
   Works in Node (module.exports) and in the browser (window.ABLib). */
(function (root) {
  /* The word lists live in data/search-words/, one file per topic:
       to_bangla        English / Banglish word (matched as a word prefix) -> terms in the Bangla laws
       everyday_bangla  everyday Bangla word -> terms in the Bangla laws
       to_english       everyday word in any of the three -> terms in the laws published in English
     general.json holds words that say nothing about the law. */
  var EXPAND = {}, BN_SYN = {}, EN_SYN = {}, STOP = {}, EN_STOP = {}, ready = false;
  function merge(into, from, key) {
    Object.keys(from || {}).forEach(function (w) {
      var k = key(w);
      into[k] = (into[k] || []).concat(from[w].filter(function (x) { return (into[k] || []).indexOf(x) === -1; }));
    });
  }
  function useWords(files) {
    var same = function (w) { return w; };
    EXPAND = {}; BN_SYN = {}; EN_SYN = {}; STOP = {}; EN_STOP = {};
    files.forEach(function (f) {
      merge(EXPAND, f.to_bangla, same); merge(BN_SYN, f.everyday_bangla, same); merge(EN_SYN, f.to_english, norm);
      (f.ignore_bangla || []).forEach(function (w) { STOP[norm(w)] = true; });
      (f.ignore_english || []).forEach(function (w) { EN_STOP[w] = true; });
    });
    ready = true;
  }
  function needWords() {
    if (ready) return;
    if (typeof module !== 'undefined' && module.exports) useWords(require('./store').searchWords());
    else useWords(root.AB_WORDS || []);
  }
  function norm(s) {
    return String(s || '').normalize('NFC').toLowerCase()
      .replace(/য়/g, 'য়').replace(/ড়/g, 'ড়').replace(/ঢ়/g, 'ঢ়')
      .replace(/ী/g, 'ি').replace(/ূ/g, 'ু').replace(/[।৷]/g, ' ');
  }

  // Common Bangla endings, stripped so "মজুরীর" matches "মজুরী".
  var SUFFIX = /(গুলোর|গুলো|দের|য়ের|ের|কে|তে|েও|টি|টা|র|ে|ও|ই)$/;

  function queryTerms(text) {
    needWords();
    var t = norm(text);
    var terms = {};
    (t.match(/[a-z]+/g) || []).forEach(function (w) {
      Object.keys(EXPAND).forEach(function (k) {
        if (w === k || (k.length >= 4 && w.indexOf(k) === 0)) EXPAND[k].forEach(function (b) { terms[norm(b)] = true; });
      });
    });
    (t.match(/[ঀ-৿\-]+/g) || []).forEach(function (w) {
      var stem = w.replace(SUFFIX, '');
      // A short word such as জোর loses its last letter to the endings above, so everyday words are looked up by the whole word too.
      if (w.length >= 3 && !STOP[stem] && !STOP[w]) {
        if (stem.length >= 3) terms[stem] = true;
        Object.keys(BN_SYN).forEach(function (k) { if (stem.indexOf(norm(k)) === 0 || w.indexOf(norm(k)) === 0) BN_SYN[k].forEach(function (b) { terms[norm(b)] = true; }); });
      }
    });
    return Object.keys(terms);
  }

  /* Search terms for laws whose official text is in English. */
  function englishTerms(text) {
    needWords();
    var t = norm(text), terms = {};
    (t.match(/[a-z]+/g) || []).forEach(function (w) {
      if (w.length >= 3 && !EN_STOP[w]) terms[w.length > 4 ? w.replace(/(?:es|s)$/, '') : w] = true;
      Object.keys(EN_SYN).forEach(function (k) { if (w === k || (k.length >= 4 && w.indexOf(k) === 0)) EN_SYN[k].forEach(function (x) { terms[x] = true; }); });
    });
    (t.match(/[ঀ-৿\-]+/g) || []).forEach(function (w) {
      Object.keys(EN_SYN).forEach(function (k) { if (w.indexOf(k) === 0) EN_SYN[k].forEach(function (x) { terms[x] = true; }); });
    });
    return Object.keys(terms);
  }
  function words(s) { return ' ' + norm(s).replace(/[^a-z0-9]+/g, ' ') + ' '; }

  function count(hay, needle) {
    var n = 0, i = 0;
    while ((i = hay.indexOf(needle, i)) !== -1 && n < 5) { n++; i += needle.length; }
    return n;
  }

  /**
   * @param {{issue_type?: string, text?: string}} query
   * @param {Array} library section records (see lib/store.js)
   * @param {number} k max results
   * @returns {Array<{id:string, score:number, matched:string[]}>}
   */
  function retrieve(query, library, k) {
    k = k || 7;
    var issue = query && query.issue_type;
    // The document arrives as JSON: its field names ("parties":, "key_terms":) are not the user's words.
    var text = String((query && query.text) || '').replace(/"\w+"\s*:/g, ' ');
    var bnTerms = queryTerms(text), enTerms = null;
    var results = [], sections = [], found = {};
    (library || []).forEach(function (entry) {
      var types = entry.issue_types || [];
      // When triage has named the issue, entries filed under other issue types are not eligible.
      // "general" (a question outside the topics) searches every section it is given.
      if (issue && issue !== 'general' && types.length && types.indexOf(issue) === -1) return;
      var english = entry.lang === 'en', terms = bnTerms;
      var head = english ? words(entry.heading) : norm(entry.heading);
      var body = (english ? words : norm)([entry.text_bn, entry.text_en, entry.time_limit_en].join(' '));
      // In English, match from the start of a word, and match short words only as whole words.
      if (english) terms = enTerms = enTerms || englishTerms(text).map(function (w) { return ' ' + w + (w.length < 4 ? ' ' : ''); });
      var hits = [];
      terms.forEach(function (term) {
        var h = head.indexOf(term) !== -1, b = count(body, term);
        if (h || b) { hits.push({ term: term, points: (h ? 4 : 0) + Math.min(b, 3) }); found[term] = (found[term] || 0) + 1; }
      });
      sections.push({ entry: entry, hits: hits });
    });
    // A word found in few sections says more than one found in most of them: its points count up to 1.25 times, a common word's down to a quarter.
    var weight = function (term) { return 0.25 + Math.log((sections.length + 1) / found[term]) / Math.log(sections.length + 1); };
    sections.forEach(function (s) {
      var entry = s.entry, score = 0, matched = [];
      s.hits.sort(function (a, b) { return found[a.term] - found[b.term]; }).forEach(function (x) { score += x.points * weight(x.term); matched.push(x.term.trim()); });
      (entry.keywords || []).forEach(function (kw) { if (norm(text).indexOf(norm(kw)) !== -1) { score += 2; matched.push(kw); } });
      // Core sections (where and when to complain, the most common rules) are always offered for their issue type.
      var core = Array.isArray(entry.core) ? entry.core.indexOf(issue) !== -1 : entry.core;
      if (issue && core) { score += 3; matched.unshift('core section for ' + issue); }
      if (score > 0) results.push({ id: entry.id, score: Math.round(score * 10) / 10, matched: matched.slice(0, 8) });
    });
    results.sort(function (a, b) { return b.score - a.score || (a.id < b.id ? -1 : 1); });
    var isCore = function (r) { return r.matched[0] === 'core section for ' + issue; };
    var cores = results.filter(isCore);
    return cores.concat(results.filter(function (r) { return !isCore(r); }).slice(0, issue ? Math.max(3, k - cores.length) : k))
      .sort(function (a, b) { return b.score - a.score || (a.id < b.id ? -1 : 1); });
  }

  /* How well the library covers the question. A core section is always offered for its topic, so it is scored without its
     core bonus here: "weak" means no section matched the user's own words well, and the app says the question may not be
     covered instead of letting the AI stretch a section to fit. The threshold was set on test/eval (scripts/eval-retrieval.js). */
  var WEAK_BELOW = 4;
  // Searching the whole library ("general") finds some words in almost any question, so it needs a much better match.
  var GENERAL_WEAK_BELOW = 9;
  function coverage(hits, issue) {
    var best = 0;
    (hits || []).forEach(function (h) {
      var core = h.matched && h.matched[0] === 'core section for ' + issue;
      best = Math.max(best, h.score - (core ? 3 : 0));
    });
    best = Math.round(best * 10) / 10;
    return { level: best < (issue === 'general' ? GENERAL_WEAK_BELOW : WEAK_BELOW) ? 'weak' : 'strong', best: best };
  }

  /* Family and inheritance law depends on religion. A topic lists those laws under personal_laws, by the choice the user makes.
     Without a choice, none of them is used: the app never guesses it. Laws that apply to everyone are always used. */
  function lawApplies(topic, lawId, choice) {
    var groups = (topic && topic.personal_laws) || {};
    var limited = Object.keys(groups).some(function (g) { return groups[g].indexOf(lawId) !== -1; });
    return !limited || (Object.prototype.hasOwnProperty.call(groups, choice) && groups[choice].indexOf(lawId) !== -1);
  }

  var api = { retrieve: retrieve, coverage: coverage, lawApplies: lawApplies, queryTerms: queryTerms, englishTerms: englishTerms, useWords: useWords };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.ABLib = root.ABLib || {}; root.ABLib.retrieve = retrieve; root.ABLib.coverage = coverage; root.ABLib.lawApplies = lawApplies; }
})(typeof window !== 'undefined' ? window : globalThis);
