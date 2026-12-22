// Medalla 3D del escudo: cara con relieve (mapa normal), borde dorado estriado, reverso "Sudamericana 2027".
import * as THREE from 'three';

const canvas = document.getElementById('medal');
const wrap = canvas && canvas.parentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function fail() { document.documentElement.classList.add('no-webgl'); }

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
catch (e) { fail(); }

if (renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
  camera.position.set(0, 0, 9.4);

  // Entorno de luz propio: cielo claro con dos ventanales (sin archivos HDR).
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  const skyGeo = new THREE.SphereGeometry(10, 32, 16);
  const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: {},
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 p; void main(){ float h = normalize(p).y*.5+.5; vec3 c = mix(vec3(.55,.66,.75), vec3(1.0,1.0,1.02), smoothstep(.2,.9,h)); gl_FragColor = vec4(c,1.); }' });
  env.add(new THREE.Mesh(skyGeo, skyMat));
  const box = (w, h, x, y, z, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  box(6, 3, -5, 4, 5, 4.0); box(3, 6, 6, 1, 3, 2.6); box(8, 1.2, 0, -5, 4, 1.4);
  scene.environment = pmrem.fromScene(env, 0.02).texture;

  const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(-3, 4, 6); scene.add(key);

  const loader = new THREE.TextureLoader();
  const tex = (src, srgb) => new Promise((res, rej) => loader.load(src, t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); res(t); }, undefined, rej));

  // Reverso: esmalte azul marino con letras doradas (lienzo dibujado aquí, con la letra de la web).
  function backTextures() {
    const N = 2048, c = document.createElement('canvas'); c.width = c.height = N;
    const g = c.getContext('2d');
    const m = document.createElement('canvas'); m.width = m.height = N; const gm = m.getContext('2d');
    const hc = document.createElement('canvas'); hc.width = hc.height = N; const gh = hc.getContext('2d'); gh.fillStyle = '#000'; gh.fillRect(0, 0, N, N);
    g.fillStyle = '#0a2a4a'; g.fillRect(0, 0, N, N);
    gm.fillStyle = 'rgb(0,120,0)'; gm.fillRect(0, 0, N, N);
    const gold = '#e0ad3e';
    const both = (fn) => { fn(g, gold); fn(gm, 'rgb(0,60,255)'); fn(gh, '#fff'); };
    both((x, col) => { x.strokeStyle = col; x.lineWidth = 92; x.beginPath(); x.arc(N/2, N/2, N/2 - 46, 0, Math.PI*2); x.stroke();
      x.lineWidth = 12; x.beginPath(); x.arc(N/2, N/2, N/2 - 240, 0, Math.PI*2); x.stroke(); });
    both((x, col) => { x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = '900 130px BS, Impact, sans-serif'; x.fillText('CAMPEÓN', N/2, N*0.33);
      x.font = '900 270px BS, Impact, sans-serif'; x.fillText('SERIE B', N/2, N*0.465);
      x.font = '900 420px BS, Impact, sans-serif'; x.fillText('2025', N/2, N*0.66);
      x.font = '800 68px Archivo, sans-serif'; const txt = 'GUAYAQUIL CITY FC  ·  DESDE EL 18 · 07 · 2017', R = N/2 - 160; let span = 0; const w = [...txt].map(ch => x.measureText(ch).width + 6); w.forEach(v => span += v); let a = Math.PI/2 + span / R / 2; [...txt].forEach((ch, i) => { a -= w[i] / 2 / R; x.save(); x.translate(N/2 + R*Math.cos(a), N/2 + R*Math.sin(a)); x.rotate(a - Math.PI/2); x.fillText(ch, 0, 0); x.restore(); a -= w[i] / 2 / R; });
      const star = (cx, cy, r) => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI/2 + i*Math.PI/5, rr = i % 2 ? r*.45 : r; x.lineTo(cx + rr*Math.cos(a), cy + rr*Math.sin(a)); } x.closePath(); x.fill(); };
      star(N*0.41, N*0.20, 40); star(N*0.5, N*0.185, 52); star(N*0.59, N*0.20, 40); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const tm = new THREE.CanvasTexture(m);
    // relieve: altura borrosa -> mapa de normales
    const S = 1024, sc = document.createElement('canvas'); sc.width = sc.height = S; const gs = sc.getContext('2d');
    gs.filter = 'blur(3px)'; gs.drawImage(hc, 0, 0, S, S);
    const hd = gs.getImageData(0, 0, S, S).data, out = gs.createImageData(S, S), od = out.data;
    const H = (x, y) => hd[(((y + S) % S) * S + ((x + S) % S)) * 4] / 255;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = (H(x - 1, y) - H(x + 1, y)) * 2.2, dy = (H(x, y - 1) - H(x, y + 1)) * 2.2, l = Math.hypot(dx, dy, 1), o = (y * S + x) * 4;
      od[o] = (dx / l * .5 + .5) * 255; od[o + 1] = (-dy / l * .5 + .5) * 255; od[o + 2] = (1 / l * .5 + .5) * 255; od[o + 3] = 255; }
    gs.filter = 'none'; gs.putImageData(out, 0, 0);
    const tn = new THREE.CanvasTexture(sc);
    return [t, tm, tn];
  }

  // Canto estriado como una moneda.
  function edgeNormal() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 8; const g = c.getContext('2d');
    for (let x = 0; x < 1024; x++) { const s = Math.sin(x / 1024 * Math.PI * 2 * 180); const r = 128 + s*90; g.fillStyle = `rgb(${r|0},128,255)`; g.fillRect(x, 0, 1, 8); }
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; return t;
  }

  const R = 1, T = 0.16;
  const geo = new THREE.CylinderGeometry(R, R, T, 160, 1, false);
  geo.rotateX(Math.PI / 2); // caras mirando a la cámara
  { // UV de las caras a partir de la posición: escudo derecho por delante, reverso derecho por detrás
    const pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const nz = nor.getZ(i), x = pos.getX(i) / R, y = pos.getY(i) / R;
      if (nz > .9) uv.setXY(i, x * .5 + .5, y * .5 + .5);
      else if (nz < -.9) uv.setXY(i, -x * .5 + .5, y * .5 + .5);
    }
    uv.needsUpdate = true;
  }

  Promise.all([document.fonts ? document.fonts.ready : 0,
    tex('assets/medal-color.png', true), tex('assets/medal-normal.webp'), tex('assets/medal-mr.webp')]).then(([, col, nor, mr]) => {
    const [bcol, bmr, bnor] = backTextures();
    const side = new THREE.MeshStandardMaterial({ color: 0xd9a63c, metalness: 1, roughness: .32, normalMap: edgeNormal(), normalScale: new THREE.Vector2(.9, .9) });
    const front = new THREE.MeshStandardMaterial({ map: col, normalMap: nor, normalScale: new THREE.Vector2(1.25, 1.25), roughnessMap: mr, metalnessMap: mr, roughness: 1, metalness: 1, envMapIntensity: 1.1 });
    const back = new THREE.MeshStandardMaterial({ map: bcol, normalMap: bnor, normalScale: new THREE.Vector2(1.4, 1.4), roughnessMap: bmr, metalnessMap: bmr, roughness: 1, metalness: 1, envMapIntensity: 1.2 });
    // CylinderGeometry: grupo 0 = canto, 1 = tapa superior (+y → +z tras rotar), 2 = tapa inferior.
    const medal = new THREE.Mesh(geo, [side, front, back]);
    const pivot = new THREE.Group(); pivot.add(medal); scene.add(pivot);
    wrap.classList.add('ready');

    const state = { flip: 0, lift: 0 };
    window.__medal = state; // main.js mueve flip (0→1) con el scroll
    let mx = 0, my = 0, tx = 0, ty = 0;
    addEventListener('pointermove', e => { tx = (e.clientX / innerWidth - .5); ty = (e.clientY / innerHeight - .5); }, { passive: true });

    function size() { const r = canvas.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; camera.updateProjectionMatrix(); }
    size(); addEventListener('resize', size);

    let visible = true;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
    const clock = new THREE.Clock();
    // Entrada: la medalla llega girando de canto.
    let intro = reduce ? 1 : 0;
    renderer.setAnimationLoop(() => {
      if (!visible) return;
      const t = clock.getElapsedTime();
      intro = Math.min(1, intro + 1/70);
      const e = 1 - Math.pow(1 - intro, 4);
      mx += (tx - mx) * .06; my += (ty - my) * .06;
      const idle = reduce ? 0 : Math.sin(t * .7) * .12;
      pivot.rotation.y = (1 - e) * -Math.PI * 1.5 + state.flip * Math.PI + idle + mx * .5;
      pivot.rotation.x = my * .35 + Math.sin(t * .5) * .04;
      pivot.position.y = reduce ? 0 : Math.sin(t * 1.1) * .05;
      const s = .82 + e * .18 + state.lift * .08;
      pivot.scale.setScalar(s);
      renderer.render(scene, camera);
    });
  }).catch(fail);
}
