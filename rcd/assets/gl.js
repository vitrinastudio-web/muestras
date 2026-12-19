/* RCD · portada WebGL: platós por canal, logo 3D y zapping con ruido de señal */
import * as THREE from './vendor/three.module.min.js';

const zap = document.querySelector('.zap');
const raiz = document.documentElement;
const falla = () => { raiz.classList.remove('gl'); window.RCDponer && window.RCDponer(window.RCDactual || 0, false); };

try { if (zap && raiz.classList.contains('gl')) arranca(); } catch (e) { console.warn(e); falla(); }

function arranca() {
  const movil = innerWidth < 760;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches || /captura/.test(location.search);
  const ligero = movil || (navigator.deviceMemory && navigator.deviceMemory < 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4);
  const datos = JSON.parse(document.getElementById('zapDatos').textContent);
  const COL = { sports: '#2f6bff', news: '#ff2d2d', ent: '#ffb21c', star: '#ff4fc2', yeveya: '#39b7ff' };

  const cv = document.createElement('canvas');
  cv.className = 'zap__gl'; cv.setAttribute('aria-hidden', 'true');
  zap.prepend(cv);
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: !ligero, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, ligero ? 1.25 : 2));
  r.autoClear = false;
  r.outputColorSpace = THREE.SRGBColorSpace;

  /* ---------- fondo: plató del canal ---------- */
  const fondo = new THREE.Scene(), camF = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const vacio = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); vacio.needsUpdate = true;
  const U = {
    tA: { value: vacio }, tB: { value: vacio }, aA: { value: 16 / 9 }, aB: { value: 16 / 9 },
    p: { value: 1 }, ruido: { value: 1 }, t: { value: 0 }, asp: { value: 1 },
    tinte: { value: new THREE.Color(COL.sports) }, raton: { value: new THREE.Vector2() }, enc: { value: 0 }
  };
  const fs = `
  precision highp float;
  uniform sampler2D tA,tB; uniform float aA,aB,p,ruido,t,asp,enc; uniform vec3 tinte; uniform vec2 raton;
  varying vec2 vUv;
  float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
  vec2 cubre(vec2 uv,float a){vec2 s=asp>a?vec2(1.,a/asp):vec2(asp/a,1.);return (uv-.5)*s/1.07+.5+raton*.012;}
  vec3 toma(sampler2D tx,float a,vec2 uv,float sp){
    vec2 c=cubre(uv,a);
    return vec3(texture2D(tx,c+vec2(sp,0.)).r,texture2D(tx,c).g,texture2D(tx,c-vec2(sp,0.)).b);}
  void main(){
    vec2 uv=vUv;
    float g=ruido;
    // rodillo vertical y desgarro horizontal mientras se cambia de canal
    float fila=floor(uv.y*90.);
    uv.x+=(h(vec2(fila,floor(t*30.)))-.5)*.08*g;
    uv.y=fract(uv.y+g*g*.35*sin(t*7.));
    float sp=.004+.02*g;
    vec3 a=toma(tA,aA,uv,sp), b=toma(tB,aB,uv,sp);
    vec3 col=mix(b,a,smoothstep(.35,.65,p));
    // gradación: sombras hacia el color del canal, un poco menos de saturación
    float l=dot(col,vec3(.299,.587,.114));
    col=mix(vec3(l),col,.88);
    col=mix(col,col*tinte*1.6,.18*(1.-l));
    col=pow(col,vec3(1.04));
    // estática
    float n=h(uv*vec2(640.,360.)+floor(t*60.));
    col=mix(col,vec3(n)*.9+tinte*.12,clamp(g*1.1,0.,1.));
    // líneas de barrido y grano
    col*=.94+.06*sin(vUv.y*900.);
    col+=(h(vUv*1000.+t)-.5)*.045;
    // viñeta
    vec2 d=vUv-.5; col*=1.-dot(d,d)*.9;
    // encendido de televisor: línea que se abre
    float e=smoothstep(0.,.5,enc), ab=mix(.002,.5,e*e);
    float m=1.-smoothstep(ab,ab+.004,abs(vUv.y-.5));
    col=mix(vec3(0.),col,m)+ (1.-step(.98,enc))*m*(1.-e)*2.;
    gl_FragColor=vec4(col,1.);
  }`;
  fondo.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: U, fragmentShader: fs, depthTest: false,
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}'
  })));

  /* ---------- logo 3D: capas apiladas del logotipo ---------- */
  const esc = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 50); cam.position.z = 6;
  const logo = new THREE.Group(); esc.add(logo);
  const capas = [];
  new THREE.TextureLoader().load(document.querySelector('.zap').dataset.logo, tx => {
    tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    const ar = tx.image.width / tx.image.height, W = 1.5, H = W / ar;
    const geo = new THREE.PlaneGeometry(W, H);
    const N = ligero ? 14 : 30, prof = .16;
    for (let i = 0; i < N; i++) {
      const frente = i === N - 1;
      const m = new THREE.MeshBasicMaterial({
        map: tx, transparent: true, alphaTest: .45, depthWrite: true,
        color: frente ? 0xffffff : new THREE.Color().setScalar(.16 + .22 * (i / N))
      });
      const pl = new THREE.Mesh(geo, m);
      pl.position.z = -prof / 2 + prof * i / (N - 1);
      pl.userData.z = pl.position.z;
      logo.add(pl); capas.push(pl);
    }
    // brillo especular que barre el frente
    const brillo = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { map: { value: tx }, s: { value: -1 } },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform sampler2D map;uniform float s;varying vec2 vUv;void main(){vec4 c=texture2D(map,vUv);float b=exp(-pow((vUv.x-vUv.y*.4-s)*7.,2.));gl_FragColor=vec4(vec3(b*.9),c.a*b);}'
    }));
    brillo.position.z = prof / 2 + .002; logo.add(brillo); logo.userData.brillo = brillo;
    listo();
  }, undefined, falla);

  /* ---------- texturas de cada plató (vídeo con póster) ---------- */
  const canales = datos.map(d => {
    const v = document.createElement('video');
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none'; v.crossOrigin = 'anonymous';
    v.dataset.src = `media/set-${d.c}${ligero ? '-m' : ''}.mp4`;
    const img = new THREE.TextureLoader().load(`media/set-${d.c}.jpg`, x => { x.userData.ok = 1; });
    img.colorSpace = THREE.SRGBColorSpace;
    return { d, v, img, vt: null };
  });
  const tex = k => {
    const c = canales[k];
    if (!quieto && c.v.readyState >= 2) {
      if (!c.vt) { c.vt = new THREE.VideoTexture(c.v); c.vt.colorSpace = THREE.SRGBColorSpace; }
      return [c.vt, (c.v.videoWidth / c.v.videoHeight) || 16 / 9];
    }
    return [c.img, 16 / 9];
  };

  let actual = window.RCDactual || 0, previo = actual, tCambio = -9, giro = 0, vivo = false;
  function enciende(k) {
    canales.forEach((c, j) => {
      if (j === k && !quieto) { if (!c.v.src) c.v.src = c.v.dataset.src; c.v.play().catch(() => {}); }
      else if (j !== previo) c.v.pause();
    });
  }
  zap.addEventListener('canal', e => {
    const k = e.detail.i; if (k === actual && vivo) return;
    previo = actual; actual = k; tCambio = reloj.getElapsedTime(); giro += Math.PI * 2;
    U.tinte.value.set(COL[datos[k].c] || '#ffffff');
    enciende(k);
  });

  /* ---------- tamaño, ratón y bucle ---------- */
  const tam = () => {
    const w = zap.clientWidth, h = zap.clientHeight;
    r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); U.asp.value = w / h;
    const ancho = w < 760;
    logo.userData.base = ancho ? new THREE.Vector3(0, .32, 0) : new THREE.Vector3(w / h * .6, .62, 0);
    logo.userData.s = ancho ? .56 : .92;
  };
  tam(); addEventListener('resize', tam);
  const rat = new THREE.Vector2(), ratS = new THREE.Vector2();
  addEventListener('pointermove', e => { rat.set(e.clientX / innerWidth - .5, e.clientY / innerHeight - .5); }, { passive: true });

  const reloj = new THREE.Clock();
  let tIntro = 0, visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(zap);
  const intro = !quieto && !sessionStorage.getItem('rcdGL');
  sessionStorage.setItem('rcdGL', '1');

  function listo() {
    raiz.classList.add('gl-listo');
    if (intro) { zap.classList.add('gl-intro'); setTimeout(() => zap.classList.remove('gl-intro'), 2300); }
    U.tinte.value.set(COL[datos[actual].c]);
    enciende(actual); vivo = true;
    r.setAnimationLoop(paso);
  }

  function paso() {
    if (!visible && vivo && tIntro > 3) return;
    const t = quieto ? 3 : reloj.getElapsedTime(); tIntro = t;
    U.t.value = t;
    // texturas: la actual sobre la anterior
    const [ta, aa] = tex(actual), [tb, ab] = tex(previo);
    U.tA.value = ta; U.aA.value = aa; U.tB.value = tb; U.aB.value = ab;
    const dc = t - tCambio;
    U.p.value = Math.min(1, dc / .42);
    // ruido: fuerte en la intro, golpe corto en cada cambio
    const ri = intro ? Math.max(0, 1 - Math.max(0, t - 1.1) / .5) : 0;
    const rc = dc < .5 ? Math.sin(Math.min(1, dc / .5) * Math.PI) * .85 : 0;
    U.ruido.value = Math.max(ri * .55, rc);
    U.enc.value = intro ? Math.min(1, Math.max(0, (t - 1.15) / .7)) : 1;
    ratS.lerp(rat, .05); U.raton.value.copy(ratS);

    // logo: entra desde lejos con las capas separadas y se asienta a la derecha
    const b = logo.userData.base || new THREE.Vector3();
    const ki = intro ? Math.min(1, t / 1.6) : 1, e = 1 - Math.pow(1 - ki, 3);
    const s = (logo.userData.s || 1) * (intro ? 1.9 - .9 * e : 1);
    logo.scale.setScalar(s);
    logo.position.set(b.x * e, b.y * e + Math.sin(t * .8) * .04, (1 - e) * 1.5);
    const gz = Math.min(1, dc / .9), ge = gz < 1 ? 1 - Math.pow(1 - gz, 3) : 1;
    logo.rotation.y = (giro - Math.PI * 2 * (1 - ge)) + ratS.x * .9 + Math.sin(t * .5) * .18 + (1 - e) * -1.2;
    logo.rotation.x = ratS.y * .5 + Math.sin(t * .37) * .06;
    capas.forEach((c, i) => { c.position.z = c.userData.z * (1 + (1 - e) * 18 * (i % 2 ? 1 : -1)); c.material.opacity = e; });
    const br = logo.userData.brillo;
    if (br) br.material.uniforms.s.value = ((t * .35) % 1.8) - .4 + (dc < 1 ? 0 : 0);

    r.clear(); r.render(fondo, camF); r.clearDepth(); r.render(esc, cam);
  }
}
