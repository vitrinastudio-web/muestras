/* web-premium · formularios.js · Vitrina Studio
   Funciones de negocio sin dependencias: cita/estancia con calendario, presupuesto por pasos,
   seguimiento por código y registro de consentimiento (2 casillas separadas, n.º 169/299).

   MODO DEMO: si el formulario no tiene data-endpoint, nada sale del navegador: se muestra el resumen
   y un botón de WhatsApp/correo con el mensaje ya escrito. En producción, data-endpoint apunta a
   un Cloudflare Worker / Formspree / Make y el JSON llega con el registro de consentimiento. */
(() => {
  const L = document.documentElement.lang || 'es';
  const ES = L.startsWith('es');
  const T = (es, en) => (ES ? es : en);
  const fmtFecha = (d, opt = { weekday: 'long', day: 'numeric', month: 'long' }) => d.toLocaleDateString(L, opt);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const hoy = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  // Ocupación "creíble" y estable para la demo (en producción viene del calendario real)
  const ruido = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return (h % 1000) / 1000; };

  /* ---------- Consentimiento ---------- */
  function registroConsentimiento(form) {
    const casillas = [...form.querySelectorAll('[data-consiente]')];
    const reg = {
      fecha: new Date().toISOString(),
      pagina: location.pathname,
      idioma: L,
      version_politicas: form.dataset.versionPoliticas || '1.0',
      finalidad: form.dataset.finalidad || '',
      acepta: Object.fromEntries(casillas.map((c) => [c.dataset.consiente, c.checked])),
      ip: T('la registra el servidor al recibir el envío', 'recorded by the server on submission'),
    };
    try {
      const k = 'wp_consentimientos';
      const prev = JSON.parse(localStorage.getItem(k) || '[]');
      prev.push(reg); localStorage.setItem(k, JSON.stringify(prev.slice(-20)));
    } catch (_) { /* modo privado */ }
    return reg;
  }

  function validar(contenedor) {
    let ok = true, primero = null;
    contenedor.querySelectorAll('input,select,textarea').forEach((c) => {
      if (c.closest('[hidden]')) return;
      const valido = c.checkValidity();
      c.setAttribute('aria-invalid', valido ? 'false' : 'true');
      const err = c.closest('.campo,.consentimiento,fieldset')?.querySelector('.error');
      if (err) err.textContent = valido ? '' : (c.validationMessage || T('Revisa este campo', 'Check this field'));
      if (!valido && !primero) primero = c;
      ok = ok && valido;
    });
    if (primero) primero.focus();
    return ok;
  }

  async function enviar(form, datos) {
    const reg = registroConsentimiento(form);
    const cuerpo = { ...datos, consentimiento: reg, origen: location.href };
    const ep = form.dataset.endpoint;
    if (ep) {
      const r = await fetch(ep, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });
      if (!r.ok) throw new Error('envio');
    }
    return cuerpo;
  }

  function resumen(caja, titulo, filas, mensaje) {
    const tel = (caja.dataset.whatsapp || '').replace(/\D/g, '');
    const mail = caja.dataset.email || '';
    const codigo = 'R' + Math.random().toString(36).slice(2, 7).toUpperCase();
    caja.innerHTML = `<h3>${titulo}</h3>
      <p>${T('Referencia', 'Reference')}: <strong class="num">${codigo}</strong></p>
      <dl>${filas.filter((f) => f[1]).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
      <div class="acciones" style="justify-content:flex-start">
        ${tel ? `<a class="btn btn--acento" target="_blank" rel="noopener" href="https://wa.me/${tel}?text=${encodeURIComponent(mensaje + ' · ' + codigo)}">${T('Confirmar por WhatsApp', 'Confirm on WhatsApp')}</a>` : ''}
        ${mail ? `<a class="btn btn--claro" href="mailto:${mail}?subject=${encodeURIComponent(titulo + ' ' + codigo)}&body=${encodeURIComponent(mensaje)}">${T('Enviar por correo', 'Send by email')}</a>` : ''}
      </div>
      <p class="aviso-demo">${T('Web de muestra: en la versión real esto llega al instante al equipo y se confirma por WhatsApp o correo.', 'Sample site: in production this reaches the team instantly and is confirmed by WhatsApp or email.')}</p>`;
    caja.classList.add('visible');
    caja.setAttribute('tabindex', '-1'); caja.focus({ preventScroll: true });
    if (window.WP && WP.lenis) WP.lenis.scrollTo(caja, { offset: -120 }); else caja.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  /* ---------- Calendario (cita = 1 día + hora; estancia = rango de noches) ---------- */
  function calendario(raiz) {
    const modo = raiz.dataset.modo || 'cita';
    const cerrados = (raiz.dataset.cerrados || '0').split(',').map(Number); // 0 = domingo
    const horas = (raiz.dataset.horas || '09:00,10:00,11:00,12:00,15:00,16:00,17:00,18:00').split(',');
    const maxMeses = parseInt(raiz.dataset.meses || '4', 10);
    const form = raiz.closest('form');
    const salidaFecha = form.querySelector('[name="fecha"]');
    const salidaFin = form.querySelector('[name="fecha_fin"]');
    const salidaHora = form.querySelector('[name="hora"]');
    const cajaHoras = form.querySelector('.horas');
    const info = form.querySelector('[data-cal-info]');
    let vista = new Date(hoy()); vista.setDate(1);
    let ini = null, fin = null, hora = null;

    const ocupado = (d) => modo === 'estancia' ? ruido(iso(d) + 'n') > .78 : false; // en citas no se inventa ocupación
    const pocas = (d) => modo === 'estancia' && !ocupado(d) && ruido(iso(d) + 'p') > .62;
    const dows = [...Array(7)].map((_, i) => new Date(2024, 0, i + 1).toLocaleDateString(L, { weekday: 'short' }).slice(0, 2));

    function pintar() {
      const y = vista.getFullYear(), m = vista.getMonth();
      const primero = (new Date(y, m, 1).getDay() + 6) % 7, dias = new Date(y, m + 1, 0).getDate();
      const limite = new Date(hoy()); limite.setMonth(limite.getMonth() + maxMeses);
      let celdas = dows.map((d) => `<span class="cal__dow" aria-hidden="true">${d}</span>`).join('');
      celdas += '<span></span>'.repeat(primero);
      for (let i = 1; i <= dias; i++) {
        const d = new Date(y, m, i);
        const off = d < hoy() || d > limite || (modo === 'cita' && cerrados.includes(d.getDay())) || ocupado(d);
        const elegido = ini && +d === +ini || fin && +d === +fin;
        const rango = ini && fin && d > ini && d < fin;
        celdas += `<button type="button" class="cal__dia${pocas(d) && !off ? ' pocas' : ''}${rango ? ' is-rango' : ''}${elegido ? ' is-extremo' : ''}"
          data-d="${iso(d)}" ${off ? 'disabled' : ''} aria-pressed="${elegido}" aria-label="${fmtFecha(d)}${off ? ' · ' + T('no disponible', 'unavailable') : ''}">${i}</button>`;
      }
      raiz.innerHTML = `<div class="cal__cab"><span class="cal__mes" aria-live="polite">${vista.toLocaleDateString(L, { month: 'long', year: 'numeric' })}</span>
        <span class="cal__nav"><button type="button" data-mes="-1" aria-label="${T('Mes anterior', 'Previous month')}">&larr;</button>
        <button type="button" data-mes="1" aria-label="${T('Mes siguiente', 'Next month')}">&rarr;</button></span></div>
        <div class="cal__rejilla">${celdas}</div>
        <div class="cal__leyenda">${modo === 'cita' ? `<span>${T('Calendario de ejemplo: los horarios reales los confirma el equipo', 'Sample calendar: the team confirms actual times')}</span>` : `<span><i></i>${T('Últimas habitaciones', 'Last rooms')}</span><span>${T('Tachado: no disponible', 'Struck: unavailable')}</span>`}</div>`;
      const ahora = new Date(hoy()); ahora.setDate(1);
      raiz.querySelector('[data-mes="-1"]').disabled = +vista <= +ahora;
    }

    function pintarHoras() {
      if (!cajaHoras) return;
      if (!ini) { cajaHoras.innerHTML = `<p class="suave">${T('Elige primero un día.', 'Pick a day first.')}</p>`; return; }
      cajaHoras.innerHTML = horas.map((h) => {
        const lleno = modo === 'estancia' && ruido(iso(ini) + h) > .7;
        return `<button type="button" data-h="${h}" ${lleno ? 'disabled' : ''} aria-pressed="${h === hora}">${h}</button>`;
      }).join('');
    }

    function actualizarInfo() {
      if (salidaFecha) salidaFecha.value = ini ? iso(ini) : '';
      if (salidaFin) salidaFin.value = fin ? iso(fin) : '';
      if (salidaHora) salidaHora.value = hora || '';
      if (!info) return;
      if (modo === 'estancia') {
        const noches = ini && fin ? Math.round((fin - ini) / 864e5) : 0;
        info.textContent = !ini ? T('Elige la fecha de llegada.', 'Choose your arrival date.')
          : !fin ? T('Ahora la fecha de salida.', 'Now your departure date.')
          : `${fmtFecha(ini, { day: 'numeric', month: 'short' })} → ${fmtFecha(fin, { day: 'numeric', month: 'short' })} · ${noches} ${noches === 1 ? T('noche', 'night') : T('noches', 'nights')}`;
      } else {
        info.textContent = ini ? `${fmtFecha(ini)}${hora ? ' · ' + hora : ''}` : T('Elige un día.', 'Pick a day.');
      }
    }

    raiz.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.mes) { vista.setMonth(vista.getMonth() + Number(b.dataset.mes)); pintar(); return; }
      if (!b.dataset.d) return;
      const [Y, M, D] = b.dataset.d.split('-').map(Number); const d = new Date(Y, M - 1, D);
      if (modo === 'estancia') {
        if (!ini || fin || d <= ini) { ini = d; fin = null; }
        else {
          // No se puede reservar un rango que cruce noches ocupadas
          let ok = true; for (let x = new Date(ini); x < d; x.setDate(x.getDate() + 1)) if (ocupado(x)) ok = false;
          if (ok) fin = d; else { ini = d; fin = null; }
        }
      } else { ini = d; hora = null; pintarHoras(); }
      pintar(); actualizarInfo();
      raiz.querySelector(`[data-d="${b.dataset.d}"]`)?.focus();
    });
    cajaHoras?.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-h]'); if (!b) return;
      hora = b.dataset.h; pintarHoras(); actualizarInfo();
    });
    pintar(); pintarHoras(); actualizarInfo();
  }

  /* ---------- Formulario de cita / reserva ---------- */
  function formCita(form) {
    const cal = form.querySelector('[data-calendario]');
    if (cal) calendario(cal);
    const caja = form.parentElement.querySelector('.resultado');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(form));
      const err = form.querySelector('[data-cal-error]');
      const faltaFecha = !fd.fecha || (form.querySelector('[name="hora"]') && !fd.hora) || (form.querySelector('[name="fecha_fin"]') && !fd.fecha_fin);
      if (err) err.textContent = faltaFecha ? T('Elige fecha' + (form.querySelector('[name="hora"]') ? ' y hora' : 's de llegada y salida') + '.', 'Choose ' + (form.querySelector('[name="hora"]') ? 'a date and time.' : 'arrival and departure dates.')) : '';
      if (faltaFecha || !validar(form)) return;
      try {
        const datos = await enviar(form, fd);
        const est = !!fd.fecha_fin;
        const f1 = new Date(fd.fecha + 'T12:00'), f2 = est ? new Date(fd.fecha_fin + 'T12:00') : null;
        const cuando = est ? `${fmtFecha(f1, { day: 'numeric', month: 'long' })} → ${fmtFecha(f2, { day: 'numeric', month: 'long' })}` : `${fmtFecha(f1)} · ${fd.hora}`;
        const que = form.querySelector('[name="servicio"] option:checked')?.textContent || fd.servicio || '';
        resumen(caja, est ? T('Solicitud de reserva lista', 'Booking request ready') : T('Tu cita está pre-reservada', 'Your visit is on hold'),
          [[T('Cuándo', 'When'), cuando], [T('Qué', 'What'), que], [T('Personas', 'Guests'), fd.personas], [T('Nombre', 'Name'), fd.nombre], [T('Contacto', 'Contact'), fd.telefono || fd.email]],
          `${T('Hola, soy', 'Hi, this is')} ${fd.nombre}. ${est ? T('Quiero reservar', 'I would like to book') : T('Quiero cita', 'I would like an appointment')}: ${que}, ${cuando}.`);
        form.hidden = true;
      } catch (_) { if (err) err.textContent = T('No se pudo enviar. Escríbenos por WhatsApp.', 'Could not send. Message us on WhatsApp.'); }
    });
  }

  /* ---------- Presupuesto por pasos ---------- */
  function formPasos(form) {
    const pasos = [...form.querySelectorAll('[data-paso]')];
    const barra = form.querySelector('.progreso i');
    const atras = form.querySelector('[data-atras]'), sig = form.querySelector('[data-siguiente]'), env = form.querySelector('[data-enviar]');
    const contador = form.querySelector('[data-contador]');
    let i = 0;
    const ir = (n) => {
      i = n; pasos.forEach((p, k) => { p.hidden = k !== i; });
      if (barra) barra.style.width = `${((i + 1) / pasos.length) * 100}%`;
      atras.hidden = i === 0; sig.hidden = i === pasos.length - 1; env.hidden = i !== pasos.length - 1;
      if (contador) contador.textContent = `${i + 1} / ${pasos.length}`;
      pasos[i].querySelector('input,select,textarea')?.focus({ preventScroll: true });
    };
    sig.addEventListener('click', () => { if (validar(pasos[i])) ir(i + 1); });
    atras.addEventListener('click', () => ir(i - 1));
    // Vista previa de fotos (no se suben en la demo)
    form.querySelectorAll('input[type="file"]').forEach((f) => f.addEventListener('change', () => {
      const cont = f.closest('.campo').querySelector('.miniaturas'); if (!cont) return;
      cont.innerHTML = ''; [...f.files].slice(0, 4).forEach((file) => {
        if (!file.type.startsWith('image/')) return;
        const img = document.createElement('img'); img.alt = file.name; img.src = URL.createObjectURL(file); cont.appendChild(img);
      });
    }));
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); if (!validar(pasos[i])) return;
      const fd = new FormData(form); const datos = {};
      for (const [k, v] of fd.entries()) { if (v instanceof File) continue; datos[k] = datos[k] ? datos[k] + ', ' + v : v; }
      await enviar(form, datos);
      const etiquetas = [...form.querySelectorAll('[data-resumen]')].map((el) => {
        const n = el.dataset.resumen; return [el.dataset.etiqueta || n, datos[n]];
      });
      resumen(form.parentElement.querySelector('.resultado'), T('Solicitud recibida', 'Request received'), etiquetas,
        `${T('Hola, soy', 'Hi, this is')} ${datos.nombre || ''}. ${T('Os pido presupuesto', 'I would like a quote')}: ${etiquetas.map((e) => e[1]).filter(Boolean).join(' · ')}`);
      form.hidden = true;
    });
    ir(0);
  }

  /* ---------- Seguimiento por código ---------- */
  function seguimiento(raiz) {
    const form = raiz.querySelector('form'), salida = raiz.querySelector('[data-salida]');
    const fuente = raiz.dataset.fuente;
    let datos = null;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const cod = form.codigo.value.trim().toUpperCase().replace(/\s+/g, '');
      if (!datos) { try { datos = await (await fetch(fuente)).json(); } catch (_) { datos = { registros: {} }; } }
      const r = datos.registros[cod];
      if (!r) {
        salida.innerHTML = `<p role="alert">${T('No encontramos ese código. Revisa el mensaje de confirmación o escríbenos.', "We couldn't find that code. Check your confirmation message or contact us.")}</p>`;
        return;
      }
      const fases = datos.fases;
      const tx = (o) => (typeof o === 'object' ? (ES ? o.es : o.en) : o);
      salida.innerHTML = `<p class="etiqueta">${tx(r.titulo)}</p>
        <h3 class="titulo-m" style="margin-top:10px">${tx(fases[r.fase].nombre)}</h3>
        <p class="suave">${tx(r.nota)}</p>
        <ol class="linea-tiempo">${fases.map((f, k) => `<li class="${k < r.fase ? 'hecho' : k === r.fase ? 'actual' : 'pendiente'}">
          <strong>${tx(f.nombre)}</strong><span>${r.fechas[k] ? new Date(r.fechas[k] + 'T12:00').toLocaleDateString(L, { day: 'numeric', month: 'long' }) + ' · ' : ''}${tx(f.desc)}</span></li>`).join('')}</ol>
        <p class="aviso-demo">${T('Cada vez que cambia la fase, te llega un aviso por WhatsApp o correo.', 'Every time the stage changes, you get a WhatsApp or email update.')}</p>`;
      salida.setAttribute('tabindex', '-1'); salida.focus({ preventScroll: true });
    });
    raiz.querySelectorAll('[data-codigo-demo]').forEach((b) => b.addEventListener('click', () => { form.codigo.value = b.dataset.codigoDemo; form.requestSubmit(); }));
  }

  function iniciar() {
    document.querySelectorAll('form[data-cita]').forEach(formCita);
    document.querySelectorAll('form[data-pasos]').forEach(formPasos);
    document.querySelectorAll('[data-seguimiento]').forEach(seguimiento);
    // Pestañas simples (cita / presupuesto)
    document.querySelectorAll('[role="tablist"]').forEach((tl) => {
      const tabs = [...tl.querySelectorAll('[role="tab"]')];
      const activar = (t) => tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
        document.getElementById(x.getAttribute('aria-controls')).hidden = !on; });
      tabs.forEach((t, k) => { t.addEventListener('click', () => activar(t));
        t.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
          if (d) { const n = tabs[(k + d + tabs.length) % tabs.length]; n.focus(); activar(n); } }); });
      const pre = tabs.find((t) => location.hash && t.getAttribute('aria-controls') === location.hash.slice(1));
      if (pre) activar(pre);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
