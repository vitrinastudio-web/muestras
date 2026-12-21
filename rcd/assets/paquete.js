/* Paquete gráfico de RCD en SVG: mosca con la marca, rótulo del programa con hora de Guayaquil y cortinilla con la cruz del logo al cambiar de canal. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  // Marca RCD: dos barras redondeadas que se cruzan; el cruce queda hueco (evenodd) y dentro va el círculo de colores.
  const MARCA = '<svg viewBox="0 0 276 284" aria-hidden="true" class="pk__svg"><path fill-rule="evenodd" fill="currentColor" d="M104 4h68a44 44 0 0 1 44 44v236H106a44 44 0 0 1-44-44V46a42 42 0 0 1 42-42zM0 108a44 44 0 0 1 44-44h188a44 44 0 0 1 44 44v68a44 44 0 0 1-44 44H44a44 44 0 0 1-44-44z"/></svg><span class="pk__punto"></span>';
  const N = { sports: 'RCD Sports', news: 'RCD News', ent: 'RCD Entertainment', star: 'Star Pride', yeveya: 'Yeveya' };
  const fmt = new Intl.DateTimeFormat('es-EC', { timeZone: 'America/Guayaquil', hour: '2-digit', minute: '2-digit', hour12: false });
  const montar = (mon, leer, vigilar) => {
    if (!mon) return;
    const pk = document.createElement('div'); pk.className = 'pk'; pk.setAttribute('aria-hidden', 'true');
    pk.innerHTML = `<span class="pk__mosca">${MARCA}</span>
      <div class="pk__rot"><span class="pk__vivo mono">AL AIRE</span><span class="pk__prog"></span><span class="pk__can mono"></span><span class="pk__hora mono"></span></div>
      <div class="pk__corti"><span class="pk__b pk__b--v"></span><span class="pk__b pk__b--h"></span><span class="pk__c"></span></div>`;
    mon.appendChild(pk);
    const prog = pk.querySelector('.pk__prog'), can = pk.querySelector('.pk__can'), hora = pk.querySelector('.pk__hora');
    const tic = () => { hora.textContent = 'GYE ' + fmt.format(new Date()); }; tic(); setInterval(tic, 15000);
    let ult = '';
    const pon = (corte) => {
      const d = leer(); if (!d) return; const k = d.p + '|' + d.c; if (k === ult) return; ult = k;
      const cambia = () => { prog.textContent = d.p; can.textContent = N[d.c] || ''; pk.classList.remove('sale'); void pk.offsetWidth; pk.classList.add('entra'); };
      if (corte && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
        pk.classList.remove('corta'); void pk.offsetWidth; pk.classList.add('corta', 'sale');
        setTimeout(cambia, 380);
      } else cambia();
    };
    new MutationObserver(() => pon(true)).observe(vigilar, { attributes: true, subtree: true, attributeFilter: ['class'] });
    pon(false);
  };
  if (matchMedia('(max-width:760px)').matches) {
    montar(document.querySelector('.mvm__pgm'), () => { const b = document.querySelector('.mvm__in.al-aire'); return b && { p: b.dataset.n, c: b.dataset.c }; }, document.querySelector('.mvm__rej') || document.body);
  } else {
    montar(document.querySelector('.dial__mon'), () => { const a = document.querySelector('.dial__paso.on'); return a && { p: ((a.querySelector('.dial__prog') || {}).textContent || '').split('·')[0].trim(), c: a.dataset.c }; }, document.querySelector('.dial__txt') || document.body);
  }
})();
