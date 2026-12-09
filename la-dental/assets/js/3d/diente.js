/* web-premium · 3d/diente.js · Vitrina Studio
   Molar de porcelana generado en código (sin modelos descargados) + anillo de escaneo.
   Se carga tarde (después de "load" y en reposo) para no penalizar el LCP en móvil.
   Uso: <div class="escena" data-escena="diente"> … <div class="escena__lienzo"></div> … </div>
   El progreso del scroll por la escena (0→1) gira el diente, baja el anillo y acerca la cámara. */
const raiz = document.querySelector('[data-escena="diente"]');
const arrancar = async () => {
  if (!raiz) return;
  const quieto = !!(window.WP && WP.quieto);
  const THREE = await import('three');
  const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
  const lienzo = raiz.querySelector('.escena__lienzo');
  const movil = innerWidth < 760;

  const renderer = new THREE.WebGLRenderer({ antialias: !movil, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!(window.WP && WP.captura) });
  renderer.setPixelRatio(Math.min(devicePixelRatio, movil ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  lienzo.appendChild(renderer.domElement);
  const escena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  escena.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  const camara = new THREE.PerspectiveCamera(32, 1, .1, 50);

  /* --- Corona: torno con perfil y deformación para 4 cúspides --- */
  const perfil = [];
  const P = [[0, 1.02], [.18, 1.0], [.42, 1.08], [.62, 1.16], [.78, 1.08], [.86, .9], [.9, .6], [.88, .3], [.8, .05], [.7, -.14], [.6, -.3], [.52, -.48]];
  P.forEach(([x, y]) => perfil.push(new THREE.Vector2(x, y)));
  const corona = new THREE.LatheGeometry(new THREE.SplineCurve(perfil).getPoints(60), 128);
  const pos = corona.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const th = Math.atan2(v.z, v.x), r = Math.hypot(v.x, v.z);
    const k = THREE.MathUtils.smoothstep(v.y, .55, 1.12);
    const cuspide = Math.pow(.5 + .5 * Math.cos(4 * th + .5), 2.2);
    v.y += k * (cuspide * .2 - .05) * Math.min(1, r * 1.6);
    const esc = 1 + .07 * Math.cos(4 * th + .5) * THREE.MathUtils.smoothstep(v.y, -.2, .6) + .05 * Math.cos(2 * th);
    v.x *= esc * 1.08; v.z *= esc * .94;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  corona.computeVertexNormals();
  /* --- Raíces: dos conos curvados --- */
  const raizGeo = (lado) => {
    const g = new THREE.LatheGeometry([new THREE.Vector2(.001, -1.75), new THREE.Vector2(.12, -1.55), new THREE.Vector2(.24, -1.0), new THREE.Vector2(.32, -.4), new THREE.Vector2(.36, -.1)], 48);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const t = (-v.y) / 1.75; v.x = v.x * .9 + lado * (.3 + t * t * .26); v.z *= .85;
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals(); return g;
  };
  const material = new THREE.MeshPhysicalMaterial({ color: 0xf3ede2, roughness: .28, clearcoat: 1, clearcoatRoughness: .12,
    sheen: .6, sheenColor: new THREE.Color(0xfff6ea), sheenRoughness: .5, ior: 1.6, specularIntensity: .7 });
  const diente = new THREE.Group();
  diente.add(new THREE.Mesh(corona, material), new THREE.Mesh(raizGeo(1), material), new THREE.Mesh(raizGeo(-1), material));
  const grupo = new THREE.Group(); grupo.add(diente); escena.add(grupo);
  diente.position.y = .25;

  /* --- Anillo de escaneo y puntos de medida --- */
  const acento = new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue('--acento').trim() || '#1f4d45');
  const acento2 = new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue('--acento-2').trim() || '#c4683f');
  const anillo = new THREE.Mesh(new THREE.TorusGeometry(1.25, .006, 8, 160), new THREE.MeshBasicMaterial({ color: acento2, transparent: true, opacity: .95 }));
  anillo.rotation.x = Math.PI / 2; grupo.add(anillo);
  const halo = new THREE.Mesh(new THREE.RingGeometry(.95, 1.25, 96), new THREE.MeshBasicMaterial({ color: acento2, transparent: true, opacity: .08, side: THREE.DoubleSide }));
  halo.rotation.x = -Math.PI / 2; grupo.add(halo);
  const nube = new THREE.BufferGeometry(); const N = movil ? 260 : 600; const pts = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const a = Math.random() * Math.PI * 2, r = 1.6 + Math.random() * 1.6, y = (Math.random() - .5) * 3.4;
    pts.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3); }
  nube.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  const puntos = new THREE.Points(nube, new THREE.PointsMaterial({ color: acento, size: movil ? .018 : .014, transparent: true, opacity: .55 }));
  escena.add(puntos);
  const luz = new THREE.DirectionalLight(0xffffff, 1.4); luz.position.set(3, 4, 5); escena.add(luz);
  escena.add(new THREE.HemisphereLight(0xffffff, acento, .35));

  /* --- Tamaño, scroll y ratón --- */
  const ajustar = () => {
    const w = lienzo.clientWidth, h = lienzo.clientHeight; renderer.setSize(w, h, false);
    camara.aspect = w / h; camara.updateProjectionMatrix();
  };
  ajustar(); addEventListener('resize', ajustar);
  let progreso = 0, rx = 0, ry = 0;
  if (window.ScrollTrigger && !(window.WP && WP.quieto)) {
    ScrollTrigger.create({ trigger: raiz, start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: (s) => { progreso = s.progress; } });
  }
  const p0 = parseFloat(new URLSearchParams(location.search).get('p') || ''); if (!isNaN(p0)) progreso = p0;
  if (window.WP && WP.raton) addEventListener('pointermove', (e) => { rx = (e.clientY / innerHeight - .5) * .25; ry = (e.clientX / innerWidth - .5) * .4; }, { passive: true });

  const reloj = new THREE.Clock(); let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(raiz);
  const ease = (t) => t * t * (3 - 2 * t);
  const pintar = () => {
    requestAnimationFrame(pintar);
    if (!visible) return;
    const t = quieto ? 1.5 : reloj.getElapsedTime(), p = progreso;
    const ancho = camara.aspect < .8;
    // Lado contrario a la caja de texto: hero (texto izq.) -> paso 1 (dcha.) -> paso 2 (izq.) -> paso 3 (dcha.)
    const claves = [[0, 2.35], [.31, -2.2], [.62, 2.2], [.94, -2.2], [1, -2.2]];
    let x = claves[0][1];
    for (let k = 0; k < claves.length - 1; k++) { const [a, xa] = claves[k], [b, xb] = claves[k + 1];
      if (p >= a && p <= b) x = THREE.MathUtils.lerp(xa, xb, ease((p - a) / (b - a))); }
    camara.position.set(0, .35 + Math.sin(p * Math.PI) * .9, ancho ? 9.6 : 8.4);
    camara.lookAt(0, 0, 0);
    grupo.scale.setScalar(ancho ? .44 : .82);
    grupo.position.x = ancho ? 0 : x;
    grupo.position.y = ancho ? 1.05 : 0;
    grupo.rotation.y = t * .18 + p * Math.PI * 1.6 + ry;
    grupo.rotation.x = rx + Math.sin(t * .6) * .04;
    grupo.rotation.z = -.12 + Math.sin(t * .4) * .03;
    // Escaneo: el anillo baja del borde a la raíz entre 0,15 y 0,6
    const s = THREE.MathUtils.clamp((p - .1) / .3, 0, 1);
    anillo.position.y = halo.position.y = 1.45 - s * 3.2;
    anillo.material.opacity = s > 0 && s < 1 ? .95 : .25; halo.material.opacity = s > 0 && s < 1 ? .1 : .03;
    puntos.rotation.y = t * .03 + p; puntos.material.opacity = .25 + .35 * Math.sin(Math.min(1, p * 2) * Math.PI);
    renderer.render(escena, camara);
  };
  pintar();
  raiz.classList.add('listo');
};
const cuando = () => ('requestIdleCallback' in window ? requestIdleCallback(arrancar, { timeout: 1800 }) : setTimeout(arrancar, 600));
if (document.readyState === 'complete') cuando(); else addEventListener('load', cuando);
