"""Boutique 2.8.0: impuestos SRI (informativo) y enlaces cortos ?t=."""
import json, threading, http.server, functools, os
from playwright.sync_api import sync_playwright
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SALIDA = os.environ.get('SALIDA', '/tmp') + '/'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
H = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=RAIZ))
threading.Thread(target=H.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{H.server_address[1]}/'
D = json.load(open(RAIZ + '/muestra/urbana/datos.json'))
fallas = 0
def ok(c, t):
    global fallas
    print(('✅ ' if c else '❌ ') + t); fallas += 0 if c else 1
def con(extra):
    d = json.loads(json.dumps(D)); d['configuracion'].update(extra); return d
with sync_playwright() as p:
    b = p.chromium.launch()
    for nombre, extra, ancho in [('general', {'regimen_tributario': 'general', 'iva_porcentaje': '15', 'ruc': '0912345678001'}, 390),
                                 ('popular', {'regimen_tributario': 'rimpe_popular', 'ruc': '0912345678001'}, 390),
                                 ('emprendedor', {'regimen_tributario': 'rimpe_emprendedor', 'iva_porcentaje': '15'}, 1280),
                                 ('nada', {}, 390)]:
        pg = b.new_page(viewport={'width': ancho, 'height': 860})
        d = con(extra)
        pg.route('**/muestra/urbana/datos.json*', (lambda dd: lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps(dd)))(d))
        pg.goto(BASE + 'producto.html?muestra=urbana&id=MU-01'); pg.wait_for_timeout(900)
        nota = pg.locator('.ficha-info .impuesto-nota').count()
        pie = pg.locator('.pie-sri').all_text_contents()
        if nombre in ('general', 'emprendedor'): ok(nota == 1, f'{nombre}: «Incluye IVA» bajo el precio')
        else: ok(nota == 0, f'{nombre}: sin nota bajo el precio')
        esp = {'general': 'RUC 0912345678001', 'popular': 'RUC 0912345678001 · Negocio Popular – Régimen RIMPE', 'emprendedor': 'Contribuyente Régimen RIMPE', 'nada': None}[nombre]
        ok((pie == [] if esp is None else pie == [esp]), f'{nombre}: pie {pie}')
        pg.evaluate("localStorage.setItem('boutique_carrito_muestra_urbana', '[]')")
        T = pg.evaluate("(function(){var l=[{id:'MU-01',nombre:'Vestido midi negro',talla:'M',color:'Negro',cantidad:1,precio:27.9}];Tienda.guardarCarrito(l);Tienda.abrirCarrito();return Tienda.filaImpuesto(115)})()")
        pg.wait_for_timeout(500)
        if nombre in ('general', 'emprendedor'): ok('Incluye IVA 15 %' in T and '$15.00' in T, f'{nombre}: $115 incluye $15.00 de IVA')
        elif nombre == 'popular': ok('nota de venta' in T, f'{nombre}: precio final, nota de venta')
        else: ok(T == '', 'nada: no muestra impuestos')
        pg.screenshot(path=f'{SALIDA}sri_{nombre}_carrito.png')
        pg.goto(BASE + 'checkout.html?muestra=urbana'); pg.wait_for_timeout(900)
        txt = pg.text_content('#filaIva') or ''
        ok(('IVA' in txt) == (nombre in ('general', 'emprendedor')), f'{nombre}: checkout «{txt.strip()}»')
        pg.screenshot(path=f'{SALIDA}sri_{nombre}_checkout.png', full_page=True)
        pg.close()
    # Enlaces cortos
    pg = b.new_page()
    pg.route('https://script.google.com/**', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'configuracion': {'nombre_tienda': 'Prueba'}, 'categorias': [], 'productos': []})))
    pg.goto(BASE + 'index.html?t=prueba'); pg.wait_for_timeout(500)
    api = pg.evaluate('window.BOUTIQUE_API'); ok('AKfycbwyhh_' in api, 't=prueba abre la tienda de prueba')
    href = pg.evaluate("Tienda.conX('catalogo.html')"); ok(href == 'catalogo.html?t=prueba', 'los enlaces siguen con ?t=prueba: ' + href)
    pg.goto(BASE + 'index.html?t=noexiste'); pg.wait_for_timeout(500)
    ok(pg.evaluate('window.BOUTIQUE_ENLACE_ROTO') is True, 't desconocido → «enlace incompleto», no la original')
    pg.goto(BASE + 'index.html?x=AKfycbwyhh_nQbgQ4BsRDI83PvzfQL5XuqXuJQSB3iVEzcaWfbbH7L7-sOzWrSwbq7RLTKdL'); pg.wait_for_timeout(400)
    ok(pg.evaluate("Tienda.conX('catalogo.html')").startswith('catalogo.html?x=AKfy'), 'el enlace largo ?x sigue sirviendo')
    pg.goto(BASE + 'index.html'); pg.wait_for_timeout(400)
    ok('AKfycbxA9tk1' in pg.evaluate('window.BOUTIQUE_API'), 'sin nada abre la ORIGINAL')
    b.close()
print('FALLAS', fallas)
