/* Directo real: si un canal de RCD transmite ahora en YouTube, la portada lo muestra con el piloto AL AIRE.
   Solo prueba los canales que según la parrilla (hora de Ecuador) tienen programa en curso.
   El reproductor se monta oculto y solo se enseña si YouTube confirma que hay emisión; si no, se retira sin rastro. */
(() => {
  const P = window.RCD_P || [], YT = window.RCD_YT || {};
  const N = { sports: 'RCD Sports', news: 'RCD News', ent: 'RCD Entertainment', star: 'Star Pride' };
  const hero = matchMedia('(max-width:760px)').matches ? document.querySelector('.mvm__pgm') : document.querySelector('.zap');
  if (!hero || !P.length) return;
  const d = new Date(Date.now() - 5 * 3600e3), dia = d.getUTCDay() || 7, min = d.getUTCHours() * 60 + d.getUTCMinutes();
  const mins = h => { const [a, b] = h.split(':'); return +a * 60 + +b; };
  const cola = P.filter(p => YT[p.c] && p.d.includes(dia) && min >= mins(p.h) && min < mins(p.h) + p.m);
  if (!cola.length) return;
  const prueba = () => {
    const p = cola.shift(); if (!p) return;
    const capa = document.createElement('div'); capa.className = 'directo'; capa.hidden = true;
    capa.innerHTML = `<div class="directo__marco"><div></div></div>
      <p class="directo__piloto mono"><i></i>AL AIRE · ${p.p} · ${N[p.c]}</p>
      <button type="button" class="directo__cerrar mono">Ver la sala de control</button>`;
    hero.appendChild(capa);
    const f = document.createElement('iframe');
    f.title = `${N[p.c]} en directo`; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
    f.src = `https://www.youtube.com/embed/live_stream?channel=${YT[p.c]}&enablejsapi=1&autoplay=1&mute=1&playsinline=1&rel=0&origin=${location.origin}`;
    capa.querySelector('.directo__marco div').replaceWith(f);
    const quita = () => { capa.remove(); hero.classList.remove('con-directo'); };
    capa.querySelector('.directo__cerrar').onclick = quita;
    new window.YT.Player(f, { events: {
      onReady: e => { capa.hidden = false; hero.classList.add('con-directo'); e.target.mute(); e.target.playVideo(); },
      onError: () => { quita(); prueba(); } } });
  };
  window.onYouTubeIframeAPIReady = prueba;
  setTimeout(() => { const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(s); }, 1500);
})();
