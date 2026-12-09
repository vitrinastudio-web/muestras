// Recorrido 3D de La Dental: arcada superior real (escaneo NIH 3D, dominio público),
// iluminada con HDRI de estudio (Poly Haven, CC0). Unidades del modelo: mm.
import * as THREE from 'three';
import {GLTFLoader} from './vendor/three/jsm/loaders/GLTFLoader.js';
import {DRACOLoader} from './vendor/three/jsm/loaders/DRACOLoader.js';
import {RGBELoader} from './vendor/three/jsm/loaders/RGBELoader.js';
import {EffectComposer} from './vendor/three/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from './vendor/three/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from './vendor/three/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from './vendor/three/jsm/postprocessing/OutputPass.js';

// paleta del mundo en cada parada: arriba, abajo, halo, retícula, ondas
const MUNDOS=[
  {a:0x0b3a36,b:0x020f0e,h:0x2b8f86,g:0,o:0},     // inicio
  {a:0x0f2e2b,b:0x030c0b,h:0xb79f7a,g:0,o:0},     // la dental (cálido)
  {a:0x0a4a49,b:0x02191b,h:0x58e0da,g:0,o:1},     // alineadores: agua y cristal
  {a:0x061a22,b:0x01070a,h:0x2c7fa0,g:1,o:0},     // implantes: sala de rayos X
  {a:0xf3eee5,b:0xd9d1c2,h:0xffffff,g:.35,o:0},   // diseño: estudio blanco
  {a:0x0b4641,b:0x031917,h:0x4fb8ab,g:0,o:.6},    // limpieza: fresco
];
const PALABRAS=['Sonrisa','Cuidado','Alinea','Implante','Diseño','Brillo'];

const sstep=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const lerp=(a,b,t)=>a+(b-a)*t;

