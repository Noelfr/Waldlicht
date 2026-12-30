// Web-App: offline spielbar, Bildschirm bleibt an, Hinweis zum Installieren
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
navigator.storage?.persist?.().catch(() => { });
let wach = null; const wachHalten = async () => { try { if (document.visibilityState === 'visible') wach = await navigator.wakeLock?.request('screen'); } catch { } };
document.getElementById('go').addEventListener('click', wachHalten); document.addEventListener('visibilitychange', () => { if (playing) wachHalten(); });
{
  const alsApp = navigator.standalone || matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches, ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  if (ios && !alsApp) { const p = document.createElement('p'); p.style.cssText = 'font-size:15px;margin:10px 0 0;max-width:30em'; p.textContent = 'Als App: In Safari auf Teilen tippen, dann „Zum Home-Bildschirm“.'; document.getElementById('txt').append(p); }
}
