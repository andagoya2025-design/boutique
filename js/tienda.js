/* BOUTIQUE · tienda.js 1.3.0 · lo que comparten inicio, catálogo y privacidad.
 * - Todo lo que viene de la hoja se escapa (nadie puede meter código en la tienda).
 * - Todo sale de Configuración: nombre, logo, colores, portada, redes, dirección, mapa, horario, promesas.
 * - Una sola consulta al servidor (catalogoCompleto) + lo último visto guardado para mostrar al instante.
 * - Versión a la vista y actualización automática (version.json).
 * Freno: localStorage boutique_sin_cache = '1' (siempre pide al servidor). */
(function (g) {
  'use strict';
  var VERSION = '2.14.0';
  var X = g.BOUTIQUE_X || '';
  /* 1.3.1 · Tienda de muestra fija (?muestra=urbana): datos y fotos dentro de la página, sin hoja ni panel. */
  var MUESTRA = '';
  try { MUESTRA = (new URLSearchParams(location.search).get('muestra') || '').toLowerCase(); } catch (e) {}
  if (g.BOUTIQUE_SITIO || !/^[a-z0-9-]{2,30}$/.test(MUESTRA)) MUESTRA = ''; /* 2.14.0 · en la dirección de un cliente, solo su tienda */
  var TIENDA_ID = MUESTRA ? 'muestra_' + MUESTRA : (g.BOUTIQUE_HOJA || X || 'original');
  var LLAVE = 'boutique_cat_' + TIENDA_ID;

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function leerLS(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function guardarLS(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  var ICONOS = {
    wa: '<path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.2-.2-.5-.3z" fill="currentColor"/>',
    ig: '<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor"/>',
    fb: '<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v2H8v4h2v8h4v-8h3l1-4h-4V8z" fill="currentColor"/>',
    tt: '<path d="M16 3c.4 2.3 1.8 3.7 4 4v3.4a7.6 7.6 0 0 1-4-1.2V15a6 6 0 1 1-6-6v3.5a2.5 2.5 0 1 0 2.5 2.5V3z" fill="currentColor"/>',
    correo: '<rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 7l9 6 9-6" fill="none" stroke="currentColor" stroke-width="2"/>',
    pin: '<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="10" r="2.5" fill="currentColor"/>',
    reloj: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    lupa: '<circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    estrella: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.1 1.2 6L12 16.5 6.6 19.4l1.2-6L3.3 9.3l6.1-.7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    bolsa: '<path d="M6 8h12l-1 12H7L6 8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 8V6a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="2"/>',
    corazon: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    cerrar: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    regla: '<path d="M3 15l12-12 6 6-12 12z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8 10l2 2M11 7l2 2M5 13l2 2" stroke="currentColor" stroke-width="2"/>',
    camion: '<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="7" cy="17.5" r="1.8" fill="currentColor"/><circle cx="17" cy="17.5" r="1.8" fill="currentColor"/>',
    compartir: '<path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    flecha: '<path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  function ico(n) { return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + (ICONOS[n] || '') + '</svg>'; }

  function imagen(url, ancho) {
    var t = String(url || '').trim(); if (!t) return '';
    var id = '';
    if (t.indexOf('/file/d/') > -1) id = t.split('/file/d/')[1].split('/')[0];
    else if (/drive\.google\.com/.test(t) && t.indexOf('id=') > -1) id = t.split('id=')[1].split('&')[0];
    if (id) return 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w' + (ancho || 800);
    if (/^muestra\/[a-z0-9-]+\/[\w.-]+\.(jpg|png|webp)$/i.test(t)) return t;
    return /^(https:|data:image\/)/.test(t) ? t : '';
  }
  function numero(v) { var n = Number(String(v == null ? '' : v).replace(',', '.')); return isNaN(n) ? 0 : n; }
  function dinero(v) { return '$' + numero(v).toFixed(2); }
  function telefono(n) { var d = String(n || '').replace(/\D/g, ''); if (/^0\d{9}$/.test(d)) d = '593' + d.slice(1); return d; }
  function wa(num, texto) { var d = telefono(num); return d ? 'https://wa.me/' + d + '?text=' + encodeURIComponent(texto || '') : ''; }
  function hex(c, porDefecto) { return /^#[0-9a-f]{6}$/i.test(String(c || '').trim()) ? String(c).trim() : porDefecto; }
  function web(u) { var t = String(u || '').trim(); if (!t) return ''; if (/^https:\/\//i.test(t)) return t; if (/^[\w.-]+\.[a-z]{2,}/i.test(t)) return 'https://' + t; return ''; }
  function red(tipo, valor) {
    var v = String(valor || '').trim().replace(/^@/, ''); if (!v) return '';
    if (/^https?:\/\//i.test(v)) return web(v.replace(/^http:/i, 'https:'));
    if (tipo === 'instagram') return 'https://instagram.com/' + encodeURIComponent(v);
    if (tipo === 'facebook') return 'https://facebook.com/' + encodeURIComponent(v);
    if (tipo === 'tiktok') return 'https://www.tiktok.com/@' + encodeURIComponent(v);
    return '';
  }
  function conX(h) {
    if (MUESTRA) return h + (h.indexOf('?') > -1 ? '&' : '?') + 'muestra=' + encodeURIComponent(MUESTRA);
    var P = g.BOUTIQUE_PARAM || (X ? 'x=' + encodeURIComponent(X) : '');
    return P ? h + (h.indexOf('?') > -1 ? '&' : '?') + P : h;
  }

  /* ---------- Datos: una consulta + lo último visto ---------- */
  function listaJ(v) { if (Array.isArray(v)) return v; var t = String(v == null ? '' : v).trim(); if (!t) return []; if (t.charAt(0) === '[') { try { var a = JSON.parse(t); return Array.isArray(a) ? a : []; } catch (e) { return []; } } return t.split('|'); }
  function normalizar(d) {
    if (!d) return d;
    var c = d.configuracion || {};
    ['portadas', 'looks'].forEach(function (k) { if (c[k] !== undefined) c[k] = listaJ(c[k]); });
    (d.productos || []).forEach(function (p) { ['galeria', 'colores', 'combina'].forEach(function (k) { if (p[k] !== undefined) p[k] = listaJ(p[k]); }); });
    return d;
  }
  /* 2.7.0 · Las prendas de muestra cargadas en una hoja se mantienen al día solas con la muestra de GitHub:
     si les falta marca, submarca o subcategoría, se completan al mostrarlas (no se escribe en la hoja). */
  var VIEJA_BARRA = 'Envíos a todo el país · Cambios de talla en 7 días';
  function completarMuestra(d, listo) {
    var prods = (d && d.productos) || [], conf = (d && (d.configuracion || d.config)) || {};
    var deMuestra = prods.filter(function (p) { return /\/muestra\/urbana\//.test(String(p.imagen_principal_url || '')); });
    var falta = deMuestra.some(function (p) { return !p.marca || !p.submarca || !p.subcategoria; });
    if (!falta && conf.barra_promo !== VIEJA_BARRA) return listo(d);
    fetch('muestra/urbana/datos.json?v=' + VERSION).then(function (r) { return r.json(); }).then(function (m) {
      var porNombre = {}; (m.productos || []).forEach(function (x) { porNombre[String(x.nombre).toLowerCase()] = x; });
      deMuestra.forEach(function (p) { var x = porNombre[String(p.nombre || '').toLowerCase()]; if (!x) return;
        ['marca', 'submarca', 'subcategoria'].forEach(function (k) { if (!p[k] && x[k]) p[k] = x[k]; }); });
      var mc = m.configuracion || {};
      if (!conf.marcas || conf.marcas === '[]') conf.marcas = mc.marcas;
      if (!conf.subcategorias || conf.subcategorias === '[]') conf.subcategorias = mc.subcategorias;
      if (conf.barra_promo === VIEJA_BARRA && mc.barra_promo) conf.barra_promo = mc.barra_promo;
      listo(d);
    }).catch(function () { listo(d); });
  }
  function cargar(cb0) {
    var cb = function (d, c) { if (!d || MUESTRA) return cb0(normalizar(d), c); completarMuestra(d, function (d2) { cb0(normalizar(d2), c); }); };
    if (MUESTRA) {
      fetch('muestra/' + MUESTRA + '/datos.json?v=' + VERSION).then(function (r) { return r.json(); })
        .then(function (j) { cb(j && j.configuracion ? j : null, false); }).catch(function () { cb(null, false); });
      return;
    }
    var guardado = localStorage.getItem('boutique_sin_cache') === '1' ? null : leerLS(LLAVE);
    if (guardado && guardado.data) cb(guardado.data, true);
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    var t = setTimeout(function () { if (ctrl) ctrl.abort(); }, 25000);
    fetch(g.BOUTIQUE_API + '?accion=catalogoCompleto', ctrl ? { signal: ctrl.signal } : undefined)
      .then(function (r) { return r.json(); })
      .then(function (j) {
        clearTimeout(t);
        if (!j || !j.ok || !j.data) throw new Error((j && j.mensaje) || 'sin datos');
        guardarLS(LLAVE, { data: j.data, cuando: Date.now() });
        cb(j.data, false);
      })
      .catch(function () { clearTimeout(t); if (!guardado) cb(null, false); });
  }

  /* ---------- Aplicar Configuración ---------- */
  function aplicar(conf) {
    conf = conf || {}; CONF = conf;
    var barra = $('.barra-promo');
    if (conf.barra_promo && !barra && $('.barra')) { barra = document.createElement('div'); barra.className = 'barra-promo'; document.body.insertBefore(barra, document.body.firstChild); }
    if (barra) { barra.textContent = conf.barra_promo || ''; barra.classList.toggle('oculto', !conf.barra_promo); }
    var nombre = String(conf.nombre_tienda || '').trim() || 'Boutique';
    guardarLS('boutique_nombre_' + TIENDA_ID, { nombre: nombre, logo: conf.logo_url || '' });
    var raiz = document.documentElement.style;
    raiz.setProperty('--oro', hex(conf.color_principal, '#c9a227'));
    var principal = hex(conf.color_principal, '#c9a227');
    raiz.setProperty('--oro2', principal.toLowerCase() === '#c9a227' ? '#e6c766' : principal);
    raiz.setProperty('--fondo', hex(conf.color_fondo, '#111214'));
    raiz.setProperty('--acento', hex(conf.color_acento, '#b8925a'));
    $$('[data-t="nombre"]').forEach(function (e) { e.textContent = nombre; });
    $$('[data-t="slogan"]').forEach(function (e) { e.textContent = conf.slogan || ''; e.classList.toggle('oculto', !conf.slogan); });
    pintarLogo(nombre, conf.logo_url);
    var titulo = document.body.getAttribute('data-titulo') || '';
    document.title = titulo ? titulo + ' · ' + nombre : nombre + (conf.slogan ? ' · ' + conf.slogan : '');
    meta('description', conf.descripcion_google || conf.slogan || nombre);
    meta('og:title', nombre, true); meta('og:description', conf.descripcion_google || conf.slogan || '', true);
    var foto = imagen(conf.imagen_compartir || conf.portada_url || conf.logo_url, 1200); if (foto) meta('og:image', foto, true);
    var mensaje = conf.mensaje_whatsapp || ('Hola, vengo de la página de ' + nombre + '.');
    $$('[data-wa]').forEach(function (a) {
      var l = wa(conf.whatsapp, mensaje);
      if (l) { a.href = l; a.classList.remove('oculto'); }
      else if (MUESTRA) { a.href = '#'; a.setAttribute('data-muestra-wa', ''); a.removeAttribute('target'); a.classList.remove('oculto'); }
      else a.classList.add('oculto');
    });
    if (MUESTRA) $$('a[data-x="admin.html"]').forEach(function (a) { var d = a.closest('div'); (d || a).classList.add('oculto'); });
    var redes = [['instagram', 'ig', 'Instagram'], ['facebook', 'fb', 'Facebook'], ['tiktok', 'tt', 'TikTok']].map(function (r) {
      var l = red(r[0], conf[r[0]]); return l ? '<a class="red" href="' + esc(l) + '" target="_blank" rel="noopener" aria-label="' + r[2] + '">' + ico(r[1]) + '</a>' : '';
    }).join('');
    if (conf.correo && /@/.test(conf.correo)) redes += '<a class="red" href="mailto:' + esc(conf.correo) + '" aria-label="Correo">' + ico('correo') + '</a>';
    $$('[data-redes]').forEach(function (e) { e.innerHTML = redes; e.classList.toggle('oculto', !redes); });
    $$('[data-t="anio"]').forEach(function (e) { e.textContent = new Date().getFullYear(); });
    var s = sri();
    $$('.pie-bajo').forEach(function (b) {
      var e = b.querySelector('.pie-sri');
      if (!s) { if (e) e.remove(); return; }
      if (!e) { e = document.createElement('span'); e.className = 'pie-sri'; b.insertBefore(e, b.lastElementChild); }
      e.textContent = [s.ruc ? 'RUC ' + s.ruc : '', s.leyenda].filter(Boolean).join(' · ');
      if (!e.textContent) e.remove();
    });
    $$('[data-t="version"]').forEach(function (e) { e.textContent = (MUESTRA ? 'Tienda de muestra · ' : '') + 'Versión ' + VERSION; });
    $$('a[data-x]').forEach(function (a) { a.href = conX(a.getAttribute('data-x')); });
  }
  function pintarLogo(nombre, logo) {
    var u = imagen(logo, 200);
    $$('.marca-logo').forEach(function (e) {
      e.innerHTML = u ? '<img src="' + esc(u) + '" alt="' + esc(nombre) + '">' : esc(nombre.charAt(0).toUpperCase());
    });
  }
  function meta(nombre, valor, og) {
    if (!valor) return;
    var sel = og ? 'meta[property="' + nombre + '"]' : 'meta[name="' + nombre + '"]', m = $(sel);
    if (!m) { m = document.createElement('meta'); m.setAttribute(og ? 'property' : 'name', nombre); document.head.appendChild(m); }
    m.setAttribute('content', valor);
  }
  /* Nombre y logo sin parpadeo: lo último conocido se pinta antes de que llegue el servidor. */
  function nombreRapido() {
    var u = leerLS('boutique_nombre_' + TIENDA_ID);
    if (u && u.nombre) { $$('[data-t="nombre"]').forEach(function (e) { e.textContent = u.nombre; }); pintarLogo(u.nombre, u.logo); }
    $$('a[data-x]').forEach(function (a) { a.href = conX(a.getAttribute('data-x')); });
  }

  /* ---------- Tarjeta de producto ---------- */
  function variante(p) { return (p.variantes && p.variantes[0]) || p; }
  /* ---------- 1.4.0 · Producto: fotos, tallas, colores ---------- */
  function mediana(u) { return /^muestra\/[a-z0-9-]+\/[\w.-]+\.jpg$/i.test(u) && !/-m\.jpg$/i.test(u) ? u.replace(/\.jpg$/i, '-m.jpg') : u; }
  function galeria(p) {
    var g2 = (Array.isArray(p.galeria) ? p.galeria : []).concat([p.imagen_principal_url, variante(p).imagen_url]);
    var vistas = [];
    g2.forEach(function (u) { var f = imagen(u, 1200); if (f && vistas.indexOf(f) < 0) vistas.push(f); });
    return vistas;
  }
  function tallas(p) {
    var t = String(variante(p).talla || p.talla || '').trim(); if (!t) return [];
    var r = t.match(/^(\d{1,2})\s*(al|a|-|–)\s*(\d{1,2})$/i);
    if (r) { var a = +r[1], b = +r[3], l = []; if (b >= a && b - a <= 20) for (var i = a; i <= b; i++) l.push(String(i)); return l; }
    return t.split(/\s*[·,\/|]\s*|\s+-\s+/).map(function (x) { return x.trim(); }).filter(Boolean);
  }
  function precios(p) {
    var v = variante(p), precio = numero(v.precio || p.precio), oferta = v.precio_oferta === '' || v.precio_oferta == null ? 0 : numero(v.precio_oferta);
    var final = oferta > 0 && oferta < precio ? oferta : precio;
    return { precio: precio, final: final, descuento: final < precio ? Math.round((1 - final / precio) * 100) : 0 };
  }
  function stockDe(p) { var v = variante(p); return numero(v.stock != null ? v.stock : p.stock); }
  function mapaStock(p) { var m = p.stock_variantes; if (typeof m === 'string') { try { m = JSON.parse(m); } catch (e) { m = null; } } return m && typeof m === 'object' && !Array.isArray(m) && Object.keys(m).length ? m : null; }
  function stockVariante(p, talla, color) { var m = mapaStock(p); if (!m) return stockDe(p); var k = (talla || '') + '|' + (color || ''); return k in m ? numero(m[k]) : 0; }
  function agotado(p) { return String(p.estado || '').toLowerCase() === 'agotado' || stockDe(p) <= 0; }
  function urlProducto(p) { return conX('producto.html?id=' + encodeURIComponent(p.id_producto || p.codigo_producto || p.nombre)); }
  /* 2.8.0 · Impuestos según el SRI (solo informativo). Se elige en Panel › Datos de la tienda › Impuestos (SRI). */
  function sri() {
    var c = CONF || {}, r = String(c.regimen_tributario || '').trim();
    if (!/^(rimpe_popular|rimpe_emprendedor|general)$/.test(r)) return null;
    var iva = parseFloat(String(c.iva_porcentaje == null || c.iva_porcentaje === '' ? '15' : c.iva_porcentaje).replace(',', '.'));
    if (!(iva >= 0 && iva <= 30)) iva = 15;
    var ruc = String(c.ruc || '').replace(/\D/g, '');
    return { regimen: r, iva: iva, conIva: r !== 'rimpe_popular' && iva > 0, ruc: /^\d{13}$/.test(ruc) ? ruc : '',
      leyenda: r === 'rimpe_popular' ? 'Negocio Popular – Régimen RIMPE' : r === 'rimpe_emprendedor' ? 'Contribuyente Régimen RIMPE' : '' };
  }
  function ivaIncluido(total) { var s = sri(); if (!s || !s.conIva) return 0; var t = numero(total); return Math.round((t - t / (1 + s.iva / 100)) * 100) / 100; }
  function filaImpuesto(total, clase) {
    var s = sri(); if (!s) return '';
    if (s.conIva) return '<div class="' + (clase || 'impuesto') + '"><span>Incluye IVA ' + String(s.iva).replace('.', ',') + ' %</span><b>' + dinero(ivaIncluido(total)) + '</b></div>';
    return '<small class="impuesto-nota">Precio final. Te entregamos nota de venta.</small>';
  }
  function notaPrecio() { var s = sri(); return s && s.conIva ? '<small class="impuesto-nota">Incluye IVA</small>' : ''; }
  /* 2.12.0 · Tipo de zona de envío: «local» (motorizado, con mapa) o «paqueteria» (otra ciudad: Servientrega, Laar…).
     El dueño lo elige en Pagos y envíos (clave envio_tipos). Sin elegir, se adivina por el nombre de la zona. */
  var PAQ_NOMBRE = /provincia|servientrega|laar|tramaco|urbano|courier|paqueter|nacional|cant[oó]n|otras ciudades|todo el pa[ií]s/i;
  function tiposZonas(c) { var t = (c || CONF || {}).envio_tipos; if (t && typeof t === 'object') return t; try { var o = JSON.parse(t || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
  function tipoZona(nombre, c) { var o = tiposZonas(c), n = String(nombre || '').trim(), t; Object.keys(o).forEach(function (k) { if (k.trim().slice(0, 40) === n) t = o[k]; }); /* 2.13.0 · «Daule » = «Daule» */ if (t === 'local' || t === 'paqueteria') return t; return PAQ_NOMBRE.test(String(nombre || '')) ? 'paqueteria' : 'local'; }
  /* Paqueterías de Ecuador: nombre y página oficial de rastreo (el cliente copia la guía allí). */
  var PAQUETERIAS = [['Servientrega', 'https://www.servientrega.com.ec/'], ['Laar Courier', 'https://www.laarcourier.com/'], ['Tramaco', 'https://www.tramaco.com.ec/'], ['Urbano', 'https://www.urbano.com.ec/']];
  function leerGuia(g) {
    g = String(g || '').trim(); if (!g) return null;
    var m = /^(.{2,30}?)\s+·\s+(.+)$/.exec(g), emp = m ? m[1] : '', num = m ? m[2] : g;
    var p = PAQUETERIAS.filter(function (x) { return x[0].toLowerCase() === emp.toLowerCase(); })[0];
    return { empresa: emp, numero: num, rastreo: p ? p[1] : '' };
  }
  function precioHTML(pr) { return pr.precio ? (pr.descuento ? dinero(pr.final) + '<s>' + dinero(pr.precio) + '</s>' : dinero(pr.precio)) : 'Consultar precio'; }

  function tarjeta(p, conf) {
    var pr = precios(p), ag = agotado(p), nombre = p.nombre || 'Producto', fotos = galeria(p), url = urlProducto(p), id = String(p.id_producto || '');
    var detalle = [tallas(p).length > 1 ? tallas(p).length + ' tallas' : (variante(p).talla ? 'Talla ' + variante(p).talla : ''), p.colores && p.colores.length > 1 ? p.colores.length + ' colores' : (variante(p).color || '')].filter(Boolean).join(' · ');
    var f1 = fotos[0] ? mediana(fotos[0]) : '', f2 = fotos[1] ? mediana(fotos[1]) : '';
    return '<article class="producto">' +
      '<a class="producto-foto" href="' + esc(url) + '" aria-label="' + esc(nombre) + '"><div class="sin-foto">' + esc((conf.nombre_tienda || 'BOUTIQUE').toUpperCase()) + '</div>' +
      (f1 ? '<img src="' + esc(f1) + '" alt="' + esc(nombre) + '" loading="lazy" decoding="async" width="400" height="500" onerror="this.remove()">' : '') +
      (f2 ? '<img class="foto-2" src="' + esc(f2) + '" alt="" loading="lazy" decoding="async" width="400" height="500" onerror="this.remove()">' : '') +
      (ag ? '<span class="etiqueta agotado">Agotado</span>' : pr.descuento ? '<span class="etiqueta">-' + pr.descuento + ' %</span>' : '') + '</a>' +
      (id ? '<button type="button" class="fav" data-fav="' + esc(id) + '" aria-label="Guardar en favoritos" aria-pressed="' + (esFavorito(id) ? 'true' : 'false') + '">' + ico('corazon') + '</button>' : '') +
      '<div class="producto-info">' + (p.marca ? '<small class="producto-marca">' + esc(String(p.marca).trim() + (p.submarca ? ' · ' + String(p.submarca).trim() : '')) + '</small>' : '') + '<h3><a href="' + esc(url) + '">' + esc(nombre) + '</a></h3>' +
      (detalle ? '<div class="producto-detalle">' + esc(detalle) + '</div>' : '') +
      '<div class="precio">' + precioHTML(pr) + '</div>' +
      '<a class="boton" href="' + esc(url) + '">' + (!ag && tallas(p).length > 1 ? 'Elegir talla' : 'Ver producto') + '</a>' +
      '</div></article>';
  }

  /* ---------- Favoritos ---------- */
  var LLAVE_FAV = 'boutique_fav_' + TIENDA_ID;
  function favoritos() { var l = leerLS(LLAVE_FAV); return Array.isArray(l) ? l : []; }
  function esFavorito(id) { return favoritos().indexOf(String(id)) > -1; }
  function alternarFavorito(id) {
    var l = favoritos(), i = l.indexOf(String(id)); if (i > -1) l.splice(i, 1); else l.unshift(String(id));
    guardarLS(LLAVE_FAV, l.slice(0, 60)); pintarContadores();
    $$('[data-fav="' + String(id).replace(/"/g, '') + '"]').forEach(function (b) { b.setAttribute('aria-pressed', i > -1 ? 'false' : 'true'); });
    aviso(i > -1 ? 'Quitado de favoritos' : 'Guardado en favoritos');
  }

  /* ---------- Carrito (pedido por WhatsApp) ---------- */
  var LLAVE_CARRO = 'boutique_carrito_' + TIENDA_ID, CONF = {};
  function carrito() { var l = leerLS(LLAVE_CARRO); return Array.isArray(l) ? l : []; }
  function guardarCarrito(l) { guardarLS(LLAVE_CARRO, l); pintarContadores(); pintarCarrito(); }
  function agregarAlCarrito(item) {
    var l = carrito(), clave = [item.id, item.talla, item.color].join('|'), e = l.filter(function (x) { return [x.id, x.talla, x.color].join('|') === clave; })[0];
    var max = Math.max(1, numero(item.max) || 99);
    if (e) e.cantidad = Math.min(max, e.cantidad + item.cantidad); else l.push(item);
    guardarCarrito(l); abrirCarrito();
  }
  function totalCarrito(l) { return (l || carrito()).reduce(function (t, x) { return t + numero(x.precio) * numero(x.cantidad); }, 0); }
  function cantidadCarrito() { return carrito().reduce(function (t, x) { return t + numero(x.cantidad); }, 0); }
  function pintarContadores() {
    var n = cantidadCarrito(), f = favoritos().length;
    $$('[data-cuenta="carrito"]').forEach(function (e) { e.textContent = n; e.classList.toggle('oculto', !n); });
    $$('[data-cuenta="fav"]').forEach(function (e) { e.textContent = f; e.classList.toggle('oculto', !f); });
  }
  function montarCabecera() {
    var menu = $('.barra .menu'); if (!menu || $('.acciones-barra')) return;
    var caja = document.createElement('div'); caja.className = 'acciones-barra';
    caja.innerHTML = '<a class="icono-barra" data-x="catalogo.html?favoritos=1" href="catalogo.html?favoritos=1" aria-label="Favoritos">' + ico('corazon') + '<span class="cuenta oculto" data-cuenta="fav"></span></a>' +
      '<button type="button" class="icono-barra" data-abrir-carrito aria-label="Ver mi pedido">' + ico('bolsa') + '<span class="cuenta oculto" data-cuenta="carrito"></span></button>';
    menu.parentNode.insertBefore(caja, menu.nextSibling);
    var panel = document.createElement('aside'); panel.className = 'carrito'; panel.setAttribute('aria-label', 'Mi pedido'); panel.setAttribute('aria-hidden', 'true');
    panel.innerHTML = '<div class="carrito-fondo" data-cerrar-carrito></div><div class="carrito-caja" role="dialog" aria-modal="true" aria-labelledby="carritoTitulo">' +
      '<div class="carrito-cabeza"><h2 id="carritoTitulo">Mi pedido</h2><button type="button" class="icono-barra oscuro" data-cerrar-carrito aria-label="Cerrar">' + ico('cerrar') + '</button></div>' +
      '<div class="carrito-lista" id="carritoLista"></div><div class="carrito-pie" id="carritoPie"></div></div>';
    document.body.appendChild(panel);
    pintarContadores();
  }
  function abrirCarrito() { var c = $('.carrito'); if (!c) return; pintarCarrito(); c.classList.add('abierto'); c.setAttribute('aria-hidden', 'false'); document.body.classList.add('sin-scroll'); }
  function cerrarCarrito() { var c = $('.carrito'); if (!c) return; c.classList.remove('abierto'); c.setAttribute('aria-hidden', 'true'); document.body.classList.remove('sin-scroll'); }
  function pintarCarrito() {
    var bb = $('[data-enviar-pedido]'); if (bb) bb.disabled = false;
    var lista = $('#carritoLista'), pie = $('#carritoPie'); if (!lista) return;
    var l = carrito();
    if (!l.length) {
      lista.innerHTML = '<div class="carrito-vacio">' + ico('bolsa') + '<p>Tu pedido está vacío.</p><a class="boton boton-oscuro" href="' + esc(conX('catalogo.html')) + '">Ver catálogo</a></div>';
      pie.innerHTML = ''; return;
    }
    lista.innerHTML = l.map(function (x, i) {
      return '<div class="item"><img src="' + esc(mediana(x.foto || '')) + '" alt="" width="72" height="90" onerror="this.style.visibility=\'hidden\'">' +
        '<div class="item-info"><b>' + esc(x.nombre) + '</b><small>' + esc([x.talla ? 'Talla ' + x.talla : '', x.color].filter(Boolean).join(' · ')) + '</small>' +
        '<div class="item-fila"><div class="cantidad"><button type="button" data-cant="' + i + '" data-d="-1" aria-label="Menos">−</button><span>' + numero(x.cantidad) + '</span><button type="button" data-cant="' + i + '" data-d="1" aria-label="Más">+</button></div>' +
        '<b>' + dinero(numero(x.precio) * numero(x.cantidad)) + '</b></div>' +
        '<button type="button" class="quitar" data-quitar="' + i + '">Quitar</button></div></div>';
    }).join('');
    if (ventaCompleta()) {
      pie.innerHTML = '<div class="total"><span>Subtotal</span><b>' + dinero(totalCarrito(l)) + '</b></div>' + filaImpuesto(totalCarrito(l)) +
        '<small class="nota-pedido">El envío y los descuentos se calculan en el siguiente paso.</small>' +
        '<a class="boton boton-oro ancho" href="' + esc(conX('checkout.html')) + '">Finalizar compra ' + ico('flecha') + '</a>' +
        '<button type="button" class="boton boton-linea-osc ancho" data-cerrar-carrito>Seguir comprando</button>';
      return;
    }
    pie.innerHTML = '<div class="total"><span>Total</span><b>' + dinero(totalCarrito(l)) + '</b></div>' + filaImpuesto(totalCarrito(l)) +
      '<label class="campo"><span>Tu nombre</span><input id="pedidoNombre" autocomplete="name" maxlength="60" placeholder="Ej.: María López"></label>' +
      '<label class="campo"><span>Ciudad o sector de entrega</span><input id="pedidoCiudad" autocomplete="address-level2" maxlength="80" placeholder="Ej.: Guayaquil, Urdesa"></label>' +
      '<button type="button" class="boton boton-wa ancho" data-enviar-pedido>' + ico('wa') + 'Enviar pedido por WhatsApp</button>' +
      '<small class="nota-pedido">Coordinamos el pago y la entrega por WhatsApp. Tus datos solo se usan para tu pedido.</small>';
    var d = leerLS('boutique_cliente') || {}; if (d.nombre) $('#pedidoNombre').value = d.nombre; if (d.ciudad) $('#pedidoCiudad').value = d.ciudad;
  }
  function textoPedido(numPedido) {
    var l = carrito(), nombre = ($('#pedidoNombre') || {}).value || '', ciudad = ($('#pedidoCiudad') || {}).value || '';
    guardarLS('boutique_cliente', { nombre: nombre.trim(), ciudad: ciudad.trim() });
    var t = 'Hola, quiero hacer este pedido' + (numPedido ? ' #' + numPedido : '') + ' en ' + (CONF.nombre_tienda || 'la tienda') + ':\n';
    l.forEach(function (x, i) { t += '\n' + (i + 1) + '. ' + x.nombre + [x.talla ? ' · Talla ' + x.talla : '', x.color ? ' · ' + x.color : ''].join('') + ' · x' + x.cantidad + ' · ' + dinero(numero(x.precio) * numero(x.cantidad)); });
    t += '\n\nTotal: ' + dinero(totalCarrito(l));
    if (ivaIncluido(totalCarrito(l))) t += ' (incluye IVA ' + dinero(ivaIncluido(totalCarrito(l))) + ')';
    if (nombre.trim()) t += '\nNombre: ' + nombre.trim();
    if (ciudad.trim()) t += '\nEntrega: ' + ciudad.trim();
    return t;
  }
  /* 2.0.0 · Con script 2.0 (o en la muestra) se compra en checkout.html: envío, pago, cupón y «Mi pedido». */
  function versionScript() { return String(CONF.version || ''); }
  function ventaCompleta() { if (MUESTRA) return true; var v = versionScript().split('.').map(Number); return (v[0] || 0) >= 2; }
  /* Visitas: una por sesión (solo tiendas reales). */
  function contarVisita() {
    if (MUESTRA || !g.BOUTIQUE_API) return;
    try { if (sessionStorage.getItem('boutique_visita')) return; sessionStorage.setItem('boutique_visita', '1'); } catch (e) { return; }
    try { fetch(g.BOUTIQUE_API + '?accion=visita', { mode: 'no-cors' }).catch(function () {}); } catch (e) {}
  }
  /* Instalar como app */
  if ('serviceWorker' in navigator && location.protocol === 'https:') { try { navigator.serviceWorker.register('sw.js').catch(function () {}); } catch (e) {} }

  /* 1.5.0 · El pedido se guarda en la hoja (número #0012) y se abre WhatsApp con ese número.
     Si el script es anterior o no hay internet, igual se envía por WhatsApp, sin número. */
  var enviando = false;
  function enviarPedido(boton) {
    if (enviando) return;
    var l = carrito(); if (!l.length) return;
    var nombre = (($('#pedidoNombre') || {}).value || '').trim(), ciudad = (($('#pedidoCiudad') || {}).value || '').trim();
    if (MUESTRA) {
      var n = (numero(leerLS('boutique_num_muestra')) || 0) + 1; guardarLS('boutique_num_muestra', n);
      confirmar(String(n).padStart(4, '0'), l, true); return;
    }
    if (!wa(CONF.whatsapp, 'x')) { aviso('Esta tienda aún no tiene WhatsApp configurado.'); return; }
    enviando = true; boton.disabled = true; boton.textContent = 'Enviando pedido…';
    var ventana = null; try { ventana = window.open('', '_blank'); } catch (e) {}
    var terminar = function (num) {
      var enlace = wa(CONF.whatsapp, textoPedido(num));
      if (ventana && !ventana.closed) { try { ventana.location.href = enlace; } catch (e) { location.href = enlace; } } else location.href = enlace;
      confirmar(num, l, false); enviando = false;
    };
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null, reloj = setTimeout(function () { if (ctrl) ctrl.abort(); }, 9000);
    fetch(g.BOUTIQUE_API, { method: 'POST', body: JSON.stringify({ accion: 'crearPedido', cliente: nombre, ciudad: ciudad,
      items: l.map(function (x) { return { id: x.id, talla: x.talla, color: x.color, cantidad: x.cantidad }; }) }), signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { return r.json(); })
      .then(function (j) { clearTimeout(reloj); terminar(j && j.ok ? j.numero : ''); })
      .catch(function () { clearTimeout(reloj); terminar(''); });
  }
  function confirmar(num, l, esMuestra) {
    textoPedido(num);
    guardarCarrito([]); cerrarCarrito();
    modal('<div class="confirmado"><div class="confirmado-ico">✓</div><h2>' + (esMuestra ? 'Pedido de muestra' : 'Pedido enviado') + (num ? ' #' + esc(num) : '') + '</h2>' +
      '<p>' + (esMuestra ? 'En la tienda real, este pedido llega al WhatsApp del negocio y queda guardado en su panel con este número.' : 'Termina de enviarlo en WhatsApp. ' + esc(CONF.nombre_tienda || 'La tienda') + ' te responde para el pago y la entrega.') + '</p>' +
      '<ul class="confirmado-lista">' + l.map(function (x) { return '<li><span>' + esc(x.nombre) + esc([x.talla ? ' · ' + x.talla : '', x.color ? ' · ' + x.color : ''].join('')) + ' ×' + esc(x.cantidad) + '</span><b>' + dinero(numero(x.precio) * numero(x.cantidad)) + '</b></li>'; }).join('') +
      '<li class="total-fila"><span>Total</span><b>' + dinero(totalCarrito(l)) + '</b></li></ul>' +
      '<a class="boton boton-oscuro ancho" href="' + esc(conX('catalogo.html')) + '">Seguir viendo</a></div>');
  }

  function aviso(texto) {
    var v = $('.aviso-rapido'); if (v) v.remove();
    v = document.createElement('div'); v.className = 'aviso-rapido'; v.setAttribute('role', 'status'); v.textContent = texto;
    document.body.appendChild(v); setTimeout(function () { if (v.parentNode) v.remove(); }, 2200);
  }
  function avisoMuestra(texto) {
    var v = $('.aviso-muestra'); if (v) v.remove();
    v = document.createElement('div'); v.className = 'aviso-version aviso-muestra'; v.setAttribute('role', 'status');
    v.innerHTML = '<span>' + esc(texto) + '</span><button type="button">Entendido</button>';
    v.querySelector('button').onclick = function () { v.remove(); };
    document.body.appendChild(v); setTimeout(function () { if (v.parentNode) v.remove(); }, 7000);
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null; if (!t) return;
    var b;
    if ((b = t.closest('[data-fav]'))) { e.preventDefault(); alternarFavorito(b.getAttribute('data-fav')); return; }
    if (t.closest('[data-abrir-carrito]')) { abrirCarrito(); return; }
    if (t.closest('[data-cerrar-carrito]')) { cerrarCarrito(); return; }
    if ((b = t.closest('[data-cant]'))) { var l = carrito(), i = +b.getAttribute('data-cant'); if (l[i]) { l[i].cantidad = Math.max(1, Math.min(numero(l[i].max) || 99, numero(l[i].cantidad) + +b.getAttribute('data-d'))); guardarCarrito(l); } return; }
    if ((b = t.closest('[data-quitar]'))) { var l2 = carrito(); l2.splice(+b.getAttribute('data-quitar'), 1); guardarCarrito(l2); return; }
    if ((b = t.closest('[data-enviar-pedido]'))) { enviarPedido(b); return; }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { cerrarCarrito(); var m = $('.modal.abierto'); if (m) m.classList.remove('abierto'); } });

  /* ---------- Guía de tallas (medidas de referencia) ---------- */
  function guiaTallas(p) {
    var t = tallas(p), cat = String(p.categoria || '').toLowerCase();
    if (/calzado|zapat/.test(cat) || (t.length && +t[0] >= 34 && +t[0] <= 46)) {
      return { titulo: 'Guía de tallas · Calzado', filas: [['Talla', 'Largo del pie']].concat(['35', '36', '37', '38', '39', '40', '41', '42', '43', '44'].map(function (x) { return [x, (22.5 + (+x - 35) * 0.65).toFixed(1).replace('.', ',') + ' cm']; })), nota: 'Mide tu pie de talón a punta, parado, al final del día.' };
    }
    if (t.length && /^\d+$/.test(t[0])) {
      return { titulo: 'Guía de tallas · Jeans', filas: [['Talla', 'Cintura', 'Cadera']].concat(['26', '28', '30', '32', '34', '36'].map(function (x) { var n = +x; return [x, Math.round(n * 2.54) + ' cm', Math.round(n * 2.54 + 22) + ' cm']; })), nota: 'Mide tu cintura a la altura del ombligo, sin apretar.' };
    }
    if (t.length <= 1) return null;
    return { titulo: 'Guía de tallas · Ropa', filas: [['Talla', 'Pecho', 'Cintura'], ['S', '86 – 92 cm', '70 – 76 cm'], ['M', '92 – 98 cm', '76 – 82 cm'], ['L', '98 – 104 cm', '82 – 88 cm'], ['XL', '104 – 110 cm', '88 – 94 cm']], nota: 'Si estás entre dos tallas, elige la más grande. Te asesoramos por WhatsApp.' };
  }
  function modal(html) {
    var m = $('#modalTienda');
    if (!m) { m = document.createElement('div'); m.id = 'modalTienda'; m.className = 'modal'; m.innerHTML = '<div class="modal-fondo"></div><div class="modal-caja" role="dialog" aria-modal="true"><button type="button" class="icono-barra oscuro modal-x" aria-label="Cerrar">' + ico('cerrar') + '</button><div class="modal-cuerpo"></div></div>'; document.body.appendChild(m);
      m.addEventListener('click', function (e) { if (e.target.closest('.modal-x') || e.target.classList.contains('modal-fondo')) m.classList.remove('abierto'); }); }
    m.querySelector('.modal-cuerpo').innerHTML = html; m.classList.add('abierto');
  }
  function mostrarGuia(p) {
    var gt = guiaTallas(p); if (!gt) return;
    modal('<h2>' + esc(gt.titulo) + '</h2><table class="tabla-tallas">' + gt.filas.map(function (f, i) { return '<tr>' + f.map(function (c) { return i ? '<td>' + esc(c) + '</td>' : '<th>' + esc(c) + '</th>'; }).join('') + '</tr>'; }).join('') + '</table><p class="nota-pedido">' + esc(gt.nota) + ' Medidas de referencia.</p>');
  }

  /* ---------- Actualización automática (como el panel de la plataforma) ---------- */
  var escribiendo = 0;
  document.addEventListener('input', function () { escribiendo = Date.now(); }, true);
  function revisarVersion() {
    if (localStorage.getItem('boutique_sin_actualizar') === '1') return;
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      var nueva = String(j && j.version || ''); if (!nueva || nueva === VERSION || mayor(VERSION, nueva)) return;
      var marca = 'boutique_recargado_' + nueva;
      if (sessionStorage.getItem(marca)) return;
      if (Date.now() - escribiendo > 60000) { sessionStorage.setItem(marca, '1'); location.reload(); return; }
      if ($('.aviso-version')) return;
      var a = document.createElement('div'); a.className = 'aviso-version';
      a.innerHTML = 'Hay una versión nueva <button type="button">Actualizar ahora</button>';
      a.querySelector('button').onclick = function () { sessionStorage.setItem(marca, '1'); location.reload(); };
      document.body.appendChild(a);
    }).catch(function () {});
  }
  function mayor(a, b) { var x = a.split('.').map(Number), y = b.split('.').map(Number); for (var i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) revisarVersion(); });
  setTimeout(revisarVersion, 4000);
  setInterval(revisarVersion, 15 * 60 * 1000);

  document.addEventListener('DOMContentLoaded', function () { nombreRapido(); montarCabecera(); if (/index\.html$|\/$/.test(location.pathname)) contarVisita(); });

  /* En la muestra, los botones de WhatsApp explican lo que pasaría en la tienda real. */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-muestra-wa]'); if (!b) return;
    e.preventDefault();
    var v = $('.aviso-muestra'); if (v) v.remove();
    v = document.createElement('div'); v.className = 'aviso-version aviso-muestra'; v.setAttribute('role', 'status');
    v.innerHTML = '<span>Tienda de muestra: aquí tu cliente te escribe directo a tu WhatsApp con el producto, la talla y el precio.</span><button type="button">Entendido</button>';
    v.querySelector('button').onclick = function () { v.remove(); };
    document.body.appendChild(v); setTimeout(function () { if (v.parentNode) v.remove(); }, 6000);
  });

  g.Tienda = { VERSION: VERSION, MUESTRA: MUESTRA, mapaStock: mapaStock, stockVariante: stockVariante, carrito: carrito, guardarCarrito: guardarCarrito, totalCarrito: totalCarrito, ventaCompleta: ventaCompleta, CONF: function () { return CONF; }, guardarLS: guardarLS, galeria: galeria, tallas: tallas, precios: precios, precioHTML: precioHTML, tipoZona: tipoZona, tiposZonas: tiposZonas, PAQUETERIAS: PAQUETERIAS, leerGuia: leerGuia, sri: sri, ivaIncluido: ivaIncluido, filaImpuesto: filaImpuesto, notaPrecio: notaPrecio, agotado: agotado, stockDe: stockDe, urlProducto: urlProducto, mediana: mediana, favoritos: favoritos, esFavorito: esFavorito, agregarAlCarrito: agregarAlCarrito, abrirCarrito: abrirCarrito, guiaTallas: guiaTallas, mostrarGuia: mostrarGuia, modal: modal, aviso: aviso, avisoMuestra: avisoMuestra, leerLS: leerLS, esc: esc, ico: ico, imagen: imagen, dinero: dinero, numero: numero, wa: wa, conX: conX, cargar: cargar, aplicar: aplicar, tarjeta: tarjeta, variante: variante, $: $, $$: $$ };
})(window);
