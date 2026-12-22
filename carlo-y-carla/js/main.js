/* ══════════════════════════════════════════════════════
   BRASA — intro handoff · plate wheel · scroll choreography
   ══════════════════════════════════════════════════════ */

if (!(window.gsap && window.ScrollTrigger && window.Draggable && window.InertiaPlugin && window.MotionPathPlugin)) {
  const bad = document.getElementById('intro');
  if (bad) bad.remove();
  const w = document.getElementById('hero');
  if (w) w.insertAdjacentHTML('beforeend', '<img class="static-dish" src="assets/dish-it-polipo.webp" alt="Risotto di Polipo">');
  throw new Error('GSAP failed to load; showing static site');
}

gsap.registerPlugin(ScrollTrigger, Draggable, InertiaPlugin, MotionPathPlugin);

/* ══════════════════ MEASURED — written from the artwork, never by hand ══════════════════ */

/* The logo's ink box inside the intro film's FINAL frame, in px of the encoded
   frame (ffprobe says 1920x1102). logo-sprite.png IS this crop, 789x807. The
   handoff lays the box out exactly the way object-fit:cover lays out the video,
   so the DOM logo lands on the film's last picture and the cut is invisible.
   Re-measure from the last frame of the TRANSCODED file whenever the film
   changes: a box measured 0.15s early (or on the source file) made the logo
   visibly jump to the right at the cut. */
const SPRITE = { frame: [1920, 1102], box: [357, 448, 1211, 206] };

/* ══════════════════ CONTENT — the business's own words ══════════════════ */

const DISHES = [
  { name: 'POLIPO',   img: 'assets/dish-it-polipo.webp',  desc: 'Risotto di Polipo · risotto con salsa rosada de pulpo salteado al vodka y tomillo.', price: '29,90' },
  { name: 'SCOGLIO',  img: 'assets/dish-it-scoglio.webp', desc: 'Allo Scoglio · spaghetti con calamares, camarones, pulpo, almejas y scallops al vino blanco.', price: '28,05' },
  { name: 'RAVIOLI',  img: 'assets/dish-it-ravioli.webp', desc: 'Ravioli di Capra · rellenos de queso de cabra, con tomates cherry y albahaca fresca.', price: '14,35' },
  { name: 'LASAGNA',  img: 'assets/dish-it-lasagna.webp', desc: 'Lasagna Bolognesa · lasaña abierta con ragú de carne, gratinada con parmesano.', price: '17,08' },
  { name: 'NERO',     img: 'assets/dish-it-nero.webp',    desc: 'Nero di Seppia · risotto negro con tinta de calamar y langostinos crocantes.', price: '' },
  { name: 'PENNE',    img: 'assets/dish-it-penne.webp',   desc: 'Belgioioso · penne en crema de gorgonzola, nueces y crocante de prosciutto.', price: '20,48' },
];

/* ══════════════════ SHIPPED — the feel. Do not tidy these ══════════════════
   Every value here was tuned against a failure you can see, and each comment
   names that failure. Nothing looks broken if one gets rounded: the page just
   quietly loses its feel. (Lenis ships its own literal values in initLenis.) */

const STEP = 60;            // degrees between plates, 360 / 6. The wheel is built for six;
                            // any other step and it snaps between dishes forever
const HIDDEN = 0.001;       // entrance "hidden" opacity. NOT 0: at 0 the browser never paints
                            // the element, so ~20 images rasterise on the entrance's FIRST
                            // frames and the hero stutters
const MOBILE_BELOW = 700;   // wheel switches to its narrow-screen geometry below this width
const WHEEL = {             // the plate wheel, as fractions of the viewport
  desk:   { rCap: 0.53, rVh: 0.92, rVw: 0.44, drop: 0.58, plateVh: 0.42, plateVw: 0.31 },
  mobile: {             rVh: 0.55, rVw: 0.78, drop: 0.52, plateVh: 0.38, plateVw: 0.68 },
};                          // radius smaller: the plate rides up over the title; bigger: the arc
                            // flattens. drop lower: the dish hides; higher: it covers the letters.
                            // plate bigger: it buries the word; smaller: it stops being the hero
const TITLE_FIT = { vw: 0.185, vh: 0.30, cap: 0.94 };      // the word fills the width and never wraps
const SCRIPT_XP = { desk: -10, mobile: -46, below: 640 };  // the script's OPTICAL centre, not its box
const TRACKPAD  = { factor: 0.12, snapMs: 140 };  // higher factor spins past two dishes per swipe;
                                                  // a shorter debounce fights the trackpad's inertia
