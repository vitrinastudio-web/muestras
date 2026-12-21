(function(){
const $=(s,c=document)=>c.querySelector(s),$$=(s,c=document)=>[...c.querySelectorAll(s)];
const V=window.RCD_V||[];const RAIZ=document.body.dataset.raiz||'';
const CAN={sports:{n:'01',nom:'RCD Sports',k:'var(--sports)',kt:'#fff',url:'sports/'},news:{n:'02',nom:'RCD News',k:'var(--news)',kt:'#fff',url:'news/'},ent:{n:'03',nom:'RCD Entertainment',k:'var(--ent)',kt:'#140d00',url:'entretenimiento/'},star:{n:'04',nom:'Star Pride',k:'var(--star)',kt:'#1a0012',url:'star-pride/'}};
if(innerWidth<760)document.querySelectorAll('video[data-src]').forEach(v=>{const s=v.dataset.src;if(!/-(m|v|vert)\.mp4$/.test(s))v.dataset.src=s.replace(/\.mp4$/,'-m.mp4')});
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
  <div class="ep__img"><img src="${img(v.id,t)}" ${grande?'':'srcset="'+img(v.id,'360')+' 360w, '+img(v.id,'640')+' 640w" sizes="(max-width:640px) 116px, 360px"'} alt="Fotograma de ${v.p}" loading="${i<2?'eager':'lazy'}" width="640" height="360"><span class="ep__dur">${dur(v.s)}</span></div>
  <div><span class="ep__can mono"><i></i>${modo==='fila'&&document.body.dataset.canal===undefined?c.nom+' · ':''}${v.p}</span><h3>${v.t}</h3><span class="ep__meta">${meta}</span></div></article>`}
window.RCDep=ep;

/* cabecera sólida al bajar */
const cab=$('.cab');const fija=()=>cab&&cab.classList.toggle('solida',scrollY>40||!document.querySelector('.zap,.portada'));fija();addEventListener('scroll',fija,{passive:true});

/* reproductor */
const modal=$('#modal');
function abre(id){const v=V.find(x=>x.id===id);if(!v||!modal)return;const c=CAN[v.c]||{};modal.style.setProperty('--k',c.k);
 $('#marco').innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="${v.t.replace(/"/g,'')}"></iframe>`;
 $('#mCan').textContent=(c.nom||'')+' · '+v.p+' · '+fecha(v.d);$('#mTit').textContent=v.t;modal.classList.add('abierto');$('#cerrar').focus();document.body.style.overflow='hidden'}
window.RCDabre=abre;
function cierra(){if(!modal)return;modal.classList.remove('abierto');$('#marco').innerHTML='';document.body.style.overflow=''}
document.addEventListener('click',e=>{const el=e.target.closest('[data-v]');if(el){e.preventDefault();abre(el.dataset.v)}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')cierra();if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('[data-v]')){e.preventDefault();abre(e.target.dataset.v)}});
if(modal){$('#cerrar').onclick=cierra;modal.addEventListener('click',e=>{if(e.target===modal)cierra()})}

/* aparición */
if(!quieto&&'IntersectionObserver'in window){const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add('visto');io.unobserve(x.target)}}),{rootMargin:'0px 0px -8% 0px'});$$('.ver').forEach(el=>io.observe(el))}else $$('.ver').forEach(el=>el.classList.add('visto'));

