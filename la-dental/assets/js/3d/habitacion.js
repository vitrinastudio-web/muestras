/* web-premium · 3d/habitacion.js · Vitrina Studio
   Habitación de hotel en 3D generada por código (vídeo n.º 151: "render 3D de la habitación" + "maqueta en m²").
   Dos modos:
     <div data-escena="habitacion" data-modo="hero">   la cámara baja de vista de casa de muñecas a la altura de los ojos con el scroll
     <div data-escena="habitacion" data-modo="visor">  se puede girar con el dedo/ratón; botones [data-vista="3d|maqueta"] y [data-hab="id"]
   Los tipos de habitación se definen en data-habitaciones='[{"id":"patio","ancho":4.2,"fondo":3.8,"cama":"queen"}, …]'.
   Se carga tarde (después de "load", en reposo) para no penalizar el LCP. */
const raices = [...document.querySelectorAll('[data-escena="habitacion"]')];
const arrancar = async () => {
  if (!raices.length) return;
  const THREE = await import('three');
  const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
  const { RoundedBoxGeometry } = await import('three/addons/geometries/RoundedBoxGeometry.js');
  const { CSS2DRenderer, CSS2DObject } = await import('three/addons/renderers/CSS2DRenderer.js');
  raices.forEach((raiz) => montar(raiz, THREE, RoomEnvironment, RoundedBoxGeometry, CSS2DRenderer, CSS2DObject));
};

