/* LA-Team: Termine, Zu-/Absagen, Meldefristen, Disziplinen, Staffelbesetzung.
   Läuft komplett im Browser, Daten liegen im localStorage und lassen sich als JSON teilen. */
'use strict';

const STORE_KEY = 'la-team-v1';
const STAFFEL_NAMEN = STAFFELN.map(s => s.name);
const ANTWORT = { ja: 'Zugesagt', vielleicht: 'Vielleicht', nein: 'Abgesagt' };
const TYP = { wettkampf: 'Wettkampf', training: 'Training', sonstiges: 'Sonstiges' };

let S = laden();

/* ---------- Speicher ---------- */
function laden() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return normalisieren(JSON.parse(raw));
  } catch (e) { console.warn('Gespeicherte Daten unlesbar, lade Demo', e); }
  return demoDaten();
}
function normalisieren(d) {
  const leer = { links: [], team: { name: 'Mein Team', saisonJahr: new Date().getFullYear() }, members: [], events: [],
    antworten: {}, meldungen: {}, staffeln: {}, kommentare: {}, currentUser: null, vereine: VEREINE_START.map(v => ({ ...v })), stg: [], vormerkungen: {} };
  const s = Object.assign(leer, d);
  // Daten aus älteren Fassungen kennen keine Vereine: alle gehören zum eigenen Verein
  if (!s.vereine.some(v => v.id === s.team.verein)) s.team.verein = s.vereine[0].id;
  s.members.forEach(m => { if (!s.vereine.some(v => v.id === m.verein)) m.verein = s.team.verein; });
  return s;
}
function speichern() { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }

/* ---------- Helfer ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = p => p + Math.random().toString(36).slice(2, 9);
const mitglied = id => S.members.find(m => m.id === id);
const ich = () => mitglied(S.currentUser);
const ROLLEN = { admin: 'Admin', trainer: 'Trainer', athlet: 'Athlet/in' };
const istStab = m => m && (m.rolle === 'trainer' || m.rolle === 'admin');
const istTrainer = () => istStab(ich());
const istAdmin = () => ich()?.rolle === 'admin';
const verein = id => S.vereine.find(v => v.id === id);
const meinVerein = () => ich()?.verein || S.team.verein;
const istFremd = m => !!m && m.verein !== meinVerein();
const vereinBadge = m => istFremd(m) ? ` <span class="badge fremd">${esc(verein(m.verein)?.kurz || '?')}</span>` : '';
const nachName = (a, b) => a.name.localeCompare(b.name, 'de');
/* Sichtbarkeit: Admin sieht alle, Trainer den eigenen Verein, Vereine einer gemeinsamen StG und persönlich Betreute, Athleten nur sich selbst */
function darfSehen(m) {
  const u = ich(); if (!m || !u) return false;
  if (m.id === u.id || u.rolle === 'admin') return true;
  if ((istStab(u) && m.betreuer === u.id) || (istStab(m) && u.betreuer === m.id)) return true;
  const nah = m.verein === u.verein || sindPartner(S.stg, m.verein, u.verein);
  if (istStab(m)) return nah;
  return u.rolle === 'trainer' && nah;
}
const athleten = () => S.members.filter(m => m.rolle === 'athlet' && darfSehen(m)).sort(nachName);
const sichtbareMitglieder = () => S.members.filter(darfSehen).sort(nachName);
const trainerListe = () => S.members.filter(m => istStab(m) && darfSehen(m)).sort(nachName);
const termin = id => S.events.find(e => e.id === id);
const eventJahr = e => Number((e.date || '').slice(0, 4)) || S.team.saisonJahr;
const ak = (m, jahr = S.team.saisonJahr) => m ? altersklasse(Number(m.jahrgang), m.geschlecht, jahr) : null;

const WT = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const MON = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
function datum(iso) { if (!iso) return ''; const d = new Date(iso + 'T12:00'); return `${WT[d.getDay()]}, ${d.getDate()}. ${MON[d.getMonth()]} ${d.getFullYear()}`; }
function heute() { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }
function tageBis(iso) { return Math.round((new Date(iso + 'T00:00') - heute()) / 86400000); }
function vorbei(e) { return tageBis(endeVon(e)) < 0; }
function meldeschlussVorbei(e) { return !!e.meldeschluss && tageBis(e.meldeschluss) < 0; }
function initialen(n) { return n.split(/\s+/).map(x => x[0]).slice(0, 2).join('').toUpperCase(); }
function farbe(id) { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 360; return `hsl(${h} 55% 42%)`; }
function rolleText(m, jahr) { return istStab(m) ? ROLLEN[m.rolle] : ak(m, jahr).kurz; }
function neuerCode() { const z = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c; do { c = Array.from({ length: 6 }, () => z[Math.floor(Math.random() * z.length)]).join(''); } while (S.members.some(m => m.code === c)); return c; }
function avatar(m, klein) { return m ? `<span class="av${klein ? ' sm' : ''}" style="background:${farbe(m.id)}" title="${esc(m.name)}">${esc(initialen(m.name))}</span>` : ''; }

function fristBadge(e) {
  if (!e.meldeschluss) return '';
  const t = tageBis(e.meldeschluss);
  if (t < 0) return `<span class="badge grau">Meldeschluss vorbei</span>`;
  const txt = t === 0 ? 'Meldeschluss heute' : t === 1 ? 'Meldeschluss morgen' : `Meldeschluss in ${t} Tagen`;
  return `<span class="badge ${t <= 3 ? 'rot' : t <= 7 ? 'gelb' : 'gruen'}">⏰ ${txt}</span>`;
}
/* Leistungen vergleichen: Laufdisziplinen kleiner = besser, Sprung/Wurf/Mehrkampf größer = besser */
const HOEHER_BESSER = [...DISZIPLINEN['Sprung'], ...DISZIPLINEN['Wurf'], ...DISZIPLINEN['Mehrkampf']];
function leistungWert(txt) {
  const t = String(txt || '').trim().replace(',', '.').replace(/[^\d.:]/g, '');
  if (!t) return NaN;
  return t.split(':').reduce((sum, teil) => sum * 60 + Number(teil), 0);
}
function besser(d, a, b) { const x = leistungWert(a), y = leistungWert(b); if (isNaN(y)) return true; if (isNaN(x)) return false; return HOEHER_BESSER.includes(d) ? x > y : x < y; }
/* Alle Ergebnisse einer Person über alle Termine */
function ergebnisseVon(mid) {
  return S.events.flatMap(e => (S.meldungen[e.id]?.[mid] || []).filter(x => x.ergebnis).map(x => ({ e, ...x })))
    .sort((a, b) => b.e.date.localeCompare(a.e.date));
}
function bestleistungen(mid) {
  const pb = {};
  ergebnisseVon(mid).forEach(r => { if (!pb[r.d] || besser(r.d, r.ergebnis, pb[r.d].ergebnis)) pb[r.d] = r; });
  return pb;
}
const ergebnisZeit = e => tageBis(e.date) <= 0;
function einzelDisz(e) { return (e.disziplinen || []).filter(d => !STAFFEL_NAMEN.includes(d)); }
function staffelDisz(e) { return (e.disziplinen || []).filter(d => STAFFEL_NAMEN.includes(d)); }
function antwortVon(eid, mid) { return S.antworten[eid]?.[mid] || ''; }
function setAntwort(eid, mid, a) {
  S.antworten[eid] ??= {};
  if (!a || S.antworten[eid][mid] === a) delete S.antworten[eid][mid]; else S.antworten[eid][mid] = a;
  speichern();
}
function zaehle(eid) {
  const r = { ja: 0, vielleicht: 0, nein: 0 };
  Object.values(S.antworten[eid] || {}).forEach(a => { if (r[a] !== undefined) r[a]++; });
  return r;
}

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2200);
}

/* Dialog: html = Formularinhalt, onOk(formData) -> false hält den Dialog offen */
function dialog(titel, html, onOk, okText = 'Speichern') {
  const dlg = $('#dlg'), f = $('#dlgForm');
  f.innerHTML = `<h2>${esc(titel)}</h2>${html}
    <div class="dlg-actions"><button value="cancel" formnovalidate class="btn ghost">Abbrechen</button>
    ${onOk ? `<button value="ok" class="btn primary">${esc(okText)}</button>` : ''}</div>`;
  f.onsubmit = ev => {
    if (ev.submitter?.value !== 'ok') return;
    const res = onOk(new FormData(f), f);
    if (res === false) ev.preventDefault();
  };
  dlg.showModal();
  const first = f.querySelector('input,select,textarea'); if (first) first.focus();
}

/* Vorerst WLV-Blau für alle. true = Farben des Vereins der angemeldeten Person, sonst des eigenen Vereins */
const FARBE_JE_VEREIN = false;
function farbenSetzen() {
  if (!FARBE_JE_VEREIN) return;
  const f = FARBEN[verein(meinVerein())?.farbe] || FARBEN.wlv, r = document.documentElement.style;
  r.setProperty('--marke', f.farbe); r.setProperty('--marke-h', f.dunkel); r.setProperty('--marke-hell', f.text); r.setProperty('--marke-nacht', f.textDunkel);
  $('meta[name=theme-color]').content = f.farbe;
}

/* ---------- Router ---------- */
function route() {
  if (!ich()) { S.currentUser = null; }
  const [, view = 'termine', id, tab] = location.hash.split('/');
  $$('.tabbar a').forEach(a => a.classList.toggle('aktiv', a.dataset.nav === view || (view === 'termin' && a.dataset.nav === 'termine')));
  $('#teamName').textContent = S.team.name;
  const u = ich();
  $('#userBtn').innerHTML = u ? `${avatar(u, true)}<span>${esc(u.name.split(' ')[0])}${istStab(u) ? `<span class="rolle"> · ${ROLLEN[u.rolle]}</span>` : ''}</span><span class="abmelden">Abmelden</span>` : '';
  $('#userBtn').hidden = !u;
  $('.tabbar').hidden = !u;
  $('[data-nav=team]').innerHTML = istTrainer() ? '<span>👥</span>Team' : '<span>🧑‍🏫</span>Trainer';
  const faellig = u ? faelligAnzahl(u) : 0;
  $('[data-nav=meine]').innerHTML = `<span>✅</span>Meine${faellig ? ` (${faellig})` : ''}`;
  farbenSetzen();
  const app = $('#app');
  if (!u) { app.innerHTML = viewWerBistDu(); return; }
  const views = { infos: viewInfos, termine: viewTermine, kalender: viewKalender, termin: () => viewTermin(id, tab || 'teilnehmer'), meine: viewMeine, team: viewTeam, einstellungen: viewEinstellungen };
  app.innerHTML = (views[view] || viewTermine)();
  window.scrollTo(0, 0);
}
function neu() { route(); }
window.addEventListener('hashchange', route);

