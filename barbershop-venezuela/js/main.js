(function () {
  var root = document.documentElement;
  root.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- scroll: cabecera, poste de avance, portada ---------- */
  var cab = document.querySelector('.cab');
  var poste = document.querySelector('.poste-avance');
  var portada = document.querySelector('.portada');
  var barra = document.querySelector('.barra');
  var turno = document.getElementById('turno');
  var portadaBtns = document.querySelector('.acciones--portada');
  var pend = false;
  function tick() {
    pend = false;
    var y = window.scrollY, vh = window.innerHeight;
    var max = document.documentElement.scrollHeight - vh;
    cab.classList.toggle('solida', y > 40);
    poste.style.setProperty('--avance', max > 0 ? (y / max).toFixed(4) : 0);
    poste.style.setProperty('--giro', (y * 0.6).toFixed(1) + 'px');
    if (!reduce) portada.style.setProperty('--pp', Math.min(1, y / vh).toFixed(3));
    /* la barra se esconde mientras el panel de turno está en pantalla */
    var r = turno.getBoundingClientRect();
    var pb = portadaBtns ? portadaBtns.getBoundingClientRect().bottom : 0;
    barra.classList.toggle('fuera', pb > 60 || (r.top < vh * .7 && r.bottom > vh * .3));
  }
  window.addEventListener('scroll', function () { if (!pend) { pend = true; requestAnimationFrame(tick); } }, { passive: true });
  window.addEventListener('resize', tick);
  tick();

  /* ---------- abierto ahora (hora de Guayaquil) ---------- */
  var HORAS = { 0: [10, 20], 1: [9, 21], 2: [9, 21], 3: [9, 21], 4: [9, 21], 5: [9, 21], 6: [9, 21] };
  function ahoraGye() {
    var p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Guayaquil', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
    var o = {}; p.forEach(function (x) { o[x.type] = x.value; });
    var dias = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return { dia: dias[o.weekday], h: parseInt(o.hour, 10) + parseInt(o.minute, 10) / 60 };
  }
  var est = document.querySelector('[data-estado]'), estTxt = document.querySelector('[data-estado-txt]');
  var abiertoHoy = true;
  try {
    var t = ahoraGye(), hh = HORAS[t.dia];
    if (t.h >= hh[0] && t.h < hh[1]) {
      est.classList.add('abierto');
      estTxt.textContent = 'Abierto ahora · hasta las ' + hh[1] + ':00';
      abiertoHoy = hh[1] - t.h > .75;
    } else {
      est.classList.add('cerrado');
      var manana = HORAS[(t.dia + 1) % 7];
      estTxt.textContent = t.h < hh[0] ? 'Cerrado · abre hoy a las ' + hh[0] + ':00' : 'Cerrado · abre mañana a las ' + manana[0] + ':00';
      abiertoHoy = t.h < hh[0];
    }
    document.querySelectorAll('[data-horario] li').forEach(function (li) {
      if (li.getAttribute('data-dias').split(',').indexOf(String(t.dia)) > -1) li.classList.add('hoy');
    });
  } catch (e) {}

  /* ---------- arma tu turno ---------- */
  var sel = { servicio: null, cuando: null };
  var msgEl = document.querySelector('[data-mensaje]');
  var aviso = document.querySelector('[data-aviso]');
  var hoyBtn = document.querySelector('[data-hoy]');
  if (!abiertoHoy && hoyBtn) { hoyBtn.disabled = true; hoyBtn.title = 'Hoy ya cerramos'; }
  function mensaje() {
    var s = sel.servicio, c = sel.cuando;
    var txt = 'Hola, Barbershop Venezuela. Quisiera un turno para ' + (s || '…');
    if (c) txt += (c === 'hoy' || c === 'mañana' ? ' ' : ', ') + c;
    if (s && c) txt += '. ¿A qué hora tienen espacio?';
    return txt;
  }
  function pinta() {
    msgEl.textContent = mensaje();
    msgEl.classList.remove('listo'); void msgEl.offsetWidth; msgEl.classList.add('listo');
  }
  document.querySelectorAll('[data-grupo]').forEach(function (g) {
    var nombre = g.getAttribute('data-grupo');
    g.addEventListener('click', function (e) {
      var b = e.target.closest('.chip'); if (!b || b.disabled) return;
      g.querySelectorAll('.chip').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      sel[nombre] = b.getAttribute('data-valor');
      pinta();
    });
  });
  document.querySelector('[data-enviar]').addEventListener('click', function () {
    var m = mensaje();
    aviso.textContent = 'Copia el mensaje de arriba y pégalo en el chat.';
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(m).then(function () { aviso.textContent = 'Mensaje copiado: pégalo en el chat de Instagram.'; }, function () {});
      }
    } catch (e) {}
  });

  /* ---------- la silla: servicios ---------- */
  var silla = document.querySelector('[data-silla]');
  if (silla) {
    var ops = silla.querySelectorAll('.silla__op'), posteS = silla.querySelector('.silla__poste'), pedirTxt = silla.querySelector('[data-pedir-txt]');
    var actual = ops[0];
    function mueve() { posteS.style.setProperty('--y', actual.offsetTop + 'px'); posteS.style.setProperty('--h', actual.offsetHeight + 'px'); }
    function elige(b, foco) {
      actual = b;
      ops.forEach(function (o) {
        var si = o === b; o.setAttribute('aria-selected', si); o.tabIndex = si ? 0 : -1;
        document.getElementById(o.getAttribute('aria-controls')).hidden = !si;
      });
      pedirTxt.textContent = b.getAttribute('data-nombre');
      mueve(); if (foco) b.focus();
    }
    ops.forEach(function (o, i) {
      o.addEventListener('click', function () { elige(o); });
      o.addEventListener('keydown', function (e) {
        var k = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
        if (k) { e.preventDefault(); elige(ops[(i + k + ops.length) % ops.length], true); }
      });
    });
    elige(ops[0]); window.addEventListener('resize', mueve);
    silla.querySelector('[data-pedir]').addEventListener('click', function () {
      var v = actual.getAttribute('data-sv');
      var chip = document.querySelector('[data-grupo="servicio"] [data-valor="' + v + '"]');
      if (chip) chip.click();
    });
  }

  /* ---------- vídeos: solo cuando se ven ---------- */
  var vids = document.querySelectorAll('video');
  if ('IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) {
          if (v.hasAttribute('data-perezoso')) { v.preload = 'auto'; v.removeAttribute('data-perezoso'); }
          if (!reduce) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        } else { v.pause(); }
      });
    }, { rootMargin: '120px 0px' });
    vids.forEach(function (v) { vio.observe(v); });
  }
  if (reduce) vids.forEach(function (v) { v.removeAttribute('autoplay'); v.pause(); });

})();
