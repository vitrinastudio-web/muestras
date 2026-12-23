"use strict";
/* Una sola toma de 32 s que avanza con el scroll.
   La cámara se para en cada una de las 8 escenas (pausa) y viaja entre ellas (tramo). */
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

const KEY_T = [0, 5.09, 10.0, 15.125, 20.167, 23.45, 26.54, 31.6];  // segundo de cada escena en el vídeo
const HOLD = 0.7, MOVE = 1;                            // peso en el scroll de cada pausa y cada tramo
const SHEET = 5, RIVER = 2.7;                           // tras el vestuario, el río sube y enseña la tienda
const units = [];                                      // [inicio, fin] de cada pausa en unidades de scroll
let U = 0;
KEY_T.forEach((t, i) => { units.push([U, U + HOLD]); U += HOLD; if (i < KEY_T.length - 1) U += i === SHEET ? RIVER : MOVE; });

/* scroll (0..U) -> segundo del vídeo y escena activa.
   En las pausas la cámara no se congela: sigue avanzando muy despacio (DRIFT) y enlaza
   con el tramo a la misma velocidad. En el vestuario sí se para, para poder tocar las camisetas. */
const LAST = KEY_T.length - 1;
const DRIFT = KEY_T.map((t, i) => (i === 5 ? 0 : 0.22));
/* en 1, 2 y 6 la película une dos tomas: la pausa se queda entera a un lado de la unión */
const tIn = (i) => (i === 0 || i === 1 ? KEY_T[i] : KEY_T[i] - DRIFT[i]);
const tOut = (i) => (i === LAST || i === 2 || i === 6 ? KEY_T[i] : KEY_T[i] + DRIFT[i]);
const river01 = (u) => clamp01((u - units[SHEET][1]) / RIVER);
function timeAt(u) {
  for (let i = 0; i <= LAST; i++) {
    const [a, b] = units[i];
    if (u > b) continue;
    if (u >= a) return { t: lerp(tIn(i), tOut(i), (u - a) / HOLD), s: i };
    if (i - 1 === SHEET) {                               // el cambio de lugar pasa tapado por el río
      const g = river01(u);
      return g < 0.5 ? { t: tOut(SHEET), s: SHEET } : { t: lerp(tIn(i) - 0.8, tIn(i), (g - 0.5) * 2), s: i };
    }
    const p = (u - units[i - 1][1]) / MOVE, p2 = p * p, p3 = p2 * p;
    const t0 = tOut(i - 1), t1 = tIn(i);
    const m0 = ((t0 - tIn(i - 1)) / HOLD) * MOVE, m1 = ((tOut(i) - t1) / HOLD) * MOVE;
    return { t: (2 * p3 - 3 * p2 + 1) * t0 + (p3 - 2 * p2 + p) * m0 + (3 * p2 - 2 * p3) * t1 + (p3 - p2) * m1, s: i - 1 };
  }
  return { t: KEY_T[LAST], s: LAST };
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
const SIDE = new Set([2, 4, 6]);

/* altura del recorrido: 1 unidad = 110 % de pantalla */
function setHeight() { cine.style.height = `${(U * 1.1 + 1) * 100}svh`; }
setHeight();

/* móvil: secuencia de imágenes en canvas, a los 24 fotogramas por segundo del vídeo original.
   Los archivos se guardan comprimidos y solo se tienen descomprimidos los de alrededor
   (WINDOW), para no llenar la memoria del teléfono. Uno de cada 6 queda siempre a mano, en pequeño. */
const SEQ = matchMedia("(pointer: coarse)").matches || matchMedia("(max-aspect-ratio: 4/5)").matches;
const SEQ_FPS = 24, N = 760, AHEAD = 36, BEHIND = 14, COARSE = 6;
const blobs = new Array(N), full = new Map(), small = new Map();
const cv = document.getElementById("seq"), cx = cv.getContext("2d", { alpha: false });
let fpos = 0, ftarget = 0, dir = 1, drawn = "";
function sizeCv() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
  if (w !== cv.width || h !== cv.height) { cv.width = w; cv.height = h; }
  drawn = "";
}
function nearest(i) {                       // el fotograma listo más cercano
  let best = null, bd = 1e9;
  for (const m of [full, small]) for (const [k, im] of m) { const d = Math.abs(k - i); if (d < bd) { bd = d; best = [k, im]; } }
  return best;
}
function paint(im, alpha) {
  const s = Math.max(cv.width / im.width, cv.height / im.height), w = im.width * s, h = im.height * s;
  cx.globalAlpha = alpha; cx.drawImage(im, (cv.width - w) / 2, (cv.height - h) / 2, w, h);
}
/* fundido entre dos fotogramas vecinos: el movimiento sale continuo aunque se baje muy despacio */
function drawFrame(f) {
  const i = Math.floor(f), j = Math.min(N - 1, i + 1), fr = Math.round((f - i) * 24) / 24;
  const A = full.get(i), B = full.get(j);
  if (A && B) {
    const key = i + ":" + fr; if (key === drawn) return;
    paint(A, 1); if (fr > 0 && j !== i) paint(B, fr); drawn = key; return;
  }
  /* deslizamiento muy rápido: fundido entre los pequeños, para que no dé saltos */
  const near = full.get(Math.round(f)), g = Math.min(N - 1, Math.floor(f / COARSE) * COARSE);
  const C = small.get(g), D = small.get(g + COARSE) || C;
  if (!near && C) {
    const q = Math.round(((f - g) / COARSE) * 24) / 24, key = "s" + g + ":" + q; if (key === drawn) return;
    paint(C, 1); if (q > 0) paint(D, Math.min(1, q)); drawn = key; return;
  }
  const n = nearest(Math.round(f)); if (!n) return;
  const key = "n" + n[0] + n[1].width; if (drawn === key) return;
  paint(n[1], 1); drawn = key;
}
let pump = () => {};
if (SEQ) {
  document.body.classList.add("seq-mode");
  film.removeAttribute("src"); film.preload = "none";
  sizeCv(); addEventListener("resize", sizeCv);
  const PACK = 10, url = (p) => `assets/pk/${String(p).padStart(2, "0")}.bin?v=3c`;   // 10 fotogramas por archivo
  const bitmap = async (b, w) => {
    if (self.createImageBitmap) { try { return await createImageBitmap(b, w ? { resizeWidth: w, resizeQuality: "medium" } : undefined); } catch (e) {} }
    const im = new Image(); im.src = URL.createObjectURL(b); await im.decode(); return im;
  };
  const drop = (m, k) => { const im = m.get(k); m.delete(k); if (im.close) im.close(); else URL.revokeObjectURL(im.src); };

  /* descarga: primero lo de alrededor, luego uno de cada 6 de toda la película y después el resto */
  const busy = new Set(), fails = new Map();
  const free = (k) => { const p = Math.floor(k / PACK); return k >= 0 && k < N && !blobs[k] && !busy.has(p) && (fails.get(p) || 0) < 3; };
  const next = () => {
    const c = Math.round(ftarget);
    for (let d = 0; d <= AHEAD; d++) { if (free(c + d * dir)) return c + d * dir; if (d <= BEHIND && free(c - d * dir)) return c - d * dir; }
    for (let k = 0; k < N; k += PACK * 4) if (free(k)) return k;
    for (let d = 0; d < N; d++) { if (free(c + d)) return c + d; if (free(c - d)) return c - d; }
    return -1;
  };
  const worker = async () => {
    for (let i; (i = next()) >= 0;) {
      const p = Math.floor(i / PACK); busy.add(p);
      try {
        const r = await fetch(url(p)); if (!r.ok) throw 0;
        const buf = await r.arrayBuffer(), len = new Uint32Array(buf, 0, PACK);
        for (let q = 0, at = PACK * 4; q < PACK; at += len[q++]) {
          const k = p * PACK + q, b = new Blob([new Uint8Array(buf, at, len[q])], { type: "image/webp" });
          blobs[k] = b; if (k % COARSE === 0) small.set(k, await bitmap(b, 300));
        }
        pump();
      } catch (e) { fails.set(p, (fails.get(p) || 0) + 1); await new Promise((r) => setTimeout(r, 400)); }
      busy.delete(p);
    }
  };
  for (let w = 0; w < 5; w++) worker();

  /* descompresión fuera del hilo principal, solo de la ventana */
  const dec = new Set();
  const inside = (k, m = 0) => { const d = (k - ftarget) * dir; return (d >= -BEHIND - m && d <= AHEAD + m) || Math.abs(k - fpos) <= 3; };
  pump = () => {
    for (const k of [...full.keys()]) if (!inside(k, 6)) drop(full, k);
    const f = Math.floor(fpos), c = Math.round(ftarget), order = [f, f + 1];
    for (let d = 0; d <= AHEAD; d++) { order.push(c + d * dir); if (d <= BEHIND) order.push(c - d * dir); }
    for (const k of order) {
      if (dec.size >= 4) return;
      if (k < 0 || k >= N || !blobs[k] || full.has(k) || dec.has(k)) continue;
      dec.add(k);
      bitmap(blobs[k]).then((im) => { full.set(k, im); if (!inside(k, 6)) drop(full, k); }, () => {}).then(() => { dec.delete(k); pump(); });
    }
  };
} else {
  film.src = "assets/film.mp4?v=3c";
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

const river = document.getElementById("river"), rack = [...river.querySelectorAll(".rack li")];
let riverOn = false, ink = false;
let prev = 0, dotOn = -1;
/* suavizado según el tiempo real: igual de fluido a 60 que a 120 imágenes por segundo */
const follow = (cur, goal, dt, tau) => cur + (goal - cur) * (1 - Math.exp(-dt / tau));
function tick(now) {
  const dt = Math.min(64, now - prev || 16); prev = now;
  const P = clamp01((SCROLL - top0) / len);
  nav.classList.toggle("solid", SCROLL > top0 + len);
  if (SCROLL <= top0 + cine.offsetHeight) {
    const st = timeAt(P * U);
    bar.style.transform = `scaleX(${P.toFixed(4)})`;
    if (dotOn !== st.s) { dotOn = st.s; dots.forEach((d, i) => d.classList.toggle("on", i === st.s)); }
    const near = caps.find((c) => SIDE.has(c.s) && !(SEQ && (c.s === 2 || c.s === 4)) && c.el.classList.contains("live"));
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
      const sig = o.toFixed(3) + y.toFixed(1); if (c.sig === sig) continue; c.sig = sig;   // no tocar lo que no cambia
      c.el.style.opacity = o.toFixed(3);
      c.el.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`;
      c.el.style.visibility = o < 0.01 ? "hidden" : "visible";
      c.el.classList.toggle("live", o > 0.6);
    }

    /* el río: sube, se queda con la tienda y sigue hacia arriba */
    const g = river01(P * U), on = g > 0 && g < 1;
    if (on || riverOn) {
      const up = ease(clamp01(g / 0.3)), out = ease(clamp01((g - 0.7) / 0.3)), y = on ? 122 * (1 - up) - 122 * out : 122;
      river.style.visibility = on ? "visible" : "hidden";
      river.style.transform = `translate3d(0,${y.toFixed(2)}%,0)`;
      rack.forEach((li, i) => { li.style.transform = `translate3d(0,${((1 - up) * (14 + i * 16) - out * (6 + i * 7) + [4, -4, 3][i] * (SEQ ? 0 : 1)).toFixed(2)}vh,0)`; });
      riverOn = on; ink = on && y < 4 && y > -95;
      nav.classList.toggle("ink", ink);
    }

    if (SEQ) {
      const t = Math.min(N - 1, st.t * SEQ_FPS);
      if (Math.abs(t - ftarget) > 0.01) dir = t > ftarget ? 1 : -1;
      const moved = Math.round(t) !== Math.round(ftarget) || Math.floor(fpos) !== tick.f; ftarget = t; tick.f = Math.floor(fpos);
      if (Math.abs(t - fpos) > 200 || (Math.abs(t - fpos) > 30 && riverOn)) fpos = t;
      if (moved) pump();
      fpos = Math.abs(t - fpos) < 0.02 ? t : follow(fpos, t, dt, 85);
      drawFrame(Math.min(N - 1, Math.max(0, fpos)));
    } else if (dur && !REDUCED) {
      const target = Math.min(st.t, dur - 0.05);
      if (riverOn && Math.abs(target - vpos) > 1) vpos = target;
      const d = target - vpos;
      if (Math.abs(d) > 0.004) vpos = Math.abs(d) < 0.04 ? target : follow(vpos, target, dt, 75);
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

/* camisetas: se tocan en la propia escena y la cámara se acerca a la elegida */
const KITS = { 1: "Celeste y blanca", 2: "Negra", 3: "Azul" };
const SHIRT = { 1: [641, 581], 2: [956, 581], 3: [1279, 581] }, SW = 278, SH = 367;   // en el fotograma 1920x1080
const MOB = { W: 1040, cx: 960, ay: 0.30, FW: 600, FH: 1300 };                       // encuadre del móvil en el vestuario
const zoom = document.getElementById("zoom"), zImg = document.getElementById("zoomImg");
const zName = document.getElementById("zoomName"), zBuy = document.getElementById("zoomBuy");
const shop = cine.querySelector(".shop"), kitBtns = [...cine.querySelectorAll("[data-kit]")];
const spots = document.getElementById("spots"), spotEls = [...spots.querySelectorAll(".spot")];
const vz = document.getElementById("vz"), vzImg = document.getElementById("vzImg");
const stage = cine.querySelector(".stage");
let kit = 0;

/* dónde cae el fotograma completo (1920x1080) en la pantalla */
function frameRect() {
  const W = stage.clientWidth, H = stage.clientHeight;
  if (!SEQ) { const k = Math.max(W / 1920, H / 1080); return { x: (W - 1920 * k) / 2, y: (H - 1080 * k) / 2, k }; }
  const s1 = MOB.FW / MOB.W, x0 = MOB.cx - MOB.W / 2, h = Math.round(1080 * s1), y0 = Math.round((MOB.FH - h) * MOB.ay);
  const k2 = Math.max(W / MOB.FW, H / MOB.FH), ox = (W - MOB.FW * k2) / 2, oy = (H - MOB.FH * k2) / 2;
  return { x: ox - x0 * s1 * k2, y: oy + y0 * k2, k: s1 * k2 };
}
function placeSpots() {
  const r = frameRect();
  spotEls.forEach((b) => {
    const [cx, cy] = SHIRT[b.dataset.kit];
    b.style.left = `${r.x + (cx - SW / 2) * r.k}px`; b.style.top = `${r.y + (cy - SH / 2) * r.k}px`;
    b.style.width = `${SW * r.k}px`; b.style.height = `${SH * r.k}px`;
  });
}
function aim(n) {
  const r = frameRect(), W = stage.clientWidth, H = stage.clientHeight, mob = W < 821;
  Object.assign(vzImg.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${1920 * r.k}px`, height: `${1080 * r.k}px` });
  if (!n) { vzImg.style.transform = "none"; return; }
  const [cx, cy] = SHIRT[n];
  const Z = Math.min(4, ((mob ? 0.44 : 0.74) * H) / (SH * r.k));
  const tx = (mob ? 0.5 : 0.34) * W, ty = (mob ? 0.36 : 0.5) * H;
  vzImg.style.transform = `translate(${tx - r.x - Z * cx * r.k}px,${ty - r.y - Z * cy * r.k}px) scale(${Z})`;
}
function closeZoom() {
  if (!kit) return; kit = 0;
  zoom.classList.remove("on"); shop.classList.remove("zoomed"); stage.classList.remove("kit-on");
  kitBtns.forEach((b) => b.setAttribute("aria-pressed", "false"));
  aim(0); setTimeout(() => { if (!kit) vz.classList.remove("on"); }, 700);
}
function openKit(n) {
  const first = !kit; kit = n;
  zImg.src = `assets/foto/camiseta-${n}.webp`; zImg.alt = `Camiseta 2026 ${KITS[n].toLowerCase()}`; zName.textContent = KITS[n];
  kitBtns.forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.kit === n)));
  zoom.classList.add("on"); shop.classList.add("zoomed"); stage.classList.add("kit-on");
  if (first) { aim(0); vz.classList.add("on"); requestAnimationFrame(() => requestAnimationFrame(() => aim(n))); } else aim(n);
}
kitBtns.forEach((b) => b.addEventListener("click", () => { const n = +b.dataset.kit; if (kit === n) closeZoom(); else openKit(n); }));
zoom.querySelector(".x").addEventListener("click", closeZoom);
addEventListener("keydown", (e) => { if (e.key === "Escape") closeZoom(); });
addEventListener("resize", () => { placeSpots(); if (kit) aim(kit); });
placeSpots();
new MutationObserver(() => spots.classList.toggle("on", shop.classList.contains("live")))
  .observe(shop, { attributes: true, attributeFilter: ["class"] });
