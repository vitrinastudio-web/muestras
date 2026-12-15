/* La Rollería v3 · JS de la página (sin librerías).
   1 Hero: el clip (del macro al rollo entero) en fotogramas que avanzan con el scroll
     (assets/sitio/video/fotogramas/manifest.json, ver fuente/extraer-video.sh); sin ellos, la foto real.
   3 Menú: vitrina con fotos reales que funden por botón y por grupo; foto junto al cursor en la carta.
   4 Armador de cajas → WhatsApp (Manta a su número). 5 «Abierto ahora» por local. 6 Cifras, barra móvil.
   7 Bordes curvos entre secciones (CSS). 8 Hilo de canela en SVG que se dibuja con el scroll y une 01 → 07.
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
    if (movil) { // a sangre: el plano a todo el ancho arriba y se funde en cacao, donde va el texto
      const mh = im.naturalHeight * (W / im.naturalWidth), y = Math.min(0, H * 0.66 - mh);
      ctx.fillStyle = '#1b110b'; ctx.fillRect(0, 0, W, H);
      ctx.drawImage(im, 0, y, W, mh);
      const gr = ctx.createLinearGradient(0, y + mh * 0.5, 0, y + mh);
      gr.addColorStop(0, 'rgba(27,17,11,0)'); gr.addColorStop(1, 'rgba(27,17,11,1)');
      ctx.fillStyle = gr; ctx.fillRect(0, y + mh * 0.5, W, mh * 0.5 + 2);
    } else ctx.drawImage(im, (W - w) * 0.85, (H - h) * 0.5, w, h);
    hero.classList.add('secuencia-lista');
  }
  function alScrollHero() {
    const p = progresoHero();
    // macro → cita 1, a media distancia → cita 2, rollo entero → el titular
    const paso = p < 0.5 ? 0 : 1;
    pasos.forEach((li, i) => li.classList.toggle('activo', i === paso));
    if (hero.dataset.paso !== String(paso)) hero.dataset.paso = paso;
    if (num) num.textContent = '0' + (paso + 1);
    // el clip arranca en su primer plano nítido (el 22 % inicial es un macro blando)
    if (man) pintar(Math.round((0.22 + 0.78 * p) * (man.total - 1)));
  }
  async function leer(url) { try { const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) return null; return await r.json(); } catch (_) { return null; } }
  async function iniciarSecuencia() {
    man = await leer('assets/sitio/video/fotogramas/manifest.json');
    if (man) { base = 'assets/sitio/video/fotogramas/'; hero.classList.add('hero--video'); }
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
    let empezado = false;
    const empezar = () => { if (empezado) return; empezado = true; removeEventListener('scroll', empezar); siguiente(); };
    if (scrollY > 0) empezar(); else { addEventListener('scroll', empezar, { passive: true }); setTimeout(empezar, 4000); }
    // el primer fotograma ya está en pantalla como póster
    const i0 = Math.round(0.22 * (man.total - 1)), im0 = new Image(); im0.src = ruta(plantilla, i0 + 1); fotos[i0] = im0; im0.onload = () => { ultimo = -1; alScrollHero(); };
  }
  addEventListener('scroll', () => requestAnimationFrame(alScrollHero), { passive: true });
  if (document.readyState === 'complete') iniciarSecuencia(); else addEventListener('load', iniciarSecuencia, { once: true });

  /* ---------- 3 vitrina de fotos reales (fundido) + foto junto al cursor en la carta ---------- */
  const FOTOS = {
    banana: ['Banana con almendras', 'el rollo de banana con almendras', 'assets/sitio/img/rollo-banana-600.webp'],
    chocolate: ['Chocolate navideño', 'el rollo de chocolate navideño', 'assets/sitio/img/rollo-chocolate-600.webp'],
    arroz: ['Arroz con leche', 'el rollo de arroz con leche', 'assets/sitio/img/rollo-arroz-600.webp'],
    rosca: ['Rosca de Reyes', 'la Rosca de Reyes (bajo pedido)', 'assets/sitio/img/rosca-600.webp'],
    cafe: ['Latte frío', 'el latte frío', 'assets/sitio/img/cafe-frio-480.webp'],
  };
  const figs = [...document.querySelectorAll('[data-vitrina] [data-foto]')];
  const botones = [...document.querySelectorAll('.coberturas [data-foto]')];
  const nombres = [...document.querySelectorAll('[data-nombre-foto]')], pedirFoto = document.querySelector('[data-pedir-foto]');
  let fotoActual = 'chocolate';
  function ponerFoto(c) {
    if (!figs.some((f) => f.dataset.foto === c) || c === fotoActual) return; fotoActual = c;
    figs.forEach((f) => f.classList.toggle('activo', f.dataset.foto === c));
    botones.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.foto === c)));
    nombres.forEach((n) => { n.textContent = FOTOS[c][0]; });
    if (pedirFoto) pedirFoto.href = 'https://wa.me/593979628153?text=' + encodeURIComponent(`Hola, ¿tienen hoy ${FOTOS[c][1]}?`);
  }
  botones.forEach((b) => b.addEventListener('click', () => ponerFoto(b.dataset.foto)));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) ponerFoto(en.target.dataset.grupo); }), { rootMargin: '-48% 0px -48% 0px' });
    document.querySelectorAll('[data-grupo]').forEach((g) => io.observe(g));
  }
  // foto real que sigue al cursor (solo con ratón)
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const flot = document.createElement('img'); flot.className = 'cursor-foto'; flot.alt = ''; flot.setAttribute('aria-hidden', 'true'); document.body.append(flot);
    let tx = 0, ty = 0, x = 0, y = 0, vivo = false;
    const mover = () => { x += (tx - x) * 0.2; y += (ty - y) * 0.2; flot.style.transform = `translate3d(${x + 24}px, ${y - 90}px, 0) rotate(${(tx - x) * 0.05}deg)`; if (vivo) requestAnimationFrame(mover); };
    document.querySelectorAll('.carta [data-foto]').forEach((el) => {
      el.addEventListener('pointerenter', (e) => { flot.src = FOTOS[el.dataset.foto][2]; tx = x = e.clientX; ty = y = e.clientY; flot.classList.add('ve'); if (!vivo) { vivo = true; mover(); } if (el.dataset.foto !== 'cafe') ponerFoto(el.dataset.foto); });
      el.addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; });
      el.addEventListener('pointerleave', () => { flot.classList.remove('ve'); vivo = false; });
    });
  }
  document.querySelectorAll('.carta li[data-foto]').forEach((el) => { if (el.dataset.foto !== 'cafe') el.addEventListener('click', () => ponerFoto(el.dataset.foto)); });

  if (movil) {
    document.querySelectorAll('.carta__grupo').forEach((g, i) => {
      const t = g.querySelector('.carta__t'); if (!t) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'carta__abre'; b.innerHTML = t.innerHTML; t.textContent = ''; t.append(b);
      const abrir = (v) => { g.classList.toggle('abierto', v); b.setAttribute('aria-expanded', String(v)); };
      abrir(i === 0); b.addEventListener('click', () => abrir(!g.classList.contains('abierto')));
    });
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
    const COLOR = { 'Rollo de canela sin frosting': 'none', 'Nutella': '#3b1909', 'Nutella y frutilla': '#3b1909', 'Ferrero': '#3b1909', 'Snickers': '#5a3317', 'Oreo': '#2a2522', 'Galak': '#f7f1e6', 'Pistacho': '#b9c97f', 'Dubái': '#9fb46a', 'Frutos rojos': '#b8284a', 'Cheesecake de frutilla': '#d9566e', 'Cheesecake maracuyá': '#f0b83a', 'Crème brûlée': '#d8913a', 'Tres leches': '#fbf6ec', 'Tocino (sin canela)': '#c06a3c', 'Pizza (sin canela)': '#d2452e', 'Lasagna (sin canela)': '#c8502e' };
    const ESPIRAL = 'M22 24c0-3 4-4 6-2s1 7-3 8-9-2-9-7 5-10 11-9 10 6 9 12-7 11-13 10-12-7-11-14';
    const rolloSVG = (sab) => { const g = COLOR[sab] || '#f4ead8'; return `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="#d39a5c"/><circle cx="24" cy="24" r="22" fill="none" stroke="#a9602b" stroke-width="2"/><path d="${ESPIRAL}" fill="none" stroke="#8a4319" stroke-width="3.2" stroke-linecap="round"/>${g === 'none' ? '' : `<path d="${ESPIRAL}" fill="none" stroke="${g}" stroke-width="5.4" stroke-linecap="round" opacity=".93" transform="translate(.6 -1.1)"/>`}</svg>`; };
    const NOM = { clasicos: '4 rollos clásicos', premium: '4 rollos premium', especiales: '4 rollos especiales', mix: 'Caja mix (2 premium y 2 especiales)' };
    const caja = form.querySelector('[data-sabores]'), cont = form.querySelector('.contador'), res = form.querySelector('[data-resumen]'), ayuda = form.querySelector('[data-ayuda]');
    const huecos = [...form.querySelectorAll('[data-hueco]')];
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
        const sab = fila[i] || '';
        if (h.dataset.sab !== sab) { h.dataset.sab = sab; h.innerHTML = sab ? rolloSVG(sab) : ''; h.classList.remove('entra'); if (sab) { void h.offsetWidth; h.classList.add('entra'); } }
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
    else {
      const dias = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
      let k = 1; while (k < 7 && !h[(dia + k) % 7]) k++;
      const prox = h[(dia + k) % 7];
      est.textContent = prox ? `Cerrado ahora · abre ${k === 1 ? 'mañana' : 'el ' + dias[(dia + k) % 7]} a las ${fmtH(prox[0])}` : 'Cerrado ahora';
      est.classList.add('cerrado');
    }
  });

  /* ---------- 6 barra móvil y cifras ---------- */
  const barra = document.querySelector('.barra-movil');
  if (barra && 'IntersectionObserver' in window) {
    const ref = document.querySelector('.hero__botones');
    // oculta mientras se vea el CTA del hero (que sigue fijo durante toda la secuencia)
    let heroVisto = true, pieVisto = false;
    const poner = () => { const v = !heroVisto && !pieVisto; barra.classList.toggle('visible', v); html.classList.toggle('con-barra', v); };
    new IntersectionObserver(([en]) => { heroVisto = en.isIntersecting; poner(); }).observe(ref);
    const pieEl = document.querySelector('.pie'); if (pieEl) new IntersectionObserver(([en]) => { pieVisto = en.isIntersecting; poner(); }).observe(pieEl);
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

  /* ---------- 8 hilo de canela: la espiral del logo se desenrolla y une 01 → 07 ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  const hilo = document.createElementNS(NS, 'svg'); hilo.setAttribute('class', 'hilo'); hilo.setAttribute('aria-hidden', 'true');
  const trazo = document.createElementNS(NS, 'path'), veta = document.createElementNS(NS, 'path'), brillo = document.createElementNS(NS, 'path'); veta.setAttribute('class', 'hilo__veta'); brillo.setAttribute('class', 'hilo__brillo'); hilo.append(trazo, veta, brillo); document.body.append(hilo);
  let largo = 0, tabla = [];
  function espiral(cx, cy, r, d, entrada) { // 1,5 vueltas hacia dentro alrededor de (cx, cy)
    let s = ''; const n = 40;
    for (let k = 0; k <= n; k++) { const u = k / n, a = entrada + u * Math.PI * 3 * d, rr = r * (1 - 0.72 * u); s += `L${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`; }
    return s;
  }
  function trazar() {
    hilo.setAttribute('height', 0); // si no, el propio SVG estira la página y nunca encoge
    const doc = document.documentElement, pie = document.querySelector('.pie'), alto = pie ? pie.getBoundingClientRect().bottom + scrollY : doc.scrollHeight, ancho = doc.clientWidth;
    hilo.setAttribute('width', ancho); hilo.setAttribute('height', alto); hilo.setAttribute('viewBox', `0 0 ${ancho} ${alto}`);
    const m = parseFloat(getComputedStyle(doc).getPropertyValue('--m')) || 24, g = movil ? 7 : Math.max(9, m * 0.42);
    const marcas = [...document.querySelectorAll('main .num, .pie__o')].map((el) => {
      const r = el.getBoundingClientRect(); return { el, x: r.left + scrollX, y: r.top + scrollY + r.height / 2, w: r.width, h: r.height };
    }).filter((p) => p.h > 0).sort((a, b) => a.y - b.y);
    if (!marcas.length) return;
    // costuras entre secciones: ahí el hilo cruza la página de lado a lado (zona sin texto)
    const costuras = [...document.querySelectorAll('[data-fondo]')].slice(1).map((z) => z.getBoundingClientRect().top + scrollY);
    const amp = ancho - g * 2;
    let x0 = g, y0 = marcas[0].y - 220, d = `M${x0} ${y0}`;
    marcas.forEach((p, i) => {
      const fin = p.el.classList.contains('pie__o');
      const r = fin ? p.h * 0.42 : Math.min(g + 4, 24);
      const cx = fin ? p.x + p.w / 2 : Math.max(g + 2, p.x - g - 6), cy = p.y;
      // lazo ancho en cada costura que haya por medio
      costuras.filter((c) => c > y0 + 40 && c < cy - 60).forEach((c) => {
        d += `L${g} ${c - 70}C${g} ${c - 10} ${g + amp * 0.35} ${c - 40} ${g + amp * 0.82} ${c - 14}S${g + amp * 0.7} ${c + 52} ${g} ${c + 70}`;
        y0 = c + 70;
      });
      if (fin) { // entra en la O del pie desde arriba, sin cruzar la R
        const top = p.y - p.h / 2 - 40;
        d += `L${g} ${Math.max(y0, top - 80)}C${g} ${top - 10} ${cx} ${top - 70} ${cx} ${top}L${cx} ${cy - r}`;
        d += espiral(cx, cy, r, 1, -Math.PI / 2);
      } else {
        const ent = { x: cx - r, y: cy };
        d += `L${g} ${Math.max(y0, ent.y - 90)}C${g} ${ent.y - 30} ${ent.x - 30} ${ent.y} ${ent.x} ${ent.y}`;
        d += espiral(cx, cy, r, 1, Math.PI);
      }
      if (!fin) { const sx = cx - r * 0.6, sy = cy + r * 1.3; d += `C${cx} ${cy + r} ${g} ${sy} ${g} ${sy + 20}`; y0 = sy + 20; }
    });
    trazo.setAttribute('d', d); veta.setAttribute('d', d); brillo.setAttribute('d', d);
    largo = trazo.getTotalLength(); [trazo, brillo].forEach((t) => { t.style.strokeDasharray = `${largo} ${largo}`; });
    veta.style.strokeDasharray = '9 7'; veta.style.opacity = 0;
    tabla = []; let maxY = -1e9;
    for (let k = 0; k <= 800; k++) { const L = (largo * k) / 800, pt = trazo.getPointAtLength(L); maxY = Math.max(maxY, pt.y); tabla.push([maxY, L]); }
    dibujar();
  }
  const dashVeta = (L) => { const n = Math.floor(L / 16), a = []; for (let i = 0; i < n; i++) a.push(9, 7); a.push(0, 1e6); return a.join(' '); };
  function dibujar() {
    if (!largo) return;
    const y = scrollY + innerHeight * 0.62; let L = 0;
    for (const [yy, l] of tabla) { if (yy > y) break; L = l; }
    const off = reduce ? 0 : largo - L; trazo.style.strokeDashoffset = off; brillo.style.strokeDashoffset = off;
    // la veta retorcida solo donde ya está dibujado: recorte con el mismo avance
    veta.style.opacity = 1; veta.style.clipPath = 'none'; veta.setAttribute('stroke-dasharray', '9 7'); veta.style.strokeDasharray = `${dashVeta(largo - off)}`;
  }
  addEventListener('scroll', () => requestAnimationFrame(dibujar), { passive: true });
  const retrazar = () => requestAnimationFrame(trazar);
  addEventListener('load', retrazar); addEventListener('resize', retrazar);
  if (document.fonts) document.fonts.ready.then(retrazar);
  if ('ResizeObserver' in window) { let t; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(retrazar, 120); }).observe(document.querySelector('main')); }
  retrazar();

  /* la «O» del logo: se dibuja al cargar y gira con el scroll */
  document.querySelectorAll('.logo__o path, .pie__espiral path').forEach((p) => { const l = p.getTotalLength(); p.style.strokeDasharray = l; p.style.strokeDashoffset = reduce ? 0 : l; p.dataset.l = l; });
  const logoO = document.querySelector('.logo__o'), logoP = document.querySelector('.logo__o path');
  requestAnimationFrame(() => { if (logoP) { logoP.style.transition = 'stroke-dashoffset 1.6s cubic-bezier(.2,.7,.2,1)'; logoP.style.strokeDashoffset = 0; } });
  const pieP = document.querySelector('.pie__espiral path');
  if (pieP && 'IntersectionObserver' in window) new IntersectionObserver(([en]) => { if (en.isIntersecting) { pieP.style.transition = 'stroke-dashoffset 1.8s cubic-bezier(.2,.7,.2,1)'; pieP.style.strokeDashoffset = 0; } }, { threshold: .5 }).observe(pieP);
  addEventListener('scroll', () => { if (logoO) logoO.style.transform = `rotate(${scrollY * 0.12}deg)`; }, { passive: true });
})();