const PANEL  = { dur: 1.15, delay: 0.45 };  // the black panel lift. Faster reads as a cut,
                                            // slower loses the reveal
const FLIGHT = { dur: 0.6, at: '-=0.55' };  // the logo clears the stage BEFORE the build, so the
                                            // entrance is watched instead of covered
const TRIGGER = { head: 'top 72%', card: 'top 70%', foot: 'top 72%' };  // later than you'd guess:
                            // at 'top 82%' the animations finished below the fold, unseen
const EMERGE = { start: 'top 85%', end: 'top 25%', scrub: 0.6 };  // the dish slides out of its card
                            // WHILE you watch; an earlier window and it is already out on arrival
const MARQUEE  = [26, 30];  // seconds per ribbon loop; equal speeds read as one object
const WATCHDOG = { tickMs: 1000, bailMs: 5000, pauseMs: 800 };  // shorter false-fires on a slow
                                                                 // first paint and skips the film
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── elements ── */
const intro     = document.getElementById('intro');
const panel     = document.querySelector('.intro-panel');
const video     = document.getElementById('introVideo');
const introLogo = document.getElementById('introLogo');
const introPlay = document.getElementById('introPlay');
const nav       = document.getElementById('nav');
const mainEl    = document.getElementById('top');
const logoBtn   = document.getElementById('logoBtn');
const logoBtnImg= document.getElementById('logoBtnImg');
const hero      = document.getElementById('hero');
const wheel     = document.getElementById('wheel');
const dragZone  = document.getElementById('dragZone');
const titleEl   = document.getElementById('dishTitle');
const titleFrontEl = document.getElementById('dishTitleFront');
const announceEl= document.getElementById('dishAnnounce');
const descEl    = document.getElementById('dishDesc');
const priceEl   = document.getElementById('dishPrice');
const priceWrap = document.querySelector('.hero-price');
const cardsEl   = document.getElementById('cards');

let introActive = true;
let handed = false, outroStarted = false, flightStarted = false;
let entranceDone = false, suppress = true;
let displayIdx = 0, navTarget = null, swapTl = null, flightTl = null;
let wheelSnapT = null;
let plateImgs = [];
let titleLetters = [];
let lenis = null;

/* run cb on the next painted frame; fall back to a timer in throttled contexts */
function nextFrame(cb) {
  let done = false;
  const fire = () => { if (!done) { done = true; cb(); } };
  requestAnimationFrame(fire);
  setTimeout(fire, 80);
}

/* ══════════════════ BUILD ══════════════════ */

function splitLetters(el, name) {
  el.innerHTML = '';
  el.setAttribute('aria-label', name);
  [...name].forEach(ch => {
    const wrap = document.createElement('span');
    wrap.className = 'l-wrap';
    wrap.setAttribute('aria-hidden', 'true');
    const l = document.createElement('span');
    l.className = 'l';
    l.textContent = ch;
    wrap.appendChild(l);
    el.appendChild(wrap);
  });
  return el.querySelectorAll('.l');
}

function buildWheel() {
  DISHES.forEach(d => {
    const arm = document.createElement('div');
    arm.className = 'arm';
    const plate = document.createElement('div');
    plate.className = 'plate';
    const img = new Image();
    img.src = d.img;
    img.alt = d.name;
    plate.appendChild(img);
    arm.appendChild(plate);
    wheel.appendChild(arm);
  });
  plateImgs = gsap.utils.toArray('#wheel .plate img');
}

const scriptXP = () => innerWidth < SCRIPT_XP.below ? SCRIPT_XP.mobile : SCRIPT_XP.desk;

function layout() {
  const vw = innerWidth;
  const vh = hero.clientHeight || innerHeight;
  gsap.set('.script-accent', { xPercent: scriptXP(), x: 0 });
  let R, drop, plateSize;
  if (vw < MOBILE_BELOW) {
    const g = WHEEL.mobile;
    R = Math.max(vh * g.rVh, vw * g.rVw);
    drop = vh * g.drop;
    plateSize = Math.min(vh * g.plateVh, vw * g.plateVw);
  } else {
    const g = WHEEL.desk;
    R = Math.min(vw * g.rCap, Math.max(vh * g.rVh, vw * g.rVw));
    drop = vh * g.drop;
    plateSize = Math.min(vh * g.plateVh, vw * g.plateVw);
  }
  wheel.style.top = (drop - R) + 'px';
  wheel.querySelectorAll('.arm').forEach((arm, i) => {
    arm.style.transform = `rotate(${i * STEP}deg) translate(0px, ${R}px)`;
    arm.querySelector('.plate').style.width = plateSize + 'px';
  });
}