/* ===== portada: zapping entre canales ===== */
const zap=$('.zap');const GL=()=>document.documentElement.classList.contains('gl');
if(zap){
 const vids=$$('.zap__v',zap),btns=$$('.mando button',zap),datos=JSON.parse($('#zapDatos').textContent);
 const cv=$('.zap__ruido',zap),cx=cv.getContext('2d');let actual=0,timer,DUR=9000;
 if(quieto||innerWidth<640)zap.classList.add('quieto');
 window.RCDponer=(i,r)=>poner(i,r);
 if(!GL()&&!quieto&&!sessionStorage.getItem('rcdOn')){zap.classList.add('encendiendo');sessionStorage.setItem('rcdOn','1');setTimeout(()=>zap.classList.remove('encendiendo'),1300)}
 function ruido(ms){cv.width=160;cv.height=90;const t0=performance.now();zap.classList.add('zapeando');
  (function f(t){const im=cx.createImageData(160,90);for(let i=0;i<im.data.length;i+=4){const g=Math.random()*255;im.data[i]=im.data[i+1]=im.data[i+2]=g;im.data[i+3]=255}cx.putImageData(im,0,0);
   if(t-t0<ms)requestAnimationFrame(f);else zap.classList.remove('zapeando')})(t0)}
 function poner(i,conRuido){if(conRuido&&scrollY>innerHeight*.05){clearTimeout(timer);timer=setTimeout(()=>poner(i,true),DUR);return}const d=datos[i];actual=i;window.RCDactual=i;zap.dispatchEvent(new CustomEvent('canal',{detail:{i}}));
  const ui=j=>{const e=datos[j];document.body.dataset.canal=e.c;$('#zCh').textContent='CH '+e.n;$('#zNom').textContent=e.nom;$('#zProg').textContent=e.prog;$('#zTxt').textContent=e.txt;const ir=$('#zIr');ir.href=e.url;ir.querySelector('span').textContent='Entrar a '+e.nom};
  window.RCDui=ui;if(!zap.classList.contains('gl-sala'))ui(i);
  if(!GL())vids.forEach((v,j)=>{if(j===i){if(!v.src)v.src=v.dataset.src;v.currentTime=0;v.play().catch(()=>{});v.classList.add('on')}else{v.classList.remove('on');v.pause()}});
  btns.forEach((b,j)=>b.setAttribute('aria-pressed',j===i));

  if(conRuido&&!quieto){if(GL()){zap.classList.add('zapeando');setTimeout(()=>zap.classList.remove('zapeando'),420)}else ruido(260)}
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
 const az=V.find(x=>x.id==='epNfJ0RhNbk')||V.find(x=>x.p==='Corriente Azul');if(az){ult.push(az);vistos.add(az.id)}
 ['sports','ent','star'].forEach(c=>{const v=V.find(x=>x.c===c&&!vistos.has(x.id));if(v){ult.push(v);vistos.add(v.id)}});
 const resto=V.filter(x=>!vistos.has(x.id)&&x.c==='sports'&&!x.x).slice(0,3);
 const prim=ult.shift();$('#aireG').innerHTML=ep(prim,'grande',0);
 if(document.documentElement.classList.contains('gl-buceo')||innerWidth>1080){const im=$('#aireG .ep__img');if(im&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const vv=document.createElement('video');Object.assign(vv,{muted:true,loop:true,playsInline:true,autoplay:true,src:'media/destino.mp4'});vv.className='ep__vivo';vv.setAttribute('aria-hidden','true');im.prepend(vv);im.classList.add('con-vivo');vv.play().catch(()=>{})}}
 $('#aireL').innerHTML=[...ult,...resto].slice(0,5).map((v,i)=>ep(v,'fila',i+1)).join('')}

/* ===== subweb de canal ===== */
const rej=$('#rejilla');
if(rej){const C=document.body.dataset.canal;const lista=V.filter(v=>v.c===C&&!v.x);lista.sort((a,b)=>b.d.localeCompare(a.d));let prog='todos',equipo=null,n=9;
 const EQ={emelec:/emelec|corriente azul/i,bsc:/barcelona|bsc|ídolo/i};
 const ordenP=$$('.filtros button').map(b=>b.dataset.p).filter(p=>p!=='todos');
 function mezcla(l){const g=ordenP.map(p=>l.filter(v=>v.p===p));const out=[];let i=0;while(out.length<l.length&&i<60){g.forEach(x=>{if(x[i])out.push(x[i])});i++}return out.concat(l.filter(v=>!out.includes(v)))}
 function filtra(){const l=lista.filter(v=>(prog==='todos'||v.p===prog)&&(!equipo||EQ[equipo].test(v.t+' '+v.p)));return prog==='todos'&&C!=='sports'?mezcla(l):l}
 const MODO={sports:'jornada',news:'news',ent:'cartel',star:'revista'}[C]||'';
 const DS=['dom','lun','mar','mié','jue','vie','sáb'];
 const fd=d=>{const f=new Date(+d.slice(0,4),+d.slice(4,6)-1,+d.slice(6,8));return{dd:String(f.getDate()).padStart(2,'0')+'/'+String(f.getMonth()+1).padStart(2,'0'),ds:DS[f.getDay()]}};
 const T=v=>v.t.replace(/</g,'&lt;');
 const R={
  jornada:(v,i)=>{const f=fd(v.d);return `<article class="jr" data-v="${v.id}" tabindex="0" role="button" aria-label="Ver: ${T(v)}"><span class="jr__f mono">${f.dd}<small>${f.ds}</small></span><span class="jr__p mono">${v.p}</span><b class="jr__t">${T(v)}</b><span class="jr__d mono">${dur(v.s)}</span><span class="jr__v mono">${vistas(v.v)||'—'}</span><span class="jr__img"><img src="${img(v.id,'360')}" alt="" loading="lazy" width="360" height="203"></span><i class="jr__ir" aria-hidden="true">▶</i></article>`},
  news:(v,i)=>i===0?`<article class="nw nw--1" data-v="${v.id}" tabindex="0" role="button" aria-label="Ver: ${T(v)}"><div class="nw__img"><img src="${img(v.id,'640')}" alt="" width="640" height="360"><span class="nw__rot"><b>RCD NEWS</b><span>${v.p}</span></span></div><h3 class="titular">${T(v)}</h3><span class="ep__meta">${[dur(v.s),vistas(v.v)].filter(Boolean).join(' · ')}</span></article>`
   :`<article class="nw" data-v="${v.id}" tabindex="0" role="button" aria-label="Ver: ${T(v)}"><time class="mono">${fd(v.d).dd}</time><div><span class="nw__p mono">${v.p}</span><h3>${T(v)}</h3></div><img src="${img(v.id,'360')}" alt="" loading="lazy" width="360" height="203"></article>`,
  cartel:(v,i)=>`<article class="ct" data-v="${v.id}" tabindex="0" role="button" aria-label="Ver: ${T(v)}"><div class="ct__img"><img src="${img(v.id,'640')}" alt="" loading="${i<4?'eager':'lazy'}" width="640" height="360"><span class="ct__dur mono">${dur(v.s)}</span></div><span class="ct__f mono">${v.p} · ${fd(v.d).ds} ${fd(v.d).dd}</span><b class="ct__t">${T(v)}</b></article>`,
  revista:(v,i)=>`<article class="rv${i<2?' rv--g':''}" data-v="${v.id}" tabindex="0" role="button" aria-label="Ver: ${T(v)}"><div class="rv__img"><img src="${img(v.id,i<2?'640':'360')}" alt="" loading="lazy" width="640" height="360"></div><span class="rv__p mono">${v.p} · ${fecha(v.d)}</span><h3>${T(v)}</h3></article>`};
 const CUANTOS={jornada:10,news:7,cartel:12,revista:8};
 function pinta(){const l=filtra();let k;if(MODO){k=Math.min(n===9?CUANTOS[MODO]:n,l.length)}else{k=Math.min(n,l.length);if(k>3&&innerWidth>640)k=3+3*Math.floor((k-3)/3)}
  rej.className='rejilla'+(MODO?' rejilla--'+MODO:'');
  rej.innerHTML=l.length?(MODO==='news'?'<div class="nw__col1">'+R.news(l[0],0)+'</div><div class="nw__col2"><span class="nw__cab mono">Más reportajes</span>'+l.slice(1,k).map((v,i)=>R.news(v,i+1)).join('')+'</div>':l.slice(0,k).map((v,i)=>MODO?R[MODO](v,i):ep(v,'',i)).join('')):'<p class="vacio">No hay episodios con ese filtro.</p>';
  const m=$('#mas');if(m)m.hidden=l.length<=k||MODO==='cartel';rej.dispatchEvent(new Event('pintada'))}
 $$('.filtros button').forEach(b=>b.addEventListener('click',()=>{prog=b.dataset.p;n=9;$$('.filtros button').forEach(x=>x.setAttribute('aria-pressed',x===b));pinta()}));
 $$('.equipos button,.clasico__lado').forEach(b=>b.addEventListener('click',()=>{equipo=equipo===b.dataset.e?null:b.dataset.e;$$('.equipos button,.clasico__lado').forEach(x=>x.setAttribute('aria-pressed',x.dataset.e===equipo));n=9;pinta();if(b.classList.contains('clasico__lado'))$('#episodios').scrollIntoView({behavior:quieto?'auto':'smooth'})}));
 $('#mas')&&$('#mas').addEventListener('click',()=>{n=(n===9&&MODO?CUANTOS[MODO]:n)+9;pinta()});
 $$('.programa[data-p],.pg[data-p]').forEach(p=>p.addEventListener('click',()=>{const b=$(`.filtros button[data-p="${p.dataset.p}"]`);if(b){b.click();$('#episodios').scrollIntoView({behavior:quieto?'auto':'smooth'})}}));
 pinta();
 $$('[data-ultimo]').forEach(a=>{const v=lista[0];if(v)a.dataset.v=v.id});
 $$('[data-fecha-prog]').forEach(el=>{const v=lista.find(x=>x.p===el.dataset.fechaProg);if(v){const dias=(Date.now()-new Date(+v.d.slice(0,4),+v.d.slice(4,6)-1,+v.d.slice(6,8)))/864e5;el.textContent=dias<45?'Último: '+fecha(v.d):'A la carta'}});
 $$('.otro--mon').forEach(o=>{const v=$('video',o);if(!v)return;const on=()=>{if(!v.src)v.src=v.dataset.src;v.play().catch(()=>{});o.classList.add('reprod')};o.addEventListener('mouseenter',on);o.addEventListener('focus',on);o.addEventListener('mouseleave',()=>{v.pause();o.classList.remove('reprod')})});
}

/* casos de marca: el vídeo corre al entrar en pantalla */
if('IntersectionObserver'in window){const vo=new IntersectionObserver(es=>es.forEach(x=>{const v=x.target;if(x.isIntersecting&&!quieto){v.play().catch(()=>{})}else v.pause()}),{threshold:.35});$$('.caso video').forEach(v=>vo.observe(v))}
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
  const mto='mailto:info@redcanaldigital.com?subject='+encodeURIComponent('Anunciarme en RCD'+(marca?' · '+marca:''))+'&body='+encodeURIComponent(cuerpo);const wa='https://wa.me/593939731582?text='+encodeURIComponent(cuerpo.replace('Hola, equipo de RCD:','Hola, equipo comercial de RCD 👋'));
  $('#rEnviar').href=wa;const b=$('#bEnviar');if(b)b.href=wa;const ml=$('#rMail');if(ml)ml.href=mto;
  const ch=[...fa.querySelectorAll('input[name=canal]:checked')];const vm=ch.length?Math.round(ch.reduce((a,i)=>a+ +i.dataset.vm,0)/ch.length):0,ds=ch.reduce((a,i)=>a+ +i.dataset.ds,0);
  const rv=$('#rVm');if(rv)rv.textContent=vm?(vm>=1000?(vm/1000).toLocaleString('es-EC',{maximumFractionDigits:1})+' mil':vm):'—';const rd=$('#rDs');if(rd)rd.textContent=ds||'—'};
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

