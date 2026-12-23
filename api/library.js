/* GET /api/library           ->  list of laws, issue types, sample cases, and whether live AI is on
   GET /api/library?act=748   ->  the sections of one law */
const { library, lawText } = require('../lib/agents');

module.exports = function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const act = new URL(req.url, 'http://localhost').searchParams.get('act');
  if (act === null) return res.status(200).json(library());
  const law = lawText(act); // only ids listed in the library index are accepted
  if (!law) return res.status(404).json({ ok: false, error: 'This law is not in the library.' });
  return res.status(200).json(law);
};
