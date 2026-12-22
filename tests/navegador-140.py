"""Boutique 1.4.0: producto, carrito, favoritos, portadas, looks (muestra Urbana y tienda con hoja)."""
import os, json, threading, http.server, functools
from playwright.sync_api import sync_playwright
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SAL = os.environ.get('SALIDA', '/tmp') + '/'
H = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(type('Silencio', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None}), directory=RAIZ))

threading.Thread(target=H.serve_forever, daemon=True).start()
B = f'http://127.0.0.1:{H.server_address[1]}/'; M = '?muestra=urbana'; F = []
def ok(c, m): print(('✅ ' if c else '❌ ') + m); (None if c else F.append(m))
MEDIR = "(()=>({w:document.documentElement.scrollWidth, rotas:[...document.querySelectorAll('img')].filter(i=>i.complete&&i.getBoundingClientRect().width&&!i.naturalWidth).length, chicas:[...document.querySelectorAll('body *')].filter(e=>e.offsetParent&&[...e.childNodes].some(n=>n.nodeType==3&&n.textContent.trim())&&parseFloat(getComputedStyle(e).fontSize)<13).map(e=>e.textContent.trim().slice(0,15)), toques:[...document.querySelectorAll('main a,main button,header a,header button')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<40&&e.getBoundingClientRect().width>0&&!e.closest('.migas')).map(e=>(e.textContent||e.getAttribute('aria-label')||'').trim().slice(0,15))}))()"
with sync_playwright() as p:
    nav = p.chromium.launch()
    def abrir(url, w=390, h=860):
        pg = nav.new_page(viewport={'width': w, 'height': h}); err = []
        pg.on('pageerror', lambda e: err.append(str(e)))
        pg.route('https://script.google.com/**', lambda r: r.abort())
        pg.route('https://www.google.com/**', lambda r: r.fulfill(body='<body style="margin:0;background:#e8e2d6"></body>', content_type='text/html'))
        pg.goto(B + url); pg.wait_for_timeout(1300); return pg, err
    for w in (320, 390, 1280):
        for pag in ('index.html' + M, 'catalogo.html' + M, 'producto.html' + M + '&id=MU-04', 'catalogo.html' + M + '&look=casual'):
            pg, err = abrir(pag, w)
            pg.evaluate('window.scrollTo(0,document.body.scrollHeight)'); pg.wait_for_timeout(700); pg.evaluate('window.scrollTo(0,0)'); pg.wait_for_timeout(300)
            m = pg.evaluate(MEDIR); nombre = pag.split('.html')[0] + ('_look' if 'look' in pag else '')
            ok(not err and m['w'] <= w and not m['rotas'], f'{nombre} {w}: sin desborde ({m["w"]}), fotos ok, sin errores {err[:1]}')
            if m['chicas']: print('   letras <13:', m['chicas'][:5])
            if m['toques']: print('   toques <40:', m['toques'][:5])
            pg.screenshot(path=SAL + f'b140_{nombre}_{w}.png', full_page=w != 1280); pg.close()
    # Portadas
    pg, err = abrir('index.html' + M, 1280)
    ok(pg.eval_on_selector_all('.diapo', 'e=>e.length') == 3, '3 portadas')
    pg.click('[data-diapo="2"]'); pg.wait_for_timeout(900)
    ok('Envíos' in pg.text_content('.diapo.activa .portada-h'), 'los puntos cambian de portada')
    ok(pg.eval_on_selector_all('.look', 'e=>e.length') == 6, '6 looks')
    ok(pg.text_content('.barra-promo').startswith('Envíos'), 'barra de promoción arriba')
    pg.close()
    pg, err = abrir('index.html' + M, 390)
    src = pg.evaluate("document.querySelector('.diapo.activa img').currentSrc")
    ok(src.endswith('_cel.jpg'), 'en celular usa la portada vertical: ' + src.split('/')[-1]); pg.close()
    # Producto: talla obligatoria, colores, carrito, pedido
    pg, err = abrir('producto.html' + M + '&id=MU-04', 390)
    ok(pg.eval_on_selector_all('.galeria-foto', 'e=>e.length') == 4, 'polo con 4 fotos')
    ok(pg.eval_on_selector_all('.color', 'e=>e.length') == 3, 'polo con 3 colores')
    pg.click('#agregar'); pg.wait_for_timeout(200)
    ok(pg.is_visible('#avisoTalla'), 'sin talla no se agrega (pide talla)')
    pg.click('.color[data-color="2"]'); pg.wait_for_timeout(300)
    ok(pg.text_content('#colorNombre') == 'Vino' and 'polo_vino' in pg.get_attribute('.galeria-foto img', 'src'), 'al elegir Vino cambia la foto')
    pg.click('.talla[data-talla="L"]'); pg.click('#mas'); pg.click('#agregar'); pg.wait_for_timeout(500)
    ok(pg.is_visible('.carrito-caja') and 'Talla L · Vino' in pg.text_content('#carritoLista'), 'carrito abierto con Polo talla L Vino')
    ok('$31.80' in pg.text_content('.total'), 'total 2 × 15,90 = 31,80: ' + pg.text_content('.total'))
    pg.screenshot(path=SAL + 'b140_carrito_390.png')
    pg.fill('#pedidoNombre', 'Ana'); pg.click('[data-enviar-pedido]'); pg.wait_for_timeout(300)
    ok(pg.is_visible('.confirmado') and 'Pedido de muestra #' in pg.text_content('.confirmado'), 'en la muestra, «Enviar pedido» muestra la confirmación con número')
    ok(not pg.is_visible('[data-cuenta="carrito"]'), 'el carrito queda vacío después de enviar')
    pg.screenshot(path=SAL + 'b150_confirmado_390.png')
    pg.click('.modal-x'); pg.wait_for_timeout(200)
    pg.click('#verGuia'); pg.wait_for_timeout(200)
    ok(pg.is_visible('.tabla-tallas'), 'guía de tallas se abre'); pg.click('.modal-x')
    pg.click('.galeria-foto >> nth=0'); pg.wait_for_timeout(300)
    ok(pg.is_visible('#visor'), 'la foto se abre en grande con zoom'); pg.click('.visor-x')
    pg.click('.fav.grande'); pg.wait_for_timeout(200)
    ok(pg.text_content('[data-cuenta="fav"]') == '1', 'favorito guardado')
    ok(pg.eval_on_selector_all('#combina .producto', 'e=>e.length') >= 3, 'completa tu look con prendas')
    pg.goto(B + 'catalogo.html' + M + '&favoritos=1'); pg.wait_for_timeout(1000)
    ok(pg.text_content('#contador') == '1 producto', 'favoritos muestra 1 producto')
    pg.goto(B + 'catalogo.html' + M + '&look=casual'); pg.wait_for_timeout(1000)
    ok(pg.text_content('#contador') == '3 productos' and 'Casual' in pg.text_content('#cabezaEspecial'), 'look casual = 3 prendas')
    pg.goto(B + 'producto.html' + M + '&id=MU-05'); pg.wait_for_timeout(1000)
    ok(pg.is_disabled('#agregar') and 'Avísame' in pg.text_content('#pedirYa'), 'bomber agotada: no se agrega, «Avísame»')
    pg.goto(B + 'producto.html' + M + '&id=NO-EXISTE'); pg.wait_for_timeout(900)
    ok('ya no está disponible' in pg.text_content('#ficha'), 'producto inexistente: mensaje claro')
    pg.goto(B + 'index.html'); pg.wait_for_timeout(600)
    ok(pg.text_content('[data-cuenta="carrito"]') in ('', None) or not pg.is_visible('[data-cuenta="carrito"]'), 'el carrito de la muestra no se mezcla con la tienda real')
    ok(not err, 'sin errores ' + str(err[:2])); pg.close()
    # Tienda con hoja (sin galería ni colores) + WhatsApp real
    CONF = {'nombre_tienda': 'Tienda Real', 'whatsapp': '0991234567', 'version': '1.2.0'}
    PR = [{'id_producto': 'P-1', 'nombre': 'Camiseta <b>x</b>', 'categoria': 'Camisetas', 'precio': 10, 'precio_oferta': '', 'stock': 3, 'talla': 'S, M', 'color': 'Negro', 'estado': 'activo', 'destacado': 'si', 'imagen_principal_url': ''}]
    ctx = nav.new_context(viewport={'width': 390, 'height': 860}); ctx.route('https://wa.me/**', lambda r: r.fulfill(body='ok', content_type='text/plain'))
    pg = ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
    PEDIDOS = []
    def falso(r):
        cuerpo = r.request.post_data or ''
        if 'crearPedido' in cuerpo: PEDIDOS.append(json.loads(cuerpo)); return r.fulfill(body=json.dumps({'ok': True, 'numero': '0007', 'total': 10}), content_type='application/json', headers={'Access-Control-Allow-Origin': '*'})
        r.fulfill(body=json.dumps({'ok': True, 'data': {'configuracion': CONF, 'categorias': [{'nombre': 'Camisetas'}], 'productos': PR}}), content_type='application/json', headers={'Access-Control-Allow-Origin': '*'})
    pg.route('https://script.google.com/**', falso)
    pg.goto(B + 'producto.html?id=P-1'); pg.wait_for_timeout(1200)
    ok(pg.eval_on_selector_all('.talla', 'e=>e.length') == 2 and '<b>' in pg.text_content('h1'), 'tienda con hoja: tallas S y M, nombre escapado')
    pg.click('.talla[data-talla="M"]')
    with pg.expect_popup() as pop: pg.click('#pedirYa')
    u = pop.value.url
    ok('wa.me/593991234567' in u and 'Talla%20M' in u, 'Comprar ya abre WhatsApp del negocio con la talla'); pop.value.close()
    pg.click('#agregar'); pg.wait_for_timeout(400)
    pg.fill('#pedidoNombre', 'Luis')
    with pg.expect_popup() as pop: pg.click('[data-enviar-pedido]')
    pop.value.wait_for_url('**wa.me**', timeout=8000)
    u = __import__('urllib.parse').parse.unquote(pop.value.url)
    ok('Total' in u and '#0007' in u, 'pedido guardado (#0007) y WhatsApp con número y total'); pop.value.close()
    ok(len(PEDIDOS) == 1 and PEDIDOS[0]['items'][0]['id'] == 'P-1' and PEDIDOS[0]['cliente'] == 'Luis' and 'precio' not in PEDIDOS[0]['items'][0], 'el pedido se manda sin precios (el script los calcula)')
    pg.wait_for_timeout(300); ok(pg.is_visible('.confirmado') and '#0007' in pg.text_content('.confirmado'), 'confirmación «Pedido enviado #0007»')
    ok(not err, 'sin errores ' + str(err[:2])); pg.close(); nav.close()
print('FALLAS', len(F))
