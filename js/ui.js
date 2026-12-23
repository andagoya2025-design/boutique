/* BOUTIQUE · ventanas premium del panel (2.2.0)
 * UI.confirmar(texto, {si, no, peligro, titulo}) → Promise<boolean>   (reemplaza confirm)
 * UI.pedirClave(titulo) → Promise<string|null>                         (reemplaza prompt: la clave no se ve)
 * UI.verFoto(src, titulo, pie)                                          (visor que no deforma, con zoom)
 * Freno: localStorage boutique_sin_ventanas = '1' vuelve a confirm/prompt del navegador. */
(function (g) {
  'use strict';
  var freno = false; try { freno = localStorage.getItem('boutique_sin_ventanas') === '1'; } catch (e) {}
  var css = '.ui-fondo{position:fixed;inset:0;background:rgba(20,18,14,.55);display:flex;align-items:center;justify-content:center;z-index:200;padding:16px}' +
    '.ui-caja{background:#fff;border-radius:18px;max-width:420px;width:100%;padding:22px 22px 18px;box-shadow:0 20px 60px rgba(0,0,0,.25);font-size:15px;color:#1c1c21}' +
    '.ui-caja h3{margin:0 0 8px;font-size:18px;line-height:1.3}.ui-caja p{margin:0 0 6px;color:#55555e;line-height:1.5;white-space:pre-line}' +
    '.ui-botones{display:flex;gap:10px;justify-content:flex-end;margin-top:18px;flex-wrap:wrap}' +
    '.ui-botones button{min-height:44px;padding:0 18px;border-radius:12px;font:inherit;font-weight:700;cursor:pointer;border:1px solid #d9d2c4;background:#fff;color:#1c1c21}' +
    '.ui-botones .ui-si{background:#1c1c21;color:#fff;border-color:#1c1c21}.ui-botones .ui-peligro{background:#b42318;border-color:#b42318;color:#fff}' +
    '.ui-caja input{width:100%;box-sizing:border-box;min-height:46px;border:1px solid #d9d2c4;border-radius:12px;padding:0 14px;font:inherit;margin-top:10px}' +
    '.ui-caja button:focus-visible,.ui-caja input:focus-visible{outline:3px solid rgba(201,162,39,.55);outline-offset:2px}' +
    '.ui-visor{background:#111;border-radius:18px;width:min(920px,100%);max-height:calc(100dvh - 32px);display:flex;flex-direction:column;overflow:hidden;color:#fff}' +
    '.ui-visor-cab{display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid #2a2a2e}.ui-visor-cab b{flex:1;font-size:15px}' +
    '.ui-visor-cab button,.ui-visor-cab a{min-width:44px;min-height:44px;border-radius:12px;border:1px solid #3a3a40;background:#1d1d21;color:#fff;font:inherit;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:0 12px;text-decoration:none}' +
    '.ui-marco{flex:1;overflow:auto;display:flex;align-items:center;justify-content:center;min-height:260px;height:clamp(260px,calc(100dvh - 150px),760px);touch-action:pan-x pan-y pinch-zoom}' +
    '.ui-marco img{max-width:100%;max-height:100%;object-fit:contain;display:block}.ui-marco.zoom{display:block}.ui-marco.zoom img{max-width:none;max-height:none;width:200%}' +
    '@media (max-width:560px){.ui-visor-cab{flex-wrap:wrap}.ui-visor-cab b{flex:1 1 100%}.ui-visor-cab button,.ui-visor-cab a{flex:1}.ui-visor{max-height:calc(100dvh - 16px)}.ui-fondo{padding:8px}}' +
    '.ui-visor-pie{padding:10px 14px;font-size:13px;color:#c9c9cf;border-top:1px solid #2a2a2e}';
  function estilo() { if (document.getElementById('uiEstilo')) return; var s = document.createElement('style'); s.id = 'uiEstilo'; s.textContent = css; document.head.appendChild(s); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function abrir(html, alCerrar) {
    estilo();
    var previo = document.activeElement, f = document.createElement('div');
    f.className = 'ui-fondo'; f.setAttribute('role', 'dialog'); f.setAttribute('aria-modal', 'true'); f.innerHTML = html;
    document.body.appendChild(f);
    function cerrar(v) { document.removeEventListener('keydown', tecla); f.remove(); try { previo && previo.focus(); } catch (e) {} alCerrar(v); }
    function tecla(e) { if (e.key === 'Escape') cerrar(null); }
    document.addEventListener('keydown', tecla);
    f.addEventListener('click', function (e) { if (e.target === f) cerrar(null); });
    return { f: f, cerrar: cerrar };
  }
  function partir(texto) { var t = String(texto || ''), i = t.indexOf('\n\n'); return i > -1 ? [t.slice(0, i), t.slice(i + 2)] : [t, '']; }
  function confirmar(texto, o) {
    o = o || {};
    if (freno) return Promise.resolve(g.confirm(texto));
    var p = partir(texto), titulo = o.titulo || p[0], cuerpo = o.titulo ? texto : p[1];
    return new Promise(function (ok) {
      var v = abrir('<div class="ui-caja"><h3>' + esc(titulo) + '</h3>' + (cuerpo ? '<p>' + esc(cuerpo) + '</p>' : '') +
        '<div class="ui-botones">' + (o.solo ? '' : '<button type="button" data-no>' + esc(o.no || 'Volver') + '</button>') + '<button type="button" data-si class="' + (o.peligro ? 'ui-peligro' : 'ui-si') + '">' + esc(o.si || 'Sí, seguir') + '</button></div></div>', function (r) { ok(r === true); });
      if (v.f.querySelector('[data-no]')) v.f.querySelector('[data-no]').onclick = function () { v.cerrar(false); };
      v.f.querySelector('[data-si]').onclick = function () { v.cerrar(true); };
      v.f.querySelector('[data-si]').focus();
    });
  }
  function pedirClave(titulo) {
    if (freno) return Promise.resolve(g.prompt(titulo));
    return new Promise(function (ok) {
      var v = abrir('<form class="ui-caja"><h3>' + esc(titulo || 'Nueva clave') + '</h3><p>Mínimo 6 caracteres. No se muestra en pantalla.</p>' +
        '<input type="password" autocomplete="new-password" minlength="6" aria-label="Nueva clave" required>' +
        '<div class="ui-botones"><button type="button" data-no>Volver</button><button type="submit" class="ui-si">Guardar clave</button></div></form>', function (r) { ok(typeof r === 'string' ? r : null); });
      var inp = v.f.querySelector('input');
      v.f.querySelector('[data-no]').onclick = function () { v.cerrar(null); };
      v.f.querySelector('form').onsubmit = function (e) { e.preventDefault(); if (inp.value.length >= 6) v.cerrar(inp.value); };
      inp.focus();
    });
  }
  function verFoto(src, titulo, pie) {
    var v = abrir('<div class="ui-visor"><div class="ui-visor-cab"><b>' + esc(titulo || 'Foto') + '</b>' +
      '<button type="button" data-zoom aria-label="Acercar">Acercar</button><a download="comprobante.jpg" href="' + esc(src) + '">Descargar</a>' +
      '<button type="button" data-cerrar aria-label="Cerrar">Cerrar</button></div>' +
      '<div class="ui-marco"><img alt="' + esc(titulo || 'Foto') + '" src="' + esc(src) + '"></div>' + (pie ? '<div class="ui-visor-pie">' + esc(pie) + '</div>' : '') + '</div>', function () {});
    var marco = v.f.querySelector('.ui-marco'), z = v.f.querySelector('[data-zoom]');
    z.onclick = function () { var on = marco.classList.toggle('zoom'); z.textContent = on ? 'Ajustar' : 'Acercar'; };
    v.f.querySelector('img').ondblclick = function () { z.click(); };
    v.f.querySelector('[data-cerrar]').onclick = function () { v.cerrar(null); };
    v.f.querySelector('[data-cerrar]').focus();
  }
  g.UI = { confirmar: confirmar, pedirClave: pedirClave, verFoto: verFoto };
})(window);
