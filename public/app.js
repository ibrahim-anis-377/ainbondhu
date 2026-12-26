/* AinBondhu front end. No framework: a small router with clean URLs (/case, /library) and render functions.
   All text from the AI model or the user is escaped before it is shown. */
(function () {
  'use strict';

  var AGENTS = ['intake', 'document', 'triage', 'retrieval', 'risk', 'verifier', 'memo'];
  var ROUTES = ['', 'case', 'samples', 'library', 'help', 'about', 'impact', 'partners', 'login', 'cases'];
  var MAX_FILE = 3 * 1024 * 1024;
  var state = { lang: 'en', lib: null, sections: {}, acts: {}, loadError: null, menuOpen: false, c: null, ratings: [] };
  var app = document.getElementById('app');

  try { var saved = localStorage.getItem('ab_lang'); if (saved === 'bn' || saved === 'en') state.lang = saved; } catch (e) { /* storage unavailable */ }

  /* ---------- sign-in and saved cases (stored on this device only) ---------- */
  // Demo sign-in: no SMS is sent yet. When an SMS provider is connected, sendCode() and checkCode()
  // are the only two functions that need to change.
  var DEMO_CODE = '123456';
  var MAX_SAVED = 20;
  var store = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
  };
  state.user = store.get('ab_user');
  // "Continue without signing in" is remembered on this device for 12 hours, so new tabs skip the sign-in screen.
  var GUEST_HOURS = 12;
  state.guest = (function () { var g = store.get('ab_guest_until'); return typeof g === 'number' && g > Date.now(); })();
  function setGuest(on) { state.guest = on; if (on) store.set('ab_guest_until', Date.now() + GUEST_HOURS * 3600 * 1000); else store.del('ab_guest_until'); }
  var GATE_PHOTO = { src: 'https://images.unsplash.com/photo-1587740896339-96a76170508d?auto=format&fit=crop&w=1400&q=70', page: 'https://unsplash.com/photos/small-gold-balance-scale-on-colorful-wood-j06gLuKK0GM', author: 'Elena Mozhvilo', authorUrl: 'https://unsplash.com/@miracleday' };
  state.login = { step: 'phone', phone: '', error: null };
  document.body.style.setProperty('--photo', 'url("' + GATE_PHOTO.src.replace('w=1400&q=70', 'w=1000&q=60&blur=30&sat=-30') + '")'); // page background, used in styles.css. Unsplash blurs it: a higher number is softer; sat mutes its colours
  function normPhone(input) {
    var d = String(input || '').replace(/[০-৯]/g, function (x) { return String('০১২৩৪৫৬৭৮৯'.indexOf(x)); }).replace(/[^\d+]/g, '');
    d = d.replace(/^\+?880/, '0');
    return /^01[3-9]\d{8}$/.test(d) ? d : null;
  }
  function maskPhone(p) { return p ? p.slice(0, 3) + '*****' + p.slice(-3) : ''; }
  function casesKey() { return state.user ? 'ab_cases_' + state.user.phone : null; }
  // Saved cases are deleted from this device after 30 days.
  var KEEP_DAYS = 30;
  function savedCases() {
    var key = casesKey(); if (!key) return [];
    var all = store.get(key) || [], cutoff = Date.now() - KEEP_DAYS * 864e5;
    var kept = all.filter(function (x) { return !x.saved_at || Date.parse(x.saved_at) >= cutoff; });
    if (kept.length !== all.length) store.set(key, kept);
    return kept;
  }
  function sendCode(phone) { state.login = { step: 'code', phone: phone, error: null }; return true; }
  function checkCode(code) { return String(code || '').replace(/\s/g, '') === DEMO_CODE; }
  function caseRecord(c) {
    var d = document.getElementById('draft');
    if (d && c.memo) c.memo.draft_complaint = d.innerText;
    return {
      id: c.savedId || ('case-' + Date.now()), saved_at: new Date().toISOString(), lang: c.lang, sample_id: c.sample_id,
      text: hideIds(c.text), document: null, triage: c.triage, coverage: c.coverage || null, entryIds: (c.entries || []).map(function (e) { return { id: e.id, score: e.score, matched: e.matched }; }),
      personal_law: c.personal_law, risks: c.risks, verification: c.verification, memo: c.memo, memoRemoved: c.memoRemoved, live: c.live, mixed: c.mixed, model: c.model, trail: c.trail, rated: c.rated
    };
  }
  function saveCase(c) {
    if (!state.user || !c || !c.memo) return false;
    var rec = caseRecord(c); c.savedId = rec.id;
    var list = savedCases().filter(function (x) { return x.id !== rec.id; });
    list.unshift(rec);
    return store.set(casesKey(), list.slice(0, MAX_SAVED));
  }
  function openSaved(id) {
    var rec = savedCases().filter(function (x) { return x.id === id; })[0]; if (!rec) return;
    var c = newCase(null);
    Object.keys(rec).forEach(function (k) { if (k !== 'entryIds' && k !== 'saved_at') c[k] = rec[k]; });
    c.coverage = rec.coverage || null;
    c.entries = (rec.entryIds || []).map(function (x) { return Object.assign({ score: x.score, matched: x.matched }, entryById(x.id)); }).filter(function (e) { return e.id; });
    c.savedId = rec.id; c.stage = 'result'; c.fromSaved = true;
    state.c = c; go('case');
  }
  /* A saved case holds only section ids, so the laws they belong to are fetched before it is opened. */
  function openSavedCase(id) {
    var rec = savedCases().filter(function (x) { return x.id === id; })[0]; if (!rec) return;
    var need = (rec.entryIds || []).map(function (x) { return x.id; }).concat(mediationIds(rec.triage)).map(lawOfSection).filter(Boolean).map(function (l) { return l.id; });
    state.casesError = null;
    Promise.all(need.filter(function (x, i) { return need.indexOf(x) === i; }).map(loadAct)).then(function () { if (route() === 'cases') openSaved(id); }, function () { state.casesError = t('law_load_error'); if (route() === 'cases') render(); });
  }

  /* ---------- helpers ---------- */
  function t(key) { var s = window.AB_STRINGS[state.lang]; return (s && s[key]) || window.AB_STRINGS.en[key] || key; }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]; }); }
  function L(obj, base) { return obj[base + '_' + state.lang] || obj[base + '_en'] || ''; }
  function safeUrl(u) { return /^https?:\/\//i.test(String(u || '')) ? String(u) : ''; }
  /* Clean addresses (/case) on the real site. The one-file preview (opened from disk or inside an artifact) has no
     server to answer /case, so there the page is kept in the # part of the address instead. */
  var HASH_ROUTES = !!window.AB_OFFLINE;
  function route() {
    var r = (HASH_ROUTES ? location.hash.replace(/^#\/?/, '') : location.pathname.replace(/^\/+|\/+$/g, '')).split(/[\/?]/)[0];
    if (r === 'home' || r === 'index.html') r = ''; return ROUTES.indexOf(r) === -1 ? '' : r;
  }
  function setRoute(r) { if (HASH_ROUTES) history.pushState(null, '', '#' + (r || 'home')); else history.pushState(null, '', '/' + (r || '')); }
  function go(r) { if (route() === r) render(); else { setRoute(r); onNavigate(); } }
  // A question outside the topics, answered from the whole library (lib/store.js forTopic('general')).
  var GENERAL = { id: 'general', draft_type: 'helper_note', safety: 'standard', helplines: ['legal_aid'], label_en: 'Other legal question', label_bn: 'অন্যান্য আইনি প্রশ্ন',
    evidence_en: ['Any papers, receipts or messages about the problem', 'Dates and places of what happened', 'Names of people involved and witnesses'],
    evidence_bn: ['সমস্যা-সংক্রান্ত কাগজ, রসিদ বা বার্তা', 'ঘটনার তারিখ ও স্থান', 'জড়িত ব্যক্তি ও সাক্ষীদের নাম'] };
  function issueLabel(id) { var it = id === 'general' ? GENERAL : (state.lib.issue_types || []).filter(function (x) { return x.id === id; })[0]; return it ? L(it, 'label') : id; }
  function entryById(id) { return state.sections[id]; }
  function topicById(id) { return id === 'general' ? GENERAL : (state.lib.issue_types || []).filter(function (x) { return x.id === id; })[0] || {}; }
  function mediationIds(triage) { return (triage && topicById(triage.issue_type).pre_case_mediation) || []; }
  function lawOfSection(id) { return state.lib.laws.filter(function (l) { return String(id).indexOf(l.code + '-s') === 0; })[0]; }
  function keepSections(list) { (list || []).forEach(function (e) { if (!state.sections[e.id]) state.sections[e.id] = e; }); }
  /* Text with {topics} or {laws} is filled in from the library, so it stays true when topics are added. */
  function joinList(items) { return items.length < 2 ? items.join('') : items.slice(0, -1).join(', ') + (state.lang === 'bn' ? ' ও ' : ' and ') + items[items.length - 1]; }
  function fill(text) {
    return text.replace('{topics}', function () { return joinList(state.lib.issue_types.map(function (x) { return L(x, 'scope'); })); })
      .replace('{laws}', function () {
        var laws = state.lib.laws;
        return laws.length > 6 ? laws.length + ' ' + t('laws_count') : joinList(laws.map(function (l) { return (state.lang === 'en' ? 'the ' : '') + actName(l) + ' ' + (state.lang === 'bn' ? bnDigits(l.year) : l.year); }));
      });
  }
  function bnDigits(n) { return String(n).replace(/\d/g, function (d) { return '০১২৩৪৫৬৭৮৯'[d]; }); }
  function list(items) { return '<ul>' + (items || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; }

  /* ---------- API layer (server, or bundled offline preview) ---------- */
  var OFF = window.AB_OFFLINE || null;
  function apiLibrary() {
    if (OFF) return Promise.resolve({ live: false, model: null, laws: OFF.laws, issue_types: OFF.issue_types, procedures: OFF.procedures || null, samples: OFF.samples.map(function (s) { var c = Object.assign({}, s); delete c.outputs; return c; }) });
    return fetch('api/library').then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  /* Fetches the sections of one law, once. */
  function loadAct(id) {
    if (!state.acts[id]) {
      state.acts[id] = OFF ? Promise.resolve(OFF.acts[id] || []) : fetch('api/library?act=' + encodeURIComponent(id)).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (d) { return d.sections; });
      state.acts[id] = state.acts[id].then(function (list) { keepSections(list); return list; });
      state.acts[id].catch(function () { delete state.acts[id]; }); // so that it can be tried again
    }
    return state.acts[id];
  }
  function offlineSections() { return Object.keys(OFF.acts).reduce(function (all, id) { return all.concat(OFF.acts[id]); }, []); }
  function offlineAgent(agent, input) {
    var statutes = offlineSections().filter(function (e) { return agent !== 'retrieval' || window.ABLib.lawApplies(topicById(input.issue_type), e.act_id, input.personal_law); });
    var lang = input.lang === 'bn' ? 'bn' : 'en';
    if (agent === 'retrieval') {
      var hits = window.ABLib.retrieve({ issue_type: input.issue_type, text: input.text }, statutes, 5);
      return { coverage: window.ABLib.coverage(hits, input.issue_type), entries: hits.map(function (h) { return Object.assign({ score: h.score, matched: h.matched }, statutes.filter(function (e) { return e.id === h.id; })[0]); }), library_size: statutes.length,
        pre_case_mediation: (topicById(input.issue_type).pre_case_mediation || []).map(function (id) { return statutes.filter(function (e) { return e.id === id; })[0]; }) };
    }
    if (agent === 'verifier') return window.ABLib.verifyRisks(input.risks, statutes, input.retrieved_ids, OFF.laws);
    var sample = OFF.samples.filter(function (s) { return s.id === input.sample_id; })[0];
    if (!sample) { var err = new Error(t('need_live')); throw err; }
    var out = JSON.parse(JSON.stringify(sample.outputs[lang][agent]));
    if (agent === 'intake') out.reply_lang = lang;
    if (agent === 'memo') {
      var cited = (input.risks || []).filter(function (r) { return r.verified_citation; }).map(function (r) { return r.citation_id; });
      var v = window.ABLib.verifyMemo(out, statutes, cited, OFF.laws);
      return { memo: v.memo, removed: v.removed, cited_ids: cited };
    }
    return out;
  }
  /* ID, phone, bank and passport numbers are hidden before anything is sent (public/privacy.js). The file itself (a
     photo or PDF) cannot be changed here; it is sent once, for reading, and then forgotten (see startCase). */
  var hideIds = window.AB_privacy.hideIds, hideIdsDeep = window.AB_privacy.hideIdsDeep;
  function apiAgent(agent, input) {
    if (OFF) return new Promise(function (resolve, reject) { setTimeout(function () { try { resolve({ live: false, output: offlineAgent(agent, input) }); } catch (e) { reject(e); } }, 450); });
    return fetch('api/agent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ agent: agent, input: hideIdsDeep(input) }) })
      .then(function (r) { return r.json().catch(function () { return { ok: false, error: 'HTTP ' + r.status }; }); })
      .then(function (data) { if (!data.ok) throw new Error(data.error || 'Request failed'); return data; });
  }

  /* ---------- case state ---------- */
  function newCase(sample) {
    var c = { stage: 'input', sample_id: sample ? sample.id : null, text: sample ? L(sample, 'text') : '', file: null, document_text: sample ? sample.document_text : '', document_name: sample ? sample.document_name : '',
      lang: state.lang, document: null, intake: null, answers: [], triage: null, entries: [], risks: [], verification: null, memo: null, memoRemoved: [], live: false, mixed: false, aiSteps: 0, liveSteps: 0, model: null, error: null, busy: false, rated: null, trail: {}, personal_law: (sample && sample.personal_law) || null };
    AGENTS.forEach(function (a) { c.trail[a] = 'wait'; });
    return c;
  }
  function setTrail(agent, status) { state.c.trail[agent] = status; var el = document.getElementById('trail'); if (el) el.innerHTML = trailItems(); }
  function run(agent, input) {
    var c = state.c;
    setTrail(agent, 'run');
    return apiAgent(agent, Object.assign({ lang: c.lang, sample_id: c.sample_id }, input)).then(function (res) {
      if (state.c !== c) throw new Error('cancelled');
      c.lastLive = !!res.live;
      if (agent !== 'retrieval' && agent !== 'verifier') { c.aiSteps++; if (res.live) c.liveSteps++; c.live = c.liveSteps === c.aiSteps; c.mixed = c.liveSteps > 0 && !c.live; if (res.model) c.model = res.model; }
      setTrail(agent, 'done');
      return res.output;
    }, function (err) { if (state.c === c) setTrail(agent, 'error'); throw err; });
  }
  function fail(err) { var c = state.c; if (!c || err.message === 'cancelled') return; c.busy = false; c.error = err.message || String(err); c.stage = c.stage === 'input' || c.stage === 'questions' ? c.stage : 'error'; render(); }
  function qa() { var c = state.c; return (c.sampleFacts || []).concat((c.intake ? c.intake.questions : []).map(function (q, i) { return { q: q, a: c.answers[i] || '' }; }).filter(function (p) { return p.a; })).slice(0, 10); }

  function startCase() {
    var c = state.c;
    var ta = document.getElementById('case-text'); if (ta) c.text = ta.value.trim();
    c.error = null;
    if (!c.text && !c.file && !c.document_text) { c.error = t('need_input'); return render(); }
    if (!state.lib.live && !c.sample_id) { c.error = t('need_live'); return render(); }
    c.busy = true; c.lang = state.lang; render();
    var hasDoc = !!(c.file || c.document_text);
    var readAlready = c.file && !c.file.data && c.document; // the file was read before and then forgotten
    var step = hasDoc && !readAlready ? run('document', { file: c.file ? { mime: c.file.mime, data: c.file.data } : undefined, document_text: c.file ? '' : c.document_text }).then(function (d) {
        c.document = d;
        // The photo or PDF is no longer needed once its terms are read: drop it from memory so it is never sent again.
        if (c.file) c.file = { name: c.file.name, mime: c.file.mime, data: null };
      })
      : Promise.resolve(setTrail('document', 'skip'));
    step.then(function () { return run('intake', { text: c.text, document: c.document }); })
      .then(function (intake) {
        c.intake = intake; c.lang = intake.reply_lang || c.lang; c.busy = false;
        var sample = sampleById(c.sample_id);
        // Prepared sample questions get the sample's prepared answers. When live AI wrote its own
        // questions, the sample's facts are sent as their own question-and-answer pairs instead.
        c.sampleFacts = sample && c.lastLive && sample.demo_qa ? (sample.demo_qa[c.lang] || []) : [];
        c.answers = intake.questions.map(function (q, i) { return sample && !c.lastLive && sample.demo_answers ? (sample.demo_answers[c.lang] || [])[i] || '' : ''; });
        c.stage = 'questions'; render();
        if (!intake.questions.length) analyse();
      }).catch(fail);
  }

  function analyse() {
    var c = state.c;
    document.querySelectorAll('[data-answer]').forEach(function (el) { c.answers[Number(el.getAttribute('data-answer'))] = el.value.trim(); });
    c.busy = true; c.error = null; c.stage = 'running';
    ['triage', 'retrieval', 'risk', 'verifier', 'memo'].forEach(function (a) { c.trail[a] = 'wait'; });
    render();
    var base = function () { return { text: c.text, document: c.document, qa: qa() }; };
    run('triage', base()).then(function (triage) {
      c.triage = triage;
      if (triage.refused) { c.stage = 'refused'; c.busy = false; render(); throw new Error('cancelled'); }
      // Outside the topics: if no one is hurt or threatened, search the whole library before saying it is not covered.
      if (triage.issue_type === 'out_of_scope' && triage.topic === 'violence') { c.stage = 'oos'; c.busy = false; render(); throw new Error('cancelled'); }
      if (triage.issue_type === 'out_of_scope') { c.triage = triage = Object.assign({}, triage, { issue_type: 'general', topic: null }); }
      // Family and inheritance law depends on religion. The user chooses; the app never guesses it.
      if (topicById(triage.issue_type).personal_laws && !c.personal_law) { c.stage = 'personal_law'; c.busy = false; render(); window.scrollTo(0, 0); throw new Error('cancelled'); }
      return findLaw(c, base);
    }).catch(fail);
  }
  function choosePersonalLaw(value) {
    var c = state.c; c.personal_law = value; c.busy = true; c.stage = 'running'; render();
    findLaw(c, function () { return { text: c.text, document: c.document, qa: qa() }; }).catch(fail);
  }
  function findLaw(c, base) {
      var triage = c.triage;
      var searchText = [c.text, qa().map(function (p) { return p.a; }).join(' '), c.document ? JSON.stringify(c.document) : ''].join(' ');
      return run('retrieval', { issue_type: triage.issue_type, text: searchText, personal_law: c.personal_law }).then(function (found) {
      c.entries = found.entries; c.coverage = found.coverage || null; keepSections(found.entries); keepSections(found.pre_case_mediation);
      // A general question the library does not really cover ends here, instead of stretching unrelated law to fit.
      if (triage.issue_type === 'general' && (!c.coverage || c.coverage.level === 'weak')) { c.triage = Object.assign({}, triage, { issue_type: 'out_of_scope', topic: 'other' }); c.stage = 'oos'; c.busy = false; render(); throw new Error('cancelled'); }
      return run('risk', Object.assign(base(), { triage: c.triage, coverage: c.coverage && c.coverage.level, retrieved_ids: c.entries.map(function (e) { return e.id; }) }));
    }).then(function (risk) {
      c.rawRiskCount = risk.risks.length;
      return run('verifier', { risks: risk.risks, retrieved_ids: c.entries.map(function (e) { return e.id; }) });
    }).then(function (v) {
      c.verification = v; c.risks = v.risks;
      return run('memo', Object.assign(base(), { triage: c.triage, risks: c.risks }));
    }).then(function (m) {
      c.memo = m.memo; c.memoRemoved = m.removed || []; c.busy = false; c.stage = 'result'; if (state.user && !sensitive(c)) c.autoSaved = saveCase(c); render(); window.scrollTo(0, 0);
    });
  }
  function sampleById(id) { return (state.lib.samples || []).filter(function (s) { return s.id === id; })[0]; }

  /* ---------- file and voice input ---------- */
  function attach(name, mime, data) { var c = state.c; keepText(); c.error = null; c.file = { name: name, mime: mime, data: data }; c.document_text = ''; c.document_name = name; c.sample_id = null; render(); }
  function scanDocument() {
    if (mic) endMic();
    var c = state.c; var num = function (n) { return state.lang === 'bn' ? bnDigits(n) : String(n); };
    window.ABScanner.open({ t: t, num: num, maxBytes: MAX_FILE, onDone: function (scan) {
      if (state.c === c) attach(t('scan_name') + ' (' + num(scan.pages) + ' ' + t(scan.pages === 1 ? 'scan_page_one' : 'scan_page_many') + ')', scan.mime, scan.data);
    } });
  }
  function readFile(file) {
    var c = state.c; c.error = null;
    if (['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].indexOf(file.type) === -1) { c.error = t('file_type'); return render(); }
    var done = function (mime, dataUrl) {
      var data = dataUrl.split(',')[1] || '';
      if (data.length * 0.75 > MAX_FILE) { c.error = t('file_too_big'); return render(); }
      attach(file.name, mime, data);
    };
    var reader = new FileReader();
    reader.onerror = function () { c.error = t('error_title'); render(); };
    if (file.type === 'application/pdf') { reader.onload = function () { done('application/pdf', reader.result); }; reader.readAsDataURL(file); return; }
    reader.onload = function () { // shrink photos so they upload quickly on slow connections
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, 1600 / Math.max(img.width, img.height));
        var canvas = document.createElement('canvas'); canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        done('image/jpeg', canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = function () { c.error = t('file_type'); render(); };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }
  function keepText() { var ta = document.getElementById('case-text'); if (ta && state.c) state.c.text = ta.value; }
  /* Voice input. mic is the running session, or null. Elements are looked up each time because render() replaces them. */
  var mic = null;
  function micUi(message, isError) {
    var btn = document.getElementById('mic'); var status = document.getElementById('mic-status');
    var on = !!mic && !mic.stopping;
    if (btn) { btn.textContent = t(on ? 'mic_stop' : 'mic'); btn.setAttribute('aria-pressed', String(on)); }
    if (status) { status.textContent = message || ''; status.className = 'small ' + (isError ? 'mic-error' : 'muted'); }
  }
  function endMic(errorKey) { // drop the session now; the words already in the box stay
    var m = mic; mic = null;
    if (m) { try { m.rec.abort(); } catch (e) { /* already stopped */ } }
    micUi(errorKey ? t(errorKey) : '', !!errorKey);
  }
  function toggleMic() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return micUi(t('mic_unsupported'), true);
    if (mic) { if (!mic.stopping) { mic.stopping = true; micUi(''); mic.rec.stop(); } return; } // stop() still delivers the last words
    var m = mic = { rec: null, stopping: false, base: '', shown: null, silent: 0, quickEnds: 0, startedAt: 0 };
    function listen() {
      var rec = m.rec = new SR();
      rec.lang = state.lang === 'bn' ? 'bn-BD' : 'en-US';
      rec.interimResults = true;
      rec.continuous = !/Android/i.test(navigator.userAgent); // Chrome on Android repeats words in continuous mode
      m.shown = null; m.from = 0;
      rec.onresult = function (ev) {
        var ta = document.getElementById('case-text');
        if (mic !== m || m.rec !== rec) return;
        if (!ta) return endMic();
        if (ta.value !== m.shown) { // first words, or the person typed: keep their text and add only what is new
          m.base = ta.value.trim(); m.from = m.shown === null ? 0 : ev.resultIndex;
          if (m.shown !== null && m.unsure && m.base.endsWith(m.unsure)) m.base = m.base.slice(0, -m.unsure.length).trim(); // this phrase is about to be written again
        }
        var words = []; var unsure = [];
        for (var i = m.from; i < ev.results.length; i++) { var w = ev.results[i][0].transcript.trim(); if (w) { words.push(w); if (!ev.results[i].isFinal) unsure.push(w); } }
        m.unsure = unsure.join(' ');
        ta.value = [m.base].concat(words).filter(Boolean).join(' ');
        m.shown = ta.value; m.silent = 0; m.quickEnds = 0; ta.scrollTop = ta.scrollHeight;
      };
      rec.onerror = function (ev) {
        if (mic !== m || m.rec !== rec || ev.error === 'aborted') return;
        if (ev.error === 'no-speech') { if (++m.silent >= 2) endMic('mic_silent'); return; }
        endMic(ev.error === 'not-allowed' || ev.error === 'service-not-allowed' ? 'mic_denied' : ev.error === 'audio-capture' ? 'mic_none' : 'mic_network');
      };
      rec.onend = function () { // browsers stop by themselves after a pause: carry on until the person presses Stop
        if (mic !== m || m.rec !== rec) return;
        if (m.stopping || !document.getElementById('case-text')) return endMic();
        m.quickEnds = Date.now() - m.startedAt < 500 ? m.quickEnds + 1 : 0;
        if (m.quickEnds >= 3) return endMic('mic_network');
        listen();
      };
      m.startedAt = Date.now();
      try { rec.start(); } catch (e) { endMic('mic_network'); }
    }
    listen();
    if (mic) micUi(t('mic_listening'));
  }

  /* ---------- shared pieces ---------- */
  function photoCredit() {
    return '<p class="gate-credit">' + esc(t('gate_photo_by')) + ' <a href="' + GATE_PHOTO.authorUrl + '" target="_blank" rel="noopener noreferrer">' + esc(GATE_PHOTO.author) + '</a> · <a href="' + GATE_PHOTO.page + '" target="_blank" rel="noopener noreferrer">Unsplash</a></p>';
  }
  var LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#0f5c55"/><g stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M16 7v18M11 25h10"/><g class="logo-beam"><path d="M9 11h14"/><path class="logo-l" d="M9 11l-3 7h6z"/><path class="logo-r" d="M23 11l-3 7h6z"/></g></g></svg>';
  // Shown while the agents work on a case
  var WEIGHING = '<svg class="weighing" viewBox="0 0 120 88" aria-hidden="true"><path d="M60 10v68M40 80h40"/><g class="beam"><path d="M20 18h80"/><path class="pan left" d="M20 18 6 48h28zM6 48q14 14 28 0"/><path class="pan right" d="M100 18 86 48h28zM86 48q14 14 28 0"/></g><circle cx="60" cy="10" r="4"/></svg>';
  var ICONS = {
    write: 'M8 5h17l7 7v21H8zM25 5v7h7M13 18h14M13 23h14M13 28h8',
    camera: 'M5 12h7l3-5h10l3 5h7v20H5zM20 15a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13',
    chat: 'M6 8h28v20H19l-8 7v-7H6zM13 15h14M13 21h9',
    law: 'M20 10Q13 5 4 7v23q9-2 16 3q7-5 16-3V7q-9-2-16 3zM20 10v23M9 14l6 1M9 20l6 1M31 14l-6 1M31 20l-6 1',
    steps: 'M6 10l3 3l5-6M19 10h15M6 21l3 3l5-6M19 21h15M6 32l3 3l5-6M19 32h15',
    lock: 'M9 18h22v16H9zM13 18v-5a7 7 0 0 1 14 0v5M20 24v4',
    go: 'M7 20h25M22 10l10 10l-10 10'
  };
  function icon(name, cls) { return '<svg class="' + (cls || 'icon') + '" viewBox="0 0 40 40" aria-hidden="true"><path pathLength="1" d="' + ICONS[name] + '"/></svg>'; }
  /* Header menu. Each group is a dropdown on wide screens and a titled list inside the Menu panel on phones. */
  var NAV_GROUPS = [
    { id: 'cases', title: 'nav_g_cases', links: [['case', 'case_title'], ['samples', 'nav_samples']] },
    { id: 'law', title: 'nav_g_law', links: [['help', 'nav_help'], ['library', 'nav_library']] },
    { id: 'about', title: 'nav_g_about', links: [['about', 'nav_about_app'], ['impact', 'nav_impact'], ['partners', 'nav_partners']] }
  ];
  function navLink(l, withNote) {
    return '<a href="/' + l[0] + '"' + (route() === l[0] ? ' aria-current="page"' : '') + '>' + esc(t(l[1])) + (withNote ? '<small>' + esc(t('nav_d_' + l[0])) + '</small>' : '') + '</a>';
  }
  function navGroup(g, extra) {
    var here = g.links.some(function (l) { return l[0] === route(); });
    return '<div class="nav-group' + (extra ? ' ' + extra : '') + '"><button type="button" class="nav-top' + (here ? ' here' : '') + '" data-act="group" aria-expanded="false" aria-controls="drop-' + g.id + '">' + esc(t(g.title)) +
      '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
      '<div class="nav-drop" id="drop-' + g.id + '"><p class="nav-label">' + esc(t(g.title)) + '</p>' + g.links.map(function (l) { return navLink(l, true); }).join('') +
      (g.id === 'account' ? '<button type="button" class="nav-out" data-act="signout">' + esc(t('signout')) + '</button>' : '') + '</div></div>';
  }
  function closeGroups(except) {
    document.querySelectorAll('.nav-top[aria-expanded="true"]').forEach(function (b) { if (b !== except) b.setAttribute('aria-expanded', 'false'); });
  }
  // With a mouse on a wide screen, pointing at a group opens it. The short wait before closing forgives small slips off the menu.
  var hoverGroup = null, hoverTimer = 0;
  function hoverMenu(ev) {
    if (ev.pointerType !== 'mouse' || !window.matchMedia('(min-width: 900px)').matches) return;
    var g = ev.target.closest ? ev.target.closest('.nav-group') : null;
    if (g === hoverGroup) return;
    hoverGroup = g; clearTimeout(hoverTimer);
    if (!g) { hoverTimer = setTimeout(function () { closeGroups(); }, 220); return; }
    var b = g.querySelector('.nav-top'); closeGroups(b); b.setAttribute('aria-expanded', 'true');
  }
  function shell(content) {
    var account = state.user ? navGroup({ id: 'account', title: 'nav_g_account', links: [['cases', 'nav_cases']] }, 'nav-account')
      : '<a class="btn small nav-signin" href="/login"' + (route() === 'login' ? ' aria-current="page"' : '') + '>' + esc(t('nav_login')) + '</a>';
    return '<header class="top"><div class="wrap wide"><div class="bar">' +
      '<a class="brand" href="/">' + LOGO + '<span>' + esc(t('brand')) + '<small>' + esc(t('tagline')) + '</small></span></a>' +
      '<button class="btn ghost small lang-btn" data-act="lang" lang="' + (state.lang === 'bn' ? 'en' : 'bn') + '">' + esc(t('lang_switch')) + '</button>' +
      '<button class="btn ghost small menu-btn" data-act="menu" aria-expanded="' + state.menuOpen + '" aria-controls="menu">' + esc(t('menu')) + '</button>' +
      '<nav id="menu" class="menu' + (state.menuOpen ? ' open' : '') + '" aria-label="' + esc(t('menu')) + '">' +
      '<div class="nav-main">' + navLink(['', 'nav_home']) + NAV_GROUPS.map(function (g) { return navGroup(g); }).join('') +
      '<button type="button" class="nav-ai" data-act="ask" aria-haspopup="dialog" aria-expanded="false">' + icon('chat', 'chat-mark') + esc(t('nav_ai')) + '<small>' + esc(t('nav_d_ai')) + '</small></button></div>' + account +
      '</nav></div></div></header>' +
      '<main id="main" tabindex="-1"><div class="wrap">' + content + '</div></main>' +
      '<footer><div class="wrap"><p>' + esc(t('footer')) + '</p><p>' + esc(t('disclaimer')) + '</p>' + photoCredit() + '</div></footer>';
  }
  function modeBanner() { return state.lib.live ? '' : '<div class="banner demo" role="status">' + esc(t('demo_banner')) + '</div>'; }
  function badge(entry) {
    if (entry.verified_by) return '<span class="chip green">' + esc(t('verified')) + '</span>';
    if (entry.source_type === 'official') return '<span class="chip amber">' + esc(t('official_pending')) + '</span>';
    return '<span class="chip red">' + esc(t('unverified')) + '</span>';
  }
  function actName(e) { return state.lang === 'bn' && e.act_name_bn ? e.act_name_bn : e.act_name; }
  function sectionText(e) { // the official text; in English mode, the team's English text of a Bangla law if there is one
    if (e.lang === 'en') return '<div class="lawtext" lang="en">' + esc(e.text_en) + '</div>' + (state.lang === 'bn' ? '<p class="small muted" style="margin:.3em 0 0">' + esc(t('official_en_note')) + '</p>' : '');
    var en = state.lang === 'en' && e.text_en;
    return '<div class="lawtext" lang="' + (en ? 'en' : 'bn') + '">' + esc(en ? e.text_en : (e.text_bn || e.text_en)) + '</div>' +
      (state.lang === 'en' && !e.text_en && e.text_bn ? '<p class="small muted" style="margin:.3em 0 0">' + esc(t('official_bn_note')) + '</p>' : '');
  }
  function sectionLabel(e) {
    if (e.unit === 'preamble' || e.unit === 'schedule') return t(e.unit) + String(e.section).replace(/^\D+/, ' ').replace(/\s+$/, '');
    return t(e.unit === 'article' ? 'article' : 'section') + ' ' + e.section;
  }
  function timeLimit(e) { // a summary by the app of what the section says, so it is marked until a person has checked it
    return esc(L(e, 'time_limit')) + (e.time_limit_checked ? '' : ' <span class="small muted">(' + esc(t('time_limit_unchecked')) + ')</span>');
  }
  function amendedNote(e) {
    var a = e.amended_by, url = a && safeUrl(a.url);
    return a ? '<p class="small" style="margin:.4em 0"><span class="chip amber">' + esc(t('amended')) + '</span> ' + (url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' : '') + esc(state.lang === 'bn' ? a.name_bn : a.name) + (url ? '</a>' : '') + '</p>' : '';
  }
  /* Some disputes may have to go to the legal aid office for mediation before a court case, in areas the government has named. */
  function mediationCard(triage) {
    var list = mediationIds(triage).map(entryById).filter(Boolean);
    return list.length ? '<section class="card"><h2>' + esc(t('mediation_title')) + '</h2><p>' + esc(t('mediation_text')) + '</p>' + list.map(function (e) { return entryCard(e); }).join('<div style="height:8px"></div>') + '</section>' : '';
  }
  function entryCard(e, extra) {
    var url = safeUrl(e.source_url);
    return '<div class="cite"><div class="row"><strong>' + esc(actName(e)) + ', ' + esc(e.year) + ' · ' + esc(sectionLabel(e)) + '</strong> ' + badge(e) + '</div>' +
      '<div lang="' + (e.lang === 'en' ? 'en' : 'bn') + '">' + esc(e.heading) + '</div>' + amendedNote(e) + (extra || '') +
      '<div class="small muted">' + (e.verified_by ? esc(t('verified_by')) + ': ' + esc(e.verified_by) + (e.verified_on ? ' (' + esc(e.verified_on) + ')' : '') + ' · ' : '') +
      (url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(t('source')) + '</a>' : '') + '</div></div>';
  }
  function trailItems() {
    var c = state.c; var mark = { wait: '', run: '…', done: '✓', skip: '–', error: '!' };
    return AGENTS.map(function (a, i) {
      var st = c.trail[a];
      return '<li class="' + st + '"><span class="dot" aria-hidden="true">' + (mark[st] || (i + 1)) + '</span><span class="name">' + esc(t('a_' + a)) + '<span class="desc">' + esc(t('d_' + a)) + '</span></span><span class="st">' + esc(t('st_' + st)) + '</span></li>';
    }).join('');
  }
  function trailCard() { return '<section class="card flat" aria-live="polite">' + (state.c.busy ? WEIGHING : '') + '<h2>' + esc(t('trail_title')) + '</h2><ol class="trail" id="trail">' + trailItems() + '</ol></section>'; }
  function documentCard(d) {
    if (!d) return '';
    var k = d.key_terms || {};
    var block = function (key) { return (k[key] && k[key].length) ? '<dt>' + esc(t(key)) + '</dt><dd>' + list(k[key]) + '</dd>' : ''; };
    return '<section class="card"><h2>' + esc(t('doc_title')) + '</h2><p><span class="chip">' + esc(d.doc_type) + '</span></p><dl class="kv">' + block('parties') + block('amounts') + block('dates') + block('obligations') + '</dl></section>';
  }
  function sampleCards() {
    return '<div class="grid three">' + (state.lib.samples || []).slice(0, 3).map(function (s) {
      return '<div class="card"><p><span class="chip">' + esc(issueLabel(s.issue_type)) + '</span></p><h3>' + esc(L(s, 'title')) + '</h3><p class="small muted">' + esc(t('made_up')) + '</p><button class="btn small" data-act="sample" data-id="' + esc(s.id) + '">' + esc(t('run_sample')) + '</button></div>';
    }).join('') + '</div>';
  }

  /* Official national helplines (checked 19 November 2026). */
  var HELPLINES = [
    { num: '999', key: 'hl_999' }, { num: '109', key: 'hl_109' }, { num: '1098', key: 'hl_1098' }, { id: 'legal_aid', num: '16699', key: 'hl_16699' },
    { num: '16121', key: 'hl_16121' }, { num: '16357', key: 'hl_16357' }
  ];
  var TOPIC_LINES = { violence: ['999', '109', '1098', '16699'], other: ['16699'] };
  function helplineList(nums) {
    return '<ul class="helplines">' + HELPLINES.filter(function (h) { return !nums || nums.indexOf(h.num) !== -1; }).map(function (h) {
      return '<li><a class="hl-num" href="tel:' + h.num + '">' + h.num + '</a><span>' + esc(t(h.key)) + '</span></li>';
    }).join('') + '</ul>';
  }
  function dangerBanner() {
    return '<div class="banner err" role="alert"><strong>' + esc(t('danger_title')) + '</strong><br>' + esc(t('danger_text')) + helplineList(['999', '109', '1098']) + '</div>';
  }

  /* Topics about violence, and any words that suggest danger, put the emergency numbers first. */
  var DANGER_WORDS = /\b(?:beat(?:s|en|ing)?|hit(?:s|ting)? me|rap(?:e|ed|ing)|acid|kill|suicide|knife|strangl\w*|traffick\w*|abus(?:e|ed|es|ing)|violen\w*|child marriage|molest\w*|blackmail\w*|mar(?:e|che|dhor|chhe)|nirjaton|dhorshon|jouno|khun)\b|ধর্ষণ|নির্যাতন|এসিড|অ্যাসিড|মারধর|মারছে|(?:^|\s)মারে|মেরেছে|খুন|মেরে ফেল|আত্মহত্যা|পাচার|বাল্যবিবাহ|ব্ল্যাকমেইল/i;
  function sensitive(c) { return !!(c.triage && (c.triage.danger || topicById(c.triage.issue_type).safety === 'sensitive')); }
  function safetyFirst(c) { return sensitive(c) || DANGER_WORDS.test(String(c.text || '').normalize('NFC')) ? dangerBanner() : ''; }
  /* Where to go next: checked steps for the topic, each with the law section it comes from (data/procedures.json). */
  function procedureCard(tr, personalLaw) {
    var P = state.lib.procedures; var p = P && P.topics[tr.issue_type];
    if (!p) return '';
    var steps = p.steps.filter(function (s) { return !s.personal_law || s.personal_law === personalLaw; });
    var offices = p.offices.map(function (k) { return P.offices[k]; }).filter(Boolean);
    var ref = function (e) { return '<a class="small" href="' + esc(safeUrl(e.source_url) || '#') + '" target="_blank" rel="noopener noreferrer">' + esc(actName(e)) + ', ' + esc(e.year) + ' · ' + esc(sectionLabel(e)) + '</a>'; };
    return '<section class="card no-print" id="next"><h2>' + esc(t('next_title')) + '</h2><ol class="steps">' + steps.map(function (s) {
      return '<li><span>' + esc(state.lang === 'bn' ? s.bn : s.en) + '</span>' + (s.sections.length ? '<div class="small muted">' + esc(t('next_law')) + ': ' + s.sections.map(ref).join(' · ') + '</div>' : '') + '</li>';
    }).join('') + '</ol><h3>' + esc(t('next_offices')) + '</h3><ul class="offices">' + offices.map(function (o) {
      var web = safeUrl(o.web);
      return '<li><strong>' + esc(state.lang === 'bn' ? o.name_bn : o.name_en) + '</strong>' + (o.phone ? ' · <a class="hl-num" href="tel:' + esc(o.phone) + '">' + esc(o.phone) + '</a>' : '') + (web ? ' · <a href="' + esc(web) + '" target="_blank" rel="noopener noreferrer">' + esc(t('website')) + '</a>' : '') + '</li>';
    }).join('') + '</ul><p class="small muted" style="margin:.6em 0 0">' + esc(t('next_checked')) + ' ' + esc(P.checked) + '. ' + esc(t('next_note')) + '</p></section>';
  }
  function coverageNote(c) {
    if (!c.coverage || c.coverage.level !== 'weak') return '';
    return '<div class="banner info" role="note"><strong>' + esc(t('cov_weak_title')) + '</strong><br>' + esc(t('cov_weak_text')) + helplineList(['16699']) + '</div>';
  }
  function personalLawNote(c) {
    if (!topicById(c.triage.issue_type).personal_laws) return '';
    var none = !c.personal_law || c.personal_law === 'unsure';
    return '<div class="banner info"><strong>' + esc(t('pl_used')) + ':</strong> ' + esc(t('pl_' + (none ? 'unsure' : c.personal_law))) + '<br>' + esc(t(none ? 'pl_note_none' : 'pl_note')) + (c.triage.issue_type === 'inheritance' ? '<br>' + esc(t('pl_inheritance_limit')) : '') + '</div>';
  }
  function draftBlock(it, m) {
    var kind = it.draft_type;
    if (kind === 'none') return '<h3>' + esc(t('memo_no_draft')) + '</h3><p>' + esc(t('memo_no_draft_text')) + '</p>';
    var title = t(kind === 'authority' ? 'memo_draft_authority' : kind === 'helper_note' ? 'memo_draft_note' : 'memo_draft');
    return '<h3>' + esc(title) + '</h3>' + (kind === 'helper_note' ? '<p class="small">' + esc(t('memo_note_warn')) + '</p>' : '') +
      '<div class="draft" id="draft" contenteditable="true" role="textbox" aria-multiline="true" aria-label="' + esc(title) + '">' + esc(m.draft_complaint) + '</div>';
  }

  /* ---------- pages ---------- */
  function pageHome() {
    return '<section class="hero"><h1>' + esc(t('hero_title')) + '</h1><p>' + esc(t('hero_text')) + '</p></section>' + modeBanner() +
      '<div class="grid two"><a class="choice" href="/case" data-act="new" data-focus="text">' + icon('write') + '<span><strong>' + esc(t('cta_describe')) + '</strong><span class="muted">' + esc(t('cta_describe_sub')) + '</span></span>' + icon('go', 'icon go') + '</a>' +
      '<a class="choice" href="/case" data-act="new" data-focus="file">' + icon('camera') + '<span><strong>' + esc(t('cta_upload')) + '</strong><span class="muted">' + esc(t('cta_upload_sub')) + '</span></span>' + icon('go', 'icon go') + '</a></div>' +
      '<section style="margin-top:22px"><h2>' + esc(t('try_samples')) + '</h2><p class="muted">' + esc(t('try_samples_sub')) + '</p>' + sampleCards() + '<p style="margin-top:12px"><a class="btn ghost" href="/samples">' + esc(t('all_samples')) + ' (' + state.lib.samples.length + ')</a></p></section>' +
      '<section class="grid three" style="margin-top:8px">' + [1, 2, 3].map(function (n) { return '<div class="card flat trust">' + icon(['law', 'steps', 'lock'][n - 1]) + '<h3>' + esc(t('trust_' + n + '_t')) + '</h3><p class="small" style="margin:0">' + esc(t('trust_' + n + '_d')) + '</p></div>'; }).join('') + '</section>';
  }

  function pageCase() {
    var c = state.c || (state.c = newCase(null));
    var err = c.error ? '<div class="banner err" role="alert">' + esc(c.error) + '</div>' : '';
    var head = '<h1>' + esc(t('case_title')) + '</h1>' + (c.stage === 'result' || (c.stage === 'input' && !c.busy && !c.error) ? '' : safetyFirst(c));
    var restart = '<p class="no-print"><button class="btn ghost small" data-act="new">' + esc(t('start_over')) + '</button></p>';
    if (c.stage === 'input') {
      var sample = sampleById(c.sample_id);
      var privacyNote = '<p class="small muted privacy-note">' + esc(t('upload_privacy')) + ' <a href="/about">' + esc(t('upload_privacy_more')) + '</a></p>';
      var fileUi = c.document_name
        ? '<div class="row"><span class="chip">' + esc(c.document_name) + '</span><button class="btn ghost small" data-act="rmfile">' + esc(t('remove')) + '</button></div>' +
          (c.document_text ? '<details style="margin-top:10px"><summary>' + esc(t('view_doc')) + '</summary><div class="inner"><pre class="doc">' + esc(c.document_text) + '</pre></div></details>' : '')
        : '<div class="row"><button class="btn ghost small" data-act="scan">' + esc(t('scan_open')) + '</button><input type="file" id="file" accept="image/jpeg,image/png,image/webp,application/pdf"></div><p class="small muted" style="margin:.5em 0 0">' + esc(t('upload_hint')) + '</p>';
      return head + modeBanner() + (sample ? '<div class="banner info">' + esc(L(sample, 'title')) + ' · ' + esc(t('made_up')) + '</div>' : '') + err +
        '<div class="card"><p class="muted">' + esc(t('case_intro')) + '</p>' +
        '<label for="case-text">' + esc(t('cta_describe')) + '</label><textarea id="case-text">' + esc(c.text) + '</textarea>' +
        '<div class="row" style="margin:10px 0 18px"><button class="btn ghost small" id="mic" data-act="mic" aria-pressed="false">' + esc(t('mic')) + '</button><span id="mic-status" class="small muted" role="status"></span></div>' +
        '<label for="file">' + esc(t('upload_label')) + '</label><div class="filebox">' + fileUi + '</div>' + privacyNote +
        '<div class="row" style="margin-top:18px"><button class="btn" data-act="start"' + (c.busy ? ' disabled' : '') + '>' + (c.busy ? '<span class="spinner"></span>' : '') + esc(t('continue')) + '</button></div></div>' +
        (c.busy ? trailCard() : '');
    }
    if (c.stage === 'questions') {
      var qs = c.intake.questions;
      return head + err + '<div class="card flat"><h2>' + esc(t('understood')) + '</h2><p style="margin:0">' + esc(c.intake.summary) + '</p></div>' + documentCard(c.document) +
        '<div class="card"><h2>' + esc(t('q_title')) + '</h2>' + (qs.length ? '<p class="muted">' + esc(t('q_intro')) + '</p>' + ((c.sampleFacts || []).length ? '<p class="banner info">' + esc(t('q_sample_live')) + '</p>' : '') + qs.map(function (q, i) {
          return '<div class="q"><label for="q' + i + '">' + (i + 1) + '. ' + esc(q) + '</label><input type="text" id="q' + i + '" data-answer="' + i + '" value="' + esc(c.answers[i] || '') + '"></div>';
        }).join('') : '<p>' + esc(t('q_none')) + '</p>') +
        '<button class="btn" data-act="analyse"' + (c.busy ? ' disabled' : '') + '>' + esc(t('analyse')) + '</button></div>' + trailCard() + restart;
    }
    if (c.stage === 'running') return head + trailCard();
    if (c.stage === 'personal_law') {
      var died = c.triage.issue_type === 'inheritance';
      return head + '<div class="card"><h2>' + esc(t(died ? 'pl_ask_inheritance' : 'pl_ask')) + '</h2><p>' + esc(t('pl_why')) + '</p><div class="row">' +
        Object.keys(topicById(c.triage.issue_type).personal_laws).concat('unsure').map(function (k) { return '<button class="btn ghost" data-act="personal-law" data-v="' + esc(k) + '">' + esc(t('pl_' + k)) + '</button>'; }).join('') + '</div></div>' + restart;
    }
    if (c.stage === 'refused') return head + '<div class="card"><h2>' + esc(t('refused_title')) + '</h2><p>' + esc(t('refused_text')) + '</p>' + (c.triage.refusal_reason ? '<p class="muted">' + esc(c.triage.refusal_reason) + '</p>' : '') + '</div>' + restart;
    if (c.stage === 'oos') {
      var topic = (c.triage && c.triage.topic) || 'other';
      return head + (topic === 'violence' && !safetyFirst(c) ? dangerBanner() : '') +
        '<div class="card"><h2>' + esc(t('oos_' + topic + '_title')) + '</h2><p>' + esc(fill(t('oos_' + topic + '_text'))) + '</p>' +
        '<h3>' + esc(t('oos_steps')) + '</h3>' + list(t('oos_' + topic + '_steps').split('|')) +
        '<h3>' + esc(t('hl_title')) + '</h3>' + helplineList(TOPIC_LINES[topic] || TOPIC_LINES.other) +
        '<p class="small muted">' + esc(t('hl_note')) + '</p><a class="btn" href="/help">' + esc(t('go_help')) + '</a></div>' + restart;
    }
    if (c.stage === 'error') return head + '<div class="banner err" role="alert"><strong>' + esc(t('error_title')) + '</strong><br>' + esc(c.error) + '</div>' + trailCard() + '<p><button class="btn" data-act="analyse">' + esc(t('retry')) + '</button></p>' + restart;
    return pageResult(c) + restart;
  }

  /* The short answer at the top of a result: risks, time limit, next step and who to call. Everything here is repeated in full
     further down, with its law. The AI does not rank the risks, so none is called the main one. */
  function glanceCard(c, limits) {
    var tr = c.triage, P = state.lib.procedures, p = P && P.topics[tr.issue_type];
    var more = function (n, to) { return '<button type="button" class="linkbtn" data-act="jump" data-to="' + to + '">' + esc(t('glance_see')) + (n > 0 ? ' (+' + (state.lang === 'bn' ? n.toLocaleString('bn-BD') : n) + ')' : '') + '</button>'; };
    var row = function (label, body) { return body ? '<div><dt>' + esc(label) + '</dt><dd>' + body + '</dd></div>' : ''; };
    var steps = p ? p.steps.filter(function (s) { return !s.personal_law || s.personal_law === c.personal_law; }) : [];
    var step = steps.length ? (state.lang === 'bn' ? steps[0].bn : steps[0].en) : (c.memo.next_steps || [])[0];
    // The limit that belongs to the earliest next step comes first (for a lost job, 30 days to complain, not 12 months for wages). Equal ones are shown together.
    var rank = function (e) { for (var i = 0; i < steps.length; i++) if (steps[i].sections.some(function (x) { return x.id === e.id; })) return i; return steps.length; };
    var best = limits.length ? Math.min.apply(null, limits.map(rank)) : 0;
    var shown = limits.filter(function (e) { return rank(e) === best; }).slice(0, 2);
    var calls = (p ? p.offices : []).map(function (k) { return P.offices[k]; }).filter(function (o) { return o && o.phone; }).slice(0, 2)
      .map(function (o) { var line = HELPLINES.filter(function (h) { return h.num === o.phone; })[0]; return { num: o.phone, name: line ? t(line.key) : state.lang === 'bn' ? o.name_bn : o.name_en }; }); // who answers the phone, not the office
    if (!calls.length) calls = HELPLINES.filter(function (h) { return h.num === '16699'; }).map(function (h) { return { num: h.num, name: t(h.key) }; });
    return '<section class="glance no-print" aria-labelledby="glance-title"><h2 id="glance-title">' + esc(t('glance_title')) + '</h2><dl>' +
      row(t('glance_risks'), c.risks.length ? '<ul>' + c.risks.slice(0, 3).map(function (r) { return '<li>' + esc(r.title) + '</li>'; }).join('') + '</ul>' + more(c.risks.length - 3, 'risks') : '') +
      row(t('deadline_title'), (limits.length ? shown.map(function (e) { return '<p>' + timeLimit(e) + '</p>'; }).join('') : '<p>' + esc(t('glance_no_limit')) + '</p>') + more(limits.length - shown.length, 'deadline')) +
      row(t('glance_next'), step ? '<p>' + esc(step) + '</p>' + more(steps.length - 1, p ? 'next' : 'memo') : '') +
      row(t('glance_call'), calls.map(function (x) { return '<p class="glance-call"><a class="hl-num" href="tel:' + esc(x.num) + '">' + esc(x.num) + '</a> <span>' + esc(x.name) + '</span></p>'; }).join('')) +
      '</dl></section>';
  }
  function pageResult(c) {
    var tr = c.triage; var urgencyClass = { low: 'green', medium: 'amber', high: 'red' }[tr.urgency];
    var limits = c.entries.filter(function (e) { return L(e, 'time_limit'); });
    var deadline = limits.length
      ? limits.map(function (e) { return '<p style="margin:0 0 .6em">' + timeLimit(e) + '</p>' + entryCard(e); }).join('') + '<p class="small muted" style="margin:.8em 0 0">' + esc(t('deadline_generic')) + '</p>'
      : '<p style="margin:0">' + esc(t('deadline_generic')) + '</p>';
    var risks = c.risks.map(function (r, i) {
      var e = r.verified_citation ? entryById(r.citation_id) : null;
      var cite = e ? entryCard(e, r.quote ? '<blockquote><span class="small muted">' + esc(t('quote')) + ':</span> “' + esc(r.quote) + '”</blockquote>' : '') : '<div class="cite">' + esc(t('no_citation')) + '</div>';
      return '<article class="card risk"><h3>' + (i + 1) + '. ' + esc(r.title) + '</h3><dl class="kv"><dt>' + esc(t('says')) + '</dt><dd>' + esc(r.what_it_says) + '</dd><dt>' + esc(t('matters')) + '</dt><dd>' + esc(r.why_it_matters) + '</dd><dt>' + esc(t('relies')) + '</dt><dd>' + cite + '</dd></dl>' +
        '<span class="chip grey">' + esc(t('confidence')) + ': ' + esc(t('c_' + r.confidence)) + '</span></article>';
    }).join('');
    var cited = c.risks.filter(function (r) { return r.verified_citation; }).map(function (r) { return r.citation_id; }).filter(function (id, i, a) { return a.indexOf(id) === i; }).map(entryById).filter(Boolean);
    var it = topicById(tr.issue_type);
    var m = c.memo;
    var memo = '<section class="card memo" id="memo"><h2>' + esc(t('memo_title')) + ' · ' + esc(issueLabel(tr.issue_type)) + '</h2><p class="small muted">' + esc(t('disclaimer')) + '</p>' +
      '<h3>' + esc(t('memo_summary')) + '</h3><p>' + esc(m.summary) + '</p>' +
      '<h3>' + esc(t('memo_facts')) + '</h3>' + list(m.facts) +
      '<h3>' + esc(t('memo_risks')) + '</h3><ol>' + c.risks.map(function (r) { return '<li><strong>' + esc(r.title) + '.</strong> ' + esc(r.why_it_matters) + '</li>'; }).join('') + '</ol>' +
      '<h3>' + esc(t('memo_provisions')) + '</h3>' + (cited.length ? cited.map(function (e) { return entryCard(e, '<div class="small" style="margin:.5em 0">' + sectionText(e) + '</div>'); }).join('<div style="height:8px"></div>') : '<p>' + esc(t('memo_none')) + '</p>') +
      '<h3>' + esc(t('memo_evidence')) + '</h3>' + list(L(it, 'evidence') || []) +
      '<h3>' + esc(t('memo_steps')) + '</h3>' + list(m.next_steps) +
      draftBlock(it, m) +
      '<div class="row no-print" style="margin-top:14px"><button class="btn" data-act="print">' + esc(t('download')) + '</button>' + (it.draft_type === 'none' ? '' : '<button class="btn ghost" data-act="copy">' + esc(t('copy')) + '</button>') + '</div><p class="small muted no-print" style="margin:.6em 0 0">' + esc(t('print_hint')) + '</p></section>';
    var removed = (c.verification.removed || []).concat(c.memoRemoved || []);
    var how = '<details><summary>' + esc(t('how_title')) + '</summary><div class="inner">' +
      '<p><span class="chip ' + (c.live ? 'green' : 'amber') + '">' + esc(c.live ? t('how_mode_live') + (c.model || state.lib.model ? ': ' + (c.model || state.lib.model) : '') : t(c.mixed ? 'how_mode_mixed' : (state.lib.live ? 'how_mode_fallback' : 'how_mode_demo'))) + '</span></p>' +
      '<h3>' + esc(t('how_agents')) + '</h3><ol class="trail">' + trailItems() + '</ol>' +
      '<h3 style="margin-top:1em">' + esc(t('how_entries')) + '</h3>' + (c.entries.length ? c.entries.map(function (e) { return entryCard(e, '<div class="small muted">' + esc(t('how_matched')) + ': ' + esc((e.matched || []).join(', ')) + '</div>'); }).join('<div style="height:8px"></div>') : '<p>' + esc(t('how_none')) + '</p>') +
      '<h3 style="margin-top:1em">' + esc(t('how_removed')) + '</h3><p class="small muted">' + esc(t('how_checked')) + ': ' + esc(c.verification.checked) + '</p>' +
      (removed.length ? '<ul>' + removed.map(function (x) { return '<li><strong>' + esc(x.where) + '</strong><br>“' + esc(x.text) + '”<br><span class="small muted">' + esc(t('reason')) + ': ' + esc(x.reason) + '</span></li>'; }).join('') + '</ul>' : '<p>' + esc(t('how_removed_none')) + '</p>') +
      '</div></details>';
    var fb = '<section class="card flat no-print center"><p style="margin-bottom:.6em"><strong>' + esc(t('feedback_q')) + '</strong></p>' + (c.rated === null
      ? '<div class="row" style="justify-content:center"><button class="btn ghost small" data-act="rate" data-v="1">' + esc(t('yes')) + '</button><button class="btn ghost small" data-act="rate" data-v="0">' + esc(t('no')) + '</button></div>'
      : '<p class="muted" style="margin:0">' + esc(t('feedback_thanks')) + '</p>') + '</section>';
    return '<h1 class="no-print">' + esc(t('result_title')) + '</h1>' + safetyFirst(c) + personalLawNote(c) + coverageNote(c) + (c.live ? '' : '<div class="banner demo">' + esc(t(c.mixed ? 'how_mode_mixed' : (state.lib.live ? 'how_mode_fallback' : 'how_mode_demo'))) + '</div>') +
      glanceCard(c, limits) + '<section class="card no-print"><div class="row"><span class="chip">' + esc(t('issue')) + ': ' + esc(issueLabel(tr.issue_type)) + '</span><span class="chip ' + urgencyClass + '">' + esc(t('urgency')) + ': ' + esc(t('u_' + tr.urgency)) + '</span></div>' +
      '<p style="margin-top:.8em">' + esc(tr.urgency_reason) + '</p>' + (tr.unknowns.length ? '<h3>' + esc(t('unknowns')) + '</h3>' + list(tr.unknowns) : '') + '</section>' +
      '<section class="card no-print" id="deadline"><h2>' + esc(t('deadline_title')) + '</h2>' + deadline + '</section>' + procedureCard(tr, c.personal_law) + mediationCard(tr) +
      '<h2 class="no-print" id="risks">' + esc(t('risks_title')) + '</h2><div class="no-print">' + risks + '</div>' + memo + saveCard(c) + how + fb +
      '<p class="no-print"><a class="btn" href="/help">' + esc(t('go_help')) + '</a></p>';
  }

  function pageSamples() {
    return '<h1>' + esc(t('samples_title')) + '</h1><p>' + esc(t('samples_intro')) + '</p>' + modeBanner() + sampleGroups().map(function (g) { return '<h2 style="margin-top:1.4em">' + esc(t('g_' + g.id)) + '</h2>' + g.samples.map(sampleCard).join(''); }).join('');
  }
  function sampleGroups() { // in the order of the topics
    var groups = [];
    state.lib.issue_types.forEach(function (it) {
      var list = state.lib.samples.filter(function (s) { return s.issue_type === it.id; }); if (!list.length) return;
      var g = groups.filter(function (x) { return x.id === it.group; })[0]; if (!g) groups.push(g = { id: it.group, samples: [] });
      g.samples = g.samples.concat(list);
    });
    return groups;
  }
  function sampleCard(s) {
      return '<div class="card"><p><span class="chip">' + esc(issueLabel(s.issue_type)) + '</span> <span class="chip grey">' + esc(t('made_up')) + '</span></p><h3>' + esc(L(s, 'title')) + '</h3><p>' + esc(L(s, 'text')) + '</p>' +
        '<details><summary>' + esc(t('view_doc')) + '</summary><div class="inner"><pre class="doc">' + esc(s.document_text) + '</pre></div></details>' +
        '<button class="btn" data-act="sample" data-id="' + esc(s.id) + '">' + esc(t('run_sample')) + '</button></div>';
  }
  /* The Library page lists the laws; the sections of a law are loaded when it is opened. */
  state.openActs = {}; state.actErrors = {}; state.actSections = {};
  function openAct(id) {
    state.openActs[id] = true;
    if (!state.actSections[id]) { fillAct(id); loadAct(id).then(function (list) { state.actSections[id] = list; fillAct(id); }, function () { state.actErrors[id] = true; fillAct(id); }); }
  }
  function fillAct(id) { var el = document.querySelector('[data-law="' + id + '"] .inner'); if (el) el.innerHTML = actBody(id); }
  function actBody(id) {
    var law = state.lib.laws.filter(function (l) { return l.id === id; })[0], list = state.actSections[id];
    var note = law.source_note ? '<p class="small muted">' + esc(law.source_note) + '</p>' : '';
    if (list) return note + list.map(function (e) {
      return '<div class="card flat">' + entryCard(e, '<div style="margin:.6em 0">' + sectionText(e) + '</div>' + (L(e, 'time_limit') ? '<p class="small"><strong>' + esc(t('deadline_title')) + ':</strong> ' + timeLimit(e) + '</p>' : '')) + '</div>';
    }).join('');
    if (state.actErrors[id]) return note + '<div class="banner err" role="alert">' + esc(t('law_load_error')) + '</div><button class="btn small" data-act="retry-act" data-id="' + esc(id) + '">' + esc(t('retry')) + '</button>';
    return note + '<p class="muted" role="status">' + esc(t('law_loading')) + '</p>';
  }
  function pageLibrary() {
    var laws = state.lib.laws, sum = function (key) { return laws.reduce(function (n, l) { return n + l[key]; }, 0); };
    var all = sum('section_count'), checked = sum('verified_count');
    return '<h1>' + esc(t('library_title')) + '</h1><p>' + esc(t('library_intro')) + '</p>' +
      '<p><span class="chip">' + all + ' ' + esc(t('library_count')) + '</span> <span class="chip green">' + esc(t('verified')) + ': ' + checked + '</span> <span class="chip amber">' + esc(t('official_pending')) + ': ' + (all - checked) + '</span></p>' +
      (checked < all ? '<div class="banner demo">' + esc(t('library_unverified_warn')) + '</div>' : '') +
      laws.map(function (l) {
        return '<details class="act" data-law="' + esc(l.id) + '"' + (state.openActs[l.id] ? ' open' : '') + '><summary>' + esc(actName(l)) + ', ' + esc(l.year) + ' <span class="chip grey">' + l.section_count + ' ' + esc(t('library_count')) + '</span> ' + (l.topics || []).map(function (id) { return '<span class="chip">' + esc(issueLabel(id)) + '</span>'; }).join(' ') + '</summary><div class="inner">' +
          (state.openActs[l.id] ? actBody(l.id) : '') + '</div></details>';
      }).join('');
  }
  function officeDirectory() {
    var P = state.lib.procedures; if (!P) return '';
    var withPhone = Object.keys(P.offices).map(function (k) { return P.offices[k]; }).filter(function (o) { return o.phone || o.web; });
    return '<div class="card"><h2>' + esc(t('help_offices')) + '</h2><ul class="offices">' + withPhone.map(function (o) {
      var web = safeUrl(o.web);
      return '<li><strong>' + esc(state.lang === 'bn' ? o.name_bn : o.name_en) + '</strong>' + (o.phone ? ' · <a class="hl-num" href="tel:' + esc(o.phone) + '">' + esc(o.phone) + '</a>' : '') + (web ? ' · <a href="' + esc(web) + '" target="_blank" rel="noopener noreferrer">' + esc(t('website')) + '</a>' : '') + '<div class="small muted">' + esc(o.source) + '</div></li>';
    }).join('') + '</ul></div>';
  }
  function pageHelp() {
    return '<h1>' + esc(t('help_title')) + '</h1><p>' + esc(t('help_intro')) + '</p>' + '<div class="card"><h2>' + esc(t('hl_title')) + '</h2>' + helplineList() + '<p class="small muted" style="margin:0">' + esc(t('hl_note')) + '</p></div>' + [1, 2, 3, 4].map(function (n) {
      return '<div class="card"><p><span class="chip amber">' + esc(t('help_verify')) + '</span></p><h2>' + esc(t('help_' + n)) + '</h2><p style="margin:0">' + esc(t('help_' + n + 'd')) + '</p></div>';
    }).join('') + officeDirectory() + '<div class="card flat"><h2>' + esc(t('help_bring')) + '</h2><p style="margin:0">' + esc(t('help_bring_d')) + '</p></div>';
  }
  function pageStatic(key, titleKey) { return '<h1>' + esc(t(titleKey)) + '</h1><div class="card">' + fill(window.AB_PAGES[key][state.lang] || window.AB_PAGES[key].en) + '</div>'; }
  function pageImpact() {
    var demo = { cases: 128, rating: '4.3 / 5', by: { rent: 52, wages: 41, consumer: 35 } }; // sample numbers, labelled as demo data
    var max = Math.max.apply(null, Object.keys(demo.by).map(function (k) { return demo.by[k]; }));
    var up = state.ratings.filter(function (v) { return v === 1; }).length;
    return '<h1>' + esc(t('impact_title')) + ' <span class="chip amber">' + esc(t('impact_demo')) + '</span></h1><div class="banner demo">' + esc(t('impact_demo_note')) + '</div>' +
      '<div class="grid three"><div class="card"><div class="stat">' + demo.cases + '</div><div class="muted">' + esc(t('impact_cases')) + '</div></div><div class="card"><div class="stat">' + demo.rating + '</div><div class="muted">' + esc(t('impact_rating')) + '</div></div><div class="card"><div class="stat">0</div><div class="muted">' + esc(t('impact_zero')) + '</div></div></div>' +
      '<div class="card"><h2>' + esc(t('impact_by_type')) + '</h2>' + Object.keys(demo.by).map(function (k) { return '<div class="barrow"><span>' + esc(issueLabel(k)) + '</span><span class="bartrack"><span class="barfill" style="display:block;width:' + Math.round(demo.by[k] / max * 100) + '%"></span></span><strong>' + demo.by[k] + '</strong></div>'; }).join('') + '</div>' +
      '<div class="card flat"><h2>' + esc(t('impact_session')) + '</h2><p style="margin:0">' + esc(t('yes')) + ': ' + up + ' · ' + esc(t('no')) + ': ' + (state.ratings.length - up) + '</p></div>';
  }

  function loginForm() {
    var L2 = state.login;
    var err = L2.error ? '<div class="banner err" role="alert">' + esc(L2.error) + '</div>' : '';
    var demo = '<div class="banner demo" role="note">' + esc(t('login_demo')) + '</div>';
    var body = L2.step === 'phone'
      ? '<label for="login-phone">' + esc(t('login_phone')) + '</label><input type="tel" id="login-phone" inputmode="tel" autocomplete="tel" placeholder="01XXXXXXXXX" value="' + esc(L2.phone) + '">' +
        '<p class="small muted" style="margin:.5em 0 1em">' + esc(t('login_phone_hint')) + '</p><button class="btn" data-act="send-code">' + esc(t('login_send')) + '</button>'
      : '<p>' + esc(t('login_code_sent')) + ' <strong>' + esc(maskPhone(L2.phone)) + '</strong></p><p class="banner info">' + esc(t('login_demo_code')) + ' <strong>' + DEMO_CODE + '</strong></p>' +
        '<label for="login-code">' + esc(t('login_code')) + '</label><input type="text" id="login-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="123456">' +
        '<div class="row" style="margin-top:1em"><button class="btn" data-act="check-code">' + esc(t('login_verify')) + '</button><button class="btn ghost" data-act="change-phone">' + esc(t('login_change')) + '</button></div>';
    return demo + err + body;
  }
  function pageLogin() {
    if (state.user) return '<h1>' + esc(t('login_title')) + '</h1><div class="card"><p>' + esc(t('login_signed_in')) + ' <strong>' + esc(maskPhone(state.user.phone)) + '</strong></p><div class="row"><a class="btn" href="/cases">' + esc(t('nav_cases')) + '</a><button class="btn ghost" data-act="signout">' + esc(t('signout')) + '</button></div></div>';
    return '<h1>' + esc(t('login_title')) + '</h1><p>' + esc(t('login_intro')) + '</p><div class="card">' + loginForm() + '</div>' +
      '<div class="card flat"><h2>' + esc(t('login_privacy_t')) + '</h2><p class="small" style="margin:0">' + esc(t('login_privacy')) + '</p></div>';
  }
  /* The screen shown first, before the app: sign in, or continue without signing in. */
  function pageGate() {
    return '<div class="gate">' +
      '<section class="gate-photo" style="background-image:linear-gradient(180deg, rgba(10,67,62,.25) 0%, rgba(10,67,62,.55) 45%, rgba(10,67,62,.92) 100%), url(\'' + GATE_PHOTO.src + '\')" role="img" aria-label="' + esc(t('gate_photo_alt')) + '">' +
        '<div class="gate-brand">' + LOGO + '<div><div class="gate-name">' + esc(t('brand')) + '</div><div class="gate-tag">' + esc(t('tagline')) + '</div></div></div>' +
        '<h1 class="gate-title">' + esc(t('gate_title')) + '</h1><p class="gate-text">' + esc(t('gate_text')) + '</p>' +
        photoCredit() +
      '</section>' +
      '<section class="gate-panel"><div class="row" style="justify-content:flex-end"><button class="btn ghost small" data-act="lang" lang="' + (state.lang === 'bn' ? 'en' : 'bn') + '">' + esc(t('lang_switch')) + '</button></div>' +
        '<h2>' + esc(t('login_title')) + '</h2><p class="muted">' + esc(t('login_intro')) + '</p>' + loginForm() +
        '<div class="gate-or"><span>' + esc(t('gate_or')) + '</span></div>' +
        '<button class="btn ghost gate-guest" data-act="guest">' + esc(t('gate_guest')) + '</button>' +
        '<p class="small muted" style="margin-top:.8em">' + esc(t('gate_guest_note')) + '</p>' +
        '<p class="small muted gate-disclaimer">' + esc(t('disclaimer')) + '</p>' +
      '</section></div>';
  }
  function pageCases() {
    if (!state.user) return '<h1>' + esc(t('nav_cases')) + '</h1><div class="card"><p>' + esc(t('cases_need_login')) + '</p><a class="btn" href="/login">' + esc(t('nav_login')) + '</a></div>';
    var list = savedCases();
    var fmt = function (iso) { try { return new Date(iso).toLocaleString(state.lang === 'bn' ? 'bn-BD' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return iso; } };
    return '<h1>' + esc(t('nav_cases')) + '</h1><p class="muted">' + esc(t('cases_intro')) + ' <strong>' + esc(maskPhone(state.user.phone)) + '</strong></p>' + (state.casesError ? '<div class="banner err" role="alert">' + esc(state.casesError) + '</div>' : '') +
      (list.length ? list.map(function (x) {
        var urg = x.triage ? { low: 'green', medium: 'amber', high: 'red' }[x.triage.urgency] : 'grey';
        return '<div class="card"><p><span class="chip">' + esc(issueLabel(x.triage ? x.triage.issue_type : '')) + '</span> <span class="chip ' + urg + '">' + esc(t('urgency')) + ': ' + esc(t('u_' + (x.triage ? x.triage.urgency : 'medium'))) + '</span></p>' +
          '<p style="margin-bottom:.4em">' + esc(x.memo ? x.memo.summary : '') + '</p><p class="small muted">' + esc(fmt(x.saved_at)) + ' · ' + (x.risks || []).length + ' ' + esc(t('cases_risks')) + '</p>' +
          '<div class="row"><button class="btn small" data-act="open-case" data-id="' + esc(x.id) + '">' + esc(t('cases_open')) + '</button><button class="btn ghost small" data-act="del-case" data-id="' + esc(x.id) + '">' + esc(t('cases_delete')) + '</button></div></div>';
      }).join('') : '<div class="card flat"><p style="margin:0">' + esc(t('cases_empty')) + '</p></div>') +
      '<div class="row" style="margin-top:8px"><a class="btn" href="/case" data-act="new">' + esc(t('start_over')) + '</a>' + (list.length ? '<button class="btn ghost" data-act="del-all">' + esc(t('cases_delete_all')) + '</button>' : '') + '<button class="btn ghost" data-act="signout">' + esc(t('signout')) + '</button></div>';
  }
  function saveCard(c) {
    if (!state.user) return '<section class="card flat no-print"><p style="margin-bottom:.6em">' + esc(t('save_need_login')) + '</p><button class="btn small" data-act="login-to-save">' + esc(t('nav_login')) + '</button></section>';
    if (sensitive(c) && !c.savedId) return '<section class="card flat no-print"><p style="margin-bottom:.6em">' + esc(t('save_sensitive')) + '</p><button class="btn ghost small" data-act="save-case">' + esc(t('save_anyway')) + '</button></section>';
    var msg = c.fromSaved ? t('save_opened') : (c.autoSaved === false ? t('save_failed') : t('save_done'));
    return '<section class="card flat no-print"><p style="margin-bottom:.6em">' + esc(msg) + '</p><div class="row"><button class="btn small" data-act="save-case">' + esc(t('save_changes')) + '</button><a class="btn ghost small" href="/cases">' + esc(t('nav_cases')) + '</a></div></section>';
  }

  /* ---------- render and events ---------- */
  var lastView = null;
  function markEntrance() { // opening animations play for a new page or a new step of a case, not for every redraw
    var view = state.loadError ? 'error' : !state.lib ? 'loading' : !state.user && !state.guest ? 'gate' : route() + (route() === 'case' && state.c ? ':' + state.c.stage : '');
    app.classList.toggle('enter', view !== lastView); lastView = view;
  }
  function render() {
    markEntrance();
    if (mic) endMic(); // the page is about to be redrawn, perhaps in the other language
    document.documentElement.lang = state.lang;
    if (state.loadError) { app.innerHTML = '<div class="wrap" style="padding:40px 16px"><div class="banner err" role="alert"><strong>' + esc(t('error_title')) + '</strong><br>' + esc(state.loadError) + '</div><button class="btn" data-act="reload">' + esc(t('retry')) + '</button></div>'; return; }
    if (!state.lib) { app.innerHTML = '<div class="wrap center" style="padding:60px 16px" role="status">…</div>'; return; }
    if (!state.user && !state.guest) { app.innerHTML = pageGate(); return; }
    var r = route();
    var pages = { '': pageHome, login: pageLogin, cases: pageCases, 'case': pageCase, samples: pageSamples, library: pageLibrary, help: pageHelp, impact: pageImpact, about: function () { return pageStatic('about', 'about_title'); }, partners: function () { return pageStatic('partners', 'partners_title'); } };
    app.innerHTML = shell(pages[r]());
    window.ABAssistant.sync();
  }
  window.ABAssistant.init({ t: t, root: app, lang: function () { return state.lang; }, live: function () { return !!(state.lib && state.lib.live); },
    send: function (input) { return apiAgent('assistant', input).then(function (r) { return r.output; }); } });
  function load() {
    state.loadError = null; render();
    apiLibrary().then(function (lib) { state.lib = lib; render(); }).catch(function (e) { state.loadError = 'Could not reach the AinBondhu server (' + e.message + ').'; render(); });
  }

  app.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-act]'); if (!el) return;
    var act = el.getAttribute('data-act');
    if (act === 'lang') { keepText(); state.lang = state.lang === 'bn' ? 'en' : 'bn'; try { localStorage.setItem('ab_lang', state.lang); } catch (e) { /* ignore */ } render(); }
    else if (act === 'menu') { state.menuOpen = !state.menuOpen; keepText(); render(); }
    else if (act === 'group') { closeGroups(el); el.setAttribute('aria-expanded', String((ev.detail > 0 && hoverGroup === el.parentNode) || el.getAttribute('aria-expanded') !== 'true')); } // a mouse click keeps a menu that hovering opened
    else if (act === 'ask') { // closes the phone menu without redrawing the page, so nothing typed there is lost
      state.menuOpen = false; document.getElementById('menu').classList.remove('open'); document.querySelector('.menu-btn').setAttribute('aria-expanded', 'false');
      window.ABAssistant.toggle();
    }
    else if (act === 'reload') load();
    else if (act === 'new') { ev.preventDefault(); state.c = newCase(null); var focus = el.getAttribute('data-focus'); go('case'); setTimeout(function () { var f = document.getElementById(focus === 'file' ? 'file' : 'case-text'); if (f) f.focus(); }, 30); }
    else if (act === 'sample') { state.c = newCase(sampleById(el.getAttribute('data-id'))); go('case'); window.scrollTo(0, 0); startCase(); }
    else if (act === 'start') startCase();
    else if (act === 'analyse') analyse();
    else if (act === 'personal-law') choosePersonalLaw(el.getAttribute('data-v'));
    else if (act === 'mic') toggleMic();
    else if (act === 'scan') scanDocument();
    else if (act === 'rmfile') { keepText(); state.c.file = null; state.c.document_text = ''; state.c.document_name = ''; state.c.sample_id = null; render(); }
    else if (act === 'jump') { var target = document.getElementById(el.getAttribute('data-to')); if (target) { target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); target.scrollIntoView(); } }
    else if (act === 'print') window.print();
    else if (act === 'copy') { var text = document.getElementById('draft').innerText; var ok = function () { el.textContent = t('copied'); }; if (navigator.clipboard) navigator.clipboard.writeText(text).then(ok, function () {}); }
    else if (act === 'send-code') {
      var phone = normPhone((document.getElementById('login-phone') || {}).value);
      state.login.phone = (document.getElementById('login-phone') || {}).value || '';
      if (!phone) { state.login.error = t('login_bad_phone'); render(); return; }
      sendCode(phone); render(); setTimeout(function () { var f = document.getElementById('login-code'); if (f) f.focus(); }, 30);
    }
    else if (act === 'check-code') {
      if (!checkCode((document.getElementById('login-code') || {}).value)) { state.login.error = t('login_bad_code'); render(); return; }
      state.user = { phone: state.login.phone, since: new Date().toISOString() };
      if (!store.set('ab_user', state.user)) { state.user = null; state.login.error = t('save_failed'); render(); return; }
      state.login = { step: 'phone', phone: '', error: null };
      var hadPending = !!state.pendingSave;
      if (state.pendingSave) { saveCase(state.pendingSave); state.pendingSave = null; }
      if (hadPending || route() === 'login') go('cases'); else render();
    }
    else if (act === 'change-phone') { state.login = { step: 'phone', phone: state.login.phone, error: null }; render(); }
    else if (act === 'signout') { window.ABAssistant.close(); window.ABAssistant.reset(); store.del('ab_user'); state.user = null; setGuest(false); state.login = { step: 'phone', phone: '', error: null }; go(''); }
    else if (act === 'guest') { setGuest(true); render(); window.scrollTo(0, 0); }
    else if (act === 'login-to-save') { var dd = document.getElementById('draft'); if (dd && state.c.memo) state.c.memo.draft_complaint = dd.innerText; state.pendingSave = state.c; go('login'); }
    else if (act === 'save-case') { var ok = saveCase(state.c); state.c.autoSaved = ok; state.c.fromSaved = false; render(); }
    else if (act === 'open-case') openSavedCase(el.getAttribute('data-id'));
    else if (act === 'retry-act') { delete state.actErrors[el.getAttribute('data-id')]; openAct(el.getAttribute('data-id')); }
    else if (act === 'del-case') { var id = el.getAttribute('data-id'); store.set(casesKey(), savedCases().filter(function (x) { return x.id !== id; })); render(); }
    else if (act === 'del-all') { store.del(casesKey()); render(); }
    else if (act === 'rate') { var v = Number(el.getAttribute('data-v')); state.c.rated = v; state.ratings.push(v); if (state.user && state.c.savedId) saveCase(state.c); var d = document.getElementById('draft'); if (d) state.c.memo.draft_complaint = d.innerText; render(); }
  });
  app.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Enter') return;
    if (ev.target.id === 'login-phone') { ev.preventDefault(); var b = document.querySelector('[data-act=send-code]'); if (b) b.click(); }
    if (ev.target.id === 'login-code') { ev.preventDefault(); var b2 = document.querySelector('[data-act=check-code]'); if (b2) b2.click(); }
  });
  app.addEventListener('change', function (ev) { if (ev.target.id === 'file' && ev.target.files[0]) readFile(ev.target.files[0]); });
  app.addEventListener('input', function (ev) { if (ev.target.id === 'case-text' && state.c && state.c.sample_id && ev.target.value.trim() !== (L(sampleById(state.c.sample_id) || {}, 'text') || '').trim() && state.lib.live) state.c.sample_id = null; });
  // The sections of a law are fetched when it is opened on the Library page. "toggle" does not bubble, so listen on the way down.
  app.addEventListener('toggle', function (ev) {
    var id = ev.target.getAttribute && ev.target.getAttribute('data-law'); if (!id) return;
    if (ev.target.open) { if (!state.openActs[id]) openAct(id); } else delete state.openActs[id];
  }, true);
  function onNavigate() { state.menuOpen = false; state.casesError = null; render(); var m = document.getElementById('main'); if (m) m.focus({ preventScroll: true }); window.scrollTo(0, 0); }
  // Links to our own pages change the address without reloading the page.
  document.addEventListener('click', function (ev) {
    if (ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    var a = ev.target.closest && ev.target.closest('a[href^="/"]'); if (!a || a.target) return;
    var path = a.getAttribute('href').replace(/^\/+|\/+$/g, '');
    if (ROUTES.indexOf(path) === -1) return;
    ev.preventDefault();
    if (route() !== path) setRoute(path);
    onNavigate();
  });
  window.addEventListener('popstate', onNavigate);
  // Dropdowns in the header close on a click elsewhere, on Escape, and when the keyboard focus moves on.
  document.addEventListener('click', function (ev) { if (!(ev.target.closest && ev.target.closest('.nav-group'))) closeGroups(); });
  document.addEventListener('pointerover', hoverMenu);
  document.documentElement.addEventListener('pointerleave', hoverMenu);
  document.addEventListener('focusin', function (ev) { var g = ev.target.closest && ev.target.closest('.nav-group'); closeGroups(g && g.querySelector('.nav-top')); });
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape') return;
    var open = document.querySelector('.nav-top[aria-expanded="true"]'); if (open) { closeGroups(); open.focus(); }
  });
  // Old links such as /#case still work: move them to the clean address.
  var oldHash = HASH_ROUTES ? '' : location.hash.replace(/^#\/?/, '').split('?')[0];
  if (oldHash && oldHash !== 'main') { if (oldHash === 'home') oldHash = ''; if (ROUTES.indexOf(oldHash) !== -1) history.replaceState(null, '', '/' + oldHash); }
  load();
})();
