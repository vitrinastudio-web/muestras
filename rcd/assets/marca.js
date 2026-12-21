// Nombre de la marca que firma la muestra. Cámbialo aquí y se actualiza en todas las páginas.
window.MARCA = '';
document.querySelectorAll('[data-marca]').forEach(e => { e.textContent = MARCA ? 'Propuesta de rediseño · muestra de ' + MARCA : 'Propuesta de rediseño'; });
