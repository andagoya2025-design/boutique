"""Boutique 2.0.0 · compra completa (muestra y tienda con script 2.0 falso)."""
import os, json, threading, http.server, functools, base64, urllib.parse
from playwright.sync_api import sync_playwright
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SAL = os.environ.get('SALIDA', '/tmp') + '/'
H = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(type('S', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None}), directory=RAIZ))
threading.Thread(target=H.serve_forever, daemon=True).start()
B = f'http://127.0.0.1:{H.server_address[1]}/'; M = '?muestra=urbana'; F = []
def ok(c, m): print(('✅ ' if c else '❌ ') + m); (None if c else F.append(m))
open('/tmp/foto.png', 'wb').write(base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='))
MEDIR = "(()=>({w:document.documentElement.scrollWidth}))()"
with sync_playwright() as p:
    nav = p.chromium.launch()
    def abrir(url, w=390, h=860, ctx=None):
        pg = (ctx or nav).new_page(**({} if ctx else {'viewport': {'width': w, 'height': h}})); err = []
        pg.on('pageerror', lambda e: err.append(str(e)))
        if not ctx: pg.route('https://script.google.com/**', lambda r: r.abort())
        pg.route('https://www.google.com/**', lambda r: r.fulfill(body='', content_type='text/html'))
        pg.goto(B + url); pg.wait_for_timeout(1200); return pg, err
    # --- MUESTRA: stock por variante, carrito, checkout, Mi pedido
    pg, err = abrir('producto.html' + M + '&id=MU-04')
    pg.click('.color[data-color="2"]'); pg.wait_for_timeout(200)
    ok(pg.is_disabled('.talla[data-talla="M"]'), 'polo Vino talla M agotada (stock por talla y color)')
    pg.click('.color[data-color="1"]'); pg.click('.talla[data-talla="XL"]'); pg.wait_for_timeout(200)
    ok('Quedan solo 1' in pg.text_content('#stockInfo'), 'Blanco XL: «¡Quedan solo 1!»')
    pg.click('#mas'); ok(pg.text_content('#cant') == '1', 'no deja pedir más de lo que hay')
    pg.click('#agregar'); pg.wait_for_timeout(400)
    ok(pg.is_visible('a:has-text("Finalizar compra")'), 'carrito lleva a «Finalizar compra»')
    pg.click('a:has-text("Finalizar compra")'); pg.wait_for_timeout(1300)
    ok('checkout.html' in pg.url and 'muestra=urbana' in pg.url, 'abre checkout de la muestra')
    pg.click('#confirmar'); pg.wait_for_timeout(200)
    ok('nombre' in pg.text_content('#errorCompra'), 'pide nombre')
    pg.fill('#cNombre', 'Ana López'); pg.fill('#cTelefono', '0991234567')
    pg.click('.opcion:has-text("Envío a domicilio")'); pg.click('.zona-op:has-text("Guayaquil Norte")'); pg.fill('#cDireccion', 'Av. 9 de Octubre 100')
    ok(pg.text_content('#tEnvio') == '$3.00' and pg.text_content('#tTotal') == '$18.90', 'envío $3 → total $18.90: ' + pg.text_content('#tTotal'))
    pg.fill('#cCupon', 'urbana10'); pg.click('#aplicarCupon'); pg.wait_for_timeout(200)
    ok(pg.text_content('#tDescuento') == '−$1.59' and pg.text_content('#tTotal') == '$17.31', 'cupón URBANA10 −10 %: ' + pg.text_content('#tTotal'))
    ok(pg.is_visible('.opcion:has-text("Pago contra entrega")') and not pg.is_visible('.opcion:has-text("Pago en la tienda")'), 'con envío: transferencia o contra entrega')
    pg.click('.opcion:has-text("Transferencia")')
    pg.screenshot(path=SAL + 'c200_checkout_390.png', full_page=True)
    ok(pg.evaluate(MEDIR)['w'] <= 390, 'checkout sin desborde a 390')
    pg.click('#confirmar'); pg.wait_for_timeout(500)
    ok(pg.is_visible('#hecho') and 'Pedido #' in pg.text_content('#hecho h1') and 'Banco de muestra' in pg.text_content('#hecho'), 'pedido recibido con cuenta para transferir')
    pg.set_input_files('[data-cmp-file]', '/tmp/foto.png'); pg.wait_for_selector('.cmp-mini'); pg.fill('[data-cmp-ref]', '5544'); pg.click('[data-cmp-enviar]'); pg.wait_for_selector('.cmp-ok', timeout=5000)
    ok('Recibimos tu comprobante' in pg.text_content('[data-cmp]'), 'subir comprobante (muestra) con vista previa y n.º de transacción')
    pg.screenshot(path=SAL + 'c200_hecho_390.png', full_page=True)
    pg.click('a:has-text("Ver mi pedido")'); pg.wait_for_timeout(1200)
    ok(pg.eval_on_selector_all('.linea-tiempo li', 'e=>e.length') == 4 and 'Recibimos tu comprobante' in pg.text_content('#miPedido'), 'Mi pedido: línea de tiempo y comprobante')
    ok('$17.31' in pg.text_content('.pedido-total'), 'Mi pedido: total')
    pg.screenshot(path=SAL + 'c200_mipedido_390.png', full_page=True)
    pg.goto(B + 'pedido.html' + M); pg.wait_for_timeout(900)
    ok('Pedido #' in pg.text_content('#misPedidos'), '«Mis pedidos» lista el pedido de este teléfono')
    ok(not err, 'sin errores ' + str(err[:2])); pg.close()
    pg, err = abrir('producto.html' + M + '&id=MU-01')
    pg.click('.talla[data-talla="M"]'); pg.click('#pedirYa'); pg.wait_for_timeout(1500)
    ok('checkout.html' in pg.url and 'Vestido midi negro' in pg.text_content('#resumenItems'), '«Comprar ahora» lleva directo a finalizar la compra'); pg.close()
    pg, err = abrir('checkout.html' + M, 1280, 900)
    ok('vacío' in pg.text_content('#compra'), 'checkout con carrito vacío: mensaje'); pg.close()
    # --- TIENDA REAL con script 2.0 falso
    CONF = {'nombre_tienda': 'Tienda Real', 'whatsapp': '593991234567', 'version': '2.0.0', 'direccion': 'Av. 1', 'ciudad': 'Guayaquil', 'retiro_tienda': 'si', 'pago_tienda': 'si', 'pago_transferencia': 'si', 'pago_contraentrega': 'no',
            'cuentas_bancarias': [{'banco': 'Pichincha', 'tipo': 'Ahorros', 'numero': '2200', 'titular': 'Ana'}], 'envio_zonas': [{'nombre': 'Norte', 'costo': 3}]}
    PR = [{'id_producto': 'P1', 'nombre': 'Camiseta', 'categoria': 'C', 'precio': 10, 'precio_oferta': '', 'stock': 5, 'talla': 'S · M', 'estado': 'activo', 'imagen_principal_url': ''}]
    LLEGO = {}
    def falso(r):
        c = r.request.post_data or ''; u = r.request.url
        h = {'Access-Control-Allow-Origin': '*'}
        if 'crearPedido' in c:
            d = json.loads(c); LLEGO['p'] = d
            if not d.get('telefono'): return r.fulfill(body=json.dumps({'ok': False, 'campo': 'telefono', 'mensaje': 'x'}), content_type='application/json', headers=h)
            return r.fulfill(body=json.dumps({'ok': True, 'numero': '0042', 'codigo': 'abc123', 'total': 20, 'subtotal': 20, 'costo_envio': 0, 'cuentas': []}), content_type='application/json', headers=h)
        if 'verPedido' in u:
            return r.fulfill(body=json.dumps({'ok': 'abc123' in u, 'data': {'numero': '0042', 'fecha': '2026-12-22T22:00:00Z', 'estado': 'enviado', 'items': [{'nombre': 'Camiseta', 'talla': 'M', 'cantidad': 2, 'subtotal': 20}], 'subtotal': 20, 'total': 20, 'entrega': 'retiro', 'pago': 'tienda', 'guia': 'G-1', 'historial': [{'estado': 'nuevo', 'fecha': '2026-12-22T22:00:00Z'}, {'estado': 'verificado', 'fecha': '2026-12-22T22:10:00Z'}], 'tienda': {'nombre': 'Tienda Real', 'whatsapp': '593991234567'}}}), content_type='application/json', headers=h)
        if 'visita' in u: LLEGO['visita'] = LLEGO.get('visita', 0) + 1
        r.fulfill(body=json.dumps({'ok': True, 'data': {'configuracion': CONF, 'categorias': [{'nombre': 'C'}], 'productos': PR}}), content_type='application/json', headers=h)
    ctx = nav.new_context(viewport={'width': 1280, 'height': 900}); ctx.route('https://script.google.com/**', falso)
    pg, err = abrir('index.html', ctx=ctx); pg.reload(); pg.wait_for_timeout(800)
    ok(LLEGO.get('visita') == 1, 'cuenta 1 visita por sesión')
    pg.goto(B + 'producto.html?id=P1'); pg.wait_for_timeout(1000); pg.click('.talla[data-talla="M"]'); pg.click('#mas'); pg.click('#agregar'); pg.wait_for_timeout(300)
    pg.click('a:has-text("Finalizar compra")'); pg.wait_for_timeout(1200)
    ok(pg.is_visible('.opcion:has-text("Retiro en la tienda")') and pg.is_visible('.opcion:has-text("Envío a domicilio")'), 'tienda real: retiro y envío')
    pg.fill('#cNombre', 'Luis'); pg.fill('#cTelefono', '099 123 4567'); pg.click('.opcion:has-text("Retiro")'); pg.wait_for_timeout(100)
    ok(pg.is_visible('.opcion:has-text("Pago en la tienda")') and not pg.is_visible('.opcion:has-text("contra entrega")'), 'retiro: pago en tienda o transferencia')
    pg.click('.opcion:has-text("Pago en la tienda")'); pg.screenshot(path=SAL + 'c200_checkout_1280.png', full_page=True)
    pg.click('#confirmar'); pg.wait_for_timeout(800)
    d = LLEGO.get('p', {})
    ok(d.get('checkout') is True and d.get('telefono') == '0991234567' and d.get('entrega') == 'retiro' and d.get('pago') == 'tienda' and d['items'][0] == {'id': 'P1', 'talla': 'M', 'color': '', 'cantidad': 2}, 'el pedido llega completo al script (sin precios)')
    ok('#0042' in pg.text_content('#hecho h1'), 'confirmación #0042')
    wa = pg.get_attribute('#hecho .boton-wa', 'href') or ''
    ok('wa.me/593991234567' in wa and 'pedido.html' in urllib.parse.unquote(wa), 'WhatsApp con enlace a «Mi pedido»')
    pg.click('a:has-text("Ver mi pedido")'); pg.wait_for_timeout(1200)
    ok('Listo para retirar' in pg.text_content('.linea-tiempo .actual') and 'G-1' in pg.text_content('#miPedido'), 'Mi pedido real: estado actual y guía')
    pg.screenshot(path=SAL + 'c200_mipedido_1280.png', full_page=True)
    ok(not err, 'sin errores ' + str(err[:2])); ctx.close(); nav.close()
print('FALLAS', len(F))
