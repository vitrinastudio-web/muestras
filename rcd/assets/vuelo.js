/* Vuelo de cámara por el plató real de RCD Sports: secuencia de fotogramas que avanza con el scroll. */
(() => {
  const s = document.querySelector('.vuelo'); if (!s) return;
  const movil = matchMedia('(max-width:760px)').matches;
  if (movil) { const m = document.querySelector('.mvm'); if (m) m.after(s); }
  const cv = s.querySelector('.vuelo__cv'), cx = cv.getContext('2d'), N = 61, pre = movil ? 'm' : 'd';
  const W = movil ? 540 : 1280, H = movil ? 960 : 720; cv.width = W; cv.height = H;
  const img = [], z = n => String(n).padStart(2, '0'); let cargado = false, ult = -1;
  const pinta = i => { const im = img[i]; if (!im || !im.complete || !im.naturalWidth) { for (let j = i; j >= 0; j--) if (img[j] && img[j].complete && img[j].naturalWidth) { cx.drawImage(img[j], 0, 0, W, H); return; } return; } cx.drawImage(im, 0, 0, W, H); };
  const carga = () => { if (cargado) return; cargado = true; for (let i = 0; i < N; i++) { const im = new Image(); im.decoding = 'async'; im.src = 'media/vuelo/' + pre + z(i + 1) + '.webp'; if (i === 0) im.onload = () => pinta(Math.max(ult, 0)); img.push(im); } };
  new IntersectionObserver(es => { if (es[0].isIntersecting) carga(); }, { rootMargin: '1200px' }).observe(s);
  const mide = () => { const r = s.getBoundingClientRect(), tot = s.offsetHeight - innerHeight; const k = Math.min(1, Math.max(0, -r.top / tot)); s.style.setProperty('--vk', k.toFixed(3)); const i = Math.round(k * (N - 1)); if (i !== ult) { ult = i; pinta(i); } };
  addEventListener('scroll', () => requestAnimationFrame(mide), { passive: true }); mide();
})();
