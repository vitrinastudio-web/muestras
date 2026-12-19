(function(){
const $=(s,c=document)=>c.querySelector(s),$$=(s,c=document)=>[...c.querySelectorAll(s)];
const V=window.RCD_V||[];const RAIZ=document.body.dataset.raiz||'';
const CAN={sports:{n:'01',nom:'RCD Sports',k:'var(--sports)',kt:'#fff',url:'sports/'},news:{n:'02',nom:'RCD News',k:'var(--news)',kt:'#fff',url:'news/'},ent:{n:'03',nom:'RCD Entertainment',k:'var(--ent)',kt:'#140d00',url:'entretenimiento/'},star:{n:'04',nom:'Star Pride',k:'var(--star)',kt:'#1a0012',url:'star-pride/'}};
const quieto=matchMedia('(prefers-reduced-motion:reduce)').matches||location.search.includes('captura');
const HOY=new Date();
function fecha(d){const f=new Date(+d.slice(0,4),+d.slice(4,6)-1,+d.slice(6,8));const dias=Math.round((HOY-f)/864e5);
 if(dias<=0)return'Hoy';if(dias===1)return'Ayer';if(dias<7)return'Hace '+dias+' días';if(dias<30){const s=Math.round(dias/7);return'Hace '+s+(s===1?' semana':' semanas')}
 return f.toLocaleDateString('es-EC',{day:'numeric',month:'short',year:f.getFullYear()===HOY.getFullYear()?undefined:'numeric'}).replace('.','')}
function dur(s){if(!s)return'';const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=String(s%60).padStart(2,'0');return h?h+':'+String(m).padStart(2,'0')+':'+x:m+':'+x}
function vistas(v){if(v==null||v<1000)return'';return v>=1000?(v/1000).toFixed(v>=10000?0:1).replace('.',',')+' mil vistas':v+' vistas'}
function img(id,t){return RAIZ+'img/v/'+id+'-'+t+'.webp'}
window.RCDf={fecha,dur,vistas};
function ep(v,modo,i){const c=CAN[v.c]||{};const meta=[fecha(v.d),vistas(v.v)].filter(Boolean).join(' · ');
 const grande=modo==='grande';const t=grande?'640':'360';
 return `<article class="ep ${modo?'ep--'+modo:''}" data-v="${v.id}" tabindex="0" role="button" aria-label="Ver: ${v.t.replace(/"/g,'&quot;')}" style="--k:${c.k}">
  <div class="ep__img"><img src="${img(v.id,t)}" ${grande?'':'srcset="'+img(v.id,'360')+' 360w, '+img(v.id,'640')+' 640w" sizes="(max-width:640px) 116px, 360px"'} alt="" loading="${i<2?'eager':'lazy'}" width="640" height="360"><span class="ep__dur">${dur(v.s)}</span></div>
  <div><span class="ep__can mono"><i></i>${modo==='fila'&&document.body.dataset.canal===undefined?c.nom+' · ':''}${v.p}</span><h3>${v.t}</h3><span class="ep__meta">${meta}</span></div></article>`}
window.RCDep=ep;

/* cabecera sólida al bajar */
const cab=$('.cab');const fija=()=>cab&&cab.classList.toggle('solida',scrollY>40||!document.querySelector('.zap,.portada'));fija();addEventListener('scroll',fija,{passive:true});

/* reproductor */
const modal=$('#modal');
function abre(id){const v=V.find(x=>x.id===id);if(!v||!modal)return;const c=CAN[v.c]||{};modal.style.setProperty('--k',c.k);
 $('#marco').innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="${v.t.replace(/"/g,'')}"></iframe>`;
 $('#mCan').textContent=(c.nom||'')+' · '+v.p+' · '+fecha(v.d);$('#mTit').textContent=v.t;modal.classList.add('abierto');$('#cerrar').focus();document.body.style.overflow='hidden'}
function cierra(){if(!modal)return;modal.classList.remove('abierto');$('#marco').innerHTML='';document.body.style.overflow=''}
document.addEventListener('click',e=>{const el=e.target.closest('[data-v]');if(el){e.preventDefault();abre(el.dataset.v)}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')cierra();if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('[data-v]')){e.preventDefault();abre(e.target.dataset.v)}});
if(modal){$('#cerrar').onclick=cierra;modal.addEventListener('click',e=>{if(e.target===modal)cierra()})}

/* aparición */
if(!quieto&&'IntersectionObserver'in window){const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add('visto');io.unobserve(x.target)}}),{rootMargin:'0px 0px -8% 0px'});$$('.ver').forEach(el=>io.observe(el))}else $$('.ver').forEach(el=>el.classList.add('visto'));

