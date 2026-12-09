/* web-premium · motor.js · Vitrina Studio
   Movimiento y microinteracciones comunes. Necesita (por CDN, con defer, antes de este archivo):
   gsap.min.js + ScrollTrigger.min.js + lenis.min.js. Si no cargan, la web se ve entera sin animar.
   Atributos que entiende (ver DESIGN-PREMIUM.md):
     data-split            titular que sube palabra a palabra desde una máscara
     data-reveal[=fade|clip|linea]  aparece una vez al entrar en pantalla
     data-parallax="0.15"  imagen dentro de .marco con parallax
     data-count="4.9"      número que cuenta al aparecer (data-decimales="1")
     data-magnetic         botón magnético (solo ratón)
     data-cursor="Ver"     el cursor propio muestra esa palabra
     data-tilt             tarjeta que se inclina hacia el ratón
     .foco                 foco de luz que sigue al ratón
     data-carril           sección con pista horizontal fijada (.carril__pista)
   ?captura en la URL o prefers-reduced-motion = todo quieto y visible. */
(() => {
  const html = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const captura = new URLSearchParams(location.search).has('captura');
  const raton = matchMedia('(pointer: fine)').matches;
  html.classList.add('js');
  if (reduce || captura) html.classList.add('quieto');
  window.WP = { reduce, captura, raton, quieto: reduce || captura };

  /* ---- Partir titulares en palabras (accesible: aria-label con el texto entero) ---- */
  function partir(el) {
    if (el.dataset.partido) return;
    el.dataset.partido = '1';
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    const recorrer = (nodo) => {
      [...nodo.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          // La puntuación pegada a un <em> anterior no puede quedarse sola en otra línea
          const m = n.textContent.match(/^[.,;:!?»)…]+/);
          const prevWi = m && n.previousSibling && n.previousSibling.nodeType === 1 ? [...n.previousSibling.querySelectorAll('.wi')].pop() : null;
          if (prevWi) { prevWi.textContent += m[0]; n.textContent = n.textContent.slice(m[0].length); }
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((t) => {
            if (!t) return;
            if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
            const wi = document.createElement('span'); wi.className = 'wi'; wi.textContent = t;
            w.appendChild(wi); frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') {
          n.setAttribute('aria-hidden', 'true'); recorrer(n);
        }
      });
    };
    recorrer(el);
  }
  document.querySelectorAll('[data-split]').forEach(partir);

  /* ---- Navegación: cristal al bajar, se esconde al bajar y vuelve al subir; menú móvil ---- */
  const nav = document.querySelector('.nav');
  let ultimaY = 0;
  function alHacerScroll(y) {
    if (!nav) return;
    nav.classList.toggle('is-scrolled', y > 40);
    if (!nav.classList.contains('nav--abierto')) nav.classList.toggle('is-hidden', y > 400 && y > ultimaY + 2);
    if (y < ultimaY - 2) nav.classList.remove('is-hidden');
    ultimaY = y;
  }
  const botonMenu = nav && nav.querySelector('.nav__menu');
  if (botonMenu) {
    botonMenu.addEventListener('click', () => {
      const abierto = nav.classList.toggle('nav--abierto');
      botonMenu.setAttribute('aria-expanded', abierto);
      document.body.style.overflow = abierto ? 'hidden' : '';
      if (window.WP.lenis) abierto ? window.WP.lenis.stop() : window.WP.lenis.start();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('nav--abierto')) botonMenu.click(); });
  }

  document.querySelectorAll('.nav__links a').forEach((a) => { if (new URL(a.href, location.href).pathname === location.pathname) a.setAttribute('aria-current', 'page'); });

  /* ---- Transición entre páginas (cortina). Funciona en todos los navegadores ---- */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a || window.WP.quieto) return;
    const url = new URL(a.href, location.href);
    if (a.target === '_blank' || a.hasAttribute('download') || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash)) return;
    if (!/\.html$|\/$/.test(url.pathname)) return;
    e.preventDefault();
    html.classList.add('saliendo');
    setTimeout(() => { location.href = url.href; }, 520);
  });
  addEventListener('pageshow', (e) => { if (e.persisted) html.classList.remove('saliendo'); });

  /* ---- Cursor propio ---- */
  function cursor() {
    if (!raton || window.WP.quieto) return;
    const c = document.createElement('div'); c.className = 'cursor'; c.innerHTML = '<span class="cursor__txt"></span>';
    const p = document.createElement('div'); p.className = 'cursor-punto';
    document.body.append(c, p);
    const txt = c.firstChild;
    const g = window.gsap;
    const mx = g ? g.quickTo(c, 'x', { duration: .55, ease: 'power3' }) : null;
    const my = g ? g.quickTo(c, 'y', { duration: .55, ease: 'power3' }) : null;
    addEventListener('pointermove', (e) => {
      html.classList.add('con-cursor');
      if (mx) { mx(e.clientX); my(e.clientY); } else { c.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; }
      p.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
      const t = e.target.closest && e.target.closest('[data-cursor],a,button,input,select,textarea,label');
      const oscuro = e.target.closest && e.target.closest('.seccion--oscura,.pie,[data-oscuro]');
      c.classList.toggle('is-oscuro', !!oscuro); p.classList.toggle('is-oscuro', !!oscuro);
      if (t && t.dataset.cursor) { c.className = 'cursor is-label' + (oscuro ? ' is-oscuro' : ''); txt.textContent = t.dataset.cursor; }
      else { c.classList.remove('is-label'); c.classList.toggle('is-link', !!t); }
    }, { passive: true });
    document.addEventListener('pointerleave', () => html.classList.remove('con-cursor'));
  }

  /* ---- Botones magnéticos, inclinación y foco de luz ---- */
  function microinteracciones() {
    if (!raton || window.WP.quieto) return;
    document.querySelectorAll('[data-magnetic]').forEach((el) => {
      const f = parseFloat(el.dataset.magnetic) || .35;
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * f, y = (e.clientY - r.top - r.height / 2) * f;
        window.gsap ? gsap.to(el, { x, y, duration: .6, ease: 'power3' }) : (el.style.transform = `translate(${x}px,${y}px)`);
      });
      el.addEventListener('pointerleave', () => window.gsap ? gsap.to(el, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1,.35)' }) : (el.style.transform = ''));
    });
    document.querySelectorAll('[data-tilt]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        el.style.transform = `perspective(900px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 7).toFixed(2)}deg)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
    document.querySelectorAll('.foco').forEach((el) => el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`); el.style.setProperty('--my', `${e.clientY - r.top}px`);
    }));
  }

  /* ---- Animaciones con scroll ---- */
  function animar() {
    const g = window.gsap, ST = window.ScrollTrigger;
    if (!g || !ST) { html.classList.add('quieto'); return; }
    g.registerPlugin(ST);

    // Scroll suave (Lenis) sincronizado con ScrollTrigger
    if (window.Lenis) {
      const lenis = new Lenis({ lerp: .085, wheelMultiplier: 1 });
      window.WP.lenis = lenis;
      lenis.on('scroll', (e) => { ST.update(); alHacerScroll(e.scroll); });
      g.ticker.add((t) => lenis.raf(t * 1000)); g.ticker.lagSmoothing(0);
      document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
        const id = a.getAttribute('href'); if (id.length < 2) return;
        const t = document.querySelector(id); if (!t) return;
        e.preventDefault(); lenis.scrollTo(t, { offset: -90, duration: 1.4 });
      }));
    } else addEventListener('scroll', () => alHacerScroll(scrollY), { passive: true });

    // Titulares partidos: los del primer pantallazo entran al cargar, el resto al verlos
    document.querySelectorAll('[data-split]').forEach((el) => {
      const ws = el.querySelectorAll('.wi');
      const arriba = el.getBoundingClientRect().top < innerHeight;
      g.to(ws, { y: 0, duration: 1.25, ease: 'expo.out', stagger: .055, delay: arriba ? .55 : 0,
        scrollTrigger: arriba ? null : { trigger: el, start: 'top 86%', once: true } });
    });
    // Apariciones
    // Lo que ya se ve al cargar entra con el titular; lo demás, al hacer scroll
    const sel = '[data-reveal]:not([data-reveal="clip"]):not([data-reveal="linea"])';
    const yaVisibles = [...document.querySelectorAll(sel)].filter((el) => el.getBoundingClientRect().top < innerHeight);
    yaVisibles.forEach((el) => el.setAttribute('data-reveal-inicio', ''));
    if (yaVisibles.length) g.to(yaVisibles, { opacity: 1, y: 0, duration: 1.2, ease: 'power3.out', stagger: .1, delay: .8 });
    ST.batch(sel + ':not([data-reveal-inicio])', { start: 'top 88%', once: true,
      onEnter: (els) => g.to(els, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', stagger: .09 }) });
    document.querySelectorAll('[data-reveal="clip"]').forEach((el) => g.to(el, { clipPath: 'inset(0% 0 0 0)', duration: 1.4, ease: 'expo.inOut',
      scrollTrigger: { trigger: el, start: 'top 85%', once: true } }));
    document.querySelectorAll('[data-reveal="linea"]').forEach((el) => g.to(el, { scaleX: 1, duration: 1.4, ease: 'expo.inOut',
      scrollTrigger: { trigger: el, start: 'top 92%', once: true } }));
    // Parallax de imágenes
    document.querySelectorAll('[data-parallax]').forEach((m) => {
      const img = m.querySelector('img'); if (!img) return;
      const f = parseFloat(m.dataset.parallax) || .15;
      g.fromTo(img, { yPercent: -f * 50 }, { yPercent: f * 50, ease: 'none', scrollTrigger: { trigger: m, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    // Contadores
    document.querySelectorAll('[data-count]').forEach((el) => {
      const fin = parseFloat(el.dataset.count), dec = parseInt(el.dataset.decimales || '0', 10), o = { v: 0 };
      const loc = document.documentElement.lang || 'es';
      g.to(o, { v: fin, duration: 2, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true },
        onUpdate: () => { el.textContent = o.v.toLocaleString(loc, { minimumFractionDigits: dec, maximumFractionDigits: dec }); } });
    });
    // Carril horizontal fijado (solo pantallas anchas; en móvil es un carrusel con snap)
    const mm = g.matchMedia();
    mm.add('(min-width: 761px)', () => {
      document.querySelectorAll('[data-carril]').forEach((sec) => {
        const pista = sec.querySelector('.carril__pista');
        const dist = () => Math.max(0, pista.scrollWidth - innerWidth);
        g.to(pista, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: sec, start: 'top top', end: () => '+=' + dist(),
          pin: true, scrub: .6, invalidateOnRefresh: true, anticipatePin: 1 } });
      });
    });
    addEventListener('load', () => ST.refresh());
  }

  function iniciar() {
    if (window.WP.quieto) { addEventListener('scroll', () => alHacerScroll(scrollY), { passive: true }); return; }
    animar(); cursor(); microinteracciones();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
  // Red de seguridad: si algo falla, a los 4 s se muestra todo
  setTimeout(() => { if (!window.gsap) html.classList.add('quieto'); }, 4000);
})();
