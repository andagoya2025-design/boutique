/* BOUTIQUE 2.10.0 · Subir comprobante: adaptado de MiPedido js/comprobante.js (3.1.82–3.1.89).
   Flujo: elegir foto → vista previa → número de transacción (opcional) → «Enviar comprobante» con barra honesta
   (no llega a 100 % hasta que el Cloud confirma). Se usa en checkout.html (pedido recién hecho) y en pedido.html. */
(function (g) {
  'use strict';
  var estado = {}, eligiendoHasta = 0;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function kb(n) { return n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
  function est(k) { return (estado[k] = estado[k] || {}); }
  function ocupado() { if (Date.now() < eligiendoHasta) return true; return Object.keys(estado).some(function (k) { return estado[k].preparando || estado[k].subiendo || estado[k].prep; }); }

  /* Achica en el teléfono (1600 px, JPG 82 %) para que suba rápido y pese menos de 2 MB. */
  function preparar(f) {
    return new Promise(function (ok, mal) {
      if (!f || !/^image\//.test(f.type || '')) return mal(new Error('Ese archivo no es una foto. Elige una imagen JPG o PNG.'));
      var lector = new FileReader(); lector.onerror = function () { mal(new Error('No se pudo leer la foto. Intenta con otra.')); };
      lector.onload = function (e) {
        var img = new Image(); img.onerror = function () { mal(new Error('Esa foto no se puede abrir. Intenta con otra.')); };
        img.onload = function () {
          var k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
          var url = c.toDataURL('image/jpeg', 0.82), b64 = url.split(',')[1];
          ok({ dataUrl: url, base64: b64, bytes: Math.round(b64.length * 3 / 4), original: f.size || 0 });
        };
        img.src = e.target.result;
      };
      lector.readAsDataURL(f);
    });
  }

  function html(clave, op) {
    op = op || {};
    return '<div class="cmp-card" data-cmp="' + esc(clave) + '">' +
      '<div class="cmp-tit">' + esc(op.titulo || 'Sube tu comprobante') + '<small>' + esc(op.sub || 'La tienda lo revisa y te confirma tu pago.') + '</small></div>' +
      '<label class="cmp-drop" data-cmp-drop><input type="file" accept="image/*" data-cmp-file aria-label="Elegir la foto del comprobante"><span data-cmp-info></span></label>' +
      '<p class="cmp-priv">Solo la tienda ve esta foto. Puedes tapar tu número de cuenta; deja visibles el monto y la fecha.</p>' +
      '<label class="cmp-ref-campo"><span>N.º de transacción (opcional)</span><input class="cmp-ref" type="text" inputmode="numeric" maxlength="40" placeholder="Ej.: 123456789" data-cmp-ref></label>' +
      '<div class="cmp-progreso oculto" data-cmp-prog role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-label="Enviando el comprobante"><i></i></div>' +
      '<button type="button" class="boton boton-oro ancho cmp-enviar" data-cmp-enviar disabled>Enviar comprobante</button>' +
      '<div data-cmp-msg aria-live="polite"></div></div>';
  }

  function pintar(card) {
    var k = card.getAttribute('data-cmp'), e = est(k);
    var info = card.querySelector('[data-cmp-info]'), drop = card.querySelector('[data-cmp-drop]'), btn = card.querySelector('[data-cmp-enviar]'), msg = card.querySelector('[data-cmp-msg]');
    if (e.preparando) { info.innerHTML = '<b>Preparando la foto…</b>'; drop.classList.remove('listo'); }
    else if (e.prep) {
      info.innerHTML = '<img class="cmp-mini" alt="Vista previa de tu comprobante" src="' + e.prep.dataUrl + '"><span><b>Foto lista · ' + kb(e.prep.bytes) + '</b>' +
        (e.prep.original > e.prep.bytes * 1.2 ? '<small>Achicada de ' + kb(e.prep.original) + ' para que suba rápido</small>' : '') + '<small>Toca para cambiarla</small></span>';
      drop.classList.add('listo');
    } else { info.innerHTML = '<span class="cmp-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg></span><span><b>Toma una foto o elige la imagen</b><small>JPG o PNG · también puedes arrastrarla aquí</small></span>'; drop.classList.remove('listo'); }
    btn.disabled = !(e.prep && !e.subiendo && !e.preparando);
    btn.textContent = e.subiendo ? 'Enviando…' : 'Enviar comprobante';
    msg.innerHTML = e.error ? '<div class="aviso-compra">' + esc(e.error) + '</div>' : e.ok ? '<div class="cmp-ok" role="status"><b>¡Recibimos tu comprobante!</b> La tienda revisa tu pago y te confirma.</div>' : '';
    card.classList.toggle('enviado', !!e.ok);
  }

  /* Barra honesta: sube sola hasta 92 % mientras espera; 100 % solo cuando el Cloud dice «ok». */
  function barra(card) {
    var p = card.querySelector('[data-cmp-prog]'), i = p.querySelector('i'), v = 0, t;
    p.classList.remove('oculto');
    function poner(x) { v = x; i.style.width = x + '%'; p.setAttribute('aria-valuenow', String(Math.round(x))); }
    poner(4); t = setInterval(function () { if (v < 92) poner(v + Math.max(0.6, (92 - v) * 0.07)); }, 200);
    return { fin: function (bien) { clearInterval(t); if (bien) { poner(100); setTimeout(function () { p.classList.add('oculto'); }, 900); } else { p.classList.add('oculto'); poner(0); } } };
  }

  function conectar(card, op) {
    var k = card.getAttribute('data-cmp'), e = est(k), inp = card.querySelector('[data-cmp-file]');
    function elegir(f) {
      e.token = (e.token || 0) + 1; var tk = e.token;
      e.prep = null; e.error = ''; e.ok = false; e.preparando = true; pintar(card);
      preparar(f).then(function (p) { if (tk !== e.token) return; e.prep = p; e.preparando = false; pintar(card); })
        .catch(function (err) { if (tk !== e.token) return; e.preparando = false; e.error = err.message; pintar(card); });
    }
    inp.addEventListener('click', function () { eligiendoHasta = Date.now() + 90000; });
    inp.addEventListener('change', function () { eligiendoHasta = 0; if (inp.files && inp.files[0]) elegir(inp.files[0]); inp.value = ''; });
    var drop = card.querySelector('[data-cmp-drop]');
    drop.addEventListener('dragover', function (ev) { ev.preventDefault(); drop.classList.add('encima'); });
    drop.addEventListener('dragleave', function () { drop.classList.remove('encima'); });
    drop.addEventListener('drop', function (ev) { ev.preventDefault(); drop.classList.remove('encima'); var f = ev.dataTransfer && ev.dataTransfer.files[0]; if (f) elegir(f); });
    card.querySelector('[data-cmp-enviar]').addEventListener('click', async function () {
      if (!e.prep || e.subiendo) return;
      var ref = String((card.querySelector('[data-cmp-ref]') || {}).value || '').replace(/[^\w\- ]/g, '').trim().slice(0, 40);
      e.subiendo = true; e.error = ''; pintar(card); var b = barra(card);
      try {
        var r = await op.subir(e.prep.base64, ref);
        if (!r || !r.ok) throw new Error((r && r.mensaje) || 'No se pudo enviar. Intenta de nuevo.');
        b.fin(true); e.subiendo = false; e.prep = null; e.ok = true; pintar(card);
        if (op.alTerminar) op.alTerminar(r);
      } catch (err) { b.fin(false); e.subiendo = false; e.error = err && err.message && !/fetch|network/i.test(err.message) ? err.message : 'No pudimos conectar. Revisa tu internet e intenta de nuevo.'; pintar(card); }
    });
    pintar(card);
  }

  g.BoutiqueComprobante = { html: html, conectar: conectar, ocupado: ocupado, preparar: preparar };
})(window);