/* ===== portada: zapping entre canales ===== */
const zap=$('.zap');
if(zap){
 const vids=$$('.zap__v',zap),btns=$$('.mando button',zap),datos=JSON.parse($('#zapDatos').textContent);
 const cv=$('.zap__ruido',zap),cx=cv.getContext('2d');let actual=0,timer,DUR=6500;
 if(quieto||innerWidth<640)zap.classList.add('quieto');
 if(!quieto&&!sessionStorage.getItem('rcdOn')){zap.classList.add('encendiendo');sessionStorage.setItem('rcdOn','1');setTimeout(()=>zap.classList.remove('encendiendo'),1300)}
 function ruido(ms){cv.width=160;cv.height=90;const t0=performance.now();zap.classList.add('zapeando');
  (function f(t){const im=cx.createImageData(160,90);for(let i=0;i<im.data.length;i+=4){const g=Math.random()*255;im.data[i]=im.data[i+1]=im.data[i+2]=g;im.data[i+3]=255}cx.putImageData(im,0,0);
   if(t-t0<ms)requestAnimationFrame(f);else zap.classList.remove('zapeando')})(t0)}
 function poner(i,conRuido){const d=datos[i];actual=i;
  document.body.dataset.canal=d.c;
  vids.forEach((v,j)=>{if(j===i){if(!v.src)v.src=v.dataset.src;v.currentTime=0;v.play().catch(()=>{});v.classList.add('on')}else{v.classList.remove('on');v.pause()}});
  btns.forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
  $('#zCh').textContent='CH '+d.n;$('#zNom').textContent=d.nom;$('#zProg').textContent=d.prog;$('#zTxt').textContent=d.txt;
  const ir=$('#zIr');ir.href=d.url;ir.querySelector('span').textContent='Entrar a '+d.nom;
  if(conRuido&&!quieto)ruido(260);
  clearTimeout(timer);if(!zap.classList.contains('quieto'))timer=setTimeout(()=>poner((actual+1)%datos.length,true),DUR)}
 btns.forEach((b,j)=>b.addEventListener('click',()=>{zap.classList.add('quieto');poner(j,true)}));
 // en el móvil: deslizar para cambiar de canal
 let x0=null;zap.addEventListener('touchstart',e=>x0=e.touches[0].clientX,{passive:true});
 zap.addEventListener('touchend',e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0;if(Math.abs(dx)>50){zap.classList.add('quieto');poner((actual+(dx<0?1:datos.length-1))%datos.length,true)}x0=null});
 $('#zSig')&&$('#zSig').addEventListener('click',()=>{zap.classList.add('quieto');poner((actual+1)%datos.length,true)});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(timer);else if(!zap.classList.contains('quieto'))timer=setTimeout(()=>poner((actual+1)%datos.length,true),DUR)});
 poner(0,false);
}

/* vista previa de los canales al pasar el ratón */
$$('.canal').forEach(c=>{const v=$('video',c);if(!v)return;c.addEventListener('mouseenter',()=>{if(!v.src){v.src=v.dataset.src;v.addEventListener('loadeddata',()=>v.classList.add('listo'),{once:true})}v.play().catch(()=>{})});c.addEventListener('mouseleave',()=>v.pause())});

/* al aire (portada) */
const aire=$('#aire');
if(aire){const ult=[];const vistos=new Set();
 // lo más reciente de cada canal primero, luego el resto por fecha
 ['sports','ent','star'].forEach(c=>{const v=V.find(x=>x.c===c);if(v){ult.push(v);vistos.add(v.id)}});
 const resto=V.filter(x=>!vistos.has(x.id)&&x.c==='sports'&&!x.x).slice(0,3);
 const prim=ult.shift();$('#aireG').innerHTML=ep(prim,'grande',0);
 $('#aireL').innerHTML=[...ult,...resto].slice(0,5).map((v,i)=>ep(v,'fila',i+1)).join('')}