/* ---------- Ansichten ---------- */
function viewWerBistDu() {
  return `<section class="karte login"><h1>${esc(S.team.name)}</h1>
    <p class="muted">Melde dich mit deinem persönlichen Zugangscode an. Den Code bekommst du von deinem Trainer.</p>
    <form data-form="login" class="formular"><label>Zugangscode<input name="code" autocomplete="off" autocapitalize="characters" required placeholder="z. B. K7M2QX"></label>
    <button class="btn primary">Anmelden</button></form>
    ${S.members.length ? '' : '<p>Noch keine Mitglieder angelegt. <button class="btn" data-act="ersterTrainer">Als Admin starten</button></p>'}
    ${S.team.demo ? `<details class="demo-codes"><summary>Demo-Zugänge</summary><p class="muted klein">Nur in den Demo-Daten sichtbar.</p><ul>
      <li><code>ADMIN</code> Admin (sieht alles)</li><li><code>TRAINER</code> Trainer (eigener Verein und Partner)</li><li><code>NINJA</code> Trainer, betreut zwei Springer</li><li><code>NILS14</code> Athlet (Weit- und Mehrfachsprung)</li><li><code>TIM15</code> Athlet (Sprung, mit Jahresplan bis zur DM U16)</li>
      <li><code>LENA15</code> Athletin (Sprint)</li><li><code>HANNAH15</code> Athletin (Lauf)</li><li><code>JONAS16</code> Athlet (Sprint)</li></ul></details>` : ''}
  </section>${istIOS() ? installHilfe() : ''}`;
}

let filter = 'alle';
function viewTermine() {
  const alle = [...S.events].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const pass = e => filter === 'alle' || e.typ === filter;
  const kommend = alle.filter(e => !vorbei(e) && pass(e));
  const alt = alle.filter(e => vorbei(e) && pass(e)).reverse();
  const offen = alle.filter(e => !vorbei(e) && !antwortVon(e.id, S.currentUser)).length;
  return `
    <div class="kopf"><h1>Termine</h1>${istTrainer() ? '<button class="btn primary" data-act="terminNeu">+ Termin</button>' : ''}</div>
    ${offen && !istTrainer() ? `<div class="hinweis">Du hast bei <b>${offen}</b> Termin${offen > 1 ? 'en' : ''} noch nicht geantwortet.</div>` : ''}
    <div class="chips">${['alle', 'wettkampf', 'training', 'sonstiges'].map(f =>
      `<button class="chip ${filter === f ? 'aktiv' : ''}" data-act="filter" data-f="${f}">${f === 'alle' ? 'Alle' : TYP[f]}</button>`).join('')}</div>
    ${kommend.length ? kommend.map(terminKarte).join('') : '<p class="leer">Keine kommenden Termine.</p>'}
    ${alt.length ? `<details class="vergangen"><summary>Vergangene Termine (${alt.length})</summary>${alt.map(terminKarte).join('')}</details>` : ''}`;
}

function terminKarte(e) {
  const d = new Date(e.date + 'T12:00'), z = zaehle(e.id), a = antwortVon(e.id, S.currentUser);
  const meine = (S.meldungen[e.id]?.[S.currentUser] || []).map(x => x.d);
  return `<article class="karte termin ${vorbei(e) ? 'alt' : ''}">
    <a class="termin-link" href="#/termin/${e.id}">
      <div class="datum-block ${e.typ}"><span>${WT[d.getDay()]}</span><b>${d.getDate()}</b><span>${MON[d.getMonth()]}</span></div>
      <div class="grow">
        <div class="badges"><span class="badge typ-${e.typ}">${TYP[e.typ] || e.typ}</span>${vorbei(e) ? '' : fristBadge(e)}</div>
        <h3>${esc(e.titel)}</h3>
        <div class="muted">${esc(e.time || '')}${e.ort ? ' · 📍 ' + esc(e.ort) : ''}</div>
        ${einzelDisz(e).length + staffelDisz(e).length ? `<div class="muted klein">${esc([...einzelDisz(e), ...staffelDisz(e)].join(' · '))}</div>` : ''}
        ${meine.length ? `<div class="klein gemeldet">Du bist gemeldet: ${esc(meine.join(', '))}</div>` : ''}
      </div>
    </a>
    <div class="termin-fuss">
      <span class="zaehler"><b class="t-ja">${z.ja}</b> ✓ · <b class="t-vl">${z.vielleicht}</b> ? · <b class="t-nein">${z.nein}</b> ✗</span>
      ${vorbei(e) ? '' : antwortKnoepfe(e.id, a)}
    </div>
  </article>`;
}

function antwortKnoepfe(eid, a, mid = S.currentUser) {
  return `<span class="rsvp">${['ja', 'vielleicht', 'nein'].map(x =>
    `<button class="rsvp-btn ${x} ${a === x ? 'an' : ''}" data-act="antwort" data-e="${eid}" data-m="${mid}" data-a="${x}" aria-pressed="${a === x}" title="${ANTWORT[x]}">${x === 'ja' ? '✓ Dabei' : x === 'nein' ? '✗ Nein' : '?'}</button>`).join('')}</span>`;
}

function viewTermin(id, tab) {
  const e = termin(id);
  if (!e) return '<p class="leer">Termin nicht gefunden. <a href="#/termine">Zurück</a></p>';
  const hatEinzel = einzelDisz(e).length > 0, hatStaffel = staffelDisz(e).length > 0 || (S.staffeln[id] || []).length > 0;
  const tabs = [['teilnehmer', 'Teilnehmer'], ...(hatEinzel || e.typ === 'wettkampf' ? [['meldungen', 'Meldungen']] : []),
    ...(hatStaffel || e.typ === 'wettkampf' ? [['staffeln', 'Staffeln']] : []), ['chat', `Chat${chatAnzahl(id) ? ' (' + chatAnzahl(id) + ')' : ''}`]];
  if (!tabs.some(t => t[0] === tab)) tab = 'teilnehmer';
  const body = { teilnehmer: tabTeilnehmer, meldungen: tabMeldungen, staffeln: tabStaffeln, chat: tabChat }[tab](e);
  return `
    <a href="#/termine" class="zurueck">‹ Termine</a>
    <section class="karte">
      <div class="badges"><span class="badge typ-${e.typ}">${TYP[e.typ]}</span>${fristBadge(e)}</div>
      <h1>${esc(e.titel)}</h1>
      <div class="fakten">
        <div>📅 ${zeitraumText(e)}${e.time ? ', ' + esc(e.time) + ' Uhr' : ''}</div>
        ${e.ort ? `<div>📍 ${esc(e.ort)}</div>` : ''}
        ${e.meldeschluss ? `<div>⏰ Meldeschluss: ${datum(e.meldeschluss)}${e.maxDisziplinen ? ` · max. ${e.maxDisziplinen} Disziplinen pro Person` : ''}</div>` : ''}
      </div>
      ${e.ergebnisLink ? `<p><a href="${esc(e.ergebnisLink)}" target="_blank" rel="noopener">🏅 Offizielle Ergebnisse ↗</a></p>` : ''}
      ${e.ausschreibungLink ? `<p><a href="${esc(e.ausschreibungLink)}" target="_blank" rel="noopener">📄 Ausschreibung / Meldeportal ↗</a></p>` : ''}
      <p><button class="btn klein" data-act="icsEiner" data-id="${e.id}">🗓️ In meinen Kalender</button></p>
      ${e.info ? `<p class="info">${esc(e.info).replace(/\n/g, '<br>')}</p>` : ''}
      ${vorbei(e) ? '' : `<div class="meine-antwort"><span>Deine Antwort:</span>${antwortKnoepfe(e.id, antwortVon(e.id, S.currentUser))}</div>`}
      ${istTrainer() ? `<div class="aktionen"><button class="btn" data-act="terminEdit" data-id="${e.id}">Bearbeiten</button><button class="btn" data-act="terminKopie" data-id="${e.id}">Duplizieren</button><button class="btn gefahr" data-act="terminDel" data-id="${e.id}">Löschen</button></div>` : ''}
    </section>
    <nav class="subtabs">${tabs.map(([k, l]) => `<a href="#/termin/${id}/${k}" class="${k === tab ? 'aktiv' : ''}">${l}</a>`).join('')}</nav>
    <section class="karte">${body}</section>`;
}

function chatAnzahl(eid) { return (S.kommentare[eid] || []).filter(c => istTrainer() || c.von === S.currentUser || istStab(mitglied(c.von))).length; }
function tabTeilnehmer(e) {
  const tit = { ja: '✓ Zugesagt', vielleicht: '? Vielleicht', nein: '✗ Abgesagt', offen: 'Keine Antwort' };
  if (!istTrainer()) {
    const z = zaehle(e.id), a = antwortVon(e.id, S.currentUser);
    return `<p>Deine Antwort: <b class="t-${a || 'offen'}">${a ? ANTWORT[a] : 'noch keine'}</b></p>
      <div class="statistik"><div><b class="t-ja">${z.ja}</b><span>Zusagen</span></div><div><b class="t-vielleicht">${z.vielleicht}</b><span>Vielleicht</span></div><div><b class="t-nein">${z.nein}</b><span>Absagen</span></div></div>
      <p class="muted klein">Wer sonst dabei ist, sehen nur die Trainer.</p>
      <h3 class="gruppe-titel">Trainer</h3><div class="liste">${trainerListe().map(m => `<div class="zeile">${avatar(m)}<span class="grow">${esc(m.name)}</span><span class="badge t-${antwortVon(e.id, m.id) || 'offen'}">${ANTWORT[antwortVon(e.id, m.id)] || '–'}</span></div>`).join('')}</div>`;
  }
  const gr = { ja: [], vielleicht: [], nein: [], offen: [] };
  sichtbareMitglieder().forEach(m => gr[antwortVon(e.id, m.id) || 'offen'].push(m));
  return Object.keys(gr).map(k => `
    <h3 class="gruppe-titel t-${k}">${tit[k]} <span class="muted">(${gr[k].length})</span></h3>
    ${gr[k].length ? `<div class="liste">${gr[k].map(m => `<div class="zeile">${avatar(m)}<span class="grow">${esc(m.name)}<span class="muted klein"> · ${esc(rolleText(m, eventJahr(e)))}${m.rolle === 'athlet' && m.gruppe ? ' · ' + esc(m.gruppe) : ''}</span>${vereinBadge(m)}</span>
      ${!vorbei(e) && m.id !== S.currentUser ? antwortKnoepfe(e.id, antwortVon(e.id, m.id), m.id) : ''}</div>`).join('')}</div>` : ''}`).join('')
    + (gr.offen.length && !vorbei(e) ? `<p class="muted klein">Als Trainer kannst du Antworten für andere eintragen.</p>` : '');
}

