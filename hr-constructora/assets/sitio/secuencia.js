/* HR Constructora · secuencia.js · Vitrina Studio
   Hero "desde la cimentación hasta la entrega final": la casa M58-1 dibujada a lápiz se construye
   etapa por etapa con el scroll (fotogramas en un canvas, como las webs de Apple) y termina en la
   foto real que publicó HR. Los fotogramas salen de Blender (modelo/secuencia.py + componer.py);
   si existe recursos/video/hr-construye.mp4 (Higgsfield), construir.sh los sustituye por los del vídeo.
   - Póster = fotograma 1 en <img> (primera pintura sin JS); el canvas aparece cuando hay fotogramas.
   - Carga progresiva: primero 1 de cada 8, después el resto; se dibuja el más cercano ya cargado.
   - Al cargar, la casa empieza a dibujarse sola (2,4 s) para que haya movimiento sin tocar nada.
   - Al llegar al final, si existe el clip hr-casa.mp4 (Kling, hecho a partir de la misma foto), la
     foto real pasa a ese vídeo con un fundido: un acercamiento lento a la casa terminada.
   - Movimiento reducido o ?captura: sin intro; ?f=0.5 fija el avance. */
(() => {
  const raiz = document.querySelector('[data-secuencia]');
  if (!raiz) return;
  const params = new URLSearchParams(location.search);
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches || params.has('captura');
  const es = (document.documentElement.lang || 'es').startsWith('es');
  const placa = raiz.querySelector('.sec__placa');
  const lienzo = placa.querySelector('canvas');
  const ctx = lienzo.getContext('2d', { alpha: false });
  const pctEl = raiz.querySelector('[data-pct]');
  const etapaEl = raiz.querySelector('[data-etapa]');
  const notaEl = raiz.querySelector('[data-nota]');
  const marcas = [...raiz.querySelectorAll('[data-marca]')];
  const base = raiz.dataset.secuencia.replace(/\/$/, '');
  const fFijo = parseFloat(params.get('f') || '');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  let man = null, fr = [], N = 0, set = 'd', ventana = null;
  // Pantalla ancha: secuencia apaisada a pantalla completa; la foto real aparece en su ventana vertical
  const ancha = () => innerWidth >= 1100 && innerWidth / innerHeight >= 1.2;
  if (ancha()) raiz.classList.add('sec--ancha');
  let objetivo = 0, actual = 0, intro = 0, dibujado = -1, vivo = false, video = null, enVideo = false;

  const medir = () => {
    if (!isNaN(fFijo)) return clamp(fFijo);
    const r = raiz.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - innerHeight));
  };
  const ajustar = () => {
    const r = lienzo.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    lienzo.width = Math.round(r.width * dpr); lienzo.height = Math.round(r.height * dpr);
    dibujado = -1;
  };
  const cercano = (i) => {
    for (let d = 0; d < N; d++) {
      if (fr[i - d] && fr[i - d].ok) return fr[i - d];
      if (fr[i + d] && fr[i + d].ok) return fr[i + d];
    }
    return null;
  };
  // el acercamiento a la casa terminada: una sola imagen y una escala continua
  let zoom = null;
  const acercar = (x) => {
    if (x === dibujado) return;
    const T = (x - 80) / (N - 81) * 100, e = clamp((T - zoom.t0) / (zoom.t1 - zoom.t0)), k = 0.5 + 0.5 * Math.cos(Math.PI * e);
    const W = lienzo.width, H = lienzo.height, iw = zoom.img.naturalWidth, ih = zoom.img.naturalHeight;
    const s = Math.max(W / iw, H / ih), w = iw * s, h = ih * s, ox = (W - w) * 0.8, oy = (H - h) * 0.5;
    ctx.fillStyle = zoom.fondo; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(zoom.img, ox + w * 0.185 * k, oy + h * 0.085 * k, w * (1 - 0.17 * k), h * (1 - 0.17 * k));
    dibujado = x;
  };
  // entre dos fotogramas vecinos se mezclan los dos: con el scroll lento la obra avanza sin saltos
  const pintar = (x) => {
    if (zoom && x > zoom.desde && x < zoom.hasta) { acercar(x); return; }
    const i0 = Math.floor(x), mezcla = x - i0;
    const f = cercano(i0); if (!f) return;
    const g = mezcla > .03 && f.i === i0 && fr[i0 + 1] && fr[i0 + 1].ok ? fr[i0 + 1] : null;
    const clave = g ? f.i + Math.round(mezcla * 12) / 12 : f.i;
    if (clave === dibujado) return;
    const W = lienzo.width, H = lienzo.height, iw = f.img.naturalWidth, ih = f.img.naturalHeight;
    const s = Math.max(W / iw, H / ih), w = iw * s, h = ih * s;
    // encuadre: en pantallas más anchas que la imagen se prioriza la fachada (arriba a la derecha)
    const ox = (W - w) * (set === 'w' ? 0.8 : 0.7), oy = (H - h) * (set === 'w' ? 0.5 : 0.3);
    ctx.drawImage(f.img, ox, oy, w, h);
    if (g) { ctx.globalAlpha = mezcla; ctx.drawImage(g.img, ox, oy, w, h); ctx.globalAlpha = 1; }
    if (set === 'w' && ventana) {  // el vídeo se coloca exactamente sobre la ventana de la foto
      const k = 1 / Math.min(devicePixelRatio || 1, 2);
      const v = { left: (ox + ventana[0] * w) * k, top: oy * k, width: ventana[2] * w * k, height: h * k };
      raiz.style.setProperty('--vx', v.left + 'px'); raiz.style.setProperty('--vw', v.width + 'px');
      raiz.style.setProperty('--vy', v.top + 'px'); raiz.style.setProperty('--vh', v.height + 'px');
    }
    dibujado = clave;
    if (!placa.classList.contains('con-lienzo')) placa.classList.add('con-lienzo');
  };
  const hud = (i) => {
    if (!man) return;
    const fin = man.etapas[man.etapas.length - 1].desde;  // el 100 % es la entrega, no el render
    const pct = Math.round(clamp(aProgreso(i) / aProgreso(Math.max(1, fin))) * 100);
    if (pctEl && pctEl.textContent !== String(pct)) pctEl.textContent = pct;
    let k = 0; man.etapas.forEach((e, j) => { if (i >= e.desde) k = j; });
    const txt = es ? man.etapas[k].es : man.etapas[k].en;
    if (etapaEl && etapaEl.textContent !== txt) etapaEl.textContent = txt;
    marcas.forEach((m, j) => m.classList.toggle('hecho', j <= k));
    const enFoto = k === man.etapas.length - 1;  // la foto real solo desde que de verdad se dibuja
    if (notaEl) { notaEl.classList.toggle('foto', enFoto); notaEl.classList.toggle('activa', i >= ((man.paso && man.paso.desde) || 80)); }
    raiz.classList.toggle('en-foto', enFoto);
    // al acercarse la cámara el texto se aparta, y vuelve cuando la foto ya es la obra entregada
    raiz.classList.toggle('en-cambio', set === 'w' && man.cambio && i >= man.cambio[0] && i < man.cambio[1]);
    raiz.classList.toggle('en-color', man.oscuro != null ? i >= man.oscuro : k >= man.etapas.length - 2);  // el velo oscuro solo cuando la foto ya domina
    raiz.style.setProperty('--sec', (i / (N - 1)).toFixed(3));
    if (video) {
      // el vídeo (1,5 MB) solo se pide cuando la obra pasa del 80 %
      if (!video.src && i >= N * 0.8) { video.src = video.dataset.src; video.load(); }
      const dentro = i >= N - 2;
      if (dentro && !enVideo) { enVideo = true; try { video.currentTime = 0; } catch (e) {} video.play().catch(() => {}); placa.classList.add('con-video'); }
      else if (!dentro && enVideo && i < N - 5) { enVideo = false; video.pause(); placa.classList.remove('con-video'); }
    }
  };
  // el plano ocupa un tercio del recorrido y la construcción los otros dos: ahí está la historia
  const aFotograma = (p) => {
    const c = man.curva; if (!c) return p * (N - 1);
    return p < c[0] ? p / c[0] * c[1] : c[1] + (p - c[0]) / (1 - c[0]) * (N - 1 - c[1]);
  };
  const aProgreso = (i) => {
    const c = man.curva; if (!c) return i / (N - 1);
    return i < c[1] ? i / c[1] * c[0] : c[0] + (i - c[1]) / (N - 1 - c[1]) * (1 - c[0]);
  };
  const bucle = () => {
    objetivo = aFotograma(medir());
    const meta = Math.max(objetivo, intro);
    actual += (meta - actual) * (quieto ? 1 : 0.18);
    if (Math.abs(meta - actual) < 0.02) actual = meta;
    const i = Math.round(actual);
    pintar(actual); hud(dibujado >= 0 ? Math.round(dibujado) : i);
    if (vivo) requestAnimationFrame(bucle);
  };
  // el manifiesto puede decir que en el tramo de la foto hay un archivo de cada dos y que al final la imagen queda fija
  const archivo = (i) => {
    const f = man.fijo && man.fijo[set];
    if (f != null && i >= f) return N - 1;
    const p = man.paso;
    if (p && i >= p.desde) return i - ((i - p.desde) % p.cada);
    return i;
  };
  const cargados = {};
  const cargar = (i) => new Promise((res) => {
    const j = archivo(i);
    if (cargados[j]) { cargados[j].then(img => { if (img) fr[i] = { img, ok: true, i }; res(); }); return; }
    let fin; cargados[j] = new Promise(r => { fin = r; });
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => { fr[i] = { img, ok: true, i }; fin(img); res(); };
    img.onerror = () => { fin(null); res(); };
    img.src = `${base}/${man.patron.replace('{t}', set).replace('{n4}', String(j + 1).padStart(4, '0'))}`;
  });
  const cola = async (orden, simultaneas) => {
    let k = 0;
    const trabajador = async () => { while (k < orden.length) { const i = orden[k++]; if (!fr[i]) await cargar(i); } };
    await Promise.all(Array.from({ length: simultaneas }, trabajador));
  };

  const arrancar = async () => {
    try { man = await (await fetch(`${base}/manifiesto.json`)).json(); } catch (e) { return; }
    N = man.n; fr = new Array(N);
    const r = placa.getBoundingClientRect();
    set = (r.width * Math.min(devicePixelRatio || 1, 2) > 640 && innerWidth > 760) ? 'd' : 'm';
    if (navigator.connection && navigator.connection.saveData) set = 'm';
    if (raiz.classList.contains('sec--ancha') && man.ancho && man.ancho.w) { set = 'w'; ventana = man.ventana || null; }
    if (man.zoom && man.zoom[set]) {
      const z = new Image(); z.onload = () => { zoom = { ...man.zoom[set], img: z }; }; z.src = `${base}/${set}/zoom.webp`;
    }
    ajustar();
    addEventListener('resize', ajustar);
    // primero un esqueleto (1 de cada 8) para poder recorrer ya toda la obra; luego el resto
    const esqueleto = [], resto = [];
    for (let i = 0; i < N; i++) (i % 8 === 0 || i === N - 1 ? esqueleto : resto).push(i);
    await cola([0], 1);
    vivo = true; requestAnimationFrame(bucle);
    if (!quieto && isNaN(fFijo) && scrollY < 40) {
      const t0 = performance.now(), dur = 3800, meta = (man.curva ? man.curva[1] : Math.round(N * 0.16)) - 1;
      const paso = (t) => { const k = clamp((t - t0) / dur); intro = meta * (k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2); if (k < 1) requestAnimationFrame(paso); };
      setTimeout(() => requestAnimationFrame(paso), 350);
      await cola(Array.from({ length: meta + 2 }, (_, i) => i), 4);
    }
    await cola(esqueleto, 4);
    await cola(resto, 4);
    // clip final (solo si el archivo existe: lo lista video/videos.json)
    if (quieto && !params.has('video')) return;
    if (man.sin_video && man.sin_video.includes(set)) return;  // en apaisado la secuencia ya acaba en la foto a pantalla completa
    try {
      const lista = await (await fetch(base.replace(/secuencia$/, 'video/videos.json'))).json();
      if (!lista.includes('hr-casa.mp4')) return;
      video = document.createElement('video');
      Object.assign(video, { muted: true, playsInline: true, preload: 'none' });
      video.setAttribute('muted', ''); video.setAttribute('playsinline', ''); video.setAttribute('aria-hidden', 'true');
      video.className = 'sec__video';
      video.dataset.src = base.replace(/secuencia$/, 'video/hr-casa.mp4');
      if (params.has('f') && +params.get('f') >= 0.8) video.src = video.dataset.src;
      placa.insertBefore(video, placa.querySelector('.sec__hud'));
      raiz.classList.add('tiene-video');
    } catch (e) {}
  };
  // pausa cuando el hero no se ve
  new IntersectionObserver(([en]) => {
    const antes = vivo; vivo = en.isIntersecting && !!man;
    if (vivo && !antes) requestAnimationFrame(bucle);
  }).observe(raiz);
  if (document.readyState === 'complete') arrancar(); else addEventListener('load', arrancar, { once: true });
})();
