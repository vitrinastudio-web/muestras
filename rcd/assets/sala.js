/* RCD · portada «Control central»
   Una sala de control de cine (decorado) cuyos 15 monitores emiten el metraje real de los cinco canales.
   El visitante es el realizador: corta a programa (PGM) con la mesa, y la luz de la sala cambia con lo que sale al aire.
   Al bajar, la cámara entra en el monitor de programa. */
import * as THREE from './vendor/three.module.min.js';

const zap = document.querySelector('.zap');
const raiz = document.documentElement;
const falla = e => { if (e) console.warn(e); raiz.classList.remove('gl'); window.RCDponer && window.RCDponer(window.RCDactual || 0, false); };

try { if (zap && raiz.classList.contains('gl')) arranca(); } catch (e) { falla(e); }

function arranca() {
  const movil = innerWidth < 760;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches || /captura/.test(location.search);
  const ligero = movil || (navigator.deviceMemory && navigator.deviceMemory < 4);
  const datos = JSON.parse(document.getElementById('zapDatos').textContent);
  const COL = { sports: '#2f6bff', news: '#ff2d2d', ent: '#ffb21c', star: '#ff4fc2', yeveya: '#39b7ff' };
  const col = k => new THREE.Color(COL[datos[k].c] || '#ffffff');

  const cv = document.createElement('canvas');
  cv.className = 'zap__gl'; cv.setAttribute('aria-hidden', 'true');
  zap.prepend(cv);
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' });
  r.outputColorSpace = THREE.LinearSRGBColorSpace;
  const DPR = Math.min(devicePixelRatio, ligero ? 1.5 : 2);
  r.setPixelRatio(DPR);

  const CAJAS = [[0.10147, 0.16471, 0.15, 0.15163], [0.26324, 0.16471, 0.15, 0.15163], [0.425, 0.16471, 0.15, 0.15163], [0.58676, 0.16471, 0.15, 0.15163], [0.74853, 0.16471, 0.15, 0.15163], [0.10294, 0.33987, 0.15, 0.15163], [0.26471, 0.33987, 0.14853, 0.15163], [0.425, 0.33987, 0.15, 0.15163], [0.58676, 0.33987, 0.14853, 0.15163], [0.74706, 0.33987, 0.15, 0.15163], [0.10441, 0.51242, 0.14853, 0.15163], [0.26471, 0.51242, 0.14853, 0.15163], [0.425, 0.51242, 0.14853, 0.14902], [0.58676, 0.51242, 0.14853, 0.14902], [0.74706, 0.51242, 0.14853, 0.15163]];

  const ld = new THREE.TextureLoader();
  let pend = 4;
  let TRK = null; fetch('media/sala/track.json').then(r => r.json()).then(j => { TRK = j; U.a0.value.set(j.a0[0], j.a0[1]); }).catch(() => {});
  const hecho = () => { if (--pend === 0) listo(); };
  const img = (u, cb) => { const t = ld.load(u, cb, undefined, falla); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; };
  const tL = img('media/sala/luz.png', hecho), tPf = img('media/sala/plato.jpg', hecho), tM = img('media/sala/mapa.png', hecho), tG = img('img/logo-rcd.png', hecho);

  const vid = src => {
    const v = document.createElement('video');
    Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'auto', crossOrigin: 'anonymous' });
    v.setAttribute('muted', ''); if (src) v.src = src;
    const t = new THREE.VideoTexture(v); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
    return { v, t };
  };
  const muro = vid(movil ? 'media/sala/muro-m.mp4' : 'media/sala/muro.mp4');
  const plato = vid(movil ? 'media/sala/sala-m.mp4?v=4' : 'media/sala/sala.mp4?v=4');
  const pgm = [vid(), vid()];
  const PGMV = movil ? { news: 'pgm-news' } : { news: 'pgm-news', sports: 'sports-ig' };
  const src = k => `media/${PGMV[datos[k].c] || datos[k].v || datos[k].c}${movil ? '-m' : ''}.mp4`;
  let lado = 0;
  const buceo = !quieto && innerWidth > 1080 && !document.querySelector('.hm');
  let dest = null;
  const destino = () => { if (!dest) { dest = vid('media/destino.mp4'); dest.v.play().catch(() => {}); U.tD.value = dest.t; } };

  const negro = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); negro.needsUpdate = true;
  const U = {
    tP: { value: plato.t }, tPf: { value: tPf }, vivoP: { value: 0 }, trk: { value: new THREE.Vector4(0, 0, 1, 1) }, a0: { value: new THREE.Vector2(0, 0) }, tL: { value: tL }, tM: { value: tM }, tG: { value: tG }, tW: { value: muro.t },
    tA: { value: negro }, tB: { value: negro }, tD: { value: negro }, tV: { value: negro }, pv: { value: 0 }, pvi: { value: movil ? 12 : 9 },
    caja: { value: CAJAS.map(c => new THREE.Vector4(...c)) },
    res: { value: new THREE.Vector2(1, 1) }, t: { value: 0 }, intro: { value: 9 }, ab: { value: 0 },
    ruido: { value: 0 }, flash: { value: 0 }, sp: { value: 0 }, dd: { value: 0 }, tinte: { value: col(window.RCDactual || 0) },
    par: { value: new THREE.Vector2() }, movil: { value: movil ? 1 : 0 }
  };

  const mat = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `
precision highp float;
uniform sampler2D tP,tPf,tL,tM,tG,tW,tA,tB,tD,tV;
uniform vec4 trk; uniform vec2 a0; uniform float vivoP;
uniform vec4 caja[15];
uniform vec2 res,par; uniform float t,intro,ab,ruido,flash,sp,dd,movil,pv,pvi; uniform vec3 tinte;
varying vec2 vUv;
float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
vec3 I(sampler2D s,vec2 p){return texture2D(s,vec2(p.x,1.-p.y)).rgb;}
vec3 sinRGB(vec3 c){return pow(c,vec3(2.2));}
vec4 cajaDe(float id){vec4 b=caja[0];for(int i=0;i<15;i++){if(float(i)==id)b=caja[i];}return b;}
vec3 feed(float id,vec2 q){
  vec2 tl=vec2(mod(id,5.),floor(id/5.));
  vec2 qc=vec2(.13,.06)+q*vec2(.74,.72);
  return I(tW,(tl+qc)/vec2(5.,3.));
}
vec3 programa(vec2 q){
  vec2 qq=vec2(.05,.03)+q*vec2(.9,.8); qq.x+=(h(vec2(floor(q.y*90.),floor(t*30.)))-.5)*.06*ruido;
  vec3 a=I(tA,qq),b=I(tB,qq);
  vec3 c=mix(a,b,ab);
  float n=h(q*vec2(300.,170.)+floor(t*60.));
  return mix(c,vec3(n),ruido*.65);
}
void main(){
  float aP=1.7778, aS=res.x/res.y;
  vec2 fr=vec2(vUv.x,1.-vUv.y);
  vec2 win=aS>aP?vec2(1.,aP/aS):vec2(aS/aP,1.);
  vec2 cen=vec2(.5,.5);
  if(movil>.5){win*=1.22;cen=vec2(.5,.63);} else {win*=.94;cen=vec2(.5,.535);}
  cen+=par*vec2(.012,.008);
  vec2 g0=caja[1].xy, g1=caja[8].xy+caja[8].zw;
  vec4 b7=vec4(g0,g1-g0); vec2 c7=b7.xy+b7.zw*.5;
  // la cámara se mueve: el bloque de programa en coordenadas del vídeo
  vec4 tk=vivoP>.5?trk:vec4(a0,1.,1.);
  // en el móvil el muro se queda quieto (la cámara se compensa) y solo se mueve la profundidad
  float cp=movil>.5?1.:.85;
  cen=mix(cen,tk.xy+(cen-a0)/tk.zw,cp); win/=mix(vec2(1.),tk.zw,cp);
  vec2 c7v=tk.xy+(c7-a0)/tk.zw; vec2 b7v=b7.zw/tk.zw;
  float kE=min(b7v.x/win.x,b7v.y/win.y)*.985;
  float e=dd*.6; float k=exp(mix(0.,log(kE),e));
  vec2 c=mix(cen,c7v,smoothstep(0.,.75,e));
  win*=k;
  vec2 pq=c+(fr-.5)*win;
  vec2 p=a0+(pq-tk.xy)*tk.zw;

  vec3 raw=vivoP>.5?I(tP,clamp(pq,0.,1.)):I(tPf,clamp(pq,0.,1.));
  // el vídeo llega ya limpio: pantallas en negro y sin derrame verde (recorte hecho fuera, a resolución completa)
  vec3 col=sinRGB(raw)*.07;
  float fuera=max(smoothstep(.985,1.06,pq.y),smoothstep(.015,-.06,pq.y));
  vec3 m=I(tM,p);
  float msk=m.r; float id=floor(m.g*255./16.+.5)-1.;

  // luz de la sala: la emiten los monitores
  vec3 lm=vec3(0.);
  for(int i=0;i<5;i++){lm+=I(tW,vec2((float(i)+.5)/5.,.5));lm+=I(tW,vec2((float(i)+.5)/5.,.17));}
  lm=sinRGB(lm/10.);
  vec3 lp=sinRGB((I(tA,vec2(.5))*(1.-ab)+I(tB,vec2(.5))*ab+I(tA,vec2(.3,.4))*(1.-ab)+I(tB,vec2(.7,.6))*ab)*.5);
  float L=I(tL,p).r;
  vec3 luz=(lm*.25+lp*1.1+sinRGB(tinte)*flash*.7);
  col+=L*luz*1.6*(1.-dd);

  vec2 g0b=caja[1].xy, g1b=caja[8].xy+caja[8].zw;
  vec2 bq=(p-g0b)/(g1b-g0b);
  bool enBloque=bq.x>=0.&&bq.x<=1.&&bq.y>=0.&&bq.y<=1.;
  if(enBloque){ msk=1.; id=7.; }
  vec2 bd=abs(p-(g0b+g1b)*.5)-(g1b-g0b)*.5;
  float marco=max(bd.x/aP,bd.y);
  if(marco>0.&&marco<.006) col*=.18;
  if(msk>.01&&id>=0.){
    vec4 b=cajaDe(id);
    vec2 q=(p-b.xy)/b.zw;
    bool enPGM=(id==1.||id==2.||id==3.||id==6.||id==7.||id==8.);
    vec3 s;
    if(enPGM){ s=programa((p-b7.xy)/b7.zw); }
    else if(id==pvi){ vec2 qv=vec2(.05,.03)+q*vec2(.9,.8); s=I(tV,qv); s=mix(s,vec3(h(q*vec2(240.,140.)+floor(t*50.))),pv*.5); }
    else { s=feed(id,q); float g=dot(s,vec3(.3,.59,.11)); s=mix(vec3(g),s,.85)*.82; }
    // cartel de arranque: el logo de RCD ocupa el muro y se rompe pantalla a pantalla
    vec2 w0=caja[0].xy, w1=caja[14].xy+caja[14].zw; vec2 wc=(w0+w1)*.5+vec2(movil>.5?0.:.014,0.);
    float sx=min(w1.x-w0.x,win.x/k*.92)*.62;
    vec2 lu=(p-wc)/vec2(sx,sx*aP/2.84)+.5;
    vec4 lg=texture2D(tG,vec2(lu.x,1.-lu.y));
    float dentroL=step(0.,lu.x)*step(lu.x,1.)*step(0.,lu.y)*step(lu.y,1.);
    vec3 cart=vec3(.012)+lg.rgb*lg.a*dentroL*1.1;
    float orden=abs(mod(id,5.)-2.)*.18+floor(id/5.)*.12+h(vec2(id,3.))*.15;
    if(enPGM) orden=.75;
    float rv=smoothstep(0.,.22,intro-1.35-orden);
    float est=(1.-abs(rv*2.-1.))*step(.001,rv)*step(rv,.999);
    s=sinRGB(mix(cart,s,rv));
    s=mix(s,vec3(h(q*vec2(240.,140.)+floor(t*50.)+id)),est*.8);
    s*=.95+.05*sin(q.y*b.w*res.y*2.6/k);
    s*=enPGM?1.25:1.1;
    col=mix(col,s,msk);
  }
  // tally: rojo en programa, verde en previo
  vec2 dq=abs(p-c7)-b7.zw*.5;
  float de=max(dq.x/aP,dq.y);
  float tv=smoothstep(.85,1.,intro-1.9);
  if(de>0.) col+=vec3(1.,.04,.03)*exp(-de*180.)*.9*(1.-dd)*tv;
  vec4 b12=cajaDe(pvi); vec2 dq2=abs(p-(b12.xy+b12.zw*.5))-b12.zw*.5;
  float de2=max(dq2.x/aP,dq2.y);
  if(de2>0.) col+=vec3(.1,1.,.3)*exp(-de2*220.)*(.35+pv*.9)*(1.-dd)*tv;

  // velo para el titular: abajo a la izquierda, como en un cartel de cine
  float velo=smoothstep(.42,.95,fr.y)*(1.-smoothstep(.35,1.05,fr.x)*.55);
  col*=1.-velo*.78*(1.-dd);
  // acabado: grano, viñeta, contraste
  float v=smoothstep(1.25,.25,length((vUv-.5)*vec2(aS/1.6,1.)));
  col*=mix(.82,1.,v);
  col=pow(col,vec3(1./2.2));
  col=(col-.5)*1.06+.5;
  col+=(h(vUv*res+fract(t*7.3)*100.)-.5)*.045;
  col*=1.-fuera*.92;
  float apag=smoothstep(.0,.9,intro);
  gl_FragColor=vec4(col*mix(apag,1.,dd),1.);
}`
  });
  const esc = new THREE.Scene();
  esc.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
  const cam = new THREE.Camera();

  let alAire = window.RCDactual || 0;
  let actual = window.RCDactual || 0, tCambio = -9, vivo = false, abObj = 0, enPrevio = -1, tPv = -9;
  const reloj = new THREE.Clock();
  // mesa de realización: el canal elegido entra en PREVIO (verde) y con TAKE pasa a PROGRAMA (rojo)
  const previo = (k, cb) => {
    const sig = pgm[lado ^ 1];
    if (enPrevio !== k) { sig.v.src = src(k); enPrevio = k; }
    sig.v.play().catch(() => {});
    const ok = () => { if (sig.v.readyState >= 2) { U.tV.value = sig.t; tPv = reloj.getElapsedTime(); rotula(); cb && cb(); } else setTimeout(ok, 50); };
    ok();
  };
  const take = k => {
    lado ^= 1;
    U[lado ? 'tB' : 'tA'].value = pgm[lado].t;
    abObj = lado; tCambio = reloj.getElapsedTime();
    U.tinte.value.copy(col(k));
    // tras el corte, el previo se queda con lo que salía al aire (como en una mesa real)
    U.tV.value = pgm[lado ^ 1].t; enPrevio = antes; alAire = k; rotula();
    window.RCDui && window.RCDui(k); zap.style.setProperty('--ck', ['#2f6bff','#ff2d2d','#ffb21c','#ff4fc3','#38b8ff'][['sports','news','ent','star','yeveya'].indexOf(datos[k].c)] || '#ff2d2d'); zap.classList.remove('corte'); void zap.offsetWidth; zap.classList.add('corte'); const tl = zap.querySelector('.tally'); if (tl) tl.lastChild.textContent = 'AL AIRE · CAM 0' + (k + 1);
  };
  let antes = actual;
  const corta = k => { previo(k, () => setTimeout(() => { take(k); antes = k; }, 420)); };
  zap.addEventListener('canal', e => { const k = e.detail.i; if (k === actual && vivo) return; antes = actual; actual = k; corta(k); });

  // rótulos del multiview: fuente debajo de cada monitor, PGM/PVW y reloj de estudio (hora de Ecuador)
  const PV = movil ? 12 : 9;
  const NOMBRE = { sports: 'SPORTS', news: 'NEWS', ent: 'ENTRET.', star: 'STAR PRIDE', yeveya: 'YEVEYA' };
  const TILE = ['ent', 'sports', 'star', 'news', 'yeveya', 'sports', 'star', 'sports', 'ent', 'yeveya', 'news', 'star', 'sports', 'yeveya', 'ent'];
  zap.insertAdjacentHTML('beforeend','<span class="tally tally--d" aria-hidden="true"><i></i>AL AIRE · CAM 01</span><span class="barrido" aria-hidden="true"></span><span class="marco-pgm" aria-hidden="true"></span>'); const capa = document.createElement('div'); capa.className = 'mv'; capa.setAttribute('aria-hidden', 'true');
  zap.appendChild(capa);
  const eti = {};
  const pon = (key, x, y, txt, cls) => { const d = document.createElement('span'); d.className = 'mv__t ' + (cls || ''); d.textContent = txt; capa.appendChild(d); eti[key] = { d, x, y }; };
  CAJAS.forEach((c, i) => { if ([1, 2, 3, 6, 7, 8, PV].includes(i)) return; pon(i, c[0] + .004, c[1] + c[3] + .006, `IN ${String(i + 1).padStart(2, '0')} · ${NOMBRE[TILE[i]]}`); });
  const g0 = CAJAS[1], g1 = CAJAS[8];
  pon('pgm', g0[0] + .002, g1[1] + g1[3] + .008, '', 'mv__t--pgm');
  pon('reloj', g1[0] + g1[2] - .002, g1[1] + g1[3] + .008, '', 'mv__t--reloj');
  pon('pvw', CAJAS[PV][0] + .004, CAJAS[PV][1] + CAJAS[PV][3] + .006, '', 'mv__t--pvw');
  const nom = k => datos[k] ? datos[k].nom.toUpperCase() : '';
  function rotula() {
    eti.pgm.d.textContent = '● PGM · ' + nom(alAire);
    eti.pvw.d.textContent = 'PVW · ' + (enPrevio >= 0 ? nom(enPrevio) : '—');
  }
  const fmt = new Intl.DateTimeFormat('es-EC', { timeZone: 'America/Guayaquil', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const tic = () => { eti.reloj.d.textContent = 'GYE ' + fmt.format(new Date()); };
  tic(); setInterval(tic, 1000);
  let geo = { win: [1, 1], cen: [.5, .5] };
  // multivisión interactivo (ordenador): pasar por un monitor lo pone en PREVIO (verde); clic, lo corta al aire; clic en el programa, entra al canal
  let hov = -1, hovK = -1;
  const caja = document.createElement('span'); caja.className = 'mv__caja'; capa.appendChild(caja);
  const pista = document.createElement('span'); pista.className = 'mv__pista'; pista.textContent = 'Toca un monitor para ponerlo al aire'; capa.appendChild(pista);
  const BIG = [1, 2, 3, 6, 7, 8];
  const hit = e => {
    if (!geo.T || U.dd.value > .05) return -1;
    const zr = zap.getBoundingClientRect(), X = (e.clientX - zr.left) / geo.w, Y = (e.clientY - zr.top) / geo.h;
    const ex = (X - .5) * geo.win[0] + geo.cen[0], ey = (Y - .5) * geo.win[1] + geo.cen[1];
    const px = geo.A.x + (ex - geo.T.x) * geo.T.z, py = geo.A.y + (ey - geo.T.y) * geo.T.w;
    const i = CAJAS.findIndex(c => px >= c[0] && px <= c[0] + c[2] && py >= c[1] && py <= c[1] + c[3]);
    return i < 0 ? -1 : (BIG.includes(i) ? 1 : i);
  };
  const kDe = i => i === 1 ? alAire : datos.findIndex(d => d.c === TILE[i]);
  const libre = e => !e.target.closest('a,button,input,h1,p,.zap__txt,.mando,.cab');
  if (!movil) {
    let tHov = 0;
    zap.addEventListener('pointermove', e => {
      const i = libre(e) ? hit(e) : -1; if (i === hov) return; hov = i; zap.style.cursor = i >= 0 ? 'pointer' : '';
      caja.classList.toggle('es-pgm', i === 1);
      const k = i >= 0 ? kDe(i) : -1; clearTimeout(tHov);
      if (i > 1 && k >= 0 && k !== alAire && k !== hovK) tHov = setTimeout(() => { hovK = k; previo(k); }, 140);
    });
    zap.addEventListener('pointerleave', () => { hov = -1; zap.style.cursor = ''; });
    zap.addEventListener('click', e => {
      if (!libre(e)) return; const i = hit(e); if (i < 0) return; const k = kDe(i); if (k < 0) return;
      pista.classList.add('fuera');
      if (i === 1) { const u = datos[alAire] && datos[alAire].url; if (u) location.href = u; return; }
      zap.classList.add('quieto'); window.RCDponer && window.RCDponer(k, true);
    });
  }
  const tit = zap.querySelector('h1, h2');
  const coloca = () => {
    const zr = zap.getBoundingClientRect(), tr0 = tit ? tit.getBoundingClientRect() : null;
    const tR = tr0 ? { left: tr0.left - zr.left, right: tr0.right - zr.left, top: tr0.top - zr.top, bottom: tr0.bottom - zr.top } : null;
    const w = zap.clientWidth, h = zap.clientHeight, aS = w / h, aP = 1.7778;
    let win = aS > aP ? [1, aP / aS] : [aS / aP, 1]; win = win.map(v => v * (movil ? 1.22 : .94));
    const cen = [.5 + ratS.x * .012, (movil ? .63 : .535) + ratS.y * .008];
    if (U.vivoP.value > .5) { const T0 = U.trk.value, A0 = U.a0.value, q = movil ? 1 : .85, mx = (x, y) => x + (y - x) * q; cen[0] = mx(cen[0], T0.x + (cen[0] - A0.x) / T0.z); cen[1] = mx(cen[1], T0.y + (cen[1] - A0.y) / T0.w); win = [win[0] / mx(1, T0.z), win[1] / mx(1, T0.w)]; }
    const T = U.vivoP.value > .5 ? U.trk.value : { x: U.a0.value.x, y: U.a0.value.y, z: 1, w: 1 }, A = U.a0.value;
    for (const k in eti) { const e = eti[k]; const ex = T.x + (e.x - A.x) / T.z, ey = T.y + (e.y - A.y) / T.w; const X = ((ex - cen[0]) / win[0] + .5) * w, Y = ((ey - cen[1]) / win[1] + .5) * h;
      e.d.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)` + (k === 'reloj' ? ' translateX(-100%)' : '');
      const ew = e.w || (e.w = e.d.offsetWidth || 90), x0 = k === 'reloj' ? X - ew : X;
      const bajoTit = tit && X < tR.right && x0 + ew > tR.left && Y + 12 > tR.top && Y < tR.bottom;
      e.d.style.visibility = (x0 < 2 || x0 + ew > w - 2 || bajoTit) ? 'hidden' : ''; }
    geo = { win, cen, T, A, w, h };
    if (hov >= 0) { const c = CAJAS[hov], P = (x, y) => [((T.x + (x - A.x) / T.z - cen[0]) / win[0] + .5) * w, ((T.y + (y - A.y) / T.w - cen[1]) / win[1] + .5) * h];
      const p0 = P(c[0], c[1]), p1 = P(c[0] + c[2], c[1] + c[3]); caja.style.transform = `translate(${p0[0].toFixed(1)}px,${p0[1].toFixed(1)}px)`; caja.style.width = (p1[0] - p0[0]).toFixed(1) + 'px'; caja.style.height = (p1[1] - p0[1]).toFixed(1) + 'px'; caja.style.opacity = 1; }
    else caja.style.opacity = 0;
  };

  const tam = () => {
    const w = zap.clientWidth, h = zap.clientHeight;
    r.setSize(w, h, false); U.res.value.set(w * DPR, h * DPR);
  };
  tam(); addEventListener('resize', tam);
  const rat = new THREE.Vector2(), ratS = new THREE.Vector2();
  addEventListener('pointermove', e => rat.set(e.clientX / innerWidth - .5, e.clientY / innerHeight - .5), { passive: true });
  let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(zap);
  const intro = !quieto && !sessionStorage.getItem('rcdGL');
  sessionStorage.setItem('rcdGL', '1');
  if (buceo) raiz.classList.add('gl-buceo');

  let fN = 0;
  const marca = (now, md) => { fN = Math.round(md.mediaTime * 24); plato.v.requestVideoFrameCallback(marca); };
  function listo() {
    plato.v.play().catch(() => {});
    if (plato.v.requestVideoFrameCallback) plato.v.requestVideoFrameCallback(marca);
    raiz.classList.add('gl-listo', 'gl-sala');
    if (intro) { zap.classList.add('gl-intro'); setTimeout(() => zap.classList.remove('gl-intro'), 3200); }
    muro.v.play().catch(() => {});
    const k0 = actual;
    pgm[0].v.src = src(k0); pgm[0].v.play().catch(() => {}); U.tA.value = pgm[0].t;
    U.tinte.value.copy(col(k0));
    vivo = true; antes = k0;
    setTimeout(() => previo((k0 + 1) % datos.length), 900); rotula();
    if (quieto) { U.intro.value = 9; [muro.v, pgm[0].v].forEach(v => v.addEventListener('loadeddata', () => { v.currentTime = 1; v.pause(); }, { once: true })); }
    r.setAnimationLoop(paso);
  }
  const t0 = performance.now();
  function paso() {
    if (!visible) return;
    const t = reloj.getElapsedTime();
    U.t.value = t;
    if (TRK && plato.v.readyState >= 2) {
      if (!plato.v.requestVideoFrameCallback) fN = Math.round(plato.v.currentTime * 24);
      const f = TRK.f[Math.min(TRK.f.length - 1, Math.max(0, fN))]; U.trk.value.set(f[0], f[1], f[2], f[3]); U.vivoP.value = 1;
    }
    U.intro.value = intro ? (performance.now() - t0) / 1000 : 9;
    const dc = t - tCambio;
    U.ruido.value = dc >= 0 && dc < .32 ? Math.sin(dc / .32 * Math.PI) * .9 : 0;
    U.flash.value = dc >= 0 && dc < 1.4 ? Math.exp(-dc * 3) : 0;
    U.ab.value += ((dc > .14 ? abObj : 1 - abObj) - U.ab.value) * (dc > .14 ? 1 : 0);
    ratS.lerp(rat, .05); U.par.value.copy(ratS); coloca();
    U.pv.value = Math.max(0, 1 - (t - tPv) * 2.2);
    capa.style.opacity = (Math.min(1, Math.max(0, (U.intro.value - 2.1) * 2)) * (1 - U.dd.value * 3)).toFixed(3);
    const sp = buceo ? Math.min(1, Math.max(0, scrollY / (zap.clientHeight * .55))) : 0;
    zap.style.setProperty('--sp', sp.toFixed(3));
    const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
    U.dd.value = ease(sp / .95);
    r.render(esc, cam);
  }
}
