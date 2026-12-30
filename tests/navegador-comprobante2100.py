"""Boutique 2.10.0: comprobante adaptado de MiPedido (vista previa, n.º de transacción, barra honesta) y aviso con voz en el panel."""
import json, threading, http.server, functools, os
from playwright.sync_api import sync_playwright
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SALIDA = os.environ.get('SALIDA', '/tmp') + '/'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
H = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=RAIZ))
threading.Thread(target=H.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{H.server_address[1]}/'
X = 'AKfycbwyhh_nQbgQ4BsRDI83PvzfQL5XuqXuJQSB3iVEzcaWfbbH7L7-sOzWrSwbq7RLTKdL'
D = json.load(open(RAIZ + '/muestra/urbana/datos.json')); C = D['configuracion']
C.update({'version': '2.2.0', 'cuentas_bancarias': [{'banco': 'Pichincha', 'tipo': 'Ahorros'}], 'pago_transferencia': 'si'})
CAT = {'ok': True, 'data': {'configuracion': C, 'categorias': D['categorias'], 'productos': D['productos']}}
fallas = 0
def ok(c, t):
    global fallas
    print(('✅ ' if c else '❌ ') + t); fallas += 0 if c else 1
with sync_playwright() as p:
    b = p.chromium.launch()
    for ancho in (360, 1280):
        pg = b.new_page(viewport={'width': ancho, 'height': 900}); errs = []; subidas = []; pendiente = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        def api(r):
            if r.request.method != 'POST': return r.fulfill(status=200, content_type='application/json', body=json.dumps(CAT))
            d = json.loads(r.request.post_data)
            if d['accion'] == 'crearPedido': return r.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'numero': '0012', 'codigo': 'abc', 'subtotal': 27.9, 'costo_envio': 0, 'descuento': 0, 'total': 27.9, 'items': [], 'cuentas': [{'banco': 'Pichincha', 'tipo': 'Ahorros', 'numero': '2201234567', 'titular': 'Urbana Store', 'cedula': '0912345678'}]}))
            if d['accion'] == 'subirComprobante':
                subidas.append(d); pendiente.append(r); return
        pg.route('https://script.google.com/**', api)
        pg.goto(BASE + 'index.html?x=' + X); pg.wait_for_timeout(500)
        tid = pg.evaluate("Object.keys(localStorage).filter(k=>k.indexOf('boutique_nombre_')===0)[0].replace('boutique_nombre_','')")
        pg.evaluate("t => localStorage.setItem('boutique_carrito_' + t, JSON.stringify([{id:'MU-01',nombre:'Vestido midi negro',talla:'M',color:'Negro',cantidad:1,precio:27.9,foto:''}]))", tid)
        pg.goto(BASE + 'checkout.html?x=' + X); pg.wait_for_timeout(1200)
        pg.fill('#cNombre', 'María López'); pg.fill('#cTelefono', '0991234567')
        pg.click('.opcion:has-text("Retiro en la tienda")'); pg.wait_for_timeout(200); pg.click('.opcion:has-text("Transferencia")')
        pg.click('#confirmar'); pg.wait_for_timeout(1200)
        ok(pg.locator('[data-cmp]').count() == 1 and pg.is_disabled('[data-cmp-enviar]'), f'{ancho}: tarjeta de comprobante; «Enviar» apagado sin foto')
        pg.set_input_files('[data-cmp-file]', '/tmp/comp.jpg'); pg.wait_for_selector('.cmp-mini')
        ok('Foto lista' in pg.text_content('[data-cmp-info]') and not pg.is_disabled('[data-cmp-enviar]'), f'{ancho}: vista previa «Foto lista» y «Enviar» activo')
        pg.fill('[data-cmp-ref]', '889 900 12')
        pg.locator('[data-cmp]').scroll_into_view_if_needed(); pg.screenshot(path=f'{SALIDA}cmp_{ancho}_lista.png')
        pg.click('[data-cmp-enviar]'); pg.wait_for_timeout(1500)
        v = pg.get_attribute('[data-cmp-prog]', 'aria-valuenow')
        ok(v is not None and 0 < float(v) <= 92 and pg.text_content('[data-cmp-enviar]') == 'Enviando…', f'{ancho}: barra honesta mientras espera ({v} %)')
        pendiente[0].fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'mensaje': 'Recibimos tu comprobante.'}))
        pg.wait_for_selector('.cmp-ok', timeout=5000)
        ok(subidas and subidas[0].get('referencia') == '889 900 12' and len(subidas[0].get('imagen_base64', '')) > 1000, f'{ancho}: sube la foto achicada y el n.º de transacción')
        ok(pg.is_hidden('[data-cmp-drop]'), f'{ancho}: «¡Recibimos tu comprobante!» y se esconde el formulario')
        pg.screenshot(path=f'{SALIDA}cmp_{ancho}_ok.png')
        ok(not errs, f'{ancho}: sin errores {errs}')
        pg.close()
    # Panel: modo de avisos y frase con el nombre
    pg = b.new_page(viewport={'width': 390, 'height': 900}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE + 'admin.html'); pg.wait_for_timeout(800)
    ok(pg.evaluate('typeof window.MIP_VOZ === "object" && typeof MIP_VOZ.hablar === "function"'), 'panel: motor de voz de MiPedido cargado')
    ok(not errs, f'panel: sin errores {errs}')
    pg.close(); b.close()
print('FALLAS', fallas)
