addEventListener('DOMContentLoaded', () => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = matchMedia('(max-width: 900px)').matches;
  const nav = document.getElementById('nav');

  // Plantilla: tarjetas con sus recortes oficiales
  fetch('assets/jug/lista.json').then(r => r.json()).then(list => {
    const ul = document.getElementById('cards');
    ul.innerHTML = list.map(([slug, name], i) => {
      const [first, ...rest] = name.split(' ');
      return `<li><figure class="card"><img src="assets/jug/${slug}.webp" alt="${name}, jugador del Guayaquil City" loading="lazy" width="448" height="598"><figcaption><small>${first}</small>${rest.join(' ') || first}</figcaption></figure></li>`;
    }).join('');
    if (window.ScrollTrigger) ScrollTrigger.refresh();
    setupCards();
  }).catch(() => {});

  { const b = document.getElementById('menuBtn'), m = document.getElementById('menu');
    const set = o => { b.setAttribute('aria-expanded', o); b.setAttribute('aria-label', o ? 'Cerrar menú' : 'Abrir menú'); m.hidden = !o; document.documentElement.style.overflow = o ? 'hidden' : ''; };
    b.addEventListener('click', () => set(b.getAttribute('aria-expanded') !== 'true'));
    m.querySelectorAll('a').forEach(a => a.addEventListener('click', () => set(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape') set(false); }); }

  const onScroll = () => {
    const y = scrollY;
    nav.classList.toggle('solid', y > 40);
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  if (!window.gsap || reduce) return;
  gsap.registerPlugin(ScrollTrigger);

  // Scroll suave
  if (window.Lenis && !mobile) {
    const lenis = new Lenis({ lerp: .1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const id = a.getAttribute('href'); if (id.length < 2) return; const el = document.querySelector(id); if (!el) return;
      e.preventDefault(); lenis.scrollTo(el, { offset: -60 });
    }));
  }

  // Portada: entrada de los títulos
  gsap.from('.ht1', { xPercent: -30, opacity: 0, duration: 1.4, ease: 'expo.out', delay: .15 });
  gsap.from('.ht2', { xPercent: 30, opacity: 0, duration: 1.4, ease: 'expo.out', delay: .3 });
  gsap.from('.hero-cta, .scroll-hint', { y: 30, opacity: 0, duration: 1, ease: 'expo.out', delay: .7, stagger: .08 });

  // Portada: con el scroll la medalla da la vuelta y enseña el reverso
  const m = () => window.__medal || { flip: 0, lift: 0 };
  const tl = gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom bottom', scrub: .8 } });
  tl.to('.ht1', { xPercent: -45, opacity: 0, ease: 'power2.in', duration: .32 }, 0)
    .to('.ht2', { xPercent: 40, opacity: 0, ease: 'power2.in', duration: .32 }, 0)
    .to({}, { duration: 1, onUpdate() { const p = this.progress(); m().flip = gsap.parseEase('power2.inOut')(p); m().lift = Math.sin(p * Math.PI); } }, 0)
    .to('.medal-wrap', { yPercent: mobile ? -30 : 0, scale: mobile ? .74 : 1.04, ease: 'power2.inOut', duration: mobile ? .45 : 1 }, 0)
    .to('.hero-back', { opacity: 1, y: 0, ease: 'power2.out', duration: .3 }, mobile ? .42 : .34)
    .fromTo('.sun', { scale: 1 }, { scale: 1.25, ease: 'none' }, 0);
  gsap.set('.hero-back', { y: 40 });

  // Copa: la foto se abre y el texto entra por la derecha
  gsap.fromTo('.copa-photo', { clipPath: 'inset(12% 18% 12% 0 round 0 40px 40px 0)' }, { clipPath: 'inset(0% 0% 0% 0 round 0 0px 0px 0)', ease: 'none', scrollTrigger: { trigger: '.copa', start: 'top 85%', end: 'top 10%', scrub: true } });
  gsap.to('.copa-photo img', { scale: 1, ease: 'none', scrollTrigger: { trigger: '.copa', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.copa-vs span, .copa-vs em', { x: 120, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: .12, scrollTrigger: { trigger: '.copa-text', start: 'top 88%' } });
  gsap.from('.copa-text .lead, .copa-text .row', { y: 50, opacity: 0, duration: 1, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: '.copa-text', start: 'top 88%' } });

  // Camino: la línea se dibuja y los años caen
  gsap.from('.hitos li', { y: 80, opacity: 0, duration: 1, ease: 'expo.out', stagger: .14, scrollTrigger: { trigger: '.hitos', start: 'top 88%' } });
  gsap.from('.camino .sec-title', { yPercent: 60, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.camino', start: 'top 88%' } });

  // Plantilla: desfile horizontal fijado (escritorio)
  function setupCards() {
    if (mobile) { gsap.from('.card', { y: 60, opacity: 0, duration: .9, ease: 'expo.out', stagger: .06, scrollTrigger: { trigger: '.cards', start: 'top 85%' } }); return; }
    const ul = document.getElementById('cards');
    const dist = () => ul.scrollWidth - innerWidth;
    gsap.to(ul, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.plantilla', start: 'top top', end: () => '+=' + dist(), pin: '.plantilla-pin', scrub: .6, invalidateOnRefresh: true } });
    gsap.from('.card', { y: 120, rotate: 4, opacity: 0, duration: 1, ease: 'expo.out', stagger: .05, scrollTrigger: { trigger: '.plantilla', start: 'top 88%' } });
  }

  // App
  gsap.from('.app-img img', { x: 160, rotate: 3, opacity: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.app', start: 'top 88%' } });
  gsap.from('.app .sec-title, .checks li, .stores .store', { y: 50, opacity: 0, duration: 1, ease: 'expo.out', stagger: .08, scrollTrigger: { trigger: '.app', start: 'top 88%' } });

  // Banda: fotos que se acercan
  gsap.utils.toArray('.banda img').forEach((im, i) => gsap.to(im, { scale: 1, yPercent: [-6, 6, -4][i], ease: 'none', scrollTrigger: { trigger: '.banda', start: 'top bottom', end: 'bottom top', scrub: true } }));
  gsap.from('.banda figure', { clipPath: 'inset(100% 0 0 0)', duration: 1.3, ease: 'expo.out', stagger: .12, scrollTrigger: { trigger: '.banda', start: 'top 88%' } });

  // Estadio: el vuelo de dron avanza con el scroll
  { const sec = document.getElementById('estadio'), v = document.getElementById('estVideo'), steps = [...sec.querySelectorAll('.est-step')];
    let target = 0, cur = 0, ready = false;
    if (v && !reduce) {
      v.addEventListener('loadeddata', () => { ready = true; sec.classList.add('has-video'); });
      new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect();
        fetch(matchMedia('(max-width:900px) and (orientation:portrait)').matches ? 'assets/estadio-vuelo-v.mp4' : v.querySelector('source').src).then(r => r.blob()).then(b => { v.src = URL.createObjectURL(b); v.load(); }).catch(() => v.load()); }, { rootMargin: '1500px' }).observe(sec);
      const tick = () => { const r = sec.getBoundingClientRect(), span = r.height - innerHeight;
        target = Math.min(1, Math.max(0, -r.top / (span || 1)));
        cur += (target - cur) * .12;
        if (ready && v.duration && Math.abs(v.currentTime - cur * (v.duration - .05)) > .015) v.currentTime = cur * (v.duration - .05);
        const k = Math.min(steps.length - 1, Math.floor(target * steps.length));
        steps.forEach((s, i) => s.classList.toggle('on', i === k));
        requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    } else steps.forEach(s => s.classList.add('on'));
  }

  // Tienda: las camisetas llegan desde abajo, una tras otra
  { const data = [['Oficial', 'Camiseta oficial 2026, a rayas celestes y blancas'], ['Alterna 1', 'Camiseta alterna 2026, negra con ondas grises'], ['Alterna 2', 'Camiseta alterna 2026, azul marino con ondas celestes']];
    const img = document.getElementById('vitImg'), buy = document.getElementById('vitBuy'), tabs = [...document.querySelectorAll('.vit-tabs button')];
    let cur = 0;
    const show = i => { if (i === cur) return; const dir = i > cur ? 1 : -1; cur = i;
      tabs.forEach((t, k) => t.setAttribute('aria-selected', k === i));
      buy.href = 'https://www.guayaquilcityfc.com/tienda/producto/' + (i + 1);
      const swap = () => { img.src = 'assets/foto/camiseta-' + (i + 1) + '.webp'; img.alt = data[i][1]; };
      if (reduce) return swap();
      gsap.timeline().to(img, { rotationY: 90 * dir, opacity: 0, duration: .35, ease: 'power2.in', onComplete: swap })
        .fromTo(img, { rotationY: -90 * dir }, { rotationY: 0, opacity: 1, duration: .6, ease: 'expo.out' }); };
    tabs.forEach((t, k) => t.addEventListener('click', () => show(k)));
    gsap.from('.vit-stage img', { y: 160, rotationY: -40, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.vitrina', start: 'top 88%' } });
 }

  // Línea del tiempo: una moneda del escudo por año
  gsap.from('.hitos .hcoin', { rotationY: 540, scale: .4, opacity: 0, duration: 1.4, ease: 'expo.out', stagger: .15, scrollTrigger: { trigger: '.hitos', start: 'top 88%' } });

  // Pie: el escudo gira como una moneda al llegar
  gsap.fromTo('.coin img', { rotationY: -540 }, { rotationY: 0, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'top 30%', scrub: .8 } });
  gsap.from('.espacios li', { x: -60, opacity: 0, duration: .9, ease: 'expo.out', stagger: .08, scrollTrigger: { trigger: '.espacios', start: 'top 88%' } });
  gsap.from('.tienda .sec-title', { xPercent: -20, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.tienda', start: 'top 88%' } });

  // Club
  gsap.fromTo('.club-bg', { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.club', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.club-text > *', { x: -100, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: '.club', start: 'top 88%' } });

  // Marcas
  gsap.from('.alcance div', { y: 80, opacity: 0, duration: 1, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: '.alcance', start: 'top 85%' } });
  gsap.from('.logos li', { y: 60, opacity: 0, duration: 1, ease: 'expo.out', stagger: .08, scrollTrigger: { trigger: '.logos', start: 'top 90%' } });

  // Pie
  gsap.from('.foot-claim', { yPercent: 70, opacity: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.foot', start: 'top 88%' } });
  gsap.from('.foot-end .btn', { y: 120, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.foot-end', start: 'top 98%' } });
});

// Cuenta atrás al partido de ida (24-feb-2027, 19:30 Guayaquil)
(function(){const el=document.getElementById('cd'); if(!el) return; const t=new Date(el.dataset.at).getTime(); const u=k=>el.querySelector('[data-u="'+k+'"]');
 const tick=()=>{let d=Math.max(0,t-Date.now())/1000; const D=Math.floor(d/86400); d-=D*86400; const H=Math.floor(d/3600); d-=H*3600; const M=Math.floor(d/60); const S=Math.floor(d-M*60);
  u('d').textContent=D; u('h').textContent=String(H).padStart(2,'0'); u('m').textContent=String(M).padStart(2,'0'); u('s').textContent=String(S).padStart(2,'0');};
 tick(); setInterval(tick,1000);})();
