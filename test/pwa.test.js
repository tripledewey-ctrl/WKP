/* Start: node --test test/pwa.test.js (ohne weitere Pakete) */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const pub = path.join(__dirname, '..', 'public'), lies = f => fs.readFileSync(path.join(pub, f), 'utf8');
const dateien = vm.runInNewContext(`${lies('sw.js')}\n;DATEIEN`, { URL, self: { registration: { scope: 'https://beispiel.test/WKP/' }, addEventListener() {} } });
const html = lies('index.html'), manifest = JSON.parse(lies('manifest.webmanifest'));

test('Offline-Liste: jede Datei gibt es', () => {
  for (const d of dateien) if (d !== './') assert.ok(fs.existsSync(path.join(pub, d)), d);
});
test('Offline-Liste: alles aus index.html und Manifest ist dabei', () => {
  const lokal = [...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map(m => m[1]);
  assert.ok(lokal.includes('app.js') && lokal.includes('style.css'));
  for (const d of [...lokal, ...manifest.icons.map(i => i.src)]) assert.ok(dateien.includes(d), d);
});
test('Symbole haben die angegebene Größe', () => {
  for (const i of [...manifest.icons, { src: 'icons/icon-180.png', sizes: '180x180' }]) {
    const b = fs.readFileSync(path.join(pub, i.src));
    assert.equal(`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`, i.sizes, i.src);
  }
});

/* Teilen auf dem iPhone */
function teilen(nav) {
  return vm.runInNewContext(`${lies('pwa.js')}\n;dateiTeilen`, { window: {}, location: { protocol: 'file:' }, matchMedia: () => ({ matches: false }), File, console,
    navigator: { userAgent: 'iPhone', canShare: () => true, ...nav } });
}
const fehler = name => async () => { throw Object.assign(new Error(name), { name }); };
test('Teilen: iPhone teilt, Abbruch löst keinen Download aus, Fehler und andere Geräte laden herunter', async () => {
  let datei;
  assert.equal(await teilen({ share: async d => { datei = d.files[0]; } })('a.ics', 'x', 'text/calendar;charset=utf-8'), true);
  assert.equal(datei.name, 'a.ics'); assert.equal(datei.type, 'text/calendar');
  assert.equal(await teilen({ share: fehler('AbortError') })('a.csv', 'x', 'text/csv'), true);
  assert.equal(await teilen({ share: fehler('NotAllowedError') })('a.csv', 'x', 'text/csv'), false);
  assert.equal(await teilen({ userAgent: 'Windows', platform: 'Win32', share: async () => assert.fail() })('a.csv', 'x', 'text/csv'), false);
});