/* ===== parrilla, "ahora en RCD" y buscador ===== */
(function(){const P=window.RCD_P||[],YT=window.RCD_YT||{},V=window.RCD_V||[];const RAIZ=document.body.dataset.raiz||'';
 const $=(s,c=document)=>c.querySelector(s);
 const CN={sports:['01','RCD Sports','var(--sports)','sports/'],news:['02','RCD News','var(--news)','news/'],ent:['03','RCD Entertainment','var(--ent)','entretenimiento/'],star:['04','Star Pride','var(--star)','star-pride/'],yeveya:['05','Yeveya','var(--yeveya)','productora/']};
 const DIAS=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
 function ec(){const f=new Intl.DateTimeFormat('en-US',{timeZone:'America/Guayaquil',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());const g=t=>f.find(x=>x.type===t).value;
  const d=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(g('weekday'));return{dia:d===0?7:d,min:+g('hour')*60+ +g('minute'),txt:g('hour')+':'+g('minute')}}
 const mins=h=>+h.slice(0,2)*60+ +h.slice(3);const fin=p=>{const t=mins(p.h)+p.m;return String(Math.floor(t/60)%24).padStart(2,'0')+':'+String(t%60).padStart(2,'0')};
 const ultimo=p=>V.filter(v=>v.c===p.c&&v.p===p.p).sort((a,b)=>b.d.localeCompare(a.d))[0];
 const deDia=d=>P.filter(p=>p.d.includes(d)).sort((a,b)=>mins(a.h)-mins(b.h));
 const enVivo=(p,t,d)=>p.d.includes(d)&&t>=mins(p.h)&&t<mins(p.h)+p.m;
 function vivo(c,p){const m=$('#modal');if(!m||!YT[c])return;m.style.setProperty('--k',CN[c][2]);
  $('#marco').innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/live_stream?channel=${YT[c]}&autoplay=1" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="${CN[c][1]} en directo"></iframe>`;
  $('#mCan').textContent=CN[c][1]+' · EN DIRECTO';$('#mTit').textContent=p.p;m.classList.add('abierto');document.body.style.overflow='hidden';$('#cerrar').focus()}
 function ver(p,ahoraSi){if(ahoraSi)return vivo(p.c,p);const u=ultimo(p);if(u&&window.RCDabre)window.RCDabre(u.id)}
 window.RCDver=ver;
 /* portada */
 const main=$('#ahMain'),hoy=$('#ahHoy');
 function pintaAhora(){if(!main)return;const t=ec();$('#ahReloj').textContent=DIAS[t.dia%7]+' · '+t.txt+' en Ecuador';
  const lista=deDia(t.dia),ya=lista.filter(p=>enVivo(p,t.min,t.dia));
  let sig=lista.find(p=>mins(p.h)>t.min),cuando='Hoy';if(!sig){for(let k=1;k<=7&&!sig;k++){const d=(t.dia-1+k)%7+1;sig=deDia(d)[0];cuando=k===1?'Mañana':DIAS[d%7]}}
  const tarjeta=(p,estado)=>{const k=CN[p.c],u=ultimo(p);return `<button type="button" class="vivo-card${estado==='vivo'?' es-vivo':''}" data-p="${P.indexOf(p)}" style="--k:${k[2]}">
   <span class="vivo-card__img">${u?`<img src="${RAIZ}img/v/${u.id}-640.webp" alt="" width="640" height="360">`:''}<i class="vivo-card__play" aria-hidden="true">▶</i></span>
   <span class="vivo-card__txt"><span class="mono vivo-card__est">${estado==='vivo'?'<span class="vivo-dot"></span> En directo ahora':'Próximo directo · '+cuando+' '+p.h}</span><b>${p.p}</b><span class="mono">CH ${k[0]} · ${k[1]} · ${p.h}–${fin(p)}</span>
   <span class="boton boton--c">${estado==='vivo'?'Ver en directo ▶':'Ver el último programa ▶'}</span></span></button>`};
  main.innerHTML=ya.length?ya.map(p=>tarjeta(p,'vivo')).join(''):(sig?tarjeta(sig,'prox'):'');
  let extra=[];for(let k=1;k<=7&&lista.length+extra.length<6;k++){const d=(t.dia-1+k)%7+1;extra=extra.concat(deDia(d).map(p=>({p,d})))}extra=extra.slice(0,Math.max(0,6-lista.length));
  const DC=['','Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];
  hoy.innerHTML=lista.map(p=>{const pas=lista.length&&mins(p.h)+p.m<=t.min,v=lista.length&&enVivo(p,t.min,t.dia);return `<li><button type="button" data-p="${P.indexOf(p)}" class="${pas?'pasado':''}${v?' es-vivo':''}" style="--k:${CN[p.c][2]}"><span class="mono">${p.h}</span><b>${p.p}</b><span class="mono">${v?'<span class="vivo-dot"></span> En directo':CN[p.c][1]}</span></button></li>`}).join('')+extra.map(({p,d})=>`<li><button type="button" data-p="${P.indexOf(p)}" style="--k:${CN[p.c][2]}"><span class="mono">${DC[d]} ${p.h}</span><b>${p.p}</b><span class="mono">${CN[p.c][1]}</span></button></li>`).join('')}
 if(main){pintaAhora();setInterval(pintaAhora,30000);document.addEventListener('click',e=>{const b=e.target.closest('.ahora [data-p]');if(!b)return;const p=P[+b.dataset.p],t=ec();ver(p,enVivo(p,t.min,t.dia))})}
 /* página de parrilla */
 const riel=$('#riel');
 if(riel){const tabs=[...document.querySelectorAll('.dias button')],lista=$('#listaDia');let dia=ec().dia;{const hoy=dia;let k=0;while(!deDia(dia).length&&k<7){dia=dia%7+1;k++}if(dia!==hoy){const ds=document.querySelector('.dias');if(ds&&!document.querySelector('.descanso')){const n=document.createElement('p');n.className='descanso mono';const DN2=['','lunes','martes','miércoles','jueves','viernes','sábado','domingo'];n.innerHTML='<span class="vivo-dot"></span> Hoy '+DN2[hoy]+' la red descansa · Te enseñamos la programación del '+DN2[dia];ds.before(n)}}}
  const DN=['','lunes','martes','miércoles','jueves','viernes','sábado','domingo'],BY=['','MO','TU','WE','TH','FR','SA','SU'];
  function proximos(n){const t=ec(),out=[];for(let k=0;k<8&&out.length<n;k++){const d=(t.dia-1+k)%7+1;deDia(d).forEach(p=>{if(out.length>=n)return;const fin2=mins(p.h)+p.m;if(k===0&&fin2<=t.min)return;out.push({p,d,k,vivo:k===0&&enVivo(p,t.min,d)})})}return out}
  function ics(p){const t=ec();let k=0;for(;k<8;k++){const d=(t.dia-1+k)%7+1;if(p.d.includes(d)&&(k>0||mins(p.h)>t.min))break}
   const ahora=new Date(),f=new Date(ahora.getTime()+k*864e5),ymd=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Guayaquil'}).format(f).replace(/-/g,'');
   const hh=p.h.replace(':',''),fi=fin(p).replace(':',''),dias=p.d.map(x=>BY[x]).join(',');
   const txt=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//RCD//Parrilla//ES','BEGIN:VEVENT','UID:'+p.c+'-'+hh+'-'+ymd+'@redcanaldigital.com','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z','DTSTART;TZID=America/Guayaquil:'+ymd+'T'+hh+'00','DTEND;TZID=America/Guayaquil:'+ymd+'T'+fi+'00','RRULE:FREQ=WEEKLY;BYDAY='+dias,'SUMMARY:'+p.p+' · '+CN[p.c][1],'DESCRIPTION:En directo en '+CN[p.c][1]+' (RCD Red Canal Digital).','URL:https://www.youtube.com/channel/'+(YT[p.c]||''),'BEGIN:VALARM','TRIGGER:-PT10M','ACTION:DISPLAY','DESCRIPTION:'+p.p+' empieza en 10 minutos','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/calendar'}));a.download=p.p.normalize('NFD').replace(/[^\w]+/g,'-').toLowerCase()+'.ics';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
  const pa=$('#paAhora');
  function pintaPA(){if(!pa)return;const l=proximos(3);pa.innerHTML=l.map(({p,d,k,vivo},i)=>{const c=CN[p.c],u=ultimo(p),cuando=vivo?'<span class="vivo-dot"></span> En directo ahora':(i===0?'Próximo · ':'A continuación · ')+(k===0?'hoy':k===1?'mañana':'el '+DN[d])+' '+p.h;
   return `<article class="pa__item${vivo?' es-vivo':''}${i===0?' pa__item--1':''}" style="--k:${c[2]}"><button type="button" class="pa__img" data-p="${P.indexOf(p)}" aria-label="${vivo?'Ver en directo':'Ver el último programa de'} ${p.p}">${u?`<img src="${RAIZ}img/v/${u.id}-640.webp" alt="" width="640" height="360">`:''}<i aria-hidden="true">▶</i></button><div class="pa__txt"><span class="mono">${cuando}</span><b>${p.p}</b>${i===0&&!vivo?`<span class="pa__cuenta" data-ini="${k*1440+mins(p.h)}" aria-label="Cuenta atrás hasta el directo"></span>`:''}<span class="mono pa__can">CH ${c[0]} · ${c[1]} · ${p.h}–${fin(p)}</span><button type="button" class="pa__cal" data-ics="${P.indexOf(p)}">＋ Añadir a mi calendario</button></div></article>`}).join('')}
  pintaPA();setInterval(pintaPA,30000);
  function cuenta(){const c=pa&&pa.querySelector('.pa__cuenta');if(!c)return;const t=ec(),seg=new Date().getSeconds();let r=(+c.dataset.ini)*60-(t.min*60+seg);if(r<0)r=0;const h=Math.floor(r/3600),m=Math.floor(r%3600/60),x=r%60,z=n=>String(n).padStart(2,'0');c.innerHTML=`<em>Empieza en</em><span>${h?`<b>${h}</b><i>h</i>`:''}<b>${z(m)}</b><i>min</i><b>${z(x)}</b><i>s</i></span>`}
  cuenta();setInterval(cuenta,1000);
  document.addEventListener('click',e=>{const b=e.target.closest('[data-ics]');if(b){e.preventDefault();e.stopPropagation();ics(P[+b.dataset.ics])}},true);
  const pos=m=>((m-14*60)/(9*60)*100);
  function pinta(){const t=ec();tabs.forEach(b=>{const s=+b.dataset.dia===dia;if(s&&b.parentElement.scrollWidth>b.parentElement.clientWidth)b.parentElement.scrollLeft=b.offsetLeft-b.parentElement.offsetLeft-8;b.setAttribute('aria-selected',s);b.tabIndex=s?0:-1;b.classList.toggle('hoy',+b.dataset.dia===t.dia)});
   riel.querySelectorAll('.riel__fila').forEach(f=>{const c=f.dataset.c;f.querySelector('.riel__pista').innerHTML=deDia(dia).filter(p=>p.c===c).map(p=>{const v=dia===t.dia&&enVivo(p,t.min,dia),pas=dia===t.dia&&mins(p.h)+p.m<=t.min;
    return `<button type="button" class="bloque${v?' es-vivo':''}${pas?' pasado':''}" data-p="${P.indexOf(p)}" style="--i:${P.indexOf(p)%12};left:${pos(mins(p.h))}%;width:${Math.min(p.m,23*60+59-mins(p.h))/(9*60)*100}%"><span class="mono">${v?'<span class="vivo-dot"></span> EN DIRECTO':p.h+'–'+fin(p)}</span><b>${p.p}</b></button>`}).join('')||(()=>{for(let k=1;k<=7;k++){const d=(dia-1+k)%7+1,x=deDia(d).find(p=>p.c===c);if(x)return `<span class="riel__vacio mono">Vuelve el ${['','lunes','martes','miércoles','jueves','viernes','sábado','domingo'][d]} a las ${x.h}</span>`}return c==='news'?`<span class="riel__vacio mono">A la carta · Noticias y Análisis en YouTube</span>`:''})();f.classList.toggle('vacia',!deDia(dia).some(p=>p.c===c))});
   const ah=$('#rielAhora');if(dia===t.dia&&t.min>=14*60){ah.style.left=pos(t.min)+'%';ah.style.display='block'}else ah.style.display='none';
   const l=deDia(dia);lista.innerHTML=l.length?l.map(p=>{const v=dia===t.dia&&enVivo(p,t.min,dia),pas=dia===t.dia&&mins(p.h)+p.m<=t.min,k=CN[p.c];return `<li><button type="button" class="${v?'es-vivo':''}${pas?' pasado':''}" data-p="${P.indexOf(p)}" style="--k:${k[2]}"><span class="mono">${p.h}<br>${fin(p)}</span><span><b>${p.p}</b><span class="mono">${v?'<span class="vivo-dot"></span> En directo ahora':'CH '+k[0]+' · '+k[1]}</span></span><i aria-hidden="true">▶</i></button><button type="button" class="lista-dia__cal" data-ics="${P.indexOf(p)}" aria-label="Añadir ${p.p} a mi calendario">＋ Calendario</button></li>`}).join(''):(()=>{let sig=null,k=1;for(;k<=7&&!sig;k++){sig=deDia((dia-1+k)%7+1)[0]}k--;const cu=k===1?'mañana':DIAS[((dia-1+k)%7+1)%7].toLowerCase();return `<li class="riel__vacio" style="padding:22px 0;border-bottom:1px solid var(--filete)"><b style="display:block;font-size:18px;margin-bottom:6px">Hoy no hay directos</b><span class="mono">El próximo: ${sig?sig.p+', '+cu+' '+sig.h:'—'}</span></li>`})()}
  tabs.forEach(b=>b.addEventListener('click',()=>{dia=+b.dataset.dia;pinta()}));
  document.querySelector('.dias').addEventListener('keydown',e=>{if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;dia=(dia+(e.key==='ArrowRight'?0:5))%7+1;pinta();tabs[dia-1].focus()});
  document.addEventListener('click',e=>{const b=e.target.closest('.parrilla [data-p]');if(!b)return;const p=P[+b.dataset.p],t=ec();ver(p,dia===t.dia&&enVivo(p,t.min,dia))});
  pinta();setInterval(pinta,30000)}
 /* buscador */
 const bz=$('#buscador'),q=$('#bQ'),res=$('#bRes');if(!bz)return;
 const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const progs=[...new Set(V.map(v=>v.c+'|'+v.p))].map(x=>{const[c,p]=x.split('|');return{c,p,n:V.filter(v=>v.c===c&&v.p===p).length}});
 function abreB(){bz.classList.add('abierto');document.body.style.overflow='hidden';q.value='';busca();setTimeout(()=>q.focus(),30)}
 function cierraB(){bz.classList.remove('abierto');document.body.style.overflow='';$('#abreBuscar').focus()}
 function busca(){const t=norm(q.value.trim());
  if(!t){res.innerHTML='<p class="mono buscador__ayuda">Prueba: Emelec · Barcelona · Vidan · La Víbora · Bukele</p>'+'<div class="buscador__grupo"><span class="mono">Programas</span>'+progs.filter(p=>p.n>1).map(fp).join('')+'</div>';return}
  const ps=progs.filter(p=>norm(p.p+' '+CN[p.c][1]).includes(t)),es=V.filter(v=>!v.x&&norm(v.t+' '+v.p+' '+CN[v.c][1]).includes(t)).sort((a,b)=>b.d.localeCompare(a.d)).slice(0,12);
  res.innerHTML=(ps.length?'<div class="buscador__grupo"><span class="mono">Programas</span>'+ps.map(fp).join('')+'</div>':'')+(es.length?'<div class="buscador__grupo"><span class="mono">Episodios · '+es.length+'</span>'+es.map(v=>`<button type="button" class="b-ep" data-v="${v.id}" style="--k:${CN[v.c][2]}"><img src="${RAIZ}img/v/${v.id}-360.webp" alt="" width="360" height="203" loading="lazy"><span><span class="mono">${CN[v.c][1]} · ${v.p}</span><b>${v.t}</b></span></button>`).join('')+'</div>':'')||`<p class="buscador__nada">No hay nada con «${q.value}». Prueba con el nombre de un programa o un equipo.</p>`}
 function fp(p){const pp=P.find(x=>x.c===p.c&&x.p===p.p);return `<a class="b-prog" href="${RAIZ}${CN[p.c][3]}#episodios" style="--k:${CN[p.c][2]}"><i></i><b>${p.p}</b><span class="mono">${CN[p.c][1]}${pp?' · '+(pp.d.length===5?'L-V':pp.d.map(d=>['','Lun','Mar','Mié','Jue','Vie','Sáb','Dom'][d]).join(', '))+' '+pp.h:''}</span></a>`}
 q.addEventListener('input',busca);$('#abreBuscar').addEventListener('click',abreB);$('#bCerrar').addEventListener('click',cierraB);
 bz.addEventListener('click',e=>{if(e.target===bz)cierraB();const b=e.target.closest('.b-ep');if(b){cierraB();window.RCDabre&&window.RCDabre(b.dataset.v)}});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&bz.classList.contains('abierto'))cierraB();else if((e.key==='/'||(e.key==='k'&&(e.metaKey||e.ctrlKey)))&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();abreB()}})})();
