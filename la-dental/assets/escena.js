// Escena 3D de La Dental: diente de porcelana con la cinta del logo, por raymarching (WebGL, sin librerías).
// Estados (0..1): alin = alineador transparente, imp = implante, brillo = diseño de sonrisa, limp = anillo de limpieza.
export function crearEscena(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false });
  if (!gl) return null;
  const vs = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
  const fs = `
precision highp float;
uniform vec2 R; uniform float T; uniform vec2 M;
uniform float uCam;   // 0 lejos .. 1 cerca
uniform float uShift; // desplazamiento horizontal en pantalla
uniform float uAlin, uImp, uBrillo, uLimp, uRot, uLift;
#define PI 3.14159265
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float sdRB(vec3 p,vec3 b,float r){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float sdCone(vec3 p,vec3 a,vec3 b,float ra,float rb){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(ra,rb,h);}
float sdCyl(vec3 p,float h,float r){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h);return min(max(d.x,d.y),0.)+length(max(d,0.));}

// corona: caja redondeada + 4 cúspides + surco central
float corona(vec3 p){
  vec3 q=p-vec3(0.,.38,0.);
  q.y-=.02*sin(q.x*7.)*sin(q.z*7.);
  float d=sdRB(q,vec3(.16,.06,.11),.3);
  for(int i=0;i<4;i++){float fi=float(i);vec2 s=vec2(mod(fi,2.)*2.-1.,floor(fi/2.)*2.-1.);
    d=smin(d,length(q-vec3(.19*s.x,.24,.15*s.y))-.15,.1);}
  d=smax(d,-(length(q-vec3(0.,.47,0.))-.15),.08);
  d=smax(d,-(length(q.xz*vec2(1.,2.2))-.05+ (q.y-.36)*0.),.04*step(.25,q.y)); // fisura
  return d;
}
float raices(vec3 p){
  float a=sdCone(p,vec3(-.16,.2,0.),vec3(-.22,-.78,.02),.19,.045);
  float b=sdCone(p,vec3(.16,.2,0.),vec3(.2,-.74,-.02),.19,.045);
  return smin(a,b,.12);
}
float tornillo(vec3 p){
  vec3 q=p-vec3(0.,-.32,0.);
  float r=.15-max(0.,-q.y-.25)*.18;
  float d=sdCyl(q,.48,r);
  float rosca=.022*sin(q.y*46.+atan(q.z,q.x));
  return d+rosca*smoothstep(.45,.3,q.y);
}
float pilar(vec3 p){return sdCyl(p-vec3(0.,.17,0.),.09,.09);}
float cinta(vec3 p){
  vec3 q=p-vec3(0.,.28-uLimp*.9*(.5+.5*sin(T*1.6)),0.);
  q.xz*=rot(T*.35);
  q.yz*=rot(.28+uBrillo*.2); q.xy*=rot(-.18);
  float th=atan(q.z,q.x);
  float Rr=.6+uBrillo*.1+uLimp*.02;
  vec2 c=vec2(length(q.xz)-Rr,q.y+.07*sin(2.*th+T*.8)*(1.-uLimp));
  c*=rot(th*1.+T*.5);
  vec2 b=vec2(.032+uBrillo*.02,.006);
  vec2 dd=abs(c)-b;return length(max(dd,0.))+min(max(dd.x,dd.y),0.)-.004;
}
// devuelve (dist, material) 1 porcelana 2 cinta 3 titanio
vec2 mapa(vec3 p){
  p.xz*=rot(uRot);
  vec3 pc=p-vec3(0.,uImp*.2,0.);
  float cor=corona(pc);
  float cuello=sdCone(pc,vec3(0.,.3,0.),vec3(0.,.05,0.),.3,.22);
  float diente=smin(cor,cuello,.1);
  float rz=raices(pc);
  float conRaiz=smin(diente,rz,.14);
  float corte=smax(cor,-(pc.y-.2),.05);
  float d=mix(conRaiz,corte,uImp);
  vec2 r=vec2(d,1.);
  if(uImp>.01){float t=min(tornillo(p),pilar(p+vec3(0.,-.04,0.)));t+= (1.-uImp)*.6;if(t<r.x)r=vec2(t,3.);}
  float ci=cinta(p);if(ci<r.x)r=vec2(ci,2.);
  return r;
}
float alineador(vec3 p){
  p.xz*=rot(uRot);
  float c=corona(p-vec3(0.,uImp*.2,0.));
  float s=abs(c-.045)-.007;
  s=smax(s,-(p.y-.15),.03);
  return s+(1.-uAlin)*.5;
}
vec3 normal(vec3 p){vec2 e=vec2(.001,-.001);return normalize(e.xyy*mapa(p+e.xyy).x+e.yyx*mapa(p+e.yyx).x+e.yxy*mapa(p+e.yxy).x+e.xxx*mapa(p+e.xxx).x);}
vec3 normalA(vec3 p){vec2 e=vec2(.001,-.001);return normalize(e.xyy*alineador(p+e.xyy)+e.yyx*alineador(p+e.yyx)+e.yxy*alineador(p+e.yxy)+e.xxx*alineador(p+e.xxx));}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=1;i<5;i++){float h=.04*float(i);o+=(h-mapa(p+n*h).x)*s;s*=.6;}return clamp(1.-2.2*o,0.,1.);}
vec3 entorno(vec3 r){
  float y=r.y*.5+.5;
  vec3 c=mix(vec3(.01,.06,.055),vec3(.12,.32,.3),pow(y,2.));
  c+=vec3(1.)*smoothstep(.92,.99,dot(r,normalize(vec3(.4,.8,.3))))*2.2;   // caja de luz
  c+=vec3(.4,.85,.8)*smoothstep(.85,.99,dot(r,normalize(vec3(-.8,.1,-.5))))*1.2; // contraluz turquesa
  return c;
}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;
  uv.x-=uShift; uv.y-=uLift;
  float dist=mix(4.7,3.7,uCam);
  float ang=.35+M.x*.25;
  vec3 ro=vec3(sin(ang)*dist,.35+M.y*.2+uCam*.1,cos(ang)*dist);
  vec3 ta=vec3(0.,.08+uImp*.08,0.);
  vec3 ww=normalize(ta-ro),uu=normalize(cross(ww,vec3(0,1,0))),vv=cross(uu,ww);
  vec3 rd=normalize(uv.x*uu+uv.y*vv+2.1*ww);
  // fondo: degradado, foco y vaho
  vec2 q=gl_FragCoord.xy/R;
  vec3 col=mix(vec3(.004,.028,.026),vec3(.03,.13,.12),smoothstep(.95,.0,length((q-vec2(.5+uShift*.55,.6))*vec2(1.5,1.))));
  col+=vec3(.05,.22,.2)*smoothstep(.25,.0,length((q-vec2(.5+uShift*.55,.14))*vec2(1.,3.2)))*.6;
  col+=vec3(.05,.2,.18)*pow(max(0.,1.-abs(uv.x)*1.6),3.)*smoothstep(-.6,.6,uv.y)*.35;
  float t=0.,m=0.;
  for(int i=0;i<96;i++){vec2 h=mapa(ro+rd*t);if(h.x<.0008){m=h.y;break;}t+=h.x*.9;if(t>8.)break;}
  vec3 L=normalize(vec3(-.35,.9,.55));
  if(m>0.){
    vec3 p=ro+rd*t,n=normal(p),r=reflect(rd,n);
    float oc=ao(p,n);
    float fr=pow(1.-max(dot(n,-rd),0.),4.);
    float dif=clamp((dot(n,L)+.35)/1.35,0.,1.);
    float sp=pow(max(dot(r,L),0.),70.);
    if(m<1.5){
      vec3 base=vec3(.93,.92,.88);
      vec3 sss=vec3(1.,.72,.6)*pow(clamp(1.-dot(n,-rd),0.,1.),2.)*.18;
      col=base*(.1+.9*dif)*oc+sss+entorno(r)*(.08+.5*fr)+sp*.7;
      col+=vec3(.4,.85,.8)*pow(max(dot(n,normalize(vec3(-.8,.1,-.5))),0.),3.)*.25;
      col+=uBrillo*(sp*1.5+fr*.4)*vec3(1.,.98,.9);
    }else if(m<2.5){
      vec3 base=vec3(.24,.74,.68);
      col=base*(.15+.7*dif)+entorno(r)*(.25+.6*fr)+sp*1.2;
      col+=base*uBrillo*.6;
    }else{
      vec3 base=vec3(.42,.44,.48);
      col=base*(.1+.35*dif)*oc+entorno(r)*.55*vec3(.8,.86,.92)+sp*1.2;
    }
    col=mix(col,vec3(.004,.028,.026),smoothstep(6.,9.,t));
  }
  // alineador (vidrio)
  if(uAlin>.01){
    float ta=0.;bool hit=false;
    for(int i=0;i<64;i++){float h=alineador(ro+rd*ta);if(h<.0008){hit=true;break;}ta+=h*.9;if(ta>8.)break;}
    if(hit&&(m==0.||ta<t)){
      vec3 p=ro+rd*ta,n=normalA(p),r=reflect(rd,n);
      float fr=pow(1.-abs(dot(n,-rd)),3.);
      col=mix(col,col*vec3(.9,1.,1.)+entorno(r)*.9,clamp(.18+fr*.9,0.,1.)*uAlin);
      col+=pow(max(dot(r,L),0.),90.)*1.5*uAlin;
    }
  }
  // destellos de limpieza
  if(uLimp>.01){
    vec2 g=uv*9.;vec2 id=floor(g);float h=fract(sin(dot(id,vec2(12.9,78.2)))*43758.5);
    vec2 f=fract(g)-.5;float tw=pow(max(0.,sin(T*2.+h*40.)),18.);
    col+=vec3(.7,1.,.95)*uLimp*tw*smoothstep(.06,0.,length(f))*step(.82,h)*.9;
  }
  col=aces(col*1.15);
  col=pow(col,vec3(.4545));
  col*=1.-.35*dot(q-.5,q-.5)*2.;
  col+=(fract(sin(dot(gl_FragCoord.xy+T,vec2(12.98,78.23)))*43758.5)-.5)*.025;
  gl_FragColor=vec4(col,1.);
}`;
  function sh(t, s) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(o)); return null; } return o; }
  const pr = gl.createProgram(); const a = sh(gl.VERTEX_SHADER, vs), b = sh(gl.FRAGMENT_SHADER, fs);
  if (!a || !b) return null;
  gl.attachShader(pr, a); gl.attachShader(pr, b); gl.linkProgram(pr); gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['R', 'T', 'M', 'uCam', 'uShift', 'uAlin', 'uImp', 'uBrillo', 'uLimp', 'uRot', 'uLift'].forEach(n => U[n] = gl.getUniformLocation(pr, n));
  const estado = { lift: 0, cam: 0, shift: .28, alin: 0, imp: 0, brillo: 0, limp: 0, rot: 0 };
  const actual = { ...estado }; const raton = { x: 0, y: 0, tx: 0, ty: 0 };
  const movil = matchMedia('(max-width: 860px)').matches;
  const escala = movil ? Math.min(devicePixelRatio, 2) * .5 : Math.min(devicePixelRatio, 1.5) * .9;
  function tam() { canvas.width = Math.round(canvas.clientWidth * escala); canvas.height = Math.round(canvas.clientHeight * escala); gl.viewport(0, 0, canvas.width, canvas.height); }
  addEventListener('resize', tam); tam();
  addEventListener('pointermove', e => { raton.tx = e.clientX / innerWidth - .5; raton.ty = e.clientY / innerHeight - .5; }, { passive: true });
  let visible = true; new IntersectionObserver(es => visible = es[0].isIntersecting).observe(canvas);
  const t0 = performance.now();
  (function bucle() {
    requestAnimationFrame(bucle); if (!visible) return;
    for (const k in estado) actual[k] += (estado[k] - actual[k]) * .07;
    raton.x += (raton.tx - raton.x) * .05; raton.y += (raton.ty - raton.y) * .05;
    const t = (performance.now() - t0) / 1000;
    gl.uniform2f(U.R, canvas.width, canvas.height); gl.uniform1f(U.T, t); gl.uniform2f(U.M, raton.x, -raton.y);
    gl.uniform1f(U.uCam, actual.cam); gl.uniform1f(U.uShift, movil ? 0 : actual.shift);
    gl.uniform1f(U.uAlin, actual.alin); gl.uniform1f(U.uImp, actual.imp); gl.uniform1f(U.uBrillo, actual.brillo); gl.uniform1f(U.uLimp, actual.limp);
    gl.uniform1f(U.uRot, actual.rot + t * .18); gl.uniform1f(U.uLift, actual.lift);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  })();
  return estado;
}
