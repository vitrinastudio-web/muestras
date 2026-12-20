/* RCD · portada WebGL «Sala de control»
   Logo de RCD extruido en metal, muro de monitores con el metraje real de los cinco canales,
   suelo con reflejo plano, haces de luz y polvo; posproceso con bloom, aberración y ruido de señal al cambiar de canal. */
import * as THREE from './vendor/three.module.min.js';

const zap = document.querySelector('.zap');
const raiz = document.documentElement;
const falla = e => { if (e) console.warn(e); raiz.classList.remove('gl'); window.RCDponer && window.RCDponer(window.RCDactual || 0, false); };

try { if (zap && raiz.classList.contains('gl')) arranca(); } catch (e) { falla(e); }

function arranca() {
  const movil = innerWidth < 760;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches || /captura/.test(location.search);
  const ligero = movil || (navigator.deviceMemory && navigator.deviceMemory < 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4);
  const datos = JSON.parse(document.getElementById('zapDatos').textContent);
  const COL = { sports: '#2f6bff', news: '#ff2d2d', ent: '#ffb21c', star: '#ff4fc2', yeveya: '#39b7ff' };
  const col = k => new THREE.Color(COL[datos[k].c] || '#ffffff');

  const cv = document.createElement('canvas');
  cv.className = 'zap__gl'; cv.setAttribute('aria-hidden', 'true');
  zap.prepend(cv);
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' });
  const DPR = Math.min(devicePixelRatio, ligero ? 1.25 : 1.75);
  r.setPixelRatio(DPR);

  let semilla = 7;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;

  /* ================= escena ================= */
  const esc = new THREE.Scene();
  esc.background = new THREE.Color(0x020306);
  esc.fog = new THREE.FogExp2(0x020306, .05);
  const cam = new THREE.PerspectiveCamera(30, 1, .05, 80);

  // entorno de estudio para los reflejos del metal: caja oscura con softboxes
  const pm = new THREE.PMREMGenerator(r);
  const envEsc = new THREE.Scene();
  envEsc.add(new THREE.Mesh(new THREE.BoxGeometry(30, 16, 30), new THREE.MeshBasicMaterial({ color: 0x07080b, side: THREE.BackSide })));
  const caja = (w, h, x, y, z, c, ry = 0, rx = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.rotation.set(rx, ry, 0); envEsc.add(m);
  };
  caja(14, 1.2, 0, 7.5, 0, new THREE.Color(6, 6, 6.4), 0, Math.PI / 2);
  caja(1.2, 9, -10, 1, 4, new THREE.Color(3.5, 3.6, 4), Math.PI / 2);
  caja(1.2, 9, 10, 1, 4, new THREE.Color(3.5, 3.6, 4), -Math.PI / 2);
  caja(18, 2.4, 0, 1.5, -14, new THREE.Color(1.6, 1.7, 2.2));
  caja(22, .9, 0, 3.6, 14, new THREE.Color(9, 9, 9.5), Math.PI);
  caja(2.6, 6, -5.5, 1.5, 12, new THREE.Color(3.2, 3.2, 3.4), Math.PI * .85);
  caja(2.4, 6, 6.5, 1.2, 12, new THREE.Color(2.6, 2.6, 2.8), -Math.PI * .85);
  caja(22, .35, 0, .6, 14, new THREE.Color(7, 7, 7.5), Math.PI);
  caja(22, 5, 0, -5, 14, new THREE.Color(.04, .045, .06), Math.PI);
  esc.environment = pm.fromScene(envEsc, .035).texture;

  /* ---------- logo extruido ---------- */
  const logo = new THREE.Group(), logoIn = new THREE.Group();
  logo.add(logoIn); esc.add(logo);
  const metal = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: .2, clearcoat: 1, clearcoatRoughness: .18, envMapIntensity: 2.2 });
  const canto = new THREE.MeshPhysicalMaterial({ color: 0xdfe2e8, metalness: 1, roughness: .16, envMapIntensity: 2.2 });
  const degradado = (w, h, conico) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    const g = conico && x.createConicGradient ? x.createConicGradient(-Math.PI / 4, w / 2, h / 2) : x.createLinearGradient(0, 0, w, 0);
    ['#00c2ff', '#2f6bff', '#7c4dff', '#ff3d8b', '#ff7a1a', '#ffd21c', '#4fe39a', '#00c2ff'].forEach((k, i, a) => g.addColorStop(i / (a.length - 1), k));
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    if (conico) { const rg = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); rg.addColorStop(0, 'rgba(255,255,255,.22)'); rg.addColorStop(.6, 'rgba(255,255,255,0)'); x.fillStyle = rg; x.fillRect(0, 0, w, h); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  let lente = null;
  fetch('assets/logo3d.json').then(x => x.json()).then(L => {
    const [cx0, cy0, cx1, cy1] = L.circ, [bx0, by0, bx1, by1] = L.bar;
    const S = 3.1 / L.w, ox = L.w / 2, oy = L.h / 2;
    const v2 = ([x, y]) => new THREE.Vector2(x - ox, oy - y);
    const grande = [], chico = [];
    L.shapes.forEach(s => {
      const xs = s.o.map(p => p[0]), ys = s.o.map(p => p[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      if (x0 >= cx0 - 2 && x1 <= cx1 + 2 && y0 >= cy0 - 2 && y1 <= cy1 + 2) return; // restos del círculo de color
      const sh = new THREE.Shape(s.o.map(v2));
      s.h.forEach(h => sh.holes.push(new THREE.Path(h.map(v2))));
      (y1 - y0 < 70 ? chico : grande).push(sh);
    });
    const g1 = new THREE.ExtrudeGeometry(grande, { depth: 46, bevelEnabled: true, bevelThickness: 7, bevelSize: 3.2, bevelSegments: ligero ? 2 : 5 });
    const g2 = new THREE.ExtrudeGeometry(chico, { depth: 10, bevelEnabled: true, bevelThickness: 1.4, bevelSize: .6, bevelSegments: 2 });
    g1.translate(0, 0, -23); g2.translate(0, 0, -5);
    const m1 = new THREE.Mesh(g1, [metal, canto]), m2 = new THREE.Mesh(g2, [metal, canto]);
    m2.position.z = 14;
    const rad = (cx1 - cx0) / 2;
    const lm = new THREE.MeshPhysicalMaterial({ map: degradado(512, 512, true), emissive: 0xffffff, roughness: .08, metalness: 0, clearcoat: 1, clearcoatRoughness: .04 });
    lm.emissiveMap = lm.map; lm.emissiveIntensity = .55;
    lente = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 30, 64), lm);
    lente.rotation.x = Math.PI / 2; lente.position.set((cx0 + cx1) / 2 - ox, oy - (cy0 + cy1) / 2, 4);
    const bm = new THREE.MeshStandardMaterial({ map: degradado(512, 16), emissive: 0xffffff, roughness: .3 });
    bm.emissiveMap = bm.map; bm.emissiveIntensity = .8;
    const barra = new THREE.Mesh(new THREE.BoxGeometry(bx1 - bx0, by1 - by0, 10), bm);
    barra.position.set((bx0 + bx1) / 2 - ox, oy - (by0 + by1) / 2, 14);
    logoIn.add(m1, m2, lente, barra);
    logoIn.scale.setScalar(S);
    listo();
  }).catch(falla);

  /* ---------- muro de monitores con el metraje real ---------- */
  const canales = datos.map(d => {
    const v = document.createElement('video');
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none'; v.crossOrigin = 'anonymous';
    v.dataset.src = `media/${d.v || d.c}-m.mp4`;
    const img = new THREE.TextureLoader().load(`media/${d.v || d.c}.jpg`);
    img.colorSpace = THREE.NoColorSpace;
    return { v, img, vt: null };
  });
  const texDe = k => {
    const c = canales[k];
    if (!quieto && c.v.readyState >= 2) {
      if (!c.vt) { c.vt = new THREE.VideoTexture(c.v); c.vt.colorSpace = THREE.NoColorSpace; }
      return c.vt;
    }
    return c.img;
  };
  const pantallaFS = `
  uniform sampler2D map; uniform vec4 rec; uniform float br,t,sem,ruido,activo; uniform vec3 tinte;
  varying vec2 vUv;
  float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
  void main(){
    vec2 uv=rec.xy+vUv*rec.zw;
    uv.x+=(h(vec2(floor(vUv.y*60.),floor(t*24.)+sem))-.5)*.05*ruido;
    vec3 c=pow(texture2D(map,uv).rgb,vec3(2.2));
    float l=dot(c,vec3(.2126,.7152,.0722));
    c=mix(vec3(l)*tinte*1.3,c,activo);
    c*=.93+.07*sin(vUv.y*420.+t*6.);
    float n=h(vUv*vec2(320.,180.)+floor(t*50.)+sem);
    c=mix(c,vec3(n)*.6,clamp(ruido,0.,1.));
    vec2 d=vUv-.5; c*=1.-dot(d,d)*1.4;
    gl_FragColor=vec4(c*br,1.);
  }`;
  const muro = new THREE.Group(); esc.add(muro);
  const pantallas = [];
  const COLS = ligero ? 7 : 9, FILAS = 4, PW = 1.28, PH = .72, GAP = .1, R = 11;
  const marcoGeo = new THREE.BoxGeometry(PW + .08, PH + .08, .14);
  const marcoMat = new THREE.MeshStandardMaterial({ color: 0x0b0c10, metalness: .6, roughness: .45 });
  const pGeo = new THREE.PlaneGeometry(PW, PH);
  for (let f = 0; f < FILAS; f++) for (let c = 0; c < COLS; c++) {
    const a = (c - (COLS - 1) / 2) * (PW + GAP) / R;
    const y = (f - (FILAS - 1) / 2) * (PH + GAP) + .7;
    const g = new THREE.Group();
    g.position.set(Math.sin(a) * R, y, -Math.cos(a) * R + R - 6.2);
    g.rotation.y = -a;
    const marco = new THREE.Mesh(marcoGeo, marcoMat); marco.position.z = -.075; g.add(marco);
    const k = (c + f * 2) % datos.length;
    const z = 1 + azar() * .8, w = 1 / z;
    const U = {
      map: { value: canales[k].img }, rec: { value: new THREE.Vector4(azar() * (1 - w), azar() * (1 - w), w, w) },
      br: { value: 1 }, t: { value: 0 }, sem: { value: azar() * 100 }, ruido: { value: 0 }, activo: { value: 0 }, tinte: { value: col(k) }
    };
    g.add(new THREE.Mesh(pGeo, new THREE.ShaderMaterial({ uniforms: U, fragmentShader: pantallaFS, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}' })));
    muro.add(g);
    pantallas.push({ U, k, g, dist: Math.hypot(c - (COLS - 1) / 2, (f - 1.5) * 1.6), base: .75 + azar() * .5 });
  }

  /* ---------- suelo con reflejo plano ---------- */
  const SUELO = -1.25;
  const rtR = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  const camR = new THREE.PerspectiveCamera();
  const sueloU = { tR: { value: rtR.texture }, res: { value: new THREE.Vector2(1, 1) }, tinte: { value: col(0) }, mR: { value: new THREE.Matrix4() } };
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.ShaderMaterial({
    uniforms: sueloU,
    vertexShader: 'varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform sampler2D tR;uniform vec2 res;uniform vec3 tinte;uniform mat4 mR;varying vec3 vP;
    float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
    void main(){
      vec4 q=mR*vec4(vP,1.); vec2 s=q.xy/q.w*.5+.5;
      float rg=(h(floor(vP.xz*40.))-.5)*.004;
      vec3 c=vec3(0.);
      for(int i=0;i<5;i++){float o=(float(i)-2.)*.004;c+=texture2D(tR,s+vec2(rg,o)).rgb;}
      c/=5.;
      float lejos=smoothstep(2.,14.,length(vP.xz-vec2(0.,2.)));
      c=c*.4*(1.-lejos*.85)+tinte*.012*(1.-lejos);
      gl_FragColor=vec4(c,1.);
    }`
  }));
  suelo.rotation.x = -Math.PI / 2; suelo.position.y = SUELO; esc.add(suelo);

  /* ---------- haces de luz y polvo ---------- */
  const hazMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { tinte: { value: col(0) }, k: { value: .1 } },
    vertexShader: 'varying vec2 vUv;varying vec3 vN;varying vec3 vV;void main(){vUv=uv;vN=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
    fragmentShader: 'uniform vec3 tinte;uniform float k;varying vec2 vUv;varying vec3 vN;varying vec3 vV;void main(){float e=pow(abs(dot(vN,vV)),2.);float a=pow(vUv.y,1.6)*e*k;gl_FragColor=vec4(mix(vec3(1.),tinte,.55)*a,1.);}'
  });
  const haces = [];
  [-3.4, -1.2, 1.2, 3.4].forEach((x, i) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(.05, 1.25, 8, 32, 1, true), hazMat);
    m.position.set(x, 3.1, -2.4 - (i % 2) * 1.2);
    esc.add(m); haces.push(m);
  });
  const NP = ligero ? 260 : 900;
  const pp = new Float32Array(NP * 3);
  for (let i = 0; i < NP; i++) { pp[i * 3] = (azar() - .5) * 12; pp[i * 3 + 1] = SUELO + azar() * 5; pp[i * 3 + 2] = -6 + azar() * 9; }
  const polvoG = new THREE.BufferGeometry(); polvoG.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const polvo = new THREE.Points(polvoG, new THREE.PointsMaterial({ size: .018, color: 0xbfc8ff, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending }));
  esc.add(polvo);
  const rim = new THREE.PointLight(col(0), 30, 12, 1.6); rim.position.set(0, 1.2, -2.2); esc.add(rim);
  const llave = new THREE.DirectionalLight(0xffffff, .6); llave.position.set(-3, 4, 5); esc.add(llave);

  /* ================= posproceso ================= */
  const rtA = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: ligero ? 0 : 4 });
  const rtB = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  const quad = (fs, U) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, fragmentShader: fs, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}' }))); return s; };
  const camQ = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const UB = { tA: { value: rtA.texture }, px: { value: new THREE.Vector2() } };
  const brillo = quad(`uniform sampler2D tA;uniform vec2 px;varying vec2 vUv;
    void main(){vec3 c=vec3(0.);float w=0.;
      for(int x=-3;x<=3;x++)for(int y=-3;y<=3;y++){vec2 o=vec2(float(x),float(y));float k=exp(-dot(o,o)/7.);vec3 s=texture2D(tA,vUv+o*px*3.).rgb;c+=max(s-vec3(.97),0.)*k;w+=k;}
      gl_FragColor=vec4(c/w*2.2,1.);}`, UB);
  const UF = { tA: { value: rtA.texture }, tB: { value: rtB.texture }, t: { value: 0 }, ruido: { value: 0 }, enc: { value: 1 }, tinte: { value: col(0) }, bl: { value: ligero ? 0 : 1 } };
  const final = quad(`uniform sampler2D tA,tB;uniform float t,ruido,enc,bl;uniform vec3 tinte;varying vec2 vUv;
    float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){
      vec2 uv=vUv; float g=ruido;
      uv.x+=(h(vec2(floor(uv.y*110.),floor(t*30.)))-.5)*.06*g;
      uv.y=fract(uv.y+g*g*.25*sin(t*9.));
      vec2 d=uv-.5; float r2=dot(d,d);
      float ab=.012*g;
      vec3 c=vec3(texture2D(tA,uv+d*ab).r,texture2D(tA,uv).g,texture2D(tA,uv-d*ab).b);
      c+=texture2D(tB,uv).rgb*bl*.15;
      c=aces(c*1.15);
      c=pow(c,vec3(1./2.2));
      float n=h(uv*vec2(720.,405.)+floor(t*60.));
      c=mix(c,vec3(n)*.85+tinte*.1,clamp(g*1.05,0.,1.));
      c*=.965+.035*sin(vUv.y*1100.);
      c+=(h(vUv*900.+fract(t))-.5)*.035;
      c*=1.-r2*.85;
      float e=smoothstep(0.,.5,enc),ap=mix(.002,.5,e*e);
      float m=1.-smoothstep(ap,ap+.004,abs(vUv.y-.5));
      c=mix(vec3(0.),c,m)+(1.-step(.98,enc))*m*(1.-e)*2.;
      gl_FragColor=vec4(c,1.);
    }`, UF);

  /* ================= estado ================= */
  let actual = window.RCDactual || 0, tCambio = -9, giro = 0, vivo = false;
  const reloj = new THREE.Clock();
  function enciende() {
    canales.forEach((c, j) => {
      if (!quieto && (!ligero || j === actual)) { if (!c.v.src) c.v.src = c.v.dataset.src; c.v.play().catch(() => {}); } else c.v.pause();
    });
  }
  zap.addEventListener('canal', e => {
    const k = e.detail.i; if (k === actual && vivo) return;
    actual = k; tCambio = reloj.getElapsedTime(); giro += Math.PI * 2;
    enciende();
  });

  const tam = () => {
    const w = zap.clientWidth, h = zap.clientHeight;
    r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    const W = Math.floor(w * DPR), H = Math.floor(h * DPR);
    rtA.setSize(W, H); rtB.setSize(W >> 2, H >> 2); rtR.setSize(W >> 1, H >> 1);
    UB.px.value.set(4 / W, 4 / H); sueloU.res.value.set(W, H);
    const estrecho = w < 760;
    logo.userData.base = estrecho ? new THREE.Vector3(0, 1.05, 0) : new THREE.Vector3(Math.min(2.25, w / h * 1.3), .95, 1.2);
    logo.userData.s = estrecho ? .5 : .72;
    cam.userData.z = estrecho ? 10.5 : 8.2;
  };
  tam(); addEventListener('resize', tam);
  const rat = new THREE.Vector2(), ratS = new THREE.Vector2();
  addEventListener('pointermove', e => rat.set(e.clientX / innerWidth - .5, e.clientY / innerHeight - .5), { passive: true });

  let visible = true, tUlt = -1;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(zap);
  const intro = !quieto && !sessionStorage.getItem('rcdGL');
  sessionStorage.setItem('rcdGL', '1');
  const tinteAct = col(actual);

  function listo() {
    raiz.classList.add('gl-listo');
    if (intro) { zap.classList.add('gl-intro'); setTimeout(() => zap.classList.remove('gl-intro'), 3200); }
    enciende(); vivo = true;
    r.setAnimationLoop(paso);
  }

  const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3);
  const mira = new THREE.Vector3();
  // scroll: la cámara se mete en el monitor del canal activo mientras «Lo último» sube como un telón
  const buceo = !quieto && innerWidth > 1080 && !document.querySelector('.hm');
  if (buceo) raiz.classList.add('gl-buceo');
  const objetivo = new THREE.Vector3(), dentro = new THREE.Vector3(), normal = new THREE.Vector3();
  let objK = -1, objP = null;
  const elige = () => {
    objK = actual; objP = null;
    pantallas.forEach(p => { if (p.k === actual && (!objP || p.dist < objP.dist)) objP = p; });
    if (!objP) return;
    objP.g.getWorldPosition(objetivo);
    normal.set(0, 0, 1).applyQuaternion(objP.g.getWorldQuaternion(new THREE.Quaternion()));
  };
  // destino del viaje: un plano limpio del set de Sports (sin rótulos), solo se carga al empezar a bajar
  let destV = null, destT = null;
  const destino = () => {
    if (destV) return destT;
    destV = document.createElement('video');
    Object.assign(destV, { muted: true, loop: true, playsInline: true, preload: 'auto', src: 'media/destino.mp4' });
    destV.play().catch(() => {});
    destT = new THREE.VideoTexture(destV); destT.colorSpace = THREE.NoColorSpace;
    return destT;
  };
  if (buceo) setTimeout(destino, 2500);
  const suave = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  function paso() {
    const t = quieto ? 6 : reloj.getElapsedTime();
    if (!visible && t - tUlt < 1) return; tUlt = t;
    const dc = t - tCambio;
    const ki = intro ? ease((t - .2) / 3.0) : 1;

    tinteAct.lerp(col(actual), .06);
    rim.color.copy(tinteAct); hazMat.uniforms.tinte.value.copy(tinteAct); sueloU.tinte.value.copy(tinteAct); UF.tinte.value.copy(tinteAct);

    // pantallas: el canal activo en color y más brillante; al cambiar, onda de estática desde el centro
    pantallas.forEach(p => {
      const mio = p.k === actual;
      p.U.map.value = texDe(p.k); p.U.t.value = t;
      p.U.activo.value += ((mio ? 1 : 0) - p.U.activo.value) * .08;
      p.U.tinte.value.copy(tinteAct);
      const onda = dc - p.dist * .045;
      const ri = intro ? Math.max(0, 1 - Math.max(0, t - .6 - p.dist * .08) / .4) : 0;
      p.U.ruido.value = onda > 0 && onda < .35 ? Math.sin(onda / .35 * Math.PI) : ri;
      p.U.br.value = (mio ? .95 : .42) * p.base * (.92 + .08 * Math.sin(t * 2 + p.U.sem.value));
    });

    // logo: llega en la intro, da una vuelta al cambiar de canal y sigue al ratón
    ratS.lerp(rat, .05);
    const b = logo.userData.base || new THREE.Vector3();
    logo.scale.setScalar((logo.userData.s || 1) * (.85 + .15 * ki));
    logo.position.set(b.x, b.y + Math.sin(t * .8) * .035, (1 - ki) * 1.2);
    const gz = ease(dc / 1.1);
    hazMat.uniforms.k.value = .035 + .012 * Math.sin(t * .7) + (1 - gz) * .1;
    logo.rotation.y = (giro - Math.PI * 2 * (1 - gz)) + ratS.x * .55 + Math.sin(t * .45) * .12 - (b.x > 0 ? .28 : 0) + (1 - ki) * -1.4;
    logo.rotation.x = ratS.y * .3 + Math.sin(t * .33) * .04 + (1 - ki) * .3;
    if (lente) lente.rotation.y = t * .6;
    // barrido especular: el reflejo recorre el metal, y pasa rápido al cambiar de canal
    esc.environmentRotation.y = Math.sin(t * .35) * .5 + (1 - gz) * 2.4;

    haces.forEach((m, i) => { m.rotation.z = (i - 1.5) * .12 + Math.sin(t * .3 + i) * .05; });
    if (!quieto) {
      const pa = polvoG.attributes.position.array;
      for (let i = 1; i < pa.length; i += 3) { pa[i] += .0016; if (pa[i] > SUELO + 5) pa[i] = SUELO; }
      polvoG.attributes.position.needsUpdate = true;
    }

    // cámara: travelling de la intro (pegada al metal → plano general), empujón en cada cambio, paralaje
    const sp = buceo ? Math.min(1, Math.max(0, scrollY / zap.clientHeight)) : 0;
    zap.style.setProperty('--sp', sp.toFixed(3));
    if (buceo && sp >= 1) return;
    if (objK !== actual) elige();
    if (buceo && sp > .01) destino();
    if (sp < .01) logo.visible = true;
    const d = suave(sp / .85);
    const zc = cam.userData.z || 8.2;
    const kick = dc > 0 && dc < 1.2 ? Math.sin(ease(dc / 1.2) * Math.PI) * .35 : 0;
    cam.position.set(ratS.x * .7 + (1 - ki) * (b.x + .6), .35 - ratS.y * .35 + (1 - ki) * .25, zc - kick - (1 - ki) * (zc - 2.6));
    mira.set(b.x * .2 + (1 - ki) * b.x * .8, .32 + (1 - ki) * (b.y - .32), 0);
    if (d > 0 && objP) {
      dentro.copy(objetivo).addScaledVector(normal, 1.8 + (1 - d) * 2);
      cam.position.lerp(dentro, d);
      mira.lerp(objetivo, Math.min(1, d * 1.6));
      objP.U.br.value = Math.max(objP.U.br.value, .95 + d * .25);
      if (d > .25) { const dt = destino(); if (destV.readyState >= 2) objP.U.map.value = dt; }
      if (!objP.rec0) objP.rec0 = objP.U.rec.value.clone();
      objP.U.rec.value.lerpVectors(objP.rec0, new THREE.Vector4(0, 0, 1, 1), d);
      logo.position.y += d * 1.4; logo.position.z -= d * 9; logo.rotation.x -= d * .35;
      logo.visible = d < .22;
    }
    cam.lookAt(mira); cam.updateMatrixWorld();

    // reflejo plano: misma cámara espejada respecto al suelo
    camR.copy(cam); camR.position.y = 2 * SUELO - cam.position.y;
    camR.lookAt(mira.x, 2 * SUELO - mira.y, mira.z);
    camR.projectionMatrix.copy(cam.projectionMatrix); camR.updateMatrixWorld();
    sueloU.mR.value.multiplyMatrices(camR.projectionMatrix, camR.matrixWorldInverse);
    suelo.visible = false; polvo.visible = false;
    r.setRenderTarget(rtR); r.render(esc, camR);
    suelo.visible = true; polvo.visible = true;

    const ri = intro ? Math.max(0, 1 - Math.max(0, t - .5) / .6) : 0;
    const rc = dc > 0 && dc < .35 ? Math.sin(dc / .35 * Math.PI) * .6 : 0;
    UF.ruido.value = Math.max(ri * .6, rc);
    UF.enc.value = intro ? Math.min(1, Math.max(0, (t - .55) / .7)) : 1;
    UF.t.value = t;

    r.setRenderTarget(rtA); r.render(esc, cam);
    if (!ligero) { r.setRenderTarget(rtB); r.render(brillo, camQ); }
    r.setRenderTarget(null); r.render(final, camQ);
  }
}
