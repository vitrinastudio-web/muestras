"use strict";
/* Probador de valla: el logo se dibuja en perspectiva sobre la valla, todo en el navegador. */
const cv = document.getElementById("vall"), cx = cv.getContext("2d");
const bgImg = new Image(); bgImg.src = "assets/valla.webp";
/* esquinas de la valla en la foto (1220x630): arriba-izq, arriba-der, abajo-der, abajo-izq */
const Q = [[122, 242], [1220, 350], [1220, 625], [122, 280]];
const TW = 2400, TH = 240, tex = document.createElement("canvas"); tex.width = TW; tex.height = TH;
const tx = tex.getContext("2d");
let logo = null, bg = "#7cc4ef", mono = false;

/* cuadrado unidad -> cuadrilátero (homografía) */
function homography(q) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2;
  const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / den, h = (dx1 * sy - sx * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, c = x0;
  const d = y1 - y0 + g * y1, e = y3 - y0 + h * y3, f = y0;
  return (u, v) => { const w = g * u + h * v + 1; return [(a * u + b * v + c) / w, (d * u + e * v + f) / w]; };
}
const H = homography(Q);

function drawTexture() {
  tx.fillStyle = bg; tx.fillRect(0, 0, TW, TH);
  const step = 600, mh = TH * 0.62;
  for (let x = 0; x < TW; x += step) {
    if (logo) {
      const r = Math.min(mh / logo.height, (step * 0.78) / logo.width);
      const w = logo.width * r, h = logo.height * r;
      tx.save();
      if (mono) tx.filter = "brightness(0) invert(1)";
      tx.drawImage(logo, x + (step - w) / 2, (TH - h) / 2, w, h);
      tx.restore();
    } else {
      tx.fillStyle = bg === "#f4f8fc" ? "#0b1e33" : "#f4f8fc";
      tx.font = `900 ${Math.round(TH * 0.5)}px BS, Impact, sans-serif`;
      tx.textAlign = "center"; tx.textBaseline = "middle";
      tx.fillText("TU MARCA", x + step / 2, TH / 2 + 4);
    }
  }
  /* puntos de LED */
  tx.fillStyle = "rgba(0,0,0,.16)";
  for (let y = 2; y < TH; y += 6) for (let x = 2; x < TW; x += 6) tx.fillRect(x, y, 2, 2);
}

/* dibuja un triángulo de la textura con una transformación afín */
function tri(s0, s1, s2, d0, d1, d2) {
  cx.save(); cx.beginPath();
  cx.moveTo(d0[0], d0[1]); cx.lineTo(d1[0], d1[1]); cx.lineTo(d2[0], d2[1]); cx.closePath();
  cx.clip();
  const den = s0[0] * (s1[1] - s2[1]) + s1[0] * (s2[1] - s0[1]) + s2[0] * (s0[1] - s1[1]);
  const a = (d0[0] * (s1[1] - s2[1]) + d1[0] * (s2[1] - s0[1]) + d2[0] * (s0[1] - s1[1])) / den;
  const b = (d0[1] * (s1[1] - s2[1]) + d1[1] * (s2[1] - s0[1]) + d2[1] * (s0[1] - s1[1])) / den;
  const c = (d0[0] * (s2[0] - s1[0]) + d1[0] * (s0[0] - s2[0]) + d2[0] * (s1[0] - s0[0])) / den;
  const d = (d0[1] * (s2[0] - s1[0]) + d1[1] * (s0[0] - s2[0]) + d2[1] * (s1[0] - s0[0])) / den;
  const e = (d0[0] * (s1[0] * s2[1] - s2[0] * s1[1]) + d1[0] * (s2[0] * s0[1] - s0[0] * s2[1]) + d2[0] * (s0[0] * s1[1] - s1[0] * s0[1])) / den;
  const f = (d0[1] * (s1[0] * s2[1] - s2[0] * s1[1]) + d1[1] * (s2[0] * s0[1] - s0[0] * s2[1]) + d2[1] * (s0[0] * s1[1] - s1[0] * s0[1])) / den;
  cx.setTransform(a, b, c, d, e, f);
  cx.drawImage(tex, 0, 0);
  cx.restore();
}