/* two identical stacked copies: even letters render in the front layer (above the
   ribbon), odd letters in the back layer (below it) — the ribbon weaves through */
function buildTitle(name) {
  const mainLs = splitLetters(titleEl, name);
  const frontLs = splitLetters(titleFrontEl, name);
  const visible = [];
  [...name].forEach((ch, i) => {
    const front = i % 2 === 0;
    mainLs[i].parentElement.style.visibility = front ? 'hidden' : 'visible';
    frontLs[i].parentElement.style.visibility = front ? 'visible' : 'hidden';
    visible.push(front ? frontLs[i] : mainLs[i]);
  });
  fitTitle();
  return visible;
}

function fitTitle() {
  const vh = hero.clientHeight || innerHeight;
  const base = Math.min(innerWidth * TITLE_FIT.vw, vh * TITLE_FIT.vh);
  titleEl.style.fontSize = base + 'px';
  const w = titleEl.scrollWidth;
  const max = innerWidth * TITLE_FIT.cap;
  const size = w > max ? (base * max / w) : base;
  titleEl.style.fontSize = size + 'px';
  titleFrontEl.style.fontSize = size + 'px';
}

function buildCards() {
  DISHES.forEach((d, i) => {
    const side = i % 2 === 0 ? 'left' : 'right';
    const card = document.createElement('article');
    card.className = 'card';
    card.dataset.side = side;
    card.innerHTML = `
      <div class="card-accent"></div>
      <div class="card-paper"></div>
      <div class="plate-clip"><img class="card-plate" src="${d.img}" alt="${d.name}"></div>
      <div class="card-body">
        <span class="card-num">0${i + 1}</span>
        <h3>${d.name}</h3>
        <p>${d.desc}</p>
        <div class="card-foot">
          <span class="card-price">${d.price ? "$" + d.price : ""}</span>
          <a class="card-order" href="#reserve">reservar</a>
        </div>
      </div>`;
    cardsEl.appendChild(card);
  });
}

/* ══════════════════ DISH STATE ══════════════════ */

const rotOf = () => gsap.getProperty(wheel, 'rotation');
const idxFromRot = r => ((Math.round(-r / STEP) % DISHES.length) + DISHES.length) % DISHES.length;

function syncActive() {
  if (suppress) return;
  const i = idxFromRot(rotOf());
  if (i !== displayIdx) swapDish(i);
}

function swapDish(idx) {
  displayIdx = idx;
  const d = DISHES[idx];
  announceEl.textContent = `${d.name}`;

  if (REDUCED) {
    buildTitle(d.name);
    gsap.set('.hero-title .l', { yPercent: 0 });
    descEl.textContent = d.desc;
    priceEl.textContent = d.price;
    gsap.set([descEl, priceWrap], { opacity: 1, y: 0 });
    plateImgs.forEach((im, i) => gsap.set(im, { scale: i === idx ? 1.06 : .9 }));
    return;
  }

  if (swapTl) swapTl.kill();
  swapTl = gsap.timeline();
  swapTl
    .to('.hero-title .l', {
      yPercent: 115, duration: .24, stagger: .022, ease: 'power2.in', overwrite: true,
    })
    .add(() => {
      const letters = buildTitle(d.name);
      gsap.set('.hero-title .l', { yPercent: -115 });
      gsap.to(letters, { yPercent: 0, duration: .55, stagger: .04, ease: 'power4.out' });
    });

  gsap.to([descEl, priceWrap], {
    opacity: 0, y: 10, duration: .2, ease: 'power1.in', overwrite: true,
    onComplete: () => {
      descEl.textContent = d.desc;
      priceEl.textContent = d.price;
      gsap.to([descEl, priceWrap], { opacity: 1, y: 0, duration: .45, ease: 'power3.out' });
    },
  });

  plateImgs.forEach((im, i) => {
    gsap.to(im, { scale: i === idx ? 1.06 : .9, duration: .7, ease: 'power3.out', overwrite: 'auto' });
  });
}

function stepWheel(dir) { /* dir 1 → next dish */
  clearTimeout(wheelSnapT);
  const base = navTarget !== null ? navTarget
             : suppress ? 0
             : Math.round(rotOf() / STEP) * STEP;
  navTarget = base - dir * STEP;
  suppress = false;
  gsap.to(wheel, {
    rotation: navTarget, duration: REDUCED ? 0 : .75, ease: 'power3.inOut', overwrite: 'auto',
    onUpdate: syncActive,
    onComplete: () => { navTarget = null; },
  });
}

/* ══════════════════ WHEEL INTERACTION ══════════════════ */

