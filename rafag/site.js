"use strict";
const number = "593968645688";
const services = {prueba:"una clase de prueba",entreno:"el entrenamiento guiado",nutricion:"una consulta nutricional",combo:"el plan de entrenamiento + nutrición"};
const rates = {3:{entreno:125,combo:160},4:{entreno:150,combo:190},5:{entreno:200,combo:220}};
function bookingUrl({plan,mode,day,slot,name,frequency}){
  const when = day ? new Intl.DateTimeFormat("es-EC",{dateStyle:"long",timeZone:"UTC"}).format(new Date(day+"T12:00:00Z")) : "";
  const timing = [when,slot ? "en la "+slot : ""].filter(Boolean).join(" ");
  const freq = rates[frequency]?.[plan] && mode!=="online" ? " ("+frequency+" veces por semana)" : "";
  const message = "Hola, soy "+name.trim()+". Me interesa "+services[plan]+freq+(mode==="online"?" en modalidad online":" en Entre Ríos")+". "+(timing?"Me queda mejor "+timing+". ":"")+"¿Me ayudan a confirmar disponibilidad?";
  return "https://wa.me/"+number+"?text="+encodeURIComponent(message);
}
if(typeof document !== "undefined"){
  const form=document.querySelector("#booking"), {plan,mode,day,slot,frequency,name}=form.elements;
  const picker=document.querySelector("#frequency"), note=document.querySelector("#booking-choice");
  day.min=new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Guayaquil",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  function showChoice(){
    note.hidden=!frequency.value;
    note.textContent=frequency.value ? "Frecuencia elegida: "+frequency.value+" sesiones por semana." : "";
  }
  function sync(changed){
    if(changed==="plan"&&plan.value==="prueba") mode.value="presencial";
    if(changed==="mode"&&mode.value==="online"&&plan.value==="prueba") plan.value="entreno";
    if(mode.value==="online"||!rates[frequency.value]?.[plan.value]) frequency.value="";
    showChoice();
  }
  plan.addEventListener("change",()=>sync("plan")); mode.addEventListener("change",()=>sync("mode"));
  document.querySelectorAll("[data-plan]").forEach(link=>link.addEventListener("click",()=>{
    plan.value=link.dataset.plan;
    frequency.value=link.dataset.compare ? picker.value : "";
    if(link.dataset.compare) mode.value="presencial";
    if(link.dataset.slot){slot.value=link.dataset.slot; mode.value="presencial";}
    sync("plan");
  }));
  picker.addEventListener("change",()=>{
    const change=rates[picker.value];
    document.querySelector("#compare-training").textContent="$"+change.entreno;
    document.querySelector("#compare-combo").textContent="$"+change.combo;
    if(frequency.value&&mode.value==="presencial"){frequency.value=picker.value; showChoice();}
  });
  name.addEventListener("input",()=>name.setCustomValidity(""));
  form.addEventListener("submit",event=>{
    event.preventDefault();
    if(!name.value.trim()){name.setCustomValidity("Escribe tu nombre para continuar.");name.reportValidity();return;}
    window.open(bookingUrl(Object.fromEntries(new FormData(form))),"_blank","noopener");
  });
  const menu=document.querySelector('#menu'),nav=document.querySelector('#nav');
  function expand(open){menu.setAttribute('aria-expanded',String(open));nav.classList.toggle('open',open)}
  document.addEventListener('click',e=>expand(menu.contains(e.target)&&!nav.classList.contains('open')));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){expand(false);menu.focus()}});
  const gallery=document.querySelector('.gallery'),photos=gallery.querySelectorAll('img'),dots=gallery.querySelectorAll('i');
  let index=0,start;
  function slide(step){
    index=(index+step+photos.length)%photos.length;
    photos.forEach((photo,i)=>{photo.hidden=i!==index;dots[i].classList.toggle('on',i===index)});
  }
  gallery.querySelectorAll('button').forEach((button,i)=>button.onclick=()=>slide(i?1:-1));
  gallery.ontouchstart=e=>start=e.touches[0];
  gallery.ontouchend=e=>{let end=e.changedTouches[0],dx=end.clientX-start.clientX;if(Math.abs(dx)>Math.max(45,Math.abs(end.clientY-start.clientY)))slide(dx<0?1:-1)};
  const dialog=document.querySelector('dialog'),video=dialog.querySelector('video');
  document.querySelectorAll('.watch,.film').forEach(button=>button.onclick=()=>{video.src=button.dataset.video;
    dialog.setAttribute('aria-label',button.textContent.trim());
    dialog.showModal();
    video.play().catch(()=>{})});
  const header=document.querySelector('.top');
  function setHeader(){header.classList.toggle('solid',scrollY>24)}
  setHeader();
  window.addEventListener('scroll',setHeader,{passive:true});
  dialog.querySelector('button').onclick=()=>dialog.close();
  dialog.onclose=()=>{video.pause();video.removeAttribute("src");video.load()};
}
if(typeof module !== "undefined")module.exports={bookingUrl,rates};

