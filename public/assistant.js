/* The AI helper: a small chat panel opened from the header. It answers in a sentence or two, suggests what to do next
   and describes pictures. The chat is kept in memory only and disappears when the page is reloaded.
   Without live AI it answers a few questions about using the site from prepared text. */
(function (root) {
  'use strict';
  var KEEP = 8; // earlier messages sent along, so that follow-up questions make sense
  var MAX_SIDE = 1280;

  /* Prepared answers for demo mode. The first match wins. */
  var FAQ = [
    { key: 'danger', page: 'help', danger: true, re: /danger|emergency|threat|beat(?:s|ing|en)?\b|\bhit(?:s|ting)?\b|violen|rape|kidnap|suicid|বিপদ|জরুরি|হুমকি|মারধর|মারে|মারছে|নির্যাতন|ধর্ষণ|অপহরণ|আত্মহত্যা/i },
    { key: 'doc', page: 'case', re: /document|upload|\bscan|camera|\bpdf\b|photo|picture|image|agreement|ডকুমেন্ট|আপলোড|স্ক্যান|ক্যামেরা|ছবি|চুক্তিপত্র/i },
    { key: 'lang', page: null, re: /language|bangla|bengali|english|ভাষা|বাংলা|ইংরেজি/i },
    { key: 'cost', page: null, re: /\bfree\b|\bcost|price|\bpay to\b|\bfee\b|ফ্রি|খরচ|টাকা লাগ|বিনামূল্যে/i },
    { key: 'save', page: 'login', re: /\bsave|sign ?in|log ?in|account|my cases|সেভ|সংরক্ষণ|সাইন|লগ ?ইন|অ্যাকাউন্ট/i },
    { key: 'help', page: 'help', re: /helpline|lawyer|legal aid|\bcall\b|phone number|হেল্পলাইন|উকিল|আইনজীবী|আইনি সহায়তা/i },
    { key: 'law', page: 'library', re: /\blaws?\b|\bact\b|section|statute|library|আইন|ধারা|লাইব্রেরি/i },
    { key: 'start', page: 'case', re: /\bstart|how (?:do|does|can|to)|\buse\b|problem|\bcase\b|sample|কীভাবে|কিভাবে|শুরু|সমস্যা|কেস|নমুনা|kivabe|kibhabe/i },
    { key: 'hello', page: null, re: /^\s*(?:hi|hello|hey|salam|assalam|good (?:morning|evening|afternoon)|হাই|হ্যালো|সালাম|আসসালাম)/i }
  ];
  function prepared(text, hasImage) {
    if (hasImage) return { key: 'image', page: 'case', danger: false };
    var plain = String(text || '').normalize('NFC');
    var hit = FAQ.filter(function (f) { return new RegExp(f.re.source.normalize('NFC'), 'i').test(plain); })[0];
    return hit ? { key: hit.key, page: hit.page, danger: !!hit.danger } : { key: 'other', page: 'case', danger: false };
  }
  if (typeof module !== 'undefined' && module.exports) { module.exports = { prepared: prepared }; return; }

  var PAGE_NAMES = { 'case': 'case_title', samples: 'nav_samples', help: 'nav_help', library: 'nav_library', about: 'nav_about_app', login: 'nav_login', cases: 'nav_cases' };
  var app, panel, log, input, fileInput, preview, opener;
  var messages = [], picture = null, busy = false, chat = 0; // chat: goes up when the chat is cleared, so late answers are dropped

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function button(cls, text, onClick) { var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', onClick); return b; }
  function narrow() { return window.matchMedia('(max-width: 699px)').matches; }
  function isOpen() { return !!panel && !panel.hidden; }

  function build() {
    panel = el('section'); panel.id = 'assistant'; panel.hidden = true;
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-labelledby', 'chat-title');
    panel.innerHTML = '<div class="chat-head"><h2 id="chat-title"></h2><button type="button" class="btn ghost small" id="chat-new"></button><button type="button" class="btn ghost small" id="chat-close"></button></div>' +
      '<div id="chat-log" role="log" tabindex="0"></div><div id="chat-preview" hidden></div>' +
      '<form id="chat-form"><button type="button" id="chat-cam" class="chat-icon"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M5 12h7l3-5h10l3 5h7v20H5zM20 15a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13"/></svg></button>' +
      '<button type="button" id="chat-pic" class="chat-icon"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M5 7h30v26H5zM5 28l9-9l7 7l5-5l9 8M27 12.5a2 2 0 1 0 0 4a2 2 0 1 0 0-4"/></svg></button>' +
      '<textarea id="chat-text" rows="1" maxlength="1000"></textarea>' +
      '<button type="submit" id="chat-send" class="chat-icon go"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M7 20h25M22 10l10 10l-10 10"/></svg></button>' +
      '<input type="file" id="chat-file" accept="image/*" hidden></form><p id="chat-note"></p>';
    document.body.appendChild(panel);
    var get = function (id) { return document.getElementById(id); };
    log = get('chat-log'); input = get('chat-text'); fileInput = get('chat-file'); preview = get('chat-preview');
    get('chat-close').addEventListener('click', close);
    get('chat-new').addEventListener('click', function () { reset(); input.focus(); });
    get('chat-cam').addEventListener('click', function () { root.ABScanner.open({ t: app.t, num: String, onPhoto: addPicture }); });
    get('chat-pic').addEventListener('click', function () { fileInput.click(); });
    fileInput.addEventListener('change', function () { var f = fileInput.files[0]; fileInput.value = ''; if (f) addPicture(f); });
    get('chat-form').addEventListener('submit', function (ev) { ev.preventDefault(); send(input.value); });
    input.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); send(input.value); } });
    input.addEventListener('input', grow);
    input.addEventListener('paste', function (ev) {
      var f = [].filter.call((ev.clipboardData || {}).files || [], function (x) { return /^image\//.test(x.type); })[0];
      if (f) { ev.preventDefault(); addPicture(f); }
    });
    panel.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { ev.stopPropagation(); close(); } });
    panel.addEventListener('click', function (ev) { if (ev.target.closest('a[href^="/"]') && narrow()) close(); });
    window.addEventListener('resize', function () { app.root.inert = isOpen() && narrow(); });
  }
  function grow() { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight + 3, 120) + 'px'; }

  /* Pictures are made smaller in the browser before they are sent. */
  function addPicture(file) {
    var mine = chat, url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      var scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height)), canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale)); canvas.height = Math.max(1, Math.round(img.height * scale));
      var g = canvas.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, canvas.width, canvas.height); g.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      if (mine !== chat) return;
      picture = canvas.toDataURL('image/jpeg', 0.8); drawPreview(); input.focus();
    };
    img.onerror = function () { URL.revokeObjectURL(url); if (mine !== chat) return; messages.push({ who: 'ai', key: 'chat_bad_picture', error: true }); draw(); };
    img.src = url;
  }
  function drawPreview() {
    preview.textContent = ''; preview.hidden = !picture;
    if (!picture) return;
    var img = el('img'); img.src = picture; img.alt = app.t('chat_your_picture');
    preview.appendChild(img);
    preview.appendChild(button('btn ghost small', app.t('remove'), function () { picture = null; drawPreview(); input.focus(); }));
  }

  function send(text) {
    text = String(text || '').trim();
    if (busy || (!text && !picture)) return;
    var mine = chat, sent = picture;
    var history = messages.filter(function (m) { return !m.error; }).slice(-KEEP).map(function (m) { return { role: m.who === 'me' ? 'user' : 'helper', text: ((m.image ? '[picture] ' : '') + textOf(m)).trim() }; });
    messages.push({ who: 'me', text: text, image: sent });
    input.value = ''; grow(); picture = null; drawPreview(); busy = true; draw();
    var answer = app.live() ? app.send({ lang: app.lang(), text: text, history: history, file: sent ? { mime: 'image/jpeg', data: sent.split(',')[1] } : undefined })
      : new Promise(function (resolve) { setTimeout(function () { var p = prepared(text, !!sent); resolve({ key: 'chat_a_' + p.key, page: p.page, danger: p.danger, starters: true }); }, 350); });
    answer.then(function (a) {
      if (mine !== chat) return;
      messages.push({ who: 'ai', key: a.key, text: [a.description, a.reply].filter(Boolean).join('\n'), page: a.page, danger: a.danger, suggestions: a.suggestions, starters: a.starters });
    }, function (err) {
      if (mine === chat) messages.push({ who: 'ai', error: true, text: err.message, retry: { text: text, image: sent } });
    }).then(function () { if (mine === chat) { busy = false; draw(); } });
  }
  function textOf(m) { return m.key ? app.t(m.key) : m.text; }
  function starters() { return ['chat_s_start', 'chat_s_doc', 'chat_s_help', 'chat_s_law'].map(function (k) { return app.t(k); }); }

  function draw() {
    log.textContent = '';
    [{ who: 'ai', key: app.live() ? 'chat_hello' : 'chat_hello_demo', starters: true }].concat(messages).forEach(function (m, i, all) {
      var last = i === all.length - 1 && !busy;
      var box = el('div', 'msg ' + m.who + (m.error ? ' error' : ''));
      if (m.image) { var img = el('img'); img.src = m.image; img.alt = app.t('chat_your_picture'); box.appendChild(img); }
      if (textOf(m)) box.appendChild(el('p', null, textOf(m)));
      if (m.danger) {
        var d = el('p', 'chat-danger', app.t('danger_title') + ' ');
        ['999', '109'].forEach(function (n) { var a = el('a', 'btn small', n); a.href = 'tel:' + n; d.appendChild(a); });
        box.appendChild(d);
      }
      if (PAGE_NAMES[m.page]) { var link = el('a', 'chat-link', app.t(PAGE_NAMES[m.page]) + ' →'); link.href = '/' + m.page; box.appendChild(link); }
      log.appendChild(box);
      if (last && m.retry) log.appendChild(button('btn ghost small', app.t('retry'), function () { messages.splice(-2); picture = m.retry.image; send(m.retry.text); }));
      var chips = last ? (m.starters ? starters() : m.suggestions || []) : [];
      if (chips.length) {
        var row = el('div', 'chat-chips'); row.setAttribute('role', 'group'); row.setAttribute('aria-label', app.t('chat_suggestions'));
        chips.forEach(function (c) { row.appendChild(button('chat-chip', c, function () { send(c); input.focus(); })); });
        log.appendChild(row);
      }
    });
    if (busy) { var wait = el('div', 'msg ai wait'); wait.appendChild(el('span', 'chat-dots')); wait.firstChild.innerHTML = '<i></i><i></i><i></i>'; wait.appendChild(el('span', 'chat-sr', app.t('chat_thinking'))); log.appendChild(wait); }
    document.getElementById('chat-send').disabled = busy;
    log.scrollTop = log.scrollHeight;
  }
  /* Called after every redraw of the page: the language, live AI or the header button may have changed. */
  function sync() {
    if (!panel) return;
    var set = function (id, key) { document.getElementById(id).textContent = app.t(key); };
    set('chat-title', 'chat_title'); set('chat-new', 'chat_new'); set('chat-close', 'scan_close'); set('chat-note', 'chat_note');
    input.placeholder = app.t('chat_placeholder'); input.setAttribute('aria-label', app.t('chat_placeholder'));
    log.setAttribute('aria-label', app.t('chat_title'));
    [['chat-cam', 'chat_camera'], ['chat-pic', 'chat_picture'], ['chat-send', 'chat_send']].forEach(function (x) { var b = document.getElementById(x[0]); b.title = app.t(x[1]); b.setAttribute('aria-label', b.title); });
    drawPreview(); draw(); mark();
  }
  function mark() { document.querySelectorAll('.nav-ai').forEach(function (b) { b.setAttribute('aria-expanded', String(isOpen())); }); }
  function open(from) { if (!panel) build(); opener = from; panel.hidden = false; app.root.inert = narrow(); sync(); input.focus(); }
  function close() {
    if (!isOpen()) return;
    panel.hidden = true; app.root.inert = false; mark();
    var back = [].filter.call(document.querySelectorAll('.nav-ai, .menu-btn'), function (b) { return b.offsetParent; })[0]; // the header may have been redrawn since
    if (back) back.focus();
  }
  function reset() { chat++; messages = []; picture = null; busy = false; if (panel) { input.value = ''; grow(); drawPreview(); draw(); } }

  root.ABAssistant = {
    /** app: { t(key), lang(), live(), send(input) -> Promise of the answer, root: the page element } */
    init: function (a) { app = a; },
    toggle: function (from) { if (isOpen()) close(); else open(from); },
    close: close, reset: reset, sync: sync, isOpen: isOpen
  };
})(typeof window !== 'undefined' ? window : globalThis);