let meldenFuer = null;
/* Auswahlliste nach Vereinen getrennt, eigener Verein zuerst */
function athletenOptionen(zeile, liste = athleten()) {
  const eigene = liste.filter(m => !istFremd(m)), andere = S.vereine.filter(v => v.id !== meinVerein() && liste.some(m => m.verein === v.id));
  if (!andere.length) return eigene.map(zeile).join('');
  return `<optgroup label="${esc(verein(meinVerein()).kurz)}">${eigene.map(zeile).join('')}</optgroup>` +
    andere.map(v => `<optgroup label="Fremdmeldung: ${esc(v.kurz)}">${liste.filter(m => m.verein === v.id).map(zeile).join('')}</optgroup>`).join('');
}
function tabMeldungen(e) {
  const diss = einzelDisz(e);
  if (!diss.length) return '<p class="leer">Für diesen Termin sind keine Einzeldisziplinen ausgeschrieben.' + (istTrainer() ? ' Über „Bearbeiten“ kannst du welche hinzufügen.' : '') + '</p>';
  const gesperrt = meldeschlussVorbei(e) && !istTrainer();
  if (!istTrainer()) meldenFuer = S.currentUser;
  else if (!athleten().some(m => m.id === meldenFuer)) meldenFuer = athleten()[0]?.id;
  const wer = mitglied(meldenFuer);
  const meine = S.meldungen[e.id]?.[meldenFuer] || [];
  const best = d => meine.find(x => x.d === d)?.best || '';

  const formular = wer ? `
    <div class="melde-form">
      <div class="kopf"><h3>${istTrainer() ? 'Melden für' : 'Meine Meldung'}</h3>
      ${istTrainer() ? `<select data-act="meldenFuer">${athletenOptionen(m => `<option value="${m.id}" ${m.id === meldenFuer ? 'selected' : ''}>${esc(m.name)} (${esc(ak(m, eventJahr(e)).kurz)})</option>`)}</select>` : ''}</div>
      ${gesperrt ? '<div class="hinweis rot">Meldeschluss ist vorbei. Änderungen nur noch über die Trainer.</div>' : ''}
      ${meldeschlussVorbei(e) && istTrainer() ? '<div class="hinweis">Meldeschluss ist vorbei. Als Trainer kannst du trotzdem nachmelden.</div>' : ''}
      ${istTrainer() && istFremd(wer) ? `<div class="hinweis"><b>Fremdmeldung:</b> ${esc(wer.name)} startet im Einzel weiter für ${esc(verein(wer.verein).name)}. Bitte mit dem Stammverein absprechen, wer meldet.</div>` : ''}
      <p class="muted klein">Altersklasse ${esc(ak(wer, eventJahr(e)).einzel)}${e.maxDisziplinen ? ` · ${meine.length}/${e.maxDisziplinen} Disziplinen gewählt` : ''}. Bestleistung hilft bei der Zeitläufe-Einteilung (optional).</p>
      <div class="disz-grid">${diss.map(d => {
        const an = meine.some(x => x.d === d);
        const voll = e.maxDisziplinen && meine.length >= e.maxDisziplinen && !an;
        return `<label class="disz ${an ? 'an' : ''} ${voll ? 'voll' : ''}">
          <input type="checkbox" data-act="disz" data-e="${e.id}" data-d="${esc(d)}" ${an ? 'checked' : ''} ${gesperrt || voll ? 'disabled' : ''}>
          <span class="grow">${esc(d)}</span>
          ${an ? `<input class="best" type="text" inputmode="decimal" placeholder="PB" value="${esc(best(d))}" data-act="best" data-e="${e.id}" data-d="${esc(d)}" ${gesperrt ? 'disabled' : ''} aria-label="Bestleistung ${esc(d)}">` : ''}
        </label>`;
      }).join('')}</div>
      ${meine.length && antwortVon(e.id, meldenFuer) !== 'ja' ? `<div class="hinweis gelb">${istTrainer() ? esc(wer.name) + ' hat' : 'Du hast'} noch nicht zugesagt.${istTrainer() ? '' : ' <button class="btn klein" data-act="antwort" data-e="' + e.id + '" data-m="' + meldenFuer + '" data-a="ja">Jetzt zusagen</button>'}</div>` : ''}
    </div>` : '<p class="leer">Noch keine Athleten im Team.</p>';

  const eigeneErg = meine.filter(x => x.ergebnis || x.platz);
  const ergebnisBox = ergebnisZeit(e) && wer ? `<div class="ergebnis-box"><h3>🏅 Ergebnisse ${istTrainer() ? 'von ' + esc(wer.name) : ''}</h3>
    ${e.ergebnisLink ? `<p><a class="btn" href="${esc(e.ergebnisLink)}" target="_blank" rel="noopener">Offizielle Ergebnisliste öffnen ↗</a></p>` : ''}
    ${eigeneErg.length ? `<table class="tab"><tbody>${eigeneErg.map(x => `<tr><td>${esc(x.d)}</td><td class="r"><b>${esc(x.ergebnis || '–')}</b></td><td class="r">${x.platz ? esc(x.platz) + '. Platz' : ''}</td><td>${bestleistungen(wer.id)[x.d]?.e.id === e.id ? '<span class="badge gruen">PB</span>' : ''}</td></tr>`).join('')}</tbody></table>` : '<p class="muted klein">Noch keine Ergebnisse eingetragen.</p>'}</div>` : '';
  if (!istTrainer()) return ergebnisBox + formular;
  const total = Object.entries(S.meldungen[e.id] || {}).reduce((n, [mid, l]) => n + (darfSehen(mitglied(mid)) ? l.length : 0), 0);
  const uebersicht = diss.map(d => {
    const liste = Object.entries(S.meldungen[e.id] || {}).flatMap(([mid, l]) => l.filter(x => x.d === d).map(x => ({ m: mitglied(mid), best: x.best, ergebnis: x.ergebnis, platz: x.platz }))).filter(x => darfSehen(x.m))
      .sort((a, b) => ak(a.m, eventJahr(e)).kurz.localeCompare(ak(b.m, eventJahr(e)).kurz) || a.m.name.localeCompare(b.m.name, 'de'));
    const erg = ergebnisZeit(e);
    return `<div class="disz-block"><h4>${esc(d)} <span class="muted">(${liste.length})</span></h4>${liste.length ? `<table class="tab"><tbody>${liste.map(x =>
      `<tr><td>${avatar(x.m, true)} ${esc(x.m.name)}${vereinBadge(x.m)}</td><td class="muted">${esc(ak(x.m, eventJahr(e)).einzel)}</td>${erg
        ? `<td class="r"><input class="erg" placeholder="Leistung" value="${esc(x.ergebnis || '')}" data-act="ergebnis" data-feld="ergebnis" data-e="${e.id}" data-m="${x.m.id}" data-d="${esc(d)}" aria-label="Leistung ${esc(x.m.name)}"></td><td class="r"><input class="erg platz" placeholder="Pl." inputmode="numeric" value="${esc(x.platz || '')}" data-act="ergebnis" data-feld="platz" data-e="${e.id}" data-m="${x.m.id}" data-d="${esc(d)}" aria-label="Platz ${esc(x.m.name)}"></td>`
        : `<td class="r">${esc(x.best || '–')}</td>`}</tr>`).join('')}</tbody></table>` : '<p class="muted klein">Noch niemand gemeldet.</p>'}</div>`;
  }).join('');

  return ergebnisBox + formular + `<div class="kopf trenn"><h3>${ergebnisZeit(e) ? 'Ergebnisse eintragen' : 'Meldeliste'} <span class="muted">(${total} Starts)</span></h3><button class="btn" data-act="csv" data-id="${e.id}">CSV exportieren</button></div>${uebersicht}`;
}

/* Für wen startet die Staffel? Ein Verein, oder mehrere über eine StG. */
function staffelStart(s) {
  const vereine = [...new Set(s.laeufer.map(mitglied).filter(Boolean).map(m => m.verein))];
  if (vereine.length < 2) return { name: verein(vereine[0] || S.team.verein)?.name || '' };
  const stg = stgFinden(S.stg, vereine, s.klasse), kurz = vereine.map(v => verein(v)?.kurz || '?').join(' + ');
  return stg ? { name: stg.name, stg } : { name: kurz, fehler: `${kurz} laufen zusammen, aber für „${s.klasse || 'ohne Klasse'}“ ist keine Startgemeinschaft eingetragen` };
}

