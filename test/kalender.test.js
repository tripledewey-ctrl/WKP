/* Start: node --test test/kalender.test.js (ohne weitere Pakete) */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const lies = f => fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8');
const k = vm.runInNewContext(`${lies('data.js')}\n${lies('infos.js')}\n${lies('kalender.js')}
  ;({ ORTE, ortFinden, entfernungKm, plusTage, monatsTage, monatPlus, inDerNaehe, icsDatei, akPasst, EBENEN, QUELLEN, MEISTERSCHAFTEN })`,
  { TextEncoder, console, location: {}, localStorage: {}, window: {}, document: {} });
const gleich = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b);
const jetzt = new Date('2026-12-24T10:00:00Z');

test('Monatsansicht: ganze Wochen ab Montag, alle Tage einmal', () => {
  for (let m = '2026-01'; m < '2029-01'; m = k.monatPlus(m, 1)) {
    const t = k.monatsTage(m); assert.equal(t.length % 7, 0); assert.equal(new Set(t).size, t.length);
    assert.equal(new Date(t[0] + 'T12:00').getDay(), 1); assert.ok(t.includes(m + '-01'));
    const [j, mm] = m.split('-').map(Number); assert.equal(t.filter(x => x.startsWith(m)).length, new Date(j, mm, 0).getDate());
  }
  assert.equal(k.monatPlus('2026-12', 1), '2027-01'); assert.equal(k.plusTage('2027-03-27', 2), '2027-03-29');
});

test('Orte: ganze Wörter, längster Name, Entfernung', () => {
  assert.equal(k.ortFinden('Leichtathletikhalle Frankfurt-Kalbach').name, 'Frankfurt');
  assert.equal(k.ortFinden('Halle (Saale)').name, 'Halle (Saale)');
  assert.equal(k.ortFinden('Neu-Ulmer Weg'), null); assert.equal(k.ortFinden('n. n.'), null); assert.equal(k.ortFinden(''), null);
  const d = k.entfernungKm(k.ortFinden('Stuttgart'), k.ortFinden('Ulm')); assert.ok(d > 65 && d < 80, String(d));
});

test('In der Nähe: Zeitraum, Umkreis, unbekannte Orte getrennt', () => {
  const r = k.inDerNaehe([
    { titel: 'ragt hinein', date: '2027-07-30', bis: '2027-08-01', ort: 'Ulm' }, { titel: 'zu weit', date: '2027-08-02', ort: 'Hamburg' },
    { titel: 'zu früh', date: '2027-07-31', ort: 'Ulm' }, { titel: 'ohne Ort', date: '2027-08-03', ort: 'n. n.' }],
  { von: '2027-08-01', bis: '2027-08-10', ort: k.ortFinden('Stuttgart'), km: 100 });
  gleich(r.treffer.map(t => t.e.titel), ['ragt hinein']); gleich(r.ohneOrt.map(e => e.titel), ['ohne Ort']);
});

test('ICS: Uhrzeit, mehrtägig, Sonderzeichen, Zeilenlänge', () => {
  const ics = k.icsDatei([
    { uid: 'a', titel: 'Training, Halle; Süd', date: '2027-01-07', time: '18:00', stunden: 2, text: 'Zeile 1\nZeile 2 ' + 'ä€😀'.repeat(60), sicher: true },
    { uid: 'b', titel: 'BW Finals', date: '2027-07-31', bis: '2027-08-01', time: '10:00', url: 'javascript:alert(1)' }], jetzt);
  assert.ok(ics.endsWith('END:VCALENDAR\r\n')); assert.ok(!/[^\r]\n/.test(ics));
  ics.split('\r\n').forEach(z => assert.ok(Buffer.byteLength(z) <= 75, z));
  const voll = ics.replace(/\r\n /g, '');
  assert.ok(voll.includes('DTSTART;TZID=Europe/Berlin:20270107T180000')); assert.ok(voll.includes('SUMMARY:Training\\, Halle\\; Süd'));
  assert.ok(voll.includes('Zeile 1\\nZeile 2 ' + 'ä€😀'.repeat(60)));
  assert.ok(voll.includes('DTSTART;VALUE=DATE:20270731') && voll.includes('DTEND;VALUE=DATE:20270802'));
  assert.ok(!voll.includes('javascript')); assert.ok(voll.includes('STATUS:TENTATIVE') && voll.includes('DTSTAMP:20261224T100000Z'));
});

test('Infos: Daten vollständig und eindeutig', () => {
  const keys = new Set();
  k.MEISTERSCHAFTEN.forEach(m => {
    assert.ok(k.EBENEN[m.ebene]?.ausschreibungen && k.EBENEN[m.ebene].stand, m.titel); assert.match(m.von, /^2027-\d\d-\d\d$/);
    assert.ok(!m.bis || m.bis > m.von, m.titel); assert.ok(!keys.has(m.von + m.titel), m.titel); keys.add(m.von + m.titel);
  });
  gleich(Object.fromEntries(Object.keys(k.EBENEN).map(e => [e, k.MEISTERSCHAFTEN.filter(m => m.ebene === e).length]).filter(x => x[1])), { wiesbaden: 2, hessen: 23, sued: 6, deutschland: 19 });
  assert.equal(new Set(k.QUELLEN.map(q => q.ebene + q.url)).size, k.QUELLEN.length);
  k.QUELLEN.forEach(q => { assert.ok(k.EBENEN[q.ebene]); assert.ok(q.url.startsWith('https://'), q.url); });
  const fehlt = [...new Set(k.MEISTERSCHAFTEN.map(m => m.ort).filter(o => !k.ortFinden(o)))]; console.log('Orte ohne Koordinaten:', fehlt.join(' | '));
  assert.ok(k.akPasst({ ak: [] }, 'U16') && !k.akPasst({ ak: ['U14'] }, 'U16'));
});
