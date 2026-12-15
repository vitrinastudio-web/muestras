/* HR Constructora · hr.js · Vitrina Studio
   JS propio y ligero (sin librerías). Microinteracciones elegidas (diseno/microinteracciones.md):
   3 pulso del WhatsApp cada 6 s (CSS) · 4 check y sacudida en el formulario ·
   5 aviso "Mensaje listo" antes de abrir WhatsApp.
   Firma de la web: el hero "del plano a la obra" (arrastrable) y la obra 3D que avanza con el scroll (obra3d.js).
   ?captura o prefers-reduced-motion = todo quieto y visible. */
(() => {
  const html = document.documentElement;
  const params = new URLSearchParams(location.search);
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches || params.has('captura');
  html.classList.add('js');
  if (quieto) html.classList.add('quieto');
  if (params.has('captura')) html.classList.add('captura');
  const es = (html.lang || 'es').startsWith('es');
  const t = (a, b) => (es ? a : b);
  window.HR = { quieto, es };

  /* ---- Aviso ("Mensaje listo") ---- */
  const aviso = document.querySelector('.aviso');
  let avisoT;
  const avisar = (txt) => {
    if (!aviso) return;
    aviso.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' + txt;
    aviso.classList.add('visible'); clearTimeout(avisoT);
    avisoT = setTimeout(() => aviso.classList.remove('visible'), 2200);
  };

  /* ---- Navegación ---- */
  const nav = document.querySelector('.nav');
  const waFlot = document.querySelector('.wa-flotante');
  let ultimaY = 0;
  const alScroll = () => {
    const y = scrollY;
    if (nav) {
      nav.classList.toggle('is-scrolled', y > 30);
      if (!nav.classList.contains('nav--abierto')) {
        const heroFin = (() => { const h = document.querySelector('.sec'); return h ? h.offsetTop + h.offsetHeight - innerHeight : 0; })();
        if (y > 500 && y > heroFin && y > ultimaY + 4) nav.classList.add('is-hidden');
        else if (y < ultimaY - 4 || y < 500) nav.classList.remove('is-hidden');
      }
    }
    if (waFlot) waFlot.classList.toggle('visible', y > innerHeight * 0.5);
    ultimaY = y;
  };
  addEventListener('scroll', alScroll, { passive: true }); alScroll();
  const bMenu = nav && nav.querySelector('.nav__menu');
  if (bMenu) {
    bMenu.addEventListener('click', () => {
      const ab = nav.classList.toggle('nav--abierto');
      bMenu.setAttribute('aria-expanded', ab);
      document.body.style.overflow = ab ? 'hidden' : '';
    });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('nav--abierto')) bMenu.click(); });
  }
  const aqui = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav__links a').forEach((a) => {
    const h = (a.getAttribute('href') || '').split('/').pop();
    if (h === aqui) a.setAttribute('aria-current', 'page');
  });

  /* ---- Contadores (dígitos escalonados, 900 ms) ---- */
  const contar = (el) => {
    const fin = parseFloat(el.dataset.count); if (isNaN(fin)) return;
    if (quieto) { el.textContent = fin.toLocaleString(html.lang); return; }
    const t0 = performance.now(), d = 900;
    const paso = (ahora) => {
      const k = Math.min(1, (ahora - t0) / d), e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(fin * e).toLocaleString(html.lang);
      if (k < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  };

  /* ---- Apariciones ---- */
  const vistos = '[data-reveal]';
  if ('IntersectionObserver' in window && !quieto) {
    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target; el.classList.add('visto');
      if (el.dataset.count) contar(el);
      io.unobserve(el);
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    document.querySelectorAll(vistos).forEach((el) => {
      io.observe(el);
    });
  } else document.querySelectorAll(vistos).forEach((el) => el.classList.add('visto'));
  // Red de seguridad para lo que ya se ve al cargar
  requestAnimationFrame(() => document.querySelectorAll('.hero [data-reveal],.cabecera [data-reveal]').forEach((el) => el.classList.add('visto')));

  /* ---- Hero: del plano a la obra (barrido al cargar y luego arrastrable) ---- */
  const visual = document.querySelector('[data-plano]');
  if (visual) {
    const set = (pct) => visual.style.setProperty('--corte', pct.toFixed(2) + '%');
    const finalPct = innerWidth < 900 ? 46 : 40;
    if (quieto) { set(finalPct); visual.classList.add('listo'); }
    else {
      set(100);
      const anim = (de, a, dur, luego) => {
        const t0 = performance.now();
        const f = (n) => {
          if (visual.classList.contains('tocado')) return;
          const k = Math.min(1, (n - t0) / dur), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
          set(de + (a - de) * e);
          if (k < 1) requestAnimationFrame(f); else if (luego) luego();
        };
        requestAnimationFrame(f);
      };
      const empezar = () => setTimeout(() => anim(100, 0, 1900, () => setTimeout(() => anim(0, finalPct, 900, () => visual.classList.add('listo')), 500)), 900);
      const img = visual.querySelector('.capa-obra img');
      if (img && !img.complete) img.addEventListener('load', empezar, { once: true }); else empezar();
    }
    let arrastrando = false;
    const mover = (e) => {
      const r = visual.getBoundingClientRect();
      set(Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)));
    };
    visual.addEventListener('pointerdown', (e) => { arrastrando = true; visual.classList.add('tocado', 'listo'); mover(e); });
    addEventListener('pointermove', (e) => { if (arrastrando) mover(e); }, { passive: true });
    addEventListener('pointerup', () => { arrastrando = false; });
    addEventListener('pointercancel', () => { arrastrando = false; });
  }

  /* ---- Carril de obras ---- */
  const pista = document.querySelector('[data-carril]');
  if (pista) {
    const dx = () => (pista.querySelector('.obra-card')?.getBoundingClientRect().width || 320) + 24;
    document.querySelector('[data-carril-adelante]')?.addEventListener('click', () => pista.scrollBy({ left: dx(), behavior: quieto ? 'auto' : 'smooth' }));
    document.querySelector('[data-carril-atras]')?.addEventListener('click', () => pista.scrollBy({ left: -dx(), behavior: quieto ? 'auto' : 'smooth' }));
  }

  /* ---- Galería: filtros ---- */
  const botonesF = document.querySelectorAll('[data-filtro]');
  const figs = document.querySelectorAll('[data-galeria] figure');
  const filtrar = (cat) => {
    botonesF.forEach((b) => b.setAttribute('aria-pressed', b.dataset.filtro === cat));
    figs.forEach((f) => { f.hidden = !(cat === 'todas' || (f.dataset.cat || '').split(' ').includes(cat)); });
  };
  botonesF.forEach((b) => b.addEventListener('click', () => filtrar(b.dataset.filtro)));
  if (botonesF.length) {
    const ver = params.get('ver');
    if (ver && [...botonesF].some((b) => b.dataset.filtro === ver)) { filtrar(ver); document.getElementById('galeria')?.scrollIntoView(); }
  }

  /* ---- Visor de fotos ---- */
  const conVisor = [...document.querySelectorAll('[data-visor] figure, figure[data-visor]')];
  if (conVisor.length) {
    const v = document.createElement('div'); v.className = 'visor'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', t('Foto ampliada', 'Enlarged photo'));
    v.innerHTML = '<button class="visor__cerrar" type="button" aria-label="' + t('Cerrar', 'Close') + '">×</button><img alt=""><div class="visor__pie"><span></span><div class="visor__nav"><button type="button" data-v="-1" aria-label="' + t('Anterior', 'Previous') + '">‹</button><button type="button" data-v="1" aria-label="' + t('Siguiente', 'Next') + '">›</button></div></div>';
    document.body.appendChild(v);
    const vi = v.querySelector('img'), vp = v.querySelector('.visor__pie span');
    let idx = 0, origen = null;
    const lista = () => conVisor.filter((f) => !f.hidden);
    const mostrar = (i) => {
      const l = lista(); idx = (i + l.length) % l.length; const f = l[idx], im = f.querySelector('img');
      vi.src = im.currentSrc || im.src; vi.alt = im.alt;
      const enlace = f.dataset.enlace ? ' · <a href="' + f.dataset.enlace + '" target="_blank" rel="noopener">' + t('Ver en Instagram', 'View on Instagram') + '</a>' : '';
      vp.innerHTML = (f.dataset.pie || im.alt) + enlace;
    };
    const abrir = (f) => { origen = document.activeElement; mostrar(lista().indexOf(f)); v.classList.add('abierto'); document.body.style.overflow = 'hidden'; v.querySelector('.visor__cerrar').focus(); };
    const cerrar = () => { v.classList.remove('abierto'); document.body.style.overflow = ''; if (origen) origen.focus(); };
    conVisor.forEach((f) => {
      f.tabIndex = 0; f.setAttribute('role', 'button');
      f.addEventListener('click', () => abrir(f));
      f.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(f); } });
    });
    v.querySelector('.visor__cerrar').addEventListener('click', cerrar);
    v.addEventListener('click', (e) => { if (e.target === v) cerrar(); });
    v.querySelectorAll('[data-v]').forEach((b) => b.addEventListener('click', () => mostrar(idx + +b.dataset.v)));
    addEventListener('keydown', (e) => {
      if (!v.classList.contains('abierto')) return;
      if (e.key === 'Escape') cerrar(); if (e.key === 'ArrowRight') mostrar(idx + 1); if (e.key === 'ArrowLeft') mostrar(idx - 1);
    });
  }

  /* ---- Cotiza por pasos → WhatsApp ---- */
  const form = document.querySelector('form[data-cotiza]');
  if (form) {
    const pasos = [...form.querySelectorAll('.paso-f')];
    const barras = [...form.querySelectorAll('.progreso i')];
    const err = form.querySelector('.error');
    const burbuja = document.querySelector('[data-burbuja]');
    const wa = form.dataset.wa;
    let actual = 0;
    const val = (n) => { const el = form.elements[n]; if (!el) return ''; if (el instanceof RadioNodeList) return el.value; return (el.value || '').trim(); };
    const etiqueta = (n) => { const c = form.querySelector('input[name="' + n + '"]:checked'); return c ? c.dataset.txt || c.value : ''; };
    const mensaje = () => {
      const nombre = val('nombre'), tipo = etiqueta('tipo'), terreno = etiqueta('terreno'), zona = etiqueta('zona');
      const m2 = val('m2'), hab = etiqueta('habitaciones'), plazo = etiqueta('plazo'), det = val('detalle');
      const L = [];
      L.push(t('Hola HR Constructora', 'Hi HR Constructora') + (nombre ? t(', soy ', ', this is ') + nombre : '') + '.');
      L.push(t('Quiero cotizar: ', 'I would like a quote for: ') + (tipo || '…'));
      if (terreno) L.push(t('Terreno: ', 'Plot: ') + terreno + (zona ? ' · ' + zona : ''));
      if (m2 || hab) L.push(t('Tamaño: ', 'Size: ') + [m2 ? m2 + ' m²' : '', hab ? hab + t(' habitaciones', ' bedrooms') : ''].filter(Boolean).join(' · '));
      if (plazo) L.push(t('Plazo: ', 'Timeline: ') + plazo);
      if (det) L.push(det);
      L.push(t('(Enviado desde la web)', '(Sent from the website)'));
      return L.join('\n');
    };
    const pintar = () => { if (burbuja) burbuja.textContent = mensaje(); };
    form.addEventListener('input', pintar); form.addEventListener('change', pintar);
    const ir = (i) => {
      actual = i;
      pasos.forEach((p, k) => { p.hidden = k !== i; });
      barras.forEach((b, k) => b.classList.toggle('on', k <= i));
      if (err) err.textContent = '';
      const foco = pasos[i].querySelector('h2'); if (foco) { foco.tabIndex = -1; foco.focus({ preventScroll: true }); }
      const top = form.getBoundingClientRect().top + scrollY - 120; if (scrollY > top) scrollTo({ top, behavior: quieto ? 'auto' : 'smooth' });
    };
    const fallo = (txt) => {
      if (err) err.textContent = txt;
      const p = pasos[actual]; p.classList.remove('sacude'); void p.offsetWidth; p.classList.add('sacude');
    };
    const valido = () => {
      const req = (pasos[actual].dataset.requiere || '').split(' ').filter(Boolean);
      for (const n of req) {
        if (n === 'consiente') { if (!form.elements.consiente.checked) { fallo(t('Marca la casilla de privacidad para continuar.', 'Tick the privacy box to continue.')); return false; } continue; }
        if (!val(n)) { fallo(n === 'nombre' ? t('Escribe tu nombre para que HR sepa con quién habla.', 'Add your name so HR knows who they are talking to.') : t('Elige una opción para seguir.', 'Pick an option to continue.')); return false; }
      }
      return true;
    };
    form.querySelectorAll('[data-siguiente]').forEach((b) => b.addEventListener('click', () => { if (valido()) ir(actual + 1); }));
    form.querySelectorAll('[data-atras]').forEach((b) => b.addEventListener('click', () => ir(Math.max(0, actual - 1))));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!valido()) return;
      const txt = mensaje();
      const url = 'https://wa.me/' + wa + '?text=' + encodeURIComponent(txt);
      try { localStorage.setItem('hr-consentimiento', JSON.stringify({ fecha: new Date().toISOString(), pagina: location.pathname, version: 'privacidad-v1-muestra', finalidad: 'cotizacion' })); } catch (_) {}
      const fin = form.querySelector('[data-final]');
      fin.querySelector('[data-abrir]').href = url;
      fin.querySelector('[data-resumen]').textContent = txt;
      ir(pasos.indexOf(fin));
      requestAnimationFrame(() => fin.classList.add('visible-ok'));
      setTimeout(() => { window.open(url, '_blank', 'noopener'); }, 1100);
    });
    const tipo = params.get('tipo');
    if (tipo) { const r = form.querySelector('input[name="tipo"][value="' + tipo + '"]'); if (r) r.checked = true; }
    ir(0); pintar();
  }

  /* ---- Mi obra: seguimiento por código (datos de ejemplo) ---- */
  const seg = document.querySelector('form[data-seguimiento]');
  if (seg) {
    const D = {
      'HR-0412': { pct: 72, nombre: t('Casa en Isla Mocolí (ejemplo)', 'Home in Isla Mocolí (example)'), nota: t('Esta semana: porcelanato de planta baja y muebles de cocina.', 'This week: ground-floor tiles and kitchen units.'),
        fases: [['hecho', t('Planos aprobados', 'Plans approved'), t('Enero 2026', 'January 2026')], ['hecho', t('Cimentación', 'Foundations'), t('Febrero 2026', 'February 2026')], ['hecho', t('Estructura y obra gris', 'Structure and shell'), t('Abril 2026', 'April 2026')], ['actual', t('Acabados', 'Finishes'), t('En curso', 'In progress')], ['pendiente', t('Entrega de llaves', 'Key handover'), t('Te avisamos por WhatsApp', 'We will message you on WhatsApp')]] },
      'HR-1120': { pct: 18, nombre: t('Casa en terreno propio (ejemplo)', 'Home on own plot (example)'), nota: t('Replanteo listo. Fundiendo plintos y cadenas.', 'Setting out done. Pouring footings and ground beams.'),
        fases: [['hecho', t('Planos aprobados', 'Plans approved'), t('Octubre 2026', 'October 2026')], ['actual', t('Cimentación', 'Foundations'), t('En curso', 'In progress')], ['pendiente', t('Estructura y obra gris', 'Structure and shell'), ''], ['pendiente', t('Acabados', 'Finishes'), ''], ['pendiente', t('Entrega de llaves', 'Key handover'), '']] },
      'HR-0907': { pct: 100, nombre: t('Casa en Isla Celeste (ejemplo)', 'Home in Isla Celeste (example)'), nota: t('¡Entregada! Gracias por confiar en nosotros.', 'Handed over! Thank you for trusting us.'),
        fases: [['hecho', t('Planos aprobados', 'Plans approved'), ''], ['hecho', t('Cimentación', 'Foundations'), ''], ['hecho', t('Estructura y obra gris', 'Structure and shell'), ''], ['hecho', t('Acabados', 'Finishes'), ''], ['hecho', t('Entrega de llaves', 'Key handover'), t('Septiembre 2026', 'September 2026')]] },
    };
    const out = document.querySelector('[data-resultado]');
    const errS = seg.querySelector('.error');
    const buscar = (cod) => {
      cod = (cod || '').trim().toUpperCase().replace(/\s+/g, '');
      if (!/^HR-/.test(cod) && /^\d+$/.test(cod)) cod = 'HR-' + cod;
      const o = D[cod];
      if (!o) { errS.textContent = t('No encontramos ese código. Prueba con uno de ejemplo.', "We couldn't find that code. Try one of the examples."); seg.classList.remove('sacude'); void seg.offsetWidth; seg.classList.add('sacude'); return; }
      errS.textContent = '';
      out.hidden = false;
      out.querySelector('[data-r-nombre]').textContent = o.nombre;
      out.querySelector('[data-r-codigo]').textContent = cod;
      const p = out.querySelector('[data-r-pct]'); p.dataset.count = o.pct; contar(p);
      const m = out.querySelector('.medidor'); m.style.setProperty('--pct', '0%'); requestAnimationFrame(() => requestAnimationFrame(() => m.style.setProperty('--pct', o.pct + '%')));
      out.querySelector('[data-r-nota]').textContent = o.nota;
      const vista = out.querySelector('[data-r-vista]'); if (vista) vista.src = vista.src.replace(/\d{4}\.webp$/, (o.pct < 40 ? '0090' : o.pct < 100 ? '0122' : '0150') + '.webp');
      out.querySelector('.tiempo').innerHTML = o.fases.map(([c, n, f]) => '<li class="' + c + '"><strong>' + n + '</strong><span>' + (f || (c === 'pendiente' ? t('Pendiente', 'Pending') : '')) + '</span></li>').join('');
    };
    seg.addEventListener('submit', (e) => { e.preventDefault(); buscar(seg.elements.codigo.value); });
    document.querySelectorAll('[data-codigo]').forEach((b) => b.addEventListener('click', () => { seg.elements.codigo.value = b.dataset.codigo; buscar(b.dataset.codigo); }));
    if (!params.get('codigo')) { seg.elements.codigo.value = 'HR-0412'; buscar('HR-0412'); }
    if (params.get('codigo')) { seg.elements.codigo.value = params.get('codigo'); buscar(params.get('codigo')); }
  }
  /* ---- v3 · Índice de obras: la foto sigue al cursor (solo con ratón) ---- */
  const indice = document.querySelector('[data-indice]');
  const flot = document.querySelector('.indice__flotante');
  if (indice && flot && matchMedia('(hover:hover) and (min-width:901px)').matches) {
    const fImg = flot.querySelector('img');
    let x = 0, y = 0, fx = 0, fy = 0, vivo = false;
    const seguir = () => { fx += (x - fx) * 0.16; fy += (y - fy) * 0.16; flot.style.left = fx + 'px'; flot.style.top = fy + 'px'; if (vivo) requestAnimationFrame(seguir); };
    indice.querySelectorAll('a[data-foto]').forEach((a) => {
      a.addEventListener('mouseenter', (e) => { x = e.clientX + 170; y = e.clientY; fImg.src = a.dataset.foto; flot.classList.add('on'); if (!vivo) { vivo = true; fx = x; fy = y; requestAnimationFrame(seguir); } });
      a.addEventListener('mouseleave', () => { flot.classList.remove('on'); vivo = false; });
    });
    addEventListener('mousemove', (e) => { x = e.clientX + 170; y = e.clientY; }, { passive: true });
  }

  /* ---- v3 · Foto a sangre con paralaje suave ---- */
  const para = document.querySelector('[data-paralaje]');
  if (para && !quieto) {
    const mover = () => {
      const r = para.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const k = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
      para.style.transform = `translate3d(0,${(k * -6).toFixed(2)}%,0)`;
    };
    addEventListener('scroll', mover, { passive: true }); mover();
  }

  /* ---- v3 · Huecos de vídeo (clips de Higgsfield) ----
     Cualquier elemento con data-video="hr-casa.mp4" pone ese clip encima de su foto, en bucle y
     sin sonido, solo si el archivo está en assets/sitio/video/ (lo lista videos.json, que genera
     construir.sh). Si no está, se queda la foto y no se pide nada más. */
  const huecos = document.querySelectorAll('[data-video]');
  if (huecos.length && !(navigator.connection && navigator.connection.saveData)) {
    const raizA = (document.querySelector('link[href*="sitio/estilo.css"]')?.getAttribute('href') || '').replace(/estilo\.css.*$/, '');
    // el clip espera al primer gesto: ni compite con la foto al cargar ni gasta datos de quien solo mira
    const gesto = new Promise((ok) => ['scroll', 'pointerdown', 'pointermove', 'touchstart', 'keydown'].forEach((e) => addEventListener(e, ok, { once: true, passive: true })));
    gesto.then(() => fetch(raizA + 'video/videos.json')).then((r) => (r.ok ? r.json() : [])).catch(() => []).then((lista) => {
      if (!Array.isArray(lista) || !lista.length) return;
      const io = new IntersectionObserver((ents) => ents.forEach((en) => {
        const v = en.target.querySelector('video'); if (!v) return;
        if (en.isIntersecting) v.play().catch(() => {}); else v.pause();
      }), { rootMargin: '100px' });
      huecos.forEach((h) => {
        if (!lista.includes(h.dataset.video)) return;
        const v = document.createElement('video');
        Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'metadata' });
        v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
        const img = h.querySelector('img'); if (img) v.poster = img.currentSrc || img.src;
        v.src = raizA + 'video/' + h.dataset.video;
        const et = document.createElement('span'); et.className = 'video-ia'; et.textContent = t('Vídeo con IA a partir de la foto', 'AI video made from the photo');
        v.addEventListener('playing', () => { v.classList.add('on'); et.classList.add('on'); }, { once: true });
        h.appendChild(v); h.appendChild(et); if (!quieto) io.observe(h);
      });
    });
  }
  /* ---- v3 · Recorrido por su cocina: el clip avanza con el scroll ----
     Solo si el clip está publicado (videos.json). La versión web lleva un fotograma clave cada 6
     para que moverlo sea fluido. Sin clip, queda la foto. Movimiento reducido: el clip no se mueve. */
  const rec = document.querySelector('[data-recorrido]');
  if (rec) {
    const raizA = (document.querySelector('link[href*="sitio/estilo.css"]')?.getAttribute('href') || '').replace(/estilo\.css.*$/, '');
    const fija = rec.querySelector('.recorrido__fija');
    const medir = () => { const r = rec.getBoundingClientRect(); return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))); };
    const pintarBarra = () => rec.style.setProperty('--rec', medir().toFixed(3));
    addEventListener('scroll', pintarBarra, { passive: true }); pintarBarra();
    const montar = () => fetch(raizA + 'video/videos.json').then((r) => (r.ok ? r.json() : [])).catch(() => []).then((lista) => {
      if (!Array.isArray(lista) || !lista.includes(rec.dataset.recorrido)) return;
      const v = document.createElement('video');
      Object.assign(v, { muted: true, playsInline: true, preload: 'auto' });
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
      v.poster = raizA + 'video/' + rec.dataset.recorrido.replace('.mp4', '.webp');
      // entero en memoria: así se puede mover con el scroll aunque el servidor no admita peticiones parciales
      const ruta = raizA + 'video/' + rec.dataset.recorrido;
      fetch(ruta).then((r) => (r.ok ? r.blob() : Promise.reject())).then((b) => { v.src = URL.createObjectURL(b); }).catch(() => { v.src = ruta; });
      fija.querySelector('img').after(v);
      let meta = 0, cur = -1, activo = false;
      const bucle = () => {
        if (!activo) return;
        if (v.duration) {
          meta = medir() * (v.duration - 0.05);
          if (Math.abs(meta - cur) > 0.02 && !v.seeking) { cur += (meta - cur) * 0.35; if (Math.abs(meta - cur) < 0.03) cur = meta; v.currentTime = Math.max(0, cur); }
        }
        requestAnimationFrame(bucle);
      };
      v.addEventListener('loadeddata', () => { v.classList.add('on'); if (quieto) v.currentTime = Math.min(1.5, v.duration / 2); }, { once: true });
      if (!quieto) new IntersectionObserver(([en]) => { const antes = activo; activo = en.isIntersecting; if (activo && !antes) requestAnimationFrame(bucle); }).observe(rec);
    });
    new IntersectionObserver(([en], io) => { if (en.isIntersecting) { io.disconnect(); montar(); } }, { rootMargin: '800px 0px' }).observe(rec);
  }
  // ---------- Hilo de replanteo: la obra avanza con la página (solo portada) ----------
  // Escritorio: línea vertical en el margen. Móvil: línea fina sobre la barra fija con la etapa.
  const tramos = [...document.querySelectorAll('[data-hilo]')];
  const heroSec = document.querySelector('.sec, .tira') || document.querySelector('.cabecera');
  const barraM = document.querySelector('.barra-movil');
  if (tramos.length && heroSec && !params.has('captura')) {
    const ancho = innerWidth > 1100;
    let hilo, etq;
    // la firma: la fachada de la M58-1 se dibuja a línea a medida que se baja
    const CASA = '<svg class="hilo__casa" viewBox="0 0 88 74"><path pathLength="1" style="--i:0" d="M4 70V26L24 20V70"/><path pathLength="1" style="--i:1" d="M24 70V14L42 8V70"/><path pathLength="1" style="--i:2" d="M42 70V10L82 2V70"/><path pathLength="1" style="--i:3" d="M4 70H86"/><path pathLength="1" style="--i:4" d="M42 40H82"/><path pathLength="1" style="--i:5" d="M46 12V38"/><path pathLength="1" style="--i:6" d="M52 11V38"/><path pathLength="1" style="--i:7" d="M58 10V38"/><path pathLength="1" style="--i:8" d="M64 9V38"/><path pathLength="1" style="--i:9" d="M70 7V38"/><path pathLength="1" style="--i:10" d="M76 6V38"/><path pathLength="1" style="--i:11" d="M28 66V20L38 17V66Z"/><path pathLength="1" style="--i:12" d="M28 34H38"/><path pathLength="1" style="--i:13" d="M28 50H38"/><path pathLength="1" style="--i:14" d="M8 46V31L20 28V46Z"/><path pathLength="1" style="--i:15" d="M46 70V48H54V70"/><path pathLength="1" style="--i:16" d="M58 66V48H78V66Z"/><path pathLength="1" style="--i:17" d="M68 48V66"/></svg>';
    if (ancho) {
      hilo = document.createElement('div');
      hilo.className = 'hilo'; hilo.setAttribute('aria-hidden', 'true');
      hilo.innerHTML = CASA + '<i class="hilo__pista"></i><i class="hilo__trazo"></i><i class="hilo__punto"></i><span class="hilo__etapa"></span><i class="hilo__lote"></i>';
      document.body.appendChild(hilo);
    } else if (barraM) {
      hilo = document.createElement('div');
      hilo.className = 'hilo-m'; hilo.setAttribute('aria-hidden', 'true');
      hilo.innerHTML = CASA + '<i class="hilo-m__trazo"></i><span class="hilo-m__etapa"></span><i class="hilo-m__lote"></i>';
      barraM.prepend(hilo);
    }
    if (hilo) {
      etq = hilo.querySelector('span');
      const ultimo = tramos[tramos.length - 1];
      // estacas: una por etapa, en su sitio a lo largo del hilo
      const conEtapa = tramos.filter((t, j) => t.dataset.hilo && (j === 0 || t.dataset.hilo !== tramos[j - 1].dataset.hilo));
      const estacas = conEtapa.map((t) => { const e = document.createElement('i'); e.className = ancho ? 'hilo__estaca' : 'hilo-m__estaca'; hilo.appendChild(e); return { t, e }; });
      const colocarEstacas = () => {
        const ini = Math.max(0, heroSec.offsetTop + heroSec.offsetHeight - innerHeight);
        const fin = ultimo.offsetTop + ultimo.offsetHeight * 0.5 - innerHeight * 0.5;
        estacas.forEach(({ t, e }) => {
          const k = Math.min(1, Math.max(0, (t.offsetTop - innerHeight * 0.45 - ini) / Math.max(1, fin - ini)));
          e.style.setProperty('--en', k.toFixed(4)); e.dataset.k = k;
        });
      };
      colocarEstacas(); addEventListener('resize', colocarEstacas); addEventListener('load', colocarEstacas);
      const aSangre = ancho ? [...document.querySelectorAll('.sangre, .ficha-obra--sangre figure, .tira')] : [];
      let pend = false;
      const pintar = () => {
        pend = false;
        const ini = Math.max(0, heroSec.offsetTop + heroSec.offsetHeight - innerHeight);
        const fin = ultimo.offsetTop + ultimo.offsetHeight * 0.5 - innerHeight * 0.5;
        const k = Math.min(1, Math.max(0, (scrollY - ini) / Math.max(1, fin - ini)));
        hilo.style.setProperty('--hilo', k.toFixed(4));
        hilo.classList.toggle('on', scrollY >= Math.max(ini, 60));
        hilo.classList.toggle('cierra', k >= 0.995);
        estacas.forEach(({ e }) => e.classList.toggle('pasada', k >= +e.dataset.k - 0.002));
        let actual = tramos[0];
        for (const t of tramos) if (t.getBoundingClientRect().top < innerHeight * 0.55) actual = t;
        hilo.classList.toggle('sobre-papel', actual.classList.contains('papel'));
        // sobre una foto a sangre el hilo se retira: ni pisa la imagen ni se deja de leer
        hilo.classList.toggle('sobre-foto', aSangre.some((x) => { const r = x.getBoundingClientRect(); return r.top < innerHeight * 0.6 && r.bottom > innerHeight * 0.4; }));
        const h = actual.dataset.hilo || '';
        if (etq.dataset.v !== h) {
          etq.dataset.v = h;
          const [num, ...resto] = h.split(' · ');
          etq.innerHTML = resto.length ? `<b>${num}</b><em>${resto.join(' · ')}</em>` : h;
          etq.classList.remove('cambia'); void etq.offsetWidth; etq.classList.add('cambia');
        }
      };
      addEventListener('scroll', () => { if (!pend) { pend = true; requestAnimationFrame(pintar); } }, { passive: true });
      addEventListener('resize', pintar);
      pintar();
    }
  }
  // ---------- Uniones: la foto siguiente se "abre" con el scroll (máscara que se ensancha) ----------
  const aperturas = [...document.querySelectorAll('.sangre, .recorrido')];
  if (aperturas.length && !quieto) {
    let pend = false;
    const abrir = () => {
      pend = false;
      aperturas.forEach((el) => {
        const r = el.getBoundingClientRect();
        const k = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight * 0.85)));
        el.style.setProperty('--abre', (1 - Math.pow(1 - k, 2)).toFixed(3));
      });
    };
    addEventListener('scroll', () => { if (!pend) { pend = true; requestAnimationFrame(abrir); } }, { passive: true });
    abrir();
  }
  // el botón flotante de WhatsApp se aparta cuando hay otra llamada a la acción o el pie a la vista
  {
    const wa = document.querySelector('.wa-flotante');
    const tapan = [...document.querySelectorAll('.seg, footer, [aria-labelledby="t-cta"]')];
    if (wa && tapan.length && 'IntersectionObserver' in window) {
      const vistos = new Set();
      const io = new IntersectionObserver(es => {
        for (const e of es) e.isIntersecting ? vistos.add(e.target) : vistos.delete(e.target);
        wa.classList.toggle('oculto', vistos.size > 0);
      }, { rootMargin: '0px 0px -12% 0px' });
      tapan.forEach(t => io.observe(t));
    }
  }
  {
    const mas = document.querySelector('[data-mas]'), gal = document.querySelector('[data-corta]');
    if (mas && gal) {
      mas.addEventListener('click', () => { gal.removeAttribute('data-corta'); mas.parentElement.remove(); });
      document.querySelectorAll('[data-filtro]').forEach(b => b.addEventListener('click', () => { if (b.dataset.filtro !== 'todas') { gal.removeAttribute('data-corta'); mas.parentElement.remove(); } }));
      if (params.has('ver')) { gal.removeAttribute('data-corta'); mas.parentElement.remove(); }
    }
  }
  {
    const ci = document.querySelector('[data-cierre]');
    if (ci && !quieto) {
      const f = () => { const r = ci.getBoundingClientRect(); ci.style.setProperty('--k', Math.min(1, Math.max(0, (innerHeight * 0.75 - r.top) / (innerHeight * 0.75))).toFixed(3)); };
      addEventListener('scroll', f, { passive: true }); f();
    }
  }
  // Proyectos: cada obra aparece primero como boceto a línea (su propia foto pasada por un filtro de bordes) y se revela
  {
    const fotos = [...document.querySelectorAll('.ficha-obra__fotos figure[data-boceto]')];
    if (fotos.length && !matchMedia('(prefers-reduced-motion: reduce)').matches && !document.documentElement.classList.contains('captura')) {
      const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.style.position = 'absolute';
      svg.innerHTML = '<filter id="trazo" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feGaussianBlur stdDeviation="1.5"/><feConvolveMatrix order="3" kernelMatrix="-1 -1 -1 -1 8 -1 -1 -1 -1" preserveAlpha="true"/><feComponentTransfer><feFuncR type="linear" slope="-9" intercept="1.35"/><feFuncG type="linear" slope="-9" intercept="1.35"/><feFuncB type="linear" slope="-9" intercept="1.35"/></feComponentTransfer></filter>';
      document.body.appendChild(svg);
      const io = new IntersectionObserver(es => es.forEach(e => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target); setTimeout(() => e.target.classList.add('revelado'), 450);
      }), { threshold: 0.45 });
      fotos.forEach(fig => {
        const img = fig.querySelector('img'); if (!img) return;
        const b = document.createElement('span'); b.className = 'boceto'; b.setAttribute('aria-hidden', 'true');
        const c = img.cloneNode(); c.removeAttribute('srcset'); c.alt = ''; c.loading = 'lazy'; if (fig.dataset.ancha && innerWidth > 860) c.src = fig.dataset.ancha; if (fig.dataset.boceto) { c.src = fig.dataset.boceto; b.classList.add('boceto--mano'); }
        b.appendChild(c); fig.appendChild(b); fig.classList.add('con-boceto'); io.observe(fig);
      });
    }
  }
})();
