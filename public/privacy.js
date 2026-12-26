/* AinBondhu privacy helpers, loaded before app.js.
   National ID, phone, bank account and passport numbers are replaced before any text leaves the phone. The AI does
   not need them to explain the law, and they are what makes a leaked document dangerous. */
(function (root) {
  var HIDDEN = '[number hidden]';
  function hideIds(text) {
    if (typeof text !== 'string') return text;
    var ascii = function (x) { return x.replace(/[০-৯]/g, function (d) { return '০১২৩৪৫৬৭৮৯'.indexOf(d); }); };
    return text
      .replace(/(?:\+?(?:88|৮৮)[\s-]?)?(?:0|০)[\s-]?(?:1|১)[3-9৩-৯](?:[\s-]?[0-9০-৯]){8}(?![0-9০-৯])/g, HIDDEN)          // mobile numbers
      .replace(/\b[A-Z]{1,2}[0-9]{7,8}\b/g, HIDDEN)                                                         // passport numbers
      .replace(/[0-9০-৯](?:[\s-]?[0-9০-৯]){9,19}/g, function (m) { return ascii(m).replace(/\D/g, '').length >= 10 ? HIDDEN : m; }); // NID (10, 13, 17 digits), bank and card numbers
  }
  function hideIdsDeep(v, key) {
    if (key === 'data' || key === 'retrieved_ids' || key === 'sample_id') return v; // the file itself, and our own ids
    if (typeof v === 'string') return hideIds(v);
    if (Array.isArray(v)) return v.map(function (x) { return hideIdsDeep(x); });
    if (v && typeof v === 'object') { var o = {}; Object.keys(v).forEach(function (k) { o[k] = hideIdsDeep(v[k], k); }); return o; }
    return v;
  }
  var api = { hideIds: hideIds, hideIdsDeep: hideIdsDeep, HIDDEN: HIDDEN };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AB_privacy = api;
})(typeof window !== 'undefined' ? window : this);
