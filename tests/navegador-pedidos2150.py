"""Boutique 2.15.0 · pedido enviado que no se recibió, anular sin «Confirmado» viejo, totales al instante, guía a medio escribir y casillas dentro de su cuadro."""
import os, json, time
__file__ = os.path.abspath(__file__)
src = open(os.path.join(os.path.dirname(__file__), 'navegador-panel200.py')).read(); exec(src[:src.index('MEDIR =')])
def ped(n, est, **k): return dict({'numero': n, 'fecha': '2026-12-31T13:00:00Z', 'cliente': 'Cliente ' + n, 'telefono': '0991234567', 'items': [{'id': 'P1', 'nombre': 'Polo', 'cantidad': 1, 'subtotal': 10}], 'subtotal': 10, 'costo_envio': 0, 'total': 10, 'estado': est, 'entrega': 'envio', 'zona': 'Norte', 'direccion': 'Calle 1', 'referencia': '', 'pago': 'contraentrega', 'codigo': 'x'}, **k)
ZON = [{'nombre': 'Norte', 'costo': 3, 'tiempo': '24 h'}, {'nombre': 'Cuenca', 'costo': 6, 'tiempo': '72 h'}]
VEND = ('verificado', 'enviado', 'entregado')
with sync_playwright() as p:
    nav = p.chromium.launch()
    for ancho in (320, 390, 1280):
        D = {'peds': [ped('0006', 'nuevo'), ped('0005', 'verificado', zona='Cuenca', ciudad='Cuenca', pago='transferencia'), ped('0004', 'verificado'), ped('0003', 'enviado', pago='transferencia'), ped('0002', 'enviado', entrega='retiro', zona='', direccion=''), ped('0001', 'enviado')], 'envios': [], 'falla': False, 'lento': None}
        pg, err, E, ctx = correr('2.4.0', ancho=ancho, alto=900)
        def datos():
            v = sum(x['total'] for x in D['peds'] if x['estado'] in VEND); n = [x for x in D['peds'] if x['estado'] == 'nuevo']
            return json.dumps({'ok': True, 'data': D['peds'], 'resumen': {'hoy': v, 'mes': v, 'por_cobrar': len(n), 'nuevos': len(n), 'ultimo': '0006', 'semana': [], 'mas_vendidos': []}})
        def extra(r):
            u = r.request.url; c = {}
            try: c = json.loads(r.request.post_data or '{}')
            except Exception: pass
            a = c.get('accion') or (u.split('accion=')[1].split('&')[0] if 'accion=' in u else '')
            if a in ('configuracion', 'configuracionAdmin'): return r.fulfill(body=json.dumps({'ok': True, 'data': {'nombre_tienda': 'Prueba', 'version': '2.4.0', 'envio_zonas': json.dumps(ZON), 'envio_tipos': json.dumps({'Cuenca': 'paqueteria'})}}), content_type='application/json')
            if a == 'pedidosAdmin':
                if D['lento'] == 'pedir': D['lento'] = (r, datos()); return
                return r.fulfill(body=datos(), content_type='application/json')
            if a == 'estadoPedido':
                D['envios'].append(c)
                if D.get('guarda') == 'pedir': D['guarda'] = r; return
                if D['falla']: return r.fulfill(body=json.dumps({'ok': False, 'mensaje': 'No se pudo.'}), content_type='application/json')
                for x in D['peds']:
                    if x['numero'] == c['numero']: x['estado'] = c['estado']
                return r.fulfill(body=json.dumps({'ok': True, 'mensaje': 'Pedido #' + c['numero'] + ': ' + c['estado'] + '.'}), content_type='application/json')
            return r.fallback()
        pg.route('https://script.google.com/**', extra)
        pg.evaluate("window.panelOlvidar && panelOlvidar(); if (typeof configActual==='object'&&configActual) { configActual.envio_zonas=" + json.dumps(json.dumps(ZON)) + "; configActual.envio_tipos='{\"Cuenca\":\"paqueteria\"}'; } mostrarSeccion('seccionPedidos')"); pg.wait_for_timeout(1000)
        t = lambda n: pg.locator(f'.ped-tarjeta:has-text("#{n}")'); hoy = lambda: pg.text_content('#kpiHoy').replace(' ', '')
        est = lambda n: t(n).locator('.est').text_content()
        ok(hoy() == '$50.00', f'{ancho}: vendido al entrar {hoy()}')
        # totales al instante
        t('0006').locator('[data-p2="verificado"]').click(); pg.wait_for_timeout(500)
        ok(est('0006') == 'Confirmado' and hoy() == '$60.00' and pg.text_content('#kpiCobrar') == '0', f'{ancho}: al confirmar los totales cambian solos {hoy()}')
        # guía a medio escribir
        t('0005').locator('[data-guia-emp]').select_option(index=2); emp = t('0005').locator('[data-guia-emp]').input_value()
        t('0005').locator('[data-guia]').fill('99 "x" <b>12'); pg.evaluate('cargarPedidos()'); pg.wait_for_timeout(300)
        ok(t('0005').locator('[data-guia]').input_value() == '99 "x" <b>12' and t('0005').locator('[data-guia-emp]').input_value() == emp, f'{ancho}: la guía y la empresa ({emp}) siguen después de actualizar')
        pg.click('[data-fp="nuevo"]'); pg.click('[data-fp="todos"]')
        ok(t('0005').locator('[data-guia]').input_value().startswith('99'), f'{ancho}: la guía sigue después de cambiar de filtro'); ok(t('0004').locator('[data-guia]').input_value() == '', f'{ancho}: la guía no pasa a otro pedido')
        # falla del guardado: el botón vuelve y la guía queda
        D['falla'] = True; t('0005').locator('[data-p2="enviado"]').click(); pg.wait_for_timeout(300); D['falla'] = False
        b = t('0005').locator('[data-p2="enviado"]'); ok(b.text_content() == 'Marcar enviado' and b.is_enabled() and t('0005').locator('[data-guia]').input_value().startswith('99'), f'{ancho}: si no se guarda, el botón vuelve y la guía queda')
        b.click(); pg.wait_for_timeout(300); ok(D['envios'][-1].get('guia', '').startswith(emp + ' · 99') and est('0005') == 'Enviado', f'{ancho}: se envía la guía completa')
        # anular con la lista repintada mientras pregunta y una lectura vieja que llega tarde
        t('0004').locator('[data-p2="cancelado"]').click(); pg.wait_for_selector('.ui-caja'); ok('stock vuelve' in pg.text_content('.ui-caja'), f'{ancho}: anular normal igual que antes')
        pg.evaluate('cargarPedidos()'); pg.wait_for_timeout(200)
        D['lento'] = 'pedir'; pg.evaluate('panelOlvidar(); void cargarPedidos()'); pg.wait_for_timeout(200); vieja = D['lento']; D['lento'] = None
        pg.click('.ui-caja [data-si]'); pg.wait_for_timeout(500); a1 = est('0004'); vieja[0].fulfill(body=vieja[1], content_type='application/json'); pg.wait_for_timeout(400)
        ok(a1 == 'Cancelado' and est('0004') == 'Cancelado' and hoy() == '$50.00', f'{ancho}: anulado se ve «Cancelado» ya y no vuelve atrás ({a1}, {est("0004")}, {hoy()})')
        # no recibido
        for n, boton, trozos in (('0001', 'No lo recibió', ['no recibió', 'vuelta']), ('0002', 'No lo retiró', ['no retiró']), ('0003', 'No lo recibió', ['devolución del dinero'])):
            b = t(n).locator('[data-p2="cancelado"]'); k = len(D['envios']); ok(b.text_content() == boton and t(n).locator('[data-p2="entregado"]').count() == 1, f'{ancho}: #{n} ofrece «{boton}» y «Marcar entregado»')
            b.click(); pg.wait_for_selector('.ui-caja'); tx = pg.text_content('.ui-caja'); ok(all(z in tx for z in trozos) and 'vuelve al stock' in tx, f'{ancho}: #{n} pregunta clara')
            if n == '0003': pg.screenshot(path=SAL + f'p215_pregunta_{ancho}.png')
            pg.click('.ui-caja [data-no]'); pg.wait_for_timeout(150); ok(len(D['envios']) == k, f'{ancho}: #{n} «Volver» no cambia nada')
        pg.screenshot(path=SAL + f'p215_pedidos_{ancho}.png', full_page=True)
        # una lectura que cae justo mientras se guarda
        D['guarda'] = 'pedir'; t('0006').locator('[data-p2="enviado"]').click(); pg.wait_for_timeout(200); pg.evaluate('void cargarPedidos()'); pg.wait_for_timeout(300)
        D['peds'][0]['estado'] = 'enviado'; D['guarda'].fulfill(body=json.dumps({'ok': True, 'mensaje': 'Listo'}), content_type='application/json'); D['guarda'] = None; pg.wait_for_timeout(500)
        ok(est('0006') == 'Enviado', f'{ancho}: una lectura durante el guardado no lo devuelve ({est("0006")})')
        antes = hoy(); t('0001').locator('[data-p2="cancelado"]').click(); pg.click('.ui-caja [data-si]'); pg.wait_for_timeout(500)
        ok(est('0001') == 'Cancelado' and antes == '$50.00' and hoy() == '$40.00' and D['envios'][-1]['estado'] == 'cancelado', f'{ancho}: no recibido → cancelado y se resta de lo vendido {antes}→{hoy()}')
        t('0002').locator('[data-p2="entregado"]').click(); pg.wait_for_timeout(400); ok(est('0002') == 'Entregado' and t('0002').locator('[data-p2="cancelado"]').count() == 0, f'{ancho}: entregado igual que antes')
        m = pg.evaluate("({w:document.documentElement.scrollWidth,f:Math.min(...[...document.querySelectorAll('.ped-acc *')].map(e=>parseFloat(getComputedStyle(e).fontSize)))})"); ok(m['w'] <= ancho and m['f'] >= 13 and not err, f'{ancho}: sin desborde, letra 13+, sin errores {m} {err[:1]}')
        if ancho == 390: # refresco automático de 30 s mientras escribe
            D['peds'][2]['estado'] = 'verificado'; pg.evaluate('cargarPedidos()'); pg.wait_for_timeout(300); g = t('0004').locator('[data-guia]'); g.click(); pg.keyboard.type('abc'); pg.wait_for_timeout(31000); pg.keyboard.type('def')
            ok(g.input_value() == 'abcdef', f'refresco de 30 s no interrumpe la guía {g.input_value()!r}')
        ctx.close()
    # casillas del pago
    for w in (320, 340, 360, 390, 412, 480, 560, 561, 600, 640, 700, 768, 820, 900, 901, 1024, 1100, 1280, 1600):
        ctx = nav.new_context(viewport={'width': w, 'height': 900}); pg = ctx.new_page(); pg.route('https://**', lambda r: r.abort())
        pg.goto(B + 'producto.html?muestra=urbana&id=MU-04'); pg.wait_for_timeout(500)
        tl = pg.locator('button:has-text("Comprar ahora"):visible').first
        for s in ('[data-talla]', '[data-color]'):
            if pg.locator(s + ':visible').count(): pg.locator(s + ':visible').first.click()
        tl.click(); pg.wait_for_timeout(700)
        e = pg.locator('label:has-text("Envío a domicilio")'); e.first.click() if e.count() else None; pg.wait_for_timeout(200)
        z = pg.locator('label:has-text("Servientrega")'); z.first.click() if z.count() else None; pg.wait_for_timeout(200)
        R = pg.evaluate("[...document.querySelectorAll('.campos2 input,.campos2 select')].filter(e=>e.offsetParent).map(e=>{const a=e.getBoundingClientRect(),c=e.closest('.caja-paso').getBoundingClientRect();return Math.round(Math.min(c.right-a.right,a.left-c.left))})")
        ok(len(R) >= 4 and min(R) >= 12 and pg.evaluate('document.documentElement.scrollWidth') <= w, f'{w}: {len(R)} casillas dentro de su cuadro {R}')
        if w in (320, 390, 600, 1280): pg.screenshot(path=SAL + f'p215_pago_{w}.png', full_page=True)
        ctx.close()
    nav.close()
print('FALLAS', len(F))
