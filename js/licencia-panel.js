/* BOUTIQUE 2.7.0 · Tarjeta «Licencia» en Datos de la tienda (solo administrador), igual que Odontología.
   Lee lo que js/licencia.js ya preguntó a la tienda IASYN por el /exec de esta tienda. No cambia nada. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fecha(v) { if (!/^\d{4}-\d{2}-\d{2}/.test(String(v || ''))) return v || ''; var d = new Date(String(v).slice(0, 10) + 'T12:00:00'); return d.toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function wa(num, txt) { var d = String(num || '').replace(/\D/g, ''); if (/^0\d{9}$/.test(d)) d = '593' + d.slice(1); return d ? 'https://wa.me/' + d + '?text=' + encodeURIComponent(txt) : ''; }
  var ESTADO = {
    vigente: ['Al día', 'ok', 'Tu tienda está activa y recibe pedidos.'],
    aviso: ['Por vencer', 'amarillo', ''],
    gracia: ['Vencida · días de gracia', 'naranja', ''],
    cerrada: ['Pausada', 'rojo', 'Tu tienda no recibe pedidos hasta renovar. Tus datos siguen a salvo.'],
    no_existe: ['Sin licencia registrada', 'gris', 'Esta tienda todavía no está unida a una licencia IASYN. Funciona normal; pide a IASYN que la registre para ver aquí su vigencia.']
  };
  function pintar(r) {
    var caja = $('tarjetaLicencia'); if (!caja) return;
    if (!r || !r.estado) { caja.classList.add('oculto'); return; }
    var e = ESTADO[r.estado] || ESTADO.vigente;
    var texto = r.mensaje && r.estado !== 'vigente' && r.estado !== 'no_existe' ? r.mensaje : e[2];
    var filas = '';
    if (r.codigo) filas += '<div><small>Código</small><b>' + esc(r.codigo) + '</b></div>';
    if (r.vence) filas += '<div><small>Válida hasta</small><b>' + esc(fecha(r.vence)) + '</b></div>';
    if ((r.estado === 'vigente' || r.estado === 'aviso') && typeof r.dias === 'number' && r.dias > 0 && /^\d{4}/.test(String(r.vence || ''))) filas += '<div><small>Faltan</small><b>' + r.dias + (r.dias === 1 ? ' día' : ' días') + '</b></div>';
    var msg = r.estado === 'no_existe' ? 'Hola IASYN, quiero registrar la licencia de mi tienda Boutique.' : 'Hola IASYN, quiero renovar la licencia de mi tienda Boutique' + (r.codigo ? ' (' + r.codigo + ')' : '') + '.';
    var enlace = wa(r.whatsapp, msg);
    caja.innerHTML = '<div class="lic-cab"><h3>Licencia</h3><span class="lic-estado ' + e[1] + '">' + esc(e[0]) + '</span></div>' +
      (filas ? '<div class="lic-datos">' + filas + '</div>' : '') + (texto ? '<p class="lic-texto">' + esc(texto) + '</p>' : '') +
      '<div class="lic-acciones">' + (enlace && r.estado !== 'vigente' ? '<a class="lic-btn" href="' + esc(enlace) + '" target="_blank" rel="noopener">' + (r.estado === 'no_existe' ? 'Pedir mi licencia' : 'Renovar por WhatsApp') + '</a>' : '') +
      '<button type="button" class="btn-secundario" id="licRevisar">Revisar otra vez</button></div>';
    caja.classList.remove('oculto');
  }
  function actual() { var L = window.IASYNLicencia; return L && L.ultimo ? L.ultimo() : null; }
  document.addEventListener('iasyn-licencia', function (e) { pintar(e.detail); });
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('#licRevisar')) return;
    var b = $('licRevisar'); b.textContent = 'Revisando…'; b.disabled = true;
    var L = window.IASYNLicencia; (L && L.revisar ? L.revisar() : Promise.resolve()).then(function () { pintar(actual()); }, function () { pintar(actual()); });
  });
  var abrirAntes = window.panelAbrir;
  window.panelAbrir = function (id) { if (abrirAntes) abrirAntes(id); if (id === 'seccionConfiguracion') pintar(actual()); };
})();
