/* La Rollería v3 · el rollo de canela en 3D (Three.js 0.170, procedural, sin modelos descargados).
   - crearRollo(THREE): masa en espiral de Arquímedes (sección superelíptica, miga con ruido),
     relleno de canela, glaseado brillante (clearcoat) en cordones que gotean y coberturas.
   - Modo página: un canvas fijo (#escena3d) lleva el rollo entre anclas [data-ancla] al hacer scroll
     y cambia la cobertura con el evento "cobertura" (detail = clasico|nutella|pistacho|frutos|doom|sin).
   - Modo render (fuente/render.html): se usa para sacar la secuencia del hero y los pósters. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/* ---------- ruido ---------- */
const fr = (v) => v - Math.floor(v);
const h3 = (x, y, z) => fr(Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453);
const sm = (t) => t * t * (3 - 2 * t);
function vn(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const fx = sm(x - xi), fy = sm(y - yi), fz = sm(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => h3(xi + i, yi + j, zi + k);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), fx), l(c(0, 1, 0), c(1, 1, 0), fx), fy),
    l(l(c(0, 0, 1), c(1, 0, 1), fx), l(c(0, 1, 1), c(1, 1, 1), fx), fy), fz);
}
const fbm = (x, y, z) => vn(x, y, z) * .55 + vn(x * 2.1, y * 2.1, z * 2.1) * .28 + vn(x * 4.3, y * 4.3, z * 4.3) * .17;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---------- medidas ---------- */
const P = 0.33, VUELTAS = 3.3, ALTO = 0.95;
const A0 = P * 0.55, TMAX = VUELTAS * Math.PI * 2;
export const RADIO = A0 + P * VUELTAS + P * 0.5;
const alturaTope = (rho) => ALTO / 2 + ALTO * 0.11 * Math.pow(1 - Math.min(1, rho / RADIO), 1.4);

