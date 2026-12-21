/* RCD · la marca acompaña el scroll.
   El logo de RCD (la tele blanca con el punto) en 3D baja con la página y reacciona a lo que pasa:
   en la portada y en los canales gira al cambiar de canal y su punto toma el color del canal,
   en la audiencia corre por la barra y salta en cada canal, en los vídeos se queda de mosca en la esquina
   y al final aterriza en su sitio del pie, con los colores de Ecuador. */
import * as THREE from './vendor/three.module.min.js';

const H = document.documentElement;
if (H.classList.contains('gl') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  try { arranca(); } catch (e) { console.warn(e); }
}

function arranca() {
  const movil = innerWidth < 761;
  const C = movil ? 180 : 380;                      // lado del lienzo (px CSS)
  const cv = document.createElement('canvas');
  cv.className = 'guia'; cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = `position:fixed;left:0;top:0;width:${C}px;height:${C}px;z-index:45;pointer-events:none;will-change:transform;opacity:0;transition:opacity .5s`;
  document.body.appendChild(cv);
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(C, C, false);
  r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.3;
  const esc = new THREE.Scene();
  const FOV = 22, D = 6, cam = new THREE.PerspectiveCamera(FOV, 1, .1, 50); cam.position.set(0, 0, D);
  const ALTO = 2 * D * Math.tan(FOV / 2 * Math.PI / 180);   // unidades visibles en el lienzo

  /* estudio: paneles de luz para reflejos limpios */
  const pm = new THREE.PMREMGenerator(r), est = new THREE.Scene(); est.background = new THREE.Color('#0a0a0c');
  const panel = (w, h, x, y, z, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff').multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); est.add(m); };
  panel(6, 3, 0, 6, 4, 3.2); panel(2, 8, -7, 1, 2, 1.4); panel(2, 8, 7, 1, -2, .9); panel(10, 1, 0, -5, 3, .35);
  esc.environment = pm.fromScene(est, .02).texture;
  const key = new THREE.DirectionalLight('#fff', 2.2); key.position.set(2, 3, 4); esc.add(key);
  const rim = new THREE.DirectionalLight('#fff', 1.4); rim.position.set(-3, 1, -2); esc.add(rim);

  /* la marca: cuatro piezas del logo, extruidas con bisel */
  const A = .231, B = .78;
  const rr = (s, x0, y0, x1, y1, tl, tr, br, bl) => { const Y = v => 1 - v; s.moveTo(x0 + tl, Y(y0)); s.lineTo(x1 - tr, Y(y0)); if (tr) s.quadraticCurveTo(x1, Y(y0), x1, Y(y0 + tr)); s.lineTo(x1, Y(y1 - br)); if (br) s.quadraticCurveTo(x1, Y(y1), x1 - br, Y(y1)); s.lineTo(x0 + bl, Y(y1)); if (bl) s.quadraticCurveTo(x0, Y(y1), x0, Y(y1 - bl)); s.lineTo(x0, Y(y0 + tl)); if (tl) s.quadraticCurveTo(x0, Y(y0), x0 + tl, Y(y0)); return s; };
  const piezas = [rr(new THREE.Shape(), A, 0, B, A, 0, .2, 0, 0), rr(new THREE.Shape(), B, A, 1, B, 0, 0, .06, 0), rr(new THREE.Shape(), A, B, B, 1, 0, 0, 0, .13), rr(new THREE.Shape(), 0, A, A, B, 0, 0, 0, .17)];
  const geo = new THREE.ExtrudeGeometry(piezas, { depth: .09, bevelEnabled: true, bevelThickness: .025, bevelSize: .016, bevelSegments: 6, curveSegments: 20 });
  geo.translate(-.5, -.5, -.08);
  const marca = new THREE.Group(); esc.add(marca);
  marca.add(new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: '#eeece8', roughness: .16, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.6 })));
  const cx = (A + B) / 2 - .5;
  const fondo = new THREE.Mesh(new THREE.PlaneGeometry(B - A + .01, B - A + .01), new THREE.MeshPhysicalMaterial({ color: '#0b0b0e', roughness: .3, clearcoat: 1, clearcoatRoughness: .05 }));
  fondo.position.set(cx, -cx, -.06); marca.add(fondo);

  /* el punto: cúpula de cristal; bandas de Ecuador o el color del canal */
  const lienzo = pinta => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; pinta(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const texBandera = lienzo(g => { g.fillStyle = '#ffd100'; g.fillRect(0, 0, 64, 128); g.fillStyle = '#0a3ea8'; g.fillRect(0, 128, 64, 43); g.fillStyle = '#e4002b'; g.fillRect(0, 171, 64, 85); });
  const texCanal = lienzo(g => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.55, '#d9d9d9'); gr.addColorStop(1, '#8a8a8a'); g.fillStyle = gr; g.fillRect(0, 0, 64, 256); });
  const matPunto = new THREE.MeshPhysicalMaterial({ map: texBandera, roughness: .22, clearcoat: 1, clearcoatRoughness: .02, emissive: '#ffffff', emissiveMap: texBandera, emissiveIntensity: .35 });
  const punto = new THREE.Mesh(new THREE.SphereGeometry(.153, 48, 32), matPunto);
  punto.scale.z = .45; punto.position.set(cx, -cx, -.03); marca.add(punto);
  const halo = new THREE.PointLight('#ffffff', 0, 1.4, 2); halo.position.set(cx, -cx, .45); esc.add(halo);

  /* ---------- a dónde va en cada momento ---------- */
  const $ = s => document.querySelector(s);
  const k = el => el ? getComputedStyle(el).getPropertyValue('--k').trim() : '';
  const zona = n => { const e = $(n); return e && e.offsetHeight ? e : null; };
  const S = { zap: zona('.zap'), mvm: zona('.mvm'), dial: zona('.dial'), tv: zona('.tv'), aud: $('.reparto') && $('.reparto').closest('section'), sangre: zona('.sangre'), noche: zona('.noche'), pie: $('.pie') };
  const senalPie = $('.pie .senal');
  const segs = [...document.querySelectorAll('.reparto > div')];
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const dentro = (e, f) => { if (!e) return false; const q = e.getBoundingClientRect(); return q.top <= f && q.bottom > f; };

  const destino = () => {
    const vw = innerWidth, vh = innerHeight, f = vh * .5;
    if (senalPie && senalPie.getBoundingClientRect().top < vh * .86) {          // aterriza en el pie
      const q = senalPie.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2, s: q.width * 1.02, c: 'ec', modo: 'pie' };
    }
    if (dentro(S.noche, f)) { const q = S.noche.getBoundingClientRect(); return { x: vw - (movil ? 30 : 110), y: Math.max(q.top, 0) + (movil ? 100 : 128), s: movil ? 40 : 96, c: 'ec', modo: 'mosca' }; }
    if (dentro(S.sangre, f) || (S.sangre && dentro(S.sangre, vh * .3))) { const q = S.sangre.getBoundingClientRect(); return { x: q.right - (movil ? 44 : 110), y: q.bottom - (movil ? 60 : 116), s: movil ? 46 : 96, c: k(S.sangre), modo: 'mosca' }; }
    if (S.aud) { const bar = $('.reparto').getBoundingClientRect(); if (bar.top < vh * .95 && bar.bottom > vh * .08) {   // corre por la barra
      const p = cl((vh * .88 - bar.top) / (vh * .62)), x = bar.left + 18 + p * (bar.width - 36), s = movil ? 48 : 92;
      const seg = segs.find(d => { const b = d.getBoundingClientRect(); return x >= b.left && x <= b.right; }) || segs[segs.length - 1];
      return { x, y: bar.top - s * .5 - 2, s, c: k(seg), modo: 'barra' };
    } }
    if (dentro(S.dial, f)) { const m = S.dial.querySelector('.dial__mon').getBoundingClientRect(), s = 132; return { x: m.right - 110, y: m.top - s * .36, s, c: k(S.dial), modo: 'canal' }; }
    if (S.tv && dentro(S.tv, f)) { let best = null, d0 = 1e9; S.tv.querySelectorAll('.tv__can').forEach(a => { const q = a.getBoundingClientRect(), d = Math.abs(q.top + q.height / 2 - f); if (d < d0) { d0 = d; best = a; } }); return { x: vw - 40, y: 104, s: 44, c: k(best), modo: 'canal' }; }
    if (S.zap) { const t = S.zap.querySelector('h1 em') || S.zap.querySelector('h1'); const q = t.getBoundingClientRect(), on = S.zap.querySelector('.mando [aria-pressed="true"]');
      return { x: q.right + 120, y: q.top + q.height * .5, s: 150, c: k(on) || '#2f6bff', modo: 'canal' }; }
    if (S.mvm) { const t = (S.mvm.querySelector('.mvm__h em') || S.mvm.querySelector('.mvm__h')).getBoundingClientRect(), on = S.mvm.querySelector('.mvm__in.al-aire');
      return { x: Math.min(t.right + 52, vw - 40), y: t.top + t.height * .5, s: 56, c: k(on) || '#2f6bff', modo: 'canal' }; }
    return { x: vw - 90, y: vh - 90, s: 70, c: 'ec', modo: 'mosca' };
  };

  /* ---------- física: muelle con un poco de rebote, inclinación por velocidad ---------- */
  let t0 = destino();
  const P = { x: t0.x, y: -C, s: t0.s, vx: 0, vy: 0, vs: 0 };
  const KS = 150, AM = 2 * Math.sqrt(KS) * .58;            // poco amortiguado: llega y rebota
  let cAct = '', giro = 0, cambio = null, salto = 0, modoAnt = '', pieListo = false;
  const col = new THREE.Color('#ffffff'), colObj = new THREE.Color('#ffffff');
  const ponColor = c => {
    if (c === 'ec') { matPunto.map = matPunto.emissiveMap = texBandera; colObj.set('#ffffff'); halo.intensity = 0; }
    else { matPunto.map = matPunto.emissiveMap = texCanal; colObj.set(c); halo.color.set(c); halo.intensity = .45; }
    matPunto.needsUpdate = true;
  };
  let px = 0, py = 0; if (!movil) addEventListener('pointermove', e => { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; }, { passive: true });

  let ultimo = performance.now(); const T0 = ultimo;
  const bucle = now => {
    requestAnimationFrame(bucle);
    const dt = Math.min(.05, (now - ultimo) / 1000); ultimo = now; const s = (now - T0) / 1000;
    const T = destino();
    // cambio de canal: gira (o salta en la barra) y cambia el color a mitad de giro
    if (T.c && T.c !== cAct) {
      const primero = !cAct; cAct = T.c;
      if (primero) ponColor(T.c);
      else if (T.modo === 'barra') { salto = 1; ponColor(T.c); }
      else { giro = now; cambio = T.c; }
    }
    if (T.modo !== modoAnt) { modoAnt = T.modo; }
    // muelle
    const ax = KS * (T.x - P.x) - AM * P.vx, ay = KS * (T.y - P.y) - AM * P.vy, as = KS * (T.s - P.s) - AM * P.vs;
    P.vx += ax * dt; P.vy += ay * dt; P.vs += as * dt; P.x += P.vx * dt; P.y += P.vy * dt; P.s += P.vs * dt;
    if (salto > 0) { salto = Math.max(0, salto - dt * 3.2); }
    const hop = Math.sin((1 - salto) * Math.PI) * (salto > 0 ? P.s * .55 : 0);
    const flota = T.modo === 'pie' ? 0 : Math.sin(s * 1.6) * P.s * .035;
    cv.style.transform = `translate3d(${(P.x - C / 2).toFixed(1)}px,${(P.y - C / 2 - hop + flota).toFixed(1)}px,0)`;
    // tamaño y forma: se estira con la velocidad, como un objeto con peso
    const sc = Math.max(.05, P.s) / C * ALTO, v = Math.hypot(P.vx, P.vy), est = Math.min(.1, v / 9000);
    marca.scale.set(sc * (1 - est * .6), sc * (1 + est), sc);
    // giro de canal
    let ry = (T.modo === 'pie' ? 0 : Math.sin(s * .5) * .25) + px * .5, rx = (T.modo === 'pie' ? 0 : Math.sin(s * .7) * .06) + py * .25;
    if (giro) { const f = Math.min(1, (now - giro) / 700), e = f < .5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2; ry += e * Math.PI * 2; if (cambio && f >= .5) { ponColor(cambio); cambio = null; } if (f >= 1) giro = 0; }
    marca.rotation.y += (ry - marca.rotation.y) * (giro ? 1 : .1);
    marca.rotation.x += (rx + cl(P.vy / 5000, -.45, .45) - marca.rotation.x) * .2;
    marca.rotation.z += (cl(-P.vx / 4500, -.5, .5) - marca.rotation.z) * .2;
    col.lerp(colObj, .15); matPunto.color.copy(col); matPunto.emissive.copy(col);
    // en el pie, el logo 3D ocupa el lugar del logo plano
    const enPie = T.modo === 'pie' && Math.hypot(T.x - P.x, T.y - P.y) < 3 && v < 40;
    if (enPie !== pieListo) { pieListo = enPie; }
    r.render(esc, cam);
  };
  H.classList.add('guia-lista'); requestAnimationFrame(bucle);
  requestAnimationFrame(() => cv.style.opacity = 1);
}
