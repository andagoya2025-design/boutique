"""Boutique 1.5.0 · panel: menú abajo, producto con fotos/colores/combina, pedidos, mi tienda (script falso 1.3.0 y 1.2.0)."""
import os, json, threading, http.server, functools, base64
from playwright.sync_api import sync_playwright
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SAL = os.environ.get('SALIDA', '/tmp') + '/'
H = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(type('S', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None}), directory=RAIZ))
threading.Thread(target=H.serve_forever, daemon=True).start()
B = f'http://127.0.0.1:{H.server_address[1]}/'; F = []
def ok(c, m): print(('✅ ' if c else '❌ ') + m); (None if c else F.append(m))
JPG = base64.b64decode('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=')
open('/tmp/foto.png', 'wb').write(base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='))
def correr(version, rol='admin'):
    E = {'subidas': 0, 'producto': None, 'config': None, 'estados': []}
    PROD = [{'id_producto': 'P1', 'nombre': 'Polo azul', 'categoria': 'Hombre', 'precio': 19.9, 'stock': 5, 'estado': 'activo', 'imagen_principal_url': 'https://drive.google.com/file/d/A/view', 'galeria': [], 'colores': [], 'combina': []},
            {'id_producto': 'P2', 'nombre': 'Jean <b>recto</b>', 'categoria': 'Jeans', 'precio': 34.9, 'stock': 3, 'estado': 'activo', 'imagen_principal_url': ''}]
    PED = [{'numero': '0002', 'fecha': '2026-12-22T21:42:00Z', 'cliente': 'María <img src=x onerror=alert(1)>', 'ciudad': 'Guayaquil', 'items': [{'id': 'P1', 'nombre': 'Polo azul', 'talla': 'L', 'color': 'Vino', 'cantidad': 2, 'subtotal': 31.8}], 'total': 31.8, 'estado': 'nuevo'},
           {'numero': '0001', 'fecha': '2026-12-22T15:00:00Z', 'cliente': 'Carla', 'ciudad': '', 'items': [{'id': 'P2', 'nombre': 'Jean', 'cantidad': 1, 'subtotal': 34.9}], 'total': 34.9, 'estado': 'pagado'}]
    def r_(r):
        u = r.request.url; c = {}
        try: c = json.loads(r.request.post_data or '{}')
        except Exception: pass
        a = c.get('accion') or (u.split('accion=')[1].split('&')[0] if 'accion=' in u else '')
        nuevo = version >= '1.3.0'
        R = {'login': {'ok': True, 'token': 't', 'usuario': {'usuario': 'dueno', 'rol': rol}},
             'configuracion': {'ok': True, 'data': {'nombre_tienda': 'Urbana', 'version': version, 'barra_promo': 'Envíos', 'portadas': json.dumps([{'pc': 'https://drive.google.com/file/d/PC/view', 'cel': '', 'titulo': 'Nueva', 'enlace': 'catalogo.html'}]), 'looks': ''}},
             'productosAdmin': {'ok': True, 'data': PROD}, 'categoriasAdmin': {'ok': True, 'data': [{'id_categoria': 'C1', 'nombre': 'Hombre', 'estado': 'activo'}]}, 'categorias': {'ok': True, 'data': [{'nombre': 'Hombre'}]},
             'pedidosAdmin': {'ok': True, 'data': PED, 'resumen': {'hoy': 34.9, 'mes': 34.9, 'por_cobrar': 1, 'nuevos': 1}}}.get(a)
        if a == 'subirImagen':
            if not nuevo: R = {'ok': False, 'mensaje': 'Acción no reconocida.'}
            else: E['subidas'] += 1; R = {'ok': True, 'url': 'https://drive.google.com/file/d/N%d/view' % E['subidas']}
        if a in ('guardarProducto', 'actualizarProducto'): E['producto'] = c; R = {'ok': True}
        if a == 'actualizarConfiguracion': E['config'] = c.get('valores'); R = {'ok': True}
        if a == 'estadoPedido': E['estados'].append((c.get('numero'), c.get('estado'))); R = {'ok': True, 'mensaje': 'Pedido #' + c.get('numero') + ' ' + c.get('estado') + '.'}
        r.fulfill(body=json.dumps(R or {'ok': True, 'data': []}), content_type='application/json', headers={'Access-Control-Allow-Origin': '*'})
    pg = nav.new_page(viewport={'width': 390, 'height': 860}); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
    pg.on('dialog', lambda d: d.accept())
    pg.route('https://script.google.com/**', r_); pg.route('https://drive.google.com/**', lambda r: r.fulfill(body=JPG, content_type='image/jpeg'))
    pg.goto(B + 'admin.html'); pg.fill('#usuario', 'dueno'); pg.fill('#clave', 'x'); pg.click('text=Ingresar'); pg.wait_for_timeout(1500)
    return pg, err, E
with sync_playwright() as p:
    nav = p.chromium.launch()
    pg, err, E = correr('1.3.0')
    ok(pg.is_visible('.menu-abajo') and not pg.is_visible('#adminBox > .tabs'), 'celular: menú abajo, sin la pila de botones')
    ok('Cloud 1.3.0 ✔' in pg.text_content('#versionPanel'), 'versión: ' + pg.text_content('#versionPanel'))
    pg.screenshot(path=SAL + 'p150_inicio_390.png')
    pg.click('[data-nav="mas"]'); pg.wait_for_timeout(350); ok(pg.is_visible('#hojaMas .hoja-mas-caja'), 'Más abre la hoja de opciones'); pg.screenshot(path=SAL + 'p150_mas_390.png')
    pg.click('#hojaMas [data-nav="seccionCrear"]'); pg.wait_for_timeout(400)
    ok(pg.is_visible('#galeriaAdmin') and not pg.is_visible('#fotoAntigua'), 'producto: galería visible (script nuevo)')
    pg.set_input_files('#galeriaArchivo', ['/tmp/foto.png', '/tmp/foto.png', '/tmp/foto.png']); pg.wait_for_timeout(1500)
    ok(pg.eval_on_selector_all('#galeriaAdmin .foto-slot img', 'e=>e.length') == 3 and E['subidas'] == 3, '3 fotos subidas a la galería')
    pg.click('[data-g-mover="2"][data-d="-1"]'); pg.click('[data-talla-rapida="M"]'); pg.click('[data-talla-rapida="L"]'); pg.click('[data-talla-rapida="S"]')
    ok(pg.input_value('#talla') == 'S · M · L', 'tallas con un toque: ' + pg.input_value('#talla'))
    pg.click('#agregarColor'); pg.fill('[data-c-nombre="0"]', 'Azul'); pg.click('#agregarColor'); pg.fill('[data-c-nombre="1"]', 'Vino'); pg.click('[data-c-foto="1"]')
    pg.click('[data-combina="P1"]')
    pg.fill('#nombre', 'Camisa nueva'); pg.select_option('#categoria', 'Hombre'); pg.fill('#precio', '25')
    pg.screenshot(path=SAL + 'p150_producto_390.png', full_page=True)
    pg.click('#btnGuardar'); pg.wait_for_timeout(600)
    d = E['producto'] or {}
    ok(len(d.get('galeria', [])) == 3 and d['galeria'][1].endswith('N3/view') and d['imagen_principal_url'] == d['galeria'][0], 'guarda 3 fotos en el orden elegido')
    ok([c['nombre'] for c in d.get('colores', [])] == ['Azul', 'Vino'] and d['colores'][1]['imagen'], 'guarda colores con su foto')
    ok(d.get('combina') == ['P1'], 'guarda «combina con»')
    pg.click('[data-nav="seccionProductos"]'); pg.wait_for_timeout(500)
    pg.evaluate("editarProducto('P1')"); pg.wait_for_timeout(300)
    ok(pg.eval_on_selector_all('#galeriaAdmin .foto-slot img', 'e=>e.length') == 1, 'editar producto viejo: su foto principal entra a la galería')
    pg.click('[data-nav="seccionPedidos"]'); pg.wait_for_timeout(800)
    ok(pg.text_content('#kpiHoy') == '$34.90' and pg.text_content('#kpiCobrar') == '1', 'pedidos: ventas de hoy y por cobrar')
    ok(pg.eval_on_selector_all('.pedido', 'e=>e.length') == 2 and pg.evaluate('window.__x||0') == 0 and '<img' in pg.text_content('.pedido'), 'pedidos listados, nombre del cliente escapado')
    ok(pg.text_content('[data-nav="seccionPedidos"] .nav-cuenta') == '1', 'el menú muestra 1 pedido nuevo')
    pg.screenshot(path=SAL + 'p150_pedidos_390.png', full_page=True)
    pg.click('[data-pedido="0002"][data-estado="pagado"]'); pg.wait_for_timeout(600)
    pg.click('[data-pedido="0001"][data-estado="cancelado"]'); pg.wait_for_timeout(600)
    ok(E['estados'] == [('0002', 'pagado'), ('0001', 'cancelado')], 'marcar pagado y cancelar (con confirmación)')
    pg.click('[data-filtro-pedido="pagado"]'); ok(pg.eval_on_selector_all('.pedido', 'e=>e.length') == 1, 'filtro Pagados')
    pg.click('[data-nav="seccionMiTienda"]'); pg.wait_for_timeout(700)
    ok(pg.input_value('#barraPromo') == 'Envíos' and pg.eval_on_selector_all('#portadasAdmin .tarjeta-edit', 'e=>e.length') == 1, 'mi tienda carga promo y portada guardadas')
    pg.click('#agregarPortada'); pg.click('#agregarLook'); pg.wait_for_timeout(200)
    pg.click('#btnGuardarMiTienda'); pg.wait_for_timeout(300)
    ok(E['config'] is None and 'portada 2' in pg.text_content('#mensajeMiTienda'), 'no guarda portada sin foto (avisa)')
    pg.set_input_files('[data-subir="portada"][data-i="1"][data-campo="cel"]', '/tmp/foto.png'); pg.wait_for_timeout(900)
    pg.set_input_files('[data-subir="look"][data-i="0"]', '/tmp/foto.png'); pg.wait_for_timeout(900)
    pg.fill('[data-l-campo="titulo"][data-i="0"]', 'Casual'); pg.click('[data-l-prod="P1"][data-i="0"]'); pg.wait_for_timeout(200)
    pg.fill('#barraPromo', 'Envío gratis desde $50'); pg.fill('[data-p-campo="titulo"][data-i="1"]', 'Ofertas')
    pg.screenshot(path=SAL + 'p150_mitienda_390.png', full_page=True)
    pg.click('#btnGuardarMiTienda'); pg.wait_for_timeout(600)
    c = E['config'] or {}
    ok(c.get('barra_promo') == 'Envío gratis desde $50' and len(c.get('portadas', [])) == 2 and c['portadas'][1]['titulo'] == 'Ofertas' and c['portadas'][1]['cel'], 'guarda barra, 2 portadas con foto')
    ok(len(c.get('looks', [])) == 1 and c['looks'][0]['productos'] == ['P1'] and c['looks'][0]['imagen'], 'guarda look con foto y prenda')
    pg.set_viewport_size({'width': 1280, 'height': 900}); pg.wait_for_timeout(300)
    ok(not pg.is_visible('.menu-abajo') and pg.is_visible('#adminBox > .tabs'), 'computadora: menú arriba como antes')
    ok(pg.evaluate('document.documentElement.scrollWidth') <= 1280, 'sin desborde en computadora')
    ok(not err, 'sin errores ' + str(err[:2])); pg.close()
    # Script viejo 1.2.0: todo sigue funcionando
    pg, err, E = correr('1.2.0')
    ok('actualice el script a 1.3.0' in pg.text_content('#versionPanel'), 'script 1.2.0: aviso de actualizar')
    pg.click('[data-nav="mas"]'); pg.click('#hojaMas [data-nav="seccionCrear"]'); pg.wait_for_timeout(300)
    ok(pg.is_visible('#fotoAntigua') and not pg.is_visible('#fotoGaleria'), 'script 1.2.0: foto como antes')
    pg.fill('#nombre', 'X'); pg.select_option('#categoria', 'Hombre'); pg.fill('#precio', '5'); pg.click('#btnGuardar'); pg.wait_for_timeout(500)
    ok(E['producto'] and 'galeria' not in E['producto'], 'script 1.2.0: guarda producto sin campos nuevos')
    pg.click('[data-nav="seccionPedidos"]'); pg.wait_for_timeout(300)
    ok('versión 1.3.0' in pg.text_content('#listaPedidos'), 'script 1.2.0: Pedidos pide actualizar')
    ok(not err, 'sin errores ' + str(err[:2])); pg.close()
    pg, err, E = correr('1.3.0', 'operador')
    ok(not pg.is_visible('[data-nav="seccionMiTienda"]') and pg.is_visible('[data-nav="seccionPedidos"]'), 'operador: ve Pedidos, no Mi tienda')
    pg.close(); nav.close()
print('FALLAS', len(F))