function initWheelInteraction() {
  Draggable.create(wheel, {
    type: 'rotation',
    trigger: dragZone,
    inertia: !REDUCED,
    snap: v => Math.round(v / STEP) * STEP,
    allowNativeTouchScrolling: true,
    onPress() { clearTimeout(wheelSnapT); gsap.killTweensOf(wheel); suppress = false; navTarget = null; },
    onDrag: syncActive,
    onThrowUpdate: syncActive,
    onDragEnd() {
      if (REDUCED) {
        gsap.set(wheel, { rotation: Math.round(rotOf() / STEP) * STEP });
        syncActive();
      }
    },
    onClick(e) {
      const x = e.clientX ?? (e.changedTouches && e.changedTouches[0].clientX);
      if (x == null) return;
      if (x < innerWidth * .38) stepWheel(-1);
      else if (x > innerWidth * .62) stepWheel(1);
    },
  });

  /* trackpad: two-finger horizontal swipe rotates, vertical keeps scrolling */
  hero.addEventListener('wheel', e => {
    if (introActive) return;
    const ax = Math.abs(e.deltaX), ay = Math.abs(e.deltaY);
    if (ax <= ay || ax < 2) return;
    e.preventDefault();
    gsap.killTweensOf(wheel);
    suppress = false; navTarget = null;
    gsap.set(wheel, { rotation: rotOf() - e.deltaX * TRACKPAD.factor });
    syncActive();
    clearTimeout(wheelSnapT);
    wheelSnapT = setTimeout(() => {
      gsap.to(wheel, {
        rotation: Math.round(rotOf() / STEP) * STEP,
        duration: REDUCED ? 0 : .55, ease: 'power3.out', onUpdate: syncActive,
      });
    }, TRACKPAD.snapMs);
  }, { passive: false });

  /* keyboard */
  addEventListener('keydown', e => {
    if (introActive) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (hero.getBoundingClientRect().bottom < innerHeight * .45) return;
    e.preventDefault();
    stepWheel(e.key === 'ArrowRight' ? 1 : -1);
  });

  logoBtn.addEventListener('click', () => {
    if (lenis) lenis.scrollTo(0);
    else scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' });
  });
}

/* ══════════════════ INTRO ══════════════════ */

function spriteRect() {
  const vw = video.videoWidth || SPRITE.frame[0], vh = video.videoHeight || SPRITE.frame[1];
  const W = innerWidth, H = innerHeight;
  const s = (W / H < 1 ? Math.min : Math.max)(W / vw, H / vh);   /* B: portrait shows the whole wordmark */
  const dw = vw * s, dh = vh * s;
  const ox = (W - dw) / 2, oy = (H - dh) / 2;
  const [bx, by, bw] = SPRITE.box, [fw, fh] = SPRITE.frame;
  return { x: ox + bx / fw * dw, y: oy + SPRITE.box[1] / fh * dh, w: bw / fw * dw };
}

function handoff() {
  if (handed) return;
  handed = true;
  const r = spriteRect();
  gsap.set(introLogo, { left: r.x, top: r.y, width: r.w, opacity: 1 });
  nextFrame(() => {
    video.style.display = 'none';
    try { video.pause(); } catch (_) {}
    startOutro(false);
  });
}

function startOutro(fast) {
  if (outroStarted) return;
  outroStarted = true;
  introPlay.hidden = true;
  /* heavy one-offs now, while the screen is still black — never mid-entrance */
  document.documentElement.style.overflow = '';
  ScrollTrigger.refresh();
  const tl = gsap.timeline();
  tl.to(panel, { yPercent: -100, duration: PANEL.dur, delay: fast ? .1 : PANEL.delay, ease: 'power4.inOut' })
    .add(() => {
      intro.style.pointerEvents = 'none';
      introActive = false;
      if (lenis) lenis.start();
    })
    .add(heroEntrance, '-=0.65')
    .add(flyLogo, FLIGHT.at);
  if (fast) tl.timeScale(1.6);
}

function flyLogo() {
  flightStarted = true;
  const r = introLogo.getBoundingClientRect();
  const t = logoBtnImg.getBoundingClientRect();
  const scale = t.width / r.width;
  const dx = (t.left + t.width / 2) - (r.left + r.width / 2);
  const dy = (t.top + t.height / 2) - (r.top + r.height / 2);
  gsap.set(logoBtnImg, { opacity: 0 });
  flightTl = gsap.timeline();
  flightTl
    .to(nav, { opacity: 1, duration: .4, ease: 'power2.out' }, .1)
    .to(introLogo, {
      motionPath: {
        path: [{ x: 0, y: 0 }, { x: dx * .55, y: dy * .6 - 40 }, { x: dx, y: dy }],
        curviness: 1.2,
      },
      scale, duration: FLIGHT.dur, ease: 'power3.inOut',
    }, 0)
    .add(() => {
      gsap.set(logoBtnImg, { opacity: 1 });
      gsap.set(intro, { display: 'none' });
      introActive = false;
      nav.inert = false;
      mainEl.inert = false;
      if (document.activeElement === document.body || intro.contains(document.activeElement)) {
        logoBtn.focus({ preventScroll: true });
      }
    });
}