if(typeof document!=="undefined"){
  const track=document.querySelector('.track'),stage=track.querySelector('.hero');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let pending=false;
  function lightStudio(){
    pending=false;
    const travel=track.offsetHeight-stage.offsetHeight;
    const p=reduced.matches?1:Math.max(0,Math.min(1,-track.getBoundingClientRect().top/Math.max(1,travel)));
    stage.style.setProperty('--color',p.toFixed(3));
    stage.classList.toggle('lit',p>=.54);
    stage.querySelectorAll('.rail i').forEach((line,i)=>line.classList.toggle('active',p>=[.07,.34,.65][i]));
  }
  function schedule(){if(!pending){pending=true;requestAnimationFrame(lightStudio)}}
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule);
  reduced.addEventListener('change',schedule);
  lightStudio();
}
if(typeof document!=="undefined"){
 const slider=document.querySelector('#portrait'), views=document.querySelectorAll('[data-view]');
 function reveal(){
   document.querySelector('.lifting').style.clipPath='inset(0 '+(100-slider.value)+'% 0 0)';
   views.forEach(b=>{
     const selected=(slider.value<50)===(b.dataset.view==='0');
     b.classList.toggle('active',selected);
     b.setAttribute('aria-pressed',String(selected));
   });
   slider.style.setProperty('--position',slider.value+'%');
   slider.setAttribute('aria-valuetext',slider.value<50?'Consulta nutricional':'Entrenamiento con mancuernas');
 }
 views.forEach(b=>b.onclick=()=>{slider.value=b.dataset.view;reveal()});
 slider.oninput=reveal;reveal();
 const frequency=document.getElementById('frequency'),days=document.querySelectorAll('[data-days]');
 function loadPlates(){
   days.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.days===frequency.value)));
   document.querySelector('.days').style.setProperty('--offset',(Number(frequency.value)-3)*100+'%');
   document.querySelectorAll('.barbell .disc').forEach((p,i)=>p.classList.toggle('off',i%5>=Number(frequency.value)));
 }
 days.forEach(b=>b.onclick=()=>{
   if(frequency.value===b.dataset.days)return;
   frequency.value=b.dataset.days;
   frequency.dispatchEvent(new Event('change'));
   loadPlates();
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
     document.querySelectorAll('.compare-plans .price[id]').forEach(price=>
       price.animate([{opacity:.35,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:360,easing:'ease-out'}));
   }
 });
 loadPlates();
 const date=document.querySelector('#day');
 function validateDate(){
   const weekend=date.value && [0,6].includes(date.valueAsDate.getUTCDay());
   date.setCustomValidity(weekend?'Elige un día de lunes a viernes.':'');
 }
 date.oninput=validateDate;
}

if (typeof document !== "undefined") {
  const tariff = document.querySelector("#tarifas .tariff");
  tariff.addEventListener("toggle", () => {
    if (!tariff.open || tariff.getBoundingClientRect().top < window.innerHeight * .25) return;
    tariff.scrollIntoView({
      block: "start",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
    });
  });
}

/* Mejoras de Vitrina Studio: barra fija en el móvil y chat que aparece al verlo */
if(typeof document!=="undefined"){
  const dock=document.querySelector('.dock'),hero=document.querySelector('.track'),agenda=document.querySelector('#agenda');
  if(dock){
    dock.hidden=false;document.body.classList.add('con-dock');
    const tick=()=>{const past=hero.getBoundingClientRect().bottom<0,a=agenda.getBoundingClientRect(),inForm=a.top<innerHeight&&a.bottom>0;dock.classList.toggle('on',past&&!inForm)};
    addEventListener('scroll',tick,{passive:true});tick();
    dock.querySelector('[data-plan]').addEventListener('click',()=>{const f=document.querySelector('#plan');f.value='prueba';f.dispatchEvent(new Event('change'))});
  }
  const chat=document.querySelector('.chat');
  if(chat&&'IntersectionObserver' in window){new IntersectionObserver((es,o)=>es.forEach(e=>{if(e.isIntersecting){chat.classList.add('seen');o.disconnect()}}),{threshold:.6}).observe(chat)}else if(chat)chat.classList.add('seen');
}