export function crearArcada(canvas,{movil=false,onProgreso=()=>{},onListo=()=>{}}={}){
  let renderer;
  try{renderer=new THREE.WebGLRenderer({canvas,antialias:!movil,alpha:false,powerPreference:'high-performance'})}catch(e){return null}
  renderer.setPixelRatio(Math.min(devicePixelRatio,movil?1.5:1.75));
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.82;
  renderer.outputColorSpace=THREE.SRGBColorSpace;

  const scene=new THREE.Scene();
  const cam=new THREE.PerspectiveCamera(30,1,.05,100);
  const S=1/28;                       // mm -> unidades de escena
  const raiz=new THREE.Group();scene.add(raiz);
  const arco=new THREE.Group();raiz.add(arco);arco.scale.setScalar(S);

  // ── mundo: fondo esférico que cambia de luz en cada parada
  const UF={uA:{value:new THREE.Color()},uB:{value:new THREE.Color()},uH:{value:new THREE.Color()},uG:{value:0},uO:{value:0},uT:{value:0}};
  const fondo=new THREE.Mesh(new THREE.SphereGeometry(40,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:UF,
    vertexShader:`varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 vD;uniform vec3 uA,uB,uH;uniform float uG,uO,uT;
      float h21(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
      void main(){vec3 d=normalize(vD);
        vec3 c=mix(uB,uA,smoothstep(-.6,.7,d.y));
        float halo=pow(max(0.,dot(d,normalize(vec3(.35,.25,-1.)))),6.);c+=uH*halo*.55;
        float halo2=pow(max(0.,dot(d,normalize(vec3(-.6,.5,.4)))),10.);c+=uH*halo2*.25;
        // retícula de rayos X / plano técnico
        vec2 uv=vec2(atan(d.x,d.z)*6.,d.y*6.);vec2 g=abs(fract(uv*2.)-.5);float l=1.-smoothstep(0.,.03,min(g.x,g.y));
        vec2 g2=abs(fract(uv*.5)-.5);float l2=1.-smoothstep(0.,.012,min(g2.x,g2.y));
        c=mix(c,c+uH*.35,(l*.35+l2*.6)*uG);
        // ondas de luz (cáusticas suaves)
        vec2 q=d.xz*7.+vec2(uT*.15,uT*.1);float w=sin(q.x+sin(q.y*1.3+uT*.4))*sin(q.y+sin(q.x*1.7-uT*.3));
        c+=uH*smoothstep(.55,1.,w)*.18*uO*smoothstep(-.2,.6,d.y);
        c+=(h21(gl_FragCoord.xy+uT)-.5)*.012;
        gl_FragColor=vec4(c,1.);}`}));
  fondo.renderOrder=-10;scene.add(fondo);

  // ── palabra gigante entre capas (detrás de la arcada, por delante del fondo)
  function texPalabra(t){const c=document.createElement('canvas');c.width=2048;c.height=512;const x=c.getContext('2d');
    x.font='italic 300 380px Fraunces, Georgia, serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.fillText(t,1024,270);
    const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=4;return tx}
  const palabras=PALABRAS.map(t=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(8,2),new THREE.MeshBasicMaterial({map:texPalabra(t),transparent:true,opacity:0,depthWrite:false,toneMapped:false}));
    m.renderOrder=-5;scene.add(m);return m});
  document.fonts&&document.fonts.ready.then(()=>palabras.forEach((m,i)=>{m.material.map.dispose();m.material.map=texPalabra(PALABRAS[i]);m.material.needsUpdate=true}));

  // ── polvo de luz con profundidad (los cercanos, grandes y desenfocados)
  const NP=movil?220:420,pp=new Float32Array(NP*3),pf=new Float32Array(NP);
  for(let i=0;i<NP;i++){pp[i*3]=(Math.random()-.5)*9;pp[i*3+1]=(Math.random()-.5)*5;pp[i*3+2]=(Math.random()-.5)*9;pf[i]=Math.random()*6.28}
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pp,3));pg.setAttribute('fase',new THREE.BufferAttribute(pf,1));
  const UP={uT:UF.uT,uC:{value:new THREE.Color(0x9fe3da)},uPx:{value:1},uK:{value:1}};
  const polvo=new THREE.Points(pg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:UP,
    vertexShader:`attribute float fase;uniform float uT,uPx;varying float vA,vB;void main(){vec3 p=position;p.y+=sin(uT*.2+fase)*.15;p.x+=cos(uT*.15+fase*1.3)*.12;
      vec4 mv=modelViewMatrix*vec4(p,1.);float z=-mv.z;float foco=abs(z-4.5);vB=clamp(foco/3.,0.,1.);
      gl_PointSize=uPx*(3.+vB*60.)*(3./z);vA=(.55-vB*.42)*(.5+.5*sin(uT*.7+fase*4.));gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform vec3 uC;uniform float uK;varying float vA,vB;void main(){float d=length(gl_PointCoord-.5)*2.;float a=mix(1.-smoothstep(.2,1.,d),1.-smoothstep(.0,1.,d),vB);
      a*=mix(1.,.35,vB);gl_FragColor=vec4(uC,a*vA*uK);}`}));
  polvo.renderOrder=8;scene.add(polvo);

  // luces: el HDRI da el reflejo; un contraluz aqua dibuja el borde
  const clave=new THREE.DirectionalLight(0xfff6ea,2.2);clave.position.set(3,-2,3);scene.add(clave);
  const borde=new THREE.DirectionalLight(0x63c7bd,3.2);borde.position.set(-3,2,-4);scene.add(borde);
  const borde2=new THREE.DirectionalLight(0x9fe3da,1.4);borde2.position.set(4,1,-3);scene.add(borde2);

  // uniformes compartidos con los shaders
  const U={uT:{value:0},uRx:{value:0},uScan:{value:-60},uScanW:{value:0},uBrillo:{value:0},uBrilloX:{value:-60},
           uHover:{value:new THREE.Vector3(0,-99,0)},uHoverW:{value:0},uCorte:{value:9.0},uZ0:{value:-30},uZ1:{value:30}};

  // porcelana
  const mat=new THREE.MeshPhysicalMaterial({color:0xe9e1d0,roughness:.4,metalness:0,clearcoat:.35,clearcoatRoughness:.18,
    sheen:.25,sheenColor:new THREE.Color(0xfff1dc),sheenRoughness:.6,envMapIntensity:.75,transparent:true,side:THREE.DoubleSide,vertexColors:true});
  mat.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vP;varying vec3 vWp;varying vec3 vWn;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vWp=(modelMatrix*vec4(position,1.)).xyz;vWn=normalize(mat3(modelMatrix)*normal);');
    sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',`float tz=smoothstep(.15,1.,(vP.z-uZ0)/(uZ1-uZ0));float lineaE=mix(6.4,7.6,tz)+sin(vP.x*1.9)*.3;float encia=smoothstep(lineaE-.5,lineaE+.6,vP.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.42,.45),encia*(1.-uRx));
      diffuseColor.rgb*=mix(vec3(.3),vec3(1.),pow(clamp(vColor.r,0.,1.),1.15));`).replace('#include <common>',`#include <common>
      varying vec3 vP;varying vec3 vWp;varying vec3 vWn;uniform float uT,uRx,uScan,uScanW,uBrillo,uBrilloX,uHoverW,uCorte,uZ0,uZ1;uniform vec3 uHover;`)
      .replace('#include <dithering_fragment>',`#include <dithering_fragment>
      float h=vP.y;                                   // altura desde las puntas (mm)
      float gum=encia;
      gl_FragColor.rgb+=vec3(.32,.06,.07)*gum*.12*(1.-uRx);   // luz que atraviesa la encía
      float cf=uCorte-uRx*2.;float fade=1.-smoothstep(cf-1.1,cf,h);  // la base se disuelve
      // modo radiografía (implantes)
      vec3 V=normalize(cameraPosition-vWp);
      vec3 N=normalize(vWn);
      float fr=pow(1.-abs(dot(V,N)),2.2);
      vec3 rx=vec3(.39,.78,.74)*(fr*1.5+.04);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,rx,uRx);
      float a=mix(1.,fr*.85+.03,uRx);
      // escaneo de diseño: línea aqua + retícula sobre lo ya escaneado
      float d=vP.x-uScan;
      float linea=exp(-d*d*1.8)*uScanW;
      float lado=step(d,0.)*uScanW;
      vec2 g=abs(fract(vP.xy*.5)-.5);
      float red=(1.-smoothstep(0.,.06,min(g.x,g.y)))*lado*.35;
      gl_FragColor.rgb+=vec3(.39,.85,.8)*(linea*1.6+red);
      // limpieza: sarro junto a la encía que se borra al pasar el barrido
      float nz=sin(vP.x*2.3+sin(vP.z*1.7))*sin(vP.z*2.9+vP.y*1.3)*.5+.5;
      float zona=smoothstep(lineaE-3.2,lineaE-1.2,vP.y)*(1.-smoothstep(lineaE-.2,lineaE+.4,vP.y));
      float sucio=step(uBrilloX,vP.x);
      float sarro=zona*smoothstep(.35,.75,nz)*sucio*uBrillo;
      gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*vec3(.86,.72,.45),sarro*.85);
      float b=vP.x-uBrilloX;
      gl_FragColor.rgb+=vec3(.75,1.,.96)*exp(-b*b*.35)*uBrillo*(1.-gum)*.5;
      gl_FragColor.rgb+=vec3(.06,.1,.1)*(1.-sucio)*uBrillo*(1.-gum);
      // hover
      float hd=distance(vP,uHover);
      gl_FragColor.rgb+=vec3(.39,.85,.8)*exp(-hd*hd*.12)*uHoverW*.45;
      gl_FragColor.a*=a*fade;
      if(gl_FragColor.a<.01)discard;`);
  };

  // alineador: misma arcada, inflada por la normal, solo coronas
  const matAl=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.04,metalness:0,clearcoat:1,clearcoatRoughness:.03,
    envMapIntensity:2.4,transparent:true,opacity:0,depthWrite:false,side:THREE.FrontSide});
  matAl.onBeforeCompile=sh=>{
    sh.uniforms.uT=U.uT;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying float vH;varying vec3 vWp2;varying vec3 vWn2;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvH=position.y;transformed+=normal*.5;vWp2=(modelMatrix*vec4(transformed,1.)).xyz;vWn2=normalize(mat3(modelMatrix)*normal);');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vH;varying vec3 vWp2;varying vec3 vWn2;')
      .replace('#include <dithering_fragment>',`#include <dithering_fragment>
      vec3 V=normalize(cameraPosition-vWp2);float fr=pow(1.-abs(dot(V,normalize(vWn2))),2.5);
      gl_FragColor.rgb=gl_FragColor.rgb*.55+vec3(.55,.95,.9)*fr*.9;
      float e=1.-smoothstep(6.,7.5,vH);
      gl_FragColor.a=opacity*(.16+fr*.8)*e;
      if(gl_FragColor.a<.005)discard;`);
  };

  // implante de titanio (perfil torneado + rosca helicoidal)
  const imp=new THREE.Group();
  const ti=new THREE.MeshStandardMaterial({color:0xcfd3d8,metalness:1,roughness:.24,envMapIntensity:1.4});
  const perfil=[];for(let i=0;i<=20;i++){const y=i/20*10;const r=y<1.2?lerp(1.2,1.9,y/1.2):lerp(1.9,1.55,(y-1.2)/8.8);perfil.push(new THREE.Vector2(r,y))}
  perfil.push(new THREE.Vector2(.0,10));
  const cuerpo=new THREE.Mesh(new THREE.LatheGeometry(perfil,48),ti);imp.add(cuerpo);
  class Helice extends THREE.Curve{getPoint(t,o=new THREE.Vector3()){const a=t*Math.PI*2*9,y=1.4+t*8.2,r=lerp(1.95,1.6,t);return o.set(Math.cos(a)*r,y,Math.sin(a)*r)}}
  imp.add(new THREE.Mesh(new THREE.TubeGeometry(new Helice(),600,.2,8,false),ti));
  const pilar=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.45,3.2,40),ti);pilar.position.y=-1.5;imp.add(pilar);
  imp.traverse(o=>{if(o.isMesh){o.renderOrder=5}});
  imp.scale.setScalar(.75);imp.visible=false;arco.add(imp);

  // brillos de limpieza
  let chispas=null;

  // etiquetas unidas al objeto
  const anclas={al:new THREE.Vector3(),imp:new THREE.Vector3(),dis:new THREE.Vector3(),lim:new THREE.Vector3()};

  let malla=null,mallaAl=null,listo=false;
  const pmrem=new THREE.PMREMGenerator(renderer);
  const man=new THREE.LoadingManager();
  man.onProgress=(u,l,t)=>onProgreso(l/t);
  const draco=new DRACOLoader(man).setDecoderPath(new URL('./vendor/three/jsm/libs/draco/gltf/',import.meta.url).href);
  const gl=new GLTFLoader(man).setDRACOLoader(draco);
  let carga={hdr:0,glb:0};const prog=()=>onProgreso(carga.hdr*.3+carga.glb*.7);
  new RGBELoader(man).load(new URL('./3d/estudio.hdr',import.meta.url).href,t=>{scene.environment=pmrem.fromEquirectangular(t).texture;scene.environmentRotation=new THREE.Euler(0,1.2,0);t.dispose();carga.hdr=1;prog()},
    x=>{if(x.total){carga.hdr=x.loaded/x.total;prog()}});
  gl.load(new URL('./3d/arcada-superior.glb',import.meta.url).href,g=>{
    g.scene.traverse(o=>{if(o.isMesh&&!malla)malla=o});
    const geo=malla.geometry;geo.computeVertexNormals();
    malla=new THREE.Mesh(geo,mat);arco.add(malla);
    mallaAl=new THREE.Mesh(geo,matAl);/* matAl sin vertexColors */mallaAl.renderOrder=3;arco.add(mallaAl);
    // puntos característicos a partir del propio escaneo
    const p=geo.attributes.position;let zmin=1e9,zmax=-1e9;
    for(let i=0;i<p.count;i++){zmin=Math.min(zmin,p.getZ(i));zmax=Math.max(zmax,p.getZ(i))}U.uZ0.value=zmin;U.uZ1.value=zmax;
    let m=new THREE.Vector3(),mn=0,inc=new THREE.Vector3(),ni=0;const pts=[];
    for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      if(y<2.2&&x>8&&z<zmin+14){m.x+=x;m.y+=y;m.z+=z;mn++}
      if(y<3&&Math.abs(x)<5&&z>zmax-6){inc.x+=x;inc.y+=y;inc.z+=z;ni++}
      if(y<5.5&&i%71===0){const nx=geo.attributes.normal.getX(i),ny=geo.attributes.normal.getY(i),nz=geo.attributes.normal.getZ(i);pts.push(x+nx*.7,y+ny*.7,z+nz*.7)}}
    let l=new THREE.Vector3(),nl=0;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(y<2.5&&x<-12&&x>-22)  {l.x+=x;l.y+=y;l.z+=z;nl++}}l.divideScalar(nl||1);
    m.divideScalar(mn||1);inc.divideScalar(ni||1);
    imp.position.set(m.x,m.y+5.5,m.z);
    anclas.imp.set(m.x,m.y+4,m.z);anclas.al.set(inc.x+3,inc.y+2,inc.z+.8);anclas.dis.set(inc.x-6,inc.y+3,inc.z);anclas.lim.set(l.x,l.y+1,l.z);
    const cg=new THREE.BufferGeometry();cg.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
    const fase=new Float32Array(pts.length/3).map(()=>Math.random()*6.283);cg.setAttribute('fase',new THREE.BufferAttribute(fase,1));
    const cm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uT:U.uT,uW:{value:0},uPx:{value:renderer.getPixelRatio()},uX:U.uBrilloX},
      vertexShader:`attribute float fase;uniform float uT,uW,uPx,uX;varying float vA;void main(){vec3 p=position;vec4 mv=modelViewMatrix*vec4(p,1.);
        float tw=pow(max(0.,sin(uT*1.6+fase*3.)),7.);vA=tw*uW*step(position.x,uX);gl_PointSize=(2.+tw*22.)*uPx*(4./-mv.z);gl_Position=projectionMatrix*mv;}`,
      fragmentShader:`varying float vA;void main(){vec2 c=gl_PointCoord-.5;float d=length(c);float s=max(0.,1.-d*2.);float cr=max(0.,1.-abs(c.x)*14.)*max(0.,1.-abs(c.y)*2.)+max(0.,1.-abs(c.y)*14.)*max(0.,1.-abs(c.x)*2.);
        gl_FragColor=vec4(vec3(.85,1.,.97),(s*s*.8+cr*.7)*vA);}`});
    chispas=new THREE.Points(cg,cm);chispas.renderOrder=6;arco.add(chispas);
    carga.glb=1;prog();
  },x=>{if(x.total){carga.glb=x.loaded/x.total;prog()}});
  man.onLoad=()=>{listo=true;onListo()};

  // el arco se coloca con las puntas hacia abajo y los incisivos hacia la cámara
  arco.position.set(0,-.12,0);

  // recorrido de cámara: una parada por bloque de texto
  // pos = dónde está la cámara, mira = a qué apunta, x = desplazamiento del encuadre (fracción del ancho)
  const paradas=movil?[
    {pos:[1.6,-1.6,6.6],mira:[0,.1,0],x:0,y:.2},
    {pos:[0,-8.4,1.6],mira:[0,0,0],x:0,y:.2},
    {pos:[1.4,-.9,4.6],mira:[.1,.05,.4],x:0,y:.2},
    {pos:[5,-.5,.7],mira:[.4,.15,-.3],x:0,y:.2},
    {pos:[0,-.4,6.2],mira:[0,.05,0],x:0,y:.2},
    {pos:[-3.9,-3.9,4],mira:[0,0,0],x:0,y:.2},
]:[
    {pos:[2.2,-1.25,4.9],mira:[0,.1,0],x:-.16,y:-.02},
    {pos:[0,-5.4,1.2],mira:[0,0,0],x:-.2,y:0},
    {pos:[.9,-.6,2.6],mira:[.1,.05,.5],x:-.17,y:0},
    {pos:[3.1,-.35,.5],mira:[.5,.15,-.35],x:-.17,y:0},
    {pos:[0,-.3,3.9],mira:[0,.05,0],x:-.17,y:0},
    {pos:[-2.6,-2.6,2.7],mira:[0,0,0],x:-.17,y:0},
  ];
  if(movil){const k=[1.45,1.05,1.9,1.5,1.4,1.25];paradas.forEach((p,i)=>{p.pos=p.pos.map((v,j)=>p.mira[j]+(v-p.mira[j])*k[i]);p.y=.12})}
  if(!movil){const k=[1.3,1.5,2.45,1.6,1.5,1.55];paradas.forEach((p,i)=>{p.pos=p.pos.map((v,j)=>p.mira[j]+(v-p.mira[j])*k[i]);p.x=-.19})}
  const V3=a=>new THREE.Vector3(...a);
  const curvaPos=new THREE.CatmullRomCurve3(paradas.map(p=>V3(p.pos)),false,'centripetal');
  const curvaMira=new THREE.CatmullRomCurve3(paradas.map(p=>V3(p.mira)),false,'centripetal');

  const est={p:0,mx:0,my:0,tmx:0,tmy:0,s:0,etiquetas:null};
  let W=1,H=1;
  const comp=new EffectComposer(renderer);comp.addPass(new RenderPass(scene,cam));
  const bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.32,.55,.82);comp.addPass(bloom);comp.addPass(new OutputPass());
  function tam(){W=canvas.clientWidth;H=canvas.clientHeight;renderer.setSize(W,H,false);comp.setSize(W,H);cam.aspect=W/H;cam.fov=movil?38:30;cam.updateProjectionMatrix()}
  tam();addEventListener('resize',tam);UP.uPx.value=renderer.getPixelRatio();

  // ratón: paralaje y hover sobre la arcada
  const ray=new THREE.Raycaster(),ptr=new THREE.Vector2(),hov=new THREE.Vector3(0,-99,0);let hovT=0,hayPtr=false;
  addEventListener('pointermove',e=>{est.tmx=e.clientX/innerWidth-.5;est.tmy=e.clientY/innerHeight-.5;
    const r=canvas.getBoundingClientRect();ptr.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);hayPtr=true},{passive:true});

  const tmpP=new THREE.Vector3(),tmpM=new THREE.Vector3(),proy=new THREE.Vector3();
  let t0=performance.now(),cuadro=0;
  function marco(now){
    requestAnimationFrame(marco);
    if(!listo)return;
    const t=(now-t0)/1000;U.uT.value=t;cuadro++;
    // s = parada en coma flotante; se queda quieta un rato en cada una y luego viaja
    const sraw=Math.min(5,Math.max(0,est.p*6-.5));const i=Math.floor(sraw);let f=sraw-i;f=sstep(.25,1,f);
    const s=Math.min(5,i+f);est.s+=(s-est.s)*.12;
    const u=est.s/5;
    curvaPos.getPoint(u,tmpP);curvaMira.getPoint(u,tmpM);
    est.mx+=(est.tmx-est.mx)*.05;est.my+=(est.tmy-est.my)*.05;
    cam.position.copy(tmpP).add(new THREE.Vector3(est.mx*.35,-est.my*.25,0));
    cam.lookAt(tmpM);
    const a=Math.floor(est.s),b=Math.min(5,a+1),k=est.s-a;
    const ox=lerp(paradas[a].x,paradas[b].x,k),oy=lerp(paradas[a].y,paradas[b].y,k);
    cam.setViewOffset(W,H,ox*W,oy*H,W,H);
    // reposo vivo: la arcada respira
    raiz.rotation.y=Math.sin(t*.25)*.12*(1-Math.min(1,est.s));raiz.position.y=Math.sin(t*.8)*.015;
    // pesos de cada tratamiento
    const w=n=>sstep(0,1,1-Math.abs(est.s-n)*1.6);
    const wa=w(2),wi=w(3),wd=w(4),wl=w(5);
    // alineador: baja y encaja
    if(mallaAl){mallaAl.position.y=-(1-sstep(0,1,wa))*7;matAl.opacity=sstep(0,.6,wa);mallaAl.visible=wa>.002}
    // implante: radiografía y tornillo que entra girando (giro = avance / paso de rosca)
    U.uRx.value=wi*.92;imp.visible=wi>.01;
    const avance=(1-sstep(0,1,wi))*9;imp.position.y=(anclas.imp.y+1.5)+avance-0;imp.rotation.y=-avance/(8.2/9)*Math.PI*2/1;
    imp.traverse(o=>{if(o.material){o.material.depthTest=wi<.5}});
    // diseño: barrido de escaneo
    U.uScanW.value=wd;U.uScan.value=lerp(-38,38,(t*.22)%1.15);
    // limpieza
    U.uBrillo.value=wl;U.uBrilloX.value=lerp(-38,38,sstep(4.35,4.95,est.s));
    if(chispas)chispas.material.uniforms.uW.value=wl;
    // hover (10 veces por segundo, solo escritorio)
    if(!movil&&hayPtr&&malla&&cuadro%6===0){ray.setFromCamera(ptr,cam);const h=ray.intersectObject(malla,false)[0];
      if(h){hov.copy(arco.worldToLocal(h.point.clone()));hovT=1}else hovT=0}
    U.uHover.value.lerp(hov,.25);U.uHoverW.value+=(hovT*(1-wi)-U.uHoverW.value)*.1;
    canvas.style.cursor=hovT&&!movil?'pointer':'';
    // etiquetas con línea fina hacia el objeto
    if(est.etiquetas){for(const [clave,el,peso] of [['al',est.etiquetas.al,wa],['imp',est.etiquetas.imp,wi],['dis',est.etiquetas.dis,wd],['lim',est.etiquetas.lim,wl]]){
      if(!el)continue;const op=sstep(.55,.95,peso);el.style.opacity=op;if(op<.01)continue;
      proy.copy(anclas[clave]);if(clave==='imp')proy.set(imp.position.x,imp.position.y+3,imp.position.z);
      arco.localToWorld(proy);proy.project(cam);
      const sx=(proy.x*.5+.5)*W,sy=(-proy.y*.5+.5)*H;el.style.setProperty('--ax',sx+'px');el.style.setProperty('--ay',sy+'px')}}
    // mundo de la parada actual
    const A=MUNDOS[a],B=MUNDOS[b];
    UF.uA.value.set(A.a).lerp(new THREE.Color(B.a),k);UF.uB.value.set(A.b).lerp(new THREE.Color(B.b),k);UF.uH.value.set(A.h).lerp(new THREE.Color(B.h),k);
    UF.uG.value=lerp(A.g,B.g,k);UF.uO.value=lerp(A.o,B.o,k);UF.uT.value=t;
    const claro=lerp(a===4?1:0,b===4?1:0,k);
    UP.uK.value=1-claro*.8;bloom.strength=lerp(.32,.12,claro);
    renderer.toneMappingExposure=lerp(.82,.6,claro);
    fondo.position.copy(cam.position);
    // palabra gigante: detrás de la arcada, mirando a cámara
    const dir=new THREE.Vector3().subVectors(tmpM,cam.position).normalize();
    palabras.forEach((m,n)=>{const op=Math.max(0,1-Math.abs(est.s-n)*1.8);m.visible=op>.01;if(!m.visible)return;
      m.position.copy(tmpM).addScaledVector(dir,3.2+ (1-op)*1.5);m.position.y+=.15;m.quaternion.copy(cam.quaternion);
      const sc=cam.position.distanceTo(m.position)/7.5;m.scale.setScalar(sc);
      m.material.opacity=op*(claro>.5?.09:.07);m.material.color.set(claro>.5?0x0d3b38:0xbfeee8)});
    comp.render();
  }
  requestAnimationFrame(marco);
  est.irA=(n)=>n; // la página decide el scroll
  est.alHacerClic=fn=>canvas.addEventListener('click',()=>{if(hovT)fn()});
  return est;
}