function finishFast() {
  if (flightStarted) return;
  try { video.pause(); } catch (_) {}
  if (!handed) {
    handed = true;
    const r = spriteRect();
    gsap.set(introLogo, { left: r.x, top: r.y, width: r.w, opacity: 1 });
    video.style.display = 'none';
  }
  startOutro(true);
}

function instantFinish() {
  handed = true; outroStarted = true; flightStarted = true;
  introActive = false; suppress = false; entranceDone = true;
  intro.style.display = 'none';
  gsap.set(nav, { opacity: 1 });
  gsap.set(wheel, { rotation: 0 });
  plateImgs.forEach((im, i) => gsap.set(im, { scale: i === 0 ? 1.06 : .9, opacity: 1 }));
  gsap.set(['.ribbon-a', '.ribbon-b'], { x: 0 });
  gsap.set('#hero [data-from]', { x: 0, opacity: 1 });
  gsap.set('.scatter', { opacity: 1, scale: 1 });
  gsap.set('.script-accent', { opacity: 1, scale: 1, xPercent: scriptXP(), x: 0, rotation: -8 });
  gsap.set('.hero-info', { opacity: 1, x: 0 });
  gsap.set('.hero-hint', { opacity: 1 });
  gsap.set('.hero-title .l', { yPercent: 0 });
}

function initIntro() {
  if (REDUCED) { instantFinish(); return; }

  nav.inert = true;
  mainEl.inert = true;
  document.documentElement.style.overflow = 'hidden';
  scrollTo(0, 0);
  if (lenis) lenis.stop();

  video.addEventListener('ended', handoff);
  video.addEventListener('timeupdate', () => {
    if (video.duration && video.currentTime > video.duration - .08) handoff();
  });
  video.addEventListener('error', finishFast);

  /* a pause we didn't cause (power saving, tab policy) — resume once or bail out */
  video.addEventListener('pause', () => {
    if (handed || outroStarted || video.ended) return;
    const t = video.currentTime;
    video.play().catch(finishFast);
    setTimeout(() => {
      if (!handed && !outroStarted && video.paused && video.currentTime === t) finishFast();
    }, WATCHDOG.pauseMs);
  });

  const p = video.play();
  if (p && p.catch) p.catch(() => {
    if (handed || outroStarted) return;
    introPlay.hidden = false;
  });
  introPlay.addEventListener('click', () => {
    introPlay.hidden = true;
    video.play().catch(finishFast);
  });

  /* stalled-pipe safety net: re-arming progress watchdog */
  let lastT = -1, stuckMs = 0;
  const watchdog = setInterval(() => {
    if (handed || outroStarted) { clearInterval(watchdog); return; }
    if (!introPlay.hidden) { stuckMs = 0; return; }
    if (video.currentTime === lastT) {
      stuckMs += WATCHDOG.tickMs;
      if (stuckMs >= WATCHDOG.bailMs) { clearInterval(watchdog); finishFast(); }
    } else {
      lastT = video.currentTime; stuckMs = 0;
    }
  }, WATCHDOG.tickMs);
}

/* ══════════════════ HERO ENTRANCE ══════════════════ */

function setEntranceStates() {
  /* opacity .001, not 0 — keeps the elements painted so images, filters and
     gradients rasterize during the intro instead of on the entrance's first frames */
  gsap.set('.hero-title', { xPercent: -50, x: 0 });
  gsap.set('.ribbon-a', { x: -innerWidth * 1.2 });
  gsap.set('.ribbon-b', { x: innerWidth * 1.2 });
  gsap.set('#hero [data-from="left"]', { x: -innerWidth * .55, opacity: HIDDEN });
  gsap.set('#hero [data-from="right"]', { x: innerWidth * .55, opacity: HIDDEN });
  gsap.set('.scatter', { opacity: HIDDEN, scale: .3 });
  gsap.set('.script-accent', { opacity: HIDDEN, scale: .75, xPercent: scriptXP(), x: 0, rotation: -8 });
  gsap.set('.hero-info', { opacity: HIDDEN, x: -60 });
  gsap.set('.hero-hint', { opacity: HIDDEN });
  gsap.set(nav, { opacity: HIDDEN });
  gsap.set(plateImgs, { scale: .55, opacity: HIDDEN });
  gsap.set(wheel, { rotation: -150 });
}