/* ===== subweb de canal ===== */
const rej=$('#rejilla');
if(rej){const C=document.body.dataset.canal;const lista=V.filter(v=>v.c===C&&!v.x);if(C==='news')lista.sort((a,b)=>(b.v||0)-(a.v||0));let prog='todos',equipo=null,n=9;
 const EQ={emelec:/emelec|corriente azul/i,bsc:/barcelona|bsc|ídolo/i};
 const ordenP=$$('.filtros button').map(b=>b.dataset.p).filter(p=>p!=='todos');
 function mezcla(l){const g=ordenP.map(p=>l.filter(v=>v.p===p));const out=[];let i=0;while(out.length<l.length&&i<60){g.forEach(x=>{if(x[i])out.push(x[i])});i++}return out.concat(l.filter(v=>!out.includes(v)))}
 function filtra(){const l=lista.filter(v=>(prog==='todos'||v.p===prog)&&(!equipo||EQ[equipo].test(v.t+' '+v.p)));return prog==='todos'?mezcla(l):l}
 function pinta(){const l=filtra();let k=Math.min(n,l.length);if(k>3&&innerWidth>640)k=3+3*Math.floor((k-3)/3);rej.innerHTML=l.length?l.slice(0,k).map((v,i)=>ep(v,'',i)).join(''):'<p class="vacio">No hay episodios con ese filtro.</p>';
  const m=$('#mas');if(m)m.hidden=l.length<=n}
 $$('.filtros button').forEach(b=>b.addEventListener('click',()=>{prog=b.dataset.p;n=9;$$('.filtros button').forEach(x=>x.setAttribute('aria-pressed',x===b));pinta()}));
 $$('.equipos button,.clasico__lado').forEach(b=>b.addEventListener('click',()=>{equipo=equipo===b.dataset.e?null:b.dataset.e;$$('.equipos button,.clasico__lado').forEach(x=>x.setAttribute('aria-pressed',x.dataset.e===equipo));n=9;pinta();if(b.classList.contains('clasico__lado'))$('#episodios').scrollIntoView({behavior:quieto?'auto':'smooth'})}));
 $('#mas')&&$('#mas').addEventListener('click',()=>{n+=9;pinta()});
 $$('.programa[data-p]').forEach(p=>p.addEventListener('click',()=>{const b=$(`.filtros button[data-p="${p.dataset.p}"]`);if(b){b.click();$('#episodios').scrollIntoView({behavior:quieto?'auto':'smooth'})}}));
 pinta();
 $$('[data-ultimo]').forEach(a=>{const v=lista[0];if(v)a.dataset.v=v.id});
 $$('[data-fecha-prog]').forEach(el=>{const v=lista.find(x=>x.p===el.dataset.fechaProg);if(v)el.textContent='Último: '+fecha(v.d)});
}

/* ===== anúnciate ===== */
const fa=$('#formAnun');let alc=234500,anim;
function fmtMil(n){return n?(n/1000).toLocaleString('es-EC',{maximumFractionDigits:1})+' mil':'—'}
function cuenta(meta){cancelAnimationFrame(anim);const ini=alc,t0=performance.now(),D=quieto?0:520;
 (function f(t){const k=D?Math.min(1,(t-t0)/D):1,e=1-Math.pow(1-k,3);const v=Math.round(ini+(meta-ini)*e);const tx=fmtMil(Math.round(v/100)*100);['#rAlc','#bAlc'].forEach(s=>{const el=$(s);if(el)el.textContent=tx});if(k<1)anim=requestAnimationFrame(f);else alc=meta})(t0)}
if(fa){const res=()=>{const f=new FormData(fa);const can=f.getAll('canal'),fmt=f.getAll('formato');
  $('#rCan').textContent=can.length?can.join(', '):'Elige al menos un canal';$('#rFmt').textContent=fmt.length?fmt.join(', '):'Elige un formato';
  $('#rCuando').textContent=f.get('cuando')||'—';
  const seg=[...fa.querySelectorAll('input[name=canal]:checked')].reduce((a,i)=>a+ +i.dataset.seg,0);cuenta(seg);
  const marca=(f.get('marca')||'').trim(),cont=(f.get('contacto')||'').trim();
  const cuerpo=`Hola, equipo de RCD:\n\nQuiero anunciarme en: ${can.join(', ')||'—'}\nFormato: ${fmt.join(', ')||'—'}\nCuándo: ${f.get('cuando')||'—'}\n\nMarca: ${marca}\nContacto: ${cont}`;
  const mto='mailto:info@redcanaldigital.com?subject='+encodeURIComponent('Anunciarme en RCD'+(marca?' · '+marca:''))+'&body='+encodeURIComponent(cuerpo);$('#rEnviar').href=mto;const b=$('#bEnviar');if(b)b.href=mto};
 fa.addEventListener('input',res);fa.addEventListener('change',res);res();
 const pre=new URLSearchParams(location.search).get('canal');if(pre){const i=fa.querySelector(`input[name=canal][data-c="${pre}"]`);if(i){fa.querySelectorAll('input[name=canal]').forEach(x=>x.checked=x===i);res()}}}
})();