/* el indicador CH se esconde mientras la sala está fijada */
(function(){const s=document.querySelector('.sala');if(!s)return;const f=()=>{const r=s.getBoundingClientRect();document.body.classList.toggle('en-sala',r.top<innerHeight*.5&&r.bottom>innerHeight*.5)};addEventListener('scroll',f,{passive:true});f()})();

/* ===== cambio de canal entre páginas ===== */
(function(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||/captura/.test(location.search))return;
 const CN={sports:['01','#2f6bff','RCD Sports'],news:['02','#ff2d2d','RCD News'],entretenimiento:['03','#ffb21c','RCD Entertainment'],'star-pride':['04','#ff4fc2','Star Pride'],productora:['05','#39b7ff','Yeveya Producciones'],parrilla:['GUÍA','#ffffff','Parrilla'],anunciate:['AD','#ffffff','Anúnciate'],'':['RCD','#ffffff','Red Canal Digital']};
 const ov=document.createElement('div');ov.className='cambio';ov.setAttribute('aria-hidden','true');
 ov.innerHTML='<canvas width="128" height="72"></canvas><div class="cambio__osd"><b></b><span></span></div>';document.body.appendChild(ov);
 const cv=ov.querySelector('canvas'),cx=cv.getContext('2d');let anim;
 function estatica(){const im=cx.createImageData(128,72);for(let i=0;i<im.data.length;i+=4){const g=Math.random()*255;im.data[i]=im.data[i+1]=im.data[i+2]=g;im.data[i+3]=255}cx.putImageData(im,0,0);anim=requestAnimationFrame(estatica)}
 function destino(url){const r=document.body.dataset.raiz||'';const u=new URL(url,location.href);const m=u.pathname.match(/\/rcd\/([^/]*)\/?/);return CN[m?m[1]:'']||CN['']}
 function pinta(d){ov.querySelector('b').textContent=d[0]==='RCD'||d[0]==='GUÍA'||d[0]==='AD'?d[0]:'CH '+d[0];ov.querySelector('span').textContent=d[2];ov.style.setProperty('--k',d[1])}
 const viene=sessionStorage.getItem('rcdCambio');
 if(viene){sessionStorage.removeItem('rcdCambio');pinta(JSON.parse(viene));ov.classList.add('on','sale');estatica();setTimeout(()=>{ov.classList.remove('on');setTimeout(()=>{cancelAnimationFrame(anim);ov.classList.remove('sale')},450)},260)}
 document.addEventListener('click',e=>{const a=e.target.closest('a');if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||a.target==='_blank')return;
  const u=new URL(a.href,location.href);if(u.origin!==location.origin||u.hash&&u.pathname===location.pathname||!/\/rcd\//.test(u.pathname))return;
  e.preventDefault();const d=destino(u.href);pinta(d);sessionStorage.setItem('rcdCambio',JSON.stringify(d));ov.classList.add('on','entra');estatica();setTimeout(()=>location.href=u.href,300)});
 addEventListener('pageshow',e=>{if(e.persisted){ov.classList.remove('on','entra');cancelAnimationFrame(anim)}});
})();