function heroEntrance() {
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' }, onComplete: () => { entranceDone = true; } });
  tl.to('.ribbon-a', { x: 0, duration: 1.2 }, 0)
    .to('.ribbon-b', { x: 0, duration: 1.2 }, .08)
    .to(wheel, { rotation: 0, duration: 1.9, ease: 'power4.out', onComplete: () => { suppress = false; } }, .05)
    .to(plateImgs, { scale: i => i === 0 ? 1.06 : .9, opacity: 1, duration: 1.1, stagger: .08, ease: 'power3.out' }, .15)
    .to(titleLetters, { yPercent: 0, duration: .9, stagger: .045 }, .4)
    .to('.script-accent', { opacity: 1, scale: 1, duration: .8, ease: 'back.out(1.7)' }, .75)
    .to('#hero [data-from="left"]', { x: 0, opacity: 1, duration: 1.25, stagger: .07 }, .35)
    .to('#hero [data-from="right"]', { x: 0, opacity: 1, duration: 1.25, stagger: .07 }, .42)
    .to('.scatter', { opacity: 1, scale: 1, duration: .7, ease: 'back.out(1.6)', stagger: .035 }, .6)
    .to('.hero-info', { opacity: 1, x: 0, duration: .8 }, .9)
    .to('.hero-hint', { opacity: 1, duration: .8 }, .9);
}

/* ══════════════════ AMBIENT MOTION ══════════════════ */

function initAmbient() {
  if (REDUCED) return;

  /* marquee ribbons */
  gsap.utils.toArray('.ribbon-track').forEach((t, i) => {
    if (i % 2) gsap.fromTo(t, { xPercent: -50 }, { xPercent: 0, duration: MARQUEE[1], ease: 'none', repeat: -1 });
    else gsap.to(t, { xPercent: -50, duration: MARQUEE[0], ease: 'none', repeat: -1 });
  });

  /* floating garnish */
  gsap.utils.toArray('#hero [data-float]').forEach(im => {
    gsap.to(im, {
      y: '+=' + gsap.utils.random(5, 10),
      rotation: '+=' + gsap.utils.random(-3, 3),
      duration: gsap.utils.random(2.6, 5),
      yoyo: true, repeat: -1, ease: 'sine.inOut',
      delay: gsap.utils.random(0, 1.5),
    });
  });

  /* hint arrows */
  gsap.utils.toArray('.hint-arrow').forEach((a, i) => {
    gsap.to(a, { x: i ? 6 : -6, repeat: -1, yoyo: true, duration: .7, ease: 'sine.inOut' });
  });

  /* mouse parallax — condiments only */
  const props = gsap.utils.toArray('#hero .scatter[data-depth]');
  props.forEach(p => {
    p._qx = gsap.quickTo(p, 'x', { duration: .9, ease: 'power3' });
    p._qy = gsap.quickTo(p, 'y', { duration: .9, ease: 'power3' });
  });
  hero.addEventListener('mousemove', e => {
    if (!entranceDone) return;
    const nx = e.clientX / innerWidth - .5;
    const ny = e.clientY / innerHeight - .5;
    props.forEach(p => {
      const d = parseFloat(p.dataset.depth);
      p._qx(nx * d * innerWidth * .8);
      p._qy(ny * d * innerHeight * .8);
    });
  });
}

/* ══════════════════ SCROLL CHOREOGRAPHY ══════════════════ */

