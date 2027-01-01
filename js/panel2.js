/* BOUTIQUE · panel2.js 2.0.0 · panel premium: Inicio con ventas, productos en galería, nuevo producto en 3 pasos,
 * stock por talla y color, pedidos con comprobante/envío/WhatsApp, aviso de pedido nuevo, clientes, reportes (Excel)
 * y Pagos y envíos (cuentas, zonas, cupones). Necesita script 2.0.0; con uno anterior avisa y lo de antes sigue igual.
 * Usa lo que ya define admin.html y panel.js (window.__panel). */
(function () {
  'use strict';
  var P = window.__panel, $ = function (id) { return document.getElementById(id); };
  var resumen = null, pedidos = [], filtroP = 'todos', clientes = [], ventas = {}, stockMapa = {}, pasoActual = 1, filtroG = 'todos';
  function dinero(n) { return P.dinero(n); }
  function esAdm() { return !document.querySelector('[data-nav][data-solo-admin].oculto'); } /* 2.10.0 · solo los botones del menú: la tarjeta Licencia (data-solo-admin, oculta al cargar) hacía creer que el dueño no era admin */
  function pl(n, uno, varios) { n = Number(n) || 0; return n + ' ' + (n === 1 ? uno : varios); }
  function cloud2() { return P.versionMayorIgual(P.cloud(), '2.0.0'); }
  function cloud13() { return P.versionMayorIgual(P.cloud(), '1.3.0'); }
  function ico(n) { return '<svg class="ico-p" aria-hidden="true"><use href="#p-' + n + '"/></svg>'; }
  function hoy() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function telWa(t) { var d = String(t || '').replace(/\D/g, ''); if (/^0\d{9}$/.test(d)) d = '593' + d.slice(1); return d; }
  function enlaceWa(tel, texto) { var d = telWa(tel); return d ? 'https://wa.me/' + d + '?text=' + encodeURIComponent(texto) : ''; }
  function urlTienda(pagina, extra) {
    var u = new URL(pagina, location.href); u.search = '';
    Object.keys(extra || {}).forEach(function (k) { u.searchParams.set(k, extra[k]); });
    if (window.BOUTIQUE_X) u.searchParams.set('x', window.BOUTIQUE_X);
    return u.toString();
  }
  function conf() { return (typeof configActual === 'object' && configActual) || {}; }
  function nombreTienda() { return conf().nombre_tienda || (document.querySelector('[data-t="nombre"]') || {}).textContent || 'la tienda'; }
  function csv(nombre, filas) {
    var texto = '\ufeff' + filas.map(function (f) { return f.map(function (c) { var t = String(c == null ? '' : c).replace(/"/g, '""'); return /[;"\n]/.test(t) ? '"' + t + '"' : t; }).join(';'); }).join('\r\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], { type: 'text/csv;charset=utf-8' })); a.download = nombre + '-' + hoy() + '.csv';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ================= Navegación ================= */
  window.panelAbrir = function (id) {
    if (id === 'seccionDashboard') pintarInicio();
    if (id === 'seccionProductos') pintarGaleriaProductos();
    if (id === 'seccionCrear') irPaso(1);
    if (id === 'seccionClientes') cargarClientes();
    if (id === 'seccionReportes') pintarReportes();
    if (id === 'seccionVentas') cargarVentas();
    var cuerpo = document.querySelector('main'); if (cuerpo) cuerpo.focus && false;
  };
  var origVersion = window.mostrarVersionCloud;
  if (typeof origVersion === 'function') window.mostrarVersionCloud = function (v) {
    origVersion(v);
    var el = $('versionPanel'), lado = $('versionLado'), viejo = !P.versionMayorIgual(v || '0', '2.3.0');
    var t = 'Pantalla ' + ((window.Tienda && Tienda.VERSION) || '2.13.0') + ' · Cloud ' + (v || '?') + (viejo ? ' · actualice el Cloud a 2.3.0' : ' ✓');
    if (el) { el.textContent = t; el.classList.toggle('version-vieja', viejo); }
    document.body.classList.toggle('con-aviso-version', viejo);
    if (lado) lado.textContent = t;
    if ($('versionHoja')) $('versionHoja').textContent = t;
    vigilar();
    var d = $('seccionDashboard'); if (d && !d.classList.contains('oculto')) pintarInicio();
    window.panelMatriz && window.panelMatriz();
  };

  /* ================= Inicio ================= */
  /* 2.15.0 · una lectura que salió antes de guardar un cambio no pisa ese cambio al llegar tarde */
  var lecturaN = 0, lecturaVale = 0, guardandoPedido = 0, guiasP = {};
  async function traerResumen() {
    if (!cloud13()) return null;
    var mia = ++lecturaN;
    try { var j = await (await fetch(API_URL + '?accion=pedidosAdmin')).json(); if (j.ok && mia >= lecturaVale) { lecturaVale = mia; pedidos = (j.data || []).map(normal); resumen = j.resumen || {}; contadores(); } } catch (e) {}
    return resumen;
  }
  function normal(x) { if (x.estado === 'pagado') x.estado = 'verificado'; return x; }
  function contadores() {
    var n = resumen ? resumen.nuevos || 0 : 0;
    document.querySelectorAll('.nav-cuenta').forEach(function (b) { b.textContent = n || ''; b.classList.toggle('oculto', !n); });
  }
  var origDash = window.actualizarDashboard;
  if (typeof origDash === 'function') window.actualizarDashboard = async function () { var r = await origDash.apply(this, arguments); pintarInicio(); return r; };
  var pintandoInicio = false;
  async function pintarInicio() {
    var caja = $('dashNuevo'); if (!caja || pintandoInicio) return; pintandoInicio = true;
    try { await pintarInicio2(caja); } finally { pintandoInicio = false; }
  }
  async function pintarInicio2(caja) {
    if (!conf().nombre_tienda) { try { var jc = await (await fetch(API_URL + '?accion=configuracion')).json(); if (jc.ok) configActual = Object.assign({}, jc.data || {}); } catch (e) {} }
    var prods = (productosAdminGlobal || []).filter(function (p) { return String(p.estado || 'activo') !== 'eliminado'; });
    caja.innerHTML = cabezaInicio() + '<div class="vacio-lindo">Cargando tu resumen…</div>';
    await traerResumen();
    var r = resumen || { hoy: 0, ayer: 0, mes: 0, pedidos_mes: 0, por_cobrar: 0, por_cobrar_total: 0, semana: [], mas_vendidos: [], visitas_hoy: 0 };
    var cambio = r.ayer ? Math.round((r.hoy - r.ayer) / r.ayer * 100) : null;
    var max = Math.max.apply(null, (r.semana || []).map(function (s) { return s.total; }).concat([1]));
    var dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    var poco = prods.filter(function (p) { var s = Number(p.stock) || 0; return String(p.estado) !== 'oculto' && s <= 2; }).slice(0, 5);
    var porId = {}; prods.forEach(function (p) { porId[p.id_producto] = p; });
    var c = conf(), checks = [
      ['Logo y nombre', !!(c.logo_url && c.nombre_tienda), 'seccionConfiguracion'],
      ['WhatsApp del negocio', !!c.whatsapp, 'seccionConfiguracion'],
      ['5 productos con fotos', prods.filter(function (p) { return p.imagen_principal_url; }).length >= 5, 'seccionCrear'],
      ['Una portada', P.lista(c.portadas).length > 0 || !!c.portada_url, 'seccionMiTienda'],
      ['Pagos y envíos', P.lista(c.cuentas_bancarias).length > 0 || P.lista(c.envio_zonas).length > 0 || String(c.retiro_tienda) === 'si', 'seccionVentas'],
      ['Primer pedido', (pedidos || []).length > 0, 'seccionPedidos']];
    var listos = checks.filter(function (x) { return x[1]; }).length;
    caja.innerHTML = cabezaInicio() +
      '<div class="kpis4">' +
        '<div class="kpi"><small>Vendido hoy</small><b>' + dinero(r.hoy) + '</b>' + (cambio == null ? '<i>' + (r.ayer ? '' : 'Ayer $0.00') + '</i>' : '<i class="' + (cambio < 0 ? 'malo' : '') + '">' + (cambio >= 0 ? '▲ ' : '▼ ') + Math.abs(cambio) + ' % vs ayer</i>') + '</div>' +
        '<div class="kpi"><small>Este mes</small><b>' + dinero(r.mes) + '</b><i>' + pl(r.pedidos_mes, 'pedido vendido', 'pedidos vendidos') + '</i></div>' +
        '<div class="kpi"><small>Por cobrar</small><b>' + (r.por_cobrar || 0) + '</b><i class="malo">' + dinero(r.por_cobrar_total) + (r.con_comprobante ? ' · ' + r.con_comprobante + ' con comprobante' : '') + '</i></div>' +
        '<div class="kpi"><small>Visitas hoy</small><b>' + (r.visitas_hoy || 0) + '</b><i>' + (r.visitas_hoy ? Math.round(((r.semana || []).slice(-1)[0] || {}).pedidos / r.visitas_hoy * 100 || 0) + ' % compraron' : 'Comparte tu tienda') + '</i></div>' +
      '</div>' +
      '<div class="dash-dos"><div>' +
        '<div class="tarjeta"><div class="tarjeta-cab"><b>Ventas de la semana</b><button type="button" data-nav="seccionReportes">Ver reportes</button></div>' +
          '<div class="barras">' + (r.semana || []).map(function (s, i, a) { return '<div class="' + (i === a.length - 1 ? 'hoy' : '') + '" style="height:' + Math.max(3, s.total / max * 100) + '%">' + (s.total ? '<span>' + dinero(s.total).replace('.00', '') + '</span>' : '') + '</div>'; }).join('') + '</div>' +
          '<div class="dias">' + (r.semana || []).map(function (s, i, a) { return '<span>' + (i === a.length - 1 ? '<b>Hoy</b>' : dias[new Date(s.fecha + 'T12:00:00').getDay()]) + '</span>'; }).join('') + '</div></div>' +
        '<div class="tarjeta"><div class="tarjeta-cab"><b>Últimos pedidos</b><button type="button" data-nav="seccionPedidos">Ver todos</button></div>' +
          ((pedidos || []).slice(0, 4).map(function (x) { var p0 = porId[(x.items[0] || {}).id] || {}; return '<div class="fila-mini">' + (p0.imagen_principal_url ? '<img src="' + esc(P.foto(p0.imagen_principal_url)) + '" alt="">' : '<span class="sin-img"></span>') + '<div><b>#' + esc(x.numero) + (x.cliente ? ' · ' + esc(x.cliente) : '') + '</b><small>' + esc(x.items.map(function (i) { return i.nombre + (i.talla ? ' ' + i.talla : '') + ' ×' + i.cantidad; }).join(' · ')) + '</small></div><b>' + dinero(x.total) + '</b><span class="est est-' + esc(x.estado) + '">' + esc(etiquetaEstado(x)) + '</span></div>'; }).join('') || '<div class="vacio-lindo">Aún no hay pedidos. Comparte tu tienda por WhatsApp e Instagram.</div>') + '</div>' +
      '</div><div>' +
        '<div class="tarjeta"><div class="tarjeta-cab"><b>Lo más vendido del mes</b></div>' + ((r.mas_vendidos || []).map(function (m) { var p0 = porId[m.id] || {}; return '<div class="fila-mini">' + (p0.imagen_principal_url ? '<img src="' + esc(P.foto(p0.imagen_principal_url)) + '" alt="">' : '<span class="sin-img"></span>') + '<div><b>' + esc(m.nombre) + '</b><small>' + pl(m.cantidad, 'vendido', 'vendidos') + '</small></div><b>' + dinero(m.total) + '</b></div>'; }).join('') || '<div class="vacio-lindo">Aquí verás tus productos estrella.</div>') +
          (poco.length ? '<div class="alerta-stock">' + ico('alerta') + '<span><b>Poco stock:</b> ' + poco.map(function (p) { return esc(p.nombre) + ' (' + (Number(p.stock) || 0) + ')'; }).join(' · ') + '</span></div>' : '') + '</div>' +
        '<div class="tarjeta"><div class="tarjeta-cab"><b>Deja tu tienda lista · ' + listos + ' de ' + checks.length + '</b></div>' +
          checks.map(function (x) { return '<div class="check"><b class="' + (x[1] ? 'si' : 'no') + '">' + (x[1] ? ico('ok') : '') + '</b>' + (x[1] ? esc(x[0]) : '<button type="button" class="enlace" data-nav="' + x[2] + '">' + esc(x[0]) + '</button>') + '</div>'; }).join('') + '</div>' +
      '</div></div>' + (cloud2() ? '' : '<div class="aviso-script">Para ver ventas, pagos con comprobante y envíos, actualice el Cloud a la versión 2.1.0.</div>');
  }
  function cabezaInicio() {
    var h = new Date().getHours(), saludo = h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
    var f = new Date().toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' });
    var permiso = 'Notification' in window ? Notification.permission : 'denied';
    return '<div class="dash-cabeza"><div><h2>' + saludo + (usuarioActivo ? ', ' + esc(String(usuarioActivo).charAt(0).toUpperCase() + String(usuarioActivo).slice(1)) : '') + '</h2><small>' + esc(f.charAt(0).toUpperCase() + f.slice(1)) + ' · así va tu tienda</small></div>' +
      (permiso === 'default' ? '<button type="button" class="avisos-btn" id="activarAvisos">' + ico('campana') + 'Activar avisos de pedidos</button>' : '') +
      '<div class="avisos-modo"><label for="modoAvisos">Aviso de pedido nuevo</label><select id="modoAvisos">' + [['ambos', 'Sonido y voz'], ['sonido', 'Solo sonido'], ['voz', 'Solo voz'], ['silencio', 'Silencio']].map(function (o) { return '<option value="' + o[0] + '"' + (modoAvisos() === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select><button type="button" class="avisos-probar" id="probarAvisos">Probar</button></div>' +
      '<button type="button" class="btn-oro" data-nav="seccionCrear">' + ico('nuevo') + 'Nuevo producto</button></div>';
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest('#activarAvisos')) { try { Notification.requestPermission().then(function () { pintarInicio(); }); } catch (x) {} if (window.MIP_VOZ) MIP_VOZ.activar(); sonar(); }
    if (e.target.closest('#probarAvisos')) { if (window.MIP_VOZ) MIP_VOZ.activar(); anunciar('Prueba de aviso de ' + (conf().nombre_tienda || 'tu tienda') + '.', true); }
  });
  document.addEventListener('change', function (e) { if (e.target && e.target.id === 'modoAvisos') { try { localStorage.setItem('boutique_modo_avisos', e.target.value); } catch (x) {} } });
  /* 2.10.0 · de MiPedido (js/notificaciones.js): timbre de 3 notas que se repite 3 veces y voz «Nuevo pedido de María». */
  function modoAvisos() { var v = ''; try { v = localStorage.getItem('boutique_modo_avisos') || ''; } catch (x) {} return ['ambos', 'sonido', 'voz', 'silencio'].indexOf(v) > -1 ? v : 'ambos'; }
  function anunciar(frase, prueba) {
    var m = modoAvisos(); if (m === 'silencio' && !prueba) return;
    var veces = prueba || m === 'ambos' ? [0] : [0, 850, 1700];
    if (m === 'sonido' || m === 'ambos' || (m === 'silencio' && prueba)) veces.forEach(function (ms) { setTimeout(sonar, ms); });
    if ((m === 'voz' || m === 'ambos') && window.MIP_VOZ) setTimeout(function () { MIP_VOZ.hablar(frase, { volumen: 1, valido: function () { return true; }, fallo: function () { if (m === 'voz') sonar(); } }); }, m === 'ambos' ? 650 : 0);
    else if (m === 'voz') sonar();
  }
  document.addEventListener('pointerdown', function () { if (window.MIP_VOZ) MIP_VOZ.activar(); }, { once: true, capture: true });
  document.addEventListener('click', function () {
  });

  /* ================= Aviso de pedido nuevo (sonido + notificación) ================= */
  var vigilando = false;
  function vigilar() {
    if (vigilando || !cloud13()) return; vigilando = true;
    var llave = 'boutique_ultimo_pedido_' + (window.BOUTIQUE_HOJA || window.BOUTIQUE_X || 'original');
    async function revisar() {
      if (document.hidden && !('Notification' in window && Notification.permission === 'granted')) return;
      var antes = Number(localStorage.getItem(llave) || 0);
      await traerResumen();
      if (!resumen) return;
      var ultimo = Number(resumen.ultimo || 0);
      if (antes && ultimo > antes) avisarNuevo(ultimo, ultimo - antes);
      if (ultimo) localStorage.setItem(llave, String(ultimo));
      var s = $('seccionPedidos'); if (s && !s.classList.contains('oculto')) { kpisPedidos(); if (!guardandoPedido && !escribiendoGuia()) pintarPedidos2(); } /* 2.15.0 · no quita el campo mientras escribe ni el botón mientras guarda */
    }
    revisar(); setInterval(revisar, 30000);
  }
  function sonar() {
    try {
      var C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      /* timbre de MiPedido (js/qr.js UI.sonar): tres notas ascendentes */
      sonar.ctx = sonar.ctx || new C(); var c2 = sonar.ctx; if (c2.state === 'suspended') c2.resume();
      [0, 0.2, 0.4].forEach(function (t, i) { var o = c2.createOscillator(), g = c2.createGain(); o.type = 'triangle'; o.frequency.value = [880, 1175, 1568][i]; g.gain.setValueAtTime(0.0001, c2.currentTime + t); g.gain.exponentialRampToValueAtTime(0.6, c2.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, c2.currentTime + t + 0.18); o.connect(g); g.connect(c2.destination); o.start(c2.currentTime + t); o.stop(c2.currentTime + t + 0.2); });
    } catch (e) {}
  }
  function avisarNuevo(n, cuantos) {
    var px = (pedidos || []).filter(function (x) { return Number(x.numero) === Number(n); })[0];
    var nombre = px ? String(px.cliente || '').trim().split(/\s+/)[0].replace(/[^\p{L}'-]/gu, '').slice(0, 20) : '';
    anunciar(cuantos > 1 ? 'Atención, ' + cuantos + ' pedidos nuevos.' : nombre ? 'Nuevo pedido de ' + nombre + '.' : 'Atención, nuevo pedido recibido.');
    var num = String(n).padStart(4, '0');
    try { if ('Notification' in window && Notification.permission === 'granted') new Notification('¡Pedido nuevo #' + num + '!', { body: 'Toca para verlo en tu panel.', icon: 'icono-192.png' }); } catch (e) {}
    var v = document.querySelector('.aviso-nuevo'); if (v) v.remove();
    v = document.createElement('div'); v.className = 'aviso-nuevo'; v.setAttribute('role', 'alert');
    v.innerHTML = ico('campana') + '<span>¡Pedido nuevo #' + num + '!</span><button type="button">Ver</button>';
    v.querySelector('button').onclick = function () { v.remove(); mostrarSeccion('seccionPedidos'); };
    document.body.appendChild(v); setTimeout(function () { if (v.parentNode) v.remove(); }, 15000);
  }

  /* ================= Productos en galería ================= */
  var origCargar = window.cargarProductosAdmin;
  if (typeof origCargar === 'function') window.cargarProductosAdmin = async function () { var r = await origCargar.apply(this, arguments); pintarGaleriaProductos(); return r; };
  function pintarGaleriaProductos() {
    var caja = $('galeriaProductos'); if (!caja) return;
    var q = (($('buscarGaleria') || {}).value || '').toLowerCase().trim();
    var todos = (productosAdminGlobal || []).filter(function (p) { return String(p.estado || 'activo') !== 'eliminado'; });
    var l = todos.filter(function (p) {
      var e = String(p.estado || 'activo'), s = Number(p.stock) || 0;
      if (filtroG === 'activo' && e !== 'activo') return false;
      if (filtroG === 'agotado' && !(e === 'agotado' || s <= 0)) return false;
      if (filtroG === 'poco' && !(s > 0 && s <= 2)) return false;
      if (filtroG === 'oculto' && e !== 'oculto') return false;
      return !q || [p.nombre, p.categoria, p.codigo_producto, p.marca].join(' ').toLowerCase().indexOf(q) > -1;
    });
    var activos = todos.filter(function (p) { return String(p.estado || 'activo') === 'activo'; }).length, agot = todos.filter(function (p) { return String(p.estado) === 'agotado' || (Number(p.stock) || 0) <= 0; }).length;
    var res = $('productosResumen'); if (res) res.textContent = activos + (activos === 1 ? ' activo · ' : ' activos · ') + agot + (agot === 1 ? ' agotado' : ' agotados') + ' · toca uno para editarlo';
    caja.innerHTML = l.map(function (p) {
      var e = String(p.estado || 'activo'), s = Number(p.stock) || 0, o = Number(p.precio_oferta) || 0, pr = Number(p.precio) || 0;
      var chip = e === 'oculto' ? '<span class="chip-e oculto">Oculto</span>' : (e === 'agotado' || s <= 0) ? '<span class="chip-e agotado">Agotado</span>' : s <= 2 ? '<span class="chip-e poco">Quedan ' + s + '</span>' : '';
      var nc = P.lista(p.colores).length;
      return '<button type="button" class="gp" data-editar="' + esc(idSeguro(p.id_producto)) + '"><div class="gp-foto">' + (p.imagen_principal_url ? '<img src="' + esc(P.foto(p.imagen_principal_url)) + '" alt="" loading="lazy">' : '') + chip + (p.destacado === 'si' ? '<span class="estrella-d" title="Destacado">' + ico('estrella') + '</span>' : '') + '</div>' +
        '<div class="gp-info"><b>' + esc(p.nombre) + '</b><span class="pr">' + (o > 0 && o < pr ? dinero(o) + ' <s style="color:#9a9aa6;font-weight:400">' + dinero(pr) + '</s>' : dinero(pr)) + '</span><span>' + esc([s + ' en stock', nc > 1 ? nc + ' colores' : '', p.categoria].filter(Boolean).join(' · ')) + '</span></div></button>';
    }).join('') || '<div class="vacio-lindo">' + (todos.length ? 'No hay productos con ese filtro.' : 'Aún no tienes productos. Toca «Nuevo producto» para subir el primero.' + (esAdm() && window.BoutiqueLlenarActivo ? '<br><button type="button" class="btn-secundario" data-llenar>Llenar con las prendas de muestra</button>' : '')) + '</div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-editar]'); if (b) { editarProducto(b.getAttribute('data-editar')); return; }
    b = e.target.closest('[data-fg]'); if (b) { filtroG = b.getAttribute('data-fg'); document.querySelectorAll('[data-fg]').forEach(function (x) { x.classList.toggle('activo', x === b); }); pintarGaleriaProductos(); return; }
    if (e.target.closest('#verLista')) { var v = $('listaVieja'), g = $('galeriaProductos'), ver = v.classList.contains('oculto'); v.classList.toggle('oculto', !ver); g.classList.toggle('oculto', ver); $('verLista').textContent = ver ? 'Ver como galería' : 'Ver como lista'; }
  });
  document.addEventListener('input', function (e) { if (e.target.id === 'buscarGaleria') pintarGaleriaProductos(); if (e.target.id === 'buscarCliente') pintarClientes(); });

  /* ================= Nuevo producto en 3 pasos ================= */
  function irPaso(n) {
    pasoActual = n;
    document.querySelectorAll('[data-paso-caja]').forEach(function (c) { c.classList.toggle('oculto', +c.getAttribute('data-paso-caja') !== n); });
    document.querySelectorAll('[data-paso]').forEach(function (b) { var k = +b.getAttribute('data-paso'); b.classList.toggle('on', k === n); b.classList.toggle('hecho', k < n); });
    var editar = ($('modoEdicion') || {}).value === 'editar';
    $('pasoAtras').classList.toggle('oculto', n === 1);
    $('pasoSiguiente').classList.toggle('oculto', n === 3);
    $('btnGuardar').classList.toggle('oculto', n !== 3 && !editar);
    $('pasoLimpiar').classList.toggle('oculto', n !== 1 || editar);
    ofertaInfo();
  }
  function validarPaso(n) {
    var m = '';
    if (n >= 1) { if (!$('nombre').value.trim()) m = 'Escribe el nombre del producto.'; else if (!$('categoria').value) m = 'Elige la categoría.'; }
    if (!m && n >= 2 && !(Number($('precio').value) > 0)) m = 'Escribe el precio.';
    if (!m && n >= 2 && Number($('precio_oferta').value) > 0 && Number($('precio_oferta').value) >= Number($('precio').value)) m = 'La oferta debe ser menor que el precio.';
    if (m) mostrarMensaje('mensajeAdmin', m, 'error'); else { var c = $('mensajeAdmin'); c.className = ''; c.textContent = ''; }
    return !m;
  }
  function ofertaInfo() { var i = $('ofertaInfo'); if (!i) return; var p = Number($('precio').value) || 0, o = Number($('precio_oferta').value) || 0; i.textContent = o > 0 && o < p ? 'Descuento −' + Math.round((1 - o / p) * 100) + ' %: en la tienda sale la etiqueta.' : ''; }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-paso]'); if (b) { var n = +b.getAttribute('data-paso'); if (n < pasoActual || validarPaso(n - 1 || 1)) irPaso(n); return; }
    if (e.target.closest('#pasoSiguiente')) { if (validarPaso(pasoActual)) { irPaso(pasoActual + 1); window.scrollTo(0, 0); } return; }
    if (e.target.closest('#pasoAtras')) { irPaso(pasoActual - 1); window.scrollTo(0, 0); }
  });
  document.addEventListener('input', function (e) { if (e.target.id === 'precio' || e.target.id === 'precio_oferta') ofertaInfo(); });
  var origGuardar = window.guardarProducto;
  if (typeof origGuardar === 'function') window.guardarProducto = async function () {
    if (!validarPaso(2)) { irPaso(!$('nombre').value.trim() || !$('categoria').value ? 1 : 2); return; }
    var editar = $('modoEdicion').value === 'editar';
    await origGuardar.apply(this, arguments);
    var m = $('mensajeAdmin');
    if (m && /correctamente/i.test(m.textContent)) { var t = m.textContent; mostrarSeccion('seccionProductos'); mostrarMensaje('mensajeProductos', t, 'ok'); }
    else if (!editar) irPaso(pasoActual);
  };

  /* ================= Stock por talla y color ================= */
  function tallasDe(t) {
    t = String(t || '').trim(); if (!t) return [];
    var r = t.match(/^(\d{1,2})\s*(al|a|-|–)\s*(\d{1,2})$/i);
    if (r) { var a = +r[1], b = +r[3], l = []; if (b >= a && b - a <= 20) for (var i = a; i <= b; i++) l.push(String(i)); return l; }
    return t.split(/\s*[·,\/|]\s*|\s+-\s+/).map(function (x) { return x.trim(); }).filter(Boolean);
  }
  function coloresNombres() { var c = P.colores().map(function (x) { return String(x.nombre || '').trim(); }).filter(Boolean); return c.length > 1 ? c : ['']; }
  window.panelCargarStock = function (p) { var m = p && p.stock_variantes; if (typeof m === 'string') { try { m = JSON.parse(m); } catch (e) { m = {}; } } stockMapa = m && typeof m === 'object' && !Array.isArray(m) ? Object.assign({}, m) : {}; window.panelMatriz(); };
  window.panelMatriz = function () {
    var caja = $('stockVariantes'); if (!caja) return;
    var ts = tallasDe(($('talla') || {}).value), cs = coloresNombres();
    if (!cloud2() || !ts.length || (ts.length < 2 && cs.length < 2)) { caja.innerHTML = cloud2() || !ts.length ? '' : '<small class="ayuda-campo">Con el Cloud 2.1.0 podrás poner stock por talla y color.</small>'; $('stock').readOnly = false; return; }
    caja.innerHTML = '<label>Stock por talla' + (cs.length > 1 ? ' y color' : '') + '</label><div style="overflow-x:auto"><table class="matriz-stock"><thead><tr><th>Talla</th>' + cs.map(function (c) { return '<th>' + esc(c || 'Stock') + '</th>'; }).join('') + '</tr></thead><tbody>' +
      ts.map(function (t) { return '<tr><th>' + esc(t) + '</th>' + cs.map(function (c) { var k = t + '|' + c; return '<td><input type="number" min="0" max="9999" inputmode="numeric" data-sv="' + esc(k) + '" value="' + esc(stockMapa[k] != null ? stockMapa[k] : '') + '" placeholder="0" aria-label="Stock ' + esc(t + ' ' + c) + '"></td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    $('stock').readOnly = true; totalStock();
  };
  function totalStock() { var t = 0; document.querySelectorAll('[data-sv]').forEach(function (i) { t += Math.max(0, Math.floor(Number(i.value) || 0)); }); if (document.querySelector('[data-sv]')) $('stock').value = t; }
  document.addEventListener('input', function (e) { var i = e.target.closest('[data-sv]'); if (i) { stockMapa[i.getAttribute('data-sv')] = Math.max(0, Math.floor(Number(i.value) || 0)); totalStock(); } });
  window.panelStockVariantes = function () {
    if (!cloud2()) return null;
    var celdas = document.querySelectorAll('[data-sv]'), m = {};
    celdas.forEach(function (i) { m[i.getAttribute('data-sv')] = Math.max(0, Math.floor(Number(i.value) || 0)); });
    return m;
  };

  /* ================= Pedidos 2.0 ================= */
  function etiquetaEstado(x) { return { nuevo: 'Nuevo', verificado: x.pago === 'transferencia' ? 'Pagado' : 'Confirmado', enviado: x.entrega === 'retiro' ? 'Listo para retirar' : 'Enviado', entregado: 'Entregado', cancelado: 'Cancelado' }[x.estado] || x.estado; }
  window.cargarPedidos = async function () {
    var caja = $('listaPedidos'); if (!caja) return;
    if (!cloud13()) { caja.innerHTML = '<div class="aviso-script">Para guardar los pedidos, actualice el Cloud a la versión 2.1.0 (Implementar → Nueva versión).</div>'; return; }
    if (!pedidos.length) caja.innerHTML = '<p class="nota">Cargando pedidos…</p>';
    await traerResumen();
    kpisPedidos();
    pintarPedidos2();
  };
  function kpisPedidos() { var r = resumen || {}; $('kpiHoy').textContent = dinero(r.hoy); $('kpiMes').textContent = dinero(r.mes); $('kpiCobrar').textContent = r.por_cobrar || 0; }
  /* 2.15.0 · la guía a medio escribir se recuerda aunque la lista se vuelva a pintar */
  function escribiendoGuia() { var a = document.activeElement; return !!(a && a.matches && a.matches('[data-guia],[data-guia-emp]')); }
  function recordarGuia(e) {
    var t = e.target; if (!t || !t.matches || !t.matches('[data-guia],[data-guia-emp]')) return;
    var n = t.getAttribute('data-guia') || t.getAttribute('data-guia-emp'), g = guiasP[n] = guiasP[n] || {};
    g[t.hasAttribute('data-guia') ? 'guia' : 'emp'] = t.value;
  }
  document.addEventListener('input', recordarGuia); document.addEventListener('change', recordarGuia);
  function linkPedido(x) { return x.codigo ? urlTienda('pedido.html', { n: x.numero, c: x.codigo }) : ''; }
  function mensajeCliente(x) {
    var nombre = (x.cliente || '').split(' ')[0], t = nombreTienda(), link = linkPedido(x), total = dinero(x.total);
    if (x.estado === 'nuevo') return x.pago === 'transferencia' && !x.comprobante_url ? 'Hola ' + nombre + ', recibimos tu pedido #' + x.numero + ' en ' + t + ' por ' + total + '. Para confirmarlo, transfiere y sube la foto del comprobante aquí: ' + link
      : 'Hola ' + nombre + ', recibimos tu pedido #' + x.numero + ' en ' + t + ' por ' + total + '. ' + (x.comprobante_url ? 'Estamos revisando tu comprobante.' : 'Te confirmamos enseguida.') + (link ? ' Míralo aquí: ' + link : '');
    if (x.estado === 'verificado') return 'Hola ' + nombre + ', ' + (x.pago === 'transferencia' ? 'confirmamos tu pago' : 'confirmamos tu pedido') + ' #' + x.numero + '. Lo estamos preparando. ' + (link ? 'Síguelo aquí: ' + link : '');
    if (x.estado === 'enviado') return x.entrega === 'retiro' ? 'Hola ' + nombre + ', tu pedido #' + x.numero + ' ya está listo para retirar en ' + t + (conf().direccion ? ' (' + conf().direccion + ')' : '') + '.' : 'Hola ' + nombre + ', tu pedido #' + x.numero + ' va en camino' + (function () { var gg = window.Tienda && Tienda.leerGuia ? Tienda.leerGuia(x.guia) : null; return gg ? (gg.empresa ? ' por ' + gg.empresa : '') + ' (guía ' + gg.numero + ')' + (gg.rastreo ? '. Puedes rastrearlo en ' + gg.rastreo : '') : ''; })() + '. ' + (link ? 'Síguelo aquí: ' + link : '');
    if (x.estado === 'entregado') return 'Hola ' + nombre + ', ¡gracias por tu compra en ' + t + '! Esperamos que te encante. Te esperamos pronto.';
    return 'Hola ' + nombre + ', te escribimos por tu pedido #' + x.numero + ' en ' + t + '.';
  }
  function pintarPedidos2() {
    var caja = $('listaPedidos'), filtros = document.querySelector('.filtros-pedido'); if (!caja) return;
    var cuenta = function (f) { return pedidos.filter(function (x) { return f === 'todos' || x.estado === f || (f === 'verificar' && x.estado === 'nuevo' && x.comprobante_url); }).length; };
    if (filtros) filtros.innerHTML = [['todos', 'Todos'], ['nuevo', 'Nuevos'], ['verificar', 'Con comprobante'], ['verificado', 'Pago verificado'], ['enviado', 'Enviados'], ['entregado', 'Entregados'], ['cancelado', 'Cancelados']]
      .map(function (f) { var n = cuenta(f[0]); return '<button type="button" data-fp="' + f[0] + '" class="' + (filtroP === f[0] ? 'activo' : '') + '">' + f[1] + (n && f[0] !== 'todos' ? ' · ' + n : '') + '</button>'; }).join('') + '<button type="button" class="btn-secundario" data-fp-recargar>' + ico('recargar') + 'Actualizar</button>';
    var l = pedidos.filter(function (x) { return filtroP === 'todos' || x.estado === filtroP || (filtroP === 'verificar' && x.estado === 'nuevo' && x.comprobante_url); });
    if (!l.length) { caja.innerHTML = '<div class="vacio-pedidos">' + (pedidos.length ? 'No hay pedidos con ese estado.' : 'Aún no hay pedidos. Cuando un cliente compre en tu tienda, aparecerá aquí con su número y sonará un aviso.') + '</div>'; return; }
    var porId = {}; (productosAdminGlobal || []).forEach(function (p) { porId[p.id_producto] = p; });
    caja.innerHTML = l.map(function (x) {
      var p0 = porId[(x.items[0] || {}).id] || {}, f0 = P.foto(p0.imagen_principal_url), retiro = x.entrega === 'retiro';
      var paq = !retiro && x.entrega === 'envio' && window.Tienda && Tienda.tipoZona && Tienda.tipoZona(x.zona, conf()) === 'paqueteria'; /* 2.12.0 */
      var chips = [x.entrega ? (retiro ? '<span>Retiro en tienda</span>' : '<span class="ch-envio">' + (paq ? 'Paquetería' : 'Motorizado') + ' · ' + esc(x.zona) + '</span>') : '',
        x.pago ? '<span>' + esc({ transferencia: 'Transferencia', contraentrega: 'Contra entrega', tienda: 'Paga en tienda' }[x.pago] || x.pago) + '</span>' : '',
        x.pago === 'transferencia' ? (x.comprobante_url ? '<span class="ch-comp">Comprobante recibido</span>' : x.estado === 'nuevo' ? '<span class="ch-falta">Falta comprobante</span>' : '') : '',
        x.cupon ? '<span>Cupón ' + esc(x.cupon) + '</span>' : ''].join('');
      var acc = [], vers = cloud2() ? 'verificado' : 'pagado';
      if (x.estado === 'nuevo') acc.push(['data-p2="' + vers + '"', x.pago === 'transferencia' ? 'Verificar pago' : 'Confirmar pedido', '']), acc.push(['data-p2="cancelado"', 'Cancelar', 'btn-secundario']);
      if (x.estado === 'verificado') acc.push(['data-p2="' + (cloud2() ? 'enviado' : 'entregado') + '"', cloud2() ? (retiro ? 'Listo para retirar' : 'Marcar enviado') : 'Marcar entregado', '']), acc.push(['data-p2="cancelado"', 'Cancelar', 'btn-secundario']);
      if (x.estado === 'enviado') { acc.push(['data-p2="entregado"', 'Marcar entregado', '']); if (cloud2()) acc.push(['data-p2="cancelado"', retiro ? 'No lo retiró' : 'No lo recibió', 'btn-secundario']); } /* 2.15.0 · la prenda vuelve al stock */
      var gp = guiasP[x.numero] || {};
      if (x.estado === 'cancelado') acc.push(['data-p2="nuevo"', 'Reabrir', 'btn-secundario']);
      var wa = enlaceWa(x.telefono, mensajeCliente(x));
      return '<article class="ped-tarjeta"><div class="ped-cab">' + (f0 ? '<img src="' + esc(f0) + '" alt="" style="width:46px;height:58px;border-radius:10px;object-fit:cover">' : '<span class="pedido-ico">' + ico('pedidos') + '</span>') +
        '<div class="pedido-txt"><b>#' + esc(x.numero) + (x.cliente ? ' · ' + esc(x.cliente) : '') + '</b><small>' + esc([x.telefono, P.fecha(x.fecha)].filter(Boolean).join(' · ')) + '</small></div><span class="est est-' + esc(x.estado) + '">' + esc(etiquetaEstado(x)) + '</span></div>' +
        (chips ? '<div class="ped-chips">' + chips + '</div>' : '') +
        '<ul class="pedido-items">' + x.items.map(function (it) { return '<li><span>' + esc(it.nombre) + esc([it.talla ? ' · ' + it.talla : '', it.color ? ' · ' + it.color : ''].join('')) + ' ×' + esc(it.cantidad) + '</span><b>' + dinero(it.subtotal) + '</b></li>'; }).join('') +
          (x.descuento ? '<li><span>Descuento</span><b>−' + dinero(x.descuento) + '</b></li>' : '') + (x.entrega === 'envio' ? '<li><span>Envío</span><b>' + (x.costo_envio ? dinero(x.costo_envio) : 'Gratis') + '</b></li>' : '') + '</ul>' +
        '<div class="pedido-total"><span>Total</span><b>' + dinero(x.total) + '</b></div>' +
        (x.direccion ? (function () { /* 2.9.0 · la ubicación del cliente viaja en la referencia */
          var ref = String(x.referencia || ''), mapa = enlaceDe(ref), porWa = /Ubicación por WhatsApp/.test(ref);
          var resto = ref.replace(mapa, '').replace('Ubicación por WhatsApp', '').replace(/\s*·\s*$/, '').replace(/^\s*·\s*/, '').trim();
          return '<div class="ped-direccion">' + ico('lugar') + '<span>' + esc(x.direccion) + (resto ? ' · ' + esc(resto) : '') +
            (porWa ? '<small class="ped-ubic-nota">El cliente manda su ubicación por WhatsApp</small>' : '') + '</span>' +
            (mapa ? (esMapa(mapa) ? '<a class="ped-mapa" href="' + esc(mapa) + '" target="_blank" rel="noopener">Ver en el mapa</a>'
              : '<small class="ped-ubic-nota">El cliente dejó un enlace que no es de un mapa conocido. Revíselo antes de abrirlo: <a href="' + esc(mapa) + '" target="_blank" rel="noopener noreferrer">' + esc(mapa) + '</a></small>') : '') + '</div>';
        })() : '') +
        (x.comprobante_url ? '<button type="button" class="ped-comprobante" data-comp="' + esc(x.numero) + '"><span class="comp-ico">' + ico('recibo') + '</span><span><b>Ver comprobante</b><br>Revisa que el monto sea ' + dinero(x.total) + (x.comprobante_ref ? '<br>N.º de transacción: <strong>' + esc(x.comprobante_ref) + '</strong>' : '') + '</span></button>' : '') +
        (paq && (x.ciudad || /^CI \d/.test(x.referencia || '')) ? '<div class="ped-direccion">' + ico('envio') + '<span>Paquetería a <b>' + esc(x.ciudad || '—') + '</b>' + (/^CI (\d{10,13})/.exec(x.referencia || '') ? ' · Recibe CI ' + esc(/^CI (\d{10,13})/.exec(x.referencia)[1]) : '') + '</span></div>' : '') +
        (x.guia ? '<div class="ped-direccion">' + ico('envio') + '<span>Guía: ' + esc(x.guia) + '</span></div>' : '') +
        (x.estado === 'verificado' && !retiro && cloud2() ? (paq ? '<div class="ped-guia ped-guia-paq"><select data-guia-emp="' + esc(x.numero) + '" aria-label="Paquetería">' + ((window.Tienda && Tienda.PAQUETERIAS) || []).map(function (p) { return '<option' + (gp.emp === p[0] ? ' selected' : '') + '>' + esc(p[0]) + '</option>'; }).join('') + '<option value=""' + (gp.emp === '' ? ' selected' : '') + '>Otra</option></select><input type="text" maxlength="40" placeholder="Número de guía" value="' + esc(gp.guia || '') + '" data-guia="' + esc(x.numero) + '"></div>'
          : '<div class="ped-guia"><button type="button" class="btn-secundario btn-repartidor" data-repartidor="' + esc(x.numero) + '">' + ico('envio') + 'Enviar al repartidor por WhatsApp</button><input type="text" maxlength="60" placeholder="Número de guía (opcional)" value="' + esc(gp.guia || '') + '" data-guia="' + esc(x.numero) + '"></div>') : '') +
        '<div class="ped-acc">' + acc.map(function (a) { return '<button type="button" class="' + a[2] + '" data-num="' + esc(x.numero) + '" ' + a[0] + '>' + a[1] + '</button>'; }).join('') +
        (wa ? '<a class="wa" href="' + esc(wa) + '" target="_blank" rel="noopener">WhatsApp</a>' : '') + '</div></article>';
    }).join('');
  }
  document.addEventListener('click', async function (e) {
    var f = e.target.closest('[data-fp]'); if (f) { filtroP = f.getAttribute('data-fp'); pintarPedidos2(); return; }
    if (e.target.closest('[data-fp-recargar]')) { window.cargarPedidos(); return; }
    var vc = e.target.closest('[data-comp]');
    if (vc) {
      var nc = vc.getAttribute('data-comp'), xc = pedidos.filter(function (p) { return p.numero === nc; })[0] || {};
      if (!P.versionMayorIgual(P.cloud(), '2.1.0')) { window.open(xc.comprobante_url, '_blank', 'noopener'); return; }
      vc.disabled = true; var tx = vc.querySelector('b'); tx.textContent = 'Abriendo…';
      try {
        var jc = await (await fetch(API_URL, { method: 'POST', body: JSON.stringify({ accion: 'verComprobante', numero: nc }) })).json();
        if (jc.ok) UI.verFoto('data:' + (jc.tipo || 'image/jpeg') + ';base64,' + jc.base64, 'Comprobante · pedido #' + nc + ' · ' + dinero(xc.total), (xc.cliente || '') + (jc.fecha ? ' · subido el ' + P.fecha(jc.fecha) : ''));
        else mostrarMensaje('mensajePedidos', jc.mensaje || 'No se pudo abrir el comprobante.', 'error');
      } catch (err) { mostrarMensaje('mensajePedidos', 'No se pudo conectar.', 'error'); }
      vc.disabled = false; tx.textContent = 'Ver comprobante'; return;
    }
    var b = e.target.closest('[data-p2]'); if (!b) return;
    var estado = b.getAttribute('data-p2'), num = b.getAttribute('data-num'), x = pedidos.filter(function (p) { return p.numero === num; })[0] || {};
    var devuelto = estado === 'cancelado' && x.estado === 'enviado', rt = x.entrega === 'retiro';
    if (devuelto && !(await UI.confirmar('¿El cliente no ' + (rt ? 'retiró' : 'recibió') + ' el pedido #' + num + '?\n\nEl pedido se cancela, la prenda vuelve al stock y se resta de lo vendido. ' + (rt ? '' : 'Hágalo cuando ya tenga la prenda de vuelta.') + (x.pago === 'transferencia' ? ' Este cliente ya pagó por transferencia: acuerde con él la devolución del dinero.' : ''), { si: 'Sí, cancelar', no: 'Volver', peligro: true }))) return;
    if (estado === 'cancelado' && !devuelto && !(await UI.confirmar('¿Cancelar el pedido #' + num + '?\n\nSi ya estaba pagado, el stock vuelve a la tienda.', { si: 'Cancelar pedido', no: 'Volver', peligro: true }))) return;
    if ((estado === 'verificado' || estado === 'pagado') && x.pago === 'transferencia' && !x.comprobante_url && !(await UI.confirmar('El cliente aún no sube el comprobante\n\n¿Ya viste el dinero en tu cuenta del banco?', { si: 'Sí, ya lo vi' }))) return;
    if ((estado === 'verificado' || estado === 'pagado') && x.pago === 'transferencia' && x.comprobante_url && !(await UI.confirmar('Revise en su banco que llegaron ' + dinero(x.total) + '\n\nLa foto del comprobante no es el dinero: puede ser falsa o repetida.', { si: 'Sí, ya llegó' }))) return; /* 2.12.0 */
    var g = document.querySelector('[data-guia="' + num + '"]'), datos = { accion: 'estadoPedido', numero: num, estado: estado, avisar_stock: true };
    if (g && g.value.trim()) { var emp = document.querySelector('[data-guia-emp="' + num + '"]'); datos.guia = ((emp && emp.value ? emp.value + ' · ' : '') + g.value.trim().replace(/\s+/g, ' ')).slice(0, 60); } /* 2.12.0 · «Servientrega · 123…» */
    if (guardandoPedido) return; /* 2.15.0 · un cambio a la vez */
    b = document.querySelector('[data-p2="' + estado + '"][data-num="' + num + '"]') || b; /* la lista pudo volver a pintarse mientras preguntaba */
    b.disabled = true; b.textContent = 'Guardando…'; guardandoPedido = 1;
    try {
      var j = await (await fetch(API_URL, { method: 'POST', body: JSON.stringify(datos) })).json();
      if (!j.ok && j.falta_stock) { /* 2.13.0 · otro pedido se llevó las unidades: el dueño decide */
        if (!(await UI.confirmar(j.mensaje + '\n\n¿Continuar de todos modos? Revise antes si puede cumplir o devolver el dinero.', { si: 'Sí, continuar', no: 'Volver', peligro: true }))) return;
        datos.forzar = true;
        j = await (await fetch(API_URL, { method: 'POST', body: JSON.stringify(datos) })).json();
      }
      mostrarMensaje('mensajePedidos', j.mensaje || (j.ok ? 'Listo.' : 'No se pudo cambiar.'), j.ok ? 'ok' : 'error');
      if (j.ok) {
        lecturaVale = ++lecturaN; if (window.panelOlvidar) panelOlvidar(); /* ni la respuesta guardada mientras viajaba el cambio */
        x = pedidos.filter(function (p) { return p.numero === num; })[0] || x; /* el pedido de la lista de ahora, no el de antes de preguntar */
        x.estado = estado === 'pagado' ? 'verificado' : estado; if (datos.guia) x.guia = datos.guia; delete guiasP[num];
        if (typeof cargarProductosAdmin === 'function') cargarProductosAdmin();
        traerResumen().then(function () { kpisPedidos(); if (!guardandoPedido && !escribiendoGuia()) pintarPedidos2(); });
      }
    } catch (err) { mostrarMensaje('mensajePedidos', 'No se pudo conectar.', 'error'); }
    finally { guardandoPedido = 0; pintarPedidos2(); }
  });

  /* 2.13.0 · La referencia la escribe el cliente: solo un mapa conocido se presenta como «Ver en el mapa». */
  function esMapa(u) {
    try {
      var x = new URL(u), h = x.hostname.toLowerCase().replace(/^www\./, '');
      if (x.protocol !== 'https:') return false;
      if (/^(maps\.app\.goo\.gl|maps\.apple\.com|maps\.apple|waze\.com|ul\.waze\.com|openstreetmap\.org|osm\.org)$/.test(h) || /^maps\.google\.(com|com\.ec)$/.test(h)) return true;
      return /^(google\.(com|com\.ec)|goo\.gl)$/.test(h) && x.pathname.indexOf('/maps') === 0;
    } catch (e) { return false; }
  }

  /* El primer mapa conocido de la referencia; si no hay, el primer enlace (para mostrarlo con advertencia). */
  function enlaceDe(ref) { var l = String(ref || '').match(/https?:\/\/\S+/gi) || []; return l.filter(esMapa)[0] || l[0] || ''; }
  /* Al repartidor no le llegan enlaces escritos por el cliente, ni completos ni como «pagina.com/algo». */
  function sinEnlaces(t) {
    return String(t || '').replace(/[a-z][a-z0-9+.-]*:\/\/\S+/gi, '[enlace quitado]')
      .replace(/(^|[^\w@.-])(?:[a-z0-9-]+\.)+(?:com|net|org|info|xyz|top|site|online|shop|store|app|link|click|live|page|web|io|co|me|ly|gl|gg|to|cc|ec|pe|ru|cn|tk|dev|example)(?![a-z0-9-])(?:[\/?#:]\S*)?/gi, '$1[enlace quitado]');
  }

  /* 2.12.0 · Envío local: mandar al repartidor el pedido con la dirección y la ubicación del mapa.
     Se abre WhatsApp y el dueño elige el contacto del repartidor (no se guardan números de repartidores en la tienda pública). */
  function mensajeRepartidor(x) {
    var ref = String(x.referencia || ''), mapa = enlaceDe(ref), resto = ref.replace(mapa, '').replace('Ubicación por WhatsApp', '').replace(/\s*·\s*$/, '').replace(/^\s*·\s*/, '').trim();
    var cobrar = x.pago === 'contraentrega' ? '\nCobrar al entregar: ' + dinero(x.total) : '\nYa está pagado.';
    return 'Entrega · pedido #' + x.numero + ' de ' + (conf().nombre_tienda || 'la tienda') + '\nCliente: ' + sinEnlaces(x.cliente) + (x.telefono ? ' · WhatsApp ' + x.telefono : '') +
      '\nZona: ' + (x.zona || '') + '\nDirección: ' + sinEnlaces(x.direccion) + (resto ? '\nReferencia: ' + sinEnlaces(resto) : '') + (mapa ? (esMapa(mapa) ? '\nUbicación: ' + mapa : '\nConfirme la ubicación con el cliente (su enlace no es de un mapa conocido).') : /Ubicación por WhatsApp/.test(ref) ? '\nLa ubicación la manda el cliente por WhatsApp.' : '') +
      '\nProductos: ' + x.items.map(function (i) { return i.nombre + ' ×' + i.cantidad; }).join(', ') + cobrar;
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-repartidor]'); if (!b) return;
    var x = pedidos.filter(function (p) { return p.numero === b.getAttribute('data-repartidor'); })[0]; if (!x) return;
    window.open('https://wa.me/?text=' + encodeURIComponent(mensajeRepartidor(x)), '_blank', 'noopener');
  });

  /* ================= Clientes ================= */
  async function cargarClientes() {
    var caja = $('listaClientes');
    if (!cloud2()) { caja.innerHTML = '<div class="aviso-script">Para ver tus clientes, actualice el Cloud a la versión 2.1.0.</div>'; return; }
    caja.innerHTML = '<p class="nota">Cargando clientes…</p>';
    try { var j = await (await fetch(API_URL + '?accion=clientesAdmin')).json(); clientes = j.ok ? j.data || [] : []; pintarClientes(); }
    catch (e) { caja.innerHTML = '<p class="nota">No se pudo conectar.</p>'; }
  }
  function pintarClientes() {
    var caja = $('listaClientes'); if (!caja || !cloud2()) return;
    var q = (($('buscarCliente') || {}).value || '').toLowerCase();
    var l = clientes.filter(function (c) { return !q || (c.nombre + ' ' + c.telefono).toLowerCase().indexOf(q) > -1; });
    caja.innerHTML = l.map(function (c) {
      var wa = enlaceWa(c.telefono, 'Hola ' + (c.nombre || '').split(' ')[0] + ', te saluda ' + nombreTienda() + '. ');
      return '<div class="cliente"><b>' + esc(c.nombre || 'Cliente') + '</b><small>' + esc([c.telefono, c.ciudad].filter(Boolean).join(' · ')) + '</small>' +
        '<div class="fila"><span>Pedidos</span><b>' + c.pedidos + '</b></div><div class="fila"><span>Compró</span><b>' + dinero(c.total) + '</b></div>' +
        '<div class="fila"><span>Última vez</span><span>' + esc(c.ultima ? new Date(c.ultima).toLocaleDateString('es-EC') : '—') + '</span></div>' +
        (wa ? '<a href="' + esc(wa) + '" target="_blank" rel="noopener">WhatsApp</a>' : '') + '</div>';
    }).join('') || '<div class="vacio-lindo">' + (clientes.length ? 'No hay clientes con esa búsqueda.' : 'Aquí aparecerán tus clientes cuando te compren.') + '</div>';
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest('#descargarClientes')) csv('clientes', [['Nombre', 'WhatsApp', 'Zona/Ciudad', 'Pedidos', 'Total comprado', 'Última compra']].concat(clientes.map(function (c) { return [c.nombre, c.telefono, c.ciudad, c.pedidos, String(c.total).replace('.', ','), c.ultima ? new Date(c.ultima).toLocaleDateString('es-EC') : '']; })));
    if (e.target.closest('#descargarPedidos')) csv('pedidos', [['Número', 'Fecha', 'Cliente', 'WhatsApp', 'Estado', 'Entrega', 'Zona', 'Dirección', 'Pago', 'Cupón', 'Subtotal', 'Descuento', 'Envío', 'Total', 'Productos', 'Guía']].concat(pedidos.map(function (x) { return [x.numero, P.fecha(x.fecha), x.cliente, x.telefono, x.estado, x.entrega, x.zona, x.direccion, x.pago, x.cupon, String(x.subtotal).replace('.', ','), String(x.descuento || 0).replace('.', ','), String(x.costo_envio || 0).replace('.', ','), String(x.total).replace('.', ','), x.items.map(function (i) { return i.nombre + (i.talla ? ' ' + i.talla : '') + (i.color ? ' ' + i.color : '') + ' x' + i.cantidad; }).join(' | '), x.guia]; })));
    if (e.target.closest('#descargarProductos')) csv('productos', [['Código', 'Nombre', 'Categoría', 'Precio', 'Oferta', 'Stock', 'Estado', 'Stock por talla y color']].concat((productosAdminGlobal || []).filter(function (p) { return p.estado !== 'eliminado'; }).map(function (p) { var m = p.stock_variantes; if (typeof m === 'string') { try { m = JSON.parse(m); } catch (x) { m = {}; } } return [p.codigo_producto, p.nombre, p.categoria, String(p.precio).replace('.', ','), String(p.precio_oferta || '').replace('.', ','), p.stock, p.estado, Object.keys(m || {}).map(function (k) { return k.replace('|', ' ') + ': ' + m[k]; }).join(' | ')]; })));
  });

  /* ================= Reportes ================= */
  async function pintarReportes() {
    var caja = $('reporteContenido');
    if (!cloud13()) { caja.innerHTML = '<div class="aviso-script">Para ver reportes, actualice el Cloud a la versión 2.1.0.</div>'; return; }
    caja.innerHTML = '<p class="nota">Calculando…</p>';
    await traerResumen();
    var mes = hoy().slice(0, 7), vend = pedidos.filter(function (x) { return ['verificado', 'enviado', 'entregado'].indexOf(x.estado) > -1; });
    var delMes = vend.filter(function (x) { try { return new Date(x.fecha).toISOString().slice(0, 7) === mes; } catch (e) { return false; } });
    var total = delMes.reduce(function (t, x) { return t + x.total; }, 0), ticket = delMes.length ? total / delMes.length : 0;
    var porPago = {}, porZona = {};
    delMes.forEach(function (x) { var k = { transferencia: 'Transferencia', contraentrega: 'Contra entrega', tienda: 'En tienda' }[x.pago] || 'WhatsApp'; porPago[k] = (porPago[k] || 0) + x.total; var z = x.entrega === 'retiro' ? 'Retiro en tienda' : (x.zona || 'Sin zona'); porZona[z] = (porZona[z] || 0) + 1; });
    var cancel = pedidos.filter(function (x) { return x.estado === 'cancelado'; }).length;
    var tabla = function (o, fmt) { var ks = Object.keys(o).sort(function (a, b) { return o[b] - o[a]; }); return ks.length ? ks.map(function (k) { return '<div class="fila-mini"><div><b>' + esc(k) + '</b></div><b>' + fmt(o[k]) + '</b></div>'; }).join('') : '<div class="vacio-lindo">Sin datos todavía.</div>'; };
    caja.innerHTML = '<div class="kpis4"><div class="kpi"><small>Vendido este mes</small><b>' + dinero(total) + '</b><i>' + pl(delMes.length, 'pedido', 'pedidos') + '</i></div>' +
      '<div class="kpi"><small>Ticket promedio</small><b>' + dinero(ticket) + '</b><i>por pedido</i></div>' +
      '<div class="kpi"><small>Por cobrar</small><b>' + ((resumen || {}).por_cobrar || 0) + '</b><i class="malo">' + dinero((resumen || {}).por_cobrar_total) + '</i></div>' +
      '<div class="kpi"><small>Cancelados</small><b>' + cancel + '</b><i class="neutro">en total</i></div></div>' +
      '<div class="dash-dos"><div class="tarjeta"><div class="tarjeta-cab"><b>Más vendidos del mes</b></div>' + (((resumen || {}).mas_vendidos || []).map(function (m) { return '<div class="fila-mini"><div><b>' + esc(m.nombre) + '</b><small>' + pl(m.cantidad, 'unidad', 'unidades') + '</small></div><b>' + dinero(m.total) + '</b></div>'; }).join('') || '<div class="vacio-lindo">Sin ventas este mes.</div>') + '</div>' +
      '<div><div class="tarjeta"><div class="tarjeta-cab"><b>Cómo te pagan</b></div>' + tabla(porPago, dinero) + '</div><div class="tarjeta"><div class="tarjeta-cab"><b>A dónde envías</b></div>' + tabla(porZona, function (n) { return pl(n, 'pedido', 'pedidos'); }) + '</div></div></div>';
  }

  /* ================= Pagos y envíos ================= */
  async function cargarVentas() {
    var aviso = $('avisoVentas');
    if (!cloud2()) { aviso.innerHTML = '<div class="aviso-script">Para configurar pagos, envíos y cupones, actualice el Cloud a la versión 2.1.0.</div>'; }
    else aviso.innerHTML = '';
    try {
      var j = await (await fetch(API_URL + '?accion=' + (cloud2() ? 'configuracionAdmin' : 'configuracion'))).json();
      var c = (j && j.data) || {};
      ventas = { cuentas: P.lista(c.cuentas_bancarias), zonas: P.lista(c.envio_zonas), cupones: P.lista(c.cupones) };
      ventas.zonas.forEach(function (z) { z.tipo = window.Tienda && Tienda.tipoZona ? Tienda.tipoZona(z.nombre, c) : 'local'; }); /* 2.12.0 */
      $('vRetiro').checked = String(c.retiro_tienda || 'si') === 'si'; $('vTransferencia').checked = String(c.pago_transferencia || 'si') === 'si';
      $('vContraentrega').checked = String(c.pago_contraentrega || 'si') === 'si'; $('vTienda').checked = String(c.pago_tienda || 'si') === 'si';
      $('vGratis').value = c.envio_gratis_desde || ''; $('vTopeCE').value = Number(c.contraentrega_tope) > 0 ? c.contraentrega_tope : '';
      $('vCambiosDias').value = c.cambios_dias || 15; $('vCambiosEnvio').value = c.cambios_envio === 'tienda' ? 'tienda' : 'cliente';
      $('vCambiosEx').value = c.cambios_excepciones === undefined ? 'Ropa interior, trajes de baño y medias, por higiene; y prendas hechas a medida o personalizadas.' : c.cambios_excepciones;
      $('vCambiosForma').value = ['libre', 'solo_si_no_hay'].indexOf(c.cambios_forma) > -1 ? c.cambios_forma : 'cambio_primero'; avisoForma();
      $('vCambiosRevision').value = c.cambios_revision || 3; $('vCambiosEmpaque').checked = c.cambios_empaque !== 'no'; $('vCambiosNota').value = c.cambios_nota || '';
      pintarVentas();
    } catch (e) { aviso.innerHTML = '<div class="aviso-script">No se pudo conectar.</div>'; }
  }
  function campo(lista, i, k, etiqueta, tipo, extra) {
    var v = lista[i][k];
    if (tipo === 'select') return '<div><label>' + etiqueta + '</label><select data-v="' + lista.__n + '" data-i="' + i + '" data-k="' + k + '">' + extra.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(v) === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></div>';
    if (tipo === 'checkbox') return '<div><label class="interruptor" style="border:0"><input type="checkbox" data-v="' + lista.__n + '" data-i="' + i + '" data-k="' + k + '"' + (v !== false ? ' checked' : '') + '><span>' + etiqueta + '</span></label></div>';
    return '<div><label>' + etiqueta + '</label><input type="' + (tipo || 'text') + '" data-v="' + lista.__n + '" data-i="' + i + '" data-k="' + k + '" value="' + esc(v == null ? '' : v) + '"' + (extra || '') + '></div>';
  }
  function pintarVentas() {
    ventas.cuentas.__n = 'cuentas'; ventas.zonas.__n = 'zonas'; ventas.cupones.__n = 'cupones';
    var sinCuentas = !ventas.cuentas.some(function (c) { return c.banco && c.numero; });
    $('cuentasAdmin').innerHTML = (sinCuentas ? '<div class="aviso-cuentas">Todavía no hay cuentas. Mientras no agregue una, el cliente <b>no ve</b> la opción «Transferencia o depósito» al pagar.</div>' : '') + ventas.cuentas.map(function (c, i) { var L = ventas.cuentas; return '<div class="fila-edit">' + campo(L, i, 'banco', 'Banco', 'text', ' maxlength="40" placeholder="Ej.: Pichincha"') + campo(L, i, 'tipo', 'Tipo', 'select', [['Ahorros', 'Ahorros'], ['Corriente', 'Corriente']]) + campo(L, i, 'numero', 'Número de cuenta', 'text', ' maxlength="30" inputmode="numeric"') + campo(L, i, 'titular', 'Titular', 'text', ' maxlength="60"') + campo(L, i, 'cedula', 'Cédula o RUC', 'text', ' maxlength="13" inputmode="numeric"') + '<button type="button" class="quitar-fila" data-quitar-v="cuentas" data-i="' + i + '">Quitar</button></div>'; }).join('') +
      (ventas.cuentas.length < 5 ? '<button type="button" class="btn-secundario" data-agregar-v="cuentas">+ Agregar cuenta</button>' : '');
    $('zonasAdmin').innerHTML = ventas.zonas.map(function (z, i) { var L = ventas.zonas; return '<div class="fila-edit">' + campo(L, i, 'nombre', 'Zona', 'text', ' maxlength="40" placeholder="Ej.: Guayaquil Norte"') + campo(L, i, 'costo', 'Costo ($)', 'number', ' min="0" step="0.01"') + campo(L, i, 'tiempo', 'Tiempo', 'text', ' maxlength="40" placeholder="Ej.: 24 h"') + campo(L, i, 'tipo', 'Cómo se entrega', 'select', [['local', 'Local · motorizado'], ['paqueteria', 'Otra ciudad · paquetería']]) + '<div class="orden-fila"><button type="button" class="btn-orden" data-mover-v="zonas" data-i="' + i + '" data-d="-1" aria-label="Subir zona"' + (i ? '' : ' disabled') + '>↑ Subir</button><button type="button" class="btn-orden" data-mover-v="zonas" data-i="' + i + '" data-d="1" aria-label="Bajar zona"' + (i < L.length - 1 ? '' : ' disabled') + '>↓ Bajar</button></div><button type="button" class="quitar-fila" data-quitar-v="zonas" data-i="' + i + '">Quitar</button></div>'; }).join('') +
      (ventas.zonas.length > 1 ? '<p class="nota">El cliente ve las zonas en este orden. Use ↑ ↓ para ordenarlas.</p>' : '') +
      (ventas.zonas.length < 20 ? '<button type="button" class="btn-secundario" data-agregar-v="zonas">+ Agregar zona</button>' : '');
    $('cuponesAdmin').innerHTML = ventas.cupones.map(function (c, i) { var L = ventas.cupones; return '<div class="fila-edit">' + campo(L, i, 'codigo', 'Código', 'text', ' maxlength="20" style="text-transform:uppercase" placeholder="Ej.: NAVIDAD10"') + campo(L, i, 'tipo', 'Tipo', 'select', [['%', '% de descuento'], ['$', '$ de descuento']]) + campo(L, i, 'valor', 'Valor', 'number', ' min="0" step="0.01"') + campo(L, i, 'minimo', 'Compra mínima ($)', 'number', ' min="0" step="0.01"') + campo(L, i, 'vence', 'Vence', 'date') + campo(L, i, 'activo', 'Activo', 'checkbox') + '<button type="button" class="quitar-fila" data-quitar-v="cupones" data-i="' + i + '">Quitar</button></div>'; }).join('') +
      (ventas.cupones.length < 30 ? '<button type="button" class="btn-secundario" data-agregar-v="cupones">+ Agregar cupón</button>' : '');
  }
  document.addEventListener('input', function (e) { var el = e.target.closest('[data-v]'); if (!el) return; var L = ventas[el.getAttribute('data-v')]; if (!L) return; L[+el.getAttribute('data-i')][el.getAttribute('data-k')] = el.type === 'checkbox' ? el.checked : el.value; });
  document.addEventListener('change', function (e) { var el = e.target.closest('[data-v]'); if (!el) return; var L = ventas[el.getAttribute('data-v')]; if (!L) return; L[+el.getAttribute('data-i')][el.getAttribute('data-k')] = el.type === 'checkbox' ? el.checked : el.value; });
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-agregar-v]'); if (a) { var n = a.getAttribute('data-agregar-v'); ventas[n].push(n === 'cuentas' ? { banco: '', tipo: 'Ahorros', numero: '', titular: '', cedula: '' } : n === 'zonas' ? { nombre: '', costo: '', tiempo: '', tipo: 'local' } : { codigo: '', tipo: '%', valor: 10, minimo: '', vence: '', activo: true }); pintarVentas(); return; }
    var mv = e.target.closest('[data-mover-v]'); if (mv) { var L2 = ventas[mv.getAttribute('data-mover-v')], i2 = +mv.getAttribute('data-i'), j2 = i2 + (+mv.getAttribute('data-d')); if (j2 >= 0 && j2 < L2.length) { var t2 = L2[i2]; L2[i2] = L2[j2]; L2[j2] = t2; pintarVentas(); } return; }
    var q = e.target.closest('[data-quitar-v]'); if (q) { ventas[q.getAttribute('data-quitar-v')].splice(+q.getAttribute('data-i'), 1); pintarVentas(); }
  });
  function avisoForma() { var a = $('vCambiosForma'); if (!a) return; $('vCambiosFormaAviso').textContent = a.value === 'solo_si_no_hay' ? 'Ojo: la ley de Ecuador reconoce devolución o cambio. Esta opción es más estricta: consúltala con tu abogado.' : ''; }
  document.addEventListener('change', function (e) { if (e.target && e.target.id === 'vCambiosForma') avisoForma(); });
  window.guardarVentas = async function () {
    var msg = 'mensajeVentas';
    if (!cloud2()) { mostrarMensaje(msg, 'Actualice el Cloud a la versión 2.1.0 para guardar pagos y envíos.', 'error'); return; }
    if ($('vTransferencia').checked && !ventas.cuentas.some(function (c) { return c.banco && c.numero; })) { mostrarMensaje(msg, 'Para recibir transferencias agrega al menos una cuenta (banco y número).', 'error'); return; }
    if (!$('vRetiro').checked && !ventas.zonas.some(function (z) { return z.nombre; })) { mostrarMensaje(msg, 'Activa el retiro en tienda o agrega al menos una zona de envío.', 'error'); return; }
    var malo = ventas.cupones.filter(function (c) { return c.codigo && c.tipo === '%' && Number(c.valor) > 90; })[0];
    if (malo) { mostrarMensaje(msg, 'El cupón ' + malo.codigo + ' no puede pasar del 90 %.', 'error'); return; }
    var dias = parseInt($('vCambiosDias').value, 10) || 15;
    if (dias < 15) { mostrarMensaje(msg, 'Los cambios y devoluciones deben ser de al menos 15 días (ley de Ecuador).', 'error'); return; }
    var btn = $('btnGuardarVentas'); btn.disabled = true; btn.textContent = 'Guardando…';
    try {
      var j = await (await fetch(API_URL, { method: 'POST', body: JSON.stringify({ accion: 'actualizarConfiguracion', valores: {
        retiro_tienda: $('vRetiro').checked ? 'si' : 'no', pago_transferencia: $('vTransferencia').checked ? 'si' : 'no', pago_contraentrega: $('vContraentrega').checked ? 'si' : 'no', pago_tienda: $('vTienda').checked ? 'si' : 'no',
        envio_gratis_desde: $('vGratis').value, contraentrega_tope: Number($('vTopeCE').value) > 0 ? String(Math.round(Number($('vTopeCE').value) * 100) / 100) : '', cambios_dias: String(Math.min(90, dias)), cambios_envio: $('vCambiosEnvio').value, cambios_forma: $('vCambiosForma').value, cambios_revision: String(Math.min(10, Math.max(1, parseInt($('vCambiosRevision').value, 10) || 3))), cambios_empaque: $('vCambiosEmpaque').checked ? 'si' : 'no', cambios_excepciones: $('vCambiosEx').value.trim(), cambios_nota: $('vCambiosNota').value.trim(), cuentas_bancarias: ventas.cuentas.slice(), envio_zonas: ventas.zonas.map(function (z) { return { nombre: z.nombre, costo: z.costo, tiempo: z.tiempo }; }),
        envio_tipos: JSON.stringify(ventas.zonas.reduce(function (o, z) { if (String(z.nombre || '').trim()) o[String(z.nombre).trim().slice(0, 40)] = z.tipo === 'paqueteria' ? 'paqueteria' : 'local'; return o; }, {})), cupones: ventas.cupones.map(function (c) { return Object.assign({}, c, { codigo: String(c.codigo || '').toUpperCase() }); }) } }) })).json();
      if (j.ok && typeof configActual === 'object' && configActual) configActual.envio_tipos = JSON.stringify(ventas.zonas.reduce(function (o, z) { if (String(z.nombre || '').trim()) o[String(z.nombre).trim().slice(0, 40)] = z.tipo === 'paqueteria' ? 'paqueteria' : 'local'; return o; }, {}));
      mostrarMensaje(msg, j.ok ? 'Guardado ✓ Tus clientes ya ven estas opciones al finalizar la compra.' : (j.mensaje || 'No se pudo guardar.'), j.ok ? 'ok' : 'error');
      if (j.ok) cargarVentas();
    } catch (e) { mostrarMensaje(msg, 'No se pudo conectar. Revise su internet.', 'error'); }
    finally { btn.disabled = false; btn.textContent = 'Guardar pagos y envíos'; }
  };

  /* App instalable */
  if ('serviceWorker' in navigator && location.protocol === 'https:') { try { navigator.serviceWorker.register('sw.js').catch(function () {}); } catch (e) {} }
  document.addEventListener('DOMContentLoaded', function () { var d = $('seccionDashboard'); if (d && !d.classList.contains('oculto') && typeof usuarioActivo !== 'undefined' && usuarioActivo) pintarInicio(); });
})();
