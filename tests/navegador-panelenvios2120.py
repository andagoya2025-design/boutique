"""Boutique 2.12.0 · panel: tipo de zona en Pagos y envíos (se guarda en envio_tipos), pedido de paquetería con empresa + guía,
pedido local con «Enviar al repartidor por WhatsApp» (pedido, dirección, mapa y cobro)."""
import os, json
__file__ = os.path.abspath(__file__)
src = open(os.path.join(os.path.dirname(__file__), 'navegador-panel200.py')).read(); exec(src[:src.index('MEDIR =')])
ZONAS = [{'nombre': 'Norte', 'costo': 3, 'tiempo': '24 h'}, {'nombre': 'Otras provincias (Servientrega)', 'costo': 6.5, 'tiempo': '72 h'}, {'nombre': 'Daule', 'costo': 5, 'tiempo': '48 h'}]
PEDS = [{'numero': '0031', 'fecha': '2026-12-31T13:00:00Z', 'cliente': 'Ana Ruiz', 'telefono': '0991234567', 'items': [{'id': 'P1', 'nombre': 'Polo azul', 'cantidad': 1, 'subtotal': 19.9}], 'subtotal': 19.9, 'costo_envio': 5, 'total': 24.9, 'estado': 'verificado', 'entrega': 'envio', 'zona': 'Daule', 'ciudad': 'Daule', 'direccion': 'Av. Piedrahita y Calle 5', 'referencia': 'CI 0912345678 · casa verde', 'pago': 'contraentrega', 'codigo': 'x'},
        {'numero': '0030', 'fecha': '2026-12-31T12:00:00Z', 'cliente': 'Luis', 'telefono': '0997776666', 'items': [{'id': 'P2', 'nombre': 'Jean', 'cantidad': 2, 'subtotal': 69.8}], 'subtotal': 69.8, 'costo_envio': 3, 'total': 72.8, 'estado': 'verificado', 'entrega': 'envio', 'zona': 'Norte', 'direccion': 'Cdla. Kennedy mz 3', 'referencia': 'portón negro · https://maps.google.com/?q=-2.17,-79.92', 'pago': 'contraentrega', 'codigo': 'y'},
        {'numero': '0032', 'fecha': '2026-12-31T11:00:00Z', 'cliente': 'Marta', 'telefono': '0995554444', 'items': [{'id': 'P3', 'nombre': 'Blusa', 'cantidad': 1, 'subtotal': 25}], 'subtotal': 25, 'costo_envio': 5, 'total': 30, 'estado': 'nuevo', 'entrega': 'envio', 'zona': 'Daule', 'ciudad': 'Daule', 'direccion': 'Calle 9', 'referencia': 'CI 0912345678', 'pago': 'transferencia', 'comprobante_url': 'https://drive.google.com/x', 'codigo': 'z'}]
