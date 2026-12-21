/* Copia «nueva»: en el móvil, el canal al aire va en vertical a pantalla completa y se cambia deslizando. */
(() => {
  const m = document.querySelector('.mvm'); if (!m || !document.body.classList.contains('nueva') || !matchMedia('(max-width:760px)').matches) return;
  m.querySelector('.mvm__pgm').insertAdjacentHTML('beforeend','<span class="nv-sombra" aria-hidden="true"></span>'); const v = m.querySelector('.mvm__pgm video'), ins = [...m.querySelectorAll('.mvm__in')];
  ins.forEach(b => { const s = b.querySelector('span'); if (s) s.textContent = s.textContent.slice(0, 2); });
  new MutationObserver(() => { const a = v.getAttribute('src') || ''; if (a && !a.includes('-vert')) { const n = a.replace('.mp4', '-vert.mp4'); v.poster = n.replace('.mp4', '.jpg'); v.src = n; v.play().catch(() => {}); } }).observe(v, { attributes: true, attributeFilter: ['src'] });
  let x0 = null, y0 = 0;
  m.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  m.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
    const i = ins.findIndex(b => b.classList.contains('al-aire')); const n = (i + (dx < 0 ? 1 : -1) + ins.length) % ins.length; ins[n].click(); }, { passive: true });
})();

/* Momento 2 en ordenador: un canal por paso de scroll */
(() => {
  const d = document.querySelector('.dial'); if (!d || !matchMedia('(min-width:761px)').matches) return;
  const pasos = [...d.querySelectorAll('.dial__paso')], idx = [...d.querySelectorAll('.dial__idx li')];
  const mon = d.querySelector('.dial__mon'), v = mon.querySelector('video'), osd = mon.querySelector('.dial__osd');
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cur = -1, visto = false;
  const pon = i => {
    if (i === cur) return; cur = i; const p = pasos[i];
    pasos.forEach((x, j) => x.classList.toggle('on', j === i)); idx.forEach((x, j) => x.classList.toggle('on', j === i));
    d.style.setProperty('--k', getComputedStyle(p).getPropertyValue('--k'));
    osd.textContent = p.querySelector('.dial__ch').textContent + ' · ' + p.querySelector('.dial__n').textContent.toUpperCase();
    v.poster = 'media/' + p.dataset.v + '.jpg';
    if (visto) { v.src = 'media/' + p.dataset.v + '.mp4'; v.play().catch(() => {}); }
    if (!quieto) { mon.classList.remove('cambia'); void mon.offsetWidth; mon.classList.add('cambia'); }
  };
  const mide = () => { const r = d.getBoundingClientRect(), tot = d.offsetHeight - innerHeight; const k = Math.min(1, Math.max(0, -r.top / tot)); pon(Math.min(pasos.length - 1, Math.floor(k * pasos.length))); };
  new IntersectionObserver(es => { if (es[0].isIntersecting && !visto) { visto = true; const p = pasos[Math.max(cur, 0)]; v.src = 'media/' + p.dataset.v + '.mp4'; v.play().catch(() => {}); } }, { rootMargin: '200px' }).observe(d);
  addEventListener('scroll', mide, { passive: true }); mide();
})();
/* Móvil: el mando inferior no tapa el botón de WhatsApp de la primera pantalla; aparece al bajar. */
(() => {
  if (!document.querySelector('.mvm')) return;
  const r = document.documentElement; r.classList.add('mando-oculto');
  const f = () => r.classList.toggle('mando-oculto', scrollY < innerHeight * 0.6);
  addEventListener('scroll', f, { passive: true }); f();
})();
