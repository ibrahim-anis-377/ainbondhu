/* Browser security headers. Vercel sends the same ones from vercel.json; server.js uses this file for local runs.
   They stop other sites from framing the app or running their scripts in it, and stop the page address leaking to links. */
const headers = require('../vercel.json').headers[0].headers;
module.exports = function setSecurityHeaders(res) { headers.forEach(h => res.setHeader(h.key, h.value)); };
