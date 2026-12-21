/* ---------- v29: el «EN VIVO» solo es verdad dentro del horario real (hora de Ecuador) ---------- */
window.RCDestado = function (c) {
  const P = (window.RCD_P || []).filter(p => p.c === c);
  if (c === 'yeveya') return { vivo: false, rec: true, txt: 'REC · EN RODAJE' };
  if (!P.length) return { vivo: false, txt: 'A LA CARTA' };
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Guayaquil', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
  const g = t => (f.find(x => x.type === t) || {}).value;
  const dia = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(g('weekday')) + 1, ahora = (+g('hour') % 24) * 60 + +g('minute');
  const mi = h => +h.slice(0, 2) * 60 + +h.slice(3);
  const v = P.find(p => p.d.includes(dia) && ahora >= mi(p.h) && ahora < mi(p.h) + p.m);
  if (v) return { vivo: true, txt: 'EN VIVO · ' + v.p.toUpperCase() };
  const DN = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];
  for (let k = 0; k < 8; k++) { const d = (dia - 1 + k) % 7 + 1;
    const l = P.filter(p => p.d.includes(d) && (k > 0 || mi(p.h) > ahora)).sort((a, b) => mi(a.h) - mi(b.h));
    if (l.length) return { vivo: false, txt: 'PRÓXIMO · ' + (k === 0 ? 'HOY' : k === 1 ? 'MAÑANA' : DN[d - 1]) + ' ' + l[0].h };
  }
  return { vivo: false, txt: 'A LA CARTA' };
};
/* Movimiento propio de cada canal (anime.js 4) + gráfico de audiencia de Anúnciate.
   Cada canal se mueve como su formato de televisión:
   Sports = marcador que voltea, News = rótulo que barre, Entertainment = cartel de bombillas, Star Pride = portada de revista. */