/* sintonía: al bajar por la portada, la red se resintoniza al canal que tienes delante */
(function(){const el=document.querySelector('.sintonia');if(!el)return;const zap=document.querySelector('.zap');
 const N={sports:['01','RCD Sports'],news:['02','RCD News'],ent:['03','Entertainment'],star:['04','Star Pride'],yeveya:['05','Yeveya']};
 let ult=null;
 function pon(c){if(!c||c===ult)return;ult=c;document.body.dataset.canal=c;el.querySelector('b').textContent='CH '+N[c][0];el.querySelector('span').textContent=N[c][1];
  el.classList.remove('blip');void el.offsetWidth;el.classList.add('blip')}
 const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting)pon(x.target.dataset.sintonia)}),{rootMargin:'-45% 0px -45% 0px'});
 document.querySelectorAll('[data-sintonia]').forEach(s=>io.observe(s));
 const zo=new IntersectionObserver(es=>es.forEach(x=>{el.classList.toggle('on',!x.isIntersecting);if(x.isIntersecting)ult=document.body.dataset.canal}),{threshold:.15});if(zap)zo.observe(zap)})();

/* sala de control: la cámara entra en la pantalla central al hacer scroll */
(function(){const sala=document.querySelector('.sala');if(!sala)return;const quieto=matchMedia('(prefers-reduced-motion:reduce)').matches||location.search.includes('captura');const muro=sala.querySelector('.sala__muro'),pin=sala.querySelector('.sala__pin');
 const foco=sala.querySelector('.pantalla--foco');const vids=[...sala.querySelectorAll('video')];let activa=false,raf=0;
 const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
 function enciende(){if(activa)return;activa=true;vids.forEach(v=>{if(!v.src){v.src=v.dataset.src;v.addEventListener('loadeddata',()=>v.classList.add('listo'),{once:true})}v.play().catch(()=>{})})}
 function pinta(){raf=0;const r=sala.getBoundingClientRect(),tot=sala.offsetHeight-innerHeight,p=cl(-r.top/tot);
  const a=ease(cl(p/0.35)),b=ease(cl((p-0.35)/0.5));
  // 1) el muro se endereza  2) la cámara entra en la pantalla central hasta llenar la vista
  const mw=muro.offsetWidth,mh=muro.offsetHeight,fw=foco.offsetWidth||1,fh=foco.offsetHeight||1;const zoom=Math.max(innerWidth/fw,innerHeight/fh)*1.03;
  const s=(.78+(1-.78)*a)*(1+(zoom-1)*b);
  const dx=foco.offsetLeft+fw/2-mw/2,dy=foco.offsetTop+fh/2-mh/2;
  muro.style.transform=`translate(${-dx*s*b}px,${-dy*s*b}px) rotateX(${22*(1-a)}deg) rotateY(${-10*(1-a)}deg) scale(${s})`;
  if(b>.35&&!foco.dataset.hd){foco.dataset.hd=1;const v=foco.querySelector('video');const hd=v.dataset.src.replace('-m.mp4','.mp4');const t=v.currentTime;v.src=hd;v.currentTime=t;v.play().catch(()=>{})}
  muro.style.setProperty('--apaga',b);muro.style.setProperty('--rot',1-b);muro.style.setProperty('--lineas',1-b*.6);
  pin.style.setProperty('--ta',1-cl(p/0.22));pin.style.setProperty('--tb',cl((p-0.72)/0.16)-cl((p-0.95)/0.05))}
 if(quieto){sala.classList.add('quieta');return}
 addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(pinta)},{passive:true});addEventListener('resize',pinta);
 new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting)enciende();else vids.forEach(v=>v.pause()),activa=false}),{rootMargin:'200px'}).observe(sala);pinta()})();
