/* Start: node --test test/planung.test.js (ohne weitere Pakete) */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const lies = f => fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8');
const p = vm.runInNewContext(`${['vereine', 'data', 'infos', 'kalender', 'planung'].map(f => lies(f + '.js')).join('\n')}
  ;({ msFuer, msPassend, erinnerungAm, planIcs, icsDatei, MEISTERSCHAFTEN, DISZIPLINEN, demoDaten, msKey, ausblick })`, { TextEncoder, console, location: {}, localStorage: {}, window: {}, document: {} });
const heute = '2026-12-25', springer = (alter, disziplinen = ['Weitsprung', 'Mehrfachsprung']) => ({ id: 'x', jahrgang: 2027 - alter, geschlecht: 'w', disziplinen });
const titel = a => [...p.msPassend(a, heute)].map(m => m.titel);

test('W14 Weit- und Mehrfachsprung: Hessen ja, DM U16 erst mit 15', () => {
  assert.deepEqual(titel(springer(14)), ['Hessische Hallenmeisterschaften Jugend U20/U16', 'Hessische Meisterschaften Block U14/U16', 'Hessische Meisterschaften Jugend U20/U16', 'SDM Aktive/U16']);
  const hm = p.MEISTERSCHAFTEN.find(m => m.titel === 'Hessische Meisterschaften Jugend U20/U16');
  assert.deepEqual([...p.msFuer(hm, springer(14))], ['Weitsprung', 'Mehrfachsprung']);
  assert.deepEqual([...p.msFuer(hm, springer(15))], ['Weitsprung']);
  assert.ok(titel(springer(15)).includes('DM U16/U23')); assert.equal(p.msFuer(hm, springer(15, ['Mehrfachsprung'])), null);
});
test('Ausblick: frühestes passendes Jahr', () => {
  const jahre = (jg, ab) => Object.fromEntries([...p.ausblick({ jahrgang: jg }, ab)].map(s => [s.titel, s.jahr]));
  assert.deepEqual(jahre(2013, 2027), { 'Deutsche Meisterschaften U16': 2028, 'Deutsche Meisterschaften U18': 2029, 'Europäisches Olympisches Jugendfestival (EYOF)': 2029, 'U18-Europameisterschaften': 2030, 'Deutsche Meisterschaften U20': 2031, 'U20-Europameisterschaften': 2031 });
  assert.equal(p.ausblick({ jahrgang: 2013 }, 2027).find(s => s.titel.startsWith('U18-E')).ort, 'Karlstad'); assert.equal(p.ausblick({ jahrgang: 1990 }, 2027).length, 0);
});
test('Nur passende Disziplingruppen, keine Mannschaftstermine', () => {
  assert.ok(titel(springer(14, ['800 m'])).includes('Hessische Crossmeisterschaften'));
  assert.ok(titel(springer(15, ['Hammerwurf'])).includes('Hessische Hammerwurf-Meisterschaften'));
  [14, 15, 17, 19, 25].forEach(a => p.msPassend(springer(a, []), heute).forEach(m => assert.ok(!m.mannschaft && m.ak.length, m.titel)));
  const gruppen = Object.keys(p.DISZIPLINEN);
  p.MEISTERSCHAFTEN.forEach(m => { (m.nur || []).forEach(g => assert.ok(gruppen.includes(g), g)); Object.values(m.sprung || {}).flat().forEach(d => assert.ok(p.DISZIPLINEN.Sprung.includes(d), d)); });
});
test('Erinnerung mit Alarm, nie in der Vergangenheit, ohne Namen', () => {
  const a = { ...springer(14), name: 'Nils Muster' }, hhm = p.MEISTERSCHAFTEN.find(m => m.titel.includes('Hallenmeisterschaften Jugend U20/U16'));
  assert.equal(p.erinnerungAm(hhm), '2027-01-02');
  const ics = p.icsDatei(p.planIcs([hhm], a, heute, 'NM')).replace(/\r\n /g, '');
  assert.ok(ics.includes('DTSTART;VALUE=DATE:20270102') && ics.includes('BEGIN:VALARM\r\nACTION:DISPLAY') && ics.includes('TRIGGER:PT9H\r\nEND:VALARM\r\nEND:VEVENT'));
  assert.ok(ics.includes('(NM)') && !ics.includes('Nils') && ics.includes('Geplant: Weitsprung\\, Mehrfachsprung'));
  assert.equal(p.planIcs([hhm], a, '2027-01-10')[0].date, '2027-01-11');
});
test('Demo: Verweise stimmen, Personen sind als Beispiel erkennbar', () => {
  const d = p.demoDaten(), ids = d.members.map(m => m.id);
  d.members.forEach(m => { assert.match(m.name, / (Beispiel|Muster|Probe|Demo|Test)$/); assert.ok(!m.betreuer || ids.includes(m.betreuer)); });
  const tim = d.members.find(m => m.id === 'm14');
  if (tim.jahrgang === 2012) assert.deepEqual([...d.vormerkungen.m14], [...p.msPassend(tim, heute)].map(p.msKey), 'Jahresplan vollständig');
  assert.equal(new Set(d.members.map(m => m.code)).size, ids.length);
  Object.entries(d.vormerkungen).forEach(([mid, l]) => { assert.ok(ids.includes(mid)); l.forEach(k => assert.ok(p.MEISTERSCHAFTEN.some(m => p.msKey(m) === k), k)); });
});
