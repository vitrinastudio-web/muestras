// Medalla renderizada en Blender: 40 fotogramas que giran con el scroll (cara → reverso).
const canvas = document.getElementById('medal');
const wrap = canvas && canvas.parentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const N = 40, src = i => `assets/medal/m${String(i).padStart(3, '0')}.webp`;
const imgs = new Array(N);
const state = { flip: 0, lift: 0 };
window.__medal = state; // main.js mueve flip (0→1) con el scroll

if (canvas) {
  wrap.classList.add('seq');
  const ctx = canvas.getContext('2d');
  const load = i => new Promise(r => { const im = new Image(); im.decoding = 'async'; im.onload = () => { imgs[i] = im; r(); }; im.onerror = r; im.src = src(i); });
  const size = () => { const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio, 2); canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d); last = -1; };
  let last = -1, lastLift = -1;
  const nearest = i => { for (let k = 0; k < N; k++) { if (imgs[i - k]) return imgs[i - k]; if (imgs[i + k]) return imgs[i + k]; } };
  const draw = () => {
    const i = Math.max(0, Math.min(N - 1, Math.round(state.flip * (N - 1))));
    if (i !== last || Math.abs(state.lift - lastLift) > .002) {
      const im = nearest(i);
      if (im) { const w = canvas.width, h = canvas.height, s = 1 + state.lift * .05, dw = w * s, dh = h * s;
        ctx.clearRect(0, 0, w, h); ctx.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh); last = imgs[i] ? i : -1; lastLift = state.lift; }
    }
    requestAnimationFrame(draw);
  };
  size(); addEventListener('resize', size);
  load(0).then(() => {
    wrap.classList.add('ready'); requestAnimationFrame(draw);
    // El resto, en orden de uso, sin bloquear.
    (async () => { for (let i = 1; i < N; i++) await load(i); })();
  });
  // Inclinación suave con el ratón
  if (!reduce && matchMedia('(pointer:fine)').matches) {
    let tx = 0, ty = 0, x = 0, y = 0;
    addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; }, { passive: true });
    const tilt = () => { x += (tx - x) * .06; y += (ty - y) * .06; canvas.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 8}deg)`; requestAnimationFrame(tilt); };
    tilt();
  }
}
