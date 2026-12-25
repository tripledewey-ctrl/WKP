/* Vereine, Farben und Startgemeinschaften (StG). Farben von den Vereinsseiten, Abruf 25.12.2026. */
'use strict';

/* farbe = Fläche (weiße Schrift muss lesbar sein), dunkel = gedrückt, text = Schrift auf hellem Grund, textDunkel = Schrift im Dunkelmodus.
   Das Hellblau des TVW (#0099ff) ist für weiße Schrift zu hell, deshalb ist die Fläche dunkler. */
const FARBEN = {
  wlv: { name: 'WLV-Blau', farbe: '#095bac', dunkel: '#04284b', text: '#095bac', textDunkel: '#6db3f2' },
  tvw: { name: 'Waldstraßen-Blau', farbe: '#0070c0', dunkel: '#00508a', text: '#0070c0', textDunkel: '#4db8ff' },
  lco: { name: 'Olympia-Nachtblau', farbe: '#002d47', dunkel: '#001d2e', text: '#006199', textDunkel: '#6bbbe6' }
};
const VEREINE_START = [
  { id: 'wlv', name: 'Wiesbadener Leichtathletik Verein', kurz: 'WLV', farbe: 'wlv' },
  { id: 'tvw', name: 'TV Waldstraße Wiesbaden', kurz: 'TVW', farbe: 'tvw' },
  { id: 'lco', name: 'LC Olympia Wiesbaden', kurz: 'LCO', farbe: 'lco' }
];

/* Klassen, für die ein Verein je eine StG bilden kann (DLO Anhang 1, Zusatzbestimmungen zu Startgemeinschaften) */
const STG_KLASSEN = {
  w14: 'weibliche U14/U16', m14: 'männliche U14/U16', w18: 'weibliche U18/U20', m18: 'männliche U18/U20',
  w23: 'Frauen/weibliche U23', m23: 'Männer/männliche U23', wS: 'Seniorinnen', mS: 'Senioren'
};
/* „WJ U16“ -> „w14“. null = keine StG-Klasse (z. B. U12, Mixed oder frei eingetragene Klasse) */
function stgKlasse(klasse) {
  const k = String(klasse || '').trim();
  if (/^Frauen$/i.test(k)) return 'w23';
  if (/^Männer$/i.test(k)) return 'm23';
  if (/^Seniorinnen$/i.test(k)) return 'wS';
  if (/^Senioren$/i.test(k)) return 'mS';
  const t = /^([WM])[JK]? ?U ?(14|16|18|20|23)$/i.exec(k); if (t) return t[1].toLowerCase() + { 14: '14', 16: '14', 18: '18', 20: '18', 23: '23' }[t[2]];
  const s = /^([WM]) ?([3-9]\d)$/i.exec(k); return s ? s[1].toLowerCase() + 'S' : null;
}
/* StG, die alle genannten Vereine in dieser Klasse abdeckt */
function stgFinden(liste, vereine, klasse) {
  const k = stgKlasse(klasse); if (!k) return null;
  return (liste || []).find(g => g.klassen.includes(k) && vereine.every(v => g.vereine.includes(v))) || null;
}
/* Fehlertext oder ''. alt = die StG, die gerade bearbeitet wird */
function stgPruefen(liste, neu, alt) {
  if (!neu.name) return 'Name fehlt';
  if (neu.name.length > 30) return 'Der Name darf höchstens 30 Zeichen haben';
  if (neu.vereine.length < 2 || neu.vereine.length > 3) return 'Eine StG besteht aus zwei oder drei Vereinen';
  if (!neu.klassen.length) return 'Mindestens eine Klasse wählen';
  const doppelt = (liste || []).find(g => g !== alt && g.vereine.some(v => neu.vereine.includes(v)) && g.klassen.some(k => neu.klassen.includes(k)));
  return doppelt ? `Ein Verein ist in dieser Klasse schon in „${doppelt.name}“` : '';
}
/* Partner: beide Vereine sind in irgendeiner StG zusammen */
const sindPartner = (liste, a, b) => a !== b && (liste || []).some(g => g.vereine.includes(a) && g.vereine.includes(b));
