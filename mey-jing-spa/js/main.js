(function () {
  var root = document.documentElement;
  root.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* filtro de tinta para el punto elegido */
  var ns = 'http://www.w3.org/2000/svg';
  var svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
  svg.setAttribute('aria-hidden', 'true'); svg.style.position = 'absolute';
  svg.innerHTML = '<filter id="tinta"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter>';
  document.body.appendChild(svg);

  /* cabecera sólida al bajar */
  var cab = document.querySelector('.cab');
  function cabecera() { cab.classList.toggle('solida', window.scrollY > 40); }

  /* puerta de luna: se abre con el scroll */
  var luna = document.querySelector('.luna');
  var fijo = document.querySelector('.luna__fijo');
  var ease = function (t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };
  var G = { p: 0, t: 0, r: 0, cx: 0, cy: 0, r0: 0, cx0: 0, cy0: 0 };
  function geometria() {
    var vw = window.innerWidth, vh = window.innerHeight, movil = vw <= 760;
    var p = 0;
    if (!reduce) {
      var total = luna.offsetHeight - vh;
      p = Math.min(1, Math.max(0, -luna.getBoundingClientRect().top / total));
    }
    var t = ease(Math.min(1, p / .72));
    G.r0 = movil ? Math.min(vw * .34, 150) : Math.min(vw * .22, vh * .37, 330);
    G.cx0 = movil ? vw * .5 : vw * .73;
    G.cy0 = movil ? vh * .73 : vh * .52;
    var rf = Math.hypot(vw, vh) / 2 * 1.03;
    G.p = p; G.t = t;
    G.r = G.r0 + (rf - G.r0) * t;
    G.cx = G.cx0 + (vw / 2 - G.cx0) * t;
    G.cy = G.cy0 + (vh / 2 - G.cy0) * t;
  }
  function puerta() {
    geometria();
    fijo.style.setProperty('--p', G.p.toFixed(3));
    fijo.style.setProperty('--r', G.r.toFixed(1) + 'px');
    fijo.style.setProperty('--cx', G.cx.toFixed(1) + 'px');
    fijo.style.setProperty('--cy', G.cy.toFixed(1) + 'px');
  }

  /* paisaje de tinta dibujado en código */
  var lienzo = document.querySelector('.escena__lienzo');
  var ctx = lienzo && lienzo.getContext ? lienzo.getContext('2d') : null;
  var dpr = 1, W = 0, H = 0;
  function rnd(s) { var x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); }
  function ruido(x) {
    var i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    return rnd(i) * (1 - u) + rnd(i + 1) * u;
  }
  function cresta(x, s) {
    return ruido(x + s) * .55 + ruido(x * 2.1 + s * 3) * .28 + ruido(x * 4.7 + s * 7) * .12 + ruido(x * 11 + s) * .05;
  }
  var CAPAS = [
    { v: -.02, a: .5, f: .9, al: .14, s: 11, d: .004 },
    { v: .16, a: .46, f: 1.2, al: .24, s: 23, d: .007 },
    { v: .32, a: .4, f: 1.6, al: .4, s: 37, d: .011 },
    { v: .5, a: .34, f: 2.1, al: .6, s: 51, d: .016 },
    { v: .7, a: .3, f: 2.6, al: .9, s: 67, d: .022 }
  ];
  function medir() {
    if (!ctx) return;
    dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth <= 760 ? 1.5 : 1.75);
    W = lienzo.clientWidth; H = lienzo.clientHeight;
    lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr);
  }
  function pinta(ms) {
    if (!ctx || !W) return;
    var T = ms / 1000;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var S = (G.r0 * 2) + (Math.max(W, H) * 1.05 - G.r0 * 2) * G.t;
    var cx = G.cx, mitad = S / 2, vertical = H > W, cy = G.cy + (vertical ? mitad * .16 * G.t : 0);
    /* cielo de papel */
    var cielo = ctx.createLinearGradient(0, cy - mitad, 0, cy + mitad);
    cielo.addColorStop(0, '#e6d6bd'); cielo.addColorStop(.5, '#ecdfca'); cielo.addColorStop(1, '#dcc3a2');
    ctx.fillStyle = cielo; ctx.fillRect(0, 0, W, H);
    /* luna marfil con halo */
    var sx = cx + mitad * (vertical ? .22 * G.t - .3 * (1 - G.t) : -.3), sy = cy - mitad * (.38 - G.t * .04), sr = mitad * .13;
    var halo = ctx.createRadialGradient(sx, sy, sr * .9, sx, sy, sr * 3.6);
    halo.addColorStop(0, 'rgba(255,248,232,.7)'); halo.addColorStop(.35, 'rgba(240,222,184,.28)'); halo.addColorStop(1, 'rgba(240,222,184,0)');
    ctx.fillStyle = halo; ctx.fillRect(sx - sr * 3.7, sy - sr * 3.7, sr * 7.4, sr * 7.4);
    var disco = ctx.createRadialGradient(sx - sr * .3, sy - sr * .3, sr * .1, sx, sy, sr);
    disco.addColorStop(0, '#fffaf0'); disco.addColorStop(1, '#f1dfb8');
    ctx.fillStyle = disco; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(168,122,63,.35)'; ctx.lineWidth = Math.max(1, mitad * .003); ctx.stroke();
    /* aves */
    ctx.strokeStyle = 'rgba(29,21,18,.55)'; ctx.lineWidth = Math.max(1, mitad * .006); ctx.lineCap = 'round';
    for (var b = 0; b < 3; b++) {
      var bx = cx + mitad * (vertical ? -.02 : .05) + ((T * mitad * .012 + b * mitad * .09) % (mitad * (vertical ? .3 : .7)));
      var by = cy - mitad * ((vertical ? .56 + .26 * G.t : .56) - b * .05) + Math.sin(T * .7 + b) * mitad * .01;
      var bw = mitad * (.028 - b * .005), al = Math.sin(T * 3 + b * 2) * bw * .35;
      ctx.beginPath(); ctx.moveTo(bx - bw, by - al); ctx.quadraticCurveTo(bx - bw * .4, by - bw * .35, bx, by);
      ctx.quadraticCurveTo(bx + bw * .4, by - bw * .35, bx + bw, by - al); ctx.stroke();
    }
    /* montañas por capas, con niebla entre ellas */
    var paso = Math.max(4, W / 260);
    for (var k = 0; k < CAPAS.length; k++) {
      var c = CAPAS[k];
      var base = cy + (c.v - G.t * .1 * (k / 4)) * mitad;
      var amp = c.a * mitad;
      var off = T * c.d;
      ctx.beginPath(); ctx.moveTo(-10, H + 10);
      for (var x = -10; x <= W + 10; x += paso) {
        var u = (x - cx) / mitad * c.f + off;
        var h = cresta(u, c.s);
        h = Math.pow(h, 1.6);
        ctx.lineTo(x, base - h * amp);
      }
      ctx.lineTo(W + 10, H + 10); ctx.closePath();
      var g = ctx.createLinearGradient(0, base - amp, 0, base + mitad * .32);
      var fin = k === CAPAS.length - 1 ? c.al * .92 : 0;
      g.addColorStop(0, 'rgba(29,21,18,' + c.al + ')');
      g.addColorStop(.45, 'rgba(46,32,26,' + (c.al * .55) + ')');
      g.addColorStop(1, 'rgba(58,40,30,' + fin + ')');
      ctx.fillStyle = g; ctx.fill();
      if (k === 1) picos(cx, cy, mitad, T);
      if (k >= 1 && k <= 3) {
        var ny = base + mitad * .04;
        var nx = cx + Math.sin(T * .12 + k) * mitad * .35;
        var niebla = ctx.createRadialGradient(nx, ny, 0, nx, ny, mitad * 1.1);
        niebla.addColorStop(0, 'rgba(240,229,212,.55)'); niebla.addColorStop(1, 'rgba(240,229,212,0)');
        ctx.save(); ctx.translate(nx, ny); ctx.scale(1, .14); ctx.translate(-nx, -ny);
        ctx.fillStyle = niebla; ctx.fillRect(nx - mitad * 1.2, ny - mitad * 1.2, mitad * 2.4, mitad * 2.4);
        ctx.restore();
      }
    }
  }
  /* picos verticales de Guilin y una pagoda */
  var PICOS = [[-.66,.5,.15],[-.5,.78,.17],[-.36,.46,.13],[-.12,.58,.16],[.06,.4,.12],[.24,.92,.19],[.42,.62,.15],[.6,.74,.17],[.76,.44,.13]];
  function pico(x, b, h, w, lean) {
    ctx.beginPath(); ctx.moveTo(x - w / 2, b);
    ctx.bezierCurveTo(x - w * .52, b - h * .55, x - w * .34 + lean, b - h, x + lean, b - h);
    ctx.bezierCurveTo(x + w * .34 + lean, b - h, x + w * .52, b - h * .55, x + w / 2, b);
    ctx.closePath(); ctx.fill();
  }
  function pagoda(x, y, s) {
    ctx.fillStyle = 'rgba(29,21,18,.78)';
    var pisos = 5, h = s / pisos;
    for (var i = 0; i < pisos; i++) {
      var w = s * (.42 - i * .06), yy = y - i * h;
      ctx.fillRect(x - w * .32, yy - h * .62, w * .64, h * .62);
      ctx.beginPath();
      ctx.moveTo(x - w * .62, yy - h * .58); ctx.quadraticCurveTo(x - w * .35, yy - h * .66, x, yy - h * .98);
      ctx.quadraticCurveTo(x + w * .35, yy - h * .66, x + w * .62, yy - h * .58);
      ctx.lineTo(x + w * .46, yy - h * .7); ctx.lineTo(x - w * .46, yy - h * .7); ctx.closePath(); ctx.fill();
    }
    ctx.fillRect(x - s * .008, y - s - h * .5, s * .016, h * .6);
  }
  function picos(cx, cy, mitad, T) {
    var b = cy + mitad * (.4 - G.t * .03), deriva = Math.sin(T * .05) * mitad * .01;
    for (var i = 0; i < PICOS.length; i++) {
      var q = PICOS[i], x = cx + q[0] * mitad + deriva * (i % 2 ? 1 : -1);
      var h = q[1] * mitad * .62, w = q[2] * mitad;
      var g = ctx.createLinearGradient(0, b - h, 0, b);
      var a = i % 3 === 0 ? .30 : (i % 3 === 1 ? .42 : .36);
      g.addColorStop(0, 'rgba(36,26,21,' + a + ')'); g.addColorStop(.7, 'rgba(60,42,32,' + (a * .45) + ')'); g.addColorStop(1, 'rgba(60,42,32,0)');
      ctx.fillStyle = g;
      pico(x, b, h, w, (i % 2 ? 1 : -1) * w * .06);
      if (i === 4) pagoda(x + w * .03, b - h + mitad * .006, mitad * .085);
    }
  }
  var visible = true, corriendo = false;
  function bucle(ms) {
    if (!visible || reduce) { corriendo = false; return; }
    pinta(ms); requestAnimationFrame(bucle);
  }
  function arranca() { if (!corriendo && !reduce) { corriendo = true; requestAnimationFrame(bucle); } }
  if (ctx) {
    medir(); geometria(); pinta(0);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) arranca(); }).observe(luna);
    }
    arranca();
    window.addEventListener('resize', function () { medir(); geometria(); pinta(performance.now()); });
    root.classList.add('con-escena');
  }

  /* el meridiano se dibuja con el scroll */
  var lista0 = document.querySelector('.puntos');
  var elegido = 0;
  function trazo() {
    var r = lista0.getBoundingClientRect(), vh = window.innerHeight;
    var p = Math.min(1, Math.max(0, (vh * .85 - r.top) / (r.height + vh * .3)));
    if (reduce) p = 1;
    lista0.style.setProperty('--llena', Math.max(p * 100, elegido) + '%');
  }
  var pend = false;
  function tick() { pend = false; cabecera(); puerta(); trazo(); if (reduce && ctx) pinta(0); }
  window.addEventListener('scroll', function () { if (!pend) { pend = true; requestAnimationFrame(tick); } }, { passive: true });
  window.addEventListener('resize', tick);
  tick();

  /* entradas al aparecer */
  var revs = document.querySelectorAll('.meridiano__cab, .ficha, .carta li, .voces > *, .datos > div, .tecnicas__sello');
  if ('IntersectionObserver' in window && !reduce) {
    revs.forEach(function (el) { el.classList.add('rev'); });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('ver'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -10% 0px' });
    revs.forEach(function (el) { io.observe(el); });
  }

  /* meridiano: zona → técnica → mensaje */
  var Z = {
    cabeza: { n: 'Masaje craneocervical', d: 'Trabajo en cabeza, nuca y cuello. Si además cargas los hombros, pídelo junto al masaje de espalda.', s: 'el masaje craneocervical' },
    espalda: { n: 'Masaje tradicional chino o gua sha', d: 'Presión firme a la manera china para descargar la espalda, o la técnica gua sha de raspado. Te recomendamos cuál al llegar.', s: 'un masaje de espalda (tradicional chino o gua sha)' },
    todo: { n: 'Masaje tradicional chino · cuerpo completo', d: 'Recorrido completo con técnicas chinas, de la cabeza a los pies.', s: 'un masaje tradicional chino de cuerpo completo' },
    pies: { n: 'Reflexología podal', d: 'Masaje en los pies siguiendo el mapa yin yang de reflexología.', s: 'una sesión de reflexología podal' }
  };
  var puntos = document.querySelectorAll('.punto');
  var vacia = document.querySelector('.ficha__vacia');
  var llena = document.querySelector('.ficha__llena');
  var lista = document.querySelector('.puntos');
  var mensaje = '';
  puntos.forEach(function (b, i) {
    b.addEventListener('click', function () {
      var z = Z[b.dataset.zona];
      puntos.forEach(function (o) { o.setAttribute('aria-checked', o === b ? 'true' : 'false'); });
      elegido = (i + 1) / puntos.length * 100; trazo();
      mensaje = 'Hola, Mey-Jing. Quisiera reservar ' + z.s + '. ¿Qué horario tienen disponible esta semana?';
      llena.querySelector('.ficha__nombre').textContent = z.n;
      llena.querySelector('.ficha__desc').textContent = z.d;
      llena.querySelector('.ficha__msg').textContent = mensaje;
      llena.querySelector('.ficha__aviso').textContent = '';
      vacia.hidden = true; llena.hidden = false;
      llena.classList.remove('entra'); void llena.offsetWidth; llena.classList.add('entra');
      if (window.innerWidth <= 760) llena.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
    });
    b.addEventListener('keydown', function (e) {
      var k = e.key, n = null;
      if (k === 'ArrowDown' || k === 'ArrowRight') n = puntos[(i + 1) % puntos.length];
      if (k === 'ArrowUp' || k === 'ArrowLeft') n = puntos[(i - 1 + puntos.length) % puntos.length];
      if (n) { e.preventDefault(); n.focus(); n.click(); }
    });
  });

  /* el enlace abre Instagram de forma nativa (vale en iPhone); antes se copia el mensaje */
  document.querySelector('[data-enviar]').addEventListener('click', function () {
    var aviso = llena.querySelector('.ficha__aviso');
    aviso.textContent = 'Copia el mensaje de arriba y pégalo en el chat.';
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(mensaje).then(function () { aviso.textContent = 'Mensaje copiado: pégalo en el chat de Instagram.'; }, function () {});
      }
    } catch (e) {}
  });
})();
