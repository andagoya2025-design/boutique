"""Boutique 2.9.0: ubicación de entrega (adaptada de MiPedido) en el pago, y «Ver en el mapa» en el panel."""
import json, threading, http.server, functools, os, re
from playwright.sync_api import sync_playwright
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SALIDA = os.environ.get('SALIDA', '/tmp') + '/'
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
def abrir(b, ancho, geo=True):
    ctx = b.new_context(viewport={'width': ancho, 'height': 900}, geolocation={'latitude': -2.170998, 'longitude': -79.922359, 'accuracy': 12} if geo else None, permissions=['geolocation'] if geo else [])
    ctx.route('https://tile.openstreetmap.org/**', lambda r: r.fulfill(status=200, content_type='image/png', body=b''))
    pg = ctx.new_page(); errores = []
    pg.on('pageerror', lambda e: errores.append(str(e)))
    pg.goto(BASE + 'index.html?muestra=urbana'); pg.evaluate("k => localStorage.setItem('boutique_carrito_muestra_urbana', k)", CARRO)
    pg.goto(BASE + 'checkout.html?muestra=urbana'); pg.wait_for_timeout(900)
    return ctx, pg, errores
def llenar(pg):
    pg.fill('#cNombre', 'María López'); pg.fill('#cTelefono', '0991234567')
    pg.check('[name="entrega"][value="envio"]', force=True); pg.wait_for_timeout(200)
    pg.locator('.zona-op').first.click()
def pedido(pg):
    n = pg.evaluate("localStorage.getItem('boutique_num_muestra')")
    return pg.evaluate("n => JSON.parse(localStorage.getItem('boutique_pedido_muestra_' + String(n).padStart(4,'0')) || 'null')", n)
