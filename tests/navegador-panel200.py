"""Boutique 2.0.0 · panel premium con script falso 2.0.0 (y 1.3.0): menú, inicio, galería, 3 pasos, stock por talla y color,
pedidos con comprobante/envío/WhatsApp, aviso de pedido nuevo, clientes, reportes, pagos y envíos, mi tienda."""
import os, json, threading, http.server, functools, base64, urllib.parse
from playwright.sync_api import sync_playwright
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SAL = os.environ.get('SALIDA', '/tmp') + '/'
H = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(type('S', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None}), directory=RAIZ))
threading.Thread(target=H.serve_forever, daemon=True).start()
B = f'http://127.0.0.1:{H.server_address[1]}/'; F = []
def ok(c, m): print(('✅ ' if c else '❌ ') + m); (None if c else F.append(m))
JPG = base64.b64decode('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=')
open('/tmp/foto.png', 'wb').write(base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='))
FOTOS = {'P1': 'muestra/urbana/polo_azul_marino-m.jpg', 'P2': 'muestra/urbana/jean_recto_azul_oscuro-m.jpg', 'P3': 'muestra/urbana/vestido_midi_negro-m.jpg'}
def correr(version, rol='admin', ancho=1280, alto=900):
    E = {'subidas': 0, 'producto': None, 'config': None, 'estados': [], 'ultimo': '0002'}
    PROD = [{'id_producto': 'P1', 'codigo_producto': 'P0001', 'nombre': 'Polo azul', 'categoria': 'Hombre', 'precio': 19.9, 'precio_oferta': 15.9, 'stock': 5, 'estado': 'activo', 'destacado': 'si', 'talla': 'M · L', 'imagen_principal_url': B + FOTOS['P1'], 'galeria': [], 'colores': [{'nombre': 'Azul', 'hex': '#112244', 'imagen': B + FOTOS['P1']}, {'nombre': 'Vino', 'hex': '#6e1a2b', 'imagen': ''}], 'combina': [], 'stock_variantes': {'M|Azul': 2, 'L|Azul': 1, 'M|Vino': 2, 'L|Vino': 0}},
            {'id_producto': 'P2', 'codigo_producto': 'P0002', 'nombre': 'Jean <b>recto</b>', 'categoria': 'Jeans', 'precio': 34.9, 'stock': 1, 'estado': 'activo', 'imagen_principal_url': B + FOTOS['P2']},
            {'id_producto': 'P3', 'codigo_producto': 'P0003', 'nombre': 'Vestido', 'categoria': 'Mujer', 'precio': 30, 'stock': 0, 'estado': 'agotado', 'imagen_principal_url': B + FOTOS['P3']}]
    PED = [{'numero': '0002', 'fecha': '2026-12-22T21:42:00Z', 'cliente': 'María <img src=x onerror=alert(1)>', 'telefono': '0991112222', 'items': [{'id': 'P1', 'nombre': 'Polo azul', 'talla': 'L', 'color': 'Vino', 'cantidad': 2, 'subtotal': 31.8}], 'subtotal': 31.8, 'costo_envio': 3, 'descuento': 0, 'total': 34.8, 'estado': 'nuevo', 'entrega': 'envio', 'zona': 'Norte', 'direccion': 'Av. 1', 'referencia': 'portón negro · https://maps.google.com/?q=-2.17,-79.92', 'pago': 'transferencia', 'comprobante_url': 'https://drive.google.com/file/d/COMP/view', 'codigo': 'abc'},
           {'numero': '0001', 'fecha': '2026-12-22T15:00:00Z', 'cliente': 'Carla', 'telefono': '0993334444', 'items': [{'id': 'P2', 'nombre': 'Jean', 'cantidad': 1, 'subtotal': 34.9}], 'subtotal': 34.9, 'total': 34.9, 'estado': 'verificado', 'entrega': 'retiro', 'pago': 'tienda', 'comprobante_url': '', 'codigo': 'def'}]
    def r_(r):
        u = r.request.url; c = {}
        try: c = json.loads(r.request.post_data or '{}')
        except Exception: pass
        a = c.get('accion') or (u.split('accion=')[1].split('&')[0] if 'accion=' in u else '')
        CONF = {'nombre_tienda': 'Urbana', 'version': version, 'whatsapp': '593990000000', 'logo_url': '', 'barra_promo': 'Envíos', 'portadas': json.dumps([{'pc': B + 'muestra/urbana/portada_coleccion_pc.jpg', 'cel': '', 'titulo': 'Nueva', 'enlace': 'catalogo.html'}]), 'looks': '',
                'cuentas_bancarias': json.dumps([{'banco': 'Pichincha', 'tipo': 'Ahorros', 'numero': '2200', 'titular': 'Ana', 'cedula': ''}]), 'envio_zonas': json.dumps([{'nombre': 'Norte', 'costo': 3, 'tiempo': '24 h'}]), 'retiro_tienda': 'si', 'pago_transferencia': 'si', 'pago_contraentrega': 'si', 'pago_tienda': 'si', 'envio_gratis_desde': '', 'cupones': json.dumps([{'codigo': 'NAVIDAD10', 'tipo': '%', 'valor': 10, 'minimo': 0, 'activo': True, 'vence': ''}])}
        res = {'ok': True, 'resumen': {'hoy': 34.9, 'ayer': 20, 'mes': 34.9, 'pedidos_mes': 1, 'por_cobrar': 1, 'por_cobrar_total': 34.8, 'nuevos': 1, 'con_comprobante': 1, 'visitas_hoy': 12, 'ultimo': E['ultimo'],
               'semana': [{'fecha': '2026-12-%02d' % d, 'total': t, 'pedidos': 1 if t else 0} for d, t in zip(range(16, 23), [0, 10, 0, 25, 0, 15, 34.9])], 'mas_vendidos': [{'id': 'P2', 'nombre': 'Jean', 'cantidad': 1, 'total': 34.9}]}, 'data': PED}
        R = {'login': {'ok': True, 'token': 't', 'usuario': {'usuario': 'jose', 'rol': rol}}, 'configuracion': {'ok': True, 'data': {k: v for k, v in CONF.items() if k != 'cupones'}}, 'configuracionAdmin': {'ok': True, 'data': CONF},
             'productosAdmin': {'ok': True, 'data': PROD}, 'categoriasAdmin': {'ok': True, 'data': [{'id_categoria': 'C1', 'nombre': 'Hombre', 'estado': 'activo'}]}, 'categorias': {'ok': True, 'data': [{'nombre': 'Hombre'}, {'nombre': 'Jeans'}]},
             'pedidosAdmin': res, 'clientesAdmin': {'ok': True, 'data': [{'nombre': 'María', 'telefono': '0991112222', 'ciudad': 'Norte', 'pedidos': 2, 'total': 50, 'ultima': '2026-12-22T21:42:00Z'}]}}.get(a)
        if a == 'verComprobante': E.setdefault('vistos', []).append(c.get('numero')); R = {'ok': True, 'tipo': 'image/png', 'base64': 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'fecha': '2026-12-22T21:50:00Z'}
        if a == 'subirImagen': E['subidas'] += 1; R = {'ok': True, 'url': 'https://drive.google.com/file/d/N%d/view' % E['subidas']}
        if a in ('guardarProducto', 'actualizarProducto'): E['producto'] = c; R = {'ok': True}
        if a == 'actualizarConfiguracion': E['config'] = c.get('valores'); R = {'ok': True}
        if a == 'estadoPedido':
            for x in PED:
                if x['numero'] == c.get('numero'): x['estado'] = 'verificado' if c.get('estado') == 'pagado' else c.get('estado'); x['guia'] = c.get('guia') or x.get('guia', '')
        if a == 'estadoPedido': E['estados'].append((c.get('numero'), c.get('estado'), c.get('guia'))); R = {'ok': True, 'mensaje': 'Pedido #' + c.get('numero') + ': ' + c.get('estado') + '.'}
        r.fulfill(body=json.dumps(R or {'ok': True, 'data': []}), content_type='application/json', headers={'Access-Control-Allow-Origin': '*'})
    ctx = nav.new_context(viewport={'width': ancho, 'height': alto}); ctx.grant_permissions(['notifications'])
    pg = ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e))); pg.on('dialog', lambda d: (err.append('ventana del navegador: ' + d.message), d.accept()))
    pg.route('https://script.google.com/**', r_); pg.route('https://drive.google.com/**', lambda r: r.fulfill(body=JPG, content_type='image/jpeg'))
    pg.goto(B + 'admin.html'); pg.fill('#usuario', 'jose'); pg.fill('#clave', 'x'); pg.click('text=Ingresar'); pg.wait_for_timeout(1800)
    if globals().get('ESPERAR_DASH', True):
      try: pg.wait_for_function("(document.getElementById('dashNuevo')||{}).textContent && document.getElementById('dashNuevo').textContent.indexOf('Lo más vendido') > -1", timeout=8000)  # 2.11.0: espera a que se vaya el esqueleto (equipos lentos)
      except Exception: pass
    return pg, err, E, ctx