function tabStaffeln(e) {
  const alle = S.staffeln[e.id] || [];
  const liste = istTrainer() ? alle : alle.filter(s => s.laeufer.includes(S.currentUser) || s.ersatz.includes(S.currentUser));
  const nameZeigen = mid => istTrainer() || mid === S.currentUser || S.team.staffelpartnerSichtbar;
  const jahr = eventJahr(e);
  const zugesagt = new Set(Object.entries(S.antworten[e.id] || {}).filter(([, a]) => a === 'ja').map(([m]) => m));
  const einsatz = {};
  alle.forEach(s => s.laeufer.filter(Boolean).forEach(m => { (einsatz[m] ??= []).push(s); }));

  const karten = liste.map(s => {
    const def = STAFFELN.find(x => x.name === s.disziplin) || { legs: s.laeufer.length || 4 };
    while (s.laeufer.length < def.legs) s.laeufer.push('');
    const warn = [];
    const ids = s.laeufer.filter(Boolean);
    const start = staffelStart(s);
    if (start.fehler) warn.push(start.fehler);
    if (ids.length < def.legs) warn.push(`${def.legs - ids.length} Position(en) unbesetzt`);
    if (new Set(ids).size !== ids.length) warn.push('Eine Person ist doppelt eingeteilt');
    ids.forEach(mid => {
      const m = mitglied(mid); if (!m) return;
      if (!zugesagt.has(mid)) warn.push(`${m.name} hat nicht zugesagt`);
      const k = ak(m, jahr);
      if (s.klasse && !s.klasse.includes(k.gruppe) && !s.klasse.includes(k.kurz)) warn.push(`${m.name} ist ${k.kurz} – startet höher/anders als ${s.klasse}?`);
      if (s.klasse && /^[MW]/.test(s.klasse) && !s.disziplin.includes('Mixed') && s.klasse[0] !== (m.geschlecht === 'w' ? 'W' : 'M')) warn.push(`${m.name}: Geschlecht passt nicht zur Klasse ${s.klasse}`);
      const andere = (einsatz[mid] || []).filter(x => x !== s && x.disziplin === s.disziplin);
      if (andere.length) warn.push(`${m.name} läuft auch in ${andere.map(x => x.klasse + ' ' + x.name).join(', ')}`);
    });
    const opt = (sel, leerText) => `<option value="">${leerText}</option>` +
      athletenOptionen(m => `<option value="${m.id}" ${m.id === sel ? 'selected' : ''}>${zugesagt.has(m.id) ? '✓ ' : '· '}${esc(m.name)} (${esc(ak(m, jahr).kurz)})</option>`, [...athleten(), ...(sel && !athleten().some(m => m.id === sel) && mitglied(sel) ? [mitglied(sel)] : [])]);
    return `<div class="staffel">
      <div class="kopf"><h3>${esc(s.disziplin)} <span class="badge blau">${esc(s.klasse || 'offen')}</span> <span class="muted">${esc(s.name)}</span>${start.stg ? ` <span class="badge fremd">${esc(start.stg.name)}</span>` : ''}</h3>
        ${istTrainer() ? `<span><button class="btn klein" data-act="staffelEdit" data-e="${e.id}" data-s="${s.id}">✎</button><button class="btn klein gefahr" data-act="staffelDel" data-e="${e.id}" data-s="${s.id}">🗑</button></span>` : ''}</div>
      <ol class="legs">${s.laeufer.map((mid, i) => `<li><span class="leg-nr">${i + 1}</span>
        ${istTrainer() ? `<select data-act="leg" data-e="${e.id}" data-s="${s.id}" data-i="${i}">${opt(mid, '– frei –')}</select>
          ${i > 0 ? `<button class="btn klein ghost" data-act="legHoch" data-e="${e.id}" data-s="${s.id}" data-i="${i}" title="Nach oben">↑</button>` : '<span class="platzhalter"></span>'}`
          : (!mitglied(mid) ? '<span class="muted">– frei –</span>' : nameZeigen(mid) ? `${avatar(mitglied(mid), true)} <b ${mid === S.currentUser ? 'class="ich"' : ''}>${esc(mitglied(mid).name)}</b>` : '<span class="muted">Teamkolleg/in</span>')}
      </li>`).join('')}</ol>
      <div class="ersatz"><span class="muted">Ersatz:</span> ${istTrainer()
        ? `<select data-act="ersatz" data-e="${e.id}" data-s="${s.id}">${opt('', '+ Ersatz hinzufügen')}</select>` : ''}
        ${s.ersatz.map(mid => mitglied(mid) ? `<span class="pill">${esc(nameZeigen(mid) ? mitglied(mid).name : 'Teamkolleg/in')}${istTrainer() ? ` <button class="x" data-act="ersatzDel" data-e="${e.id}" data-s="${s.id}" data-m="${mid}" aria-label="entfernen">×</button>` : ''}</span>` : '').join('') || (istTrainer() ? '' : '<span class="muted">–</span>')}
      </div>
      ${!istTrainer() ? '' : warn.length ? `<ul class="warnungen">${[...new Set(warn)].map(w => `<li>⚠️ ${esc(w)}</li>`).join('')}</ul>` : '<div class="ok-zeile">✓ Staffel vollständig</div>'}
    </div>`;
  }).join('');

  const meinEinsatz = (einsatz[S.currentUser] || []).map(s => `${s.disziplin} ${s.klasse} (Position ${s.laeufer.indexOf(S.currentUser) + 1})`);
  return `${meinEinsatz.length ? `<div class="hinweis gruen">Du läufst: <b>${esc(meinEinsatz.join(', '))}</b></div>` : ''}
    <div class="kopf"><h3>Staffeln <span class="muted">(${liste.length})</span></h3>${istTrainer() ? `<button class="btn primary" data-act="staffelNeu" data-e="${e.id}">+ Staffel</button>` : ''}</div>
    ${istTrainer() ? '<p class="muted klein">✓ = hat zugesagt. Reihenfolge = Laufposition. Warnungen prüfen Zusage, Altersklasse, Geschlecht, Doppelstarts und Startgemeinschaft.</p>' : ''}
    ${karten || `<p class="leer">${istTrainer() ? 'Noch keine Staffeln aufgestellt.' : 'Du bist (noch) in keiner Staffel eingeteilt.'}</p>`}`;
}

/* Chat: Trainer schreiben an alle. Athleten schreiben nur an die Trainer und sehen nur eigene + Trainer-Nachrichten. */
function tabChat(e) {
  const k = (S.kommentare[e.id] || []).map((c, i) => ({ ...c, i })).filter(c => istTrainer() || c.von === S.currentUser || istStab(mitglied(c.von)));
  return `<p class="muted klein">${istTrainer() ? 'Deine Nachrichten sehen alle. Nachrichten von Athleten sehen nur die Trainer.' : 'Trainer-Nachrichten gehen an alle. Deine Nachrichten sehen nur die Trainer.'}</p>
  <div class="chat">${k.map(c => {
    const m = mitglied(c.von); const meins = c.von === S.currentUser;
    const privat = m && !istStab(m);
    return `<div class="msg ${meins ? 'meins' : ''}">${avatar(m, true)}<div class="blase ${privat ? 'privat' : ''}"><div class="klein muted">${esc(m?.name || 'Unbekannt')} · ${new Date(c.ts).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })}${privat ? ' · 🔒 nur Trainer' : ''}
      ${meins || istTrainer() ? ` <button class="x" data-act="kommentarDel" data-e="${e.id}" data-i="${c.i}" aria-label="löschen">×</button>` : ''}</div>${esc(c.text).replace(/\n/g, '<br>')}</div></div>`;
  }).join('') || '<p class="leer">Noch keine Nachrichten.</p>'}</div>
  <form class="chat-form" data-form="kommentar" data-e="${e.id}"><textarea name="text" rows="2" placeholder="${istTrainer() ? 'Nachricht an alle…' : 'Nachricht an die Trainer…'}" required></textarea><button class="btn primary">Senden</button></form>`;
}

