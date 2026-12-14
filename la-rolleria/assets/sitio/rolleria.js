/* La Rollería · JS ligero, sin librerías.
   Microinteracciones (diseno/microinteracciones.md): 1 cifras que suben, 2 barra de WhatsApp
   que aparece al bajar, 4 sacudida del armador, 5 aviso «Mensaje listo», 6 reseñas escalonadas. De marca: el glaseado que gotea.
   Funciones de negocio: armador de cajas → WhatsApp y cartel «abierto ahora» por sucursal.
   ?captura o prefers-reduced-motion = todo quieto y visible. */
(() => {
  const html = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('captura');
  html.classList.add('js');
  if (reduce) html.classList.add('quieto');

  // Nav: borde al bajar + menú móvil
  const nav = document.querySelector('.nav');
  if (nav) {
    const al = () => nav.classList.toggle('is-scrolled', scrollY > 20);
    addEventListener('scroll', al, { passive: true }); al();
    const b = nav.querySelector('.nav__menu');
    const cerrar = () => { nav.classList.remove('nav--abierto'); b.setAttribute('aria-expanded', 'false'); };
    b.addEventListener('click', () => { const ab = nav.classList.toggle('nav--abierto'); b.setAttribute('aria-expanded', ab); });
    nav.querySelectorAll('.nav__links a').forEach((a) => a.addEventListener('click', cerrar));
    addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrar(); });
  }

  // Abierto ahora (hora de Ecuador continental, UTC-5)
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

  // Menú: la foto fija cambia entre rollos y bebidas
  const fotos = document.querySelectorAll('[data-foto]'), pie = document.querySelector('[data-pie]');
  const pies = { rollos: 'Rollos glaseados, de su historia «Horarios».', bebidas: 'Café frío con canela, de su historia «Horarios».' };
  if (fotos.length && 'IntersectionObserver' in window) {
    const ver = (cat) => { fotos.forEach((f) => f.classList.toggle('activa', f.dataset.foto === cat)); if (pie) pie.textContent = pies[cat]; };
    const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) ver(en.target.dataset.cat); }), { rootMargin: '-45% 0px -45% 0px' });
    document.querySelectorAll('.carta[data-cat]').forEach((c) => io.observe(c));
  }

  // Aviso «Mensaje listo» (entra 220 ms, sale 140 ms) y apertura de WhatsApp
  const aviso = document.querySelector('.aviso');
  const abrirWA = (url) => {
    const v = window.open('about:blank', '_blank');
    const ir = () => { if (v) v.location = url; else location.href = url; };
    if (!aviso || reduce) return ir();
    aviso.hidden = false; aviso.classList.remove('sale');
    setTimeout(() => { aviso.classList.add('sale'); setTimeout(() => { aviso.hidden = true; }, 140); ir(); }, 700);
  };

  // Armador de cajas
  const form = document.querySelector('[data-caja]');
  if (form) {
    const S = {
      clasicos: ['Tradicional', 'Rollo de canela sin frosting'],
      premium: ['Nutella', 'Pistacho', 'Nutella y frutilla', 'Tres leches', 'Cheesecake de frutilla', 'Cheesecake maracuyá', 'Pizza (sin canela)'],
      especiales: ['Frutos rojos', 'Ferrero', 'Snickers', 'Dubái', 'Oreo', 'Galak', 'Crème brûlée', 'Tocino (sin canela)', 'Lasagna (sin canela)']
    };
    const NOM = { clasicos: '4 rollos clásicos', premium: '4 rollos premium', especiales: '4 rollos especiales', mix: 'Caja mix (2 premium y 2 especiales)' };
    const caja = form.querySelector('[data-sabores]'), cont = form.querySelector('.contador'), res = form.querySelector('[data-resumen]'), ayuda = form.querySelector('[data-ayuda]');
    let cuenta = {};
    const tipo = () => form.tipo.value;
    const lista = () => tipo() === 'mix' ? [...S.premium.map((n) => [n, 'premium']), ...S.especiales.map((n) => [n, 'especiales'])] : S[tipo()].map((n) => [n, tipo()]);
    const total = (g) => Object.entries(cuenta).filter(([k]) => !g || k.startsWith(g + '|')).reduce((a, [, v]) => a + v, 0);
    const tope = (g) => tipo() === 'mix' ? 2 : 4;
    const pintar = () => {
      caja.innerHTML = lista().map(([n, g]) => {
        const k = g + '|' + n, c = cuenta[k] || 0, etiqueta = tipo() === 'mix' ? `<small>${g}</small>` : '';
        return `<div class="sabor${c ? ' tiene' : ''}"><span class="sabor__n">${n}${etiqueta}</span><span class="sabor__ctl">
          <button type="button" data-k="${k}" data-d="-1" aria-label="Quitar un ${n}" ${c ? '' : 'disabled'}>−</button><output aria-label="${n}">${c}</output>
          <button type="button" data-k="${k}" data-d="1" aria-label="Sumar un ${n}" ${(total(g) >= tope(g) || total() >= 4) ? 'disabled' : ''}>+</button></span></div>`;
      }).join('');
      const t = total();
      cont.textContent = `${t} de 4`; cont.classList.toggle('lleno', t === 4);
      ayuda.textContent = tipo() === 'mix' ? `Elige 2 premium (${total('premium')}/2) y 2 especiales (${total('especiales')}/2).` : 'Toca + para sumar un rollo de ese sabor.';
      const elegidos = Object.entries(cuenta).filter(([, v]) => v).map(([k, v]) => `${v} × ${k.split('|')[1]}`);
      res.textContent = t === 4 ? `${NOM[tipo()]}: ${elegidos.join(', ')}.` : `Te faltan ${4 - t} ${4 - t === 1 ? 'sabor' : 'sabores'} para completar la caja.`;
    };
    caja.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-k]'); if (!b) return;
      const k = b.dataset.k; cuenta[k] = Math.max(0, (cuenta[k] || 0) + +b.dataset.d);
      pintar();
      const igual = caja.querySelector(`button[data-k="${CSS.escape(k)}"][data-d="${b.dataset.d}"]`);
      (igual && !igual.disabled ? igual : caja.querySelector(`button[data-k="${CSS.escape(k)}"]:not(:disabled)`))?.focus();
    });
    form.addEventListener('change', (e) => { if (e.target.name === 'tipo') { cuenta = {}; pintar(); } });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (total() !== 4) { form.classList.remove('sacude'); void form.offsetWidth; form.classList.add('sacude'); res.focus?.(); return; }
      const sel = form.donde, op = sel.options[sel.selectedIndex];
      const num = op.hasAttribute('data-manta') ? '593992849584' : '593979628153';
      const elegidos = Object.entries(cuenta).filter(([, v]) => v).map(([k, v]) => `• ${v} × ${k.split('|')[1]}`).join('\n');
      const txt = `Hola La Rollería, quiero una caja:\n${NOM[tipo()]}\n${elegidos}\n${sel.value}.\n¿Me confirman disponibilidad?`;
      abrirWA(`https://wa.me/${num}?text=${encodeURIComponent(txt)}`);
    });
    pintar();
  }

  // Barra fija de WhatsApp: aparece al salir de pantalla los botones de la portada (sube 12 px, 200 ms)
  const barra = document.querySelector('.barra-movil'), botones = document.querySelector('.hero__botones');
  if (barra) {
    if (!botones || !("IntersectionObserver" in window)) barra.classList.add('visible');
    else new IntersectionObserver(([en]) => barra.classList.toggle('visible', !en.isIntersecting)).observe(botones);
  }

  // Cifras que suben (900 ms) y reseñas escalonadas (80 ms)
  const fmt = (v, dec) => v.toFixed(dec).replace('.', ',');
  if (reduce || !('IntersectionObserver' in window)) { document.querySelectorAll('[data-escalonar]').forEach((e) => e.classList.add('visible')); return; }
  const io = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (!en.isIntersecting) return; io.unobserve(en.target);
    const el = en.target, fin = +el.dataset.count, dec = +(el.dataset.decimales || 0), t0 = performance.now();
    const paso = (t) => { const p = Math.min(1, (t - t0) / 900), k = 1 - Math.pow(1 - p, 3); el.textContent = fmt(fin * k, dec); if (p < 1) requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
  }), { threshold: .6 });
  document.querySelectorAll('[data-count]').forEach((el) => io.observe(el));
  const io2 = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (!en.isIntersecting) return; io2.unobserve(en.target);
    en.target.querySelectorAll('.resena').forEach((r, i) => { r.style.transitionDelay = (i * 80) + 'ms'; });
    en.target.classList.add('visible');
  }), { threshold: .15 });
  document.querySelectorAll('[data-escalonar]').forEach((el) => io2.observe(el));
})();
