/* Camera scanner: live camera view, several photos, joined into one document in the browser.
   One photo is returned as a JPEG, several as a PDF with one photo per page. Nothing is uploaded from here. */
(function (root) {
  'use strict';
  var MAX_PAGES = 10;
  var SIZES = [[1800, 0.82], [1600, 0.72], [1400, 0.62], [1200, 0.52], [1000, 0.45]]; // longest side, JPEG quality

  /* Joins JPEG photos into a PDF. photos: [{ bytes: Uint8Array, width, height }] */
  function buildPdf(photos) {
    var encoder = new TextEncoder(); var parts = []; var length = 0; var offsets = [];
    function add(x) { var b = typeof x === 'string' ? encoder.encode(x) : x; parts.push(b); length += b.length; }
    function object(id, head, stream) {
      offsets[id] = length;
      add(id + ' 0 obj\n' + head + '\n');
      if (stream) { add('stream\n'); add(stream); add('\nendstream\n'); }
      add('endobj\n');
    }
    add('%PDF-1.4\n');
    object(1, '<< /Type /Catalog /Pages 2 0 R >>');
    object(2, '<< /Type /Pages /Count ' + photos.length + ' /Kids [' + photos.map(function (p, i) { return (3 + i * 3) + ' 0 R'; }).join(' ') + '] >>');
    photos.forEach(function (p, i) {
      var id = 3 + i * 3; var w = 595; var h = Math.round(595 * p.height / p.width); // A4 width, height from the photo
      var draw = encoder.encode('q ' + w + ' 0 0 ' + h + ' 0 0 cm /Photo Do Q');
      object(id, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + w + ' ' + h + '] /Resources << /XObject << /Photo ' + (id + 1) + ' 0 R >> >> /Contents ' + (id + 2) + ' 0 R >>');
      object(id + 1, '<< /Type /XObject /Subtype /Image /Width ' + p.width + ' /Height ' + p.height + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + p.bytes.length + ' >>', p.bytes);
      object(id + 2, '<< /Length ' + draw.length + ' >>', draw);
    });
    var start = length;
    add('xref\n0 ' + offsets.length + '\n0000000000 65535 f \n');
    for (var i = 1; i < offsets.length; i++) add(('000000000' + offsets[i]).slice(-10) + ' 00000 n \n');
    add('trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R >>\nstartxref\n' + start + '\n%%EOF\n');
    var out = new Uint8Array(length); var at = 0;
    parts.forEach(function (b) { out.set(b, at); at += b.length; });
    return out;
  }
  if (typeof module !== 'undefined' && module.exports) { module.exports = { buildPdf: buildPdf }; return; }

  /* Draws a video frame or image at most `side` pixels long and returns a JPEG. */
  function toJpeg(source, width, height, side, quality) {
    var scale = Math.min(1, side / Math.max(width, height));
    var canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale)); canvas.height = Math.max(1, Math.round(height * scale));
    canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (blob) { if (blob) resolve({ blob: blob, width: canvas.width, height: canvas.height }); else reject(new Error('no image')); }, 'image/jpeg', quality);
    });
  }
  function loadImage(blob) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(blob); var img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('not an image')); };
      img.src = url;
    });
  }
  function toBase64(blob) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader(); reader.onerror = reject;
      reader.onload = function () { resolve(String(reader.result).split(',')[1] || ''); };
      reader.readAsDataURL(blob);
    });
  }
  function totalSize(photos) { return photos.reduce(function (sum, p) { return sum + p.blob.size; }, 0); }
  /* Makes the photos smaller, step by step, until together they fit. */
  function fit(pages, maxBytes) {
    var limit = maxBytes - 20000; // room for the PDF structure
    function attempt(photos, step) {
      if (totalSize(photos) <= limit) return Promise.resolve(photos);
      if (step >= SIZES.length) return Promise.reject(new Error('too big'));
      return pages.reduce(function (chain, p) { // one at a time, to save memory on phones
        return chain.then(function (done) { return loadImage(p.blob).then(function (img) { return toJpeg(img, img.naturalWidth, img.naturalHeight, SIZES[step][0], SIZES[step][1]); }).then(function (x) { return done.concat(x); }); });
      }, Promise.resolve([])).then(function (smaller) { return attempt(smaller, step + 1); });
    }
    return attempt(pages, 1);
  }

  /* options: t(key) -> text, num(n) -> number in the page language, maxBytes, onDone({ mime, data, pages }).
     With onPhoto(blob) in place of onDone, the first photo is handed over at once (used by the AI helper). */
  function open(options) {
    var t = options.t, num = options.num, single = !!options.onPhoto, hint = single ? 'chat_camera_hint' : 'scan_hint';
    if (document.getElementById('scanner')) return;
    var pages = []; var stream = null; var cameras = []; var cameraId = null; var busy = false; var closed = false; var askedToDiscard = false; var request = 0;

    var dialog = document.createElement('dialog'); dialog.id = 'scanner'; dialog.setAttribute('aria-labelledby', 'scan-title');
    dialog.innerHTML = '<div class="scan-head"><h2 id="scan-title"></h2><button type="button" class="btn ghost small" id="scan-close"></button></div>' +
      '<div class="scan-view"><video id="scan-video" playsinline muted autoplay></video><div class="scan-flash" id="scan-flash"></div></div>' +
      '<p id="scan-status" class="small" role="status"></p><ol id="scan-pages"></ol>' +
      '<div class="scan-actions"><button type="button" class="btn ghost small" id="scan-switch" hidden></button><button type="button" class="btn ghost small" id="scan-retry" hidden></button>' +
      '<label class="btn ghost small" id="scan-add" for="scan-files" hidden></label><input type="file" id="scan-files" accept="image/*" multiple>' +
      '<button type="button" class="btn ghost" id="scan-take" disabled></button><button type="button" class="btn" id="scan-done" disabled></button></div>';
    document.body.appendChild(dialog);
    function $(id) { return dialog.querySelector('#scan-' + id); }
    var video = $('video');
    $('title').textContent = t('scan_title'); $('close').textContent = t('scan_close'); $('take').textContent = t('scan_take');
    $('switch').textContent = t('scan_switch'); $('retry').textContent = t('retry'); $('add').textContent = t('scan_add');
    video.setAttribute('aria-label', t('scan_title'));
    if (single) { $('title').textContent = t('chat_camera_title'); $('done').hidden = true; $('take').classList.remove('ghost'); $('files').multiple = false; }

    function say(text, isError) { $('status').textContent = text; $('status').className = 'small ' + (isError ? 'mic-error' : 'muted'); }
    function full() { return pages.length >= MAX_PAGES; }
    function refresh() {
      $('take').disabled = busy || !stream || !video.videoWidth || full();
      $('done').disabled = busy || !pages.length;
      $('done').textContent = pages.length ? t('scan_use') + ' (' + num(pages.length) + ')' : t('scan_use');
    }
    function drawPages() {
      var list = $('pages'); list.textContent = '';
      pages.forEach(function (p, i) {
        var li = document.createElement('li'); var img = document.createElement('img'); var button = document.createElement('button');
        img.src = p.url; img.alt = t('scan_page') + ' ' + num(i + 1);
        button.type = 'button'; button.textContent = '×'; button.setAttribute('aria-label', t('scan_remove') + ' ' + num(i + 1));
        button.onclick = function () { if (busy) return; URL.revokeObjectURL(p.url); pages.splice(pages.indexOf(p), 1); drawPages(); say(t(hint)); $('take').focus(); };
        li.appendChild(img); li.appendChild(button); list.appendChild(li);
      });
      list.scrollLeft = list.scrollWidth; refresh();
    }
    function addPage(photo) { photo.url = URL.createObjectURL(photo.blob); pages.push(photo); askedToDiscard = false; }
    function stopCamera() { if (stream) stream.getTracks().forEach(function (track) { track.onended = null; track.stop(); }); stream = null; video.srcObject = null; }
    function cameraFailed(key) { stopCamera(); say(t(key), true); $('retry').hidden = key === 'scan_unsupported'; $('add').hidden = false; refresh(); }

    function startCamera() {
      stopCamera(); $('retry').hidden = true; refresh();
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return cameraFailed('scan_unsupported');
      var mine = ++request; say(t('scan_starting'));
      var wanted = { width: { ideal: 2560 }, height: { ideal: 1440 } };
      if (cameraId) wanted.deviceId = { exact: cameraId }; else wanted.facingMode = { ideal: 'environment' }; // the back camera on phones
      navigator.mediaDevices.getUserMedia({ video: wanted, audio: false }).then(function (s) {
        if (closed || mine !== request) { s.getTracks().forEach(function (track) { track.stop(); }); return; }
        stream = s; video.srcObject = s; $('add').hidden = true;
        var track = s.getVideoTracks()[0];
        track.onended = function () { cameraFailed('scan_failed'); }; // unplugged, or taken by another app
        cameraId = (track.getSettings && track.getSettings().deviceId) || cameraId;
        var playing = video.play(); if (playing) playing.catch(function () { /* autoplay continues */ });
        say(t(hint)); refresh();
        return navigator.mediaDevices.enumerateDevices().then(function (all) { // names and ids are only given after permission
          cameras = all.filter(function (d) { return d.kind === 'videoinput'; }); $('switch').hidden = cameras.length < 2;
        }).catch(function () { /* the switch button stays hidden */ });
      }).catch(function (e) {
        if (closed || mine !== request) return;
        cameraId = null;
        cameraFailed(e.name === 'NotAllowedError' || e.name === 'SecurityError' ? 'scan_denied' : e.name === 'NotFoundError' ? 'scan_none' : 'scan_failed');
      });
    }
    function close() {
      if (closed) return; closed = true; stopCamera();
      pages.forEach(function (p) { URL.revokeObjectURL(p.url); });
      window.removeEventListener('popstate', close); if (dialog.open) dialog.close(); dialog.remove();
    }
    function finish(photo) { close(); options.onPhoto(photo.blob); }
    function askToClose() { // photos are only lost after a second press
      if (pages.length && !askedToDiscard) { askedToDiscard = true; say(t('scan_discard'), true); } else close();
    }

    video.onloadedmetadata = refresh; video.onresize = refresh;
    dialog.addEventListener('cancel', function (ev) { if (ev.target !== dialog) return; ev.preventDefault(); askToClose(); }); // Escape, or Back on Android
    dialog.addEventListener('close', close);
    window.addEventListener('popstate', close);
    $('close').onclick = askToClose; $('retry').onclick = startCamera;
    $('switch').onclick = function () {
      var at = cameras.map(function (d) { return d.deviceId; }).indexOf(cameraId);
      cameraId = cameras[(at + 1) % cameras.length].deviceId; startCamera();
    };
    $('take').onclick = function () {
      if (busy || full() || !video.videoWidth) return;
      busy = true; refresh();
      $('flash').classList.remove('on'); void $('flash').offsetWidth; $('flash').classList.add('on');
      toJpeg(video, video.videoWidth, video.videoHeight, SIZES[0][0], SIZES[0][1]).then(function (photo) {
        if (closed) return; if (single) return finish(photo); addPage(photo);
        say(full() ? t('scan_full') : t('scan_page') + ' ' + num(pages.length) + ' ' + t('scan_taken'));
      }, function () { say(t('scan_failed'), true); }).then(function () { busy = false; if (!closed) { drawPages(); (full() ? $('done') : $('take')).focus(); } });
    };
    $('files').onchange = function () { // used when the live camera is not available
      var files = Array.prototype.slice.call(this.files, 0, MAX_PAGES - pages.length); var bad = false; this.value = '';
      busy = true; refresh();
      files.reduce(function (chain, f) {
        return chain.then(function () { return loadImage(f); }).then(function (img) { return toJpeg(img, img.naturalWidth, img.naturalHeight, SIZES[0][0], SIZES[0][1]); }).then(function (p) { if (closed) return; if (single) finish(p); else addPage(p); }).catch(function () { bad = true; });
      }, Promise.resolve()).then(function () { busy = false; if (!closed) { say(bad ? t('file_type') : full() ? t('scan_full') : '', bad); drawPages(); } });
    };
    $('done').onclick = function () {
      if (busy || !pages.length) return;
      busy = true; refresh(); say(t('scan_joining'));
      fit(pages, options.maxBytes).then(function (photos) {
        if (photos.length === 1) return photos[0].blob;
        return Promise.all(photos.map(function (p) { return p.blob.arrayBuffer().then(function (b) { return { bytes: new Uint8Array(b), width: p.width, height: p.height }; }); }))
          .then(function (list) { return new Blob([buildPdf(list)], { type: 'application/pdf' }); });
      }).then(function (blob) {
        return toBase64(blob).then(function (data) { if (closed) return; var count = pages.length; close(); options.onDone({ mime: blob.type, data: data, pages: count }); });
      }).catch(function () { busy = false; if (!closed) { say(t('scan_too_big'), true); refresh(); } });
    };

    dialog.showModal(); drawPages(); startCamera();
  }
  root.ABScanner = { open: open, buildPdf: buildPdf };
})(typeof window !== 'undefined' ? window : globalThis);
