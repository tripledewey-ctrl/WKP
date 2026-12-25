/* Web-App: Offline-Start, Installationshilfe und Teilen auf dem iPhone. */
'use strict';

const istNativ = () => !!window.Capacitor?.isNativePlatform?.();
// iPads melden sich als Mac, haben aber einen Touchscreen
const istIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const istInstalliert = () => istNativ() || navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

function installHilfe() {
  if (istInstalliert()) return '';
  const schritte = istIOS()
    ? `<ol><li>Diese Seite in <b>Safari</b> öffnen, nicht in WhatsApp oder einer anderen App.</li>
      <li>Das <b>Teilen-Symbol</b> antippen (Quadrat mit Pfeil nach oben, je nach iOS-Version im Menü <b>•••</b>).</li>
      <li><b>Zum Home-Bildschirm</b> wählen. Falls angezeigt, <b>Als Web-App öffnen</b> eingeschaltet lassen.</li>
      <li><b>Hinzufügen</b> antippen und WKP über das neue Symbol starten.</li></ol>`
    : `<p><b>iPhone und iPad:</b> Seite in Safari öffnen, dann Teilen → Zum Home-Bildschirm.</p>
      <p><b>Android und Computer:</b> im Menü des Browsers <b>App installieren</b> oder <b>Zum Startbildschirm hinzufügen</b> wählen.</p>`;
  return `<section class="karte install"><h3>📲 WKP als App installieren</h3>${schritte}
    <p class="muted klein">Am besten gleich zu Beginn: Auf dem iPhone hat die installierte App einen eigenen Datenspeicher. Was du vorher in Safari eingetragen hast, erscheint dort nicht.</p></section>`;
}

/* iPhone: Datei über das Teilen-Menü weitergeben. false = nicht möglich, dann normaler Download. */
async function dateiTeilen(name, inhalt, typ) {
  if (!istIOS() || !navigator.canShare) return false;
  const daten = { files: [new File([inhalt], name, { type: typ.split(';')[0] })] };
  if (!navigator.canShare(daten)) return false;
  try { await navigator.share(daten); return true; }
  catch (e) { return e?.name === 'AbortError'; }
}

if (!istNativ() && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(e => console.warn('Offline-Start nicht verfügbar', e)));
}
