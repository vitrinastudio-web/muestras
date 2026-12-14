/* Glam Esthetic · JS ligero (sin librerías)
   Microinteracciones elegidas (diseno/microinteracciones.md): 1 cifras que suben,
   3 pulso del WhatsApp cada 6 s (CSS), 6 reseñas escalonadas, 7 flecha de 4 px (CSS).
   ?captura o prefers-reduced-motion = todo quieto y visible. */
(() => {
  const html = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('captura');
  html.classList.add('js');
  if (reduce) html.classList.add('quieto');
  const es = (html.lang || 'es').startsWith('es');

  // Navegación: fondo al bajar + menú móvil
  const nav = document.querySelector('.nav');
  if (nav) {
    const al = () => nav.classList.toggle('is-scrolled', scrollY > 30);
    addEventListener('scroll', al, { passive: true }); al();
    const b = nav.querySelector('.nav__menu');
    if (b) {
      b.addEventListener('click', () => { const ab = nav.classList.toggle('nav--abierto'); b.setAttribute('aria-expanded', ab); });
      addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('nav--abierto')) b.click(); });
    }
    const aqui = location.pathname.split('/').pop() || 'index.html';
    nav.querySelectorAll('.nav__links a').forEach((a) => { if (a.getAttribute('href').endsWith(aqui)) a.setAttribute('aria-current', 'page'); });
  }

  // Pestañas de la página de cita
  document.querySelectorAll('[role="tablist"]').forEach((lista) => {
    const tabs = [...lista.querySelectorAll('[role="tab"]')];
    const elegir = (t) => tabs.forEach((x) => { const si = x === t; x.setAttribute('aria-selected', si); x.tabIndex = si ? 0 : -1;
      document.getElementById(x.getAttribute('aria-controls')).hidden = !si; });
    tabs.forEach((t, i) => { t.addEventListener('click', () => elegir(t));
      t.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); elegir(n); } }); });
  });

  const fmt = (v, dec, miles) => {
    const [ent, fr] = v.toFixed(dec).split('.');
    const e = miles ? ent.replace(/\B(?=(\d{3})+(?!\d))/g, es ? '.' : ',') : ent;
    return fr ? e + (es ? ',' : '.') + fr : e;
  };
  // Formato inicial correcto en cada idioma
  document.querySelectorAll('[data-count]').forEach((el) => { el.textContent = fmt(+el.dataset.count, +(el.dataset.decimales || 0), 'miles' in el.dataset); });
  if (reduce || !('IntersectionObserver' in window)) { document.querySelectorAll('[data-escalonar]').forEach((e) => e.classList.add('visible')); return; }

  // 1 · Cifras que suben (900 ms, dígitos escalonados)
  const io = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (!en.isIntersecting) return; io.unobserve(en.target);
    const el = en.target, fin = +el.dataset.count, dec = +(el.dataset.decimales || 0), miles = 'miles' in el.dataset, t0 = performance.now();
    const paso = (t) => { const p = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(fin * e, dec, miles); if (p < 1) requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
  }), { threshold: .6 });
  document.querySelectorAll('[data-count]').forEach((el) => io.observe(el));

  // 6 · Reseñas que entran escalonadas (80 ms)
  const io2 = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (!en.isIntersecting) return; io2.unobserve(en.target);
    en.target.querySelectorAll('.resena').forEach((r, i) => { r.style.transitionDelay = (i * 80) + 'ms'; });
    en.target.classList.add('visible');
  }), { threshold: .15 });
  document.querySelectorAll('[data-escalonar]').forEach((el) => io2.observe(el));
})();
