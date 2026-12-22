/* BOUTIQUE · tienda.js 1.3.0 · lo que comparten inicio, catálogo y privacidad.
 * - Todo lo que viene de la hoja se escapa (nadie puede meter código en la tienda).
 * - Todo sale de Configuración: nombre, logo, colores, portada, redes, dirección, mapa, horario, promesas.
 * - Una sola consulta al servidor (catalogoCompleto) + lo último visto guardado para mostrar al instante.
 * - Versión a la vista y actualización automática (version.json).
 * Freno: localStorage boutique_sin_cache = '1' (siempre pide al servidor). */
(function (g) {
  'use strict';
  var VERSION = '1.3.1';
  var X = g.BOUTIQUE_X || '';
  /* 1.3.1 · Tienda de muestra fija (?muestra=urbana): datos y fotos dentro de la página, sin hoja ni panel. */
  var MUESTRA = '';
  try { MUESTRA = (new URLSearchParams(location.search).get('muestra') || '').toLowerCase(); } catch (e) {}
  if (!/^[a-z0-9-]{2,30}$/.test(MUESTRA)) MUESTRA = '';
  var LLAVE = 'boutique_cat_' + (MUESTRA ? 'muestra_' + MUESTRA : (X || 'original'));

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
    return X ? h + (h.indexOf('?') > -1 ? '&' : '?') + 'x=' + encodeURIComponent(X) : h;
  }

  /* ---------- Datos: una consulta + lo último visto ---------- */
  function cargar(cb) {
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
    conf = conf || {};
    var nombre = String(conf.nombre_tienda || '').trim() || 'Boutique';
    guardarLS('boutique_nombre_' + (X || 'original'), { nombre: nombre, logo: conf.logo_url || '' });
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
    var u = leerLS('boutique_nombre_' + (X || 'original'));
    if (u && u.nombre) { $$('[data-t="nombre"]').forEach(function (e) { e.textContent = u.nombre; }); pintarLogo(u.nombre, u.logo); }
    $$('a[data-x]').forEach(function (a) { a.href = conX(a.getAttribute('data-x')); });
  }

  /* ---------- Tarjeta de producto ---------- */
  function variante(p) { return (p.variantes && p.variantes[0]) || p; }
  function tarjeta(p, conf) {
    var v = variante(p), precio = numero(v.precio || p.precio), oferta = v.precio_oferta === '' || v.precio_oferta == null ? 0 : numero(v.precio_oferta);
    var stock = numero(v.stock != null ? v.stock : p.stock), agotado = String(p.estado || '').toLowerCase() === 'agotado' || stock <= 0;
    var foto = imagen(p.imagen_principal_url || v.imagen_url, 700), nombre = p.nombre || 'Producto';
    var descuento = oferta > 0 && precio > oferta ? Math.round((1 - oferta / precio) * 100) : 0;
    var detalle = [v.talla ? 'Talla ' + v.talla : '', v.color || ''].filter(Boolean).join(' · ');
    var texto = (conf.mensaje_whatsapp || 'Hola, me interesa este producto:') + ' ' + nombre + (detalle ? ' (' + detalle + ')' : '') + (precio ? ' · ' + dinero(oferta || precio) : '');
    var enlace = wa(conf.whatsapp, texto);
    return '<article class="producto">' +
      '<div class="producto-foto"><div class="sin-foto">' + esc((conf.nombre_tienda || 'BOUTIQUE').toUpperCase()) + '</div>' +
      (foto ? '<img src="' + esc(foto) + '" alt="' + esc(nombre) + '" loading="lazy" decoding="async" width="400" height="500" onerror="this.remove()">' : '') +
      (agotado ? '<span class="etiqueta agotado">Agotado</span>' : descuento ? '<span class="etiqueta">-' + descuento + ' %</span>' : '') + '</div>' +
      '<div class="producto-info"><h3>' + esc(nombre) + '</h3>' +
      (detalle ? '<div class="producto-detalle">' + esc(detalle) + '</div>' : '') +
      '<div class="precio">' + (precio ? (descuento ? dinero(oferta) + '<s>' + dinero(precio) + '</s>' : dinero(precio)) : 'Consultar precio') + '</div>' +
      (enlace ? '<a class="boton" href="' + esc(enlace) + '" target="_blank" rel="noopener">' + ico('wa') + (agotado ? 'Preguntar' : 'Consultar') + '</a>'
        : MUESTRA ? '<a class="boton" href="#" data-muestra-wa>' + ico('wa') + (agotado ? 'Preguntar' : 'Consultar') + '</a>' : '') +
      '</div></article>';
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

  document.addEventListener('DOMContentLoaded', nombreRapido);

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

  g.Tienda = { VERSION: VERSION, MUESTRA: MUESTRA, esc: esc, ico: ico, imagen: imagen, dinero: dinero, numero: numero, wa: wa, conX: conX, cargar: cargar, aplicar: aplicar, tarjeta: tarjeta, variante: variante, $: $, $$: $$ };
})(window);
