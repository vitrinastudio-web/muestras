/* La Rollería v3 · JS de la página (sin librerías). El 3D (rollo3d.js + Three.js) se carga aparte y tarde.
   1 Hero: secuencia de fotogramas que avanza con el scroll. Prioridad: fotogramas del vídeo de Higgsfield
     (assets/sitio/video/fotogramas/manifest.json, ver fuente/extraer-video.sh) → secuencia 3D propia
     (assets/sitio/secuencia/manifest.json) → foto real como póster.
   2 Vídeo macro: si existe assets/sitio/video/rollo.mp4 se reproduce; si no, se queda la foto.
   3 Menú: cobertura del rollo 3D (o póster) por botón, al pasar por un sabor y por grupo al hacer scroll.
   4 Armador de cajas → WhatsApp (Manta a su número). 5 «Abierto ahora» por local. 6 Cifras, barra móvil.
   ?captura o prefers-reduced-motion = quieto. */
(() => {
  const html = document.documentElement;
  const q = new URLSearchParams(location.search);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || q.has('captura');
  const movil = matchMedia('(max-width: 760px)').matches;
  html.classList.add('js');
  if (reduce) html.classList.add('quieto');

  /* alto del cintillo de muestra (el hero ocupa justo el resto de la pantalla) */
  const cint = document.querySelector('.cintillo');
  const medirCint = () => html.style.setProperty('--cint', (cint ? cint.offsetHeight : 0) + 'px');
  medirCint(); addEventListener('resize', medirCint);

  /* nav */
  const nav = document.querySelector('.nav');
  const alNav = () => nav.classList.toggle('is-scrolled', scrollY > 30);
  addEventListener('scroll', alNav, { passive: true }); alNav();

  /* ---------- 1 HERO: secuencia por scroll ---------- */
  const hero = document.querySelector('[data-hero]');
  const lienzo = hero.querySelector('[data-lienzo]'), poster = hero.querySelector('[data-poster]');
  const pasos = [...hero.querySelectorAll('[data-paso]')], num = hero.querySelector('[data-num]');
  const ctx = lienzo.getContext('2d');
  let man = null, fotos = [], base = '', ultimo = -1, pedido = 0;
  const ruta = (plantilla, n) => base + plantilla.replace('{n}', String(n).padStart(3, '0'));
  const progresoHero = () => { const r = hero.getBoundingClientRect(), rec = r.height - innerHeight; return rec > 0 ? Math.min(1, Math.max(0, -r.top / rec)) : 1; };
  function tamLienzo() {
    const r = lienzo.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    lienzo.width = Math.round(r.width * d); lienzo.height = Math.round(r.height * d); ultimo = -1;
  }
  function pintar(i) {
    // el fotograma pedido o el cargado más cercano por debajo
    let k = i; while (k > 0 && !(fotos[k] && fotos[k].complete && fotos[k].naturalWidth)) k--;
    const im = fotos[k]; if (!im || !im.complete || !im.naturalWidth || k === ultimo) return;
    ultimo = k;
    const W = lienzo.width, H = lienzo.height, cubrir = man.ajuste === 'cover';
    const s = cubrir ? Math.max(W / im.naturalWidth, H / im.naturalHeight) : Math.min(W / im.naturalWidth, H / im.naturalHeight);
    const w = im.naturalWidth * s, h = im.naturalHeight * s;
    ctx.clearRect(0, 0, W, H);
    if (man.fondo && !cubrir) { ctx.fillStyle = man.fondo; ctx.fillRect(0, 0, W, H); }
    ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
    hero.classList.add('secuencia-lista');
  }
  function alScrollHero() {
    const p = progresoHero();
    const paso = p < 0.36 ? 0 : p < 0.7 ? 1 : 2;
    pasos.forEach((li, i) => li.classList.toggle('activo', i === paso));
    if (num) num.textContent = '0' + (paso + 1);
    if (man) pintar(Math.round(p * (man.total - 1)));
  }
  async function leer(url) { try { const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) return null; return await r.json(); } catch (_) { return null; } }
  async function iniciarSecuencia() {
    man = await leer('assets/sitio/video/fotogramas/manifest.json');
    if (man) { base = 'assets/sitio/video/fotogramas/'; hero.classList.add('hero--video'); }
    else { man = await leer('assets/sitio/secuencia/manifest.json'); base = 'assets/sitio/secuencia/'; }
    if (!man || !man.total) { // sin fotogramas: la foto real de póster
      hero.classList.add('sin-secuencia');
      poster.removeAttribute('srcset');
      poster.src = 'assets/sitio/img/rollo-banana-800.webp';
      poster.alt = 'Rollo de banana con almendras de La Rollería';
      return;
    }
    const plantilla = movil && man.peque ? man.peque : man.grande;
    if (movil && man.peque && man.totalPeque) man.total = man.totalPeque;
    fotos = new Array(man.total);
    tamLienzo(); addEventListener('resize', () => { tamLienzo(); alScrollHero(); });
    if (reduce) { // quieto: último fotograma
      const im = new Image(); im.src = ruta(plantilla, man.total); fotos[man.total - 1] = im; im.onload = () => pintar(man.total - 1); return;
    }
    // orden de carga: 1.º, cada 8, cada 4, cada 2 y el resto (la secuencia se ve entera pronto y se afina)
    const orden = [], visto = new Set();
    for (const paso of [man.total, 8, 4, 2, 1]) for (let i = 0; i < man.total; i += paso) if (!visto.has(i)) { visto.add(i); orden.push(i); }
    if (!visto.has(man.total - 1)) orden.splice(1, 0, man.total - 1);
    let activos = 0;
    const siguiente = () => {
      while (activos < 6 && pedido < orden.length) {
        const i = orden[pedido++], im = new Image(); activos++;
        im.decoding = 'async'; im.src = ruta(plantilla, i + 1); fotos[i] = im;
        im.onload = im.onerror = () => { activos--; if (i === 0 || Math.abs(Math.round(progresoHero() * (man.total - 1)) - i) < 3) { ultimo = -1; alScrollHero(); } siguiente(); };
      }
    };
    siguiente();
  }
  addEventListener('scroll', () => requestAnimationFrame(alScrollHero), { passive: true });
  if (document.readyState === 'complete') iniciarSecuencia(); else addEventListener('load', iniciarSecuencia, { once: true });

  /* ---------- 2 vídeo macro (hueco de Higgsfield) ---------- */
  const video = document.querySelector('[data-video]');
  if (video && 'IntersectionObserver' in window && !reduce) {
    let probado = false;
    new IntersectionObserver(async ([en]) => {
      if (!en.isIntersecting) { video.pause(); return; }
      if (!probado) {
        probado = true;
        try { const r = await fetch(video.dataset.video, { method: 'HEAD' }); if (!r.ok) return; } catch (_) { return; }
        video.src = video.dataset.video;
        video.addEventListener('playing', () => video.classList.add('suena'), { once: true });
      }
      if (video.src) video.play().catch(() => {});
    }, { rootMargin: '200px' }).observe(video);
  }

  /* ---------- 3 coberturas ---------- */
  const NOMBRES = { clasico: 'Tradicional', nutella: 'Nutella', pistacho: 'Pistacho', frutos: 'Frutos rojos', sin: 'Sin frosting' };
  const PREG = { clasico: 'el rollo tradicional', nutella: 'el rollo de Nutella', pistacho: 'el rollo de pistacho', frutos: 'el rollo de frutos rojos', sin: 'el rollo de canela sin frosting' };
  const botones = [...document.querySelectorAll('.coberturas [data-cob]')];
  const posterCob = document.querySelector('[data-poster-cob]'), nombreCob = document.querySelector('[data-nombre-cob]'), pedirCob = document.querySelector('[data-pedir-cob]');
  const ancMenu = document.querySelector('[data-ancla="menu"]');
  let cobActual = 'clasico';
  function ponerCob(c) {
    if (!NOMBRES[c] || c === cobActual) return; cobActual = c;
    botones.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.cob === c)));
    if (nombreCob) nombreCob.textContent = NOMBRES[c];
    if (pedirCob) pedirCob.href = 'https://wa.me/593979628153?text=' + encodeURIComponent(`Hola, ¿tienen hoy ${PREG[c]}?`);
    if (posterCob) posterCob.src = `assets/sitio/img/rollo3d-${c}.webp`;
    if (ancMenu) ancMenu.dataset.cobertura = c;
    dispatchEvent(new CustomEvent('cobertura', { detail: c }));
  }
  botones.forEach((b) => b.addEventListener('click', () => ponerCob(b.dataset.cob)));
  document.querySelectorAll('.carta [data-cob]').forEach((el) => {
    el.addEventListener('pointerenter', () => ponerCob(el.dataset.cob));
    el.addEventListener('focus', () => ponerCob(el.dataset.cob));
    if (el.tagName === 'LI') el.addEventListener('click', () => ponerCob(el.dataset.cob));
  });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) ponerCob(en.target.dataset.grupo); }), { rootMargin: '-48% 0px -48% 0px' });
    document.querySelectorAll('[data-grupo]').forEach((g) => io.observe(g));
  }

  /* ---------- 4 armador de cajas ---------- */
  const aviso = document.querySelector('.aviso');
  const abrirWA = (url) => {
    const v = window.open('about:blank', '_blank');
    const ir = () => { if (v) v.location = url; else location.href = url; };
    if (!aviso || reduce) return ir();
    aviso.hidden = false; aviso.classList.remove('sale');
    setTimeout(() => { aviso.classList.add('sale'); setTimeout(() => { aviso.hidden = true; }, 140); ir(); }, 700);
  };
  const form = document.querySelector('[data-caja]');
  if (form) {
    const S = {
      clasicos: ['Tradicional', 'Rollo de canela sin frosting'],
      premium: ['Nutella', 'Pistacho', 'Nutella y frutilla', 'Tres leches', 'Cheesecake de frutilla', 'Cheesecake maracuyá', 'Pizza (sin canela)'],
      especiales: ['Frutos rojos', 'Ferrero', 'Snickers', 'Dubái', 'Oreo', 'Galak', 'Crème brûlée', 'Tocino (sin canela)', 'Lasagna (sin canela)']
    };
    const A3D = { 'Tradicional': 'clasico', 'Rollo de canela sin frosting': 'sin', 'Nutella': 'nutella', 'Nutella y frutilla': 'nutella', 'Pistacho': 'pistacho', 'Frutos rojos': 'frutos', 'Cheesecake de frutilla': 'frutos' };
    const NOM = { clasicos: '4 rollos clásicos', premium: '4 rollos premium', especiales: '4 rollos especiales', mix: 'Caja mix (2 premium y 2 especiales)' };
    const caja = form.querySelector('[data-sabores]'), cont = form.querySelector('.contador'), res = form.querySelector('[data-resumen]'), ayuda = form.querySelector('[data-ayuda]');
    const huecos = [...form.querySelectorAll('[data-hueco]')], ancCaja = document.querySelector('[data-ancla="caja"]');
    // la caja arranca llena con un ejemplo que el cliente cambia
    const EJEMPLO = { 'clasicos|Tradicional': 3, 'clasicos|Rollo de canela sin frosting': 1 };
    let cuenta = { ...EJEMPLO };
    const tipo = () => form.tipo.value;
    const lista = () => tipo() === 'mix' ? [...S.premium.map((n) => [n, 'premium']), ...S.especiales.map((n) => [n, 'especiales'])] : S[tipo()].map((n) => [n, tipo()]);
    const total = (g) => Object.entries(cuenta).filter(([k]) => !g || k.startsWith(g + '|')).reduce((a, [, v]) => a + v, 0);
    const tope = () => tipo() === 'mix' ? 2 : 4;
    const pintarCaja = () => {
      caja.innerHTML = lista().map(([n, g]) => {
        const k = g + '|' + n, c = cuenta[k] || 0, et = tipo() === 'mix' ? `<small>${g}</small>` : '';
        return `<div class="sabor${c ? ' tiene' : ''}"><span class="sabor__n">${n}${et}</span><span class="sabor__ctl">
          <button type="button" data-k="${k}" data-d="-1" aria-label="Quitar un ${n}" ${c ? '' : 'disabled'}>−</button><output aria-label="${n}">${c}</output>
          <button type="button" data-k="${k}" data-d="1" aria-label="Sumar un ${n}" ${(total(g) >= tope() || total() >= 4) ? 'disabled' : ''}>+</button></span></div>`;
      }).join('');
      const t = total();
      const fila = Object.entries(cuenta).flatMap(([k, v]) => Array(v).fill(k.split('|')[1]));
      huecos.forEach((h, i) => {
        const sab = fila[i], img = sab ? `assets/sitio/img/rollo3d-${A3D[sab] || 'sin'}.webp` : '';
        if (h.dataset.img !== img) { h.dataset.img = img; h.style.backgroundImage = img ? `url(${img})` : ''; h.classList.remove('entra'); if (img) { void h.offsetWidth; h.classList.add('entra'); } }
        h.classList.toggle('lleno', !!sab); h.title = sab || '';
      });
      cont.textContent = `${t} de 4`; cont.classList.toggle('lleno', t === 4);
      ayuda.textContent = tipo() === 'mix' ? `Elige 2 premium (${total('premium')}/2) y 2 especiales (${total('especiales')}/2).` : tipo() === 'clasicos' ? 'Combina tradicional y sin frosting como quieras: 4 en total.' : 'Toca + para sumar un rollo de ese sabor.';
      const elegidos = Object.entries(cuenta).filter(([, v]) => v).map(([k, v]) => `${v} × ${k.split('|')[1]}`);
      res.textContent = t === 4 ? `${NOM[tipo()]}: ${elegidos.join(', ')}.` : `Te faltan ${4 - t} ${4 - t === 1 ? 'sabor' : 'sabores'} para completar la caja.`;
    };
    caja.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-k]'); if (!b) return;
      const k = b.dataset.k; cuenta[k] = Math.max(0, (cuenta[k] || 0) + +b.dataset.d);
      const sabor = k.split('|')[1];
      if (+b.dataset.d > 0 && A3D[sabor] && ancCaja) { ancCaja.dataset.cobertura = A3D[sabor]; dispatchEvent(new CustomEvent('cobertura', { detail: A3D[sabor] })); }
      pintarCaja();
      const igual = caja.querySelector(`button[data-k="${CSS.escape(k)}"][data-d="${b.dataset.d}"]`);
      (igual && !igual.disabled ? igual : caja.querySelector(`button[data-k="${CSS.escape(k)}"]:not(:disabled)`))?.focus();
    });
    form.addEventListener('change', (e) => { if (e.target.name === 'tipo') { cuenta = {}; pintarCaja(); } });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (total() !== 4) { form.classList.remove('sacude'); void form.offsetWidth; form.classList.add('sacude'); res.focus(); return; }
      const sel = form.donde, op = sel.options[sel.selectedIndex];
      const numWA = op.hasAttribute('data-manta') || sel.value === 'Retiro en Manta' ? '593992849584' : '593979628153';
      const elegidos = Object.entries(cuenta).filter(([, v]) => v).map(([k, v]) => `• ${v} × ${k.split('|')[1]}`).join('\n');
      const txt = `Hola La Rollería, quiero una caja:\n${NOM[tipo()]}\n${elegidos}\n${sel.value}.\n¿Me confirman disponibilidad?`;
      abrirWA(`https://wa.me/${numWA}?text=${encodeURIComponent(txt)}`);
    });
    pintarCaja();
  }

  /* ---------- 5 abierto ahora (hora de Ecuador continental, UTC-5) ---------- */
  const ahora = new Date(Date.now() + (new Date().getTimezoneOffset() - 300) * 60000);
  const dia = ahora.getDay(), hhmm = ahora.getHours() * 100 + ahora.getMinutes();
  const fmtH = (n) => `${Math.floor(n / 100)}:${String(n % 100).padStart(2, '0')}`;
  document.querySelectorAll('[data-horario]').forEach((local) => {
    const est = local.querySelector('[data-estado]'); if (!est) return;
    const h = JSON.parse(local.dataset.horario), hoy = h[dia];
    if (!hoy) { est.textContent = local.dataset.domingo ? 'Domingo: consulta por WhatsApp' : 'Hoy cerrado'; return; }
    if (hhmm >= hoy[0] && hhmm < hoy[1]) { est.textContent = `Abierto ahora · hasta las ${fmtH(hoy[1])}`; est.classList.add('abierto'); }
    else if (hhmm < hoy[0]) { est.textContent = `Abre hoy a las ${fmtH(hoy[0])}`; est.classList.add('cerrado'); }
    else { est.textContent = 'Cerrado ahora · abre mañana'; est.classList.add('cerrado'); }
  });

  /* ---------- 6 barra móvil y cifras ---------- */
  const barra = document.querySelector('.barra-movil');
  if (barra && 'IntersectionObserver' in window) {
    const ref = document.querySelector('.hero__botones');
    new IntersectionObserver(([en]) => barra.classList.toggle('visible', !en.isIntersecting && scrollY > 200)).observe(ref);
    addEventListener('scroll', () => { if (scrollY > innerHeight * 1.2) barra.classList.add('visible'); }, { passive: true });
  }
  if (!reduce && 'IntersectionObserver' in window) {
    const fmt = (v, d) => v.toFixed(d).replace('.', ',');
    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (!en.isIntersecting) return; io.unobserve(en.target);
      const el = en.target, fin = +el.dataset.count, d = +(el.dataset.decimales || 0), t0 = performance.now();
      const paso = (t) => { const p = Math.min(1, (t - t0) / 1000), k = 1 - Math.pow(1 - p, 3); el.textContent = fmt(fin * k, d); if (p < 1) requestAnimationFrame(paso); };
      requestAnimationFrame(paso);
    }), { threshold: .6 });
    document.querySelectorAll('[data-count]').forEach((el) => io.observe(el));
  }

  /* ---------- 7 rollo 3D diferido ---------- */
  // Se carga solo si hay WebGL, no se pidió ahorro de datos ni movimiento reducido, y cuando el menú está cerca.
  const puede3D = () => {
    if (reduce || q.has('sin3d')) return false;
    if (navigator.connection && (navigator.connection.saveData || /2g/.test(navigator.connection.effectiveType || ''))) return false;
    if (navigator.deviceMemory && navigator.deviceMemory < 3) return false;
    try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (_) { return false; }
  };
  let cargado = false;
  const cargar3D = () => {
    if (cargado || !puede3D()) return; cargado = true;
    const go = () => import(new URL('assets/sitio/rollo3d.js', location.href).href).then((m) => { const r = m.montarPagina(); if (r) r.cobertura(cobActual, true); }).catch(() => html.classList.add('sin-3d'));
    ('requestIdleCallback' in window) ? requestIdleCallback(go, { timeout: 1500 }) : setTimeout(go, 300);
  };
  const menuSec = document.querySelector('#menu');
  if (q.has('3d')) addEventListener('load', cargar3D);
  else if ('IntersectionObserver' in window && menuSec) {
    const io3 = new IntersectionObserver(([en]) => { if (en.isIntersecting) { io3.disconnect(); cargar3D(); } }, { rootMargin: '120% 0px' });
    addEventListener('load', () => io3.observe(menuSec), { once: true });
  }
})();
