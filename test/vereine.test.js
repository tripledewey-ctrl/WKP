/* Start: node --test test/vereine.test.js (ohne weitere Pakete) */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const lies = f => fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8');
const v = vm.runInNewContext(`${lies('vereine.js')}\n;({ FARBEN, VEREINE_START, STG_KLASSEN, stgKlasse, stgFinden, stgPruefen, sindPartner })`);

test('Farben: weiße Schrift auf der Fläche und Schrift auf Weiß sind gut lesbar (mind. 4,5:1)', () => {
  const hell = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  Object.entries(v.FARBEN).forEach(([k, f]) => ['farbe', 'dunkel', 'text'].forEach(x => assert.ok(1.05 / (hell(f[x]) + .05) >= 4.5, `${k} ${x}`)));
  v.VEREINE_START.forEach(x => assert.ok(v.FARBEN[x.farbe], x.id));
});
test('StG-Klasse aus der Staffelklasse', () => {
  const soll = { 'WJ U16': 'w14', 'WK U14': 'w14', 'MK U14': 'm14', 'MJ U18': 'm18', 'WJ U20': 'w18', 'W U23': 'w23', Frauen: 'w23', 'Männer': 'm23', M45: 'mS', 'WK U12': null, Mixed: null, '': null };
  Object.entries(soll).forEach(([k, s]) => assert.equal(v.stgKlasse(k), s, k));
});
test('StG gilt nur für ihre Vereine und Klassen', () => {
  const l = [{ name: 'A', vereine: ['wlv', 'tvw'], klassen: ['w14'] }];
  assert.equal(v.stgFinden(l, ['tvw', 'wlv'], 'WJ U16').name, 'A');
  assert.equal(v.stgFinden(l, ['wlv', 'tvw'], 'WJ U18'), null); assert.equal(v.stgFinden(l, ['wlv', 'lco'], 'WJ U16'), null);
  assert.ok(v.sindPartner(l, 'wlv', 'tvw')); assert.ok(!v.sindPartner(l, 'wlv', 'lco')); assert.ok(!v.sindPartner(l, 'wlv', 'wlv'));
});
test('StG-Regeln: 2 bis 3 Vereine, 30 Zeichen, je Klasse nur eine', () => {
  const g = (o = {}) => ({ name: 'StG', vereine: ['a', 'b'], klassen: ['w14'], ...o }), alt = g();
  assert.equal(v.stgPruefen([], g()), ''); assert.ok(v.stgPruefen([], g({ vereine: ['a'] }))); assert.ok(v.stgPruefen([], g({ vereine: ['a', 'b', 'c', 'd'] })));
  assert.ok(v.stgPruefen([], g({ name: 'x'.repeat(31) }))); assert.ok(v.stgPruefen([], g({ klassen: [] })));
  assert.ok(v.stgPruefen([alt], g({ vereine: ['b', 'c'] }))); assert.equal(v.stgPruefen([alt], g({ vereine: ['b', 'c'], klassen: ['m14'] })), ''); assert.equal(v.stgPruefen([alt], g(), alt), '');
});
