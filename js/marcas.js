/* BOUTIQUE 2.6.1 · Marcas, submarcas y subcategorías (panel)
   - Sección «Marcas y subcategorías» (solo administrador).
   - En el formulario de prenda: subcategoría (según categoría), marca de la lista y submarca.
   Necesita Cloud 2.2.0 para guardar. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var marcas = [], subcats = [], categorias = [], cargado = false;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function lista(v) { if (Array.isArray(v)) return v; try { var x = JSON.parse(v || '[]'); return Array.isArray(x) ? x : []; } catch (e) { return []; } }
  function txt(v) { return String(v == null ? '' : v).trim(); }
  function cloudOk() { var P = window.__panel; return !P || P.versionMayorIgual(P.cloud(), '2.2.0'); }
  function api() { return typeof API_URL !== 'undefined' ? API_URL : ''; }
  function msg(el, t, tipo) { if (!el) return; if (typeof mostrarMensaje === 'function') mostrarMensaje(el.id, t, tipo); else el.textContent = t; }
  function normal(c) {
    marcas = lista(c.marcas).map(function (m) { return { nombre: txt(m && m.nombre), submarcas: lista(m && m.submarcas).map(txt).filter(Boolean) }; }).filter(function (m) { return m.nombre; });
    subcats = lista(c.subcategorias).map(function (s) { return { categoria: txt(s && s.categoria), subs: lista(s && s.subs).map(txt).filter(Boolean) }; }).filter(function (s) { return s.categoria; });
  }
  async function traerConfig() {
    var P = window.__panel, adm = P && P.versionMayorIgual(P.cloud(), '2.1.0');
    var j = await (await fetch(api() + '?accion=' + (adm ? 'configuracionAdmin' : 'configuracion'))).json();
    normal((j && j.data) || {}); cargado = true;
  }
  async function traerCategorias() {
    try { var j = await (await fetch(api() + '?accion=categorias')).json(); categorias = (j.data || []).map(function (c) { return txt(c.nombre); }).filter(Boolean); } catch (e) {}
  }
  function subsDe(cat) { var s = subcats.filter(function (x) { return x.categoria === cat; })[0]; return s ? s.subs : []; }

  /* ---------- Sección del panel ---------- */
  async function cargar() {
    $('avisoMarcas').innerHTML = cloudOk() ? '' : '<div class="aviso-script">Para guardar marcas y subcategorías, actualice el Cloud a la versión 2.2.0.</div>';
    $('mLista').innerHTML = '<p class="m-vacio">Cargando…</p>';
    try { await Promise.all([traerConfig(), traerCategorias()]); await deMuestra(); pintar(); }
    catch (e) { $('mLista').innerHTML = '<div class="aviso-script">No se pudo conectar.</div>'; }
  }
  function pintar() {
    $('mLista').innerHTML = marcas.length ? marcas.map(function (m, i) {
      return '<div class="m-marca"><div class="m-fila"><input type="text" maxlength="40" value="' + esc(m.nombre) + '" data-mn="' + i + '" aria-label="Nombre de la marca">' +
        '<button type="button" class="m-icono" data-msube="' + i + '" aria-label="Subir"' + (i ? '' : ' disabled') + '>↑</button>' +
        '<button type="button" class="m-icono m-quitar" data-mq="' + i + '" aria-label="Quitar ' + esc(m.nombre) + '">✕</button></div>' +
        '<div class="m-subs">' + m.submarcas.map(function (s, k) { return '<span class="m-chip">' + esc(s) + '<button type="button" data-msq="' + i + ':' + k + '" aria-label="Quitar ' + esc(s) + '">✕</button></span>'; }).join('') +
        '<input type="text" class="m-add" maxlength="30" placeholder="+ submarca" data-msa="' + i + '" aria-label="Nueva submarca de ' + esc(m.nombre) + '"></div></div>';
    }).join('') : '<p class="m-vacio">Aún no tienes marcas. Escribe la primera abajo, o tócale «Traer de mis prendas».</p>';
    var cats = categorias.slice(); subcats.forEach(function (s) { if (cats.indexOf(s.categoria) < 0) cats.push(s.categoria); });
    $('sLista').innerHTML = cats.length ? cats.map(function (c) {
      return '<div class="m-marca"><div class="m-cat">' + esc(c) + '</div><div class="m-subs">' + subsDe(c).map(function (s, k) { return '<span class="m-chip">' + esc(s) + '<button type="button" data-ssq="' + esc(c) + '|' + k + '" aria-label="Quitar ' + esc(s) + '">✕</button></span>'; }).join('') +
        '<input type="text" class="m-add" maxlength="30" placeholder="+ subcategoría" data-ssa="' + esc(c) + '" aria-label="Nueva subcategoría de ' + esc(c) + '"></div></div>';
    }).join('') : '<p class="m-vacio">Primero crea tus categorías en «Categorías».</p>';
  }
  /* 2.6.1 · Tienda llenada con la muestra y sin marcas guardadas: se proponen las marcas de ejemplo de la muestra */
  async function deMuestra() {
    if (marcas.length || subcats.length) return;
    var prods = (typeof productosAdminGlobal !== 'undefined' ? productosAdminGlobal : []) || [];
    if (!prods.length && typeof API_URL !== 'undefined') { try { var jp = await (await fetch(api() + '?accion=productosAdmin')).json(); prods = (jp && jp.data) || []; } catch (e) {} }
    if (!prods.some(function (p) { return /\/muestra\/urbana\//.test(String(p.imagen_principal_url || '')); })) return;
    try {
      var m = await (await fetch('muestra/urbana/datos.json?v=' + Date.now(), { cache: 'no-store' })).json();
      normal({ marcas: (m.configuracion || {}).marcas, subcategorias: (m.configuracion || {}).subcategorias });
      msg($('mensajeMarcas'), 'Estas son las marcas de ejemplo de la muestra. Cámbielas por las suyas y toque Guardar.', 'ok');
    } catch (e) {}
  }
  function agregarMarca() {
    var n = txt($('mNueva').value); if (!n) { $('mNueva').focus(); return; }
    if (marcas.some(function (m) { return m.nombre.toLowerCase() === n.toLowerCase(); })) { msg($('mensajeMarcas'), 'Esa marca ya está.', 'error'); return; }
    if (marcas.length >= 60) { msg($('mensajeMarcas'), 'Máximo 60 marcas.', 'error'); return; }
    marcas.push({ nombre: n, submarcas: [] }); $('mNueva').value = ''; pintar();
  }
  function agregarSub(arr, v, max) { v = txt(v); if (!v || arr.length >= max) return false; if (arr.some(function (x) { return x.toLowerCase() === v.toLowerCase(); })) return false; arr.push(v); return true; }
  function addDesde(el) {
    if (el.hasAttribute('data-msa')) { var m = marcas[+el.getAttribute('data-msa')]; if (m && agregarSub(m.submarcas, el.value, 20)) { pintar(); var x = document.querySelector('[data-msa="' + marcas.indexOf(m) + '"]'); x && x.focus(); } else el.value = ''; }
    if (el.hasAttribute('data-ssa')) { var c = el.getAttribute('data-ssa'), s = subcats.filter(function (q) { return q.categoria === c; })[0]; if (!s) { s = { categoria: c, subs: [] }; subcats.push(s); }
      if (agregarSub(s.subs, el.value, 40)) { pintar(); var y = document.querySelector('[data-ssa="' + c.replace(/"/g, '\\"') + '"]'); y && y.focus(); } else el.value = ''; }
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return; var el = e.target;
    if (el.id === 'mNueva') { e.preventDefault(); agregarMarca(); }
    else if (el.matches && el.matches('.m-add')) { e.preventDefault(); addDesde(el); }
  });
  document.addEventListener('change', function (e) { var el = e.target; if (el.matches && el.matches('.m-add') && txt(el.value)) addDesde(el); });
  document.addEventListener('input', function (e) { var el = e.target; if (el.hasAttribute && el.hasAttribute('data-mn')) { var m = marcas[+el.getAttribute('data-mn')]; if (m) m.nombre = el.value; } });
  document.addEventListener('click', async function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.id === 'mAgregar') return agregarMarca();
    if (b.id === 'mTraer') return traerDePrendas();
    if (b.id === 'btnGuardarMarcas') return guardar();
    if (b.hasAttribute('data-mq')) { var i = +b.getAttribute('data-mq'), m = marcas[i];
      var ok = window.UI ? await UI.confirmar('¿Quitar la marca «' + m.nombre + '» de la lista? Las prendas que ya la tienen no cambian.', { si: 'Quitar', peligro: true }) : true;
      if (ok) { marcas.splice(i, 1); pintar(); } return; }
    if (b.hasAttribute('data-msube')) { var j = +b.getAttribute('data-msube'); if (j > 0) { var t = marcas[j]; marcas[j] = marcas[j - 1]; marcas[j - 1] = t; pintar(); } return; }
    if (b.hasAttribute('data-msq')) { var p = b.getAttribute('data-msq').split(':'); marcas[+p[0]].submarcas.splice(+p[1], 1); pintar(); return; }
    if (b.hasAttribute('data-ssq')) { var q = b.getAttribute('data-ssq'), k = q.lastIndexOf('|'), c = q.slice(0, k), s = subcats.filter(function (x) { return x.categoria === c; })[0]; if (s) s.subs.splice(+q.slice(k + 1), 1); pintar(); return; }
  });
  function traerDePrendas() {
    var prods = (typeof productosAdminGlobal !== 'undefined' ? productosAdminGlobal : []) || [], n = 0;
    prods.forEach(function (p) {
      var mn = txt(p.marca); if (!mn) return;
      var m = marcas.filter(function (x) { return x.nombre.toLowerCase() === mn.toLowerCase(); })[0];
      if (!m && marcas.length < 60) { m = { nombre: mn, submarcas: [] }; marcas.push(m); n++; }
      if (m && txt(p.submarca) && agregarSub(m.submarcas, p.submarca, 20)) n++;
      var sc = txt(p.subcategoria), ct = txt(p.categoria);
      if (sc && ct) { var s = subcats.filter(function (x) { return x.categoria === ct; })[0]; if (!s) { s = { categoria: ct, subs: [] }; subcats.push(s); } if (agregarSub(s.subs, sc, 40)) n++; }
    });
    pintar(); msg($('mensajeMarcas'), n ? 'Se agregaron ' + n + (n === 1 ? ' nombre' : ' nombres') + ' de tus prendas. Revisa y toca Guardar.' : 'Tus prendas no tienen marcas nuevas.', n ? 'ok' : 'error');
  }
  async function guardar() {
    var el = $('mensajeMarcas');
    if (!cloudOk()) { msg(el, 'Primero actualice el Cloud a la versión 2.2.0.', 'error'); return; }
    var limpio = marcas.map(function (m) { return { nombre: txt(m.nombre), submarcas: m.submarcas }; }).filter(function (m) { return m.nombre; });
    var btn = $('btnGuardarMarcas'); btn.disabled = true; btn.textContent = 'Guardando…';
    try {
      var j = await (await fetch(api(), { method: 'POST', body: JSON.stringify({ accion: 'actualizarConfiguracion', valores: {
        marcas: JSON.stringify(limpio), subcategorias: JSON.stringify(subcats.filter(function (s) { return s.subs.length; })) } }) })).json();
      msg(el, j.ok ? 'Guardado ✓ Tu catálogo ya muestra estas marcas y subcategorías.' : (j.mensaje || 'No se pudo guardar.'), j.ok ? 'ok' : 'error');
      if (j.ok) { marcas = limpio; pintar(); }
    } catch (e) { msg(el, 'No se pudo conectar. Revise su internet.', 'error'); }
    finally { btn.disabled = false; btn.textContent = 'Guardar marcas y subcategorías'; }
  }

  /* ---------- Formulario de prenda ---------- */
  var pendiente = null;
  function opts(arr, vacio, actual) {
    var a = arr.slice(); if (actual && a.indexOf(actual) < 0) a.push(actual);
    return '<option value="">' + vacio + '</option>' + a.map(function (v) { return '<option value="' + esc(v) + '"' + (v === actual ? ' selected' : '') + '>' + esc(v) + '</option>'; }).join('');
  }
  function formSub(actual) {
    var cat = txt(($('categoria') || {}).value), subs = subsDe(cat), caja = $('cajaSubcat'); if (!caja) return;
    caja.classList.toggle('oculto', !subs.length && !actual);
    $('subcategoria').innerHTML = opts(subs, 'Sin subcategoría', actual || '');
  }
  function formMarca(marca, sub) {
    var sel = $('marcaSel'), inp = $('marca'); if (!sel || !inp) return;
    var hay = marcas.length > 0;
    sel.classList.toggle('oculto', !hay); inp.classList.toggle('oculto', hay);
    if (hay) {
      var nombres = marcas.map(function (m) { return m.nombre; });
      sel.innerHTML = opts(nombres, 'Sin marca', marca || '');
      inp.value = sel.value;
    }
    var m = marcas.filter(function (x) { return x.nombre === txt(inp.value); })[0], subs = m ? m.submarcas : [];
    $('cajaSubmarca').classList.toggle('oculto', !subs.length && !sub);
    $('submarca').innerHTML = opts(subs, 'Sin submarca', sub || '');
  }
  window.marcasLlenarForm = function (p) {
    p = p || {};
    pendiente = { sub: txt(p.subcategoria), marca: txt(p.marca), submarca: txt(p.submarca) };
    var hacer = function () { formSub(pendiente.sub); formMarca(pendiente.marca, pendiente.submarca); };
    if (cargado) hacer(); else traerConfig().then(hacer).catch(hacer);
  };
  document.addEventListener('change', function (e) {
    var id = e.target.id;
    if (id === 'categoria') formSub('');
    if (id === 'marcaSel') { $('marca').value = e.target.value; formMarca(e.target.value, ''); }
  });

  /* Abrir sección */
  var abrirAntes = window.panelAbrir;
  window.panelAbrir = function (id) {
    if (abrirAntes) abrirAntes(id);
    if (id === 'seccionMarcas') cargar();
    if (id === 'seccionCrear') { var ref = function () { formSub(txt(($('subcategoria') || {}).value)); formMarca(txt(($('marca') || {}).value), txt(($('submarca') || {}).value)); };
      if (cargado) ref(); else traerConfig().then(ref).catch(function () {}); }
  };
  window.__marcas = { cargar: cargar, estado: function () { return { marcas: marcas, subcats: subcats }; } };
})();
