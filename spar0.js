// Läuft als Allererstes: Wurde das Spiel beim letzten Mal abgebrochen, startet es gleich sparsamer
const SPAR0 = { st: 0, war: null, warte: 0 };
try {
  const S = JSON.parse(localStorage.getItem('waldlicht.s') || '{}') || {}, p = JSON.parse(localStorage.getItem('wl_puls') || 'null'), l = +localStorage.getItem('wl_lad') || 0, jetzt = Date.now(); localStorage.removeItem('wl_puls');
  if (p && jetzt - p.t < 9e4 || l && jetzt - l < 9e4) { SPAR0.war = p && jetzt - p.t < 9e4 ? p : { t: l, o: 'beim Laden', x: 0, z: 0 }; S.abst = [{ t: SPAR0.war.t, o: SPAR0.war.o, x: SPAR0.war.x, z: SPAR0.war.z, q: SPAR0.war.q, gl: SPAR0.war.gl, v: SPAR0.war.v }, ...(S.abst || [])].slice(0, 9); S.spar = l && jetzt - l < 9e4 ? 2 : Math.min(2, (S.spar || 0) + 1); localStorage.setItem('waldlicht.s', JSON.stringify(S)); SPAR0.warte = 2200; }
  SPAR0.st = Math.max(0, Math.min(2, S.spar || 0)); localStorage.setItem('wl_lad', jetzt);
} catch { }
const ladeFertig = () => { try { localStorage.removeItem('wl_lad'); } catch { } }; addEventListener('pagehide', ladeFertig); document.addEventListener('visibilitychange', () => { if (document.hidden) ladeFertig(); });
// Absturz-Protokoll: die letzten Schritte überleben einen Abbruch und stehen danach auf dem Startbild
const SLOG = []; try { SPAR0.log = SPAR0.war ? JSON.parse(localStorage.getItem('wl_schr') || '[]') : null; } catch { }
const schritt = s => { try { SLOG.push([Math.round(performance.now() / 100) / 10, s]); if (SLOG.length > 7) SLOG.shift(); localStorage.setItem('wl_schr', JSON.stringify(SLOG)); } catch { } };
addEventListener('error', e => schritt('Fehler ' + String(e.message).slice(0, 60))); addEventListener('unhandledrejection', e => schritt('Fehler ' + String(e.reason?.message || e.reason).slice(0, 60)));
// Arbeitsspeicher für den Modellbau: einmal anlegen und wiederverwenden statt für jedes Teil neu
// Puffer sofort zurückgeben, statt auf die Müllabfuhr zu warten (Safari ab 17.4)
const sofortFrei = a => { try { const b = a?.buffer; if (b && b.byteLength > 2048 && b.transfer) b.transfer(0); } catch { } };
let MPOOL = {}; const pool2 = (k, n, A) => { let a = MPOOL[k]; if (!a || a.length < n) a = MPOOL[k] = new A(Math.ceil(n * 1.25) + 64); return a; };
