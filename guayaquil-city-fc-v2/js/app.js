"use strict";
/* Película por scroll (motor tomado de la plantilla Bordeaux de WebLoved):
   cabezal suavizado, un salto por fotograma a 24 fps. */
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v, a, b) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

let VH = innerHeight, SCROLL = scrollY;
addEventListener("scroll", () => { SCROLL = scrollY; }, { passive: true });
addEventListener("resize", () => { VH = innerHeight; layout(); });

const nav = document.getElementById("nav");
const cine = document.getElementById("cine");
const film = document.getElementById("film");
const bar = cine.querySelector(".progress i");
const caps = [
  { el: cine.querySelector(".cap-1"), a: -1, b: 0.13 },
  { el: cine.querySelector(".cap-2"), a: 0.24, b: 0.42 },
  { el: cine.querySelector(".cap-3"), a: 0.52, b: 0.72 },
  { el: cine.querySelector(".cap-4"), a: 0.86, b: 9 },
];

/* móvil: secuencia de imágenes en un canvas (los móviles no saltan bien dentro de un vídeo) */
const SEQ = matchMedia("(pointer: coarse)").matches || matchMedia("(max-aspect-ratio: 4/5)").matches;
const N = 180, frames = new Array(N);
const cv = document.getElementById("seq"), cx = cv.getContext("2d");
let fpos = 0, drawn = -1;
function sizeCv() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr); drawn = -1;
}
function drawFrame(i) {
  let k = i; while (k > 0 && !(frames[k] && frames[k].complete && frames[k].naturalWidth)) k--;
  const im = frames[k]; if (!im || !im.naturalWidth || k === drawn) return;
  const s = Math.max(cv.width / im.naturalWidth, cv.height / im.naturalHeight);
  const w = im.naturalWidth * s, h = im.naturalHeight * s;
  cx.drawImage(im, (cv.width - w) / 2, (cv.height - h) / 2, w, h); drawn = k;
}
if (SEQ) {
  document.body.classList.add("seq-mode");
  film.removeAttribute("src"); film.preload = "none";
  sizeCv(); addEventListener("resize", sizeCv);
  const load = (i) => new Promise((r) => { const im = new Image(); im.decoding = "async"; im.onload = im.onerror = () => { drawn = -1; r(); }; im.src = `assets/seq/${String(i).padStart(3, "0")}.webp`; frames[i] = im; });
  (async () => {
    await load(0);
    for (let step of [16, 8, 4, 2, 1]) {             // primero fotogramas repartidos, luego el resto
      const todo = []; for (let i = 0; i < N; i += step) if (!frames[i]) todo.push(i);
      for (let j = 0; j < todo.length; j += 6) await Promise.all(todo.slice(j, j + 6).map(load));
    }
  })();
} else {
  film.src = "assets/film.mp4";
}

let top0 = 0, len = 1, dur = 0;
function layout() {
  top0 = cine.getBoundingClientRect().top + SCROLL;
  len = Math.max(1, cine.offsetHeight - VH);
}
layout();

film.addEventListener("loadedmetadata", () => {
  dur = film.duration;
  film.pause();
  try { film.currentTime = 0.001; } catch (e) {}
});
if (film.readyState >= 1) film.dispatchEvent(new Event("loadedmetadata"));

const FPS = 24;
let vpos = 0, lastFrame = -1, lastSeek = 0;
function seek(t) { if (film.fastSeek) film.fastSeek(t); else film.currentTime = t; }

function tick(now) {
  nav.classList.toggle("solid", SCROLL > top0 + len + VH * 0.2);
  const off = SCROLL > top0 + cine.offsetHeight;
  if (!off) {
    const P = clamp01((SCROLL - top0) / len);
    bar.style.transform = `scaleX(${P.toFixed(4)})`;
    for (const c of caps) {
      const o = Math.min(c.a < 0 ? 1 : smooth(P, c.a, c.a + 0.05), 1 - smooth(P, c.b - 0.05, c.b));
      const y = c.a < 0 ? lerp(0, -60, smooth(P, 0, c.b)) : lerp(40, -40, smooth(P, c.a, Math.min(c.b, 1)));
      c.el.style.opacity = o.toFixed(3);
      c.el.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`;
    }
    if (SEQ) {
      const t = P * (N - 1);
      fpos = Math.abs(t - fpos) < 0.05 ? t : fpos + (t - fpos) * 0.25;
      drawFrame(Math.round(fpos));
    } else if (dur && !REDUCED) {
      const target = P * (dur - 0.05);
      const d = target - vpos;
      if (Math.abs(d) > 0.004) vpos = Math.abs(d) < 0.04 ? target : vpos + d * 0.22;
      const fr = Math.floor(vpos * FPS);
      if (fr !== lastFrame && !film.seeking) { seek((fr + 0.5) / FPS); lastFrame = fr; lastSeek = now; }
      else if (fr === lastFrame && !film.seeking && now - lastSeek > 400 &&
               Math.abs(film.currentTime * FPS - (fr + 0.5)) > 1.5) { seek((fr + 0.5) / FPS); lastSeek = now; }
    }
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

/* aparición de bloques */
const io = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
}), { rootMargin: "0px 0px -12% 0px" });
document.querySelectorAll(".sec .kick, .sec .title, .vs, .fixture, .count, .shirt, .split p, .row, .phone, .stats div, .logos, #foot .end")
  .forEach((el) => { el.classList.add("reveal"); io.observe(el); });

/* cuenta atrás al partido de ida (mié 24-feb-2027 19:30, Guayaquil UTC-5) */
const KO = Date.UTC(2027, 1, 25, 0, 30);
const cnt = document.getElementById("count");
function count() {
  let s = Math.max(0, Math.floor((KO - Date.now()) / 1000));
  const d = Math.floor(s / 86400); s -= d * 86400;
  const h = Math.floor(s / 3600); s -= h * 3600;
  const m = Math.floor(s / 60);
  cnt.querySelector('[data-u="d"]').textContent = String(d).padStart(2, "0");
  cnt.querySelector('[data-u="h"]').textContent = String(h).padStart(2, "0");
  cnt.querySelector('[data-u="m"]').textContent = String(m).padStart(2, "0");
}
count(); setInterval(count, 30000);