/* v7 · sintonizar al entrar, reloj de News y código de tiempo de la Productora */
(()=>{
 const q=matchMedia('(prefers-reduced-motion: reduce)').matches||/captura/.test(location.search);
 const c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d'),im=x.createImageData(96,96);
 for(let i=0;i<im.data.length;i+=4){const v=Math.random()*255|0;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255}
 x.putImageData(im,0,0);document.documentElement.style.setProperty('--ruido',`url(${c.toDataURL()})`);
 if(!q&&'IntersectionObserver' in window){
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('sintoniza');io.unobserve(e.target)}}),{threshold:0,rootMargin:'0px 0px 20% 0px'});
  const marca=()=>document.querySelectorAll('.ep__img,.canal__prev,.programa,.otro').forEach((el,i)=>{if(el.querySelector(':scope>.estatica'))return;const s=document.createElement('i');s.className='estatica';s.setAttribute('aria-hidden','true');el.style.setProperty('--d',((i%4)*.08)+'s');el.appendChild(s);io.observe(el)});
  marca();const mo=new MutationObserver(marca);document.querySelectorAll('#rejilla,#aireG,#aireL').forEach(n=>mo.observe(n,{childList:true}));
 }
 const rs=document.querySelectorAll('[data-reloj]');
 if(rs.length){const f=()=>{const h=new Date().toLocaleTimeString('es-EC',{timeZone:'America/Guayaquil',hour:'2-digit',minute:'2-digit',hour12:false});rs.forEach(r=>r.textContent=h)};f();setInterval(f,15000)}
 const tc=document.querySelector('[data-tc]');
 if(tc&&!q){const t0=performance.now(),p=n=>String(n).padStart(2,'0');const f=()=>{const s=(performance.now()-t0)/1000;tc.textContent=`${p(s/3600|0)}:${p(s/60%60|0)}:${p(s%60|0)}:${p((s%1)*25|0)}`;requestAnimationFrame(f)};f()}
})();
/* v50: vídeos a sangre solo al acercarse */
(function(){const vs=document.querySelectorAll('video[data-lazy]');if(!vs.length)return;const io=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;const v=e.target;io.unobserve(v);v.querySelectorAll('source[data-src]').forEach(s=>{s.src=s.dataset.src;s.removeAttribute('data-src')});v.load();v.play().catch(()=>{})}),{rootMargin:'600px 0px'});vs.forEach(v=>io.observe(v))})();

