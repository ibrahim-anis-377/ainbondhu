/* The camera scanner joins photos into a PDF in the browser. These tests check the file it writes. */
const test = require('node:test');
const assert = require('node:assert');
const { buildPdf } = require('../public/scanner');

const photo = (n, width, height) => ({ bytes: Uint8Array.from([0xff, 0xd8, n, 0x0a, 0x00, 0xff, 0xd9]), width, height });

test('each photo becomes one page, in order, with its bytes unchanged', () => {
  const pdf = Buffer.from(buildPdf([photo(1, 1000, 1500), photo(2, 1500, 1000), photo(3, 10, 10)])).toString('latin1');
  assert.match(pdf, /^%PDF-1\.4\n/);
  assert.match(pdf, /%%EOF\n$/);
  assert.match(pdf, /\/Count 3 \/Kids \[3 0 R 6 0 R 9 0 R\]/);
  assert.deepStrictEqual([...pdf.matchAll(/MediaBox \[0 0 (\d+) (\d+)\]/g)].map(m => [m[1], m[2]]), [['595', '893'], ['595', '397'], ['595', '595']]);
  const at = [1, 2, 3].map(n => pdf.indexOf(Buffer.from(photo(n, 1, 1).bytes).toString('latin1')));
  assert.ok(at[0] > 0 && at[0] < at[1] && at[1] < at[2]);
});

test('the PDF index points at every object', () => {
  const pdf = Buffer.from(buildPdf([photo(1, 20, 30), photo(2, 20, 30)])).toString('latin1');
  const start = Number(pdf.match(/startxref\n(\d+)/)[1]);
  assert.ok(pdf.startsWith('xref\n0 9\n', start));
  const entries = pdf.slice(start).match(/\d{10} 00000 n /g);
  assert.strictEqual(entries.length, 8);
  entries.forEach((e, i) => assert.ok(pdf.startsWith((i + 1) + ' 0 obj\n', Number(e.slice(0, 10)))));
});
