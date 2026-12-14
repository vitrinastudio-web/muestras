/* HR Constructora · obra3d.js · Vitrina Studio
   "Desde la cimentación hasta la entrega final" (frase de su Instagram) contada con scroll:
   una casa generada por código (sin modelos descargados) se construye por etapas: replanteo,
   cimentación, estructura, mampostería, acabados (listones de madera, vidrio, marcos grafito) y entrega
   (luces cálidas, piscina y jardín). Inspirada en el lenguaje de sus obras: volúmenes blancos,
   madera vertical y aleros oscuros. El HUD (porcentaje y etapa) funciona aunque no haya WebGL.
   Three.js se pide solo cuando la sección está cerca y en reposo; render bajo demanda. */
const raiz = document.querySelector('[data-obra]');
if (raiz) {
  const params = new URLSearchParams(location.search);
  const quieto = !!(window.HR && window.HR.quieto);
  const pFijo = parseFloat(params.get('p') || '');
  const hud = raiz.querySelector('[data-avance]');
  const faseEl = raiz.querySelector('[data-fase]');
  const hitos = [...raiz.querySelectorAll('[data-hito]')];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  let progreso = isNaN(pFijo) ? 0 : pFijo;
  let sucio = true;
  const medir = () => {
    if (!isNaN(pFijo)) return;
    const r = raiz.getBoundingClientRect();
    const total = r.height - innerHeight;
    const p = clamp(-r.top / total);
    if (Math.abs(p - progreso) > 0.0005) { progreso = p; sucio = true; }
  };
  // Scroll → avance de obra. Cada tarjeta (6) queda centrada en 0, .2, .4, .6, .8 y 1 del recorrido.
  const K = [[0, 0], [0.2, 0.2], [0.4, 0.43], [0.6, 0.6], [0.8, 0.76], [0.93, 0.95], [1, 1]];
  const obraDe = (p) => { for (let i = 0; i < K.length - 1; i++) { const [a, x] = K[i], [b, y] = K[i + 1]; if (p <= b) return x + (y - x) * clamp((p - a) / (b - a)); } return 1; };
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Con movimiento reducido la obra salta de etapa en etapa, sin animar entre ellas
  const avanceVisible = () => (reducido ? obraDe(Math.round(progreso * 5) / 5) : obraDe(progreso));
  // Las tarjetas pasan a la zona fija y se muestra solo la de la etapa actual
  const pasosEl = raiz.querySelector('.obra__pasos');
  const pasos = [...raiz.querySelectorAll('.obra__paso')];
  const enMovil = matchMedia('(max-width:760px)');
  const colocar = () => {
    const fija = raiz.querySelector('.obra__fija');
    if (pasosEl.parentNode !== fija) fija.appendChild(pasosEl);
  };
  colocar(); enMovil.addEventListener('change', () => { colocar(); sucio = true; });
  let activa = 0;
  const pintarHud = () => {
    activa = Math.min(pasos.length - 1, Math.round(progreso * (pasos.length - 1)));
    pasos.forEach((p, i) => p.classList.toggle('activa', i === activa));
    const av = Math.round(clamp(avanceVisible() / 0.95) * 100);
    if (hud && hud.textContent !== String(av)) hud.textContent = av;
    let actual = hitos[0];
    hitos.forEach((h, i) => { const ok = i <= activa; h.classList.toggle('hecho', ok); if (ok) actual = h; });
    if (faseEl && actual && faseEl.textContent !== actual.textContent) faseEl.textContent = actual.textContent;
  };
  addEventListener('scroll', () => { medir(); pintarHud(); }, { passive: true });
  addEventListener('resize', () => { medir(); sucio = true; });
  medir(); pintarHud();

  const arrancar = async () => {
    let THREE;
    try { THREE = await import('three'); } catch (e) { return; }
    const lienzo = raiz.querySelector('.obra__lienzo');
    const movil = innerWidth < 760;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !movil, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: params.has('captura') });
    } catch (e) { return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, movil ? 1.5 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    if (!movil) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
    lienzo.appendChild(renderer.domElement);
    const escena = new THREE.Scene();
    const camara = new THREE.PerspectiveCamera(30, 1, 0.5, 200);

    /* ---------- Materiales ---------- */
    const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0, ...o });
    const hormigon = M(0xb7b2a8);
    const blanco = M(0xf1eee8, { roughness: 0.7 });
    const madera = M(0x8f5b36, { roughness: 0.6 });
    const grafito = M(0x2b2d33, { roughness: 0.5, metalness: 0.2 });
    const techo = M(0xb7b2a8);
    const vidrio = new THREE.MeshStandardMaterial({ color: 0xa9c1d6, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0, depthWrite: false });
    const luzInt = new THREE.MeshBasicMaterial({ color: 0xffc987, transparent: true, opacity: 0, depthWrite: false });
    const agua = new THREE.MeshStandardMaterial({ color: 0x2c8fa6, roughness: 0.15, metalness: 0.1, emissive: 0x0b3a48, emissiveIntensity: 0.6, transparent: true, opacity: 0 });
    const piedra = M(0xd3cabb);
    const cesped = new THREE.MeshStandardMaterial({ color: 0x4f6b3c, roughness: 1, transparent: true, opacity: 0 });
    const hoja = M(0x355c34, { roughness: 0.9 });
    const tronco = M(0x6b5844);
    const lineaMat = new THREE.LineBasicMaterial({ color: 0x8fa2ef, transparent: true, opacity: 0.9 });

    const piezas = [];
    const casa = new THREE.Group(); escena.add(casa);
    const caja = (w, h, d, mat, x, y, z, a, b, modo = 'y', sombra = true) => {
      const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0);
      const m = new THREE.Mesh(g, mat); m.position.set(x, y, z);
      if (sombra && !movil) { m.castShadow = true; m.receiveShadow = true; }
      m.visible = false; casa.add(m);
      piezas.push({ o: m, a, b, modo, y0: y });
      return m;
    };

    /* ---------- Terreno y replanteo ---------- */
    escena.fog = new THREE.Fog(0x0d1020, 50, 110);
    const suelo = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), M(0x161b33, { roughness: 1 }));
    suelo.rotation.x = -Math.PI / 2; suelo.position.y = -0.01; if (!movil) suelo.receiveShadow = true; escena.add(suelo);
    const pasto = new THREE.Mesh(new THREE.PlaneGeometry(30, 26), cesped);
    pasto.rotation.x = -Math.PI / 2; pasto.position.set(0.5, 0.005, 2); pasto.visible = false; escena.add(pasto);
    piezas.push({ o: pasto, a: 0.76, b: 0.86, modo: 'op', mat: cesped, max: 1 });
    const pts = [];
    const L = (x1, z1, x2, z2) => pts.push(x1, 0.02, z1, x2, 0.02, z2);
    L(-8, -5, 6, -5); L(6, -5, 6, 5); L(6, 5, -8, 5); L(-8, 5, -8, -5);
    [-8, -3.5, 1, 6].forEach((x) => L(x, -7.5, x, 7.5));
    [-5, 0, 5].forEach((z) => L(-10.5, z, 8.5, z));
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const replanteo = new THREE.LineSegments(lg, lineaMat); escena.add(replanteo);

    /* ---------- Cimentación ---------- */
    const xs = [-8, -3.5, 1, 6], zs = [-5, 0, 5];
    let k = 0;
    xs.forEach((x) => zs.forEach((z) => { caja(1.3, 0.35, 1.3, hormigon, x, 0, z, 0.06 + k * 0.006, 0.13 + k * 0.006); k++; }));
    caja(14.7, 0.3, 10.7, hormigon, -1, 0.35, 0, 0.15, 0.25);

    /* ---------- Estructura ---------- */
    const y0 = 0.65, hP = 3.0;
    k = 0;
    xs.forEach((x) => zs.forEach((z) => { caja(0.36, hP, 0.36, hormigon, x, y0, z, 0.26 + k * 0.007, 0.31 + k * 0.007); k++; }));
    caja(16.6, 0.3, 10.6, hormigon, 0, y0 + hP, 0, 0.36, 0.41);
    const y1 = y0 + hP + 0.3;
    k = 0;
    [-7, -2.5, 2, 8].forEach((x) => [-4, 4.4].forEach((z) => { caja(0.32, hP, 0.32, hormigon, x, y1, z, 0.4 + k * 0.006, 0.45 + k * 0.006); k++; }));
    const losaTecho = caja(18.2, 0.32, 11.6, techo, 0.2, y1 + hP, 0.15, 0.45, 0.5);

    /* ---------- Mampostería (blanco) ---------- */
    caja(14, hP, 0.22, blanco, -1, y0, -5, 0.48, 0.53);
    caja(0.22, hP, 10, blanco, -8, y0, 0, 0.5, 0.55);
    caja(0.22, hP, 4, blanco, 6, y0, -3, 0.51, 0.56);
    caja(2.6, hP, 0.22, blanco, -6.7, y0, 5, 0.52, 0.57);
    caja(15, hP, 0.22, blanco, 0.5, y1, -4, 0.53, 0.58);
    caja(0.22, hP, 8.4, blanco, -7, y1, 0.2, 0.54, 0.59);
    caja(0.22, hP, 8.4, blanco, 8, y1, 0.2, 0.55, 0.6);
    caja(8, hP, 0.22, blanco, -3, y1, 4.4, 0.56, 0.6);

    /* ---------- Acabados: madera, vidrio, marcos ---------- */
    const listones = new THREE.Group(); listones.position.set(0, y1, 0); listones.visible = false; casa.add(listones);
    for (let x = -6.85; x <= 0.9; x += 0.26) {
      const g = new THREE.BoxGeometry(0.12, hP, 0.14); g.translate(0, hP / 2, 0);
      const m = new THREE.Mesh(g, madera); m.position.set(x, 0, 4.6); if (!movil) m.castShadow = true; listones.add(m);
    }
    piezas.push({ o: listones, a: 0.58, b: 0.67, modo: 'y' });
    const vidrios = [
      [11, hP, 0.06, 0.5, y0, 5.02], [0.06, hP, 6, 6.02, y0, 2], [7, hP, 0.06, 4.5, y1, 4.42],
    ];
    vidrios.forEach(([w, h, d, x, y, z]) => {
      const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0);
      const m = new THREE.Mesh(g, vidrio); m.position.set(x, y, z); m.visible = false; m.renderOrder = 2; casa.add(m);
      piezas.push({ o: m, a: 0.6, b: 0.68, modo: 'op', mat: vidrio, max: 0.38 });
    });
    const marcos = new THREE.Group(); marcos.visible = false; casa.add(marcos);
    const mont = (x, y, z, w, h, d) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); const m = new THREE.Mesh(g, grafito); m.position.set(x, y, z); marcos.add(m); };
    for (let x = -5; x <= 6.01; x += 2.2) mont(x, y0, 5.05, 0.09, hP, 0.1);
    for (let z = -1; z <= 5.01; z += 2) mont(6.05, y0, z, 0.1, hP, 0.09);
    for (let x = 1; x <= 8.01; x += 1.75) mont(x, y1, 4.46, 0.09, hP, 0.1);
    mont(0.5, y0 + hP - 0.1, 5.05, 11, 0.1, 0.1); mont(4.5, y1 + hP - 0.1, 4.46, 7, 0.1, 0.1);
    piezas.push({ o: marcos, a: 0.6, b: 0.66, modo: 'y' });
    const brillos = [
      [10.6, hP - 0.3, 0.02, 0.5, y0 + 0.1, 4.7], [6.6, hP - 0.3, 0.02, 4.5, y1 + 0.1, 4.1], [0.02, hP - 0.3, 5.6, 5.7, y0 + 0.1, 2],
    ];
    brillos.forEach(([w, h, d, x, y, z]) => {
      const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0);
      const m = new THREE.Mesh(g, luzInt); m.position.set(x, y, z); m.visible = false; casa.add(m);
      piezas.push({ o: m, a: 0.78, b: 0.88, modo: 'op', mat: luzInt, max: 0.9 });
    });

    /* ---------- Entrega: piscina, deck y jardín ---------- */
    caja(18, 0.08, 5.6, piedra, 0.5, 0.0, 8.3, 0.74, 0.8, 'y', false);
    const piscina = caja(9.5, 0.05, 3.4, agua, 2.6, 0.08, 8.3, 0.78, 0.86, 'op', false);
    piezas[piezas.length - 1].mat = agua; piezas[piezas.length - 1].max = 1;
    const plantas = new THREE.Group(); casa.add(plantas); plantas.visible = false;
    const arbusto = (x, z, r) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), hoja); m.position.set(x, r * 0.7, z); if (!movil) m.castShadow = true; plantas.add(m); };
    const palma = (x, z, h) => {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, h, 8), tronco); t.position.set(x, h / 2, z); plantas.add(t);
      for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.25, 2.4, 4), hoja); f.position.set(x, h, z); f.rotation.set(Math.PI / 2.6, i * Math.PI / 3, 0); f.translateY(1.1); plantas.add(f); }
    };
    arbusto(-9.6, 6, 1.1); arbusto(-8.6, 7.6, 0.8); arbusto(-10.4, -2, 1.2); arbusto(9.8, 4.5, 0.9); arbusto(10.4, 6.6, 1.2); arbusto(-4.6, 11.4, 0.7);
    palma(-10.2, 9.6, 6.5); palma(11.4, -3.8, 7.2);
    piezas.push({ o: plantas, a: 0.8, b: 0.9, modo: 'xyz' });

    /* ---------- Luces ---------- */
    const hemi = new THREE.HemisphereLight(0xe8ecff, 0x1c2242, 1.2); escena.add(hemi);
    const sol = new THREE.DirectionalLight(0xfff1de, 2.4); sol.position.set(14, 22, 16); escena.add(sol);
    if (!movil) {
      sol.castShadow = true; sol.shadow.mapSize.set(1536, 1536);
      Object.assign(sol.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 70 }); sol.shadow.bias = -0.0006;
    }
    const calida = new THREE.PointLight(0xffb36b, 0, 26, 1.6); calida.position.set(1, 3.5, 7.5); escena.add(calida);

    /* ---------- Tamaño ---------- */
    let ancho = 1, alto = 1;
    const ajustar = () => {
      ancho = lienzo.clientWidth; alto = lienzo.clientHeight;
      renderer.setSize(ancho, alto, false); camara.aspect = ancho / alto; camara.updateProjectionMatrix(); sucio = true;
    };
    ajustar(); addEventListener('resize', ajustar);
    let rx = 0, ry = 0;
    if (matchMedia('(pointer: fine)').matches && !quieto) addEventListener('pointermove', (e) => { rx = (e.clientY / innerHeight - 0.5); ry = (e.clientX / innerWidth - 0.5); sucio = true; }, { passive: true });

    /* ---------- Bucle (solo pinta si algo cambió y la sección está en pantalla) ---------- */
    const seg = (p, a, b) => clamp((p - a) / (b - a));
    const suave = (t) => t * t * (3 - 2 * t);
    const lerp = (a, b, t) => a + (b - a) * t;
    const cTecho0 = new THREE.Color(0xb7b2a8), cTecho1 = new THREE.Color(0x34363c);
    let xLado = -1; // -1: tarjeta a la izquierda, casa a la derecha; 1: al revés
    let visible = true;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) sucio = true; }, { rootMargin: '100px' }).observe(raiz);
    const objetivo = new THREE.Vector3();
    const pintar = () => {
      requestAnimationFrame(pintar);
      if (!visible || !sucio) return;
      sucio = false;
      const p = avanceVisible();
      for (const it of piezas) {
        const s = suave(seg(p, it.a, it.b));
        it.o.visible = s > 0.002;
        if (it.modo === 'y') it.o.scale.y = Math.max(s, 0.002);
        else if (it.modo === 'op') it.mat.opacity = s * it.max;
        else if (it.modo === 'xyz') it.o.scale.setScalar(Math.max(s, 0.002));
      }
      lineaMat.opacity = 0.9 * (1 - seg(p, 0.2, 0.34));
      replanteo.visible = lineaMat.opacity > 0.01;
      techo.color.copy(cTecho0).lerp(cTecho1, suave(seg(p, 0.6, 0.68)));
      const dusk = suave(seg(p, 0.76, 0.92));
      hemi.intensity = lerp(1.2, 0.55, dusk); sol.intensity = lerp(2.4, 1.1, dusk); sol.color.setHSL(0.09, lerp(0.3, 0.75, dusk), lerp(0.93, 0.7, dusk));
      calida.intensity = 30 * dusk;
      // Cámara: rodea la obra mientras avanza
      const e = suave(p);
      const estrecho = innerWidth < 760;
      const th = lerp(-0.95, 0.42, e) + ry * 0.12;
      let r = lerp(44, 42, e), h = lerp(24, 12, e) - rx * 2;
      if (estrecho) { r *= camara.aspect < 1.1 ? 1.45 : 1.0; h *= 1.05; }
      objetivo.set(0.5, estrecho ? 4.6 : 3.4, 1.2);
      escena.fog.near = r + 8; escena.fog.far = r + 75;
      camara.position.set(objetivo.x + r * Math.sin(th), h, objetivo.z + r * Math.cos(th));
      camara.lookAt(objetivo);
      // En escritorio, la casa va al lado contrario del texto de cada paso
      if (!estrecho) {
        const meta = activa % 2 === 0 ? -1 : 1;
        xLado += (meta - xLado) * (reducido || quieto ? 1 : 0.08);
        if (Math.abs(meta - xLado) > 0.002) sucio = true; else xLado = meta;
        camara.setViewOffset(ancho, alto, xLado * ancho * 0.21, 0, ancho, alto);
      } else camara.clearViewOffset();
      renderer.render(escena, camara);
    };
    pintar();
    raiz.classList.add('listo');
  };

  // Se pide Three.js cuando la sección está a ~1 pantalla, y en reposo
  const pedir = () => ('requestIdleCallback' in window ? requestIdleCallback(arrancar, { timeout: 1500 }) : setTimeout(arrancar, 300));
  let pedido = false;
  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !pedido) { pedido = true; io.disconnect(); if (document.readyState === 'complete') pedir(); else addEventListener('load', pedir, { once: true }); }
  }, { rootMargin: '120% 0px' });
  io.observe(raiz);
}
