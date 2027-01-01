// Speicherschutz: merkt sich im Spiel alle paar Sekunden „läuft noch“. Fehlt beim nächsten Start das saubere Ende,
// hat das iPhone die Seite wegen zu wenig Speicher neu geladen. Dann wird automatisch eine Stufe gespart.
const SPAR = { t: 0, neu: null };
const sparSt = () => clamp(state.spar || 0, 0, 2), sparPx = () => [1, .88, .76][sparSt()], sparTex = () => sparSt() ? 1024 : 2048;
const sparOrt = () => { let b = '', m = 1e9; for (const p of PLACES) { const d = Math.hypot((p.x ?? p[1]) - pl.x, (p.z ?? p[2]) - pl.z); if (d < m) { m = d; b = p.n || p.name || p[0]; } } return b; };
function puls(an, extra) { try { an ? localStorage.setItem('wl_puls', JSON.stringify({ t: Date.now(), x: pl.x | 0, z: pl.z | 0, o: sparOrt(), q: tier, ...extra })) : localStorage.removeItem('wl_puls'); } catch { } }
function sparBild(dt) { if (!playing || document.hidden) return; SPAR.t -= dt; if (SPAR.t <= 0) { SPAR.t = 4; puls(1); if (SPAR.neu) { toast('Das iPhone hat das Spiel neu geladen, weil der Speicher voll war. Ich spare jetzt etwas mehr.'); SPAR.neu = null; } } }
addEventListener('pagehide', () => puls(0)); document.addEventListener('visibilitychange', () => { if (document.hidden) puls(0); else SPAR.t = 0; });
function sparUI() { $('sps').innerHTML = [[0, 'Aus'], [1, 'An'], [2, 'Stark']].map(([k, n]) => `<button data-k="${k}" aria-pressed="${sparSt() === k}">${n}</button>`).join(''); const L = state.abst || []; $('spi').textContent = L.length ? 'Letzter Neustart: ' + L[0].o + ', ' + new Date(L[0].t).toLocaleString('de-DE', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) + (L[0].gl ? ', Grafik' : '') + (L.length > 1 ? ' (' + L.length + ' insgesamt)' : '') : 'Gegen Neustarts'; }
$('sps').onclick = e => { const k = e.target.dataset.k; if (k === undefined) return; state.spar = +k; saveS(); sparUI(); bau.k = ''; resize(); };
try { const p = JSON.parse(localStorage.getItem('wl_puls') || 'null'); puls(0); if (p && Date.now() - p.t < 9e4) { state.abst = [{ t: p.t, o: p.o, x: p.x, z: p.z, q: p.q, gl: p.gl }, ...(state.abst || [])].slice(0, 9); state.spar = Math.min(2, sparSt() + 1); SPAR.neu = p; saveS(); } } catch { }
sparUI();
/* Eckpunktdaten platzsparend ablegen: Farben mit 16 Bit, Richtungen mit 8 oder 16 Bit, Materialart in der freien vierten Stelle */
function packGeo(g) {
  const A = g.attributes, C = A.color, N = A.normal, K = A.aK; if (!C || !N || !K || C.isInterleavedBufferAttribute || C.itemSize !== 3 || C.usage !== THREE.StaticDrawUsage) return;
  const n = C.count, c = C.array, k = K.array, m = N.array; let ganz = true, glatt = false; if (c.length < n * 3 || k.length < n || m.length < n * 3) return;
  for (let i = 0; i < n; i++) { if (k[i] % 1) ganz = false; if (k[i] === 6 || k[i] === 7) glatt = true; }
  for (let i = 0; i < n * 3; i++) if (!(c[i] <= 1.0001 && c[i] >= 0)) return packN(g, N, m, n, glatt);
  const o = new Uint16Array(n * 4); for (let i = 0; i < n; i++) { o[i * 4] = Math.min(1, c[i * 3]) * 65535 + .5; o[i * 4 + 1] = Math.min(1, c[i * 3 + 1]) * 65535 + .5; o[i * 4 + 2] = Math.min(1, c[i * 3 + 2]) * 65535 + .5; if (ganz) o[i * 4 + 3] = k[i]; }
  const b = new THREE.InterleavedBuffer(o, 4); g.setAttribute('color', new THREE.InterleavedBufferAttribute(b, 3, 0, true)); if (ganz) g.setAttribute('aK', new THREE.InterleavedBufferAttribute(b, 1, 3, false)); packN(g, N, m, n, glatt);
}
function packN(g, N, m, n, glatt) { if (N.isInterleavedBufferAttribute || N.itemSize !== 3) return; const q = glatt ? 32767 : 127, o = new (glatt ? Int16Array : Int8Array)(n * 4); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) o[i * 4 + j] = Math.round(clamp(m[i * 3 + j], -1, 1) * q); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(o, 4), 3, 0, true)); }
