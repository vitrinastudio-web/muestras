/* Mirador CrossFit · muestra. Sin librerías: si este archivo falla, la página se lee entera igual. */
(function(){
  'use strict';
  var d=document, w=window, raiz=d.documentElement;
  var reduce=w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s,c){return (c||d).querySelector(s)}
  function $$(s,c){return Array.prototype.slice.call((c||d).querySelectorAll(s))}
  function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
  function ease(t){return 1-Math.pow(1-t,3)}

  /* ---------- LED de 7 segmentos ---------- */
  var SEG={a:'12,2 48,2 42,9 18,9',b:'51,5 51,47 45,43 45,12',c:'51,53 51,95 45,88 45,57',d:'12,98 48,98 42,91 18,91',e:'9,53 15,57 15,88 9,95',f:'9,5 15,12 15,43 9,47',g:'12,50 18,46 42,46 48,50 42,54 18,54'};
  var DIG={'0':'abcdef','1':'bc','2':'abged','3':'abgcd','4':'fgbc','5':'afgcd','6':'afgedc','7':'abc','8':'abcdefg','9':'abcdfg'};
  function montarLed(el){
    var h='';
    for(var i=0;i<4;i++){
      if(i===2)h+='<svg viewBox="0 0 16 100" aria-hidden="true"><circle class="dots" cx="8" cy="33" r="5"/><circle class="dots" cx="8" cy="67" r="5"/></svg>';
      h+='<svg viewBox="0 0 60 100" aria-hidden="true"><g transform="skewX(-6) translate(6 0)">';
      for(var k in SEG)h+='<polygon class="seg off" data-s="'+k+'" points="'+SEG[k]+'"/>';
      h+='</g></svg>';
    }
    el.innerHTML=h; el._dig=$$('svg g',el);
  }
  function led(el,txt){
    if(!el)return;
    if(!el._dig)montarLed(el);
    if(el._t===txt)return; el._t=txt;
    var n=txt.replace(':','');
    el._dig.forEach(function(g,i){
      var on=DIG[n.charAt(i)]||'';
      $$('polygon',g).forEach(function(p){p.classList.toggle('off',on.indexOf(p.getAttribute('data-s'))<0)});
    });
  }
  $$('[data-led]').forEach(function(el){led(el,el.getAttribute('data-led'))});
  function mmss(s){s=Math.max(0,Math.round(s));var m=Math.floor(s/60),r=s%60;return (m<10?'0':'')+m+':'+(r<10?'0':'')+r}

  /* ---------- Tinta: las palabras se encienden al leer ---------- */
  $$('.tinta').forEach(function(el){
    el.innerHTML=el.textContent.trim().split(/\s+/).map(function(t){return '<span class="w">'+t+'</span>'}).join(' ');
    el._w=$$('.w',el);
  });

  /* ---------- Scroll ---------- */
  var hero=$('#hero'), heroFoto=$('#heroFoto'), l1=$('#heroL1'), ven=$('#heroVen'), cta=$('#heroCta'), pista=$('#heroPista'), sedesK=$('.hero__sedes'), puerta=$('#puerta'), cifras=$('.hero__cifras'), vid=$('#puertaVid'), pTxt=$('#puertaTxt'), vidCargado=false;
  var cab=$('#cab'), reloj=$('#reloj'), cinco=$('#cinco'), piz=$('.cinco__piz'), ledCinco=$('#ledCinco');
  var niveles=$$('.niveles li'), tintas=$$('.tinta'), barra=$('#barraMovil');
  var pend=false, vh=w.innerHeight;
  w.addEventListener('resize',function(){vh=w.innerHeight;pedir()});
  function pedir(){if(!pend){pend=true;requestAnimationFrame(pintar)}}
  w.addEventListener('scroll',pedir,{passive:true});

  var cincoContado=false;
  function pintar(){
    pend=false;
    var y=w.scrollY||w.pageYOffset, total=Math.max(1,raiz.scrollHeight-vh);
    cab.classList.toggle('solida',y>30);

    var hr=hero?hero.getBoundingClientRect():null, hp=0;
    if(hero){hp=clamp(-hr.top/Math.max(1,hero.offsetHeight-vh),0,1)}
    /* reloj: 04:57 → 05:00 al abrir la puerta; después avanza hasta las 05:59 */
    if(hp<1){led(reloj,hp>=.8?'05:00':'04:5'+Math.min(9,7+Math.floor(hp/.8*3)))}
    else{var resto=clamp((y-(hero.offsetTop+hero.offsetHeight-vh))/Math.max(1,total-(hero.offsetTop+hero.offsetHeight-vh)),0,1);var m=Math.floor(resto*59);led(reloj,'05:'+(m<10?'0':'')+m)}
    if(hero&&!reduce&&hr.bottom>0){
      var p=hp, e=ease(p), q=ease(clamp(p/.5,0,1)), mov=w.innerWidth<=700;
      heroFoto.style.transform='scale('+(1+.7*e).toFixed(4)+')';
      var sube=(-q*vh*.7).toFixed(1);
      l1.style.transform='translate3d(0,'+sube+'px,0)';
      if(sedesK)sedesK.style.transform='translate3d(0,'+sube+'px,0)';
      ven.style.transform='translate3d(0,'+(-q*vh*.75).toFixed(1)+'px,0) scale('+(1+(mov?.1:.35)*q).toFixed(4)+')';
      cta.style.transform='translate3d(0,'+(q*vh*.6).toFixed(1)+'px,0)';if(cifras){cifras.style.transform='translate3d(0,'+(q*vh*.6).toFixed(1)+'px,0)';cifras.style.opacity=(1-q*1.6).toFixed(3)}
      if(pista)pista.style.transform='translate3d(0,'+(q*vh*.6).toFixed(1)+'px,0)';
      var o=ease(clamp((p-.42)/.42,0,1));
      if(puerta){
        var ins=((1-o)*28).toFixed(2);puerta.style.opacity=clamp(o*4,0,1).toFixed(3);
        puerta.style.clipPath='inset('+ins+'% '+ins+'% '+ins+'% '+ins+'%)';
        puerta.style.boxShadow='0 0 0 100vmax rgba(0,0,0,'+(.62*o).toFixed(3)+')';
        if(!vidCargado&&p>.15){vidCargado=true;var so=$('source',vid);so.src=so.getAttribute('data-src');vid.load()}
        if(o>.02&&vid.paused){var pr=vid.play();if(pr&&pr.catch)pr.catch(function(){})}
        if(o<=.02&&!vid.paused)vid.pause();
        if(pTxt)pTxt.classList.toggle('ve',o>.92);
      }
    }else if(vid&&!vid.paused&&hr&&hr.bottom<=0){vid.pause()}
    if(barra){
      var fueraHero=hero?hero.getBoundingClientRect().bottom<vh*.6:true;
      barra.classList.toggle('ve',fueraHero&&!barra._oculta);
    }
    tintas.forEach(function(el){
      var b=el.getBoundingClientRect(), f=clamp((vh*.88-b.top)/(b.height+vh*.35),0,1);
      var n=Math.round(f*el._w.length);
      el._w.forEach(function(s,i){s.classList.toggle('on',i<n)});
    });
    niveles.forEach(function(li,i){
      var b=li.getBoundingClientRect();
      li.classList.toggle('on',b.top<vh*.62);
      if(!reduce){var q=clamp((vh-b.top)/vh,0,1.2);li.style.setProperty('--x',(Math.max(0,1-q)*(i%2?8:0)).toFixed(2)+'vw')}
    });
    if(cinco){
      var c=cinco.getBoundingClientRect();
      if(c.top<vh&&c.bottom>0&&!reduce){
        cinco.style.setProperty('--py',(c.top*-.12).toFixed(1)+'px');
        if(piz)piz.style.setProperty('--pz',(c.top*.08).toFixed(1)+'px');
      }
      if(!cincoContado&&c.top<vh*.6){
        cincoContado=true;
        var s=['04:55','04:56','04:57','04:58','04:59','05:00'],k=0;
        if(reduce){led(ledCinco,'05:00')}else{
          var t=setInterval(function(){led(ledCinco,s[k++]);if(k>=s.length)clearInterval(t)},170);
        }
      }
    }
  }
  if(ledCinco)led(ledCinco,'04:55');
  pintar();

  /* ---------- Entradas al aparecer ---------- */
  if('IntersectionObserver' in w){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('on');io.unobserve(e.target)}})},{threshold:.25});
    $$('.sede,.ent,.citas,.cierre').forEach(function(el){io.observe(el)});
    var conCta=new IntersectionObserver(function(es){
      var algo=false;es.forEach(function(e){e.target._v=e.isIntersecting});
      $$('#clase,.cierre').forEach(function(el){if(el._v)algo=true});
      if(barra){barra._oculta=algo;pedir()}
    },{threshold:.15});
    $$('#clase,.cierre').forEach(function(el){conCta.observe(el)});
  }else{$$('.sede,.ent,.citas,.cierre').forEach(function(el){el.classList.add('on')})}

  /* ---------- La pizarra: primera clase en 3 pasos ---------- */
  var SEDES={
    samborondon:{nom:'Vía a Samborondón',wa:'593991886602',dias:{'Lunes a viernes':['5:00 am','6:00 am','7:00 am','8:00 am','9:00 am','4:00 pm','5:00 pm','6:00 pm','7:00 pm','8:00 pm'],'Sábado':['6:30 am','8:30 am','5:00 pm'],'Domingo':['11:00 am']}},
    costa:{nom:'Vía a la Costa',wa:'593991072830',dias:{'Lunes a viernes':['En la mañana','En la tarde'],'Sábado':['7:00 a 10:00'],'Domingo':['11:00 a 12:00']}},
    alborada:{nom:'Alborada (Mirador Fitness)',ig:'miradorfitnessec',dias:{'Entre semana':['En la mañana','En la tarde'],'Fin de semana':['Sábado o domingo']}}
  };
  var NIVEL={nunca:'Nunca he hecho CrossFit',ya:'Ya he entrenado antes'};
  var est={sede:null,dia:null,hora:null,nivel:null};
  var CIRC='<svg class="circulo" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path pathLength="100" d="M10 24 C6 10 38 3 62 4 C88 6 99 15 96 25 C92 36 52 39 27 36 C9 34 2 27 13 12"/></svg>';
  function circulos(c){$$('.op',c).forEach(function(b){if(!$('svg',b))b.insertAdjacentHTML('beforeend',CIRC);b.style.setProperty('--len',100)})}
  circulos(d);
  function marcar(grupo,btn){$$('.op',grupo).forEach(function(b){b.setAttribute('aria-checked',b===btn?'true':'false')})}

  var gSede=$('[data-paso="sede"] .ops'), gNivel=$('[data-paso="nivel"] .ops'), dias=$('#dias'), horas=$('#horas');
  var msg=$('#msg'), enviar=$('#enviar'), nota=$('#nota');

  function pintarDias(){
    var s=SEDES[est.sede]; dias.innerHTML='';
    Object.keys(s.dias).forEach(function(nd){
      var b=d.createElement('button'); b.type='button'; b.setAttribute('role','tab'); b.textContent=nd;
      b.setAttribute('aria-selected',nd===est.dia?'true':'false');
      b.addEventListener('click',function(){est.dia=nd;est.hora=null;pintarDias();pintarHoras();mensaje()});
      dias.appendChild(b);
    });
  }
  function pintarHoras(){
    var s=SEDES[est.sede]; horas.innerHTML='';
    s.dias[est.dia].forEach(function(h){
      var b=d.createElement('button'); b.type='button'; b.className='op'; b.setAttribute('role','radio'); b.textContent=h;
      b.setAttribute('aria-checked',h===est.hora?'true':'false');
      b.addEventListener('click',function(){est.hora=h;marcar(horas,b);mensaje()});
      horas.appendChild(b);
    });
    circulos(horas);
  }
  function elegirSede(id){
    est.sede=id; est.dia=Object.keys(SEDES[id].dias)[0]; est.hora=null;
    $$('.op',gSede).forEach(function(b){b.setAttribute('aria-checked',b.getAttribute('data-sede')===id?'true':'false')});
    pintarDias(); pintarHoras(); mensaje();
  }
  function frase(){
    var h=est.hora, dia=est.dia.toLowerCase();
    if(/^\d/.test(h)&&h.indexOf(' a ')<0)return dia+' a las '+h;
    if(/^\d/.test(h))return dia+' de '+h;
    return dia+', '+h.toLowerCase();
  }
  function mensaje(){
    var s=est.sede&&SEDES[est.sede];
    var t='¡Hola Mirador! Quiero pedir mi primera clase'+(s?' en '+s.nom:'')+(est.hora?', '+frase():'')+'.'+(est.nivel?' '+NIVEL[est.nivel]+'.':'')+(s&&est.hora&&est.nivel?' ¿Qué tengo que llevar?':'');
    msg.textContent=t;
    var ok=s&&est.hora&&est.nivel;
    if(!ok){enviar.setAttribute('aria-disabled','true');enviar.href='#clase';enviar.removeAttribute('target');
      enviar.textContent=!s?'Elige sede, hora y nivel':!est.hora?'Te falta la hora':'Te falta el paso 3';return}
    enviar.removeAttribute('aria-disabled'); enviar.target='_blank'; enviar.rel='noopener';
    if(s.wa){enviar.href='https://wa.me/'+s.wa+'?text='+encodeURIComponent(t);enviar.textContent='Enviar por WhatsApp';nota.textContent='Se abre tu WhatsApp con el mensaje listo para '+s.nom+'.'}
    else{enviar.href='https://ig.me/m/'+s.ig;enviar.textContent='Copiar y abrir Instagram';nota.textContent='Alborada atiende por Instagram: copiamos el mensaje para que solo lo pegues.'}
    enviar._txt=t;
  }
  enviar.addEventListener('click',function(){
    if(est.sede&&SEDES[est.sede].ig&&enviar._txt&&navigator.clipboard){navigator.clipboard.writeText(enviar._txt).catch(function(){})}
  });
  $$('.op',gSede).forEach(function(b){b.addEventListener('click',function(){elegirSede(b.getAttribute('data-sede'))})});
  $$('.op',gNivel).forEach(function(b){b.addEventListener('click',function(){est.nivel=b.getAttribute('data-nivel');marcar(gNivel,b);mensaje()})});
  $$('[data-elegir]').forEach(function(b){b.addEventListener('click',function(){
    elegirSede(b.getAttribute('data-elegir'));
    $('#clase').scrollIntoView({behavior:reduce?'auto':'smooth'});
  })});

  /* ---------- Entrevista en Instagram (se carga solo al pulsar) ---------- */
  var modal=$('#modal'), ifr=$('#modalIf'), x=$('#modalX'), ultimo=null;
  function cerrar(){modal.hidden=true;ifr.removeAttribute('src');d.body.style.overflow='';if(ultimo)ultimo.focus()}
  $$('[data-reel]').forEach(function(b){b.addEventListener('click',function(){
    ultimo=b; ifr.src='https://www.instagram.com/reel/'+b.getAttribute('data-reel')+'/embed/';
    modal.hidden=false; d.body.style.overflow='hidden'; x.focus();
  })});
  x.addEventListener('click',cerrar);
  modal.addEventListener('click',function(e){if(e.target===modal)cerrar()});
  d.addEventListener('keydown',function(e){if(e.key==='Escape'&&!modal.hidden)cerrar()});
})();