(function () {
  const A = window.anime;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  if (!A || !A.animate) { document.documentElement.classList.remove('mov'); return; }
  const { animate, stagger, createSpring, splitText, createTimeline } = A;
  const muelle = createSpring ? createSpring({ stiffness: 140, damping: 13 }) : 'out(4)';

  const portada = $('.portada');
  const canal = portada ? (portada.className.match(/portada--(\w+)/) || [])[1] : null;

  /* ---------- portadas ---------- */
  function entraPortada() {
    document.documentElement.classList.remove('mov');
    if (!portada || quieto) return;
    const h1 = $('h1', portada); if (!h1) return;
    h1.setAttribute('aria-label', h1.textContent.trim());
    const sp = splitText ? splitText(h1, { words: true, chars: true }) : null;
    if (sp && sp.words) sp.words.forEach(w => { w.style.whiteSpace = 'nowrap' });
    const letras = sp ? sp.chars : [h1];
    const tl = createTimeline({ defaults: { ease: 'out(4)' } });
    if (canal === 'sports') {
      // marcador: cada letra voltea desde arriba, de una en una
      tl.add(letras, { rotateX: [-95, 0], y: ['-40%', '0%'], opacity: [0, 1], duration: 620, delay: stagger(28) })
        .add($$('.chip-c, .portada__pie', portada), { x: [-40, 0], opacity: [0, 1], duration: 500, delay: stagger(90) }, '-=380');
    } else if (canal === 'news') {
      // rótulo: barra roja que barre y destapa el titular
      const barra = document.createElement('i'); barra.className = 'barre'; h1.style.position = 'relative'; h1.appendChild(barra);
      tl.add(barra, { scaleX: [0, 1], duration: 420, ease: 'inOut(3)' })
        .add(letras, { opacity: [0, 1], duration: 10, delay: stagger(6) })
        .add(barra, { scaleX: [1, 0], transformOrigin: ['100% 50%', '100% 50%'], duration: 420, ease: 'inOut(3)' }, '-=40')
        .add($$('.chip-c, .portada__pie', portada), { y: [18, 0], opacity: [0, 1], duration: 450, delay: stagger(80) }, '-=200');
    } else if (canal === 'ent') {
      // cartel de bombillas: las letras se encienden con parpadeo
      tl.add(letras, { opacity: [{ to: .15, duration: 60 }, { to: 1, duration: 60 }, { to: .4, duration: 60 }, { to: 1, duration: 120 }], delay: stagger(40, { from: 'random' }) })
        .add($$('.chip-c, .portada__pie', portada), { scale: [.92, 1], opacity: [0, 1], duration: 700, ease: muelle, delay: stagger(90) }, '-=300');
    } else if (canal === 'star') {
      // portada de revista: letras que caen con un giro y rebotan
      tl.add(letras, { y: ['-110%', '0%'], rotate: () => [A.utils.random(-14, 14), 0], opacity: [0, 1], ease: muelle, duration: 900, delay: stagger(35, { from: 'center' }) })
        .add($$('.chip-c, .portada__pie', portada), { y: [24, 0], opacity: [0, 1], duration: 600, delay: stagger(90) }, '-=500');
    } else if (canal === 'yeveya') {
      // productora: obturador
      tl.add(letras, { clipPath: ['inset(0 0 100% 0)', 'inset(0 0 0% 0)'], duration: 700, delay: stagger(22) })
        .add($$('.chip-c, .portada__pie', portada), { opacity: [0, 1], y: [16, 0], duration: 500, delay: stagger(80) }, '-=400');
    }
  }

  /* ---------- rejilla de episodios ---------- */
  const rej = $('.rejilla');
  let primera = true;
  function animaRejilla() {
    if (!rej || quieto) return;
    const m = (rej.className.match(/rejilla--(\w+)/) || [])[1];
    const op = { duration: 650, ease: 'out(4)' };
    if (m === 'jornada') {
      animate($$('.jr', rej), { x: [-60, 0], opacity: [0, 1], ...op, delay: stagger(45) });
    } else if (m === 'news') {
      const lead = $('.nw--1', rej);
      if (lead) animate($('img', lead) || lead, { clipPath: ['inset(0 100% 0 0)', 'inset(0 0% 0 0)'], duration: 700, ease: 'inOut(3)' });
      const rot = $('.nw__rot', rej); if (rot) animate(rot, { scaleX: [0, 1], transformOrigin: ['0% 50%', '0% 50%'], duration: 500, delay: 450, ease: 'out(4)' });
      animate($$('.nw:not(.nw--1)', rej), { y: [16, 0], opacity: [0, 1], ...op, delay: stagger(60, { start: 300 }) });
    } else if (m === 'cartel') {
      animate($$('.ct', rej), { scale: [.86, 1], rotate: () => [A.utils.random(-5, 5), 0], opacity: [0, 1], ease: muelle, duration: 900, delay: stagger(55) });
    } else if (m === 'revista') {
      animate($$('.rv', rej), { y: [50, 0], rotate: (el, i) => [i % 2 ? 3 : -3, 0], opacity: [0, 1], ease: muelle, duration: 1000, delay: stagger(70) });
    } else {
      animate($$('.ep', rej), { y: [24, 0], opacity: [0, 1], ...op, delay: stagger(50) });
    }
  }
  if (rej) {
    rej.addEventListener('pintada', () => { if (!primera) animaRejilla() });
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { primera = false; animaRejilla(); io.disconnect() } }, { threshold: .15 });
    io.observe(rej);
  }

  /* ---------- tabla de programación ---------- */
  $$('.pgs').forEach(t => {
    const io = new IntersectionObserver(es => { if (!es[0].isIntersecting || quieto) return; io.disconnect();
      animate($$('.pg', t), { x: canal === 'news' ? [40, 0] : [-40, 0], opacity: [0, 1], duration: 600, ease: 'out(4)', delay: stagger(70) }) }, { threshold: .2 });
    io.observe(t);
  });

  /* ---------- gráfico de audiencia (Anúnciate) ---------- */
  const aud = $('#aud');
  if (aud) {
    const D = JSON.parse(aud.dataset.aud), caja = $('.aud__filas', aud);
    const fmt = (m, v) => m === 'ds' ? v + (v === 1 ? ' directo' : ' directos') : v >= 1000 ? (v / 1000).toLocaleString('es-EC', { maximumFractionDigits: 1 }) + ' mil' : v.toLocaleString('es-EC');
    const filas = D.map(d => {
      const f = document.createElement('div'); f.className = 'aud__fila';
      f.innerHTML = `<span class="aud__nom">${d.nom}</span><span class="aud__pista"><i class="aud__barra" style="background:${d.k}"></i><b class="aud__val">0</b></span>`;
      caja.appendChild(f); return { d, barra: $('.aud__barra', f), val: $('.aud__val', f), pista: $('.aud__pista', f) };
    });
    let metrica = 'seg';
    function dibuja(m) {
      metrica = m; const max = Math.max(...D.map(d => d[m])) || 1;
      caja.setAttribute('aria-label', 'Audiencia por canal: ' + D.map(d => d.nom + ' ' + fmt(m, d[m])).join(', '));
      filas.forEach(({ d, barra, val, pista }, i) => {
        const o = { w: parseFloat(barra.style.width) || 0, n: 0 }, w = Math.max(1.5, 100 * d[m] / max);
        animate(o, { w, n: d[m], duration: quieto ? 0 : 900, delay: quieto ? 0 : i * 90, ease: muelle,
          onUpdate: () => { barra.style.width = Math.max(0, o.w) + '%'; val.textContent = fmt(m, Math.round(o.n));
            const fuera = barra.offsetWidth < val.offsetWidth + 24; val.classList.toggle('aud__val--fuera', fuera); val.style.left = fuera ? (barra.offsetWidth + 10) + 'px' : '12px' } });
      });
    }
    $$('.aud__tabs button', aud).forEach(b => b.addEventListener('click', () => {
      $$('.aud__tabs button', aud).forEach(x => x.setAttribute('aria-selected', x === b)); dibuja(b.dataset.m) }));
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); dibuja(metrica) } }, { threshold: .3 });
    io.observe(aud);
  }

  /* ---------- marco PGM: código de tiempo y recogida al bajar ---------- */
  if (portada) {
    const tc = $('.posd__tc', portada);
    if (tc) {
      const f = new Intl.DateTimeFormat('es-EC', { timeZone: 'America/Guayaquil', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
      const t0 = performance.now();
      const tick = () => { const fr = String(Math.floor((performance.now() - t0) / 1000 * 30) % 30).padStart(2, '0'); tc.textContent = f.format(new Date()) + ':' + fr; if (!quieto) requestAnimationFrame(tick) };
      quieto ? setInterval(tick, 1000) : tick();
    }
    if (!quieto && matchMedia('(min-width:761px)').matches) {
      let raf = 0;
      const pinta = () => { raf = 0; const r = portada.getBoundingClientRect(); const p = Math.min(1, Math.max(0, -r.top / (r.height * .6))); portada.style.setProperty('--ps', p.toFixed(3)) };
      addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(pinta) }, { passive: true }); pinta();
    }
  }

  /* ---------- superficie táctil: monitores que reaccionan al cursor ---------- */
  if (!quieto && matchMedia('(hover:hover)').matches) {
    const SEL = '.otro--mon, .ct, .rv, .nw--1, .caso__v, .enset__v, .pa__item';
    const ata = el => {
      if (el.dataset.tactil) return; el.dataset.tactil = 1; el.classList.add('tactil');
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.setProperty('--gx', x * 100 + '%'); el.style.setProperty('--gy', y * 100 + '%'); el.style.setProperty('--go', 1);
        animate(el, { rotateY: (x - .5) * 9, rotateX: (.5 - y) * 7, scale: 1.015, duration: 380, ease: 'out(3)', composition: 'replace' });
      });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--go', 0); animate(el, { rotateY: 0, rotateX: 0, scale: 1, ease: muelle, duration: 900 }) });
    };
    const barre = () => $$(SEL).forEach(ata); barre();
    if (rej) rej.addEventListener('pintada', barre);
    const pa = $('#paAhora'); if (pa) new MutationObserver(barre).observe(pa, { childList: true });
    $$('.rejilla, .otros, .casos').forEach(c => { c.style.perspective = '1100px' });
  }

  /* ---------- visor: en Inicio aparece al salir de la sala de control ---------- */
  const visor = $('.visor');
  if (visor && $('.zap')) {
    const v = () => visor.classList.toggle('oculto', scrollY < innerHeight * 1.1);
    addEventListener('scroll', v, { passive: true }); v();
  }

  /* ---------- Parrilla: cambiar de día es avanzar por un pasillo ---------- */
  const dias = $('.dias');
  if (dias) {
    const caps = ['#riel', '#listaDia'].map(s => $(s)).filter(Boolean);
    caps.forEach(o => o.parentElement.classList.add('pasillo'));
    const sel = () => [...dias.querySelectorAll('button')].findIndex(b => b.getAttribute('aria-selected') === 'true');
    let prev = sel();
    const anda = () => requestAnimationFrame(() => {
      const i = sel(); if (i === prev) return;
      const dir = i > prev ? 1 : -1; prev = i;
      if (quieto) return;
      caps.forEach(o => {
        if (!o.offsetParent) return;
        animate(o, { translateZ: [-620, 0], translateX: [dir * 220, 0], rotateY: [dir * -24, 0], opacity: [0, 1], duration: 950, ease: 'out(4)' });
        const filas = o.querySelectorAll(':scope > li, .riel__fila');
        if (filas.length) animate(filas, { translateZ: [-260, 0], opacity: [0, 1], delay: stagger(55, { start: 120 }), duration: 700, ease: 'out(3)' });
      });
    });
    dias.addEventListener('click', anda);
    dias.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') anda() });
  }

  /* ---------- cabeceras propias: entran al verse ---------- */
  if (!quieto) {
    const io2 = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; io2.unobserve(e.target); const t = e.target;
      if (t.matches('.marcador')) t.querySelectorAll('b').forEach(b => { const fin = +b.textContent, o = { n: 0 }; animate(o, { n: fin, duration: 1600, ease: 'out(3)', onUpdate: () => { b.textContent = Math.round(o.n) } }) });
      if (t.matches('.rotulo-uh')) { animate(t.querySelector('b'), { clipPath: ['inset(0 100% 0 0)', 'inset(0 0% 0 0)'], duration: 450, ease: 'out(3)' }); animate(t.querySelectorAll('span,em'), { translateY: ['100%', 0], opacity: [0, 1], delay: stagger(120, { start: 300 }), duration: 500, ease: 'out(3)' }); }
      if (t.matches('.cartel-luz')) animate(t, { scale: [.9, 1], opacity: [0, 1], ease: muelle });
      if (t.matches('.cabecera-rev')) animate(t.children, { translateY: [-14, 0], opacity: [0, 1], delay: stagger(110), duration: 600, ease: 'out(3)' });
    }), { threshold: .4 });
    $$('.marcador, .rotulo-uh, .cartel-luz, .cabecera-rev').forEach(x => io2.observe(x));
  }

  /* ---------- Inicio: el muro de monitores está vivo (todos los canales a la vez) ---------- */
  const muro = $('.canales');
  if (muro && matchMedia('(min-width:1001px)').matches && !quieto) {
    const io3 = new IntersectionObserver(es => es.forEach(e => {
      const vs = $$('.canal__prev video', muro);
      if (e.isIntersecting) vs.forEach(v => {
        if (!v.src && v.dataset.src) { v.src = v.dataset.src; v.addEventListener('playing', () => v.classList.add('listo'), { once: true }) }
        v.play().catch(() => {});
      }); else vs.forEach(v => v.pause());
    }), { threshold: .15 });
    io3.observe(muro);
  }

  /* ---------- v19b: el marco nunca tapa texto ---------- */
  (() => {
    const vz = $('.visor'); if (!vz) return;
    const id = vz.querySelector('.visor__id');
    const pie = $('footer, .pie');
    let enPie = false;
    if (pie) new IntersectionObserver(es => { enPie = es[0].isIntersecting; t(); }).observe(pie);
    const t = () => { if (id) id.style.opacity = scrollY < innerHeight * 0.85 ? '' : '0'; vz.style.opacity = enPie ? '0' : ''; };
    addEventListener('scroll', t, { passive: true }); t();
    const m = $('.marcas > :first-child img');
    if (m) m.src = m.src.replace('-360.webp', '-640.webp');
  })();

  /* ---------- v21: Parrilla, los canales sin emisión se pliegan en una sola línea ---------- */
  (() => {
    const riel = $('#riel'); if (!riel) return;
    let nota = document.createElement('p'); nota.className = 'riel__nota'; riel.after(nota);
    let mo, pend = false;
    const pliega = () => {
      mo && mo.disconnect();
      const vac = [...riel.querySelectorAll('.riel__fila.vacia[data-c=news]')];
      riel.querySelectorAll('.riel__fila.plegada:not(.vacia)').forEach(f => f.classList.remove('plegada'));
      vac.forEach(f => { if (!f.classList.contains('plegada')) f.classList.add('plegada'); });
      mira();
      nota.hidden = true; return;
      nota.hidden = false;
      nota.innerHTML = vac.filter(f => f.dataset.c !== 'news').map(f => {
        const n = f.querySelector('.riel__can').lastChild.textContent.trim();
        const t = (f.querySelector('.riel__vacio') || {}).textContent || '';
        return `<span style="--k:${getComputedStyle(f).getPropertyValue('--k')}"><b>${n}</b> ${t.replace(/^Vuelve/, 'vuelve')}</span>`;
      }).join('');
    };
    function mira() { mo.observe(riel, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] }); }
    mo = new MutationObserver(() => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; pliega(); }); });
    pliega();
  })();

  /* ---------- v21b: pantalla completa en el reel de Productora y en el set de Latribet ---------- */
  $$('.enset__v, body[data-canal="yeveya"] .portada').forEach(box => {
    const v = box.querySelector('video'); if (!v) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pcompleta';
    b.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2"/></svg>Pantalla completa';
    b.addEventListener('click', () => { const f = v.requestFullscreen || v.webkitEnterFullscreen || v.webkitRequestFullscreen; if (f) f.call(v); v.muted = false; v.play().catch(() => {}); });
    box.appendChild(b);
  });

  /* ---------- v22: Entertainment, póster grande que rota con los últimos estrenos ---------- */
  (() => {
    const rej = $('#rejilla'); if (!rej) return;
    let caja = null, timer = 0, idx = 0;
    const monta = () => {
      if (!rej.classList.contains('rejilla--cartel')) { if (caja) caja.hidden = true; return; }
      const todas = [...rej.querySelectorAll('.ct')]; const vidan = todas.filter(c => /Una Noche/.test(c.querySelector('.ct__f')?.textContent || '')); const cards = (vidan.length ? vidan : todas).slice(0, 4);
      if (!cards.length) return;
      if (!caja) { caja = document.createElement('div'); caja.className = 'estreno'; caja.setAttribute('role', 'button'); caja.tabIndex = 0; rej.before(caja); }
      caja.hidden = false;
      const datos = cards.map(c => ({ id: c.dataset.v, f: c.querySelector('.ct__f')?.textContent || '', t: c.querySelector('.ct__t')?.textContent || '', src: (c.querySelector('img')?.getAttribute('src') || '').replace('-640.webp', '-1280.webp') }));
      caja.innerHTML = datos.map((d, i) => `<img class="estreno__img${i === 0 ? ' si' : ''}" src="${d.src}" alt="" ${i ? 'loading="lazy"' : ''} onerror="this.onerror=null;this.src=this.src.replace('-1280.webp','-640.webp')">`).join('') +
        `<div class="estreno__txt"><span class="estreno__f mono"></span><b class="estreno__t titular"></b><span class="estreno__ver">Ver episodio ▶</span></div>` +
        `<div class="estreno__dots" aria-hidden="true">${datos.map((_, i) => `<i${i === 0 ? ' class="si"' : ''}><b></b></i>`).join('')}</div>`;
      const imgs = [...caja.querySelectorAll('.estreno__img')], dots = [...caja.querySelectorAll('.estreno__dots i')];
      const pon = i => {
        idx = i;
        imgs.forEach((im, k) => im.classList.toggle('si', k === i));
        dots.forEach((d, k) => { d.classList.remove('si'); if (k === i) { void d.offsetWidth; d.classList.add('si'); } });
        caja.querySelector('.estreno__f').textContent = 'En cartelera · ' + datos[i].f;
        caja.querySelector('.estreno__t').textContent = datos[i].t;
        caja.setAttribute('aria-label', 'Ver: ' + datos[i].t);
      };
      pon(0);
      clearInterval(timer);
      if (datos.length > 1 && !matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setInterval(() => pon((idx + 1) % datos.length), 6000);
      const abre = () => { const c = rej.querySelector(`.ct[data-v="${datos[idx].id}"]`); if (c) c.click(); };
      caja.onclick = abre; caja.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abre(); } };
    };
    rej.addEventListener('pintada', monta);
    monta();
  })();

  const RAIZ_N = location.pathname.replace(/[^/]*$/, '').match(/\/(news|entretenimiento|sports|star-pride|productora|anunciate|parrilla)\/$/) ? '../' : '';
  /* ---------- v22b: News, la última edición a sangre sobre el plató, con el episodio en el monitor ---------- */
  (() => {
    const rej = $('#rejilla'); if (!rej) return;
    const sube = () => {
      if (!rej.classList.contains('rejilla--news')) return;
      { const t = rej.querySelector('.nw--1 h3'), u = $('.rotulo-uh span'); if (t && u) u.textContent = t.textContent; }
      if (innerWidth < 1001) return;
      const caja = rej.querySelector('.nw--1 .nw__img'); if (!caja || caja.dataset.g) return;
      caja.dataset.g = '1'; caja.classList.add('nw__img--plato');
      const v = document.createElement('video');
      v.className = 'nw__plato'; v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true; v.setAttribute('aria-hidden', 'true');
      v.poster = RAIZ_N + 'media/set-news.jpg'; v.src = RAIZ_N + 'media/set-news.mp4';
      caja.prepend(v); v.play().catch(() => {});
      const im = caja.querySelector('img'); if (im) im.classList.add('nw__mon');
      const t = rej.querySelector('.nw--1 h3'), u = $('.rotulo-uh span'); if (t && u) u.textContent = t.textContent;
      const rs = caja.querySelector('.nw__rot span'); if (rs) rs.textContent = rs.textContent.split(' · ')[0];
    };
    rej.addEventListener('pintada', sube); sube();
  })();

  /* ---------- v22: el monitor que tocas pasa a ser la portada del canal ---------- */
  document.addEventListener('click', e => {
    const a = e.target.closest('a.otro'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const v = document.querySelector('.portada>video'); if (v) v.style.viewTransitionName = 'none';
    const im = a.querySelector('.otro__img'); if (im) im.style.viewTransitionName = 'portada';
  }, true);
  addEventListener('pageshow', () => { document.querySelectorAll('.otro__img').forEach(x => x.style.viewTransitionName = ''); const v = document.querySelector('.portada>video'); if (v) v.style.viewTransitionName = ''; });

  /* ---------- v28: portada de canal en modo emisión: su señal real a pantalla completa, sin platós generados ---------- */
  (() => {
    const sec = $('.portada'), canal = document.body.dataset.canal;
    if (!sec || !document.body.dataset.raiz) return;
    const real = sec.querySelector(':scope>video'); if (!real) return;
    const IG = { sports: 'sports-ig2', star: 'star-hd' };
    { const movil = matchMedia('(max-width:760px)').matches, des = IG[canal] || (canal === 'yeveya' ? 'reel-yeveya' : canal);
      if ((movil && sec.classList.contains('portada--' + canal)) || IG[canal]) { real.innerHTML = `<source media="(max-width:760px)" src="../media/${canal}-v.mp4"><source src="../media/${des}.mp4">`; real.poster = '../media/' + (movil ? canal + '-v' : des) + '.jpg'; real.load(); real.play().catch(() => {}); } }
    sec.classList.add('portada--tv', 'portada--tv-' + canal);
    if (!sec.querySelector('.tvg')) { const E = window.RCDestado(canal === 'productora' ? 'yeveya' : canal); sec.insertAdjacentHTML('beforeend', `<div class="tvg" aria-hidden="true"><div class="tvg__grano"></div><div class="tvg__vivo${E.vivo ? ' es-vivo' : E.rec ? ' es-rec' : ''}"><i></i>${E.txt}</div></div>`); }
    requestAnimationFrame(() => setTimeout(() => sec.classList.add('tv-on'), 250));
  })();

  /* ---------- v25: plató también en el móvil, composiciones propias y Anúnciate en el set ---------- */
  (() => {
    const sec = $('.portada.portada--plato'); if (!sec) return;
    const canal = document.body.dataset.canal;
    sec.classList.add('portada--' + canal + '-plato');
    if (canal === 'ent') { const f = sec.querySelector('.firma--bombillas'), m = sec.querySelector('.portada__mon'); if (f && m) m.appendChild(f); }
    if (canal === 'star') { const m = sec.querySelector('.portada__mon'); if (m && !m.querySelector('.mon__revista')) m.insertAdjacentHTML('afterbegin', '<span class="mon__revista" aria-hidden="true"><b>STAR PRIDE+</b><i>Farándula sin filtro</i></span>'); }
  })();
  (() => {
    if (!/\/anunciate\/$/.test(location.pathname)) return;
    const sec = $('main .sec'); if (!sec || sec.classList.contains('anun-plato')) return;
    sec.classList.add('anun-plato');
    const fondo = document.createElement('video');
    fondo.className = 'anun__set'; fondo.muted = true; fondo.loop = true; fondo.playsInline = true; fondo.autoplay = true; fondo.setAttribute('aria-hidden', 'true');
    const m = innerWidth < 761 ? '-m' : '';
    fondo.poster = '../media/set-sports.jpg'; fondo.src = '../media/set-sports' + m + '.mp4';
    const mon = document.createElement('div'); mon.className = 'anun__mon';
    mon.innerHTML = `<video src="../media/marca-set${m}.mp4" poster="../media/marca-set.jpg" muted loop playsinline autoplay aria-label="Ídolo TV en directo con el set de Latribet"></video><span class="mono anun__pgm"><i></i>PGM · Ídolo TV · con Latribet</span>`;
    sec.prepend(fondo); const cab = sec.querySelector('.sec__cab'); (cab || sec.firstElementChild).after(mon);
    fondo.play().catch(() => {}); mon.querySelector('video').play().catch(() => {});
  })();

  /* ---------- v27: móvil, la tele vertical: cada deslizamiento es un cambio de canal ---------- */
  (() => {
    const tv = $('.tv'); if (!tv || !matchMedia('(max-width:760px)').matches) return;
    const cans = [...tv.querySelectorAll('.tv__can')], idx = [...tv.querySelectorAll('.tv__idx li')], zap = tv.querySelector('.tv__zap');
    let actual = -1; const t0 = performance.now();
    const pon = i => {
      if (i === actual) return; const antes = actual; actual = i;
      cans.forEach((c, k) => { const v = c.querySelector('video'); const on = k === i; c.classList.toggle('on', on);
        if (on) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else if (v.src) v.pause(); });
      idx.forEach((l, k) => l.classList.toggle('on', k === i));
      if (antes >= 0) {
        tv.classList.add('movido');
        zap.style.setProperty('--zk', getComputedStyle(cans[i]).getPropertyValue('--k'));
        if (window.RCDcrt && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const K = { sports: [.18,.42,1], news: [1,.18,.18], ent: [1,.7,.11], star: [1,.31,.76], yeveya: [.22,.72,1] }; window.RCDcrt(K[cans[i] && cans[i].dataset.c] || [1,1,1]); } else { zap.classList.remove('si'); void zap.offsetWidth; zap.classList.add('si'); }
        if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
      }
      // precarga el siguiente
      const sig = cans[i + 1]?.querySelector('video'); if (sig && !sig.src) { sig.src = sig.dataset.src; sig.preload = 'auto'; }
    };
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && e.intersectionRatio > .6) pon(+e.target.dataset.i); }), { root: tv.querySelector('.tv__feed'), threshold: [.6] });
    cans.forEach(c => io.observe(c)); pon(0);
    cans.forEach(c => { const E = window.RCDestado(c.dataset.c), b = c.querySelector('.tv__vivo'); if (!b) return; b.classList.add(E.vivo ? 'es-vivo' : E.rec ? 'es-rec' : 'no-vivo'); b.innerHTML = `<i></i>${E.txt}` + (E.vivo || E.rec ? '<b class="tv__tc">00:00:00</b>' : ''); });
    const tcs = [...tv.querySelectorAll('.tv__tc')];
    setInterval(() => { const s = Math.floor((performance.now() - t0) / 1000), f = Math.floor((performance.now() - t0) / 33.3) % 30;
      const z = n => String(n).padStart(2, '0'); const txt = `${z(Math.floor(s / 60) % 60)}:${z(s % 60)}:${z(f)}`; tcs.forEach(t => t.textContent = txt); }, 100);
  })();

  /* ---------- v28: «A continuación»: el vídeo del siguiente canal arranca al verse; al tocar, zapping ---------- */
  (() => {
    const sig = $('.sig'); if (!sig) return; const v = sig.querySelector('video'); const a = sig.querySelector('a');
    new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { if (!v.src) { const m = matchMedia('(max-width:760px)').matches && v.dataset.srcM; v.src = m || v.dataset.src; if (m) v.poster = m.replace('.mp4', '.jpg'); } v.play().catch(() => {}); } else v.pause(); }), { threshold: .3 }).observe(sig);
    a.addEventListener('click', () => { if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {} });
  })();

  /* ---------- v28: en el móvil la cabecera se esconde al bajar y vuelve al subir ---------- */
  (() => {
    if (!matchMedia('(max-width:760px)').matches) return; let y0 = scrollY; const h = document.documentElement;
    addEventListener('scroll', () => { const y = scrollY; if (y > 120 && y > y0 + 4) h.classList.add('cab-fuera'); else if (y < y0 - 4 || y < 80) h.classList.remove('cab-fuera'); y0 = y; }, { passive: true });
  })();

  entraPortada();
})();

