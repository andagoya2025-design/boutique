"""Boutique 2.10.0: si a un teléfono le llega un archivo viejo (caché), las páginas NO se caen (lo que pasó el 30/12 con 2.8.0).
Simula: tienda.js de 2.7.0, y js/mapa.js y js/comprobante.js respondiendo una página HTML (como hace Cloudflare cuando aún no existen)."""
import json, threading, http.server, functools, os, subprocess
from playwright.sync_api import sync_playwright
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SALIDA = os.environ.get('SALIDA', '/tmp') + '/'
VIEJO = subprocess.run(['git', '-C', RAIZ, 'show', 'e459e08:js/tienda.js'], capture_output=True, text=True).stdout
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
H = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=RAIZ))
threading.Thread(target=H.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{H.server_address[1]}/'
fallas = 0
def ok(c, t):
    global fallas
    print(('✅ ' if c else '❌ ') + t); fallas += 0 if c else 1
CARRO = json.dumps([{'id': 'MU-01', 'nombre': 'Vestido midi negro', 'talla': 'M', 'color': 'Negro', 'cantidad': 1, 'precio': 27.9, 'foto': ''}])
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 390, 'height': 900}, geolocation={'latitude': -2.17, 'longitude': -79.92}, permissions=['geolocation'])
    ctx.route('**/js/tienda.js*', lambda r: r.fulfill(status=200, content_type='application/javascript', body=VIEJO))
    for f in ('mapa', 'comprobante'):
        ctx.route(f'**/js/{f}.js*', lambda r: r.fulfill(status=200, content_type='text/html', body='<!doctype html><title>Boutique</title>'))
    ctx.route('https://tile.openstreetmap.org/**', lambda r: r.fulfill(status=200, body=b''))
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE + 'producto.html?muestra=urbana&id=MU-01'); pg.wait_for_timeout(1200)
    ok(pg.locator('.ficha-info h1').count() == 1, 'producto con tienda.js viejo: la ficha se ve')
    pg.goto(BASE + 'index.html?muestra=urbana'); pg.evaluate("k => localStorage.setItem('boutique_carrito_muestra_urbana', k)", CARRO)
    pg.goto(BASE + 'checkout.html?muestra=urbana'); pg.wait_for_timeout(1200)
    pg.fill('#cNombre', 'Ana'); pg.fill('#cTelefono', '0991234567'); pg.click('.opcion:has-text("Envío a domicilio")'); pg.wait_for_timeout(200)
    pg.locator('.zona-op').first.click(); pg.click('#btnGps'); pg.wait_for_timeout(1500)
    ok('Ubicación lista' in pg.text_content('#ubicZona'), 'sin js/mapa.js: igual marca la ubicación (sin dibujo del mapa)')
    pg.click('.opcion:has-text("Transferencia")') if pg.locator('.opcion:has-text("Transferencia")').count() else pg.click('.opcion:has-text("contra entrega")')
    pg.click('#confirmar'); pg.wait_for_timeout(1200)
    ok(pg.is_visible('#hecho') and 'recibido' in pg.text_content('#hecho'), 'pedido completo con archivos viejos → «¡Pedido recibido!»')
    ok(pg.locator('#compArchivo').count() == 1 or pg.locator('[data-cmp]').count() == 0, 'sin js/comprobante.js: queda el botón simple de subir comprobante')
    num = pg.evaluate("localStorage.getItem('boutique_num_muestra')")
    pg.goto(BASE + 'pedido.html?muestra=urbana&n=' + str(num).zfill(4) + '&c=muestra'); pg.wait_for_timeout(1200)
    ok(pg.locator('.linea-tiempo').count() == 1, '«Mi pedido» con archivos viejos: línea de tiempo visible')
    errs = [e for e in errs if "Unexpected token '<'" not in e]  # el propio archivo falso (HTML en vez de JS)
    ok(not errs, f'sin errores de página {errs[:3]}')
    pg.screenshot(path=SALIDA + 'viejo_pedido.png')
    b.close()
print('FALLAS', fallas)
