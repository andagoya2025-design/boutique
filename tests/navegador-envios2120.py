"""Boutique 2.12.0 · envío local (motorizado, con mapa) y a otra ciudad (paquetería, sin mapa): pago, panel y «Mi pedido»."""
import json, os, threading, http.server, functools
from playwright.sync_api import sync_playwright
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SALIDA = os.environ.get('SALIDA', '/tmp') + '/'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
H = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=RAIZ)); threading.Thread(target=H.serve_forever, daemon=True).start()
B = f'http://127.0.0.1:{H.server_address[1]}/'
X = 'AKfycbwyhh_nQbgQ4BsRDI83PvzfQL5XuqXuJQSB3iVEzcaWfbbH7L7-sOzWrSwbq7RLTKdL'
D = json.load(open(RAIZ + '/muestra/urbana/datos.json')); C = D['configuracion']
C.update({'version': '2.2.0', 'cuentas_bancarias': [], 'pago_contraentrega': 'si', 'pago_tienda': 'si', 'retiro_tienda': 'si',
          'envio_zonas': C['envio_zonas'] + [{'nombre': 'Daule', 'costo': 5, 'tiempo': '48 h'}], 'envio_tipos': json.dumps({'Daule': 'paqueteria'})})
CAT = {'ok': True, 'data': {'configuracion': C, 'categorias': D['categorias'], 'productos': D['productos']}}
F = []
def ok(c, t): print(('✅ ' if c else '❌ ') + t); (None if c else F.append(t))
CARRO = json.dumps([{'id': 'MU-01', 'nombre': 'Vestido midi negro', 'talla': 'M', 'color': 'Negro', 'cantidad': 1, 'precio': 27.9, 'foto': ''}])
def abrir(b, ancho):
    ctx = b.new_context(viewport={'width': ancho, 'height': 900}, geolocation={'latitude': -2.17, 'longitude': -79.92, 'accuracy': 10}, permissions=['geolocation'])
    pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); env = []
    def api(r):
        if r.request.method != 'POST': return r.fulfill(status=200, content_type='application/json', body=json.dumps(CAT))
        d = json.loads(r.request.post_data); env.append(d)
        r.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'numero': '0021', 'codigo': 'abc', 'subtotal': 27.9, 'costo_envio': 5, 'descuento': 0, 'total': 32.9, 'items': [], 'cuentas': []}))
    pg.route('https://script.google.com/**', api); pg.route('https://tile.openstreetmap.org/**', lambda r: r.fulfill(status=200, body=b''))
    pg.goto(B + 'index.html?x=' + X); pg.wait_for_timeout(500)
    tid = pg.evaluate("Object.keys(localStorage).filter(k=>k.indexOf('boutique_nombre_')===0)[0].replace('boutique_nombre_','')")
    pg.evaluate("t => localStorage.setItem('boutique_carrito_' + t, " + json.dumps(CARRO) + ")", tid)
    pg.goto(B + 'checkout.html?x=' + X); pg.wait_for_timeout(1200)
    pg.fill('#cNombre', 'Ana Ruiz'); pg.fill('#cTelefono', '0991234567'); pg.click('.opcion:has-text("Envío a domicilio")'); pg.wait_for_timeout(200)
    return ctx, pg, errs, env