/* v37: sala de control del móvil: tocar un monitor lo pone en previo (verde) y, al instante, al aire (rojo) */
(() => {
  const m = document.querySelector('.mvm'); if (!m || !matchMedia('(max-width:760px)').matches) return;
  const pgm = m.querySelector('.mvm__pgm'), v = pgm.querySelector('video'); if (!pgm.querySelector('.tally')) pgm.insertAdjacentHTML('beforeend','<span class="tally" aria-hidden="true"><i></i>AL AIRE</span><span class="barrido" aria-hidden="true"></span>'); pgm.dataset.cam = 'CAM 1'; const et = m.querySelector('#mvmPgm'), ins = [...m.querySelectorAll('.mvm__in')];
  const K = { sports: [.18,.42,1], news: [1,.18,.18], ent: [1,.7,.11], star: [1,.31,.76], yeveya: [.22,.72,1] };
  const reloj = m.querySelector('#mvmReloj'); const fmt = new Intl.DateTimeFormat('es-EC', { timeZone: 'America/Guayaquil', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const tic = () => { reloj.textContent = 'GYE ' + fmt.format(new Date()); }; tic(); setInterval(tic, 1000);
  v.play().catch(() => {}); document.addEventListener('touchstart', () => v.paused && v.play().catch(() => {}), { once: true, passive: true });
  let auto = true, i0 = 0, t;
  const corta = (b, manual) => {
    if (b.classList.contains('al-aire')) return;
    ins.forEach(x => x.classList.remove('pvw')); b.classList.add('pvw');
    setTimeout(() => {
      ins.forEach(x => x.classList.remove('al-aire', 'pvw')); b.classList.add('al-aire');
      if (window.RCDcrt && manual && !matchMedia('(prefers-reduced-motion: reduce)').matches) window.RCDcrt(K[b.dataset.c] || [1,1,1]);
      v.poster = 'media/mv/' + b.dataset.v + '.jpg'; v.src = 'media/' + b.dataset.v + '.mp4'; v.play().catch(() => {});
      et.textContent = b.dataset.n; pgm.style.setProperty('--mk', getComputedStyle(b).getPropertyValue('--k')); pgm.style.setProperty('--ck', getComputedStyle(b).getPropertyValue('--k')); pgm.classList.remove('corte'); void pgm.offsetWidth; pgm.classList.add('corte'); pgm.dataset.cam = 'CAM ' + (ins.indexOf(b)+1); if (navigator.vibrate && manual) try { navigator.vibrate(12); } catch (e) {}
    }, manual ? 260 : 700);
  };
  ins.forEach((b, i) => b.addEventListener('click', () => { auto = false; clearTimeout(t); m.querySelector('.mvm__pista').style.opacity = 0; corta(b, true); }));
  const ciclo = () => { if (!auto) return; i0 = (i0 + 1) % ins.length; corta(ins[i0], false); t = setTimeout(ciclo, 6000); };
  t = setTimeout(ciclo, 6000);
})();

/* v39: ident de canal: letras gigantes con el vídeo del canal dentro; cambia solo cada 4,2 s o al tocar */
(() => {
  const s = document.querySelector('.ident'); if (!s || !matchMedia('(max-width:760px)').matches || getComputedStyle(s).display === 'none') return;
  const v = s.querySelector('.ident__v'), ws = [...s.querySelectorAll('.ident__w')], bs = [...s.querySelectorAll('.ident__barras li')];
  const ch = s.querySelector('#identCh'), sub = s.querySelector('#identSub'), reloj = s.querySelector('#identReloj');
  const K = { sports: [.18,.42,1], news: [1,.18,.18], ent: [1,.7,.11], star: [1,.31,.76], yeveya: [.22,.72,1] };
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = new Intl.DateTimeFormat('es-EC', { timeZone: 'America/Guayaquil', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const tic = () => { reloj.textContent = 'GYE ' + fmt.format(new Date()); }; tic(); setInterval(tic, 1000);
  // precarga los vídeos de los otros canales
  ws.slice(1).forEach(w => { const l = document.createElement('link'); l.rel = 'preload'; l.as = 'video'; l.href = 'media/' + w.dataset.v + '.mp4'; document.head.appendChild(l); });
  // cada línea ocupa todo el ancho, como un cartel
  const ajusta = w => { const anc = s.clientWidth - 24; [...w.querySelectorAll('b')].filter(b => b.offsetParent).forEach(b => { b.style.fontSize = '100px'; const r = anc / b.getBoundingClientRect().width; b.style.fontSize = Math.min(100 * r, s.clientHeight * .26) + 'px'; }); };
  addEventListener('resize', () => ajusta(ws[i]));
  document.fonts && document.fonts.ready.then(() => ajusta(ws[i]));
  let i = 0, t;
  const pon = (n, manual) => {
    i = (n + ws.length) % ws.length; const w = ws[i];
    ws.forEach((x, k) => x.classList.toggle('on', k === i)); ajusta(w);
    bs.forEach((b, k) => { b.classList.toggle('hecho', k < i); b.classList.remove('on'); });
    void s.offsetWidth; bs[i].classList.add('on');
    s.style.setProperty('--ik', w.dataset.k);
    v.poster = 'media/' + w.dataset.v + '.jpg'; v.src = 'media/' + w.dataset.v + '.mp4'; v.play().catch(() => {});
    ch.textContent = 'CH ' + w.dataset.n + ' · ' + w.dataset.nom; sub.textContent = w.dataset.sub;
    s.classList.remove('corte'); void s.offsetWidth; s.classList.add('corte');
    if (manual) { if (window.RCDcrt && !quieto) window.RCDcrt(K[w.dataset.c] || [1,1,1]); if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {} }
    clearTimeout(t); if (!quieto) t = setTimeout(() => pon(i + 1, false), 4200);
  };
  s.addEventListener('click', () => pon(i + 1, true));
  document.addEventListener('touchstart', () => v.paused && v.play().catch(() => {}), { once: true, passive: true });
  pon(0, false);
})();

/* v40: el nombre gigante del canal ocupa todo el ancho */
(() => {
  const m = document.querySelector('.pmask'); if (!m) return; const w = m.querySelector('.pmask__w');
  const ajusta = () => { const anc = m.parentElement.clientWidth - 2 * Math.max(12, Math.min(40, innerWidth * .03)); const nl = [...w.children].filter(b => b.offsetParent).length; const alto = m.parentElement.clientHeight * (innerWidth < 761 ? .40 : nl > 1 ? .47 : .40) / nl;
    w.querySelectorAll('b').forEach(b => { b.style.fontSize = '100px'; const r = anc / b.getBoundingClientRect().width; b.style.fontSize = Math.min(100 * r, alto / .8) + 'px'; }); };
  ajusta(); addEventListener('resize', ajusta); document.fonts && document.fonts.ready.then(ajusta);
})();
