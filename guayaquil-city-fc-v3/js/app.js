"use strict";
/* Una sola toma de 40 s que avanza con el scroll.
   La cámara se para en cada una de las 9 escenas (pausa) y viaja entre ellas (tramo). */
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

const KEY_T = [0, 5, 10, 15, 20, 25, 30, 35, 40.29];  // segundo de cada escena en el vídeo
const HOLD = 0.7, MOVE = 1;                            // peso en el scroll de cada pausa y cada tramo
const units = [];                                      // [inicio, fin] de cada pausa en unidades de scroll
let U = 0;
KEY_T.forEach((t, i) => { units.push([U, U + HOLD]); U += HOLD; if (i < KEY_T.length - 1) U += MOVE; });

/* scroll (0..U) -> segundo del vídeo y escena activa */
function timeAt(u) {
  for (let i = 0; i < units.length; i++) {
    const [a, b] = units[i];
    if (u <= b) {
      if (u >= a) return { t: KEY_T[i], s: i, k: (u - a) / HOLD, move: false };
      const p = ease((u - units[i - 1][1]) / MOVE);
      return { t: lerp(KEY_T[i - 1], KEY_T[i], p), s: i - 1, p, move: true };
    }
  }
  return { t: KEY_T[KEY_T.length - 1], s: KEY_T.length - 1, k: 1, move: false };
}

let VH = innerHeight, SCROLL = scrollY;
addEventListener("scroll", () => { SCROLL = scrollY; }, { passive: true });

const nav = document.getElementById("nav");
const cine = document.getElementById("cine");
const film = document.getElementById("film");
const bar = cine.querySelector(".progress i");
const dots = [...cine.querySelectorAll(".dots li")];
const caps = [...cine.querySelectorAll(".cap")].map((el) => ({ el, s: +el.dataset.s }));
const side = cine.querySelector(".side");
const SIDE = new Set([4, 6, 7]);

/* altura del recorrido: 1 unidad = 110 % de pantalla */
function setHeight() { cine.style.height = `${(U * 1.1 + 1) * 100}svh`; }
setHeight();

/* móvil: secuencia de imágenes en canvas (20 por segundo, con fundido entre vecinos) */
const SEQ = matchMedia("(pointer: coarse)").matches || matchMedia("(max-aspect-ratio: 4/5)").matches;
const SEQ_FPS = 20, N = 807, frames = new Array(N);
const cv = document.getElementById("seq"), cx = cv.getContext("2d");
let fpos = 0, drawn = "";
const ok = (k) => k >= 0 && k < N && frames[k] && frames[k].complete && frames[k].naturalWidth;
function sizeCv() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr); drawn = "";
}
function nearest(i) {                       // el fotograma cargado más cercano
  for (let d = 0; d < N; d++) { if (ok(i - d)) return i - d; if (ok(i + d)) return i + d; }
  return -1;
}
function paint(im, alpha) {
  const s = Math.max(cv.width / im.naturalWidth, cv.height / im.naturalHeight);
  const w = im.naturalWidth * s, h = im.naturalHeight * s;
  cx.globalAlpha = alpha; cx.drawImage(im, (cv.width - w) / 2, (cv.height - h) / 2, w, h); cx.globalAlpha = 1;
}
/* fundido entre dos fotogramas vecinos: el movimiento sale continuo aunque haya 10 por segundo */
function drawFrame(f) {
  const i = Math.floor(f), j = Math.min(N - 1, i + 1), fr = Math.round((f - i) * 12) / 12;
  if (ok(i) && ok(j)) {
    const key = i + ":" + fr; if (key === drawn) return;
    paint(frames[i], 1); if (fr > 0 && j !== i) paint(frames[j], fr); drawn = key; return;
  }
  const k = nearest(Math.round(f)); if (k < 0 || drawn === "n" + k) return;
  paint(frames[k], 1); drawn = "n" + k;
}
if (SEQ) {
  document.body.classList.add("seq-mode");
  film.removeAttribute("src"); film.preload = "none";
  sizeCv(); addEventListener("resize", sizeCv);
  /* carga primero los fotogramas cerca de donde está el usuario, sobre todo los de delante */
  const busy = new Set();
  const pick = () => {
    const c = Math.round(fpos);
    for (let d = 0; d < N; d++) {
      for (const k of [c + d, c - (d >> 1)]) if (k >= 0 && k < N && !frames[k] && !busy.has(k)) return k;
    }
    return -1;
  };
  const worker = async () => {
    for (;;) {
      const i = pick(); if (i < 0) return; busy.add(i);
      const im = new Image(); im.decoding = "async"; im.src = `assets/seq/${String(i).padStart(3, "0")}.webp`;
      try { await im.decode(); frames[i] = im; } catch (e) { frames[i] = im; }  // decodificada fuera del hilo principal
      busy.delete(i); drawn = "";
    }
  };
  for (let w = 0; w < 6; w++) worker();
} else {
  film.src = "assets/film.mp4";
}

let top0 = 0, len = 1, dur = 0;
function layout() {
  VH = innerHeight;
  top0 = cine.getBoundingClientRect().top + scrollY;
  len = Math.max(1, cine.offsetHeight - VH);
}
layout();
addEventListener("resize", layout);
addEventListener("load", layout);

film.addEventListener("loadedmetadata", () => {
  dur = film.duration; film.pause();
  try { film.currentTime = 0.001; } catch (e) {}
});
if (film.readyState >= 1) film.dispatchEvent(new Event("loadedmetadata"));

