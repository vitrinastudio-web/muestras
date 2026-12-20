/* RCD · «El recorrido»: un plató dibujado en 3D por el que la cámara viaja con el scroll.
   Cinco sets estilizados (uno por canal). El metraje real solo vive en la pared LED de cada set. */
import * as THREE from '../assets/vendor/three.module.min.js';

const sec = document.querySelector('.viaje');
if (sec) try { arranca(); } catch (e) { console.warn(e); sec.classList.add('viaje--sin3d'); }

function arranca() {
  const movil = innerWidth < 761;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pin = sec.querySelector('.viaje__pin');
  const paradas = [...sec.querySelectorAll('.viaje__parada')];
  const SETS = paradas.map(p => ({ c: p.dataset.c, k: new THREE.Color(p.dataset.k), v: p.dataset.v }));
  const N = SETS.length, PASO = 16;

  const cv = document.createElement('canvas'); cv.className = 'viaje__gl'; cv.setAttribute('aria-hidden', 'true'); pin.prepend(cv);
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: !movil, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, movil ? 1.5 : 1.75));
  r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;

  const esc = new THREE.Scene();
  esc.background = new THREE.Color('#050507');
  esc.fog = new THREE.Fog('#050507', 22, 46);
  const cam = new THREE.PerspectiveCamera(movil ? 58 : 42, 1, .1, 120);

  esc.add(new THREE.HemisphereLight('#b8c0e0', '#0a0a10', .9));

  /* suelo brillante: un plano oscuro con reflejo falso (franja de luz por set) */
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(PASO * (N + 2), 60),
    new THREE.MeshStandardMaterial({ color: '#0b0b0f', roughness: .32, metalness: .6, transparent: true, opacity: .9 }));
  suelo.rotation.x = -Math.PI / 2; suelo.position.x = PASO * (N - 1) / 2; esc.add(suelo);

  // rejilla fina del suelo, como un plató de verdad
  const rej = new THREE.GridHelper(PASO * (N + 2), (N + 2) * 16, '#1c1c24', '#121218');
  rej.position.set(PASO * (N - 1) / 2, .002, 0); esc.add(rej);

  const vids = [], mats = [];
  const caja = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  const matOsc = new THREE.MeshStandardMaterial({ color: '#141419', roughness: .45, metalness: .5 });

  SETS.forEach((s, i) => {
    const g = new THREE.Group(); g.position.x = i * PASO; esc.add(g);
    const kOsc = s.k.clone().multiplyScalar(.35);

    // pared LED curva con el vídeo real del canal
    const v = document.createElement('video');
    Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'none', crossOrigin: 'anonymous' });
    v.setAttribute('playsinline', ''); v.dataset.src = s.v; vids.push(v);
    const tex = new THREE.VideoTexture(v); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.repeat.x = -1; tex.offset.x = 1;
    const mLed = new THREE.MeshBasicMaterial({ map: tex, color: '#a8a8a8', side: THREE.BackSide, toneMapped: false });
    mats.push(mLed);
    const arco = Math.PI * .42, radio = 9;
    const led = new THREE.Mesh(new THREE.CylinderGeometry(radio, radio, 5.4, 48, 1, true, Math.PI - arco / 2, arco), mLed);
    led.position.set(0, 3.1, radio - 4.5); g.add(led);
    // reflejo de la pared LED en el suelo brillante
    const mRef = new THREE.MeshBasicMaterial({ map: tex, color: '#ffffff', side: THREE.BackSide, transparent: true, opacity: .16, depthWrite: false, toneMapped: false });
    const refl = new THREE.Mesh(led.geometry, mRef); refl.position.set(0, -3.1, radio - 4.5); refl.scale.y = -1; g.add(refl);
    // marco de la pared: dos franjas del color del canal
    const mK = new THREE.MeshBasicMaterial({ color: s.k, toneMapped: false });
    [.36, 5.86].forEach(y => { const t = new THREE.Mesh(new THREE.CylinderGeometry(radio - .02, radio - .02, .07, 48, 1, true, Math.PI - arco / 2, arco), new THREE.MeshBasicMaterial({ color: s.k, side: THREE.BackSide, toneMapped: false })); t.position.copy(led.position); t.position.y = y; g.add(t); });

    // mesa del presentador: cuerpo oscuro con línea de luz delante
    const mesa = caja(4.6, .95, 1.3, matOsc); mesa.position.set(0, .475, .2); g.add(mesa);
    const tapa = caja(4.8, .06, 1.45, new THREE.MeshStandardMaterial({ color: '#e9e7e2', roughness: .25, metalness: .1 })); tapa.position.set(0, .98, .2); g.add(tapa);
    const linea = caja(4.62, .05, .02, mK); linea.position.set(0, .62, .86); g.add(linea);
    // logo del canal: placa iluminada en la mesa
    const placa = caja(1.1, .44, .03, new THREE.MeshBasicMaterial({ color: kOsc, toneMapped: false })); placa.position.set(0, .4, .87); g.add(placa);

    // anillo de luz en el suelo
    const aro = new THREE.Mesh(new THREE.RingGeometry(3.3, 3.38, 96), new THREE.MeshBasicMaterial({ color: s.k, toneMapped: false, transparent: true, opacity: .8 }));
    aro.rotation.x = -Math.PI / 2; aro.position.set(0, .01, .4); g.add(aro);

    // truss de luces arriba: barras y focos encendidos
    const truss = caja(9, .12, .12, matOsc); truss.position.set(0, 6.6, 1.5); g.add(truss);
    for (let k = -4; k <= 4; k++) {
      const foco = caja(.26, .34, .26, matOsc); foco.position.set(k * 1, 6.38, 1.5); g.add(foco);
      const lente = new THREE.Mesh(new THREE.CircleGeometry(.09, 16), new THREE.MeshBasicMaterial({ color: k % 2 ? '#fff6e0' : s.k, toneMapped: false }));
      lente.position.set(k * 1, 6.2, 1.64); lente.rotation.x = -.5; g.add(lente);
      // haz de luz volumétrico (cono aditivo muy tenue)
      const haz = new THREE.Mesh(new THREE.ConeGeometry(1.1, 6.2, 24, 1, true), new THREE.MeshBasicMaterial({ color: k % 2 ? '#fff1d6' : s.k, transparent: true, opacity: .045, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      haz.position.set(k * 1, 3.1, 1.9); haz.rotation.x = .12; g.add(haz);
    }
    // luz del set
    const sp = new THREE.SpotLight(s.k, movil ? 40 : 60, 20, .7, .6, 1.4); sp.position.set(0, 7, 6); sp.target.position.set(0, .5, 0); g.add(sp, sp.target);
    const llave = new THREE.PointLight('#fff2dc', 14, 12, 1.6); llave.position.set(2.5, 3.2, 4); g.add(llave);

    // cámaras de estudio a los lados (pedestal + cuerpo + piloto rojo)
    [-3.6, 3.6].forEach((x, j) => {
      const c = new THREE.Group(); c.position.set(x, 0, 4.2); c.rotation.y = j ? .45 : -.45; g.add(c);
      const pie = new THREE.Mesh(new THREE.CylinderGeometry(.08, .1, 1.4, 12), matOsc); pie.position.y = .7; c.add(pie);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .08, 24), matOsc); base.position.y = .04; c.add(base);
      const cuerpo = caja(.42, .4, .8, matOsc); cuerpo.position.set(0, 1.55, 0); c.add(cuerpo);
      const obj = new THREE.Mesh(new THREE.CylinderGeometry(.13, .15, .3, 16), matOsc); obj.rotation.x = Math.PI / 2; obj.position.set(0, 1.55, -.5); c.add(obj);
      const tally = caja(.08, .06, .02, new THREE.MeshBasicMaterial({ color: '#ff2d2d', toneMapped: false })); tally.position.set(0, 1.8, .41); tally.userData.tally = true; c.add(tally);
    });
  });

  /* tamaño */
  const ajusta = () => { const w = pin.clientWidth, h = pin.clientHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  ajusta(); addEventListener('resize', ajusta);

  /* scroll → recorrido */
  let p = 0, pObj = 0, visible = false, actual = -1;
  const lee = () => { const b = sec.getBoundingClientRect(); const tot = sec.offsetHeight - innerHeight; pObj = Math.max(0, Math.min(1, -b.top / tot)) * (N - 1); };
  addEventListener('scroll', lee, { passive: true }); lee();
  new IntersectionObserver(es => es.forEach(e => { visible = e.isIntersecting; })).observe(sec);

  const enciende = i => {
    if (i === actual) return; actual = i;
    vids.forEach((v, k) => { const cerca = Math.abs(k - i) <= (movil ? 0 : 1); if (cerca) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else if (v.src) v.pause(); });
    paradas.forEach((pa, k) => pa.classList.toggle('on', k === i));
    sec.querySelectorAll('.viaje__idx li').forEach((l, k) => l.style.background = k === i ? paradas[i].dataset.k : '');
    sec.style.setProperty('--vk', paradas[i].dataset.k);
  };

  const ojo = new THREE.Vector3(), mira = new THREE.Vector3();
  let t0 = performance.now();
  const bucle = now => {
    requestAnimationFrame(bucle);
    if (!visible) return;
    const dt = Math.min(.05, (now - t0) / 1000); t0 = now;
    p += (pObj - p) * (quieto ? 1 : Math.min(1, dt * 4.5));
    const i = Math.round(p); enciende(Math.max(0, Math.min(N - 1, i)));
    const f = p - Math.floor(p), entre = Math.sin(f * Math.PI); // 0 en el set, 1 a medio camino
    const x = p * PASO;
    // en cada set la cámara se acerca de frente; entre sets sube y se abre, como una grúa
    ojo.set(x + Math.sin(now / 4000) * .5, 4.2 + entre * 2.6, (movil ? 22 : 17) + entre * 4);
    mira.set(x + (movil ? 0 : -2.4), 2.4 - entre * .4, -2);
    cam.position.copy(ojo); cam.lookAt(mira);
    r.render(esc, cam);
  };
  requestAnimationFrame(bucle);
  enciende(0);
  sec.classList.add('viaje--3d');
}