function montar(raiz, THREE, RoomEnvironment, RoundedBoxGeometry, CSS2DRenderer, CSS2DObject) {
  const modo = raiz.dataset.modo || 'hero';
  const lienzo = raiz.querySelector('.escena__lienzo');
  const movil = innerWidth < 760;
  const quieto = !!(window.WP && WP.quieto);
  const ES = (document.documentElement.lang || 'es').startsWith('es');
  const tipos = JSON.parse(raiz.dataset.habitaciones || '[{"id":"mirador","ancho":4.6,"fondo":4.0,"cama":"king"}]');

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: !!(window.WP && WP.captura) });
  renderer.setPixelRatio(Math.min(devicePixelRatio, movil ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = !movil; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  lienzo.appendChild(renderer.domElement);
  const etiquetas = new CSS2DRenderer(); etiquetas.domElement.className = 'etiquetas-3d';
  Object.assign(etiquetas.domElement.style, { position: 'absolute', inset: '0', pointerEvents: 'none' });
  lienzo.appendChild(etiquetas.domElement);

  const escena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  escena.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  escena.environmentIntensity = .35;
  const camara = new THREE.PerspectiveCamera(movil ? 42 : 34, 1, .1, 80);

  // Materiales
  const tex = (dibujar, rep = 1) => { const c = document.createElement('canvas'); c.width = c.height = 512; dibujar(c.getContext('2d'));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 4; return t; };
  const madera = tex((g) => { // tablones de guayacán
    for (let i = 0; i < 8; i++) { const y = i * 64; g.fillStyle = ['#8a5a3b', '#93623f', '#7f5235', '#8d5d3c'][i % 4]; g.fillRect(0, y, 512, 64);
      for (let k = 0; k < 40; k++) { g.strokeStyle = `rgba(40,20,10,${Math.random() * .12})`; g.beginPath(); const yy = y + Math.random() * 64; g.moveTo(0, yy); g.bezierCurveTo(170, yy + 3, 340, yy - 3, 512, yy); g.stroke(); }
      g.fillStyle = 'rgba(30,15,8,.5)'; g.fillRect(0, y, 512, 2); g.fillRect((i * 197) % 512, y, 2, 64); }
  }, 2);
  const cal = tex((g) => { g.fillStyle = '#e8ddcb'; g.fillRect(0, 0, 512, 512); // pared encalada
    for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${Math.random() > .5 ? '255,250,240' : '160,140,110'},${Math.random() * .06})`; const r = Math.random() * 40; g.beginPath(); g.arc(Math.random() * 512, Math.random() * 512, r, 0, 7); g.fill(); } }, 1);
  const M = (o) => new THREE.MeshStandardMaterial(o);
  const mat = {
    suelo: M({ map: madera, roughness: .55 }), pared: M({ map: cal, roughness: .95 }),
    verde: M({ color: 0x1f3b30, roughness: .85 }), lino: M({ color: 0xf4efe6, roughness: .9 }), terracota: M({ color: 0xb4562d, roughness: .8 }),
    roble: M({ color: 0x6b4429, roughness: .6 }), laton: M({ color: 0xc9a46a, roughness: .3, metalness: .9 }),
    pantalla: M({ color: 0xffe2b8, emissive: 0xffb466, emissiveIntensity: 1.4, roughness: .9 }), ratan: M({ color: 0xc8a272, roughness: .8 }),
    alfombra: M({ color: 0xd8c7a8, roughness: 1 }), hoja: M({ color: 0x2f5a3c, roughness: .7 }), barro: M({ color: 0x9c5a3c, roughness: .9 }),
    cielo: new THREE.MeshBasicMaterial({ color: 0xf3c08a }), marco: M({ color: 0x24302a, roughness: .5 }),
  };
  const caja = (w, h, d, m, x, y, z, r = .02) => { const me = new THREE.Mesh(r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d), m);
    me.position.set(x, y, z); me.castShadow = me.receiveShadow = true; return me; };

  let habitacion = null, actual = tipos[0];
  const marcas = [];
  function construir(t) {
    if (habitacion) { escena.remove(habitacion); marcas.forEach((m) => m.element.remove()); marcas.length = 0; }
    const g = new THREE.Group(); const W = t.ancho, D = t.fondo, H = 2.9, e = .12;
    g.add(caja(W + e, .1, D + e, mat.suelo, 0, -.05, 0, 0));
    // Pared del fondo con ventana (hueco) y pared izquierda
    const vx0 = W * .12, vx1 = W * .44, vy0 = .75, vy1 = 2.45;
    g.add(caja(vx0 + W / 2, H, e, mat.pared, -W / 2 + (vx0 + W / 2) / 2, H / 2, -D / 2, 0));
    g.add(caja(W / 2 - vx1, H, e, mat.pared, vx1 + (W / 2 - vx1) / 2, H / 2, -D / 2, 0));
    g.add(caja(vx1 - vx0, vy0, e, mat.pared, (vx0 + vx1) / 2, vy0 / 2, -D / 2, 0));
    g.add(caja(vx1 - vx0, H - vy1, e, mat.pared, (vx0 + vx1) / 2, (H + vy1) / 2, -D / 2, 0));
    const cielo = new THREE.Mesh(new THREE.PlaneGeometry(vx1 - vx0, vy1 - vy0), mat.cielo); cielo.position.set((vx0 + vx1) / 2, (vy0 + vy1) / 2, -D / 2 - .2); g.add(cielo);
    g.add(caja(vx1 - vx0, .05, .04, mat.marco, (vx0 + vx1) / 2, (vy0 + vy1) / 2, -D / 2, 0), caja(.04, vy1 - vy0, .04, mat.marco, (vx0 + vx1) / 2, (vy0 + vy1) / 2, -D / 2, 0));
    g.add(caja(e, H, D + e, mat.pared, -W / 2, H / 2, 0, 0));
    // Cama
    const cw = t.cama === 'king' ? 1.9 : 1.6, cz = -D / 2 + .1 + 1.05, cx = -W * .16;
    g.add(caja(cw + .3, 1.25, .1, mat.verde, cx, .62, -D / 2 + .11, .04));
    g.add(caja(cw, .32, 2.05, mat.roble, cx, .16, cz, .03));
    g.add(caja(cw - .04, .24, 2.0, mat.lino, cx, .44, cz, .08));
    g.add(caja(cw + .02, .07, 1.25, mat.lino, cx, .58, cz + .38, .04));
    g.add(caja(cw + .04, .05, .42, mat.terracota, cx, .63, cz + .72, .03));
    for (const s of [-1, 1]) {
      g.add(caja(cw / 2 - .12, .2, .4, mat.lino, cx + s * cw / 4, .66, -D / 2 + .42, .09));
      const nx = cx + s * (cw / 2 + .38);
      g.add(caja(.46, .5, .4, mat.roble, nx, .25, -D / 2 + .32, .02));
      const base = new THREE.Mesh(new THREE.CylinderGeometry(.04, .07, .38, 16), mat.laton); base.position.set(nx, .69, -D / 2 + .3); g.add(base);
      const pant = new THREE.Mesh(new THREE.CylinderGeometry(.11, .17, .2, 24, 1, true), mat.pantalla); pant.position.set(nx, .92, -D / 2 + .3); g.add(pant);
      if (!movil) { const l = new THREE.PointLight(0xffb066, 1.6, 3.2, 2); l.position.set(nx, .95, -D / 2 + .45); g.add(l); }
    }
    // Alfombra, butaca de ratán, mesita y planta
    g.add(caja(2.5, .02, 1.7, mat.alfombra, cx + .2, .01, cz + 1.25, .01));
    const ax = W / 2 - .85, az = D / 2 - 1.25, butaca = new THREE.Group();
    butaca.add(caja(.8, .14, .75, mat.ratan, 0, .38, 0, .05), caja(.8, .55, .12, mat.ratan, 0, .7, -.32, .05),
      caja(.1, .35, .75, mat.ratan, -.38, .5, 0, .04), caja(.1, .35, .75, mat.ratan, .38, .5, 0, .04), caja(.72, .1, .62, mat.lino, 0, .5, .04, .05));
    for (const [px, pz] of [[-.33, -.3], [.33, -.3], [-.33, .3], [.33, .3]]) butaca.add(caja(.04, .32, .04, mat.roble, px, .16, pz, 0));
    butaca.position.set(ax, 0, az); butaca.rotation.y = -.7; g.add(butaca);
    const mesa = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, .04, 32), mat.roble); mesa.position.set(ax - .7, .55, az + .35); g.add(mesa);
    const pata = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .55, 12), mat.laton); pata.position.set(ax - .7, .27, az + .35); g.add(pata);
    const maceta = new THREE.Mesh(new THREE.CylinderGeometry(.2, .15, .42, 24), mat.barro); maceta.position.set(W / 2 - .4, .21, -D / 2 + .45); maceta.castShadow = true; g.add(maceta);
    for (let i = 0; i < 9; i++) { const h = new THREE.Mesh(new THREE.SphereGeometry(.22, 8, 6), mat.hoja); h.scale.set(.5, 1.6, .18);
      const a = i / 9 * Math.PI * 2; h.position.set(W / 2 - .4 + Math.cos(a) * .18, .75 + (i % 3) * .2, -D / 2 + .45 + Math.sin(a) * .18); h.rotation.set(Math.sin(a) * .6, a, Math.cos(a) * .6); h.castShadow = true; g.add(h); }
    // Cuadro en la pared izquierda
    const cuadro = caja(.04, .7, 1.0, mat.marco, -W / 2 + .08, 1.65, cz - .1, .01); g.add(cuadro);
    const lamina = new THREE.Mesh(new THREE.PlaneGeometry(.9, .6), M({ color: 0xc98a5a, roughness: 1 })); lamina.rotation.y = Math.PI / 2; lamina.position.set(-W / 2 + .105, 1.65, cz - .1); g.add(lamina);

    // Etiquetas de maqueta (m² y usos), en el idioma de la página
    const marca = (txt, x, y, z, clase = '') => { const d = document.createElement('div'); d.className = 'marca-3d ' + clase; d.textContent = txt;
      const o = new CSS2DObject(d); o.position.set(x, y, z); g.add(o); marcas.push(o); };
    const m2 = (W * D).toFixed(1).replace('.', ES ? ',' : '.');
    marca(`${W.toFixed(1).replace('.', ES ? ',' : '.')} m`, 0, .05, D / 2 + .3, 'cota');
    marca(`${D.toFixed(1).replace('.', ES ? ',' : '.')} m`, W / 2 + .3, .05, 0, 'cota');
    marca(`${t.cama === 'king' ? 'King' : 'Queen'} ${cw === 1.9 ? '1,9' : '1,6'} × 2 m`.replace(',', ES ? ',' : '.'), cx, .9, cz + .2);
    marca(ES ? 'Ventana al Guayas' : 'Window over the Guayas', (vx0 + vx1) / 2, vy1 + .25, -D / 2);
    marca(ES ? 'Aquí dejas las maletas' : 'Luggage goes here', W / 2 - .55, .4, D / 2 - .35);
    marca(`${m2} m²`, -W / 2 + .8, .3, D / 2 - .5, 'grande');
    habitacion = g; escena.add(g);
    raiz.dispatchEvent(new CustomEvent('habitacion', { detail: { ...t, m2 } }));
  }
  construir(actual);

  // Luz: sol de tarde que entra por la ventana + cielo cálido
  escena.add(new THREE.HemisphereLight(0xfff1dc, 0x3a2a20, .9));
  const sol = new THREE.DirectionalLight(0xffc68a, 3.2); sol.position.set(2.5, 5, -7); sol.target.position.set(-.5, 0, 1);
  sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.bias = -.0005; Object.assign(sol.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 });
  escena.add(sol, sol.target);
  const relleno = new THREE.DirectionalLight(0xcfe0ff, .5); relleno.position.set(-4, 6, 6); escena.add(relleno);

  const ajustar = () => { const w = lienzo.clientWidth, h = lienzo.clientHeight; renderer.setSize(w, h, false); etiquetas.setSize(w, h);
    camara.aspect = w / h; camara.updateProjectionMatrix(); };
  ajustar(); addEventListener('resize', ajustar);

  // Cámara en coordenadas esféricas alrededor del centro de la habitación
  const objetivo = new THREE.Vector3(0, .8, 0);
  const cam = { az: .78, el: .78, dist: movil ? 15 : 11.5 }, meta = { ...cam };
  const colocar = () => { camara.position.set(objetivo.x + Math.sin(cam.az) * Math.cos(cam.el) * cam.dist, objetivo.y + Math.sin(cam.el) * cam.dist,
    objetivo.z + Math.cos(cam.az) * Math.cos(cam.el) * cam.dist); camara.lookAt(objetivo); };
  let progreso = 0, vista = '3d';
  const mostrarMarcas = (si) => etiquetas.domElement.classList.toggle('visibles', si);

  if (modo === 'hero') {
    mostrarMarcas(false);
    if (window.ScrollTrigger && !quieto) ScrollTrigger.create({ trigger: raiz, start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: (s) => { progreso = s.progress; } });
    const p0 = parseFloat(new URLSearchParams(location.search).get('p') || ''); if (!isNaN(p0)) progreso = p0;
  } else {
    // Visor: arrastrar para girar (sin OrbitControls para no robar el scroll en móvil: solo gira en horizontal)
    let arrastre = null;
    lienzo.style.touchAction = 'pan-y'; lienzo.style.cursor = 'grab';
    lienzo.addEventListener('pointerdown', (e) => { arrastre = { x: e.clientX, y: e.clientY, az: meta.az, el: meta.el }; lienzo.setPointerCapture(e.pointerId); lienzo.style.cursor = 'grabbing'; });
    lienzo.addEventListener('pointermove', (e) => { if (!arrastre || vista === 'maqueta') return; meta.az = arrastre.az - (e.clientX - arrastre.x) * .006;
      if (e.pointerType === 'mouse') meta.el = THREE.MathUtils.clamp(arrastre.el + (e.clientY - arrastre.y) * .004, .12, 1.2); });
    lienzo.addEventListener('pointerup', () => { arrastre = null; lienzo.style.cursor = 'grab'; });
    lienzo.addEventListener('wheel', (e) => { if (!e.ctrlKey) return; e.preventDefault(); meta.dist = THREE.MathUtils.clamp(meta.dist + e.deltaY * .01, 6, 16); }, { passive: false });
    Object.assign(meta, { az: .7, el: .55, dist: movil ? 12.5 : 9.5 }); Object.assign(cam, meta);
    raiz.querySelectorAll('[data-vista]').forEach((b) => b.addEventListener('click', () => {
      vista = b.dataset.vista; raiz.querySelectorAll('[data-vista]').forEach((x) => x.setAttribute('aria-pressed', x === b));
      if (vista === 'maqueta') Object.assign(meta, { az: 0, el: 1.5, dist: movil ? 13 : 10 }); else Object.assign(meta, { az: .7, el: .55, dist: movil ? 12.5 : 9.5 });
      mostrarMarcas(vista === 'maqueta');
    }));
    raiz.querySelectorAll('[data-hab]').forEach((b) => b.addEventListener('click', () => {
      const t = tipos.find((x) => x.id === b.dataset.hab); if (!t) return;
      raiz.querySelectorAll('[data-hab]').forEach((x) => x.setAttribute('aria-pressed', x === b)); actual = t; construir(t);
    }));
    mostrarMarcas(false);
  }

  let visible = true; new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(raiz);
  const reloj = new THREE.Clock(); const ease = (t) => t * t * (3 - 2 * t);
  const pintar = () => {
    requestAnimationFrame(pintar); if (!visible) return;
    const t = quieto ? 0 : reloj.getElapsedTime();
    if (modo === 'hero') {
      const p = ease(Math.min(1, progreso * 1.15));
      cam.az = .78 - p * .55 + Math.sin(t * .15) * .03; cam.el = .78 - p * .6; cam.dist = (movil ? 22 : 16.5) - p * (movil ? 13 : 10.2);
      // En escritorio la habitación empieza a la derecha (el titular va a la izquierda) y se centra al bajar
      const lado = movil ? 0 : -4.1 * (1 - ease(Math.min(1, progreso * 2.2)));
      objetivo.set(lado, movil ? .8 - (1 - p) * 3.0 : .8 + p * .1 - (1 - p) * 1.1, p * .4);
    } else {
      const k = quieto ? 1 : .08; cam.az += (meta.az - cam.az) * k; cam.el += (meta.el - cam.el) * k; cam.dist += (meta.dist - cam.dist) * k;
    }
    colocar(); renderer.render(escena, camara); etiquetas.render(escena, camara);
  };
  pintar(); raiz.classList.add('listo');
}
const cuando = () => ('requestIdleCallback' in window ? requestIdleCallback(arrancar, { timeout: 1800 }) : setTimeout(arrancar, 600));
if (document.readyState === 'complete') cuando(); else addEventListener('load', cuando);