MEDIR = "(()=>({w:document.documentElement.scrollWidth}))()"
with sync_playwright() as p:
    nav = p.chromium.launch()
    pg, err, E, ctx = correr('2.2.0')
    ok(pg.is_visible('.lado-panel') and not pg.is_visible('.menu-abajo') and not pg.is_visible('#adminBox > .tabs'), 'computadora: menú al costado, sin botones viejos')
    ok('Cloud 2.2.0 ✓' in pg.text_content('#versionLado'), 'versión: ' + pg.text_content('#versionLado'))
    ok('$34.90' in pg.text_content('#dashNuevo') and 'Lo más vendido' in pg.text_content('#dashNuevo') and 'Poco stock' in pg.text_content('#dashNuevo'), 'inicio: ventas, más vendido y poco stock')
    ok(pg.eval_on_selector_all('.barras div', 'e=>e.length') == 7 and 'Deja tu tienda lista' in pg.text_content('#dashNuevo'), 'inicio: gráfico de 7 días y lista de tareas')
    ok(pg.text_content('.lado-panel .nav-cuenta') == '1', 'menú: 1 pedido nuevo')
    pg.screenshot(path=SAL + 'p200_inicio_1280.png')
    # aviso de pedido nuevo
    E['ultimo'] = '0003'; pg.evaluate("localStorage.setItem('boutique_ultimo_pedido_original','2')"); pg.wait_for_timeout(31500)
    ok(pg.is_visible('.aviso-nuevo') and '#0003' in pg.text_content('.aviso-nuevo'), 'aviso de pedido nuevo #0003')
    pg.click('.aviso-nuevo button'); pg.wait_for_timeout(900)
    # pedidos
    ok(pg.eval_on_selector_all('.ped-tarjeta', 'e=>e.length') == 2 and '<img' in pg.text_content('.ped-tarjeta'), 'pedidos: 2 tarjetas, nombre escapado')
    ok('Comprobante recibido' in pg.text_content('.ped-tarjeta') and pg.is_visible('.ped-comprobante') and 'Motorizado · Norte' in pg.text_content('.ped-tarjeta'), 'pedido con comprobante, envío y zona')
    wa = urllib.parse.unquote(pg.get_attribute('.ped-tarjeta .wa', 'href') or '')
    ok('wa.me/593991112222' in wa and 'pedido.html?n=0002' in wa, 'WhatsApp al cliente con enlace a su pedido')
    pg.screenshot(path=SAL + 'p200_pedidos_1280.png', full_page=True)
    pg.click('.ped-comprobante'); pg.wait_for_timeout(700)
    ok(pg.is_visible('.ui-visor img') and '#0002' in pg.text_content('.ui-visor') and E.get('vistos') == ['0002'], 'comprobante privado: se abre en el visor del panel')
    pg.screenshot(path=SAL + 'p220_visor_1280.png'); pg.click('.ui-visor [data-cerrar]'); pg.wait_for_timeout(200)
    ok(not pg.is_visible('.ui-fondo'), 'visor se cierra')
    n = len(E['estados']); pg.click('[data-num="0001"][data-p2="cancelado"]'); pg.wait_for_timeout(300)
    ok(pg.is_visible('.ui-caja') and 'Cancelar el pedido #0001' in pg.text_content('.ui-caja'), 'ventana premium para cancelar (sin confirm del navegador)')
    pg.screenshot(path=SAL + 'p220_confirmar_1280.png'); pg.click('.ui-caja [data-no]'); pg.wait_for_timeout(300)
    ok(len(E['estados']) == n, 'Volver no cancela')
    pg.click('[data-num="0002"][data-p2="verificado"]'); pg.wait_for_timeout(400)
    if pg.locator('.ui-caja [data-si]').count(): pg.click('.ui-caja [data-si]'); pg.wait_for_timeout(500)  # 2.12.0 · recuerda revisar el banco
    ok(('0002', 'verificado', None) in E['estados'], 'verificar pago')
    pg.fill('[data-guia="0002"]', 'SRV-9'); pg.click('[data-num="0002"][data-p2="enviado"]'); pg.wait_for_timeout(500)
    ok(('0002', 'enviado', 'SRV-9') in E['estados'], 'marcar enviado con guía')
    pg.click('[data-fp="enviado"]'); ok(pg.eval_on_selector_all('.ped-tarjeta', 'e=>e.length') == 1, 'filtro Enviados')
    # productos galería
    pg.click('.lado-panel [data-nav="seccionProductos"]'); pg.wait_for_timeout(600)
    ok(pg.eval_on_selector_all('.gp', 'e=>e.length') == 3 and 'Agotado' in pg.text_content('#galeriaProductos'), 'productos en galería (3), agotado marcado')
    pg.fill('#buscarGaleria', 'jean'); pg.wait_for_timeout(200); ok(pg.eval_on_selector_all('.gp', 'e=>e.length') == 1, 'buscador de productos'); pg.fill('#buscarGaleria', '')
    pg.click('[data-fg="poco"]'); ok(pg.eval_on_selector_all('.gp', 'e=>e.length') == 1, 'filtro poco stock'); pg.click('[data-fg="todos"]')
    pg.screenshot(path=SAL + 'p200_productos_1280.png')
    pg.click('[data-editar="P1"]'); pg.wait_for_timeout(500)
    ok(pg.is_visible('[data-paso-caja="1"]') and pg.is_visible('#btnGuardar'), 'editar abre paso 1 con Guardar')
    pg.click('#pasoSiguiente'); pg.wait_for_timeout(200)
    ok(pg.eval_on_selector_all('[data-sv]', 'e=>e.length') == 4 and pg.input_value('#stock') == '5', 'stock por talla y color: 4 casillas, total 5')
    pg.fill('[data-sv="L|Vino"]', '4'); pg.wait_for_timeout(100); ok(pg.input_value('#stock') == '9', 'total se suma solo (9)')
    pg.screenshot(path=SAL + 'p200_paso2_1280.png', full_page=True)
    pg.click('#btnGuardar'); pg.wait_for_timeout(700)
    d = E['producto'] or {}
    ok(d.get('stock_variantes', {}).get('L|Vino') == 4 and d.get('stock') == '9' and len(d.get('colores', [])) == 2, 'guarda stock por variante y colores')
    ok(pg.is_visible('#seccionProductos'), 'después de guardar vuelve a Productos')
    # nuevo producto 3 pasos
    pg.click('.lado-panel [data-nav="seccionProductos"]'); pg.click('#seccionProductos .btn-oro'); pg.wait_for_timeout(400)
    pg.click('#pasoSiguiente'); ok('nombre' in pg.text_content('#mensajeAdmin'), 'paso 1 pide nombre')
    pg.set_input_files('#galeriaArchivo', ['/tmp/foto.png', '/tmp/foto.png']); pg.wait_for_timeout(1200)
    pg.fill('#nombre', 'Camisa nueva'); pg.select_option('#categoria', 'Hombre'); pg.click('#pasoSiguiente'); pg.wait_for_timeout(200)
    pg.fill('#precio', '25'); pg.fill('#precio_oferta', '20'); ok('−20 %' in pg.text_content('#ofertaInfo'), 'oferta muestra −20 %')
    pg.click('[data-talla-rapida="S"]'); pg.click('[data-talla-rapida="M"]'); pg.wait_for_timeout(100)
    ok(pg.eval_on_selector_all('[data-sv]', 'e=>e.length') == 2, 'matriz por talla (S, M)')
    pg.fill('[data-sv="S|"]', '3'); pg.fill('[data-sv="M|"]', '2')
    pg.click('#pasoSiguiente'); pg.wait_for_timeout(200)
    ok(pg.is_visible('#coloresAdmin') and pg.is_visible('#btnGuardar'), 'paso 3: colores y guardar')
    pg.screenshot(path=SAL + 'p200_paso3_1280.png', full_page=True)
    pg.click('#btnGuardar'); pg.wait_for_timeout(700); d = E['producto'] or {}
    ok(d.get('nombre') == 'Camisa nueva' and len(d.get('galeria', [])) == 2 and d.get('stock_variantes') == {'S|': 3, 'M|': 2} and d.get('precio_oferta') == '20', 'nuevo producto guardado completo')
    # clientes, reportes, ventas
    pg.click('.lado-panel [data-nav="seccionClientes"]'); pg.wait_for_timeout(600)
    ok(pg.eval_on_selector_all('.cliente', 'e=>e.length') == 1 and pg.is_visible('.cliente a'), 'clientes con WhatsApp')
    with pg.expect_download() as dl: pg.click('#descargarClientes')
    ok(dl.value.suggested_filename.startswith('clientes-'), 'descarga Excel de clientes')
    pg.click('.lado-panel [data-nav="seccionReportes"]'); pg.wait_for_timeout(600)
    ok('Ticket promedio' in pg.text_content('#reporteContenido'), 'reportes')
    with pg.expect_download() as dl: pg.click('#descargarPedidos')
    txt = open(dl.value.path(), encoding='utf-8-sig').read(); ok('0002' in txt and ';' in txt, 'descarga Excel de pedidos')
    pg.click('.lado-panel [data-nav="seccionVentas"]'); pg.wait_for_timeout(600)
    ok(pg.input_value('[data-v="cuentas"][data-k="banco"]') == 'Pichincha' and pg.input_value('[data-v="cupones"][data-k="codigo"]') == 'NAVIDAD10', 'pagos y envíos: carga cuentas y cupones')
    pg.click('[data-agregar-v="zonas"]'); pg.fill('[data-v="zonas"][data-i="1"][data-k="nombre"]', 'Sur'); pg.fill('[data-v="zonas"][data-i="1"][data-k="costo"]', '3.5')
    pg.fill('#vGratis', '80')
    pg.screenshot(path=SAL + 'p200_ventas_1280.png', full_page=True)
    pg.click('#btnGuardarVentas'); pg.wait_for_timeout(600); c = E['config'] or {}
    ok(len(c.get('envio_zonas', [])) == 2 and c['envio_zonas'][1]['nombre'] == 'Sur' and c.get('envio_gratis_desde') == '80' and c.get('retiro_tienda') == 'si', 'guarda zonas, envío gratis y formas de pago')
    pg.uncheck('#vRetiro'); pg.click('[data-quitar-v="zonas"][data-i="0"]'); E['config'] = None; pg.click('#btnGuardarVentas'); pg.wait_for_timeout(300)
    ok(E['config'] is None and 'zona' in pg.text_content('#mensajeVentas'), 'no deja la tienda sin forma de entrega')
    ok(pg.evaluate(MEDIR)['w'] <= 1280, 'sin desborde 1280'); ok(not err, 'sin errores ' + str(err[:2])); ctx.close()
    # celular
    pg, err, E, ctx = correr('2.0.0', ancho=390, alto=844)
    ok(pg.is_visible('.menu-abajo') and not pg.is_visible('.lado-panel'), 'celular: menú abajo')
    pg.screenshot(path=SAL + 'p200_inicio_390.png', full_page=True)
    pg.click('.menu-abajo [data-nav="seccionPedidos"]'); pg.wait_for_timeout(700); pg.screenshot(path=SAL + 'p200_pedidos_390.png', full_page=True)
    m_ = pg.locator('.ped-mapa'); ok(m_.count() >= 1 and m_.first.get_attribute('href') == 'https://maps.google.com/?q=-2.17,-79.92' and 'portón negro' in pg.text_content('#listaPedidos') and 'https://' not in (pg.locator('.ped-direccion span').first.text_content() or ''), '2.9.0: pedido con «Ver en el mapa» y la referencia limpia')
    pg.click('.menu-abajo [data-nav="seccionProductos"]'); pg.wait_for_timeout(500); pg.screenshot(path=SAL + 'p200_productos_390.png')
    pg.click('[data-editar="P1"]'); pg.wait_for_timeout(400); pg.screenshot(path=SAL + 'p200_paso1_390.png', full_page=True)
    pg.click('[data-nav="mas"]'); pg.wait_for_timeout(300); ok(pg.is_visible('#hojaMas [data-nav="seccionVentas"]'), 'Más: Pagos y envíos'); pg.screenshot(path=SAL + 'p200_mas_390.png')
    for s_ in ('seccionDashboard', 'seccionPedidos', 'seccionProductos', 'seccionCrear', 'seccionMiTienda', 'seccionVentas', 'seccionClientes', 'seccionReportes'):
        pg.evaluate(f"mostrarSeccion('{s_}')"); pg.wait_for_timeout(500)
        w = pg.evaluate(MEDIR)['w']; ok(w <= 390, f'celular {s_} sin desborde ({w})')
    ok(not err, 'sin errores ' + str(err[:2])); ctx.close()
    # script 1.3.0 y operador
    pg, err, E, ctx = correr('1.3.0')
    ok('actualice el Cloud a 2.2.0' in pg.text_content('#versionLado'), 'script viejo: aviso')
    pg.click('.lado-panel [data-nav="seccionVentas"]'); pg.wait_for_timeout(400); ok('Cloud a la versión 2.1.0' in pg.text_content('#avisoVentas'), 'script viejo: pagos y envíos pide actualizar')
    pg.click('.lado-panel [data-nav="seccionPedidos"]'); pg.wait_for_timeout(600)
    pg.click('[data-num="0002"][data-p2="pagado"]'); pg.wait_for_timeout(400)
    if pg.locator('.ui-caja [data-si]').count(): pg.click('.ui-caja [data-si]'); pg.wait_for_timeout(500)  # 2.12.0 · recuerda revisar el banco
    ok(('0002', 'pagado', None) in E['estados'], 'script 1.3.0: «pagado» como antes')
    ok(not err, 'sin errores ' + str(err[:2])); ctx.close()
    pg, err, E, ctx = correr('2.0.0', rol='operador')
    ok(not pg.is_visible('.lado-panel [data-nav="seccionVentas"]') and not pg.is_visible('.lado-panel [data-nav="seccionMiTienda"]') and pg.is_visible('.lado-panel [data-nav="seccionPedidos"]'), 'operador: sin Pagos y envíos ni Mi tienda')
    ctx.close(); nav.close()
print('FALLAS', len(F))