with sync_playwright() as p:
    b = p.chromium.launch()
    for ancho in (320, 390, 1280):
        ctx, pg, errs, env = abrir(b, ancho)
        ok(pg.is_hidden('#bloqueUbic') and pg.is_hidden('#bloquePaq'), f'{ancho}: sin zona elegida no se pide mapa ni cédula')
        ok('con motorizado' in pg.text_content('.zona-op:has-text("Guayaquil Norte")') and 'por paquetería' in pg.text_content('.zona-op:has-text("Otras provincias")') and 'por paquetería' in pg.text_content('.zona-op:has-text("Daule")'), f'{ancho}: cada zona dice cómo llega (Daule marcada por el dueño, «Otras provincias» por su nombre)')
        pg.click('.zona-op:has-text("Guayaquil Norte")'); pg.wait_for_timeout(200)
        ok(pg.is_visible('#btnGps') and pg.is_hidden('#bloquePaq'), f'{ancho}: zona local → se ofrece el mapa/ubicación, no la cédula')
        pg.click('#btnGps'); pg.wait_for_timeout(1200)
        pg.click('.zona-op:has-text("Daule")'); pg.wait_for_timeout(200)
        ok(pg.is_hidden('#bloqueUbic') and pg.is_visible('#cCiudad') and pg.is_visible('#cCedula') and 'completa' in pg.text_content('#etqDireccion'), f'{ancho}: zona de paquetería → ciudad, cédula y dirección completa; sin mapa')
        ok(pg.evaluate("document.documentElement.scrollWidth <= innerWidth"), f'{ancho}: sin desborde')
        pg.locator('#pasoEntrega').scroll_into_view_if_needed(); pg.screenshot(path=f'{SALIDA}env_paq_{ancho}.png')
        pg.click('.opcion:has-text("contra entrega")'); pg.click('#confirmar'); pg.wait_for_timeout(300)
        ok('ciudad' in (pg.text_content('#errorCompra') or ''), f'{ancho}: falta ciudad → lo pide')
        pg.fill('#cCiudad', 'Daule'); pg.fill('#cCedula', '09123'); pg.click('#confirmar'); pg.wait_for_timeout(300)
        ok('cédula' in (pg.text_content('#errorCompra') or ''), f'{ancho}: cédula incompleta → lo pide')
        pg.fill('#cCedula', '0912345678'); pg.fill('#cDireccion', 'Av. Vicente Piedrahita y Calle 5, barrio El Recreo'); pg.fill('#cReferencia', 'casa verde')
        pg.click('#confirmar'); pg.wait_for_timeout(1200)
        d = [x for x in env if x.get('accion') == 'crearPedido']
        ok(d and d[0]['ciudad'] == 'Daule' and d[0]['referencia'] == 'CI 0912345678 · casa verde' and 'maps' not in d[0]['referencia'] and d[0]['zona'] == 'Daule', f'{ancho}: el pedido lleva ciudad, CI y referencia; sin enlace del mapa: {d[0] if d else None}')
        ok(pg.is_visible('#hecho'), f'{ancho}: pedido recibido')
        ok(not errs, f'{ancho}: sin errores {errs[:2]}')
        ctx.close()
    # «Mi pedido» con guía de paquetería (muestra)
    ctx = b.new_context(viewport={'width': 390, 'height': 900}); pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(B + 'index.html?muestra=urbana')
    pg.evaluate("localStorage.setItem('boutique_pedido_muestra_0031', JSON.stringify({numero:'0031',fecha:new Date().toISOString(),estado:'enviado',cliente:'Ana',items:[{nombre:'Vestido',cantidad:1,subtotal:27.9}],subtotal:27.9,total:34.4,costo_envio:6.5,entrega:'envio',zona:'Otras provincias (Servientrega)',direccion:'Calle 1',pago:'contraentrega',guia:'Servientrega · 1234567890',historial:[{estado:'nuevo',fecha:new Date().toISOString()},{estado:'enviado',fecha:new Date().toISOString()}],tienda:{nombre:'Urbana'}}))")
    pg.goto(B + 'pedido.html?muestra=urbana&n=0031&c=muestra'); pg.wait_for_timeout(1200)
    caja = pg.text_content('.guia-caja') if pg.locator('.guia-caja').count() else ''
    a = pg.locator('.guia-caja a')
    ok('Tu paquete va con Servientrega' in caja and '1234567890' in caja and a.count() == 1 and a.get_attribute('href') == 'https://www.servientrega.com.ec/', '«Mi pedido»: empresa, guía para copiar y botón «Rastrear en Servientrega»')
    pg.screenshot(path=SALIDA + 'env_mipedido_390.png', full_page=True)
    ok(not errs, f'«Mi pedido» sin errores {errs[:2]}')
    ctx.close()
    b.close()
print('FALLAS', len(F))
