/* RCD · portada «La marca en el aire».
   La marca de RCD (la tele blanca de cuatro piezas) en 3D nítido; el punto de color es la pantalla:
   dentro va el canal que está al aire, pequeño, donde el píxel no se nota.
   Todo lo demás (rótulos, reloj, barra EN EL AIRE, próximo programa) es vectorial y sale de datos reales. */
import * as THREE from './vendor/three.module.min.js';

const sec = document.querySelector('.hm');
if (sec) try { arranca(); } catch (e) { console.warn(e); sec.classList.add('hm--sin3d'); }

function arranca() {
  const movil = innerWidth < 761;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CAN = [...sec.querySelectorAll('.hm__can')].map(b => ({ b, c: b.dataset.c, k: b.dataset.k, v: b.dataset.v, n: b.dataset.n, url: b.dataset.url }));
  const cv = sec.querySelector('.hm__gl');
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.35;
  const esc = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 100);

  /* entorno de estudio propio: paneles de luz para reflejos limpios (como un softbox) */
  const pm = new THREE.PMREMGenerator(r);
  const est = new THREE.Scene();
  est.background = new THREE.Color('#0a0a0c');
  const panel = (w, h, x, y, z, ry, i, col = '#ffffff') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; m.lookAt(0, 0, 0); est.add(m); return m; };
  panel(6, 3, 0, 6, 4, 0, 3.2); panel(2, 8, -7, 1, 2, 0, 1.4); panel(2, 8, 7, 1, -2, 0, .9); panel(10, 1, 0, -5, 3, 0, .35);
  const tinte = panel(3, 6, 6, 0, 5, 0, .5, '#ffffff');
  let env = pm.fromScene(est, .02).texture; esc.environment = env;
  const reEnv = col => { tinte.material.color.set(col).multiplyScalar(.7); const t = pm.fromScene(est, .02).texture; esc.environment = t; env.dispose(); env = t; };

  /* la marca: cuatro piezas medidas del logo (277 px → 0..1), extruidas con bisel */
  const A = .231, B = .78, rr = (s, x0, y0, x1, y1, tl, tr, br, bl) => {
    // rectángulo con radio por esquina; y crece hacia abajo en el logo → invertimos
    const Y = v => 1 - v; s.moveTo(x0 + tl, Y(y0)); s.lineTo(x1 - tr, Y(y0)); if (tr) s.quadraticCurveTo(x1, Y(y0), x1, Y(y0 + tr)); s.lineTo(x1, Y(y1 - br)); if (br) s.quadraticCurveTo(x1, Y(y1), x1 - br, Y(y1)); s.lineTo(x0 + bl, Y(y1)); if (bl) s.quadraticCurveTo(x0, Y(y1), x0, Y(y1 - bl)); s.lineTo(x0, Y(y0 + tl)); if (tl) s.quadraticCurveTo(x0, Y(y0), x0 + tl, Y(y0)); return s;
  };
  const piezas = [
    rr(new THREE.Shape(), A, 0, B, A, 0, .2, 0, 0),
    rr(new THREE.Shape(), B, A, 1, B, 0, 0, .06, 0),
    rr(new THREE.Shape(), A, B, B, 1, 0, 0, 0, .13),
    rr(new THREE.Shape(), 0, A, A, B, 0, 0, 0, .17),
  ];
  const geo = new THREE.ExtrudeGeometry(piezas, { depth: .09, bevelEnabled: true, bevelThickness: .025, bevelSize: .016, bevelSegments: 8, curveSegments: 24 });
  geo.translate(-.5, -.5, -.08);
  const blanco = new THREE.MeshPhysicalMaterial({ color: '#eeece8', roughness: .16, metalness: 0, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.6 });
  const marca = new THREE.Group(); esc.add(marca);
  const cuerpo = new THREE.Mesh(geo, blanco); marca.add(cuerpo);

  /* el punto: pantalla redonda con el canal + cúpula de cristal encima */
  const R = .158;
  const vid = document.createElement('video'); Object.assign(vid, { muted: true, loop: true, playsInline: true, autoplay: true, crossOrigin: 'anonymous' }); vid.setAttribute('playsinline', '');
  const vtex = new THREE.VideoTexture(vid); vtex.colorSpace = THREE.SRGBColorSpace;
  // la pantalla: el hueco cuadrado de la marca es la tele; el canal lo llena entero
  const L = B - A - .012, sp = new THREE.Shape(), q = .035, h0 = -L / 2;
  sp.moveTo(h0 + q, h0); sp.lineTo(-h0 - q, h0); sp.quadraticCurveTo(-h0, h0, -h0, h0 + q); sp.lineTo(-h0, -h0 - q); sp.quadraticCurveTo(-h0, -h0, -h0 - q, -h0); sp.lineTo(h0 + q, -h0); sp.quadraticCurveTo(h0, -h0, h0, -h0 - q); sp.lineTo(h0, h0 + q); sp.quadraticCurveTo(h0, h0, h0 + q, h0);
  const pg = new THREE.ShapeGeometry(sp, 24);
  { const uv = pg.attributes.uv, po = pg.attributes.position; for (let i = 0; i < uv.count; i++) { const u = po.getX(i) / L + .5, v = po.getY(i) / L + .5; uv.setXY(i, .5 + (u - .5) * (9 / 16), v); } }
  const pant = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ map: vtex, toneMapped: false }));
  const cx = (A + B) / 2 - .5; pant.position.set(cx, -cx, -.035); marca.add(pant);
  // cristal de la pantalla: reflejo de estudio por encima del vídeo
  const vidrio = new THREE.Mesh(pg, new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .04, metalness: 0, transparent: true, opacity: .14, clearcoat: 1, clearcoatRoughness: .02 }));
  vidrio.position.set(cx, -cx, -.03); marca.add(vidrio);
  const aro = { material: { color: new THREE.Color(), emissive: new THREE.Color() } };

  /* sombra de contacto suave (un disco con degradado) */
  const sc = document.createElement('canvas'); sc.width = sc.height = 128; const g = sc.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  sombra.position.set(0, -.78, -.2); esc.add(sombra);

  const key = new THREE.DirectionalLight('#ffffff', 2.4); key.position.set(2, 3, 4); esc.add(key);
  const rim = new THREE.DirectionalLight('#ffffff', 1.6); rim.position.set(-3, 1, -2); esc.add(rim);
  const fill = new THREE.DirectionalLight('#dfe6ff', .7); fill.position.set(-3, -1, 3); esc.add(fill);
  const halo = new THREE.PointLight('#2f6bff', 1.2, 1.2, 2); halo.position.set(0, 0, .35); esc.add(halo);

  const ajusta = () => {
    const w = cv.clientWidth, h = cv.clientHeight; r.setSize(w, h, false); cam.aspect = w / h;
    const m = movil || w < 761;
    cam.position.set(0, 0, m ? 4.6 : 3.9); cam.updateProjectionMatrix();
    marca.position.set(m ? 0 : .7, m ? .5 : .16, 0); sombra.position.x = marca.position.x; sombra.position.y = marca.position.y - .78;
    marca.scale.setScalar(m ? .68 : .92);
  };
  ajusta(); addEventListener('resize', ajusta);

  /* puntero / inclinación: la marca mira al usuario */
  let px = 0, py = 0; addEventListener('pointermove', e => { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; }, { passive: true });

  /* rótulos con datos reales */
  const V = window.RCD_V || [], P = window.RCD_P || [];
  const $ = s => sec.querySelector(s);
  const ec = () => { const d = new Date(Date.now() - 5 * 3600e3); return { dia: d.getUTCDay() || 7, min: d.getUTCHours() * 60 + d.getUTCMinutes() }; };
  const mins = h => +h.slice(0, 2) * 60 + +h.slice(3);
  const DN = ['', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];
  const proximo = c => { const t = ec(); for (let k = 0; k < 8; k++) { const d = (t.dia - 1 + k) % 7 + 1; const l = P.filter(p => p.c === c && p.d.includes(d)).sort((a, b) => mins(a.h) - mins(b.h)); for (const p of l) { if (k === 0 && mins(p.h) + p.m <= t.min) continue; const vivo = k === 0 && mins(p.h) <= t.min; return { p, vivo, cuando: vivo ? 'En directo ahora' : (k === 0 ? 'Hoy ' : k === 1 ? 'Mañana ' : DN[d] + ' ') + p.h }; } } return null; };
  const ultimo = c => V.filter(v => v.c === c && !v.x).sort((a, b) => b.d.localeCompare(a.d))[0];
  const fmt = new Intl.DateTimeFormat('es-EC', { timeZone: 'America/Guayaquil', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const reloj = $('#hmReloj'); const tic = () => reloj.textContent = fmt.format(new Date()); tic(); setInterval(tic, 1000);

  let i = -1, girando = 0, giro0 = 0, auto = true, t;
  const pinta = k => {
    const c = CAN[k]; sec.style.setProperty('--hk', c.k);
    CAN.forEach((x, j) => { x.b.classList.toggle('on', j === k); x.b.setAttribute('aria-pressed', j === k); });
    $('#hmCh').textContent = 'CH 0' + (k + 1);
    const nom = $('#hmNom'); nom.textContent = c.n; if (!quieto && nom.animate) nom.animate([{ opacity: .35, transform: 'translateX(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 550, easing: 'cubic-bezier(.7,0,.2,1)' });
    const u = ultimo(c.c), pr = proximo(c.c), lt = $('.hm__lt');
    $('#hmProg').textContent = u ? u.p : 'Yeveya Producciones';
    $('#hmTit').textContent = u ? u.t : 'Producimos tu programa, tu evento y tu marca.';
    $('#hmProx').textContent = pr ? (pr.vivo ? '● ' : 'Próximo · ') + pr.p.p + ' · ' + pr.cuando : 'A la carta en YouTube';
    if (!quieto && lt.animate) lt.animate([{ opacity: .35, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.2,.8,.2,1)' });
    $('#hmIr').href = c.url; $('#hmIr span').textContent = 'Entrar a ' + c.n;
    aro.material.color.set(c.k); aro.material.emissive.set(c.k); halo.color.set(c.k);
  };
  const pon = k => { vid.src = CAN[k].v; vid.play().catch(() => {}); };
  const zap = (k, manual) => {
    if (k === i) return; const primero = i < 0; i = k;
    if (primero || quieto) { pon(k); pinta(k); return; }
    girando = performance.now(); giro0 = marca.rotation.y;
    if (manual && window.RCDcrt) window.RCDcrt([1, 1, 1]);
    setTimeout(() => { pon(k); pinta(k); }, 300); // al quedar de canto, cambia el canal
  };
  CAN.forEach((c, k) => c.b.addEventListener('click', () => { auto = false; clearTimeout(t); zap(k, true); }));
  cv.addEventListener('click', () => { auto = false; clearTimeout(t); zap((i + 1) % CAN.length, true); });
  const ciclo = () => { if (auto) { zap((i + 1) % CAN.length); t = setTimeout(ciclo, 5200); } };
  zap(0); t = setTimeout(ciclo, 5200);
  document.addEventListener('touchstart', () => vid.paused && vid.play().catch(() => {}), { once: true, passive: true });

  let vis = true; new IntersectionObserver(e => { vis = e[0].isIntersecting; document.body.classList.toggle('en-hm', e[0].intersectionRatio > .35); }, { threshold: [0, .35, .6] }).observe(sec);
  const t0 = performance.now();
  const bucle = now => {
    requestAnimationFrame(bucle); if (!vis) return;
    const s = (now - t0) / 1000;
    let ry = Math.sin(s * .45) * .22 + px * .5, rx = Math.sin(s * .6) * .06 + py * .3;
    if (girando) { const f = Math.min(1, (now - girando) / 650), e = f < .5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2; ry += e * Math.PI * 2; }
    let fin = false; if (girando && now - girando >= 650) { girando = 0; fin = true; }
    marca.rotation.y += (ry - marca.rotation.y) * (girando || fin ? 1 : .08); if (fin) marca.rotation.y -= Math.PI * 2; marca.rotation.x += (rx - marca.rotation.x) * .08;
    marca.position.y += ((movil || innerWidth < 761 ? .5 : .16) + Math.sin(s * .9) * .025 - marca.position.y) * .1;
    r.render(esc, cam);
  };
  requestAnimationFrame(bucle);
  sec.classList.add('hm--3d');
}
