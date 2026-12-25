/* The law library on disk. One small index, and one file of sections per law, read only when needed.
     data/laws/index.json      one record per law
     data/laws/<act id>.json   the sections of that law
     data/search-words/*.json  everyday words mapped to the terms the laws use
   Files are only ever opened for act ids that are listed in the index. */
const fs = require('fs');
const path = require('path');
const { lawApplies } = require('./retrieval');

const DATA = path.join(__dirname, '..', 'data');
const readJson = file => JSON.parse(fs.readFileSync(path.join(DATA, file), 'utf8'));

const laws = readJson('laws/index.json');
const topics = readJson('issue-types.json');
const lawById = new Map(laws.map(l => [l.id, l]));
const cache = new Map();

/** The sections of one law, or null if the id is not in the index. */
function act(id) {
  if (typeof id !== 'string' || !lawById.has(id)) return null;
  if (!cache.has(id)) cache.set(id, readJson('laws/' + id + '.json'));
  return cache.get(id);
}

/** Every section of every law. Reads all files, so use it only where that is really needed. */
function all() {
  return laws.flatMap(l => act(l.id));
}

/** The sections to search for a topic. Without a known topic, the whole library is searched.
    In the files `core` lists the topics a section is always offered for; here it is true or false for this topic.
    personalLaw is the religious or civil law the user chose, for topics where that matters. */
function forTopic(topicId, personalLaw) {
  /* "general": a question outside the topics. Every law is searched except the religion-specific family laws, which
     are only used after the user has chosen their personal law in the family or inheritance topics. No core sections. */
  if (topicId === 'general') {
    const limited = new Set(topics.filter(t => t.personal_laws).flatMap(t => Object.values(t.personal_laws).flat()));
    return laws.filter(l => !limited.has(l.id)).flatMap(l => act(l.id) || []).map(e => Object.assign({}, e, { core: false }));
  }
  const topic = topics.find(t => t.id === topicId);
  return topic ? topic.laws.filter(id => lawApplies(topic, id, personalLaw)).flatMap(id => act(id) || []).map(e => Object.assign({}, e, { core: e.core.includes(topicId) })) : all();
}

/** Section ids look like "prca-1991-s10": the law's code, then "-s", then the section. */
function lawOfSection(sectionId) {
  const id = String(sectionId || '');
  return laws.find(l => id.startsWith(l.code + '-s')) || null;
}

/** The sections with these ids, reading only the laws they belong to. Unknown ids are left out. */
function byIds(ids) {
  const wanted = new Set(ids);
  const lawIds = new Set([...wanted].map(lawOfSection).filter(Boolean).map(l => l.id));
  return [...lawIds].flatMap(id => act(id).filter(s => wanted.has(s.id)));
}

function searchWords() {
  return fs.readdirSync(path.join(DATA, 'search-words')).filter(f => f.endsWith('.json')).sort().map(f => readJson('search-words/' + f));
}

const sectionCount = () => laws.reduce((n, l) => n + l.section_count, 0);

module.exports = { laws, topics, act, all, forTopic, byIds, lawOfSection, searchWords, sectionCount };
