/* Builds dist/preview.html: one self-contained file that runs the app without a server.
   AI steps show the prepared sample output; Retrieval and Verifier run for real in the browser. */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const inline = code => code.replace(/<\/(script)/gi, '<\\/$1');

const store = require('../lib/store');

// Only a few topics and the laws they need, so the file stays small however large the library grows.
const PREVIEW = ['rent', 'wages', 'job_loss', 'maternity', 'work_injury', 'consumer', 'legal_aid'];
const samples = JSON.parse(read('data/samples.json')).filter(s => PREVIEW.includes(s.issue_type));
const topics = store.topics.filter(t => samples.some(s => s.issue_type === t.id));
const laws = store.laws.filter(l => topics.some(t => t.laws.includes(l.id) || (t.pre_case_mediation || []).some(id => store.lawOfSection(id) === l)));
const acts = {}; laws.forEach(l => { acts[l.id] = store.act(l.id); });
// Where-to-go steps for the same topics (only the sections of the included laws are linked).
const allSteps = require('../lib/procedures').all();
const procedures = { checked: allSteps.checked, offices: allSteps.offices, topics: {} };
topics.forEach(t => { if (allSteps.topics[t.id]) procedures.topics[t.id] = allSteps.topics[t.id]; });
const offline = { laws, acts, issue_types: topics, samples, procedures };
let html = read('public/index.html');
html = html.replace('<link rel="stylesheet" href="/styles.css">', () => '<style>\n' + read('public/styles.css').replace('/law-pattern.svg', () => 'data:image/svg+xml;base64,' + Buffer.from(read('public/law-pattern.svg')).toString('base64')) + '</style>');
html = html.replace('<script src="/i18n.js"></script>', () =>
  '<script>window.AB_OFFLINE = ' + inline(JSON.stringify(offline)) + '; window.AB_WORDS = ' + inline(JSON.stringify(store.searchWords())) + ';</script>\n' +
  '<script>\n' + inline(read('lib/retrieval.js')) + '</script>\n<script>\n' + inline(read('lib/verifier.js')) + '</script>\n' +
  '<script>\n' + inline(read('public/i18n.js')) + '</script>');
html = html.replace('<script src="/privacy.js"></script>', () => '<script>\n' + inline(read('public/privacy.js')) + '</script>');
html = html.replace('<script src="/scanner.js"></script>', () => '<script>\n' + inline(read('public/scanner.js')) + '</script>');
html = html.replace('<script src="/assistant.js"></script>', () => '<script>\n' + inline(read('public/assistant.js')) + '</script>');
html = html.replace('<script src="/app.js"></script>',() => '<script>\n' + inline(read('public/app.js')) + '</script>');
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/preview.html'), html);
console.log('Wrote dist/preview.html (' + Math.round(html.length / 1024) + ' KB)');
