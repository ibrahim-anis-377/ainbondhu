/* Where to go next for each topic (data/procedures.json). Each step names the law sections it comes from; this file
   attaches the act name, section number and source link of those sections so the page can show them. */
const store = require('./store');
const data = require('../data/procedures.json');

function sectionRef(id) {
  const e = store.byIds([id])[0];
  return e ? { id: e.id, act_name: e.act_name, act_name_bn: e.act_name_bn, year: e.year, section: e.section, unit: e.unit, heading: e.heading, lang: e.lang, source_url: e.source_url } : null;
}

/* All topics, with section details filled in. Used by /api/library. */
function all() {
  const offices = {};
  Object.keys(data.offices).forEach(k => { offices[k] = Object.assign({ id: k }, data.offices[k], { sections: (data.offices[k].sections || []).map(sectionRef).filter(Boolean) }); });
  const topics = {};
  Object.keys(data.topics).forEach(k => {
    const t = data.topics[k];
    topics[k] = { offices: t.offices, steps: t.steps.map(s => Object.assign({}, s, { sections: (s.sections || []).map(sectionRef).filter(Boolean) })) };
  });
  return { checked: data.checked, offices, topics };
}

/* The steps for one topic as plain text, for the Memo agent. Personal-law steps are kept only for that personal law. */
function forPrompt(topic, lang, personalLaw) {
  const t = data.topics[topic];
  if (!t) return '';
  const steps = t.steps.filter(s => !s.personal_law || s.personal_law === personalLaw);
  const offices = t.offices.map(k => data.offices[k]).filter(Boolean);
  const pick = o => (lang === 'bn' ? o.bn || o.name_bn : o.en || o.name_en);
  // Section ids are left out: the page shows each step's law itself, and the AI must not copy internal ids.
  return steps.map(s => '- ' + pick(s)).join('\n') +
    '\nOFFICES: ' + offices.map(o => pick(o) + (o.phone ? ' (' + o.phone + ')' : '')).join('; ');
}

module.exports = { all, forPrompt, data };