/* v61: zapping entre páginas: estática y número de canal al llegar */
(()=>{
 const quieto=matchMedia('(prefers-reduced-motion: reduce)').matches;
 document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(!a||a.target==='_blank'||e.metaKey||e.ctrlKey)return;try{const u=new URL(a.href,location.href);if(u.origin===location.origin&&u.pathname!==location.pathname)sessionStorage.setItem('rcdZap','1')}catch(_){}},true);
 if(quieto||!sessionStorage.getItem('rcdZap'))return;sessionStorage.removeItem('rcdZap');
 const M={sports:['01','RCD SPORTS','#2f6bff'],news:['02','RCD NEWS','#ff2d2d'],ent:['03','RCD ENTERTAINMENT','#ffb21c'],star:['04','STAR PRIDE','#ff4fc3'],yeveya:['05','YEVEYA PRODUCCIONES','#38b8ff']};
 const c=document.body.dataset.canal;const d=M[c]||['00','RCD · RED CANAL DIGITAL','#f3f1ec'];
 const z=document.createElement('div');z.className='zapid';z.setAttribute('aria-hidden','true');z.style.setProperty('--zk',d[2]);
 z.innerHTML=`<canvas></canvas><div class="zapid__osd"><b>CH ${d[0]}</b><span>${d[1]}</span></div>`;
 document.body.appendChild(z);
 const cv=z.querySelector('canvas'),x=cv.getContext('2d');cv.width=160;cv.height=100;const im=x.createImageData(160,100);let t0=performance.now();
 (function f(now){const p=(now-t0);for(let i=0;i<im.data.length;i+=4){const v=Math.random()*255|0;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255}x.putImageData(im,0,0);if(p<260)requestAnimationFrame(f);else z.classList.add('fuera')})(t0);
 setTimeout(()=>z.remove(),1300);
})();

