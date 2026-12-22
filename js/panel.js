/* BOUTIQUE · panel.js 1.5.0 · lo nuevo del panel del negocio.
 * - Menú abajo en el celular (Inicio · Productos · Pedidos · Mi tienda · Más).
 * - Producto: hasta 6 fotos (se achican y suben al guardar cada una), colores con foto, tallas con un toque, «combina con».
 * - Pedidos guardados: ventas del día y del mes, estados nuevo → pagado → entregado / cancelado (el script baja o devuelve el stock).
 * - Mi tienda: barra de promoción, portadas que cambian solas y looks.
 * Necesita el script 1.3.0; con un script anterior lo nuevo avisa «Actualice el script» y lo de antes sigue igual.
 * Usa lo que ya define admin.html: API_URL, fetch con token, achicarFoto, tamano, esc, idSeguro, mostrarMensaje,
 * productosAdminGlobal, categoriasAdminGlobal, convertirImagenDrive, mostrarSeccion. */
(function () {
  'use strict';
  var MAX_FOTOS = 6, MAX_COLORES = 8, MAX_COMBINA = 8, MAX_PORTADAS = 5, MAX_LOOKS = 12;
  var galeria = [], colores = [], combina = [], portadas = [], looks = [], pedidos = [], filtroPedidos = 'todos', cloud = '';
  var $ = function (id) { return document.getElementById(id); };

  function versionMayorIgual(v, min) { var a = String(v || '0').split('.').map(Number), b = min.split('.').map(Number); for (var i = 0; i < 3; i++) { if ((a[i] || 0) !== b[i]) return (a[i] || 0) > b[i]; } return true; }
  function cloudNuevo() { return versionMayorIgual(cloud, '1.3.0'); }
  window.panelCloud = function (v) { cloud = v || ''; };
  function lista(v) { if (Array.isArray(v)) return v; var t = String(v || '').trim(); if (!t) return []; if (t.charAt(0) === '[') { try { var a = JSON.parse(t); return Array.isArray(a) ? a : []; } catch (e) { return []; } } return t.split('|').filter(Boolean); }
  function foto(u, w) { return u ? convertirImagenDrive(u) || u : ''; }
  function dinero(n) { return '$' + (Number(n) || 0).toFixed(2); }

  async function subir(archivo, info) {
    var f = await achicarFoto(archivo);
    if (info) info.textContent = 'Subiendo · ' + tamano(f.despues) + '…';
    var res = await fetch(API_URL, { method: 'POST', body: JSON.stringify({ accion: 'subirImagen', imagen_base64: f.base64, imagen_tipo: f.tipo, imagen_nombre: f.nombre }) });
    var j = await res.json();
    if (!j.ok) throw new Error(/no reconocida/i.test(j.mensaje || '') ? 'Actualice el script de la hoja a la versión 1.3.0 para subir varias fotos.' : (j.mensaje || 'No se pudo subir la foto.'));
    return { url: j.url, local: f.url, f: f };
  }

  /* ================= Producto: fotos ================= */
  function pintarGaleria() {
    var caja = $('galeriaAdmin'); if (!caja) return;
    caja.innerHTML = galeria.map(function (g, i) {
      return '<div class="foto-slot"><img src="' + esc(g.local || foto(g.url)) + '" alt="Foto ' + (i + 1) + '">' +
        '<span class="foto-etq">' + (i ? 'Foto ' + (i + 1) : 'Principal') + '</span>' +
        '<div class="foto-acc">' + (i ? '<button type="button" data-g-mover="' + i + '" data-d="-1" aria-label="Mover antes">←</button>' : '') +
        (i < galeria.length - 1 ? '<button type="button" data-g-mover="' + i + '" data-d="1" aria-label="Mover después">→</button>' : '') +
        '<button type="button" data-g-quitar="' + i + '" aria-label="Quitar foto">✕</button></div></div>';
    }).join('') + (galeria.length < MAX_FOTOS ? '<label class="foto-slot foto-mas"><span>+</span><small>Agregar fotos</small><input type="file" accept="image/*" multiple id="galeriaArchivo"></label>' : '');
    var inp = $('galeriaArchivo'); if (inp) inp.onchange = function () { agregarFotos(inp); };
    var h = $('imagen'); if (h) h.value = galeria.length ? galeria[0].url : '';
    pintarColores();
  }
  async function agregarFotos(input) {
    var archivos = Array.prototype.slice.call(input.files || []).slice(0, MAX_FOTOS - galeria.length), info = $('galeriaInfo');
    for (var i = 0; i < archivos.length; i++) {
      try {
        info.textContent = 'Achicando foto ' + (i + 1) + ' de ' + archivos.length + '…';
        var r = await subir(archivos[i], info);
        galeria.push({ url: r.url, local: r.local }); pintarGaleria();
        info.textContent = '✓ ' + galeria.length + (galeria.length === 1 ? ' foto' : ' fotos') + ' · se achican solas (≤ 1 MB)';
      } catch (e) { info.textContent = e.message; break; }
    }
    input.value = '';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-g-mover]');
    if (b) { var i = +b.getAttribute('data-g-mover'), j = i + +b.getAttribute('data-d'); var t = galeria[i]; galeria[i] = galeria[j]; galeria[j] = t; pintarGaleria(); return; }
    b = e.target.closest('[data-g-quitar]');
    if (b) { galeria.splice(+b.getAttribute('data-g-quitar'), 1); pintarGaleria(); return; }
    b = e.target.closest('[data-talla-rapida]');
    if (b) { tallaRapida(b.getAttribute('data-talla-rapida')); return; }
    b = e.target.closest('[data-c-quitar]');
    if (b) { colores.splice(+b.getAttribute('data-c-quitar'), 1); pintarColores(); return; }
    b = e.target.closest('[data-c-foto]');
    if (b) { var k = +b.getAttribute('data-c-foto'), c = colores[k], n = galeria.length; if (!n) return; var idx = galeria.findIndex(function (g) { return g.url === c.imagen; }); c.imagen = galeria[(idx + 1) % n].url; c.local = galeria[(idx + 1) % n].local; pintarColores(); return; }
    b = e.target.closest('[data-combina]');
    if (b) { var id = b.getAttribute('data-combina'), p = combina.indexOf(id); if (p > -1) combina.splice(p, 1); else if (combina.length < MAX_COMBINA) combina.push(id); pintarCombina(); return; }
  });

  /* ================= Producto: tallas rápidas ================= */
  function tallaRapida(v) {
    var inp = $('talla'); if (!inp) return;
    if (/ al /.test(v)) { inp.value = inp.value === v ? '' : v; pintarTallas(); return; }
    var actuales = inp.value.split(/\s*[·,\/|]\s*/).map(function (x) { return x.trim(); }).filter(function (x) { return x && !/ al /.test(x); });
    var i = actuales.indexOf(v); if (i > -1) actuales.splice(i, 1); else actuales.push(v);
    var orden = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Única'];
    actuales.sort(function (a, b) { return (orden.indexOf(a) + 1 || 99) - (orden.indexOf(b) + 1 || 99); });
    inp.value = actuales.join(' · '); pintarTallas();
  }
  function pintarTallas() {
    var inp = $('talla'), caja = $('tallasRapidas'); if (!inp || !caja) return;
    var v = inp.value;
    caja.innerHTML = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Única', '26 al 34', '35 al 42'].map(function (t) {
      var on = / al /.test(t) ? v === t : v.split(/\s*[·,\/|]\s*/).indexOf(t) > -1;
      return '<button type="button" class="chip-talla' + (on ? ' on' : '') + '" data-talla-rapida="' + t + '">' + t + '</button>';
    }).join('');
  }

  /* ================= Producto: colores ================= */
  function pintarColores() {
    var caja = $('coloresAdmin'); if (!caja) return;
    caja.innerHTML = colores.map(function (c, i) {
      var img = c.local || foto(c.imagen);
      return '<div class="color-fila"><input type="color" value="' + esc(/^#[0-9a-f]{6}$/i.test(c.hex) ? c.hex : '#cccccc') + '" data-c-hex="' + i + '" aria-label="Color">' +
        '<input type="text" maxlength="30" placeholder="Nombre del color" value="' + esc(c.nombre) + '" data-c-nombre="' + i + '">' +
        '<button type="button" class="color-foto" data-c-foto="' + i + '" title="Cambiar foto de este color">' + (img ? '<img src="' + esc(img) + '" alt="">' : '<span>Foto</span>') + '</button>' +
        '<button type="button" class="btn-secundario mini-btn" data-c-quitar="' + i + '" aria-label="Quitar color">✕</button></div>';
    }).join('') + (colores.length < MAX_COLORES ? '<button type="button" class="btn-secundario" id="agregarColor">+ Agregar color</button>' : '') +
      '<small class="ayuda-campo">Toca la foto de cada color para elegir cuál de las fotos del producto le corresponde. Si el producto viene en un solo color, no hace falta agregar nada.</small>';
    var ag = $('agregarColor'); if (ag) ag.onclick = function () { var g = galeria[colores.length] || galeria[0] || {}; colores.push({ nombre: '', hex: '#cccccc', imagen: g.url || '', local: g.local || '' }); pintarColores(); };
    caja.querySelectorAll('[data-c-hex]').forEach(function (el) { el.oninput = function () { colores[+el.getAttribute('data-c-hex')].hex = el.value; }; });
    caja.querySelectorAll('[data-c-nombre]').forEach(function (el) { el.oninput = function () { colores[+el.getAttribute('data-c-nombre')].nombre = el.value; }; });
  }

  /* ================= Producto: combina con ================= */
  function pintarCombina() {
    var caja = $('combinaAdmin'); if (!caja) return;
    var yo = ($('id_producto') || {}).value || '', q = (($('combinaBuscar') || {}).value || '').toLowerCase();
    var lista2 = (productosAdminGlobal || []).filter(function (p) { var e = String(p.estado || 'activo').toLowerCase(); return p.id_producto !== yo && e !== 'eliminado'; });
    var elegidos = combina.map(function (id) { return lista2.filter(function (p) { return p.id_producto === id; })[0]; }).filter(Boolean);
    var resto = lista2.filter(function (p) { return combina.indexOf(p.id_producto) < 0 && (!q || String(p.nombre).toLowerCase().indexOf(q) > -1); }).slice(0, 12);
    caja.innerHTML = elegidos.concat(resto).map(function (p) {
      var on = combina.indexOf(p.id_producto) > -1, f = foto(p.imagen_principal_url);
      return '<button type="button" class="combina-chip' + (on ? ' on' : '') + '" data-combina="' + esc(idSeguro(p.id_producto)) + '">' + (f ? '<img src="' + esc(f) + '" alt="">' : '') + '<span>' + esc(p.nombre) + '</span></button>';
    }).join('') || '<small class="ayuda-campo">Cuando tengas más productos podrás elegir aquí cuáles combinan.</small>';
  }

  /* ================= Ganchos que llama admin.html ================= */
  window.panelEditar = function (p) {
    var g = lista(p.galeria); if (!g.length && p.imagen_principal_url) g = [p.imagen_principal_url];
    galeria = g.map(function (u) { return { url: u }; });
    colores = lista(p.colores).map(function (c) { return { nombre: c.nombre || '', hex: c.hex || '#cccccc', imagen: c.imagen || '' }; });
    combina = lista(p.combina).map(String);
    pintarGaleria(); pintarTallas(); pintarCombina();
  };
  window.panelLimpiar = function () { galeria = []; colores = []; combina = []; pintarGaleria(); pintarTallas(); pintarCombina(); var i = $('galeriaInfo'); if (i) i.textContent = ''; };
  window.panelDatosProducto = function () {
    var d = {};
    if (!cloudNuevo()) return d;
    d.galeria = galeria.map(function (g) { return g.url; });
    if (d.galeria.length) d.imagen_principal_url = d.galeria[0];
    d.colores = colores.filter(function (c) { return String(c.nombre).trim(); }).map(function (c) { return { nombre: String(c.nombre).trim(), hex: c.hex, imagen: c.imagen }; });
    d.combina = combina.slice();
    return d;
  };
  window.panelValidarProducto = function () {
    if (cloudNuevo() && !galeria.length) return 'Agregue al menos una foto del producto.';
    if (colores.some(function (c) { return !String(c.nombre).trim(); })) return 'Escriba el nombre de cada color, o quite los que no use.';
    return '';
  };

  /* ================= Pedidos ================= */
  window.cargarPedidos = async function () {
    var caja = $('listaPedidos'); if (!caja) return;
    if (!cloudNuevo()) { caja.innerHTML = '<div class="aviso-script">Para guardar los pedidos, actualice el script de la hoja a la versión 1.3.0 (Implementar → Nueva versión).</div>'; return; }
    caja.innerHTML = '<p class="nota">Cargando pedidos…</p>';
    try {
      var j = await (await fetch(API_URL + '?accion=pedidosAdmin')).json();
      if (!j.ok) { caja.innerHTML = '<p class="nota">' + esc(j.mensaje || 'No se pudieron cargar los pedidos.') + '</p>'; return; }
      pedidos = j.data || [];
      var r = j.resumen || {};
      $('kpiHoy').textContent = dinero(r.hoy); $('kpiMes').textContent = dinero(r.mes); $('kpiCobrar').textContent = r.por_cobrar || 0;
      var b = document.querySelector('[data-nav="seccionPedidos"] .nav-cuenta'); if (b) { b.textContent = r.nuevos || ''; b.classList.toggle('oculto', !r.nuevos); }
      pintarPedidos();
    } catch (e) { caja.innerHTML = '<p class="nota">No se pudo conectar. Revise su internet.</p>'; }
  };
  function fecha(f) { try { var d = new Date(f); return d.toLocaleDateString('es-EC', { day: '2-digit', month: '2-digit' }) + ' · ' + d.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }
  function pintarPedidos() {
    var caja = $('listaPedidos');
    document.querySelectorAll('[data-filtro-pedido]').forEach(function (b) { b.classList.toggle('activo', b.getAttribute('data-filtro-pedido') === filtroPedidos); });
    var l = pedidos.filter(function (x) { return filtroPedidos === 'todos' || x.estado === filtroPedidos; });
    if (!l.length) { caja.innerHTML = '<div class="vacio-pedidos">' + (pedidos.length ? 'No hay pedidos con ese estado.' : 'Aún no hay pedidos. Cuando un cliente envíe su pedido desde la tienda, aparecerá aquí con su número.') + '</div>'; return; }
    var porId = {}; (productosAdminGlobal || []).forEach(function (p) { porId[p.id_producto] = p; });
    caja.innerHTML = l.map(function (x) {
      var items = Array.isArray(x.items) ? x.items : [], p0 = items[0] && porId[items[0].id], f = p0 ? foto(p0.imagen_principal_url) : '';
      var acciones = x.estado === 'nuevo' ? [['pagado', 'Marcar pagado', 'principal'], ['cancelado', 'Cancelar', '']]
        : x.estado === 'pagado' ? [['entregado', 'Marcar entregado', 'principal'], ['cancelado', 'Cancelar', '']]
        : x.estado === 'cancelado' ? [['nuevo', 'Reabrir', '']] : [];
      return '<article class="pedido"><div class="pedido-cab">' + (f ? '<img src="' + esc(f) + '" alt="">' : '<span class="pedido-ico">🧾</span>') +
        '<div class="pedido-txt"><b>#' + esc(x.numero) + (x.cliente ? ' · ' + esc(x.cliente) : '') + '</b>' +
        '<small>' + esc([x.ciudad, fecha(x.fecha)].filter(Boolean).join(' · ')) + '</small></div><span class="est est-' + esc(x.estado) + '">' + esc(x.estado.toUpperCase()) + '</span></div>' +
        '<ul class="pedido-items">' + items.map(function (it) { return '<li><span>' + esc(it.nombre) + esc([it.talla ? ' · ' + it.talla : '', it.color ? ' · ' + it.color : ''].join('')) + ' ×' + esc(it.cantidad) + '</span><b>' + dinero(it.subtotal) + '</b></li>'; }).join('') + '</ul>' +
        '<div class="pedido-total"><span>Total</span><b>' + dinero(x.total) + '</b></div>' +
        (acciones.length ? '<div class="pedido-acc">' + acciones.map(function (a) { return '<button type="button" class="' + (a[2] === 'principal' ? '' : 'btn-secundario') + '" data-pedido="' + esc(x.numero) + '" data-estado="' + a[0] + '">' + a[1] + '</button>'; }).join('') + '</div>' : '') +
        '</article>';
    }).join('');
  }
  document.addEventListener('click', async function (e) {
    var f = e.target.closest('[data-filtro-pedido]'); if (f) { filtroPedidos = f.getAttribute('data-filtro-pedido'); pintarPedidos(); return; }
    var b = e.target.closest('[data-pedido]'); if (!b) return;
    var estado = b.getAttribute('data-estado'), num = b.getAttribute('data-pedido');
    if (estado === 'cancelado' && !confirm('¿Cancelar el pedido #' + num + '? Si ya estaba pagado, el stock se devuelve.')) return;
    b.disabled = true; b.textContent = 'Guardando…';
    try {
      var j = await (await fetch(API_URL, { method: 'POST', body: JSON.stringify({ accion: 'estadoPedido', numero: num, estado: estado }) })).json();
      mostrarMensaje('mensajePedidos', j.mensaje || (j.ok ? 'Listo.' : 'No se pudo cambiar.'), j.ok ? 'ok' : 'error');
      await window.cargarPedidos(); if (j.ok && typeof cargarProductosAdmin === 'function') cargarProductosAdmin();
    } catch (err) { mostrarMensaje('mensajePedidos', 'No se pudo conectar.', 'error'); b.disabled = false; }
  });
  setInterval(function () { var s = $('seccionPedidos'); if (s && !s.classList.contains('oculto') && !document.hidden) window.cargarPedidos(); }, 60000);

  /* ================= Mi tienda: promo, portadas y looks ================= */
  window.cargarMiTienda = async function () {
    var aviso = $('avisoMiTienda');
    try {
      var j = await (await fetch(API_URL + '?accion=configuracion')).json();
      var c = (j && j.data) || {};
      $('barraPromo').value = c.barra_promo || '';
      portadas = lista(c.portadas); looks = lista(c.looks);
      aviso.innerHTML = cloudNuevo() ? '' : '<div class="aviso-script">Para guardar portadas y looks, actualice el script de la hoja a la versión 1.3.0.</div>';
      pintarPortadas(); pintarLooks();
    } catch (e) { aviso.innerHTML = '<div class="aviso-script">No se pudo conectar.</div>'; }
  };
  function enlaces() {
    var o = [['catalogo.html', 'Catálogo completo'], ['catalogo.html?orden=oferta', 'Ofertas primero'], ['catalogo.html?orden=nuevo', 'Lo más nuevo']];
    (categoriasAdminGlobal || []).forEach(function (c) { if (c.nombre && String(c.estado || 'activo') === 'activo') o.push(['catalogo.html?categoria=' + encodeURIComponent(c.nombre), 'Categoría: ' + c.nombre]); });
    return o;
  }
  function slotFoto(tipo, i, campo, url, etiqueta) {
    var f = foto(url);
    return '<label class="slot-portada ' + campo + '">' + (f ? '<img src="' + esc(f) + '" alt="">' : '<span>+ ' + etiqueta + '</span>') + '<small>' + etiqueta + '</small>' +
      '<input type="file" accept="image/*" data-subir="' + tipo + '" data-i="' + i + '" data-campo="' + campo + '"></label>';
  }
  function pintarPortadas() {
    var caja = $('portadasAdmin'), op = enlaces();
    caja.innerHTML = portadas.map(function (p, i) {
      return '<div class="tarjeta-edit"><div class="tarjeta-edit-cab"><b>Portada ' + (i + 1) + '</b><span>' +
        (i ? '<button type="button" class="btn-secundario mini-btn" data-p-mover="' + i + '" data-d="-1">↑</button>' : '') +
        (i < portadas.length - 1 ? '<button type="button" class="btn-secundario mini-btn" data-p-mover="' + i + '" data-d="1">↓</button>' : '') +
        '<button type="button" class="btn-secundario mini-btn" data-p-quitar="' + i + '">✕</button></span></div>' +
        '<div class="portada-fotos">' + slotFoto('portada', i, 'cel', p.cel, 'Celular (vertical)') + slotFoto('portada', i, 'pc', p.pc, 'Computadora (horizontal)') + '</div>' +
        '<label>Título</label><input type="text" maxlength="60" data-p-campo="titulo" data-i="' + i + '" value="' + esc(p.titulo || '') + '" placeholder="Ej.: Nueva colección">' +
        '<label>Texto</label><input type="text" maxlength="120" data-p-campo="subtitulo" data-i="' + i + '" value="' + esc(p.subtitulo || '') + '" placeholder="Ej.: Moda para hombre y mujer">' +
        '<div class="grid"><div><label>Botón</label><input type="text" maxlength="30" data-p-campo="boton" data-i="' + i + '" value="' + esc(p.boton || 'Ver catálogo') + '"></div>' +
        '<div><label>Lleva a</label><select data-p-campo="enlace" data-i="' + i + '">' + op.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === (p.enlace || 'catalogo.html') ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></div></div>' +
        '<small class="info-subida" id="infoPortada' + i + '"></small></div>';
    }).join('') + (portadas.length < MAX_PORTADAS ? '<button type="button" class="btn-secundario" id="agregarPortada">+ Agregar portada</button>' : '');
    var a = $('agregarPortada'); if (a) a.onclick = function () { portadas.push({ titulo: '', subtitulo: '', boton: 'Ver catálogo', enlace: 'catalogo.html', pc: '', cel: '' }); pintarPortadas(); };
    caja.querySelectorAll('[data-p-campo]').forEach(function (el) { el.oninput = el.onchange = function () { portadas[+el.getAttribute('data-i')][el.getAttribute('data-p-campo')] = el.value; }; });
  }
  function pintarLooks() {
    var caja = $('looksAdmin');
    caja.innerHTML = looks.map(function (k, i) {
      var elegidos = lista(k.productos);
      return '<div class="tarjeta-edit"><div class="tarjeta-edit-cab"><b>Look ' + (i + 1) + '</b><span><button type="button" class="btn-secundario mini-btn" data-l-quitar="' + i + '">✕</button></span></div>' +
        '<div class="look-edit">' + slotFoto('look', i, 'imagen', k.imagen, 'Foto del look') +
        '<div style="flex:1;min-width:0"><label>Nombre del look</label><input type="text" maxlength="50" data-l-campo="titulo" data-i="' + i + '" value="' + esc(k.titulo || '') + '" placeholder="Ej.: Casual de fin de semana">' +
        '<label>Prendas del look (' + elegidos.length + ')</label><div class="combina-lista">' + (productosAdminGlobal || []).filter(function (p) { return String(p.estado || 'activo') !== 'eliminado'; }).slice(0, 60).map(function (p) {
          var on = elegidos.indexOf(p.id_producto) > -1, f = foto(p.imagen_principal_url);
          return '<button type="button" class="combina-chip' + (on ? ' on' : '') + '" data-l-prod="' + esc(idSeguro(p.id_producto)) + '" data-i="' + i + '">' + (f ? '<img src="' + esc(f) + '" alt="">' : '') + '<span>' + esc(p.nombre) + '</span></button>';
        }).join('') + '</div></div></div><small class="info-subida" id="infoLook' + i + '"></small></div>';
    }).join('') + (looks.length < MAX_LOOKS ? '<button type="button" class="btn-secundario" id="agregarLook">+ Nuevo look</button>' : '');
    var a = $('agregarLook'); if (a) a.onclick = function () { looks.push({ id: 'look' + Date.now().toString(36), titulo: '', imagen: '', productos: [] }); pintarLooks(); };
    caja.querySelectorAll('[data-l-campo]').forEach(function (el) { el.oninput = function () { looks[+el.getAttribute('data-i')].titulo = el.value; }; });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-p-mover]');
    if (b) { var i = +b.getAttribute('data-p-mover'), j = i + +b.getAttribute('data-d'), t = portadas[i]; portadas[i] = portadas[j]; portadas[j] = t; pintarPortadas(); return; }
    b = e.target.closest('[data-p-quitar]'); if (b) { portadas.splice(+b.getAttribute('data-p-quitar'), 1); pintarPortadas(); return; }
    b = e.target.closest('[data-l-quitar]'); if (b) { looks.splice(+b.getAttribute('data-l-quitar'), 1); pintarLooks(); return; }
    b = e.target.closest('[data-l-prod]');
    if (b) { var k = looks[+b.getAttribute('data-i')], l = lista(k.productos), id = b.getAttribute('data-l-prod'), p = l.indexOf(id); if (p > -1) l.splice(p, 1); else if (l.length < 8) l.push(id); k.productos = l; pintarLooks(); }
  });
  document.addEventListener('change', async function (e) {
    var inp = e.target.closest('[data-subir]'); if (!inp || !inp.files || !inp.files[0]) return;
    var tipo = inp.getAttribute('data-subir'), i = +inp.getAttribute('data-i'), campo = inp.getAttribute('data-campo');
    var info = $((tipo === 'portada' ? 'infoPortada' : 'infoLook') + i);
    try {
      info.textContent = 'Achicando la foto…';
      var r = await subir(inp.files[0], info);
      (tipo === 'portada' ? portadas : looks)[i][campo] = r.url;
      if (tipo === 'portada') pintarPortadas(); else pintarLooks();
      info = $((tipo === 'portada' ? 'infoPortada' : 'infoLook') + i); if (info) info.textContent = '✓ Foto lista · ' + tamano(r.f.despues) + '. Recuerde guardar.';
    } catch (err) { if (info) info.textContent = err.message; }
  });
  window.guardarMiTienda = async function () {
    var msg = 'mensajeMiTienda';
    if (!cloudNuevo()) { mostrarMensaje(msg, 'Actualice el script de la hoja a la versión 1.3.0 para guardar portadas y looks.', 'error'); return; }
    var malP = portadas.findIndex(function (p) { return !p.pc && !p.cel; });
    if (malP > -1) { mostrarMensaje(msg, 'A la portada ' + (malP + 1) + ' le falta su foto.', 'error'); return; }
    var malL = looks.findIndex(function (k) { return !String(k.titulo || '').trim() || !k.imagen; });
    if (malL > -1) { mostrarMensaje(msg, 'Al look ' + (malL + 1) + ' le falta la foto o el nombre.', 'error'); return; }
    var btn = $('btnGuardarMiTienda'); btn.disabled = true; btn.textContent = 'Guardando…';
    try {
      var j = await (await fetch(API_URL, { method: 'POST', body: JSON.stringify({ accion: 'actualizarConfiguracion', valores: { barra_promo: $('barraPromo').value.trim(), portadas: portadas, looks: looks } }) })).json();
      mostrarMensaje(msg, j.ok ? 'Guardado ✓ Tu tienda se actualiza en 2 minutos.' : (j.mensaje || 'No se pudo guardar.'), j.ok ? 'ok' : 'error');
    } catch (e) { mostrarMensaje(msg, 'No se pudo conectar. Revise su internet.', 'error'); }
    finally { btn.disabled = false; btn.textContent = 'Guardar mi tienda'; }
  };

  /* ================= Menú abajo (celular) ================= */
  var PRINCIPALES = ['seccionDashboard', 'seccionProductos', 'seccionPedidos', 'seccionMiTienda'];
  window.panelMarcarMenu = function (id) {
    var enMas = PRINCIPALES.indexOf(id) < 0;
    document.querySelectorAll('[data-nav]').forEach(function (b) { var n = b.getAttribute('data-nav'); b.classList.toggle('on', n === id || (n === 'mas' && enMas)); });
    cerrarMas();
  };
  function cerrarMas() { var m = $('hojaMas'); if (m) m.classList.remove('abierta'); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-nav]'); if (!b) return;
    var n = b.getAttribute('data-nav');
    if (n === 'mas') { $('hojaMas').classList.toggle('abierta'); return; }
    mostrarSeccion(n); window.scrollTo(0, 0);
  });
  document.addEventListener('click', function (e) { if (e.target.id === 'hojaMas') cerrarMas(); });

  document.addEventListener('DOMContentLoaded', function () {
    var t = $('talla'); if (t) t.addEventListener('input', pintarTallas);
    var cb = $('combinaBuscar'); if (cb) cb.addEventListener('input', pintarCombina);
    pintarGaleria(); pintarTallas(); pintarCombina();
  });
  window.panelPintarCombina = pintarCombina;
})();