function viewMeine() {
  const u = ich();
  const kommend = [...S.events].filter(e => !vorbei(e)).sort((a, b) => a.date.localeCompare(b.date));
  const offen = kommend.filter(e => !antwortVon(e.id, u.id));
  const fristen = kommend.filter(e => e.meldeschluss && !meldeschlussVorbei(e) && einzelDisz(e).length && antwortVon(e.id, u.id) !== 'nein' && !(S.meldungen[e.id]?.[u.id] || []).length);
  const starts = kommend.flatMap(e => [
    ...(S.meldungen[e.id]?.[u.id] || []).map(x => ({ e, txt: x.d + (x.best ? ` (PB ${x.best})` : '') })),
    ...(S.staffeln[e.id] || []).filter(s => s.laeufer.includes(u.id)).map(s => ({ e, txt: `${s.disziplin} ${s.klasse}, Position ${s.laeufer.indexOf(u.id) + 1}` })),
    ...(S.staffeln[e.id] || []).filter(s => s.ersatz.includes(u.id)).map(s => ({ e, txt: `Ersatz ${s.disziplin} ${s.klasse}` }))]);
  const zeile = (e, rechts) => `<a class="zeile klickbar" href="#/termin/${e.id}"><span class="grow"><b>${esc(e.titel)}</b><br><span class="muted klein">${datum(e.date)}</span></span>${rechts}</a>`;
  return `<div class="kopf"><h1>Hallo ${esc(u.name.split(' ')[0])}</h1></div>
    ${u.rolle === 'athlet' ? `<p class="muted">${esc(ak(u).einzel)} · Jahrgang ${esc(u.jahrgang)} · Saison ${S.team.saisonJahr}</p>` : ''}
    <section class="karte"><h3>Offene Antworten (${offen.length})</h3>${offen.length ? `<div class="liste">${offen.map(e => zeile(e, antwortKnoepfe(e.id, ''))).join('')}</div>` : '<p class="muted">Alles beantwortet 👍</p>'}</section>
    ${planPersonen(u).map(planKarte).join('')}
    ${u.rolle === 'athlet' ? `<section class="karte"><h3>Meldefristen ohne Meldung (${fristen.length})</h3>${fristen.length ? `<div class="liste">${fristen.map(e => zeile(e, fristBadge(e))).join('')}</div>` : '<p class="muted">Keine offenen Fristen.</p>'}</section>
    ${(() => { const pb = Object.values(bestleistungen(u.id)); const erg = ergebnisseVon(u.id).slice(0, 10);
      return `<section class="karte"><h3>🏅 Meine Bestleistungen</h3>${pb.length ? `<table class="tab"><tbody>${pb.sort((a, b) => a.d.localeCompare(b.d, 'de')).map(r => `<tr><td>${esc(r.d)}</td><td class="r"><b>${esc(r.ergebnis)}</b></td><td class="muted klein">${esc(r.e.titel)}, ${datum(r.e.date)}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">Noch keine Ergebnisse eingetragen. Die Trainer tragen sie nach dem Wettkampf ein.</p>'}
        ${erg.length ? `<h4>Letzte Ergebnisse</h4><table class="tab"><tbody>${erg.map(r => `<tr><td><a href="#/termin/${r.e.id}/meldungen">${esc(r.e.titel)}</a><br><span class="muted klein">${datum(r.e.date)}</span></td><td>${esc(r.d)}</td><td class="r"><b>${esc(r.ergebnis)}</b>${r.platz ? `<br><span class="muted klein">${esc(r.platz)}. Platz</span>` : ''}</td></tr>`).join('')}</tbody></table>` : ''}</section>`; })()}
    <section class="karte"><h3>Meine Starts</h3>${starts.length ? `<table class="tab"><tbody>${starts.map(s => `<tr><td><a href="#/termin/${s.e.id}">${esc(s.e.titel)}</a><br><span class="muted klein">${datum(s.e.date)}</span></td><td>${esc(s.txt)}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">Noch keine Starts gemeldet.</p>'}</section>`
    : trainerUebersicht(kommend)}`;
}

function trainerUebersicht(kommend) {
  const wk = kommend.filter(e => e.typ === 'wettkampf');
  return `<section class="karte"><h3>Wettkämpfe im Blick</h3>${wk.length ? `<table class="tab"><thead><tr><th>Termin</th><th>Frist</th><th class="r">Zusagen</th><th class="r">Starts</th><th class="r">Staffeln</th></tr></thead><tbody>${wk.map(e => {
    const starts = Object.entries(S.meldungen[e.id] || {}).reduce((n, [mid, l]) => n + (darfSehen(mitglied(mid)) ? l.length : 0), 0);
    const st = S.staffeln[e.id] || [];
    const voll = st.filter(s => s.laeufer.every(Boolean)).length;
    return `<tr><td><a href="#/termin/${e.id}">${esc(e.titel)}</a><br><span class="muted klein">${datum(e.date)}</span></td><td>${fristBadge(e) || '–'}</td><td class="r">${Object.entries(S.antworten[e.id] || {}).filter(([mid, a]) => a === 'ja' && darfSehen(mitglied(mid))).length}</td><td class="r">${starts}</td><td class="r">${voll}/${st.length}</td></tr>`;
  }).join('')}</tbody></table>` : '<p class="muted">Keine anstehenden Wettkämpfe.</p>'}</section>`;
}

let infoEbene = 'wiesbaden', infoAk = 'alle';
function viewInfos() {
  const u = ich();
  const meineGruppe = u.rolle === 'athlet' ? ak(u, 2027).gruppe : null;
  const imKalender = m => S.events.find(e => e.date === m.von && e.titel === m.titel);
  const relevant = m => akPasst(m, infoAk);
  const vereinsTermine = infoEbene === 'wiesbaden';
  const meisterschaften = MEISTERSCHAFTEN.filter(m => (infoEbene === 'jugend' ? m.ak.some(a => /^U(16|18|20)$/.test(a)) : m.ebene === infoEbene) && relevant(m))
    .sort((a, b) => a.von.localeCompare(b.von));
  const zeitraum = m => m.bis ? `${datum(m.von).replace(/ \d{4}$/, '')} – ${datum(m.bis)}` : datum(m.von);
  const quellen = [...QUELLEN.filter(q => q.ebene === infoEbene), ...(S.links || []).filter(q => q.ebene === infoEbene)];
  const arten = [...new Set(quellen.map(q => q.art))];
  return `<div class="kopf"><h1>Infos & Ergebnisse</h1></div>
    <p class="muted">Die wichtigsten Seiten für Termine, Meldungen, Ergebnisse und Bestenlisten, von Wiesbaden bis zur Deutschen Meisterschaft.</p>
    <div class="chips">${Object.entries(EBENEN).map(([k, v]) => `<button class="chip ${infoEbene === k ? 'aktiv' : ''}" data-act="infoEbene" data-k="${k}">${v.name}</button>`).join('')}</div>
    <p class="hinweis">${esc(EBENEN[infoEbene].text)}</p>

    ${`<section class="karte"><div class="kopf"><h3>${vereinsTermine ? 'Termine der Vereine 2027' : 'Meisterschaften 2027'}</h3>
      <select data-act="infoAk" aria-label="Altersklasse">${AK_FILTER.map(a => `<option value="${a}" ${infoAk === a ? 'selected' : ''}>${a === 'alle' ? 'Alle Altersklassen' : a}</option>`).join('')}</select></div>
      ${meineGruppe ? `<p class="muted klein">Du startest 2027 in der ${esc(meineGruppe)}.</p>` : ''}
      ${meisterschaften.length ? `<div class="liste">${meisterschaften.map(m => {
        const t = tageBis(m.von), drin = imKalender(m);
        return `<div class="zeile ${t < 0 ? 'alt' : ''}"><span class="grow"><b>${esc(m.titel)}</b>${m.halle ? ' <span class="badge grau">Halle</span>' : ''}${meineGruppe && m.ak.includes(meineGruppe) ? ' <span class="badge gruen">deine AK</span>' : ''}<br>
          <span class="muted klein">📅 ${zeitraum(m)} · 📍 ${esc(m.ort)} · ${esc(akText(m))}${t >= 0 ? ` · in ${t} Tagen` : ' · vorbei'}</span></span>
          ${drin ? `<a class="btn klein" href="#/termin/${drin.id}">✓ im Kalender</a>` : istTrainer() && t >= 0 ? `<button class="btn klein" data-act="msUebernehmen" data-titel="${esc(m.titel)}" data-von="${m.von}">+ Termin</button>` : ''}</div>`;
      }).join('')}</div>` : '<p class="muted">Keine Termine für diese Auswahl.</p>'}
      <p class="muted klein">${esc(EBENEN[infoEbene].stand)} Orte „n. n.“ stehen noch nicht fest. Maßgeblich ist immer die Ausschreibung.</p></section>`}

    ${arten.map(a => `<section class="karte"><h3>${esc(a)}</h3><div class="liste">${quellen.filter(q => q.art === a).map(q => `
      <div class="zeile quelle"><a class="grow" href="${esc(q.url)}" target="_blank" rel="noopener"><b>${esc(q.titel)} ↗</b><br><span class="muted klein">${esc(q.wofuer || q.url)}</span></a>
      ${q.eigen && istTrainer() ? `<button class="btn klein ghost" data-act="linkDel" data-id="${q.id}" aria-label="Link löschen">🗑</button>` : ''}</div>`).join('')}</div></section>`).join('')}

    ${istTrainer() ? `<section class="karte"><h3>Eigenen Link hinzufügen</h3><form data-form="link" class="formular">
      <div class="zwei"><label>Titel<input name="titel" required placeholder="z. B. Vereinsseite"></label><label>Adresse<input name="url" type="url" required placeholder="https://…"></label></div>
      <div class="zwei"><label>Rubrik<input name="art" value="Verein" list="arten"><datalist id="arten">${['Termine', 'Ergebnisse', 'Meldung', 'Bestenliste', 'Regeln', 'Verein'].map(a => `<option value="${a}">`).join('')}</datalist></label>
      <label>Beschreibung<input name="wofuer" placeholder="optional"></label></div>
      <button class="btn primary">Hinzufügen (Ebene ${esc(EBENEN[infoEbene].name)})</button></form></section>` : ''}
    <p class="muted klein">Ergebnisse direkt in die App zu laden geht über die LADV-Schnittstelle. Dafür braucht der Verein einen API-Schlüssel, den die Verantwortlichen bei LADV freigeben müssen.</p>`;
}

function viewTeam() {
  const trainer = trainerListe();
  if (!istTrainer()) {
    return `<div class="kopf"><h1>Trainer</h1></div><p class="muted">Bei Fragen zu Meldungen oder Staffeln schreib deinen Trainern im Chat des Termins.</p>
      <section class="karte"><div class="liste">${trainer.map(m => `<div class="zeile">${avatar(m)}<span class="grow">${esc(m.name)}<br><span class="muted klein">${ROLLEN[m.rolle]}${istFremd(m) ? ' · ' + esc(verein(m.verein).kurz) : ''}</span></span></div>`).join('')}</div></section>`;
  }
  const gruppen = {};
  athleten().forEach(m => (gruppen[ak(m).kurz] ??= []).push(m));
  const reihe = m => `<div class="zeile">${avatar(m)}<span class="grow">${esc(m.name)}${vereinBadge(m)}<br><span class="muted klein">${istStab(m) ? ROLLEN[m.rolle] : `Jg. ${esc(m.jahrgang)} · ${esc(ak(m).einzel)}`}${m.gruppe ? ' · ' + esc(m.gruppe) : ''}</span></span>
    ${istAdmin() ? `<code class="code" title="Zugangscode">${esc(m.code || '–')}</code><button class="btn klein" data-act="mitgliedEdit" data-id="${m.id}">✎</button>` : ''}</div>`;
  return `<div class="kopf"><h1>Team</h1>${istAdmin() ? '<button class="btn primary" data-act="mitgliedNeu">+ Mitglied</button>' : ''}</div>
    <p class="muted">${athleten().length} Athleten · ${trainer.length} Trainer · Altersklassen für Saison ${S.team.saisonJahr}</p>
    ${istAdmin() ? '<div class="hinweis">Gib jedem Mitglied seinen Zugangscode. Athleten sehen nur sich selbst und die Trainer. Trainer sehen den eigenen Verein und Partnervereine einer gemeinsamen Startgemeinschaft.</div>' : ''}
    <section class="karte"><h3>Trainer</h3><div class="liste">${trainer.map(reihe).join('')}</div></section>
    ${Object.keys(gruppen).sort().map(g => `<section class="karte"><h3>${esc(g)} <span class="muted">(${gruppen[g].length})</span></h3><div class="liste">${gruppen[g].map(reihe).join('')}</div></section>`).join('')}`;
}

function viewEinstellungen() {
  const u = ich();
  const profil = `<section class="karte"><h3>Mein Zugang</h3><p>${avatar(u, true)} <b>${esc(u.name)}</b> · ${ROLLEN[u.rolle]}${u.gruppe ? ' · Gruppe ' + esc(u.gruppe) : ''}</p>
    <p class="muted klein">Rollen: <b>Admin</b> verwaltet Mitglieder, Zugangscodes und Einstellungen und sieht alles. <b>Trainer</b> legen Termine an, melden, besetzen Staffeln und sehen die Athleten des eigenen Vereins und der Partnervereine. <b>Athleten</b> sehen nur ihre eigenen Antworten, Meldungen und Staffeln sowie die Trainer.</p>
    <button class="btn" data-act="abmelden">Abmelden</button></section>${installHilfe()}`;
  if (!istTrainer()) return `<div class="kopf"><h1>Mehr</h1></div>${profil}`;
  return `<div class="kopf"><h1>Mehr</h1></div>${profil}
    ${istAdmin() ? `<section class="karte"><h3>Team</h3><form data-form="team" class="formular">
      <label>Teamname<input name="name" value="${esc(S.team.name)}" required></label>
      <label>Eigener Verein<select name="verein">${S.vereine.map(v => `<option value="${esc(v.id)}" ${v.id === S.team.verein ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select></label>
      <label>Saisonjahr (für Altersklassen)<input name="saisonJahr" type="number" min="2000" max="2100" value="${esc(S.team.saisonJahr)}" required></label>
      <label class="cb"><input type="checkbox" name="staffelpartnerSichtbar" ${S.team.staffelpartnerSichtbar ? 'checked' : ''}> Athleten sehen die Namen ihrer Staffelpartner</label>
      <button class="btn primary">Speichern</button></form></section>` : ''}
    ${istAdmin() ? `<section class="karte"><div class="kopf"><h3>Vereine</h3><button class="btn klein" data-act="vereinNeu">+ Verein</button></div>
      <div class="liste">${S.vereine.map(v => { const n = S.members.filter(m => m.verein === v.id).length; return `<div class="zeile">${FARBE_JE_VEREIN ? `<span class="vereinsfarbe" style="background:${(FARBEN[v.farbe] || FARBEN.wlv).farbe}"></span>` : ''}<span class="grow"><b>${esc(v.kurz)}</b> · ${esc(v.name)}<br><span class="muted klein">${n} ${n === 1 ? 'Mitglied' : 'Mitglieder'}${v.id === S.team.verein ? ' · eigener Verein' : ''}</span></span><button class="btn klein" data-act="vereinEdit" data-id="${esc(v.id)}" aria-label="${esc(v.kurz)} bearbeiten">✎</button></div>`; }).join('')}</div>
      <div class="kopf trenn"><h3>Startgemeinschaften</h3><button class="btn klein" data-act="stgNeu">+ StG</button></div>
      ${S.stg.length ? `<div class="liste">${S.stg.map(g => `<div class="zeile"><span class="grow"><b>${esc(g.name)}</b><br><span class="muted klein">${esc(g.vereine.map(v => verein(v)?.kurz || '?').join(' + '))} · ${esc(g.klassen.map(k => STG_KLASSEN[k]).join(', '))}</span></span><button class="btn klein" data-act="stgEdit" data-id="${esc(g.id)}" aria-label="${esc(g.name)} bearbeiten">✎</button></div>`).join('')}</div>` : '<p class="muted">Noch keine eingetragen.</p>'}
      <p class="muted klein">Trage hier nur Startgemeinschaften ein, die der Landesverband genehmigt hat. Sie gelten für Staffeln und Mannschaften, im Einzel startet jeder für den Stammverein. Trainer der Partnervereine sehen dadurch gegenseitig ihre Athleten.</p></section>` : ''}
    ${istAdmin() ? `<section class="karte"><h3>Daten sichern</h3>
      <p class="muted">Die Daten liegen in diesem Browser. Der Export enthält <b>alle</b> Daten inklusive Zugangscodes, gib ihn also nicht weiter, sondern nutze ihn als Sicherung oder für einen Gerätewechsel.</p>
      <div class="aktionen"><button class="btn primary" data-act="export">Daten exportieren (JSON)</button>
      <label class="btn">Daten importieren<input type="file" accept=".json,application/json" data-act="import" hidden></label></div>
    </section>` : ''}
    ${istAdmin() ? `<section class="karte"><h3>Zurücksetzen</h3><div class="aktionen">
      <button class="btn" data-act="demo">Demo-Daten laden</button>
      <button class="btn gefahr" data-act="leeren">Alles löschen &amp; neu starten</button></div></section>` : ''}
    <section class="karte"><h3>Disziplinen-Katalog</h3>${Object.entries(DISZIPLINEN).map(([k, l]) => `<p><b>${k}:</b> <span class="muted">${l.join(', ')}</span></p>`).join('')}
      <p><b>Staffeln:</b> <span class="muted">${STAFFEL_NAMEN.join(', ')}</span></p></section>`;
}

/* ---------- Formulare ---------- */
function terminForm(e = {}) {
  const gewaehlt = new Set(e.disziplinen || []);
  const cb = d => `<label class="cb"><input type="checkbox" name="disz" value="${esc(d)}" ${gewaehlt.has(d) ? 'checked' : ''}>${esc(d)}</label>`;
  return `<div class="formular">
    <label>Titel<input name="titel" value="${esc(e.titel)}" required placeholder="z. B. Kreismeisterschaften"></label>
    <div class="zwei"><label>Art<select name="typ">${Object.entries(TYP).map(([k, v]) => `<option value="${k}" ${e.typ === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label>Ort<input name="ort" value="${esc(e.ort)}"></label></div>
    <div class="zwei"><label>Datum<input type="date" name="date" value="${esc(e.date)}" required></label>
    <label>Letzter Tag<input type="date" name="bis" value="${esc(e.bis)}"><small class="muted">nur bei mehreren Tagen</small></label></div>
    <label>Uhrzeit<input type="time" name="time" value="${esc(e.time)}"></label>
    <div class="zwei"><label>Meldeschluss<input type="date" name="meldeschluss" value="${esc(e.meldeschluss)}"></label>
    <label>Max. Disziplinen pro Person<input type="number" min="0" max="10" name="maxDisziplinen" value="${esc(e.maxDisziplinen || 0)}"><small class="muted">0 = unbegrenzt</small></label></div>
    <div class="zwei"><label>Link Ausschreibung / Meldung<input type="url" name="ausschreibungLink" value="${esc(e.ausschreibungLink)}" placeholder="https://ladv.de/…"></label>
    <label>Link Ergebnisse<input type="url" name="ergebnisLink" value="${esc(e.ergebnisLink)}" placeholder="https://…"></label></div>
    <label>Infos<textarea name="info" rows="3" placeholder="Abfahrt, Startpass, Gebühren…">${esc(e.info)}</textarea></label>
    <fieldset><legend>Ausgeschriebene Disziplinen</legend>
      ${Object.entries(DISZIPLINEN).map(([k, l]) => `<details ${l.some(d => gewaehlt.has(d)) ? 'open' : ''}><summary>${k}</summary><div class="cb-grid">${l.map(cb).join('')}</div></details>`).join('')}
      <details ${STAFFEL_NAMEN.some(d => gewaehlt.has(d)) ? 'open' : ''}><summary>Staffeln</summary><div class="cb-grid">${STAFFEL_NAMEN.map(cb).join('')}</div></details>
      <label>Weitere (kommagetrennt)<input name="extra" value="${esc([...gewaehlt].filter(d => !Object.values(DISZIPLINEN).flat().includes(d) && !STAFFEL_NAMEN.includes(d)).join(', '))}"></label>
    </fieldset></div>`;
}
function terminAusForm(fd, alt = {}) {
  const extra = String(fd.get('extra') || '').split(',').map(s => s.trim()).filter(Boolean);
  return { ...alt, titel: fd.get('titel').trim(), typ: fd.get('typ'), ort: fd.get('ort').trim(), date: fd.get('date'), bis: fd.get('bis') > fd.get('date') ? fd.get('bis') : '', time: fd.get('time'),
    meldeschluss: fd.get('meldeschluss'), ausschreibungLink: fd.get('ausschreibungLink').trim(), ergebnisLink: fd.get('ergebnisLink').trim(), maxDisziplinen: Number(fd.get('maxDisziplinen')) || 0, info: fd.get('info').trim(),
    disziplinen: [...new Set([...fd.getAll('disz'), ...extra])] };
}

function mitgliedForm(m = { jahrgang: S.team.saisonJahr - 14, geschlecht: 'w', rolle: 'athlet', code: neuerCode() }) {
  return `<div class="formular">
    <label>Name<input name="name" value="${esc(m.name)}" required></label>
    <div class="zwei"><label>Jahrgang<input type="number" name="jahrgang" min="1920" max="2100" value="${esc(m.jahrgang)}" required></label>
    <label>Geschlecht<select name="geschlecht"><option value="w" ${m.geschlecht === 'w' ? 'selected' : ''}>weiblich</option><option value="m" ${m.geschlecht === 'm' ? 'selected' : ''}>männlich</option></select></label></div>
    <div class="zwei"><label>Rolle<select name="rolle">${Object.entries(ROLLEN).map(([k, v]) => `<option value="${k}" ${m.rolle === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label>Verein<select name="verein">${S.vereine.map(v => `<option value="${esc(v.id)}" ${v.id === (m.verein || S.team.verein) ? 'selected' : ''}>${esc(v.kurz)}</option>`).join('')}</select></label></div>
    <label>Trainingsgruppe<input name="gruppe" value="${esc(m.gruppe)}" placeholder="z. B. Sprint"><small class="muted">freiwillig, nur zur Info</small></label>
    <label>Persönlich betreut von<select name="betreuer"><option value="">–</option>${S.members.filter(istStab).sort(nachName).map(t => `<option value="${t.id}" ${t.id === m.betreuer ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select><small class="muted">nur für Athleten: erscheint bei dieser Person unter „Meine“</small></label>
    <fieldset><legend>Hauptdisziplinen (nur für Athleten)</legend>${Object.entries(DISZIPLINEN).map(([k, l]) => `<details ${l.some(d => m.disziplinen?.includes(d)) ? 'open' : ''}><summary>${k}</summary><div class="cb-grid">${l.map(d => `<label class="cb"><input type="checkbox" name="hauptdisz" value="${esc(d)}" ${m.disziplinen?.includes(d) ? 'checked' : ''}>${esc(d)}</label>`).join('')}</div></details>`).join('')}</fieldset>
    <label>Zugangscode<input name="code" value="${esc(m.code || neuerCode())}" required minlength="4" autocomplete="off"><small class="muted">Damit meldet sich die Person an. Eindeutig halten.</small></label></div>`;
}

function vereinForm(v = {}) {
  return `<div class="formular"><label>Name<input name="name" value="${esc(v.name)}" required></label>
    <div class="zwei"><label>Kürzel<input name="kurz" value="${esc(v.kurz)}" maxlength="6" required placeholder="z. B. WLV"></label>
    ${FARBE_JE_VEREIN ? `<label>Farbe<select name="farbe">${Object.entries(FARBEN).map(([k, f]) => `<option value="${k}" ${v.farbe === k ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}</select></label>` : `<input type="hidden" name="farbe" value="${esc(v.farbe || 'wlv')}">`}</div></div>`;
}
const vereinAusForm = fd => ({ name: fd.get('name').trim(), kurz: fd.get('kurz').trim(), farbe: fd.get('farbe') });
function stgForm(g = { vereine: [S.team.verein], klassen: [] }) {
  const cb = (feld, wert, text, an) => `<label class="cb"><input type="checkbox" name="${feld}" value="${esc(wert)}" ${an ? 'checked' : ''}>${esc(text)}</label>`;
  return `<div class="formular"><label>Name der StG<input name="name" value="${esc(g.name)}" required maxlength="30" placeholder="z. B. StG Wiesbaden"></label>
    <fieldset><legend>Vereine (2 oder 3)</legend><div class="cb-grid">${S.vereine.map(v => cb('vereine', v.id, v.kurz, g.vereine.includes(v.id))).join('')}</div></fieldset>
    <fieldset><legend>Klassen</legend><div class="cb-grid">${Object.entries(STG_KLASSEN).map(([k, t]) => cb('klassen', k, t, g.klassen.includes(k))).join('')}</div></fieldset></div>`;
}
function stgSpeichern(fd, alt) {
  const neuStg = { id: alt?.id || uid('g'), name: fd.get('name').trim(), vereine: fd.getAll('vereine'), klassen: fd.getAll('klassen') };
  const fehler = stgPruefen(S.stg, neuStg, alt); if (fehler) { toast(fehler); return false; }
  if (alt) Object.assign(alt, neuStg); else S.stg.push(neuStg);
  speichern(); neu(); toast('Gespeichert');
}

function staffelForm(e, s = {}) {
  const diss = staffelDisz(e).length ? staffelDisz(e) : STAFFEL_NAMEN;
  const klassen = ['WK U12', 'MK U12', 'WK U14', 'MK U14', 'WJ U16', 'MJ U16', 'WJ U18', 'MJ U18', 'WJ U20', 'MJ U20', 'Frauen', 'Männer', 'Mixed'];
  return `<div class="formular">
    <label>Staffel<select name="disziplin">${diss.map(d => `<option ${s.disziplin === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select></label>
    <div class="zwei"><label>Klasse<input name="klasse" list="klassen" value="${esc(s.klasse)}" placeholder="z. B. WJ U16"><datalist id="klassen">${klassen.map(k => `<option value="${k}">`).join('')}</datalist></label>
    <label>Bezeichnung<input name="name" value="${esc(s.name || 'Staffel I')}"></label></div></div>`;
}

/* ---------- Aktionen ---------- */
function findeStaffel(eid, sid) { return (S.staffeln[eid] || []).find(s => s.id === sid); }

/* Aktionen, die nur Trainer bzw. nur Admins ausführen dürfen */
const NUR_TRAINER = ['msUebernehmen', 'linkDel', 'ergebnis', 'terminNeu', 'terminEdit', 'terminKopie', 'terminDel', 'meldenFuer', 'csv', 'staffelNeu', 'staffelEdit', 'staffelDel', 'leg', 'legHoch', 'ersatz', 'ersatzDel'];
/* Der Export enthält alle Zugangscodes, auch die der Admins. */
const NUR_ADMIN = ['vereinNeu', 'vereinEdit', 'stgNeu', 'stgEdit', 'mitgliedNeu', 'mitgliedEdit', 'export', 'import', 'demo', 'leeren'];
function erlaubt(act, d) {
  if (['vormerken', 'vormerkenAlle', 'planIcs'].includes(act)) return d.m === S.currentUser || (istTrainer() && darfSehen(mitglied(d.m)));
  if (NUR_ADMIN.includes(act)) return istAdmin();
  if (NUR_TRAINER.includes(act)) return istTrainer();
  if (act === 'antwort') return d.m === S.currentUser || (istTrainer() && darfSehen(mitglied(d.m)));
  return true;
}
const AKTIONEN = {
  infoEbene: d => { infoEbene = d.k; neu(); },
  infoAk: (d, el) => { infoAk = el.value; neu(); },
  msUebernehmen: d => {
    const m = MEISTERSCHAFTEN.find(x => x.titel === d.titel && x.von === d.von); if (!m) return;
    const quelle = QUELLEN.find(q => q.ebene === m.ebene && q.art === 'Termine');
    const e = { id: uid('e'), typ: 'wettkampf', titel: m.titel, ort: m.ort, date: m.von, bis: m.bis || '', time: '', meldeschluss: '', maxDisziplinen: 0, disziplinen: [],
      ausschreibungLink: m.url || EBENEN[m.ebene].ausschreibungen,
      info: `Altersklassen: ${akText(m)}. Meldeschluss und Disziplinen aus der Ausschreibung übernehmen.${quelle ? '\nTerminquelle: ' + quelle.url : ''}` };
    vormerkungenUebernehmen(m, e);
    S.events.push(e); speichern(); location.hash = `#/termin/${e.id}`; toast('Termin angelegt – Meldeschluss und Disziplinen ergänzen');
  },
  ...KALENDER_AKTIONEN,
  ...PLANUNG_AKTIONEN,
  linkDel: d => { S.links = (S.links || []).filter(l => l.id !== d.id); speichern(); neu(); },
  ergebnis: (d, el) => {
    const x = (S.meldungen[d.e]?.[d.m] || []).find(x => x.d === d.d); if (!x) return;
    x[d.feld] = el.value.trim(); speichern(); toast('Ergebnis gespeichert');
  },
  abmelden: () => { S.currentUser = null; kalAk = null; kalNaehe = null; speichern(); location.hash = '#/termine'; neu(); },
  ersterTrainer: () => dialog('Admin anlegen', mitgliedForm({ jahrgang: 1985, geschlecht: 'w', rolle: 'admin', code: neuerCode() }), fd => {
    const m = { id: uid('m'), ...mitgliedAusForm(fd) }; S.members.push(m); S.currentUser = m.id; speichern(); neu();
  }),
  filter: d => { filter = d.f; neu(); },
  antwort: d => { setAntwort(d.e, d.m, d.a); neu(); },
  terminNeu: () => dialog('Neuer Termin', terminForm({ typ: 'wettkampf', time: '10:00' }), fd => {
    const e = terminAusForm(fd, { id: uid('e') }); S.events.push(e); speichern(); location.hash = `#/termin/${e.id}`; toast('Termin angelegt');
  }),
  terminEdit: d => { const e = termin(d.id); dialog('Termin bearbeiten', terminForm(e), fd => { Object.assign(e, terminAusForm(fd, e)); speichern(); neu(); toast('Gespeichert'); }); },
  terminKopie: d => {
    const e = { ...termin(d.id), id: uid('e'), titel: termin(d.id).titel + ' (Kopie)' };
    S.events.push(e); speichern(); location.hash = `#/termin/${e.id}`; toast('Termin dupliziert – Datum anpassen!');
  },
  terminDel: d => dialog('Termin löschen?', `<p>„${esc(termin(d.id).titel)}“ mit allen Antworten, Meldungen und Staffeln löschen?</p>`, () => {
    S.events = S.events.filter(e => e.id !== d.id);
    ['antworten', 'meldungen', 'staffeln', 'kommentare'].forEach(k => delete S[k][d.id]);
    speichern(); location.hash = '#/termine'; toast('Gelöscht');
  }, 'Löschen'),
  disz: (d, el) => {
    const e = termin(d.e);
    if (meldeschlussVorbei(e) && !istTrainer()) return neu();
    S.meldungen[d.e] ??= {}; const l = (S.meldungen[d.e][meldenFuer] ??= []);
    if (el.checked) {
      if (e.maxDisziplinen && l.length >= e.maxDisziplinen) { toast(`Maximal ${e.maxDisziplinen} Disziplinen`); return neu(); }
      l.push({ d: d.d, best: '' });
      if (!antwortVon(d.e, meldenFuer) && meldenFuer === S.currentUser) setAntwort(d.e, meldenFuer, 'ja');
    } else S.meldungen[d.e][meldenFuer] = l.filter(x => x.d !== d.d);
    if (!S.meldungen[d.e][meldenFuer].length) delete S.meldungen[d.e][meldenFuer];
    speichern(); neu(); toast(el.checked ? `${d.d} gemeldet` : `${d.d} abgemeldet`);
  },
  best: (d, el) => { const x = (S.meldungen[d.e]?.[meldenFuer] || []).find(x => x.d === d.d); if (x) { x.best = el.value.trim(); speichern(); } },
  meldenFuer: (d, el) => { meldenFuer = el.value; neu(); },
  csv: d => {
    const e = termin(d.id); const jahr = eventJahr(e);
    let fremde = 0;
    const rows = [['Disziplin', 'Name', 'Jahrgang', 'Geschlecht', 'Altersklasse', 'Bestleistung', 'Ergebnis', 'Platz', 'Verein', 'Startet für', 'Hinweis']];
    const wer = (m, start) => { const v = verein(m.verein)?.name || ''; return [v, start || v, istFremd(m) ? 'Fremdmeldung' : '']; };
    Object.entries(S.meldungen[e.id] || {}).forEach(([mid, l]) => { const m = mitglied(mid); if (m && darfSehen(m)) l.forEach(x => rows.push([x.d, m.name, m.jahrgang, m.geschlecht, ak(m, jahr).einzel, x.best, x.ergebnis || '', x.platz || '', ...wer(m)])); });
    (S.staffeln[e.id] || []).forEach(s => s.laeufer.forEach((mid, i) => { const m = mitglied(mid); if (m && !darfSehen(m)) fremde++; else if (m) rows.push([`${s.disziplin} ${s.klasse} ${s.name} (Pos. ${i + 1})`, m.name, m.jahrgang, m.geschlecht, ak(m, jahr).einzel, '', '', '', ...wer(m, staffelStart(s).name)]); }));
    rows.splice(1, rows.length, ...rows.slice(1).sort((a, b) => a[0].localeCompare(b[0], 'de') || a[4].localeCompare(b[4])));
    const csv = '\ufeff' + rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
    download(`Meldeliste_${e.titel.replace(/\W+/g, '_')}_${e.date}.csv`, csv, 'text/csv');
    if (fremde) toast('Staffelläufer anderer Vereine sind nicht in der Liste');
  },
  staffelNeu: d => { const e = termin(d.e); dialog('Neue Staffel', staffelForm(e), fd => {
    const def = STAFFELN.find(x => x.name === fd.get('disziplin'));
    (S.staffeln[e.id] ??= []).push({ id: uid('s'), disziplin: fd.get('disziplin'), klasse: fd.get('klasse').trim(), name: fd.get('name').trim(), laeufer: Array(def?.legs || 4).fill(''), ersatz: [] });
    speichern(); neu();
  }); },
  staffelEdit: d => { const e = termin(d.e), s = findeStaffel(d.e, d.s); dialog('Staffel bearbeiten', staffelForm(e, s), fd => {
    s.disziplin = fd.get('disziplin'); s.klasse = fd.get('klasse').trim(); s.name = fd.get('name').trim();
    const legs = STAFFELN.find(x => x.name === s.disziplin)?.legs || 4; s.laeufer = s.laeufer.slice(0, legs);
    speichern(); neu();
  }); },
  staffelDel: d => dialog('Staffel löschen?', '<p>Diese Staffel wirklich löschen?</p>', () => { S.staffeln[d.e] = S.staffeln[d.e].filter(s => s.id !== d.s); speichern(); neu(); }, 'Löschen'),
  leg: (d, el) => { const s = findeStaffel(d.e, d.s); s.laeufer[d.i] = el.value; s.ersatz = s.ersatz.filter(m => m !== el.value); speichern(); neu(); },
  legHoch: d => { const s = findeStaffel(d.e, d.s), i = Number(d.i); [s.laeufer[i - 1], s.laeufer[i]] = [s.laeufer[i], s.laeufer[i - 1]]; speichern(); neu(); },
  ersatz: (d, el) => { const s = findeStaffel(d.e, d.s); if (el.value && !s.ersatz.includes(el.value) && !s.laeufer.includes(el.value)) s.ersatz.push(el.value); else if (s.laeufer.includes(el.value)) toast('Läuft bereits in dieser Staffel'); speichern(); neu(); },
  ersatzDel: d => { const s = findeStaffel(d.e, d.s); s.ersatz = s.ersatz.filter(m => m !== d.m); speichern(); neu(); },
  kommentarDel: d => { S.kommentare[d.e].splice(Number(d.i), 1); speichern(); neu(); },
  vereinNeu: () => dialog('Neuer Verein', vereinForm(), fd => { S.vereine.push({ id: uid('v'), ...vereinAusForm(fd) }); speichern(); neu(); }),
  vereinEdit: d => { const v = verein(d.id), benutzt = v.id === S.team.verein || S.members.some(m => m.verein === v.id) || S.stg.some(g => g.vereine.includes(v.id));
    dialog('Verein bearbeiten', vereinForm(v) + (benutzt ? '<p class="muted klein">Löschen geht erst, wenn kein Mitglied und keine StG den Verein nutzt.</p>' : '<label class="cb gefahr-text"><input type="checkbox" name="loeschen"> Verein löschen</label>'), fd => {
      if (fd.get('loeschen')) S.vereine = S.vereine.filter(x => x.id !== v.id); else Object.assign(v, vereinAusForm(fd));
      speichern(); neu(); }); },
  stgNeu: () => dialog('Neue Startgemeinschaft', stgForm(), fd => stgSpeichern(fd)),
  stgEdit: d => { const g = S.stg.find(x => x.id === d.id); dialog('Startgemeinschaft bearbeiten', stgForm(g) + '<label class="cb gefahr-text"><input type="checkbox" name="loeschen"> StG löschen</label>', fd => {
    if (!fd.get('loeschen')) return stgSpeichern(fd, g);
    S.stg = S.stg.filter(x => x.id !== g.id); speichern(); neu(); }); },
  mitgliedNeu: () => dialog('Neues Mitglied', mitgliedForm(), fd => { if (!codeFrei(fd.get('code').trim())) { toast('Zugangscode ist schon vergeben'); return false; } S.members.push({ id: uid('m'), ...mitgliedAusForm(fd) }); speichern(); neu(); toast('Mitglied angelegt'); }),
  mitgliedEdit: d => {
    const m = mitglied(d.id);
    dialog('Mitglied bearbeiten', mitgliedForm(m) + (m.id !== S.currentUser ? `<label class="cb gefahr-text"><input type="checkbox" name="loeschen"> Mitglied löschen</label>` : ''), fd => {
      if (!fd.get('loeschen') && !codeFrei(fd.get('code').trim(), m.id)) { toast('Zugangscode ist schon vergeben'); return false; }
      if (!fd.get('loeschen') && m.id === S.currentUser && fd.get('rolle') !== 'admin') { toast('Du kannst dir die Admin-Rolle nicht selbst nehmen'); return false; }
      if (fd.get('loeschen')) {
        S.members = S.members.filter(x => x.id !== m.id);
        delete S.vormerkungen[m.id]; S.members.forEach(x => { if (x.betreuer === m.id) x.betreuer = ''; });
        Object.values(S.antworten).forEach(a => delete a[m.id]);
        Object.values(S.meldungen).forEach(a => delete a[m.id]);
        Object.values(S.staffeln).flat().forEach(s => { s.laeufer = s.laeufer.map(x => x === m.id ? '' : x); s.ersatz = s.ersatz.filter(x => x !== m.id); });
      } else Object.assign(m, mitgliedAusForm(fd));
      speichern(); neu();
    });
  },
  export: () => download(`${S.team.name.replace(/\W+/g, '_')}_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ ...S, currentUser: null }, null, 2), 'application/json'),
  import: (d, el) => {
    const f = el.files[0]; if (!f) return;
    f.text().then(t => { const u = S.currentUser; S = normalisieren(JSON.parse(t)); if (mitglied(u)) S.currentUser = u; speichern(); neu(); toast('Importiert'); })
      .catch(() => toast('Datei konnte nicht gelesen werden'));
  },
  demo: () => dialog('Demo-Daten laden?', '<p>Alle aktuellen Daten in diesem Browser werden ersetzt.</p>', () => { S = demoDaten(); speichern(); location.hash = '#/termine'; neu(); }, 'Laden'),
  leeren: () => dialog('Alles löschen?', '<p>Alle Termine, Mitglieder und Meldungen in diesem Browser werden gelöscht.</p>', () => { S = normalisieren({}); speichern(); location.hash = '#/termine'; neu(); }, 'Löschen')
};

function mitgliedAusForm(fd) { return { name: fd.get('name').trim(), jahrgang: Number(fd.get('jahrgang')), geschlecht: fd.get('geschlecht'), rolle: fd.get('rolle'), verein: fd.get('verein'), gruppe: fd.get('gruppe').trim(),
  betreuer: fd.get('rolle') === 'athlet' ? fd.get('betreuer') : '', disziplinen: fd.get('rolle') === 'athlet' ? fd.getAll('hauptdisz') : [], code: fd.get('code').trim().toUpperCase() }; }
function codeFrei(code, id) { return !S.members.some(m => m.id !== id && (m.code || '').toUpperCase() === code.toUpperCase()); }

/* Im Browser: normaler Download, auf dem iPhone das Teilen-Menü. In der Android-App: Datei speichern und über das Teilen-Menü weitergeben. */
async function download(name, inhalt, typ) {
  const cap = window.Capacitor;
  if (cap?.isNativePlatform?.()) {
    try {
      const { Filesystem, Share } = cap.Plugins;
      const res = await Filesystem.writeFile({ path: name, data: inhalt, directory: 'CACHE', encoding: 'utf8' });
      await Share.share({ title: name, files: [res.uri], dialogTitle: 'Datei teilen' });
    } catch (e) { if (!/cancel/i.test(String(e?.message))) toast('Export fehlgeschlagen: ' + (e?.message || e)); }
    return;
  }
  if (await dateiTeilen(name, inhalt, typ)) return;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([inhalt], { type: typ })); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* Ereignis-Delegation */
document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-act]');
  if (!el || el.tagName === 'SELECT' || (el.tagName === 'INPUT' && el.type !== 'button')) return;
  const fn = AKTIONEN[el.dataset.act]; if (!fn) return;
  ev.preventDefault(); if (erlaubt(el.dataset.act, el.dataset)) fn(el.dataset, el);
});
document.addEventListener('change', ev => {
  const el = ev.target.closest('[data-act]');
  if (!el || !(el.tagName === 'SELECT' || el.tagName === 'INPUT')) return;
  const fn = AKTIONEN[el.dataset.act]; if (fn && erlaubt(el.dataset.act, el.dataset)) fn(el.dataset, el);
});
document.addEventListener('submit', ev => {
  const f = ev.target; if (!f.dataset.form) return;
  ev.preventDefault(); const fd = new FormData(f);
  if (f.dataset.form === 'login') {
    const code = String(fd.get('code')).trim().toUpperCase();
    const m = S.members.find(x => x.code && x.code.toUpperCase() === code);
    if (!m) { toast('Unbekannter Zugangscode'); return; }
    S.currentUser = m.id; speichern(); location.hash = '#/termine'; neu(); toast(`Hallo ${m.name.split(' ')[0]}!`);
  } else if (f.dataset.form === 'naehe') {
    naeheSuchen(fd);
  } else if (f.dataset.form === 'link') {
    if (!istTrainer()) return;
    (S.links ??= []).push({ id: uid('l'), eigen: true, ebene: infoEbene, titel: fd.get('titel').trim(), url: fd.get('url').trim(), art: fd.get('art').trim() || 'Verein', wofuer: fd.get('wofuer').trim() });
    speichern(); neu(); toast('Link hinzugefügt');
  } else if (f.dataset.form === 'kommentar') {
    const text = fd.get('text').trim(); if (!text) return;
    (S.kommentare[f.dataset.e] ??= []).push({ von: S.currentUser, text, ts: Date.now() }); speichern(); neu();
  } else if (f.dataset.form === 'team') {
    if (!istAdmin()) return;
    S.team.name = fd.get('name').trim(); S.team.verein = fd.get('verein'); S.team.saisonJahr = Number(fd.get('saisonJahr')); S.team.staffelpartnerSichtbar = !!fd.get('staffelpartnerSichtbar'); speichern(); neu(); toast('Gespeichert');
  }
});
$('#userBtn').addEventListener('click', () => AKTIONEN.abmelden());

if (!localStorage.getItem(STORE_KEY)) speichern();
route();