/* v62: parrilla: en las filas sin directo ese día, sus últimos programas a la carta */
(()=>{const V=window.RCD_V||[];const R=document.body.dataset.raiz||'';
 const pon=()=>document.querySelectorAll('.riel__fila').forEach(f=>{const pi=f.querySelector('.riel__pista');if(!pi||!pi.querySelector('.riel__vacio')||pi.querySelector('.riel__vod'))return;
  const l=V.filter(v=>v.c===f.dataset.c).sort((a,b)=>b.d.localeCompare(a.d)).slice(0,3);if(!l.length)return;
  pi.insertAdjacentHTML('beforeend','<span class="riel__vod">'+l.map(v=>`<button type="button" class="riel__ep" data-v="${v.id}" aria-label="Ver: ${v.t.replace(/"/g,'&quot;')}"><img src="${R}img/v/${v.id}-360.webp" alt="" width="96" height="54" loading="lazy"><span>${v.t}</span></button>`).join('')+'</span>')});
 const r=document.querySelector('.riel');if(!r)return;pon();new MutationObserver(pon).observe(r,{childList:true,subtree:true});
})();

/* v63: portada: a la carta de los demás canales bajo el próximo directo */
(()=>{const el=document.getElementById('ahCarta');if(!el)return;const V=window.RCD_V||[];
 const M={news:['02','RCD News','var(--news)'],ent:['03','Entertainment','var(--ent)'],star:['04','Star Pride','var(--star)']};
 const l=Object.keys(M).map(c=>V.filter(v=>v.c===c).sort((a,b)=>b.d.localeCompare(a.d))[0]).filter(Boolean);
 el.innerHTML='<span class="mono ahora__cet">A la carta en los otros canales</span><div class="ahora__cl">'+l.map(v=>{const m=M[v.c];return `<article class="ep ahora__ce" data-v="${v.id}" tabindex="0" role="button" aria-label="Ver: ${v.t.replace(/"/g,'&quot;')}" style="--k:${m[2]}"><div class="ep__img"><img src="img/v/${v.id}-360.webp" alt="" loading="lazy" width="360" height="203"></div><span class="mono">CH ${m[0]} · ${m[1]}</span><b>${v.t}</b></article>`}).join('')+'</div>';
})();