/* ---------- masa en espiral ---------- */
function geoMasa(frac = 1, seg = 820, sec = 24) {
  const n = 3.2;
  const tEnd = Math.max(0.02, frac) * TMAX;
  const pos = new Float32Array((seg + 1) * (sec + 1) * 3), col = new Float32Array(pos.length), uv = new Float32Array((seg + 1) * (sec + 1) * 2);
  const cMiga = new THREE.Color('#ecc47c'), cDorado = new THREE.Color('#c47c32'), cTostado = new THREE.Color('#cf9247');
  const cCanela = new THREE.Color('#55210b'), cBase = new THREE.Color('#a8622b'), cCorteza = new THREE.Color('#b0642a'), c = new THREE.Color();
  const outerFrom = TMAX - Math.PI * 2;
  let k = 0, q = 0;
  for (let i = 0; i <= seg; i++) {
    const th = (i / seg) * tEnd;
    const rFull = A0 + (P * th) / (Math.PI * 2);
    // extremos redondeados (tapa elipsoidal) en la punta interior y en la cola
    const capA = 0.5, capB = Math.min(0.16, tEnd * 0.3);
    const xa = Math.max(0, 1 - th / capA), xb = Math.max(0, 1 - (tEnd - th) / capB);
    const f = Math.max(0.03, Math.sqrt(Math.max(0, 1 - Math.max(xa, xb) ** 2)));
    const finCola = smooth(tEnd - 2.2, tEnd, th) * smooth(TMAX * 0.5, TMAX * 0.8, tEnd);
    const wFull = P * 0.86, cola = 1 - 0.3 * finCola;
    const w = wFull * f * cola;
    const r = rFull - (wFull - wFull * cola) / 2 - P * 0.8 * Math.pow(finCola, 0.8) + 0.012 * (fbm(th * 0.9, 1.3, 0) - .5); // la cola se mete en la vuelta anterior: sin oreja
    const top = alturaTope(r) + 0.03 * (fbm(th * 0.7, 4.1, 0) - .5);
    const bFull = (top - 0.1 * ALTO * Math.pow(finCola, 1.3) + ALTO / 2) / 2, b = bFull * f;
    const yc = bFull - ALTO / 2;
    const tIn = 1;
    const ct = Math.cos(th), st = Math.sin(th);
    const exterior = smooth(outerFrom - 0.4, outerFrom + 0.4, th);
    for (let j = 0; j <= sec; j++) {
      const ph = (j / sec) * Math.PI * 2;
      const cs = Math.cos(ph), sn = Math.sin(ph);
      const ex = Math.sign(cs) * Math.pow(Math.abs(cs), 2 / n), ey = Math.sign(sn) * Math.pow(Math.abs(sn), 2 / n);
      const px = r + ex * w / 2, py = yc + ey * b;
      const nz = fbm(th * 2.2 + cs * 1.7, sn * 1.9, rFull * 3);
      const bulto = (fbm(th * 0.55 + 7, sn * 0.9, 9) - .5) * 0.07 * smooth(0, 0.6, Math.abs(ex));
      const hy = ey * 0.5 + 0.5, onda = Math.sin(th * 3.1 + rFull * 5) * 0.05 + (fbm(th * 1.7, 2.2, 8) - .5) * 0.08;
      const capa = Math.max(0, 1 - Math.abs(fr(hy * 3 + onda) - .5) * 2 / 0.12) * smooth(0.55, 0.9, ex) * (1 - smooth(0.6, 0.95, Math.abs(ey)));
      const d = (nz - .5) * 0.04 + bulto - capa * 0.03 + (h3(i, j % sec, 7) - .5) * 0.008; // miga, bultos y capas del costado
      const X = (px + cs * d) * ct, Z = (px + cs * d) * st, Y = py + sn * d * 0.9;
      pos[k] = X; pos[k + 1] = Y; pos[k + 2] = Z;
      // color
      const top = smooth(0.35, 0.9, ey), bottom = smooth(-0.5, -0.95, ey);
      const lado = smooth(0.4, 0.92, Math.abs(ex)) * (1 - top * 0.85);
      c.copy(cMiga).lerp(cDorado, top * (0.6 + 0.4 * nz));
      if (ex < 0 || exterior < 1) {
        const canela = ex < 0 ? lado : lado * (1 - exterior);
        c.lerp(cCanela, Math.min(1, canela * 1.15));
      }
      if (ex > 0 && exterior > 0) {
        const nb = fbm(th * 1.4 + 2, sn * 2.6 + 3, 5);
        c.lerp(cTostado, lado * exterior * (0.2 + 0.8 * nb));
        c.lerp(cCorteza, exterior * smooth(0.45, 0.85, ey) * smooth(0.2, 0.7, ex) * (0.35 + 0.5 * nb)); // corteza del borde
      }
      c.lerp(cBase, bottom * 0.8);
      c.lerp(cCanela, capa * 0.85 * exterior);
      // vetas de canela en el borde del tope
      const borde = smooth(0.3, 0.7, Math.abs(ex)) * smooth(-0.1, 0.5, ey);
      c.lerp(cCanela, borde * (ex < 0 ? 0.95 : 0.6 * (1 - exterior)));
      col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b;
      uv[q] = th * rFull * 1.6; uv[q + 1] = j / sec * 7;
      k += 3; q += 2;
    }
  }
  const idx = [];
  for (let i = 0; i < seg; i++) for (let j = 0; j < sec; j++) {
    const a = i * (sec + 1) + j, b2 = a + sec + 1;
    idx.push(a, a + 1, b2, b2, a + 1, b2 + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* ---------- texturas generadas ---------- */
function texRuido(size = 256, escala = 18, contraste = 1) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const x = cv.getContext('2d'), im = x.createImageData(size, size);
  for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) {
    const v = fbm(i / size * escala, j / size * escala, 3.3) * 0.7 + h3(i, j, 1) * 0.3;
    const g = Math.max(0, Math.min(255, 128 + (v - .5) * 255 * contraste));
    const o = (i * size + j) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = g; im.data[o + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function texSombra() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const x = cv.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (let k = 0; k <= 16; k++) { const u = k / 16; g.addColorStop(u, `rgba(46,24,10,${(0.34 * Math.exp(-4.2 * u * u) * (1 - u)).toFixed(4)})`); }
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(cv);
}

/* ---------- glaseado ---------- */
const rnd = (s) => fr(Math.sin(s * 91.345) * 47453.12);
// contorno de la capa: llega al borde en 4-5 sitios (ahí gotea) y deja ver la espiral en el resto
const NG = 6;
// radio exterior real de la espiral en el ángulo a (la última vuelta no es un círculo)
function radioExt(a) {
  a = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  let th = a; while (th + Math.PI * 2 <= TMAX - 0.2) th += Math.PI * 2;
  const fc = smooth(TMAX - 2.2, TMAX, th), wf = P * 0.86;
  return A0 + (P * th) / (Math.PI * 2) - (wf * 0.3 * fc) / 2 - P * 0.8 * Math.pow(fc, 0.8) + (wf * (1 - 0.3 * fc)) / 2;
}
const gotasAng = [...Array(NG)].map((_, i) => (i / NG) * Math.PI * 2 + (rnd(i + 4) - .5) * 0.9);
function contorno(a) {
  let r = 0.78 + 0.16 * (fbm(Math.cos(a) * 1.3 + 5, Math.sin(a) * 1.3 + 5, 1) - .5) * 2;
  gotasAng.forEach((g, i) => { if (i === 2) return; let d = Math.abs(((a - g + Math.PI * 3) % (Math.PI * 2)) - Math.PI); r = Math.max(r, (0.97 + 0.03 * rnd(i)) - (d / (0.16 + 0.1 * rnd(i + 9))) ** 2 * 0.25); });
  return Math.min(r * RADIO, radioExt(a) + 0.02);
}
// distancia al centro de la tira de masa más cercana (0 centro, 1 borde): el glaseado se hunde en los surcos
function surco(x, z) {
  const rho = Math.hypot(x, z); let a = Math.atan2(z, x); if (a < 0) a += Math.PI * 2;
  const base = A0 + (P * a) / (Math.PI * 2), k = Math.round((rho - base) / P);
  if (k < 0) return 0;
  return Math.min(1.4, Math.abs(rho - (base + k * P)) / (P * 0.43));
}
function geoCapa(nr = 64, na = 220) {
  const pos = [], idx = [];
  for (let i = 0; i <= nr; i++) for (let j = 0; j <= na; j++) {
    const a = (j / na) * Math.PI * 2, R = contorno(a), u = i / nr, rr = u * R;
    const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    const hundido = 0.075 * smooth(0.55, 1.05, surco(x, z));
    const grosor = 0.045 * (1 - Math.pow(u, 6)) + 0.008 * (fbm(x * 3 + 2, z * 3, 4) - .5) - (u > 0.985 ? 0.03 : 0);
    pos.push(x, alturaTope(rr) - hundido + grosor, z);
  }
  for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) { const a = i * (na + 1) + j, b = a + na + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function goteos() {
  const out = [];
  gotasAng.forEach((a, i) => {
    if (i === 2 || contorno(a) < radioExt(a) - 0.05) return;
    const L = rnd(i * 3.3) < 0.65 ? 0.12 + rnd(i * 5.1) * 0.14 : 0.42 + rnd(i * 7.7) * 0.22; // cortas y alguna larga
    // gota: perfil de lágrima que cuelga por el lado (y de 0 a -L)
    const prof = [];
    for (let k = 0; k <= 24; k++) {
      const v = k / 24, y = -v * (L + 0.08);
      // labio ancho arriba → cuello fino → bola redonda abajo
      const cuello = 0.15 - 0.095 * smooth(0, 0.62, v);
      const bola = v > 0.6 ? 0.088 * Math.sqrt(Math.max(0, 1 - ((v - 0.82) / 0.18) ** 2)) : 0;
      const r = Math.max(cuello * (1 - smooth(0.78, 0.86, v)), bola);
      prof.push(new THREE.Vector2(Math.max(0.001, r), y));
    }
    prof.reverse();
    const geo = new THREE.LatheGeometry(prof, 16);
    out.push({ a, L, geo });
  });
  return out;
}
function zigzag(semilla, grosor) {
  const pts = [], n = 7, ang = 0.5;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  for (let k = 0; k <= n; k++) {
    const v = (-0.82 + (1.64 * k) / n) * 0.62, half = Math.sqrt(Math.max(0, 0.62 * 0.62 - v * v)) * RADIO;
    const u = (k % 2 ? 1 : -1) * half;
    const x0 = u, z0 = v * RADIO, x = x0 * ca - z0 * sa, z = x0 * sa + z0 * ca;
    pts.push(new THREE.Vector3(x, alturaTope(Math.hypot(x, z)) + 0.1, z));
  }
  const curva = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.75);
  return new THREE.TubeGeometry(curva, 260, grosor, 8, false);
}

export const COBERTURAS = {
  clasico: { glaseado: '#f4ead8', hilo: null, trozos: null, nombre: 'Tradicional' },
  nutella: { glaseado: '#3b1909', hilo: null, trozos: '#7a4a28', nombre: 'Nutella' },
  pistacho: { glaseado: '#c6cf8f', hilo: null, trozos: '#5f8f2f', nombre: 'Pistacho' },
  frutos: { glaseado: '#f4ead8', hilo: '#8c1030', trozos: null, nombre: 'Frutos rojos' },
  doom: { glaseado: '#4a4a4f', hilo: '#39d27a', trozos: null, nombre: 'Doom Roll' },
  sin: { glaseado: null, hilo: null, trozos: null, nombre: 'Sin frosting' },
};

export function crearRollo(opts = {}) {
  const ligero = !!opts.ligero;
  const grupo = new THREE.Group();
  const ruido = texRuido(ligero ? 128 : 256, 22, 1.2);
  const masaMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.78, metalness: 0, bumpMap: ruido, bumpScale: 2.4,
    sheen: 0.6, sheenRoughness: 0.55, sheenColor: new THREE.Color('#ffe2b0'),
  });
  ruido.repeat.set(3, 1);
  const masa = new THREE.Mesh(geoMasa(1, ligero ? 560 : 820, ligero ? 18 : 24), masaMat);
  grupo.add(masa);
  const nucleo = new THREE.Mesh(new THREE.CylinderGeometry(A0 + P * (VUELTAS - 1) - 0.06, A0 + P * (VUELTAS - 1) - 0.06, ALTO * 0.7, 48), new THREE.MeshStandardMaterial({ color: '#7a3c18', roughness: 0.95 }));
  nucleo.position.y = -0.01; grupo.add(nucleo);
  // base horneada: cierra la espiral por abajo
  const base = new THREE.Mesh(new THREE.CircleGeometry(A0 + P * (VUELTAS - 0.35), 64), new THREE.MeshStandardMaterial({ color: '#b0642a', roughness: 0.9 }));
  base.rotation.x = Math.PI / 2; base.position.y = -ALTO / 2 + 0.012; grupo.add(base);

  // sombra de contacto
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texSombra(), transparent: true, depthWrite: false }));
  sombra.rotation.x = -Math.PI / 2; sombra.position.y = -ALTO / 2 - 0.005; sombra.scale.setScalar(RADIO * 2.5);
  grupo.add(sombra);

  // glaseado: capa con contorno irregular + goteos por el lado + chorro (solo en la secuencia)
  const glaseadoMat = new THREE.MeshPhysicalMaterial({ color: '#f4ead8', roughnessMap: texRuido(128, 30, 1.6), roughness: 0.4, transmission: ligero ? 0 : 0.1, thickness: 0.4, ior: 1.4, clearcoat: 0.45, clearcoatRoughness: 0.22, sheen: 0.25, sheenColor: new THREE.Color('#fff6e8'), envMapIntensity: 1.05, side: THREE.DoubleSide });
  const hiloMat = new THREE.MeshPhysicalMaterial({ color: '#8c1030', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.2 });
  const capaGlaseado = new THREE.Group(), capaHilo = new THREE.Group();
  grupo.add(capaGlaseado, capaHilo);
  const capa = new THREE.Mesh(geoCapa(ligero ? 44 : 64, ligero ? 150 : 220), glaseadoMat); capaGlaseado.add(capa);
  const gotas = goteos().map((g) => {
    const piv = new THREE.Group(), m = new THREE.Mesh(g.geo, glaseadoMat);
    m.scale.set(1, 1, 0.65); piv.add(m);
    const re = radioExt(g.a); piv.position.set(Math.cos(g.a) * (re - 0.005), alturaTope(re) + 0.0, Math.sin(g.a) * (re - 0.005));
    piv.rotation.y = -g.a; capaGlaseado.add(piv);
    return { ...g, piv };
  });
  const chorro = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 1, 16, 1, true), glaseadoMat);
  chorro.visible = false; grupo.add(chorro);
  const hilo = new THREE.Mesh(zigzag(3, 0.038), hiloMat); capaHilo.add(hilo);
  // trozos (pistacho, avellana)
  const NT = ligero ? 60 : 90;
  const trozosMat = new THREE.MeshStandardMaterial({ color: '#5f8f2f', roughness: 0.6 });
  const trozos = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.032, 0), trozosMat, NT);
  { const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < NT; i++) {
      const a = rnd(i * 3.1) * Math.PI * 2, rr = Math.sqrt(rnd(i * 5.7)) * RADIO * 0.7;
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr, s = 0.6 + rnd(i * 2.3) * 0.9;
      e.set(rnd(i) * 6, rnd(i + 1) * 6, rnd(i + 2) * 6); qq.setFromEuler(e);
      m4.compose(new THREE.Vector3(x, alturaTope(rr) + 0.045, z), qq, new THREE.Vector3(s, s * 0.7, s * 1.2));
      trozos.setMatrixAt(i, m4);
    } }
  grupo.add(trozos);

  // estado de la cobertura (con transición)
  const est = { g: 1, h: 0, t: 0 }, obj = { g: 1, h: 0, t: 0 };
  const colG = new THREE.Color('#f7efe0'), colGobj = new THREE.Color('#f7efe0');
  const colH = new THREE.Color('#8c1030'), colHobj = new THREE.Color('#8c1030');
  const colT = new THREE.Color('#5f8f2f'), colTobj = new THREE.Color('#5f8f2f');
  let actual = 'clasico';
  function cobertura(nombre, ya = false) {
    const c = COBERTURAS[nombre] || COBERTURAS.clasico; actual = nombre;
    obj.g = c.glaseado ? 1 : 0; obj.h = c.hilo ? 1 : 0; obj.t = c.trozos ? 1 : 0;
    if (c.glaseado) colGobj.set(c.glaseado); if (c.hilo) colHobj.set(c.hilo); if (c.trozos) colTobj.set(c.trozos);
    if (ya) { Object.assign(est, obj); colG.copy(colGobj); colH.copy(colHobj); colT.copy(colTobj); aplicar(); }
  }
  function aplicar() {
    glaseadoMat.color.copy(colG); hiloMat.color.copy(colH); trozosMat.color.copy(colT);
    capaGlaseado.visible = est.g > 0.01; capaGlaseado.scale.set(1, 0.2 + 0.8 * est.g, 1); capaGlaseado.position.y = (1 - est.g) * 0.12;
    capaHilo.visible = est.h > 0.01; capaHilo.scale.setScalar(0.6 + 0.4 * est.h); capaHilo.position.y = (est.h - 1) * 0.1;
    trozos.visible = est.t > 0.01; trozos.scale.setScalar(Math.max(0.001, est.t));
  }
  function paso(dt) {
    const k = 1 - Math.exp(-dt * 6);
    est.g += (obj.g - est.g) * k; est.h += (obj.h - est.h) * k; est.t += (obj.t - est.t) * k;
    colG.lerp(colGobj, k); colH.lerp(colHobj, k); colT.lerp(colTobj, k);
    aplicar();
  }
  // para la secuencia del hero: la espiral se enrolla y luego cae el glaseado
  function secuencia(t) {
    const fEnr = 0.58 + 0.42 * smooth(0, 0.34, t);
    masa.geometry.dispose(); masa.geometry = geoMasa(fEnr, 820, 24);
    const rAct = A0 + P * VUELTAS * fEnr, kN = Math.max(0.03, (rAct - 0.2) / (RADIO - 0.25));
    nucleo.scale.set(kN, 1, kN);
    sombra.scale.setScalar(Math.max(0.8, (rAct + 0.15) * 2.5));
    capaHilo.visible = false; trozos.visible = false;
    // chorro que cae del cielo (0.48-0.72) y capa que se extiende (0.52-0.8)
    const fCh = smooth(0.36, 0.43, t) * (1 - smooth(0.6, 0.68, t));
    const yT = alturaTope(0) + 0.06, alto = 6;
    chorro.visible = fCh > 0.01; chorro.scale.set(Math.max(0.05, fCh), alto, Math.max(0.05, fCh)); chorro.position.set(0, yT + alto / 2, 0);
    const fCapa = smooth(0.4, 0.72, t);
    capaGlaseado.visible = fCapa > 0.001;
    capa.scale.set(Math.max(0.001, fCapa), 0.4 + 0.6 * fCapa, Math.max(0.001, fCapa));
    gotas.forEach((g, i) => {
      const f = smooth(0.66 + i * 0.015, 0.9 + i * 0.01, t);
      g.piv.visible = f > 0.01; g.piv.scale.set(0.6 + 0.4 * f, Math.max(0.01, f), 0.6 + 0.4 * f);
    });
  }
  function completo() {
    masa.geometry.dispose(); masa.geometry = geoMasa(1, ligero ? 560 : 820, ligero ? 18 : 24);
    nucleo.scale.set(1, 1, 1); sombra.scale.setScalar(RADIO * 2.5); chorro.visible = false; capa.scale.set(1, 1, 1);
    gotas.forEach((g) => { g.piv.visible = true; g.piv.scale.set(1, 1, 1); });
  }
  cobertura('clasico', true);
  return { grupo, cobertura, paso, secuencia, completo, get actual() { return actual; } };
}

