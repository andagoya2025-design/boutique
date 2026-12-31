/* BOUTIQUE · «Llenar con las prendas de muestra» (2.3.0)
 * Carga en la hoja de ESTA tienda, por el panel (no a mano en la hoja), lo mismo que la vitrina Urbana Store:
 * categorías con foto, prendas con galería, colores, tallas, stock por talla y color, «combina con»,
 * portadas, looks, textos de la portada, barra de promoción, zonas de envío, formas de pago y el cupón URBANA10.
 * NO toca: WhatsApp, cuentas bancarias, usuarios ni pedidos. No duplica: si una prenda o categoría
 * con el mismo nombre ya existe, la deja como está. Solo el administrador (el Cloud lo exige para la configuración).
 * SOLO PARA EL DUEÑO DE IASYN: el botón NO aparece a los clientes que compran Boutique. Se enciende en un
 * celular o computadora abriendo el panel una vez con admin.html?llenar=1 (queda guardado en ese aparato) y se
 * apaga con admin.html?llenar=0. Freno: localStorage boutique_sin_llenar = '1'. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var freno = false; try { freno = localStorage.getItem('boutique_sin_llenar') === '1'; } catch (e) {}
  if (freno) return;
  try {
    var q = new URLSearchParams(location.search);
    if (q.has('llenar')) {
      if (q.get('llenar') === '1') localStorage.setItem('boutique_llenar', '1'); else localStorage.removeItem('boutique_llenar');
      q.delete('llenar'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
    }
  } catch (e) {}
  var activo = false; try { activo = localStorage.getItem('boutique_llenar') === '1'; } catch (e) {}
  window.BoutiqueLlenarActivo = activo;
  if (!activo) return;

  function abs(u) { if (!u) return ''; try { return new URL(u, location.href).href; } catch (e) { return ''; } }
  async function api(datos) {
    var r = await fetch(API_URL, { method: 'POST', body: JSON.stringify(datos) });
    var j = await r.json();
    if (j && j.sesion === false) throw new Error(j.mensaje || 'Su sesión terminó. Vuelva a ingresar.');
    return j;
  }
  async function leer(accion) { var j = await (await fetch(API_URL + '?accion=' + accion + '&fresco=' + Date.now())).json(); /* 2.11.0 · antes de quitar o llenar, siempre lo último de la hoja */ return j && j.ok ? j.data || [] : []; }
  function lista(v) { if (Array.isArray(v)) return v; try { var x = JSON.parse(v || '[]'); return Array.isArray(x) ? x : []; } catch (e) { return []; } }

  function tarjetaHTML() {
    return '<div class="llenar-caja" id="llenarCaja"><div class="llenar-txt"><b>Llena tu tienda con las prendas de muestra</b>' +
      '<span>Carga 10 prendas con fotos, 5 categorías, portadas, looks, zonas de envío y el cupón URBANA10, igual que Urbana Store. ' +
      'Después puedes editarlas o quitarlas. Tu WhatsApp, tus cuentas y tus pedidos no se tocan.</span></div>' +
      '<div class="llenar-botones"><button type="button" class="btn-secundario" data-llenar>Llenar con las prendas de muestra</button>' +
      '<button type="button" class="quitar-muestra" data-quitar-muestra>Quitar las prendas de muestra</button></div>' +
      '<div class="llenar-avance oculto" id="llenarAvance"><div class="llenar-barra"><i id="llenarBarra"></i></div><small id="llenarTexto">Preparando…</small></div></div>';
  }
  function poner() {
    var s = $('seccionMiTienda');
    if (s && !$('llenarCaja')) { var n = s.querySelector('.nota'); var d = document.createElement('div'); d.innerHTML = tarjetaHTML(); (n || s.firstChild).after(d.firstChild); }
  }
  function avance(p, t) {
    var a = $('llenarAvance'); if (a) a.classList.remove('oculto');
    if ($('llenarBarra')) $('llenarBarra').style.width = Math.round(p) + '%';
    if ($('llenarTexto')) $('llenarTexto').textContent = t + ' · ' + Math.round(p) + ' %';
  }

  var ocupado = false;
  async function llenar(boton) {
    if (ocupado) return;
    var ok = await UI.confirmar('¿Llenar esta tienda con las prendas de muestra?\n\nSe agregan 10 prendas, 5 categorías, portadas, looks, zonas de envío y el cupón URBANA10. El nombre pasa a «Urbana Store» (lo cambias en Datos de la tienda). Tu WhatsApp, tus cuentas y tus pedidos no se tocan. Tarda cerca de un minuto.', { si: 'Sí, llenar' });
    if (!ok) return;
    ocupado = true; document.querySelectorAll('[data-llenar]').forEach(function (b) { b.disabled = true; });
    if (location.hash !== '#seccionMiTienda' && typeof mostrarSeccion === 'function') { mostrarSeccion('seccionMiTienda'); poner(); }
    try {
      avance(2, 'Leyendo la muestra');
      var d = await (await fetch('muestra/urbana/datos.json?v=' + Date.now(), { cache: 'no-store' })).json();
      var conf = d.configuracion || {}, cats = d.categorias || [], prods = d.productos || [];
      var total = cats.length + prods.length * 2 + 1, hecho = 0;
      function paso(t) { hecho++; avance(4 + 92 * hecho / total, t); }

      var catsHoja = await leer('categoriasAdmin');
      for (var i = 0; i < cats.length; i++) {
        var c = cats[i];
        var ya = catsHoja.some(function (x) { return String(x.nombre).toLowerCase() === c.nombre.toLowerCase() && x.estado !== 'eliminado'; });
        if (!ya) { var jc = await api({ accion: 'guardarCategoria', nombre: c.nombre, descripcion: c.descripcion || '', estado: 'activo', orden: c.orden || i + 1, imagen_url: abs(c.imagen_url) }); if (!jc.ok) throw new Error(jc.mensaje || 'No se pudo crear la categoría ' + c.nombre); }
        paso('Categoría ' + (i + 1) + ' de ' + cats.length);
      }

      var prodHoja = await leer('productosAdmin'), mapa = {}, nuevos = [], actualizadas = 0;
      function datosProducto(p, combina) {
        var o = { nombre: p.nombre, categoria: p.categoria, marca: p.marca || '', subcategoria: p.subcategoria || '', submarca: p.submarca || '', genero: p.genero || '', descripcion: p.descripcion || '', estado: 'activo',
          destacado: p.destacado === 'si' ? 'si' : 'no', precio: p.precio, precio_oferta: p.precio_oferta === undefined ? '' : p.precio_oferta,
          stock: p.stock, color: p.color || '', talla: p.talla || '', imagen_principal_url: abs(p.imagen_principal_url),
          galeria: lista(p.galeria).map(abs), colores: lista(p.colores).map(function (x) { return { nombre: x.nombre, hex: x.hex, imagen: abs(x.imagen) }; }),
          stock_variantes: p.stock_variantes || {} };
        if (combina) o.combina = combina;
        return o;
      }
      for (var k = 0; k < prods.length; k++) {
        var p = prods[k];
        var existe = prodHoja.filter(function (x) { return String(x.nombre).toLowerCase() === p.nombre.toLowerCase() && x.estado !== 'eliminado'; })[0];
        if (existe) {
          mapa[p.id_producto] = existe.id_producto;
          /* 2.7.0 · prenda de muestra llenada antes: se le ponen marca, submarca y subcategoría sin tocar precio, stock ni fotos */
          var foto = String(existe.imagen_principal_url || '');
          if (cloud22() && /\/muestra\/urbana\//.test(foto) && (!existe.subcategoria || !existe.submarca || !existe.marca) && (p.subcategoria || p.submarca || p.marca)) {
            var ju = await api({ accion: 'actualizarProducto', id_producto: existe.id_producto, nombre: existe.nombre, categoria: existe.categoria, genero: existe.genero || '',
              descripcion: existe.descripcion || '', estado: existe.estado || 'activo', destacado: existe.destacado || 'no', precio: existe.precio, precio_oferta: existe.precio_oferta === undefined ? '' : existe.precio_oferta,
              stock: existe.stock, color: existe.color || '', talla: existe.talla || '', observacion: existe.observacion || '',
              marca: existe.marca || p.marca || '', submarca: existe.submarca || p.submarca || '', subcategoria: existe.subcategoria || p.subcategoria || '' });
            if (ju && ju.ok) actualizadas++;
          }
        }
        else {
          var jp = await api(Object.assign({ accion: 'guardarProducto' }, datosProducto(p)));
          if (!jp.ok) throw new Error(jp.mensaje || 'No se pudo guardar «' + p.nombre + '».');
          mapa[p.id_producto] = jp.id_producto; nuevos.push(p);
        }
        paso('Prenda ' + (k + 1) + ' de ' + prods.length);
      }
      function ids(l) { return lista(l).map(function (x) { return mapa[x]; }).filter(Boolean); }
      for (var m = 0; m < prods.length; m++) {
        var q = prods[m];
        if (nuevos.indexOf(q) > -1 && lista(q.combina).length && mapa[q.id_producto]) {
          await api(Object.assign({ accion: 'actualizarProducto', id_producto: mapa[q.id_producto] }, datosProducto(q, ids(q.combina))));
        }
        paso('Combinaciones ' + (m + 1) + ' de ' + prods.length);
      }

      var actual = {};
      try { var ja = await (await fetch(API_URL + '?accion=configuracionAdmin')).json(); if (ja && ja.ok) actual = ja.data || {}; } catch (e) {}
      var valores = {};
      ['nombre_tienda', 'slogan', 'mensaje_whatsapp', 'portada_titulo', 'portada_subtitulo', 'promesa_1', 'promesa_1_detalle', 'promesa_2', 'promesa_2_detalle',
        'promesa_3', 'promesa_3_detalle', 'sobre_titulo', 'sobre_texto', 'direccion', 'ciudad', 'horario', 'barra_promo', 'envio_gratis_desde',
        'retiro_tienda', 'pago_transferencia', 'pago_contraentrega', 'pago_tienda'].forEach(function (x) { if (conf[x] !== undefined) valores[x] = conf[x]; });
      valores.descripcion_google = 'Urbana Store · moda para hombre y mujer en Guayaquil.';
      ['logo_url', 'portada_url', 'imagen_compartir'].forEach(function (x) { if (conf[x]) valores[x] = abs(conf[x]); });
      /* Lo que la tienda ya tenía se respalda UNA vez (antes_muestra) para devolverlo al «Quitar»; listas: se suman, no se pisan. */
      if (!actual.antes_muestra) {
        var respaldo = {};
        Object.keys(valores).concat(['portadas', 'looks', 'envio_zonas']).forEach(function (x) { respaldo[x] = actual[x] === undefined ? '' : actual[x]; });
        valores.antes_muestra = JSON.stringify(respaldo);
      }
      var deMuestra = function (u) { return /\/muestra\/urbana\//.test(String(u || '')); };
      valores.portadas = lista(conf.portadas).map(function (x) { return Object.assign({}, x, { pc: abs(x.pc), cel: abs(x.cel) }); })
        .concat(lista(actual.portadas).filter(function (x) { return !deMuestra(x.pc) && !deMuestra(x.cel); })).slice(0, 5);
      valores.looks = lista(conf.looks).map(function (x) { return { id: x.id, titulo: x.titulo, imagen: abs(x.imagen), productos: ids(x.productos) }; })
        .concat(lista(actual.looks).filter(function (x) { return !deMuestra(x.imagen); })).slice(0, 12);
      var zonasMuestra = lista(conf.envio_zonas), nombresZ = zonasMuestra.map(function (z) { return String(z.nombre).toLowerCase(); });
      valores.envio_zonas = lista(actual.envio_zonas).filter(function (z) { return nombresZ.indexOf(String(z.nombre).toLowerCase()) < 0; }).concat(zonasMuestra);
      var codigosM = (d.cupones_muestra || []).map(function (x) { return String(x.codigo).toUpperCase(); });
      valores.cupones = lista(actual.cupones).filter(function (c) { return codigosM.indexOf(String(c.codigo).toUpperCase()) < 0; })
        .concat((d.cupones_muestra || []).map(function (x) { return { codigo: x.codigo, tipo: '%', valor: x.valor, minimo: 0, activo: true }; }));
      if (cloud22()) { valores.marcas = unirMarcas(lista(actual.marcas), lista(conf.marcas)); valores.subcategorias = unirSubs(lista(actual.subcategorias), lista(conf.subcategorias)); }
      var jcfg = await api({ accion: 'actualizarConfiguracion', valores: valores });
      if (!jcfg.ok) throw new Error(jcfg.mensaje || 'No se pudo guardar la portada y los looks.');
      paso('Portadas y looks');

      avance(100, 'Listo');
      if (typeof cargarProductosAdmin === 'function') cargarProductosAdmin();
      if (typeof cargarCategoriasAdmin === 'function') cargarCategoriasAdmin();
      if (typeof cargarCategorias === 'function') cargarCategorias();
      /* Los formularios abiertos se recargan: así «Guardar» no vuelve a poner lo de antes. */
      if (typeof window.cargarMiTienda === 'function') try { await window.cargarMiTienda(); } catch (e) {}
      if (typeof cargarConfiguracionAdmin === 'function') try { cargarConfiguracionAdmin(); } catch (e) {}
      if (window.Tienda && window.Tienda.aplicar) try { window.Tienda.aplicar(Object.assign({}, valores)); } catch (e) {}
      var nuevasTxt = nuevos.length ? nuevos.length + (nuevos.length === 1 ? ' prenda nueva' : ' prendas nuevas') : 'Las prendas ya estaban';
      if (actualizadas) nuevasTxt += ' (' + actualizadas + (actualizadas === 1 ? ' con marca y subcategoría al día' : ' con marcas y subcategorías al día') + ')';
      await UI.confirmar('Tu tienda ya está llena\n\n' + nuevasTxt + ', con categorías, portadas, looks, zonas de envío y el cupón URBANA10. Recuerda poner tu WhatsApp en Datos de la tienda y tus cuentas en Pagos y envíos.', { si: 'Ver mi tienda', no: 'Seguir en el panel' })
        .then(function (ver) { if (ver) window.open('index.html' + (window.BOUTIQUE_X ? '?x=' + encodeURIComponent(window.BOUTIQUE_X) : ''), '_blank', 'noopener'); });
    } catch (err) {
      avance(0, 'No se completó');
      await UI.confirmar('No se pudo terminar de llenar la tienda\n\n' + (err && err.message ? err.message : 'Revise su conexión.') + ' Lo que ya se cargó se queda; si vuelve a tocar el botón, sigue donde quedó sin repetir.', { si: 'Entendido', solo: true });
    } finally {
      ocupado = false; document.querySelectorAll('[data-llenar]').forEach(function (b) { b.disabled = false; });
    }
  }

  /* «Quitar las prendas de muestra»: SOLO lo que vino de la muestra (nombre de la muestra Y foto de /muestra/urbana/).
     Las prendas, fotos, categorías, portadas, looks, zonas y cupones que puso la tienda no se tocan.
     Las prendas van a la Papelera (se pueden restaurar). Lo que la tienda tenía antes de llenar vuelve (antes_muestra). */
  async function quitar() {
    if (ocupado) return;
    var ok = await UI.confirmar('¿Quitar las prendas de muestra?\n\nSe quitan solo las 10 prendas, categorías, portadas, looks, zonas y el cupón de la muestra. Lo que tú subiste se queda. Las prendas van a la Papelera, por si quieres recuperar alguna.', { si: 'Quitar la muestra', peligro: true });
    if (!ok) return;
    ocupado = true; document.querySelectorAll('[data-llenar],[data-quitar-muestra]').forEach(function (b) { b.disabled = true; });
    try {
      avance(2, 'Revisando');
      var d = await (await fetch('muestra/urbana/datos.json?v=' + Date.now(), { cache: 'no-store' })).json();
      var conf = d.configuracion || {}, deMuestra = function (u) { return /\/muestra\/urbana\//.test(String(u || '')); };
      var nombres = (d.productos || []).map(function (p) { return p.nombre.toLowerCase(); });
      var prods = await leer('productosAdmin'), cats = await leer('categoriasAdmin');
      var esMuestra = function (p) { return p.estado !== 'eliminado' && nombres.indexOf(String(p.nombre).toLowerCase()) > -1 && (deMuestra(p.imagen_principal_url) || lista(p.galeria).some(deMuestra)); };
      var quitar = prods.filter(esMuestra), quedan = prods.filter(function (p) { return p.estado !== 'eliminado' && !esMuestra(p); });
      var nombresCat = (d.categorias || []).map(function (c) { return c.nombre.toLowerCase(); });
      var catsQuitar = cats.filter(function (c) {
        return c.estado !== 'eliminado' && nombresCat.indexOf(String(c.nombre).toLowerCase()) > -1 && deMuestra(c.imagen_url) &&
          !quedan.some(function (p) { return String(p.categoria).toLowerCase() === String(c.nombre).toLowerCase(); });
      });
      var total = quitar.length + catsQuitar.length + 1, hecho = 0;
      function paso(t) { hecho++; avance(4 + 92 * hecho / total, t); }
      for (var i = 0; i < quitar.length; i++) { await api({ accion: 'cambiarEstadoProducto', id_producto: quitar[i].id_producto, estado: 'eliminado' }); paso('Prenda ' + (i + 1) + ' de ' + quitar.length); }
      for (var k = 0; k < catsQuitar.length; k++) { await api({ accion: 'cambiarEstadoCategoria', id_categoria: catsQuitar[k].id_categoria, estado: 'eliminado' }); paso('Categoría ' + (k + 1) + ' de ' + catsQuitar.length); }
      var actual = {}; var ja = await (await fetch(API_URL + '?accion=configuracionAdmin')).json(); if (ja && ja.ok) actual = ja.data || {};
      var antes = {}; try { antes = JSON.parse(actual.antes_muestra || '{}') || {}; } catch (e) {}
      var valores = {};
      Object.keys(conf).forEach(function (x) {
        if (['portadas', 'looks', 'envio_zonas', 'cuentas_bancarias', 'whatsapp', 'version', 'marcas', 'subcategorias'].indexOf(x) > -1) return;
        var v = actual[x];
        if (x in antes) { if (String(v) === String(conf[x]) || deMuestra(v)) valores[x] = antes[x]; }
        else if (v !== undefined && (String(v) === String(conf[x]) || deMuestra(v))) valores[x] = '';
      });
      if (actual.descripcion_google === 'Urbana Store · moda para hombre y mujer en Guayaquil.') valores.descripcion_google = 'descripcion_google' in antes ? antes.descripcion_google : '';
      valores.portadas = lista(actual.portadas).filter(function (x) { return !deMuestra(x.pc) && !deMuestra(x.cel); });
      valores.looks = lista(actual.looks).filter(function (x) { return !deMuestra(x.imagen); });
      var zm = lista(conf.envio_zonas).map(function (z) { return String(z.nombre).toLowerCase() + '|' + z.costo; });
      valores.envio_zonas = lista(actual.envio_zonas).filter(function (z) { return zm.indexOf(String(z.nombre).toLowerCase() + '|' + z.costo) < 0; });
      var cm = (d.cupones_muestra || []).map(function (x) { return String(x.codigo).toUpperCase(); });
      valores.cupones = lista(actual.cupones).filter(function (c) { return cm.indexOf(String(c.codigo).toUpperCase()) < 0; });
      valores.antes_muestra = '';
      if (cloud22()) { valores.marcas = restarMarcas(lista(actual.marcas), lista(conf.marcas)); valores.subcategorias = restarSubs(lista(actual.subcategorias), lista(conf.subcategorias)); }
      var jc = await api({ accion: 'actualizarConfiguracion', valores: valores });
      if (!jc.ok) throw new Error(jc.mensaje || 'No se pudo limpiar la portada y los looks.');
      paso('Portadas y looks');
      avance(100, 'Listo');
      if (typeof cargarProductosAdmin === 'function') cargarProductosAdmin();
      if (typeof cargarCategoriasAdmin === 'function') cargarCategoriasAdmin();
      if (typeof cargarCategorias === 'function') cargarCategorias();
      if (typeof window.cargarMiTienda === 'function') try { await window.cargarMiTienda(); } catch (e) {}
      if (typeof cargarConfiguracionAdmin === 'function') try { cargarConfiguracionAdmin(); } catch (e) {}
      try { var jn = await (await fetch(API_URL + '?accion=configuracion')).json(); if (jn && jn.ok && window.Tienda && window.Tienda.aplicar) window.Tienda.aplicar(jn.data || {}); } catch (e) {}
      await UI.confirmar('Listo, la muestra se quitó\n\n' + quitar.length + (quitar.length === 1 ? ' prenda' : ' prendas') + ' a la Papelera y ' + catsQuitar.length + (catsQuitar.length === 1 ? ' categoría' : ' categorías') + ' quitadas. Lo que subiste tú sigue igual.', { si: 'Entendido', solo: true });
    } catch (err) {
      avance(0, 'No se completó');
      await UI.confirmar('No se pudo terminar de quitar la muestra\n\n' + (err && err.message ? err.message : 'Revise su conexión.') + ' Puede volver a tocar el botón: sigue donde quedó.', { si: 'Entendido', solo: true });
    } finally {
      ocupado = false; document.querySelectorAll('[data-llenar],[data-quitar-muestra]').forEach(function (b) { b.disabled = false; });
    }
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-llenar]'); if (b) { e.preventDefault(); llenar(b); return; }
    if (e.target.closest('[data-quitar-muestra]')) { e.preventDefault(); quitar(); }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', poner); else poner();
  window.BoutiqueLlenar = { llenar: llenar, quitar: quitar };

  /* 2.7.0 · marcas y subcategorías de la muestra: se suman a las de la tienda y al quitar se restan solo las de la muestra */
  function cloud22() { var P = window.__panel; return !P || P.versionMayorIgual(P.cloud(), '2.2.0'); }
  function low(v) { return String(v == null ? '' : v).trim().toLowerCase(); }
  function sumar(a, b) { var r = (a || []).slice(); (b || []).forEach(function (x) { if (!r.some(function (y) { return low(y) === low(x); })) r.push(x); }); return r; }
  function unirMarcas(act, mu) { var r = act.map(function (m) { return { nombre: m.nombre, submarcas: lista(m.submarcas) }; });
    mu.forEach(function (m) { var e = r.filter(function (x) { return low(x.nombre) === low(m.nombre); })[0]; if (e) e.submarcas = sumar(e.submarcas, lista(m.submarcas)); else r.push({ nombre: m.nombre, submarcas: lista(m.submarcas) }); });
    return JSON.stringify(r); }
  function unirSubs(act, mu) { var r = act.map(function (s) { return { categoria: s.categoria, subs: lista(s.subs) }; });
    mu.forEach(function (s) { var e = r.filter(function (x) { return low(x.categoria) === low(s.categoria); })[0]; if (e) e.subs = sumar(e.subs, lista(s.subs)); else r.push({ categoria: s.categoria, subs: lista(s.subs) }); });
    return JSON.stringify(r); }
  function restar(a, b) { return lista(a).filter(function (x) { return !lista(b).some(function (y) { return low(y) === low(x); }); }); }
  function restarMarcas(act, mu) { return JSON.stringify(act.map(function (m) { var e = mu.filter(function (x) { return low(x.nombre) === low(m.nombre); })[0];
      if (!e) return m; var q = restar(m.submarcas, e.submarcas); return q.length ? { nombre: m.nombre, submarcas: q } : null; }).filter(Boolean)); }
  function restarSubs(act, mu) { return JSON.stringify(act.map(function (s) { var e = mu.filter(function (x) { return low(x.categoria) === low(s.categoria); })[0];
      if (!e) return s; var q = restar(s.subs, e.subs); return q.length ? { categoria: s.categoria, subs: q } : null; }).filter(Boolean)); }
})();
