/* BOUTIQUE · config.js 2.14.0 · pantalla única para todas las tiendas.
 * Cada tienda se abre con su enlace: index.html?x=CODIGO (CODIGO = la parte AKfy… de su /exec).
 * Sin ?x se abre la tienda BOUTIQUE original.
 * 2.14.0 · En la dirección propia de un cliente (DOMINIOS) manda la DIRECCIÓN: ?x, ?t y ?muestra se ignoran. */
(function () {
  /* 2.14.0 · La dirección vieja de GitHub lleva a la de siempre, con el mismo enlace. */
  if (/^andagoya2025-design\.github\.io$/i.test(location.hostname)) {
    location.replace('https://boutique.iasyndigital.fyi' + (location.pathname.replace(/^\/boutique(?=\/|$)/, '') || '/') + location.search + location.hash);
  }
  var BASE = 'https://script.google.com/macros/s/';
  var ORIGINAL = 'AKfycbxA9tk1tcHdZAc060QzsIhpa182s-OEZq_ZeaBBjWh06kg1tQVex_XRJx7RnYng34PXYg';
  /* Dirección propia de cada cliente (sin www) → el código de su hoja, o OTRA dirección ya anotada del mismo cliente.
     Ejemplo: {"ana.iasyndigital.fyi": "AKfy…", "modaana.com": "ana.iasyndigital.fyi"}. Una hoja, una sola dirección con código.
     Antes de publicar: node herramientas/revisar-tiendas.cjs. La lee también functions/_middleware.js: mantener las marcas. */
  var DOMINIOS = /*DOMINIOS*/{}/*FIN DOMINIOS*/;
  /* 2.8.0 · Enlaces cortos: ?t=nombre en vez de ?x=AKfy… (el largo sigue sirviendo). Nombre: minúsculas, números y guiones.
     Esta lista la lee también functions/_middleware.js (vista previa al compartir): mantener el formato entre las marcas. */
  var TIENDAS = /*TIENDAS*/{"prueba": "AKfycbwyhh_nQbgQ4BsRDI83PvzfQL5XuqXuJQSB3iVEzcaWfbbH7L7-sOzWrSwbq7RLTKdL"}/*FIN*/;

  var valido = function (c) { return /^AKfy[A-Za-z0-9_-]{20,}$/.test(c || ''); };
  var x = '', crudo = '', t = '';
  try { var q = new URLSearchParams(location.search); crudo = x = (q.get('x') || '').trim(); t = (q.get('t') || '').trim().toLowerCase(); } catch (e) {}
  if (!valido(x)) x = '';
  if (!crudo && t) { crudo = t; x = Object.prototype.hasOwnProperty.call(TIENDAS, t) && valido(TIENDAS[t]) ? TIENDAS[t] : ''; if (!x) t = ''; } else t = '';
  /* 2.7.0 · Un ?x roto (enlace cortado o mal copiado) ya no abre la tienda ORIGINAL: muestra «enlace incompleto». */
  var roto = !!crudo && !x;
  var host = (location.hostname || '').toLowerCase().replace(/\.$/, '').replace(/^www\./, '');
  /* Solo estas direcciones son la pantalla de todos (enlaces ?x / ?t y tienda ORIGINAL). Cualquier otra dirección
     abre SOLO la tienda anotada en DOMINIOS; sin anotar queda bloqueada, aunque el enlace traiga un código. */
  var propia = /^(boutique\.iasyndigital\.fyi|([a-z0-9-]+\.)?boutique-dsk\.pages\.dev|localhost|127\.0\.0\.1)?$/.test(host);
  var tiene = function (h) { return Object.prototype.hasOwnProperty.call(DOMINIOS, h); };
  var normal = function (h) { return String(h || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/\.$/, '').replace(/^www\./, ''); };
  var hojaDe = function (h, n) { /* sigue el alias hasta el código; '' si no lleva a una hoja */
    if (!tiene(h)) return ''; var v = String(DOMINIOS[h] || '').trim();
    if (valido(v)) return v; return n < 3 && normal(v) !== h ? hojaDe(normal(v), n + 1) : '';
  };
  var sitioDeHoja = function (c) { /* la primera dirección anotada con ese código es la dueña */
    return Object.keys(DOMINIOS).filter(function (k) { return String(DOMINIOS[k]).trim() === c; })[0] || '';
  };
  var instalador = /\/instalar(\.html)?$/.test(location.pathname), suya = '', sinAnotar = false;
  if (!propia) {
    suya = hojaDe(host, 0);
    if (suya === ORIGINAL || (suya && valido(String(DOMINIOS[host]).trim()) && sitioDeHoja(suya) !== host)) suya = '';
    x = ''; t = ''; crudo = ''; roto = false; /* aquí el enlace no decide */
    sinAnotar = !suya && !instalador; if (sinAnotar) roto = true;
  }
  var codigo = x || suya || (propia ? ORIGINAL : '');

  window.BOUTIQUE_SITIO = suya ? host : '';
  window.BOUTIQUE_HOJA = x || suya; /* lo guardado en el teléfono va por hoja, no por dirección */
  window.BOUTIQUE_DIRECCIONES = { ocupada: function (h) { return tiene(normal(h)); }, deHoja: sitioDeHoja, normal: normal };
  window.BOUTIQUE_X = x;
  window.BOUTIQUE_T = t;
  window.BOUTIQUE_PARAM = t ? 't=' + encodeURIComponent(t) : (x ? 'x=' + encodeURIComponent(x) : '');
  window.BOUTIQUE_ENLACE_ROTO = roto;
  window.BOUTIQUE_API = roto || !codigo ? BASE + 'enlace-incompleto/exec' : BASE + codigo + '/exec';
  window.BOUTIQUE_BASE = BASE;
  window.BOUTIQUE_VALIDO = valido;

  if (roto) {
    var pintarRoto = function () {
      document.documentElement.classList.add('enlace-roto');
      document.body.className = ''; document.body.setAttribute('style', 'margin:0;padding:0;max-width:none;background:#f6f3ee;border:0;box-shadow:none');
      document.body.innerHTML = '<main style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:#f6f3ee;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#17161a">' +
        '<div style="max-width:420px;text-align:center;background:#fff;border:1px solid #e6dfd2;border-radius:20px;padding:28px 22px">' +
        '<div style="width:56px;height:56px;margin:0 auto 14px;border-radius:50%;background:#f3e7c4;display:flex;align-items:center;justify-content:center"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#6b5512" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg></div>' +
        '<h1 style="font-size:21px;margin:0 0 8px">' + (sinAnotar ? 'Esta dirección aún no está conectada' : 'Este enlace está incompleto') + '</h1>' +
        '<p style="font-size:15px;line-height:1.55;color:#55525c;margin:0">' + (sinAnotar ? 'Todavía no tiene una tienda asignada. Pida a la tienda su enlace.' : 'Parece que se cortó al copiarlo. Pida a la tienda su enlace otra vez, o ábralo desde el mensaje original.') + '</p></div></main>';
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pintarRoto); else pintarRoto();
    return;
  }

  /* 2.7.0 · App instalada: el ícono abre ESTA tienda (no la original). El manifiesto se arma con el ?x de la tienda. */
  if (x || suya) {
    var manifiesto = function () {
      var l = document.querySelector('link[rel="manifest"]'); if (!l || !window.fetch) return;
      var url = new URL(l.getAttribute('href'), location.href);
      fetch(url.href).then(function (r) { return r.json(); }).then(function (m) {
        var abs = function (u) { return new URL(u, url.href).href; };
        var inicio = new URL(m.start_url || './index.html', url.href); if (t) inicio.searchParams.set('t', t); else if (x) inicio.searchParams.set('x', x);
        m.start_url = inicio.href; m.id = inicio.href; m.scope = abs(m.scope || './');
        (m.icons || []).forEach(function (i) { i.src = abs(i.src); });
        try { var n = JSON.parse(localStorage.getItem('boutique_nombre_' + (x || suya)) || 'null'); if (n && n.nombre) { m.name = n.nombre + (/admin/.test(m.start_url) ? ' · Panel' : ''); m.short_name = n.nombre.slice(0, 12); } } catch (e) {}
        l.setAttribute('href', 'data:application/manifest+json;charset=utf-8,' + encodeURIComponent(JSON.stringify(m)));
      }).catch(function () {});
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', manifiesto); else manifiesto();
  }

  // Los enlaces internos conservan el ?x para no saltar a otra tienda.
  if (x) {
    document.addEventListener('DOMContentLoaded', function () {
      document.querySelectorAll('a[href]').forEach(function (a) {
        var h = a.getAttribute('href');
        if (!/^(index|catalogo|admin|producto|checkout|cambios|privacidad|pedido)\.html/.test(h) || /[?&](x|t)=/.test(h)) return;
        var partes = h.split('#');
        a.setAttribute('href', partes[0] + (partes[0].indexOf('?') > -1 ? '&' : '?') + window.BOUTIQUE_PARAM + (partes[1] ? '#' + partes[1] : ''));
      });
    });
  }
})();
