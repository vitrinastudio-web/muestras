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
function vistas(v){if(v==null)return'';return v>=1000?(v/1000).toFixed(v>=10000?0:1).replace('.',',')+' mil vistas':v+' vistas'}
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
 function ruido(ms){cv.width=160;cv.height=90;const t0=performance.now();zap.classList.add('zapeando');
  (function f(t){const im=cx.createImageData(160,90);for(let i=0;i<im.data.length;i+=4){const g=Math.random()*255;im.data[i]=im.data[i+1]=im.data[i+2]=g;im.data[i+3]=255}cx.putImageData(im,0,0);
   if(t-t0<ms)requestAnimationFrame(f);else zap.classList.remove('zapeando')})(t0)}
 function poner(i,conRuido){const d=datos[i];actual=i;
  document.body.dataset.canal=d.c;
  vids.forEach((v,j)=>{if(j===i){if(!v.src)v.src=v.dataset.src;v.currentTime=0;v.play().catch(()=>{});v.classList.add('on')}else{v.classList.remove('on');v.pause()}});
  btns.forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
  $('#zCh').textContent='CH '+d.n;$('#zNom').textContent=d.nom;$('#zProg').textContent=d.prog;$('#zTxt').textContent=d.txt;
  const ir=$('#zIr');ir.href=d.url;ir.querySelector('span').textContent='Entrar a '+d.nom;
  if(conRuido&&!quieto)ruido(220);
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
 const resto=V.filter(x=>!vistos.has(x.id)&&x.c==='sports').slice(0,3);
 const prim=ult.shift();$('#aireG').innerHTML=ep(prim,'grande',0);
 $('#aireL').innerHTML=[...ult,...resto].slice(0,5).map((v,i)=>ep(v,'fila',i+1)).join('')}

/* ===== subweb de canal ===== */
const rej=$('#rejilla');
if(rej){const C=document.body.dataset.canal;const lista=V.filter(v=>v.c===C);let prog='todos',equipo=null,n=10;
 const EQ={emelec:/emelec|corriente azul/i,bsc:/barcelona|bsc|ídolo/i};
 const ordenP=$$('.filtros button').map(b=>b.dataset.p).filter(p=>p!=='todos');
 function mezcla(l){const g=ordenP.map(p=>l.filter(v=>v.p===p));const out=[];let i=0;while(out.length<l.length&&i<60){g.forEach(x=>{if(x[i])out.push(x[i])});i++}return out.concat(l.filter(v=>!out.includes(v)))}
 function filtra(){const l=lista.filter(v=>(prog==='todos'||v.p===prog)&&(!equipo||EQ[equipo].test(v.t+' '+v.p)));return prog==='todos'?mezcla(l):l}
 function pinta(){const l=filtra();rej.innerHTML=l.length?l.slice(0,n).map((v,i)=>ep(v,'',i)).join(''):'<p class="vacio">No hay episodios con ese filtro.</p>';
  const m=$('#mas');if(m)m.hidden=l.length<=n}
 $$('.filtros button').forEach(b=>b.addEventListener('click',()=>{prog=b.dataset.p;n=10;$$('.filtros button').forEach(x=>x.setAttribute('aria-pressed',x===b));pinta()}));
 $$('.equipos button').forEach(b=>b.addEventListener('click',()=>{equipo=equipo===b.dataset.e?null:b.dataset.e;$$('.equipos button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.e===equipo));n=10;pinta()}));
 $('#mas')&&$('#mas').addEventListener('click',()=>{n+=9;pinta()});
 $$('.programa[data-p]').forEach(p=>p.addEventListener('click',()=>{const b=$(`.filtros button[data-p="${p.dataset.p}"]`);if(b){b.click();$('#episodios').scrollIntoView({behavior:quieto?'auto':'smooth'})}}));
 pinta();
 $$('[data-ultimo]').forEach(a=>{const v=lista[0];if(v)a.dataset.v=v.id});
 $$('[data-fecha-prog]').forEach(el=>{const v=lista.find(x=>x.p===el.dataset.fechaProg);if(v)el.textContent='Último: '+fecha(v.d)});
}

/* ===== anúnciate ===== */
const fa=$('#formAnun');
if(fa){const res=()=>{const f=new FormData(fa);const can=f.getAll('canal'),fmt=f.getAll('formato');
  $('#rCan').textContent=can.length?can.join(', '):'Elige al menos un canal';$('#rFmt').textContent=fmt.length?fmt.join(', '):'Elige un formato';
  $('#rCuando').textContent=f.get('cuando')||'—';
  const seg=[...fa.querySelectorAll('input[name=canal]:checked')].reduce((a,i)=>a+ +i.dataset.seg,0);$('#rAlc').textContent=seg?(seg/1000).toLocaleString('es-EC',{maximumFractionDigits:1})+' mil':'—';
  const marca=(f.get('marca')||'').trim(),cont=(f.get('contacto')||'').trim();
  const cuerpo=`Hola, equipo de RCD:\n\nQuiero anunciarme en: ${can.join(', ')||'—'}\nFormato: ${fmt.join(', ')||'—'}\nCuándo: ${f.get('cuando')||'—'}\n\nMarca: ${marca}\nContacto: ${cont}`;
  $('#rEnviar').href='mailto:info@redcanaldigital.com?subject='+encodeURIComponent('Anunciarme en RCD'+(marca?' · '+marca:''))+'&body='+encodeURIComponent(cuerpo)};
 fa.addEventListener('input',res);fa.addEventListener('change',res);res();
 const pre=new URLSearchParams(location.search).get('canal');if(pre){const i=fa.querySelector(`input[name=canal][data-c="${pre}"]`);if(i){i.checked=true;res()}}}
})();