with sync_playwright() as p:
    nav = p.chromium.launch(); g = globals(); g['nav'] = nav
    for ancho in (390, 1280):
        pg, err, E, ctx = correr('2.2.0', ancho=ancho, alto=900)
        guardado = {}; estados = []
        def extra(r):
            u = r.request.url; c = {}
            try: c = json.loads(r.request.post_data or '{}')
            except Exception: pass
            a = c.get('accion') or (u.split('accion=')[1].split('&')[0] if 'accion=' in u else '')
            if a in ('configuracion', 'configuracionAdmin'):
                return r.fulfill(body=json.dumps({'ok': True, 'data': {'nombre_tienda': 'Urbana', 'version': '2.2.0', 'envio_zonas': json.dumps(ZONAS), 'envio_tipos': json.dumps({'Daule': 'paqueteria'}), 'cuentas_bancarias': '[]', 'pago_transferencia': 'no', 'retiro_tienda': 'si', 'cupones': '[]'}}), content_type='application/json')
            if a == 'pedidosAdmin': return r.fulfill(body=json.dumps({'ok': True, 'data': PEDS, 'resumen': {'nuevos': 0, 'ultimo': '0031', 'semana': [], 'mas_vendidos': []}}), content_type='application/json')
            if a == 'actualizarConfiguracion': guardado.update(c.get('valores') or {}); return r.fulfill(body=json.dumps({'ok': True}), content_type='application/json')
            if a == 'estadoPedido': estados.append(c); return r.fulfill(body=json.dumps({'ok': True, 'mensaje': 'Listo'}), content_type='application/json')
            return r.fallback()
        pg.route('https://script.google.com/**', extra); pg.evaluate("window.panelOlvidar && panelOlvidar(); if (typeof configActual === 'object' && configActual) configActual.envio_tipos = JSON.stringify({Daule: 'paqueteria'})"); pg.wait_for_timeout(300)
        # Pagos y envíos: tipo por zona
        pg.evaluate("mostrarSeccion('seccionVentas')"); pg.wait_for_timeout(1500)
        tipos = pg.eval_on_selector_all('#zonasAdmin select[data-k="tipo"]', 'e=>e.map(x=>x.value)')
        ok(tipos == ['local', 'paqueteria', 'paqueteria'], f'{ancho}: cada zona muestra cómo se entrega (Norte local, Servientrega y Daule paquetería) {tipos}')
        pg.select_option('#zonasAdmin select[data-k="tipo"] >> nth=0', 'paqueteria'); pg.select_option('#zonasAdmin select[data-k="tipo"] >> nth=0', 'local')
        pg.select_option('#zonasAdmin select[data-k="tipo"] >> nth=1', 'local')
        ok(pg.is_visible('#vTopeCE') and pg.input_value('#vTopeCE') == '', f'{ancho}: «Contra entrega hasta» vacío por defecto (sin límite, como antes)')
        pg.fill('#vTopeCE', '40')
        pg.evaluate("guardarVentas()"); pg.wait_for_timeout(800)
        ok(guardado.get('contraentrega_tope') == '40', f'{ancho}: se guarda el tope de contra entrega {guardado.get("contraentrega_tope")!r}')
        ok(json.loads(guardado.get('envio_tipos', '{}')) == {'Norte': 'local', 'Otras provincias (Servientrega)': 'local', 'Daule': 'paqueteria'} and all(set(z) == {'nombre', 'costo', 'tiempo'} for z in guardado.get('envio_zonas', [])), f'{ancho}: se guarda envio_tipos y las zonas quedan igual que antes para el Cloud {guardado.get("envio_tipos")}')
        if ancho == 390: pg.screenshot(path=SAL + 'penv_zonas_390.png', full_page=True)
        # Pedidos
        pg.evaluate("panelOlvidar(); mostrarSeccion('seccionPedidos')"); pg.wait_for_timeout(1500)
        t31 = pg.locator('.ped-tarjeta:has-text("#0031")'); t30 = pg.locator('.ped-tarjeta:has-text("#0030")')
        ok('Paquetería · Daule' in t31.text_content() and 'Recibe CI 0912345678' in t31.text_content() and t31.locator('[data-guia-emp]').count() == 1, f'{ancho}: pedido de paquetería con ciudad, cédula y elección de paquetería')
        ok('Motorizado · Norte' in t30.text_content() and t30.locator('[data-repartidor]').count() == 1 and t30.locator('[data-guia-emp]').count() == 0 and t30.locator('[data-guia]').count() == 1, f'{ancho}: pedido local con «Enviar al repartidor» (la guía opcional se mantiene, como antes)')
        pg.evaluate("window.__abierto=[]; window.open=(u)=>{__abierto.push(u); return null;}")
        t30.locator('[data-repartidor]').click(); pg.wait_for_timeout(200)
        ok(pg.evaluate("__abierto.filter(x=>x&&x.indexOf('wa.me')>-1).length") == 1, f'{ancho}: un toque abre UN solo WhatsApp {pg.evaluate("JSON.stringify(__abierto.map(x=>x?String(x).slice(0,20):x))")}')
        u = pg.evaluate("(__abierto.filter(x=>x&&x.indexOf('wa.me')>-1)[0])||''"); import urllib.parse as up; txt = up.unquote(u.split('text=')[1]) if 'text=' in u else ''
        ok(u.startswith('https://wa.me/?text=') and '#0030' in txt and 'https://maps.google.com/?q=-2.17,-79.92' in txt and 'Cobrar al entregar: $72.80' in txt and 'portón negro' in txt, f'{ancho}: mensaje al repartidor con pedido, mapa, referencia y cobro: {txt!r}')
        if ancho == 390: pg.screenshot(path=SAL + 'penv_pedidos_390.png', full_page=True)
        t31.locator('[data-guia-emp]').select_option('Servientrega'); t31.locator('[data-guia]').fill('1234 5678 90')
        t31.locator('[data-p2="enviado"]').click(); pg.wait_for_timeout(800)
        ok(estados and estados[-1].get('guia') == 'Servientrega · 1234 5678 90' and estados[-1].get('estado') == 'enviado', f'{ancho}: «Marcar enviado» guarda «Servientrega · guía» {estados[-1] if estados else None}')
        # Verificar pago con foto → recuerda revisar el banco; «Volver» no guarda
        n0 = len(estados); t32 = pg.locator('.ped-tarjeta:has-text("#0032")')
        t32.locator('[data-p2="verificado"]').click(); pg.wait_for_timeout(300)
        caja = pg.text_content('.ui-caja') if pg.locator('.ui-caja').count() else ''
        ok('Revise en su banco que llegaron $30.00' in caja.replace('$ ', '$') and 'puede ser falsa o repetida' in caja, f'{ancho}: al verificar con foto, recuerda revisar el banco {caja[:90]!r}')
        if ancho == 390: pg.screenshot(path=SAL + 'penv_banco_390.png')
        pg.click('.ui-caja [data-no]'); pg.wait_for_timeout(300)
        ok(len(estados) == n0, f'{ancho}: «Volver» no marca pagado')
        t32.locator('[data-p2="verificado"]').click(); pg.wait_for_timeout(300); pg.click('.ui-caja [data-si]'); pg.wait_for_timeout(800)
        ok(len(estados) == n0 + 1 and estados[-1].get('estado') == 'verificado', f'{ancho}: «Sí, ya llegó» marca pagado')
        ok(not err, f'{ancho}: sin errores {err[:2]}')
        ctx.close()
print('FALLAS', len(F))