/* ir a una escena desde el menú */
function goTo(i) {
  const u = (units[i][0] + units[i][1]) / 2;
  scrollTo({ top: top0 + (u / U) * len, behavior: REDUCED ? "auto" : "smooth" });
}
document.querySelectorAll("[data-go]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); goTo(+a.dataset.go); }));
dots.forEach((d, i) => d.addEventListener("click", () => goTo(i)));

const FPS = 24;
let vpos = 0, lastFrame = -1, lastSeek = 0;
function seek(t) { if (film.fastSeek) film.fastSeek(t); else film.currentTime = t; }

function tick(now) {
  const P = clamp01((SCROLL - top0) / len);
  nav.classList.toggle("solid", SCROLL > top0 + len);
  if (SCROLL <= top0 + cine.offsetHeight) {
    const st = timeAt(P * U);
    bar.style.transform = `scaleX(${P.toFixed(4)})`;
    dots.forEach((d, i) => d.classList.toggle("on", i === st.s));
    const near = caps.find((c) => SIDE.has(c.s) && c.el.classList.contains("live"));
    side.classList.toggle("on", !!near);
    if (st.s !== 5 && zoom.classList.contains("on")) closeZoom();

    /* textos: entran al llegar a la pausa y salen al irse */
    for (const c of caps) {
      const [a, b] = units[c.s];
      const u = P * U;
      const inA = c.s === 0 ? -1 : a - 0.32, inB = c.s === 0 ? -0.5 : a + 0.08;
      const outA = c.s === units.length - 1 ? 99 : b + 0.02, outB = outA + 0.3;
      const o = Math.min(ease(clamp01((u - inA) / (inB - inA))), 1 - ease(clamp01((u - outA) / (outB - outA))));
      const y = u < a ? lerp(46, 0, ease(clamp01((u - inA) / (inB - inA)))) : lerp(0, -46, ease(clamp01((u - outA) / (outB - outA))));
      c.el.style.opacity = o.toFixed(3);
      c.el.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`;
      c.el.style.visibility = o < 0.01 ? "hidden" : "visible";
      c.el.classList.toggle("live", o > 0.6);
    }

    if (SEQ) {
      const t = st.t * SEQ_FPS;
      fpos = Math.abs(t - fpos) < 0.02 ? t : fpos + (t - fpos) * 0.18;
      drawFrame(Math.min(N - 1, Math.max(0, fpos)));
    } else if (dur && !REDUCED) {
      const target = Math.min(st.t, dur - 0.05);
      const d = target - vpos;
      if (Math.abs(d) > 0.004) vpos = Math.abs(d) < 0.04 ? target : vpos + d * 0.2;
      const fr = Math.floor(vpos * FPS);
      if (fr !== lastFrame && !film.seeking) { seek((fr + 0.5) / FPS); lastFrame = fr; lastSeek = now; }
      else if (fr === lastFrame && !film.seeking && now - lastSeek > 400 &&
               Math.abs(film.currentTime * FPS - (fr + 0.5)) > 1.5) { seek((fr + 0.5) / FPS); lastSeek = now; }
    }
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

/* aforo que cuenta hasta 10.152 al llegar a la hinchada */
const num = cine.querySelector(".num");
let counted = false;
new MutationObserver(() => {
  if (counted || !num.closest(".cap").classList.contains("live")) return;
  counted = true;
  const goal = +num.dataset.n, t0 = performance.now();
  const step = (t) => { const k = ease(clamp01((t - t0) / 1400)); num.textContent = Math.round(goal * k).toLocaleString("es-EC"); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}).observe(num.closest(".cap"), { attributes: true, attributeFilter: ["class"] });

/* cuenta atrás al partido de ida (mié 24-feb-2027 19:30, Guayaquil UTC-5) */
const KO = Date.UTC(2027, 1, 25, 0, 30);
const cnt = document.getElementById("count");
function count() {
  let s = Math.max(0, Math.floor((KO - Date.now()) / 1000));
  const d = Math.floor(s / 86400); s -= d * 86400;
  const h = Math.floor(s / 3600); s -= h * 3600;
  const m = Math.floor(s / 60); s -= m * 60;
  const set = (u, v) => { cnt.querySelector(`[data-u="${u}"]`).textContent = String(v).padStart(2, "0"); };
  set("d", d); set("h", h); set("m", m); set("s", s);
}
count(); setInterval(count, 1000);

/* camisetas: zoom a la elegida */
const zoom = document.getElementById("zoom"), zImg = document.getElementById("zoomImg");
const shop = cine.querySelector(".shop"), kitBtns = [...shop.querySelectorAll("[data-kit]")];
function closeZoom() { zoom.classList.remove("on"); shop.classList.remove("zoomed"); kitBtns.forEach((b) => b.setAttribute("aria-pressed", "false")); }
kitBtns.forEach((b) => b.addEventListener("click", () => {
  const on = b.getAttribute("aria-pressed") === "true";
  closeZoom(); if (on) return;
  zImg.src = `assets/foto/camiseta-${b.dataset.kit}.webp`; zImg.alt = `Camiseta 2026 ${b.textContent.toLowerCase()}`;
  b.setAttribute("aria-pressed", "true"); zoom.classList.add("on"); shop.classList.add("zoomed");
}));
zoom.querySelector(".x").addEventListener("click", closeZoom);
addEventListener("keydown", (e) => { if (e.key === "Escape") closeZoom(); });
