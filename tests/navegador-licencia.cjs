'use strict';
// BOUTIQUE 1.2.0 — licencia IAS en el instalador (validar + amarrar en la tienda IASYN) y licencia al usar.
// Servidor local y SOLO datos ficticios: la tienda IASYN y la hoja de la tienda se simulan con page.route.
// Uso: node tests/navegador-licencia.cjs   (necesita playwright)
const fs = require('node:fs'), http = require('node:http'), path = require('node:path'), assert = require('node:assert/strict');
const pw = require('playwright');
const RAIZ = path.join(__dirname, '..');
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png' };
const TIENDA = /const TIENDA = "([^"]+)"/.exec(fs.readFileSync(path.join(RAIZ, 'instalar.html'), 'utf8'))[1];
assert.equal(TIENDA, /var TIENDA = '([^']+)'/.exec(fs.readFileSync(path.join(RAIZ, 'js/licencia.js'), 'utf8'))[1], 'misma tienda en el instalador y en la licencia');
const ID = 'AKfycbxPRUEBA_tienda_ficticia_1234567890', EXEC = 'https://script.google.com/macros/s/' + ID + '/exec';
function servidor() { return new Promise(ok => { const s = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p === '/') p = '/index.html'; const f = path.join(RAIZ, p); if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('no'); } r.writeHead(200, { 'Content-Type': tipos[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, '127.0.0.1', () => ok(s)); }); }
const LIC = { vigente: { ok: true, estado: 'vigente', color: 'verde', mensaje: 'Licencia al día.', whatsapp: '593990000000' }, aviso: { ok: true, estado: 'aviso', color: 'amarillo', mensaje: 'Tu licencia vence en 2 días. Renuévala para seguir sin pausas.', whatsapp: '593990000000' }, cerrada: { ok: true, estado: 'cerrada', color: 'rojo', mensaje: 'Tu licencia está en pausa. Escríbenos para activarla.', whatsapp: '593990000000' }, no_existe: { ok: false, estado: 'no_existe' } };
async function lanzar() { try { return await pw.chromium.launch(); } catch (e) { return pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' }); } }
(async () => {
  const s = await servidor(), base = 'http://127.0.0.1:' + s.address().port + '/'; const nav = await lanzar(); let n = 0;
  async function contexto({ estado = 'vigente', tiendaCae = false, ancho = 390, amarre = 'ok', version = '2.3.0' } = {}) {
    const ctx = await nav.newContext({ viewport: { width: ancho, height: 800 } }), log = { tienda: [], lic: [], hoja: [] }, hoja = { instalado: false };
    await ctx.route('**/script.google.com/**', async route => {
      const req = route.request(), url = req.url(), sinQ = url.split('?')[0], j = b => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(b) });
      if (sinQ === TIENDA) {
        if (tiendaCae) return route.abort();
        const q = new URL(url).searchParams;
        if (req.method() === 'GET' && q.get('accion') === 'licencia') { log.lic.push(q.get('exec')); return j(LIC[estado]); }
        const d = JSON.parse(req.postData() || '{}'); log.tienda.push(d);
        if (d.accion === 'validarLicencia') { if (d.codigo === 'IAS-261207-PEDID') return j({ ok: true, producto: 'MiPedido', producto_tipo: 'pedidos' }); if (d.codigo === 'IAS-261207-CERRA') return j({ ok: false, mensaje: 'Tu licencia está en pausa. Escríbenos para activarla.' }); return j({ ok: true, producto: 'Boutique (tienda de ropa)', producto_tipo: 'tienda', cliente: 'Moda Prueba', vence: '2027-12-07' }); }
        if (d.accion === 'amarrarLicencia') return amarre === 'ok' ? j({ ok: true, codigo: d.codigo }) : j({ ok: false, mensaje: 'Esta licencia ya está instalada' });
        return j({ ok: false });
      }
      if (sinQ === EXEC) { log.hoja.push(req.method()); if (req.method() === 'GET') return j({ ok: true, sistema: 'BOUTIQUE', version: version, instalado: hoja.instalado, nombre_tienda: hoja.instalado ? 'Moda Prueba' : '' }); hoja.instalado = true; return j({ ok: true }); }
      return route.abort();
    });
    await ctx.route('https://api.qrserver.com/**', r => r.fulfill({ status: 200, contentType: 'image/png', body: fs.readFileSync(path.join(RAIZ, 'favicon.png')) }));
    return { ctx, log };
  }
  // ===== INSTALADOR =====
  { const { ctx, log } = await contexto(); const p = await ctx.newPage(); await p.goto(base + 'instalar.html?lic=IAS-261207-PEDID');
    await p.waitForFunction(() => /otro producto/.test(document.getElementById('aviso_licencia').textContent)); n++;
    await p.fill('#licencia', 'IAS-261207-CERRA'); await p.dispatchEvent('#licencia', 'change'); await p.waitForFunction(() => /pausa/.test(document.getElementById('aviso_licencia').textContent)); n++;
    await p.fill('#licencia', 'IAS-1'); await p.dispatchEvent('#licencia', 'change'); await p.waitForFunction(() => /IAS-261207-AB12C/.test(document.getElementById('aviso_licencia').textContent)); n++;
    await p.fill('#licencia', 'ias-261207-bout1'); await p.dispatchEvent('#licencia', 'change'); await p.waitForFunction(() => /Licencia válida/.test(document.getElementById('aviso_licencia').textContent)); n++;
    await p.fill('#exec', EXEC); await p.dispatchEvent('#exec', 'change'); await p.waitForFunction(() => /lista para instalar/.test(document.getElementById('aviso_exec').textContent));
    await p.fill('#nombre_tienda', 'Moda Prueba'); await p.fill('#whatsapp', '593990000001'); await p.fill('#usuario', 'ana'); await p.fill('#clave', 'claveprueba'); await p.fill('#clave2', 'claveprueba');
    await p.click('#btnInstalar'); await p.waitForSelector('#modal:not(.oculto)'); assert.match(await p.textContent('#resumen'), /IAS-261207-BOUT1/); await p.click('#btnConfirmar');
    await p.waitForSelector('#listo:not(.oculto)', { timeout: 15000 }); n++;
    const am = log.tienda.filter(d => d.accion === 'amarrarLicencia'); assert.equal(am.length, 1, 'amarra una vez'); assert.equal(am[0].codigo, 'IAS-261207-BOUT1'); assert.equal(am[0].url_exec, EXEC); n++;
    assert.doesNotMatch(await p.innerHTML('#enlaces'), /IAS-/, 'la licencia nunca va en los enlaces'); n++;
    await ctx.close(); }
  { const { ctx, log } = await contexto(); const p = await ctx.newPage(); await p.goto(base + 'instalar.html');
    await p.fill('#exec', EXEC); await p.dispatchEvent('#exec', 'change'); await p.waitForFunction(() => /lista para instalar/.test(document.getElementById('aviso_exec').textContent));
    await p.fill('#nombre_tienda', 'Moda Prueba'); await p.fill('#whatsapp', '593990000001'); await p.fill('#usuario', 'ana'); await p.fill('#clave', 'claveprueba'); await p.fill('#clave2', 'claveprueba');
    await p.click('#btnInstalar'); await p.waitForTimeout(600); assert.ok(await p.isHidden('#modal'), 'sin licencia no deja instalar'); assert.equal(log.hoja.filter(m => m === 'POST').length, 0); n++;
    await ctx.close(); }
  { const { ctx, log } = await contexto({ tiendaCae: true }); const p = await ctx.newPage(); await p.goto(base + 'instalar.html?lic=IAS-261207-BOUT1');
    await p.waitForFunction(() => /No pudimos revisar tu licencia/.test(document.getElementById('aviso_licencia').textContent), null, { timeout: 20000 }); n++;
    await ctx.close(); }
  // ===== LICENCIA AL USAR =====
  for (const est of ['vigente', 'no_existe']) { const { ctx, log } = await contexto({ estado: est }); const p = await ctx.newPage(); const err = []; p.on('pageerror', e => err.push(String(e)));
    await p.goto(base + 'admin.html?x=' + ID); await p.waitForTimeout(900); assert.equal(await p.locator('#iasynLicPausa, #iasynLicAviso').count(), 0, est); assert.deepEqual(log.lic, [EXEC], 'pregunta con SU /exec');
    assert.deepEqual(err.filter(e => /licencia|IASYNLic/i.test(e)), []); n++; await ctx.close(); }
  { const { ctx } = await contexto({ estado: 'aviso' }); const p = await ctx.newPage(); await p.goto(base + 'admin.html?x=' + ID); await p.waitForTimeout(900);
    assert.match(await p.textContent('#iasynLicAviso'), /vence en 2 días/); await p.goto(base + 'index.html?x=' + ID); await p.waitForTimeout(900); assert.equal(await p.locator('#iasynLicAviso').count(), 0, 'clientes sin aviso'); n++; await ctx.close(); }
  for (const ancho of [320, 1280]) { const { ctx } = await contexto({ estado: 'cerrada', ancho }); const p = await ctx.newPage();
    await p.goto(base + 'admin.html?x=' + ID); await p.waitForTimeout(900); assert.match(await p.textContent('#iasynLicPausa'), /Tu licencia está pausada/);
    const b = await p.locator('#iasynLicPausa .il-caja').boundingBox(); assert.ok(b.x >= 0 && b.width <= ancho);
    for (const pg of ['index.html', 'catalogo.html']) { await p.goto(base + pg + '?x=' + ID); await p.waitForTimeout(900); const t = await p.textContent('#iasynLicPausa'); assert.match(t, /No disponible/); assert.doesNotMatch(t, /licencia/i); }
    if (ancho === 320) await p.screenshot({ path: '/tmp/boutique-licencia-320.png' }); n++; await ctx.close(); }
  // ===== 2.6.0 =====
  { const { ctx, log } = await contexto({ amarre: 'rechaza' }); const p = await ctx.newPage(); await p.goto(base + 'instalar.html?lic=IAS-261207-BOUT1');
    await p.waitForFunction(() => /Licencia válida/.test(document.getElementById('aviso_licencia').textContent));
    await p.fill('#exec', EXEC); await p.dispatchEvent('#exec', 'change'); await p.waitForFunction(() => /lista para instalar/.test(document.getElementById('aviso_exec').textContent));
    await p.fill('#nombre_tienda', 'Moda Prueba'); await p.fill('#whatsapp', '0990000001'); await p.fill('#usuario', 'ana'); await p.fill('#clave', 'claveprueba'); await p.fill('#clave2', 'claveprueba');
    await p.click('#btnInstalar'); await p.waitForSelector('#modal:not(.oculto)'); assert.match(await p.textContent('#resumen'), /593990000001/, 'WhatsApp 09 → 593'); await p.click('#btnConfirmar');
    await p.waitForFunction(() => /otra tienda/.test(document.getElementById('aviso_licencia').textContent), null, { timeout: 15000 });
    assert.ok(await p.isHidden('#listo'), 'sin amarre no dice «lista»'); assert.equal(log.hoja.filter(m => m === 'POST').length, 0, 'la hoja no se tocó'); n++;
    await p.screenshot({ path: '/tmp/b260_licencia_usada_390.png' }); await ctx.close(); }
  { const { ctx, log } = await contexto({ version: '1.1.0' }); const p = await ctx.newPage(); await p.goto(base + 'instalar.html');
    await p.fill('#exec', EXEC); await p.dispatchEvent('#exec', 'change'); await p.waitForFunction(() => /script viejo/.test(document.getElementById('aviso_exec').textContent)); n++; await ctx.close(); }
  { const { ctx } = await contexto({ estado: 'cerrada' }); const p = await ctx.newPage(); await p.goto(base + 'admin.html?x=' + ID); await p.waitForTimeout(900);
    await p.click('#iasynLicVer'); await p.waitForTimeout(200); assert.equal(await p.locator('#iasynLicPausa').count(), 0, 'puede entrar a ver'); assert.match(await p.textContent('#iasynLicAviso'), /ver y descargar/); n++; await ctx.close(); }
  { const { ctx } = await contexto(); const p = await ctx.newPage(); const err = []; p.on('pageerror', e => err.push(String(e)));
    for (const pg of ['index.html', 'catalogo.html', 'admin.html']) { await p.goto(base + pg + '?x=AKfyCORTADO'); await p.waitForTimeout(700); assert.match(await p.textContent('body'), /Este enlace está incompleto/, pg); }
    await p.screenshot({ path: '/tmp/b260_enlace_roto_390.png' }); n++;
    await p.goto(base + 'index.html?x=' + ID); await p.waitForTimeout(900);
    const man = await p.getAttribute('link[rel="manifest"]', 'href'); const m = JSON.parse(decodeURIComponent(man.split(',')[1]));
    assert.ok(m.start_url.includes('x=' + ID) && m.start_url.startsWith(base + 'index.html'), 'app instalada abre ESTA tienda: ' + m.start_url); assert.ok(m.icons[0].src.startsWith('http')); n++;
    await p.goto(base + 'admin.html?x=' + ID); await p.waitForTimeout(900); const m2 = JSON.parse(decodeURIComponent((await p.getAttribute('link[rel="manifest"]', 'href')).split(',')[1]));
    assert.ok(m2.start_url.includes('admin.html') && m2.start_url.includes('x=' + ID)); assert.ok((await p.getAttribute('a.enlace-ver', 'href')).includes('x=' + ID), 'Ver cómo lo ve el cliente con su ?x'); n++;
    await p.goto(base + 'index.html'); await p.waitForTimeout(500); assert.equal(await p.getAttribute('link[rel="manifest"]', 'href'), 'manifest.webmanifest', 'original sin cambios'); n++;
    await ctx.close(); }
  await nav.close(); s.close(); console.log('BOUTIQUE licencia: ' + n + ' grupos de comprobaciones correctos');
})().catch(e => { console.error(e); process.exit(1); });