function initScroll() {
  if (REDUCED) return;

  /* hero drifts up as you leave it */
  gsap.to(['.hero-title', '.script-accent'], {
    y: () => -innerHeight * .12,
    ease: 'none',
    scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true, invalidateOnRefresh: true },
  });
  gsap.to('#wheelParallax', {
    yPercent: -12,
    ease: 'none',
    scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
  });

  /* menu header */
  const headTl = gsap.timeline({
    scrollTrigger: { trigger: '.menu-head', start: TRIGGER.head },
  });
  headTl.from('.menu-panel', { y: 70, opacity: 0, scale: .92, duration: 1, ease: 'expo.out' })
    .from('.menu-script', { x: -70, opacity: 0, duration: .7, ease: 'power3.out' }, .25)
    .from('.menu-head h2', { x: 70, opacity: 0, duration: .7, ease: 'power3.out' }, .35)
    .from('.menu-sub', { y: 18, opacity: 0, duration: .6, ease: 'power3.out' }, .5);

  /* menu garnish parallax */
  gsap.utils.toArray('.mprop').forEach(m => {
    const s = parseFloat(m.dataset.speed);
    gsap.fromTo(m, { y: -s * 4 }, {
      y: s * 4, ease: 'none',
      scrollTrigger: { trigger: '#menu', start: 'top bottom', end: 'bottom top', scrub: 1 },
    });
  });

  /* cards: paper+accent from one side, text from the other (triggered) —
     the plate emerges from inside the rectangle tied to scroll (scrubbed) */
  gsap.utils.toArray('.card').forEach(card => {
    const side = card.dataset.side;               /* side the plate pokes out of */
    const sgn = side === 'right' ? 1 : -1;
    const paper = card.querySelector('.card-paper');
    const accent = card.querySelector('.card-accent');
    const clip = card.querySelector('.plate-clip');
    const plate = card.querySelector('.card-plate');
    const bits = card.querySelectorAll('.card-body > *:not(.card-num)');
    const num = card.querySelector('.card-num');

    const tl = gsap.timeline({
      scrollTrigger: { trigger: card, start: TRIGGER.card, invalidateOnRefresh: true },
    });
    tl.from(accent, { x: -sgn * 170, opacity: 0, rotation: -sgn * 4, duration: 1.1, ease: 'expo.out' }, 0)
      .from(paper, { x: -sgn * 150, opacity: 0, rotation: -sgn * 2.5, duration: 1.05, ease: 'expo.out' }, .07)
      .from(num, { scale: .4, opacity: 0, duration: .6, ease: 'back.out(2.2)' }, .15)
      .from(bits, { x: sgn * 70, opacity: 0, stagger: .1, duration: .85, ease: 'expo.out' }, .35);

    /* scrubbed emergence: the dish visibly slides out of the rectangle as you scroll */
    const overhang = () => {
      const cardR = card.getBoundingClientRect();
      const clipR = clip.getBoundingClientRect();
      return side === 'right' ? clipR.right - cardR.right : cardR.left - clipR.left;
    };
    const clipStart = () => {
      const over = overhang();
      const w = clip.getBoundingClientRect().width || 1;
      if (over < 6) return 'inset(-45% -45% -45% -45%)';
      const pct = (over / w) * 100 + 2;
      return side === 'right'
        ? `inset(-45% ${pct}% -45% -45%)`
        : `inset(-45% -45% -45% ${pct}%)`;
    };

    const em = gsap.timeline({
      scrollTrigger: {
        trigger: card, start: EMERGE.start, end: EMERGE.end,
        scrub: EMERGE.scrub, invalidateOnRefresh: true,
      },
    });
    em.fromTo(clip, { clipPath: clipStart, '--sh': 0 }, { clipPath: 'inset(-45% -45% -45% -45%)', '--sh': 1, ease: 'none' }, 0)
      .fromTo(plate,
        { /* stacked mobile layout has no overhang: use a subtle scale reveal instead */
          x: () => overhang() >= 6 ? -sgn * clip.offsetWidth * .7 : 0,
          scale: () => overhang() >= 6 ? .72 : .78,
          rotation: () => overhang() >= 6 ? -sgn * 32 : -sgn * 38 },
        { x: 0, scale: 1, rotation: 0, ease: 'none' }, 0);
  });

  /* ── footer scene ── */
  const rletters = document.querySelectorAll('.reserve-title .l');
  const footTl = gsap.timeline({
    scrollTrigger: { trigger: '#reserve', start: TRIGGER.foot },
  });
  footTl
    .fromTo(rletters, { yPercent: 115 }, { yPercent: 0, duration: .85, stagger: .06, ease: 'expo.out' }, 0)
    .fromTo('.reserve-script', { x: 140, opacity: 0, rotation: 4 },
      { x: 0, opacity: 1, rotation: -4, duration: .9, ease: 'back.out(1.5)' }, .45)
    .fromTo('.rfork', { x: -260, opacity: 0, rotation: -50 },
      { x: 0, opacity: 1, rotation: 0, duration: 1.2, ease: 'expo.out' }, .2)
    .fromTo('.rknife', { x: 260, opacity: 0, rotation: 50 },
      { x: 0, opacity: 1, rotation: 0, duration: 1.2, ease: 'expo.out' }, .3)
    .fromTo('.rscatter', { opacity: 0, scale: .3 },
      { opacity: 1, scale: 1, duration: .6, stagger: .09, ease: 'back.out(2)' }, .55);

  gsap.utils.toArray('#reserve .reserve-grid [data-from]').forEach((el, i) => {
    const sgn = el.dataset.from === 'left' ? -1 : 1;
    gsap.fromTo(el, { x: sgn * 90, opacity: 0 }, {
      x: 0, opacity: 1, duration: .9, ease: 'expo.out', delay: .1 + i * .08,
      scrollTrigger: { trigger: '.reserve-grid', start: 'top 85%' },
    });
  });

  gsap.from('.reserve-foot', {
    opacity: 0, y: 30, duration: .8, ease: 'power3.out',
    scrollTrigger: { trigger: '.reserve-foot', start: 'top 96%' },
  });

  gsap.from('.reserve-end .btn-big', {
    y: 140, rotation: -3, duration: 1, ease: 'expo.out',
    scrollTrigger: { trigger: '.reserve-end', start: 'top 98%' },
  });

  /* opiniones: cada reseña llega desde su borde más cercano */
  const wide = innerWidth > 760;
  gsap.from('#opiniones .op-head', {
    x: () => -innerWidth * .45, rotation: -2, duration: 1.1, ease: 'expo.out',
    scrollTrigger: { trigger: '#opiniones', start: 'top 80%' },
  });
  gsap.utils.toArray('#opiniones .op-list li').forEach((el, i) => {
    gsap.from(el, {
      x: () => innerWidth * (wide ? .5 : (i % 2 ? .6 : -.6)), rotation: (i % 2 ? 2 : -2),
      duration: 1, ease: 'expo.out', delay: i * .09,
      scrollTrigger: { trigger: el, start: 'top 90%' },
    });
  });
  gsap.from('#opiniones .op-map', {
    y: 160, duration: 1, ease: 'expo.out',
    scrollTrigger: { trigger: '#opiniones .op-map', start: 'top 98%' },
  });

  /* pídelo a domicilio: los botones suben desde abajo, uno tras otro */
  gsap.from('#pedir .pedir-btns .btn', {
    y: 120, rotation: (i) => [-4, 0, 4][i % 3], duration: .9, ease: 'expo.out', stagger: .1,
    scrollTrigger: { trigger: '#pedir .pedir-btns', start: 'top 95%' },
  });

  /* watermark drift + CTA pulse */
  gsap.fromTo('.reserve-watermark', { yPercent: 14, rotation: -6 }, {
    yPercent: -14, rotation: 4, ease: 'none',
    scrollTrigger: { trigger: '#reserve', start: 'top bottom', end: 'bottom bottom', scrub: 1 },
  });
  gsap.to('.btn-big', {
    scale: 1.035, duration: 1.4, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: 2,
  });
}

