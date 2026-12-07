/* BOUTIQUE · config.js 1.1.0 · pantalla única para todas las tiendas.
 * Cada tienda se abre con su enlace: index.html?x=CODIGO (CODIGO = la parte AKfy… de su /exec).
 * Sin ?x se abre la tienda BOUTIQUE original. Un dominio propio se agrega en DOMINIOS. */
(function () {
  var BASE = 'https://script.google.com/macros/s/';
  var ORIGINAL = 'AKfycbxA9tk1tcHdZAc060QzsIhpa182s-OEZq_ZeaBBjWh06kg1tQVex_XRJx7RnYng34PXYg';
  // Dominio propio de un cliente → su código. Ejemplo: 'mitienda.com': 'AKfy...'
  var DOMINIOS = {};

  var valido = function (c) { return /^AKfy[A-Za-z0-9_-]{20,}$/.test(c || ''); };
  var x = '';
  try { x = (new URLSearchParams(location.search).get('x') || '').trim(); } catch (e) {}
  if (!valido(x)) x = '';
  var host = (location.hostname || '').replace(/^www\./, '');
  var codigo = x || DOMINIOS[host] || ORIGINAL;

  window.BOUTIQUE_X = x;
  window.BOUTIQUE_API = BASE + codigo + '/exec';
  window.BOUTIQUE_BASE = BASE;
  window.BOUTIQUE_VALIDO = valido;

  // Los enlaces internos conservan el ?x para no saltar a otra tienda.
  if (x) {
    document.addEventListener('DOMContentLoaded', function () {
      document.querySelectorAll('a[href]').forEach(function (a) {
        var h = a.getAttribute('href');
        if (!/^(index|catalogo|admin)\.html/.test(h)) return;
        var partes = h.split('#');
        a.setAttribute('href', partes[0] + (partes[0].indexOf('?') > -1 ? '&' : '?') + 'x=' + encodeURIComponent(x) + (partes[1] ? '#' + partes[1] : ''));
      });
    });
  }
})();
