/* Cierre: la cámara entra en el plató de Una Noche con Vidan y la pantalla del set se convierte en el programa real al aire. */
(() => {
  const s = document.querySelector('.noche'); if (!s) return;
  const movil = matchMedia('(max-width:760px)').matches;
  const cv = s.querySelector('.noche__cv'), cx = cv.getContext('2d'), N = 61, pre = movil ? 'm' : 'd';
  const W = movil ? 540 : 1280, H = movil ? 960 : 720; cv.width = W; cv.height = H;
  const SRC = movil ? { x0: 656, w: 608 } : { x0: 0, w: 1920 }, R = { x: 190, y: 90, w: 1625, h: 930 };
  const pan = s.querySelector('.noche__pan'), v = pan.querySelector('video');
  const img = [], z = n => String(n).padStart(2, '0'); let cargado = false, ult = -1;
  const pinta = i => { for (let j = i; j >= 0; j--) { const im = img[j]; if (im && im.complete && im.naturalWidth) { cx.drawImage(im, 0, 0, W, H); return; } } };
  const carga = () => { if (cargado) return; cargado = true; for (let i = 0; i < N; i++) { const im = new Image(); im.decoding = 'async'; im.src = 'media/noche/' + pre + z(i + 1) + '.webp'; im.onload = () => { if (i <= ult) pinta(ult); }; img.push(im); } if (!v.src) { v.src = v.dataset.src; } };
  new IntersectionObserver(es => { if (es[0].isIntersecting) carga(); }, { rootMargin: '1400px' }).observe(s);
  new IntersectionObserver(es => { es[0].isIntersecting ? v.play().catch(() => {}) : v.pause(); }).observe(s);
  const cl = x => Math.min(1, Math.max(0, x)), ease = t => 1 - Math.pow(1 - t, 3);
  const mide = () => {
    const r = s.getBoundingClientRect(), tot = s.offsetHeight - innerHeight, k = cl(-r.top / tot);
    const i = Math.round(cl(k / .6) * (N - 1)); if (i !== ult) { ult = i; pinta(i); }
    const vw = innerWidth, vh = innerHeight, sc = Math.max(vw / SRC.w, vh / 1080), ox = (vw - SRC.w * sc) / 2, oy = (vh - 1080 * sc) / 2;
    const a = { x: (R.x - SRC.x0) * sc + ox, y: R.y * sc + oy, w: R.w * sc, h: R.h * sc };
    const e = ease(cl((k - .6) / .25));
    const f = movil ? { x: 0, y: Math.max(64, vh * .1), w: vw, h: Math.min(vh * .52, vw * 1.05) } : { x: 0, y: 0, w: vw, h: vh };
    const x = a.x + (f.x - a.x) * e, y = a.y + (f.y - a.y) * e, w = a.w + (f.w - a.w) * e, h = a.h + (f.h - a.h) * e;
    cv.style.opacity = movil ? 1 - e : 1;
    pan.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;opacity:${cl((k - .57) / .035)}`;
    s.style.setProperty('--nk', cl((k - .82) / .15).toFixed(3));
  };
  addEventListener('scroll', () => requestAnimationFrame(mide), { passive: true }); addEventListener('resize', mide); mide();
})();
