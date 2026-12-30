"""Boutique 2.9.1: zonas como tarjetas en orden del panel, causa real del error al enviar, pantalla final nunca dice «falló» si el pedido llegó."""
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
C.update({'cuentas_bancarias': [], 'pago_transferencia': 'si', 'pago_contraentrega': 'si', 'pago_tienda': 'si', 'retiro_tienda': 'si', 'version': '2.2.0'})
CAT = {'ok': True, 'data': {'configuracion': C, 'categorias': D['categorias'], 'productos': D['productos']}}
fallas = 0
def ok(c, t):
    global fallas
    print(('✅ ' if c else '❌ ') + t); fallas += 0 if c else 1
def pagina(b, modo, ancho=390):
    pg = b.new_page(viewport={'width': ancho, 'height': 900}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    def api(r):
        if r.request.method != 'POST': return r.fulfill(status=200, content_type='application/json', body=json.dumps(CAT))
        if modo == 'html': return r.fulfill(status=500, content_type='text/html', body='<html>Error de Google</html>')
        if modo == 'red': return r.abort()
        return r.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'numero': '0007', 'codigo': 'abc', 'subtotal': 27.9, 'costo_envio': 3, 'descuento': 0, 'total': 30.9, 'items': [], 'cuentas': []}))
    pg.route('https://script.google.com/**', api)
    pg.goto(BASE + 'index.html?x=' + X); pg.wait_for_timeout(600)
    tid = pg.evaluate("Object.keys(localStorage).filter(k=>k.indexOf('boutique_nombre_')===0)[0].replace('boutique_nombre_','')")
    pg.evaluate("t => localStorage.setItem('boutique_carrito_' + t, JSON.stringify([{id:'MU-01',nombre:'Vestido midi negro',talla:'M',color:'Negro',cantidad:1,precio:27.9,foto:''}]))", tid)
    pg.goto(BASE + 'checkout.html?x=' + X); pg.wait_for_timeout(1200)
    return pg, errs
with sync_playwright() as p:
    b = p.chromium.launch()
    for ancho in (360, 1280):
        pg, errs = pagina(b, 'ok', ancho)
        ok(pg.locator('#pasoPago input[value=transferencia]').count() == 0, f'{ancho}: sin cuentas no aparece «Transferencia» (correcto: falta configurarla)')
        pg.fill('#cNombre', 'José Prueba'); pg.fill('#cTelefono', '0991234567')
        pg.click('.opcion:has-text("Envío a domicilio")'); pg.wait_for_timeout(200)
        nombres = pg.eval_on_selector_all('.zona-op b', 'b => b.map(x => x.textContent)')
        ok(nombres == [z['nombre'] for z in C['envio_zonas']], f'{ancho}: zonas como tarjetas en el orden del panel {nombres}')
        ok(pg.evaluate('document.documentElement.scrollWidth <= innerWidth'), f'{ancho}: sin desborde')
        pg.locator('.zona-op').nth(1).click(); pg.wait_for_timeout(200)
        ok(pg.input_value('#cZona') == C['envio_zonas'][1]['nombre'] and pg.text_content('#tEnvio') != '—', f'{ancho}: tocar una zona la elige y suma el envío ({pg.text_content("#tEnvio")})')
        pg.locator('#pasoEntrega').scroll_into_view_if_needed(); pg.screenshot(path=f'{SALIDA}flujo_zonas_{ancho}.png')
        pg.fill('#cDireccion', 'Av. 9 de Octubre 100'); pg.click('.opcion:has-text("contra entrega")')
        pg.click('#confirmar'); pg.wait_for_timeout(1200)
        ok(pg.is_visible('#hecho') and 'recibido' in pg.text_content('#hecho'), f'{ancho}: pedido enviado → pantalla «¡Pedido #0007 recibido!»')
        ok(not errs, f'{ancho}: sin errores {errs}')
        if ancho == 360: pg.screenshot(path=f'{SALIDA}flujo_hecho_360.png', full_page=True)
        pg.close()
    for modo, txt in (('html', 'no pudo recibir el pedido'), ('red', 'Revisa tu internet')):
        pg, errs = pagina(b, modo)
        pg.fill('#cNombre', 'José'); pg.fill('#cTelefono', '0991234567'); pg.click('.opcion:has-text("Retiro en la tienda")'); pg.wait_for_timeout(200)
        pg.click('.opcion:has-text("Pago en la tienda")'); pg.click('#confirmar'); pg.wait_for_timeout(1200)
        ok(txt in (pg.text_content('#errorCompra') or ''), f'{modo}: mensaje correcto «{pg.text_content("#errorCompra")}»')
        pg.close()
    b.close()
print('FALLAS', fallas)