/* ══════════════════ SMOOTH SCROLL (Lenis) ══════════════════ */

function initLenis() {
  if (REDUCED) return;                 /* respect prefers-reduced-motion */
  if (innerWidth <= 760) return;       /* phones keep native touch scrolling */
  if (!window.Lenis) return;           /* CDN failure: silently fall back */

  lenis = new Lenis({ lerp: 0.12, wheelMultiplier: 1.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
  gsap.ticker.lagSmoothing(0);

  /* in-page anchors glide instead of jumping */
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const target = document.querySelector(a.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      const off = (target.classList.contains('c-sec') || target.id === 'pedir') ? -(innerWidth < 761 ? 128 : 140) : 0;
      lenis.scrollTo(target, { offset: off });
    });
  });
}

/* ══════════════════ BOOT ══════════════════ */

buildWheel();
buildCards();
layout();
titleLetters = buildTitle(DISHES[0].name);
splitLetters(document.getElementById('reserveTitle'), 'RESERVA');
gsap.set('.hero-title .l', { yPercent: REDUCED ? 0 : 115 });
if (!REDUCED) setEntranceStates();
else gsap.set('.hero-title', { xPercent: -50, x: 0 });
initWheelInteraction();
initAmbient();
initScroll();
initLenis();
initIntro();

/* decode every image off the critical path while the intro video plays */
document.querySelectorAll('img').forEach(im => {
  im.decoding = 'async';
  if (im.decode) im.decode().catch(() => {});
});

document.fonts.ready.then(() => { fitTitle(); ScrollTrigger.refresh(); });

addEventListener('resize', () => {
  layout();
  fitTitle();
  if (!REDUCED && !outroStarted) setEntranceStates();
  if (introActive && handed && !flightStarted) {
    const r = spriteRect();
    gsap.set(introLogo, { left: r.x, top: r.y, width: r.w });
  } else if (flightStarted && flightTl && flightTl.progress() < 1) {
    flightTl.progress(1);
  }
});

addEventListener('load', () => ScrollTrigger.refresh());