function render() {
  if (!bgImg.complete) return;
  drawTexture();
  cx.setTransform(1, 0, 0, 1, 0, 0);
  cx.drawImage(bgImg, 0, 0, cv.width, cv.height);
  const NX = 40, NY = 4, pad = 0.6;
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
    const u0 = i / NX, u1 = (i + 1) / NX, v0 = j / NY, v1 = (j + 1) / NY;
    const s = [[u0 * TW, v0 * TH], [u1 * TW, v0 * TH], [u1 * TW, v1 * TH], [u0 * TW, v1 * TH]];
    const g = (u, v) => H(u, v);
    const d = [g(u0, v0), g(u1, v0), g(u1, v1), g(u0, v1)].map(([x, y], k) => [x + (k === 1 || k === 2 ? pad : -pad), y + (k >= 2 ? pad : -pad)]);
    tri(s[0], s[1], s[2], d[0], d[1], d[2]);
    tri(s[0], s[2], s[3], d[0], d[2], d[3]);
  }
  /* brillo suave para que la valla no quede plana */
  cx.setTransform(1, 0, 0, 1, 0, 0);
  const gr = cx.createLinearGradient(0, 240, 0, 630);
  gr.addColorStop(0, "rgba(255,255,255,.06)"); gr.addColorStop(1, "rgba(0,0,0,.12)");
  cx.save(); cx.beginPath(); Q.forEach(([x, y], i) => (i ? cx.lineTo(x, y) : cx.moveTo(x, y))); cx.closePath(); cx.clip();
  cx.fillStyle = gr; cx.fillRect(0, 0, cv.width, cv.height); cx.restore();
}
bgImg.onload = render;
document.fonts && document.fonts.load("900 40px BS").then(render, render);

const msg = document.getElementById("msg");
document.getElementById("logo").addEventListener("change", (e) => {
  const f = e.target.files && e.target.files[0]; if (!f) return;
  const url = URL.createObjectURL(f), im = new Image();
  im.onload = () => { logo = im; render(); msg.textContent = `Listo: «${f.name}» en la valla. No ha salido de tu dispositivo.`; };
  im.onerror = () => { msg.textContent = "No se pudo leer esa imagen. Prueba con un PNG o un JPG."; };
  im.src = url;
});
document.querySelectorAll('input[name="bg"]').forEach((r) => r.addEventListener("change", () => { bg = r.value; render(); }));
document.getElementById("mono").addEventListener("change", (e) => { mono = e.target.checked; render(); });
document.getElementById("dl").addEventListener("click", () => {
  const a = document.createElement("a"); a.download = "mi-marca-en-la-valla-del-city.png"; a.href = cv.toDataURL("image/png"); a.click();
});

/* mensaje al club: se prepara aquí y se abre el chat oficial; no se envía nada desde la web */
const form = document.getElementById("pform"), out = document.getElementById("out"), outTxt = document.getElementById("outTxt");
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(form), esp = fd.getAll("esp");
  let t = `Hola, soy ${fd.get("nombre").trim()}, de ${fd.get("empresa").trim()}. Nos interesa patrocinar al Guayaquil City`;
  t += esp.length ? `: ${esp.length > 1 ? esp.slice(0, -1).join(", ") + " y " + esp.at(-1) : esp[0]}.` : ".";
  const x = (fd.get("extra") || "").trim(); if (x) t += ` ${x}`;
  t += " ¿Con quién podemos hablar?";
  outTxt.value = t; out.hidden = false;
  try { await navigator.clipboard.writeText(t); } catch (err) { outTxt.select(); }
  window.open("https://ig.me/m/guayaquilcityfc", "_blank", "noopener");
});
