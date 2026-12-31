// Web-App: offline spielbar, holt Updates zuverlässig, Bildschirm bleibt an
const VERSION = '32';
navigator.storage?.persist?.().catch(() => { });
let wach = null; const wachHalten = async () => { try { if (document.visibilityState === 'visible') wach = await navigator.wakeLock?.request('screen'); } catch { } };
document.getElementById('go').addEventListener('click', wachHalten); document.addEventListener('visibilitychange', () => { if (playing) wachHalten(); });
{
  const alsApp = navigator.standalone || matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches, ios = /iPhone|iPad|iPod/.test(navigator.userAgent), txt = document.getElementById('txt');
  if (ios && !alsApp) { const p = document.createElement('p'); p.style.cssText = 'font-size:15px;margin:10px 0 0;max-width:30em'; p.textContent = 'Als App: In Safari auf Teilen tippen, dann „Zum Home-Bildschirm“.'; txt.append(p); }
  const v = document.createElement('button'); v.id = 'ver'; v.style.cssText = 'display:block;font-size:14px;min-height:36px;margin-top:6px;opacity:.8;text-align:left'; v.textContent = `Version ${VERSION}, nach Update suchen`; txt.append(v);
  let neu = false, laedt = false; const laden = () => { if (laedt) return; laedt = true; try { saveS(); } catch { } location.reload(); };
  const bereit = () => { neu = true; v.textContent = 'Neue Version da: jetzt laden'; v.style.cssText += ';background:#ffd21f;color:#14170f;font-weight:800;padding:3px 16px 0;border-radius:4px;opacity:1;min-height:44px'; if (playing) toast('Neue Version ist da. Tippe im Menü auf „jetzt laden“.'); else laden(); };
  if ('serviceWorker' in navigator) {
    const vorher = !!navigator.serviceWorker.controller; let reg = null; navigator.serviceWorker.addEventListener('controllerchange', () => vorher && bereit());
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { reg = r; r.update().catch(() => { }); }).catch(() => { });
    let zuletzt = Date.now(); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - zuletzt > 60000) { zuletzt = Date.now(); reg?.update().catch(() => { }); } });
    v.onclick = async () => { if (neu) return laden(); v.textContent = 'Suche …'; try { await reg.update(); await new Promise(r => setTimeout(r, 1500)); if (!neu) v.textContent = reg.installing || reg.waiting ? 'Update wird geladen …' : `Version ${VERSION} ist aktuell`; } catch { v.textContent = 'Kein Internet, versuch es später'; } };
  } else v.onclick = laden;
}