with sync_playwright() as p:
    b = p.chromium.launch()
    for ancho in (360, 390, 1280):
        ctx, pg, err = abrir(b, ancho)
        llenar(pg)
        ok(pg.is_visible('#btnGps') and pg.is_visible('#btnPegar') and pg.is_visible('#btnUbicWa'), f'{ancho}: tres opciones de ubicación visibles')
        cajas = pg.eval_on_selector_all('.ubic-op', 'b => b.map(x => [x.getBoundingClientRect().height, x.scrollWidth <= x.clientWidth + 1])')
        ok(all(h >= 56 and s for h, s in cajas), f'{ancho}: botones altos y sin letras cortadas {cajas}')
        ok(pg.evaluate('document.documentElement.scrollWidth <= innerWidth'), f'{ancho}: sin desborde a los lados')
        pg.click('#btnGps'); pg.wait_for_selector('#mapaUbic .mapa-pin', timeout=5000)
        ok('±12 m' in pg.text_content('#ubicZona'), f'{ancho}: GPS → «Ubicación lista (±12 m)» con mapa')
        pg.screenshot(path=f'{SALIDA}ubic_{ancho}_gps.png', full_page=False) if False else None
        pg.locator('#ubicZona').scroll_into_view_if_needed(); pg.screenshot(path=f'{SALIDA}ubic_{ancho}_gps.png')
        pg.click('#confirmar'); pg.wait_for_timeout(700)
        d = pedido(pg) or {}
        ok(d.get('direccion') == 'Ubicación marcada en el mapa' and 'https://maps.google.com/?q=-2.170998,-79.922359' in (d.get('referencia') or '') and len(d.get('referencia') or '') <= 120,
           f'{ancho}: sin dirección escrita pero con GPS → pedido con enlace del mapa: {d.get("referencia")}')
        ok(not err, f'{ancho}: sin errores {err}')
        if ancho == 390: pg.screenshot(path=f'{SALIDA}ubic_390_hecho.png', full_page=True)
        ctx.close()
    # Pegar enlace con coordenadas
    ctx, pg, err = abrir(b, 390)
    llenar(pg); pg.fill('#cDireccion', 'Urdesa Central, calle Guayacanes 214'); pg.fill('#cReferencia', 'portón negro, junto a la farmacia')
    pg.click('#btnPegar'); pg.wait_for_selector('#ubicDato')
    pg.screenshot(path=f'{SALIDA}ubic_390_pegar.png')
    pg.click('#ubicUsar'); pg.wait_for_timeout(200)
    ok(pg.is_visible('#ubicDato'), 'pegar vacío → no avanza y pide el enlace')
    pg.fill('#ubicDato', 'Mira mi casa https://www.google.com/maps/place/Urdesa/@-2.1712345,-79.9123456,17z/data=x'); pg.click('#ubicUsar'); pg.wait_for_timeout(300)
    ok(pg.locator('#mapaUbic .mapa-pin').count() == 1, 'enlace largo de Google Maps → saca el punto y muestra el mapa')
    pg.click('#confirmar'); pg.wait_for_timeout(700); d = pedido(pg) or {}
    ok(d.get('referencia', '').startswith('portón negro') and '?q=-2.171234,-79.912346' in d.get('referencia', ''), 'referencia + ubicación: ' + d.get('referencia', ''))
    ctx.close()
    # Enlace corto sin coordenadas
    ctx, pg, err = abrir(b, 390)
    llenar(pg); pg.fill('#cDireccion', 'Ceibos Norte mz 5 villa 12'); pg.click('#btnPegar'); pg.wait_for_selector('#ubicDato')
    pg.fill('#ubicDato', 'https://maps.app.goo.gl/AbC123xyz'); pg.click('#ubicUsar'); pg.wait_for_timeout(200)
    ok('Ubicación guardada' in pg.text_content('#ubicZona'), 'enlace corto → «Ubicación guardada»')
    pg.click('#confirmar'); pg.wait_for_timeout(700); d = pedido(pg) or {}
    ok(d.get('referencia') == 'https://maps.app.goo.gl/AbC123xyz', 'enlace corto guardado tal cual')
    ctx.close()
    # Por WhatsApp
    ctx, pg, err = abrir(b, 390)
    llenar(pg); pg.click('#btnUbicWa'); pg.click('#confirmar'); pg.wait_for_timeout(400)
    ok('dirección' in (pg.text_content('#errorCompra') or ''), 'WhatsApp sin dirección → pide escribir la dirección')
    pg.fill('#cDireccion', 'Alborada 9na etapa mz 12'); pg.click('#confirmar'); pg.wait_for_timeout(700); d = pedido(pg) or {}
    ok('Ubicación por WhatsApp' in d.get('referencia', '') and pg.locator('text=Enviar mi ubicación por WhatsApp').count() >= 1, 'WhatsApp → botón «Enviar mi ubicación por WhatsApp» al final')
    pg.screenshot(path=f'{SALIDA}ubic_390_whatsapp.png', full_page=True)
    ctx.close()
    # GPS negado
    ctx, pg, err = abrir(b, 390, geo=False)
    llenar(pg); pg.click('#btnGps'); pg.wait_for_timeout(1500)
    ok('No pudimos tomar tu ubicación' in pg.text_content('#ubicZona'), 'permiso negado → explica cómo activarlo y ofrece las otras opciones')
    pg.click('#confirmar'); pg.wait_for_timeout(300)
    ok('dirección o marca tu ubicación' in (pg.text_content('#errorCompra') or ''), 'sin nada → «Escribe tu dirección o marca tu ubicación»')
    ctx.close()
    # Retiro: Cómo llegar
    ctx, pg, err = abrir(b, 390)
    pg.check('[name="entrega"][value="retiro"]', force=True); pg.wait_for_timeout(200)
    a = pg.locator('#camposRetiro a'); ok(a.count() == 1 and 'google.com/maps/search' in a.get_attribute('href'), 'retiro → «Cómo llegar» con la dirección de la tienda')
    pg.locator('#pasoEntrega').scroll_into_view_if_needed(); pg.screenshot(path=f'{SALIDA}ubic_390_retiro.png')
    ctx.close()
    b.close()
print('FALLAS', fallas)