/* Configurador de anunciantes: «Ver un ejemplo» rellena el formulario con un caso de muestra y enseña el mensaje que le llega a RCD por WhatsApp. */
(function(){const fa=document.getElementById('formAnun');if(!fa)return;
 const b=document.createElement('button');b.type='button';b.className='ejemplo__btn mono';b.textContent='Ver un ejemplo';
 const caja=document.createElement('div');caja.className='ejemplo';caja.hidden=true;caja.setAttribute('aria-live','polite');
 fa.prepend(b);b.after(caja);
 const pon=(n,v,on)=>fa.querySelectorAll(`input[name=${n}]`).forEach(i=>{const k=on?on(i):i.value===v;if(i.checked!==k)i.checked=k});
 b.addEventListener('click',()=>{
  pon('canal',null,i=>i.dataset.c==='news');pon('formato','Mención en directo');pon('cuando','Este mes');
  fa.elements.marca.value='Ejemplo: una farmacia';fa.elements.contacto.value='';
  fa.dispatchEvent(new Event('change'));
  const wa=document.getElementById('rEnviar'),t=wa?new URL(wa.href).searchParams.get('text'):'';
  caja.innerHTML='<p class="mono ejemplo__et">Ejemplo · así le llega a RCD por WhatsApp</p><p class="ejemplo__msg"></p>';
  caja.querySelector('.ejemplo__msg').textContent=t;caja.hidden=false;
 });
 fa.addEventListener('input',e=>{if(e.isTrusted)caja.hidden=true});
})();
