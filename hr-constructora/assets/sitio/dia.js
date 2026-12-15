/* HR Constructora · "De día a noche": su casa real (vídeo de IA a partir de su foto) pasada a fotogramas.
   Los botones llevan a mañana / tarde / noche con un fundido suave; arrastrar mueve la hora a mano.
   Vitrina Studio */
(() => {
  const raiz = document.querySelector('[data-dia]');
  if (!raiz) return;
  const params = new URLSearchParams(location.search);
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches || params.has('captura');
  const base = raiz.dataset.dia, N = +raiz.dataset.n || 40;
  const lienzo = raiz.querySelector('canvas'), ctx = lienzo.getContext('2d');
  const botones = [...raiz.querySelectorAll('[data-hora]')];
  const PUNTOS = { manana: 0, tarde: 0.55, noche: 1 };
  const fr = new Array(N);
  let pos = PUNTOS[raiz.dataset.horaActual] ?? 0, meta = pos, arr = null, corriendo = false, visible = false, pase = false;
  const n4 = (i) => String(i + 1).padStart(3, '0');
  const cargar = (i) => new Promise(r => { if (fr[i]) return r(); const im = new Image(); im.decoding = 'async';
    im.onload = () => { fr[i] = im; r(); }; im.onerror = r; im.src = `${base}/${n4(i)}.webp`; });
  const cercano = (i) => { for (let d = 0; d < N; d++) { if (fr[i - d]) return fr[i - d]; if (fr[i + d]) return fr[i + d]; } return null; };
  const ajustar = () => { const r = lienzo.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2);
    lienzo.width = Math.round(r.width * k); lienzo.height = Math.round(r.height * k); pintar(true); };
  let ultimo = -1;
  const pintar = (forzar) => {
    const i = Math.round(pos * (N - 1)), im = cercano(i);
    if (!im || (!forzar && i === ultimo)) return; ultimo = i;
    const W = lienzo.width, H = lienzo.height, k = Math.max(W / im.naturalWidth, H / im.naturalHeight);
    const w = im.naturalWidth * k, h = im.naturalHeight * k;
    const fx = W / H < 1 ? 0.6 : 0.62;   // en vertical, la fachada al centro
    ctx.drawImage(im, (W - w) * fx, (H - h) * 0.5, w, h);
    const hora = pos < 0.3 ? 'manana' : pos < 0.8 ? 'tarde' : 'noche';
    if (raiz.dataset.horaActual !== hora) {
      raiz.dataset.horaActual = hora;
      botones.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.hora === hora)));
    }
  };
  const bucle = () => {
    if (pase && (arr || raiz.classList.contains('tocada'))) pase = false;
    if (pase) { pos = meta = Math.min(1, pos + 1 / 330); if (pos >= 1) pase = false; }
    else if (!arr) pos += (meta - pos) * 0.07;
    if (Math.abs(meta - pos) < 0.001) pos = meta;
    pintar(false);
    if (visible && (pos !== meta || arr || pase)) requestAnimationFrame(bucle); else corriendo = false;
  };
  const despertar = () => { if (!corriendo) { corriendo = true; requestAnimationFrame(bucle); } };
  botones.forEach(b => b.addEventListener('click', () => { meta = PUNTOS[b.dataset.hora]; raiz.classList.add('tocada'); despertar(); }));
  const lien = raiz.querySelector('.escena__lienzo');
  lien.addEventListener('pointerdown', e => { arr = { x: e.clientX, p: pos }; lien.setPointerCapture(e.pointerId); raiz.classList.add('tocada'); despertar(); });
  lien.addEventListener('pointermove', e => { if (!arr) return; pos = meta = Math.min(1, Math.max(0, arr.p + (e.clientX - arr.x) / (lienzo.clientWidth * 0.8))); });
  const soltar = () => { arr = null; };
  lien.addEventListener('pointerup', soltar); lien.addEventListener('pointercancel', soltar);
  addEventListener('resize', ajustar);
  let arrancado = false;
  new IntersectionObserver(async ([e]) => {
    visible = e.isIntersecting;
    if (!visible || arrancado) { if (visible) despertar(); return; }
    arrancado = true;
    const ini = Math.round(pos * (N - 1));
    await cargar(ini); ajustar(); raiz.classList.add('lista');
    const orden = []; for (let d = 1; d < N; d++) { if (ini + d < N) orden.push(ini + d); if (ini - d >= 0) orden.push(ini - d); }
    const sig = async () => { while (orden.length) { await cargar(orden.shift()); } };
    await Promise.all([sig(), sig(), sig()]);
    if (!quieto && !raiz.classList.contains('tocada')) { pase = true; despertar(); }  // una pasada sola, despacio: de mediodía a la noche
  }, { rootMargin: '0px', threshold: 0.35 }).observe(raiz);
})();