export function crearEscena(canvas, { alpha = true, dpr = 1, ligero = false, preservar = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha, antialias: !ligero, powerPreference: 'high-performance', preserveDrawingBuffer: preservar });
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.7;
  const key = new THREE.DirectionalLight('#fff1dc', 2.4); key.position.set(-3, 6, 4); scene.add(key);
  const rim = new THREE.DirectionalLight('#ffd7a8', 1.6); rim.position.set(4, 3, -5); scene.add(rim);
  scene.add(new THREE.HemisphereLight('#fff6e6', '#6b3d1f', 0.55));
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  return { THREE, renderer, scene, camera };
}

/* ---------- modo página: el rollo recorre la web ---------- */
export function montarPagina() {
  const canvas = document.getElementById('escena3d');
  if (!canvas) return null;
  const anclas = [...document.querySelectorAll('[data-ancla]')];
  if (!anclas.length) return null;
  const movil = matchMedia('(max-width: 760px)').matches;
  const { renderer, scene, camera } = crearEscena(canvas, { dpr: Math.min(devicePixelRatio || 1, movil ? 1.5 : 1.75), ligero: movil });
  const rollo = crearRollo({ ligero: movil });
  const pivote = new THREE.Group(); pivote.add(rollo.grupo); scene.add(pivote);
  const DIST = 14; camera.position.set(0, 0, DIST);
  let W = 0, H = 0, upp = 1;
  const medir = () => { W = innerWidth; H = innerHeight; renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); upp = (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * DIST) / H; };
  medir(); addEventListener('resize', medir);
  addEventListener('cobertura', (e) => rollo.cobertura(e.detail));

  // arrastrar para girar (solo horizontal, el scroll vertical sigue)
  let giroDrag = 0, velDrag = 0, arrastrando = false, x0 = 0;
  anclas.forEach((a) => {
    a.addEventListener('pointerdown', (e) => { arrastrando = true; x0 = e.clientX; });
  });
  addEventListener('pointermove', (e) => { if (!arrastrando) return; const d = e.clientX - x0; x0 = e.clientX; velDrag = d * 0.012; giroDrag += velDrag; });
  addEventListener('pointerup', () => { arrastrando = false; });
  addEventListener('pointercancel', () => { arrastrando = false; });

  let ultimaCob = null, visible = true, limpio = false;
  const reloj = new THREE.Clock();
  const tiempos = []; let lento = false;
  function frame() {
    const dt = Math.min(0.05, reloj.getDelta());
    // anclas: centro y ancho en pantalla
    const c = H / 2;
    const datos = anclas.map((a) => {
      const r = a.getBoundingClientRect(), z = (a.closest('section, footer') || a).getBoundingClientRect();
      return { a, cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: r.width, zt: z.top, zb: z.bottom, tilt: +(a.dataset.inclina || 0.55), cob: a.dataset.cobertura };
    });
    // cada ancla manda mientras el centro de la pantalla está en su sección; el viaje ocurre en el cambio
    const mg = H * 0.3;
    let i = 0; while (i < datos.length - 1 && c > datos[i + 1].zt + mg) i++;
    const A = datos[i], B = datos[Math.min(i + 1, datos.length - 1)];
    const t = A === B ? 0 : smooth(A.zb - mg, Math.max(A.zb - mg + 1, B.zt + mg), c);
    const arco = Math.sin(Math.PI * t) * W * 0.14 * (A.cx > W / 2 ? -1 : 1); // trayectoria curva entre secciones
    const cx = arco + A.cx + (B.cx - A.cx) * t, cy = A.cy + (B.cy - A.cy) * t, w = A.w + (B.w - A.w) * t;
    const tilt = A.tilt + (B.tilt - A.tilt) * t;
    const cob = (t < 0.5 ? A.cob : B.cob);
    if (cob && cob !== ultimaCob) { rollo.cobertura(cob); }
    if (cob !== ultimaCob) ultimaCob = cob;
    const dentro = cy + w > -40 && cy - w < H + 40 && w > 4;
    if (!dentro) { if (!limpio) { renderer.clear(); limpio = true; } requestAnimationFrame(frame); return; }
    limpio = false;
    // en móvil el rollo se desvanece en el viaje para no tapar textos ni botones
    canvas.style.opacity = W < 760 ? String(1 - smooth(0.12, 0.5, Math.sin(Math.PI * t))) : '1';
    pivote.position.set((cx - W / 2) * upp, -(cy - H / 2) * upp, 0);
    pivote.scale.setScalar(Math.max(0.001, (w * upp) / (RADIO * 2.35) * (1 - 0.5 * Math.sin(Math.PI * t))));
    velDrag *= 0.94; if (!arrastrando) giroDrag += velDrag;
    const persp = Math.atan(((H / 2 - cy) * upp) / DIST); // compensa la perspectiva: arriba de la pantalla no se le ve la base
    rollo.grupo.rotation.set(Math.min(1.1, Math.max(0.35, tilt + Math.sin(Math.PI * t) * 0.12 + persp)), reloj.elapsedTime * 0.18 + scrollY * 0.0022 + giroDrag, Math.sin(Math.PI * t) * 0.08); // en vuelo apenas se inclina: no asoma la base
    rollo.paso(dt);
    renderer.render(scene, camera);
    if (!lento && tiempos.length < 50) { tiempos.push(dt); if (tiempos.length === 50) { const m = tiempos.slice(10).reduce((a, b) => a + b, 0) / 40; if (m > 0.045) { lento = true; document.documentElement.classList.remove('con-3d'); document.documentElement.classList.add('sin-3d'); renderer.dispose(); canvas.remove(); return; } } }
    requestAnimationFrame(frame);
  }
  document.documentElement.classList.add('con-3d');
  requestAnimationFrame(frame);
  return rollo;
}
