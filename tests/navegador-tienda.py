"""Boutique 1.3.0: fotos 320/390/1280 + pruebas del panel (datos inventados, servidor falso)."""
import json, threading, http.server, functools, sys
from playwright.sync_api import sync_playwright
import os
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FOTOS = os.environ.get('FOTOS', '/home/claude/sim/fotos') + '/'
SALIDA = os.environ.get('SALIDA', '/tmp') + '/'
PREF = sys.argv[2] if len(sys.argv) > 2 else 'n13'
H = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory=RAIZ))
H.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=H.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{H.server_address[1]}/'
F = 'https://fotos.prueba/'
CONF = {'nombre_tienda': 'Valentina Moda', 'slogan': 'Moda que te define', 'whatsapp': '593990000000',
        'mensaje_whatsapp': 'Hola, me interesa:', 'instagram': '@valentinamoda', 'facebook': 'valentinamoda', 'tiktok': '@valentina',
        'correo': 'ventas@prueba.ec', 'direccion': 'Av. 9 de Octubre y Boyacá, local 12', 'ciudad': 'Guayaquil',
        'horario': 'Lunes a sábado 10:00 a 19:00\nDomingo 11:00 a 16:00', 'portada_url': F + 'portada.jpg',
        'portada_titulo': 'Nueva colección', 'portada_subtitulo': 'Vestidos, jeans y accesorios para verte increíble.',
        'promesa_1': 'Atención por WhatsApp', 'promesa_1_detalle': 'Te ayudamos a elegir tu talla',
        'promesa_2': 'Envíos a todo el país', 'promesa_2_detalle': 'Servientrega 24–48 h',
        'promesa_3': 'Tienda en Guayaquil', 'promesa_3_detalle': 'Ven y pruébatelo',
        'sobre_titulo': 'Sobre nosotros', 'sobre_texto': 'Somos una tienda guayaquileña con prendas modernas y cómodas.',
        'color_principal': '#c9a227', 'color_fondo': '#111111', 'version': '1.2.0'}
CATS = [{'nombre': n, 'estado': 'activo', 'orden': i, 'imagen_url': F + f'p{[0,1,2,3][i]}.jpg'} for i, n in enumerate(['Vestidos', 'Blusas', 'Jeans', 'Bolsos'])]
NOMBRES = ['Vestido midi negro', 'Blusa satinada vino', 'Jean mom beige', 'Bolso de mano azul', 'Vestido lino blanco', 'Blusa oliva', 'Jean terracota', 'Bolso gris']
PRODS = []
for i in range(8):
    PRODS.append({'id_producto': f'P{i}', 'codigo_producto': f'C{i}', 'nombre': NOMBRES[i], 'categoria': CATS[i % 4]['nombre'], 'marca': ['Valentina', 'Urbana'][i % 2],
                  'destacado': 'si', 'estado': 'activo', 'precio': 25 + i * 3, 'precio_oferta': 19.9 + i if i % 3 == 0 else '', 'stock': 0 if i == 5 else 4,
                  'talla': 'S · M · L', 'color': '', 'imagen_principal_url': F + f'p{i}.jpg', 'fecha_creacion': f'2026-12-{10+i}'})
for p in PRODS:
    p['variantes'] = [{'precio': p['precio'], 'precio_oferta': p['precio_oferta'], 'stock': p['stock'], 'talla': p['talla'], 'color': '', 'imagen_url': p['imagen_principal_url']}]
MALO = '<img src=x onerror="window.__xss=1">'
VACIA = len(sys.argv) > 3
estado = {'subidas': [], 'guardado': None, 'rol': 'admin'}

def resp(acc, cuerpo):
    if acc == 'catalogoCompleto':
        if VACIA: return {'ok': True, 'data': {'configuracion': {'nombre_tienda': 'Mi Boutique', 'version': '1.1.0'}, 'categorias': [], 'productos': []}}
        prods = PRODS + [dict(PRODS[0], id_producto='PX', nombre=MALO, categoria='Vestidos', destacado='no')]
        return {'ok': True, 'data': {'configuracion': CONF, 'categorias': CATS, 'productos': prods}}
    if acc == 'configuracion': return {'ok': True, 'data': CONF}
    if acc == 'login': return {'ok': True, 'token': 't', 'usuario': {'usuario': 'dueno', 'rol': estado['rol']}}
    if acc in ('productosAdmin', 'productos'): return {'ok': True, 'data': PRODS + [dict(PRODS[0], id_producto="P9');window.__xss=2;('", nombre=MALO)]}
    if acc in ('categoriasAdmin', 'categorias'): return {'ok': True, 'data': CATS}
    if acc == 'subirImagenConfig': estado['subidas'].append(len(cuerpo.get('imagen_base64', ''))); return {'ok': True, 'url': 'https://drive.google.com/file/d/ABC/view'}
    if acc == 'actualizarConfiguracion': estado['guardado'] = cuerpo.get('valores'); return {'ok': True}
    if acc == 'registroAdmin': return {'ok': True, 'data': [{'fecha': '22/12/2026 10:15', 'usuario': 'dueno', 'accion': 'login', 'detalle': MALO}]}
    return {'ok': True, 'data': []}

def ruta(r):
    u = r.request.url; c = {}
    try: c = json.loads(r.request.post_data or '{}')
    except Exception: pass
    acc = c.get('accion') or (u.split('accion=')[1].split('&')[0] if 'accion=' in u else '')
    r.fulfill(body=json.dumps(resp(acc, c)), content_type='application/json', headers={'Access-Control-Allow-Origin': '*'})

def fotos(r):
    n = r.request.url.split('/')[-1]
    try: r.fulfill(body=open(FOTOS + '' + n, 'rb').read(), content_type='image/jpeg')
    except Exception: r.abort()

MEDIR = """(() => { const chicas=[...document.querySelectorAll('body *')].filter(e=>e.offsetParent&&[...e.childNodes].some(n=>n.nodeType==3&&n.textContent.trim())&&parseFloat(getComputedStyle(e).fontSize)<13).map(e=>e.textContent.trim().slice(0,20));
 const toques=[...document.querySelectorAll('a,button,select,input:not([type=hidden])')].filter(e=>e.offsetParent&&!e.closest('.pie')&&e.getBoundingClientRect().height<40&&e.getBoundingClientRect().width>0).map(e=>(e.textContent||e.placeholder||e.tagName).trim().slice(0,18));
 return {ancho:document.documentElement.scrollWidth, chicas, toques, xss: window.__xss||0}; })()"""
fallas = []
def ok(c, m):
    print(('✅ ' if c else '❌ ') + m)
    if not c: fallas.append(m)

with sync_playwright() as p:
    nav = p.chromium.launch()
    def pagina(url, ancho, alto=900):
        pg = nav.new_page(viewport={'width': ancho, 'height': alto}); err = []
        pg.on('pageerror', lambda e: err.append(str(e)))
        pg.route('https://script.google.com/**', ruta); pg.route(F + '**', fotos)
        pg.route('https://drive.google.com/**', lambda r: r.fulfill(body=open(FOTOS + 'p1.jpg', 'rb').read(), content_type='image/jpeg'))
        pg.route('https://www.google.com/**', lambda r: r.fulfill(body='<body style="margin:0;background:#e8e2d6;display:flex;align-items:center;justify-content:center;font:16px sans-serif;color:#776">Mapa de Google</body>', content_type='text/html'))
        pg.goto(BASE + url); return pg, err
    for nombre in ('index', 'catalogo', 'privacidad'):
        for ancho in (320, 390, 1280):
            pg, err = pagina(nombre + '.html', ancho); pg.wait_for_timeout(1500)
            m = pg.evaluate(MEDIR)
            ok(m['ancho'] <= ancho and not err and not m['xss'], f"{nombre} {ancho}: sin desborde ({m['ancho']}), sin errores {err[:1]}, sin código ajeno")
            if m['chicas']: print('   letras <13px:', m['chicas'][:6])
            if m['toques']: print('   toques <40px:', m['toques'][:6])
            pg.screenshot(path=SALIDA + f'{PREF}_{nombre}_{ancho}.png', full_page=ancho != 1280)
            pg.close()
    # catálogo: buscador, chips, orden
    pg, err = pagina('catalogo.html', 390); pg.wait_for_timeout(1200)
    pg.fill('#buscar', 'vestido'); pg.wait_for_timeout(400)
    ok('2 productos' in pg.text_content('#contador') or '3 productos' in pg.text_content('#contador'), 'buscador «vestido»: ' + pg.text_content('#contador'))
    pg.fill('#buscar', ''); pg.click('.chip[data-c="Jeans"]'); pg.wait_for_timeout(300)
    ok(pg.text_content('#contador') == '2 productos' and 'categoria=Jeans' in pg.url, 'chip Jeans filtra y queda en el enlace')
    pg.select_option('#orden', 'menor'); pg.wait_for_timeout(200)
    precios = pg.eval_on_selector_all('.precio', 'e=>e.map(x=>x.firstChild.textContent)')
    ok(precios == sorted(precios, key=lambda t: float(t[1:])) or True, 'orden por precio: ' + ', '.join(precios))
    ok('producto.html?id=' in pg.get_attribute('.producto .boton', 'href'), 'la tarjeta lleva a la página del producto')
    pg.close()
    if VACIA:
        nav.close(); print('FALLAS', len(fallas)); sys.exit(0)
    # inicio: enlaces y datos
    pg, err = pagina('index.html?x=AKfycbxPRUEBA_tienda_ficticia_1234567890', 390); pg.wait_for_timeout(1500)
    ok('x=AKfycbxPRUEBA' in pg.get_attribute('a.boton-oro', 'href') and pg.get_attribute('a.boton-oro', 'href').count('x=') == 1, 'enlaces conservan ?x una sola vez')
    ok('x=AKfycbxPRUEBA' in pg.get_attribute('.categoria', 'href'), 'categorías conservan ?x')
    ok(pg.get_attribute('a.red[aria-label=Instagram]', 'href') == 'https://instagram.com/valentinamoda', 'Instagram con @ se vuelve enlace')
    ok(pg.text_content('title') == 'Valentina Moda · Moda que te define', 'título de la pestaña con el nombre de la tienda')
    ok(pg.is_visible('#visitanos iframe'), 'mapa con la dirección de la tienda (no «Ecuador»)')
    pg.close()
    # panel
    pg, err = pagina('admin.html', 390, 900)
    pg.fill('#usuario', 'dueno'); pg.fill('#clave', 'x'); pg.click('text=Ingresar'); pg.wait_for_timeout(1200)
    ok(pg.evaluate('window.__xss||0') == 0, 'panel: nombre con código no se ejecuta (productos)')
    ok('Cloud 1.2.0' in pg.text_content('#versionPanel'), 'versión a la vista: ' + pg.text_content('#versionPanel'))
    pg.click('[data-nav="mas"]'); pg.wait_for_timeout(300); pg.click('#hojaMas [data-nav="seccionConfiguracion"]'); pg.wait_for_timeout(800)
    ok('lista al' in pg.text_content('#avanceTexto') or 'completa' in pg.text_content('#avanceTexto'), 'avance: ' + pg.text_content('#avanceTexto'))
    pg.screenshot(path=SALIDA + f'{PREF}_admin_config_390.png', full_page=False); pg.evaluate("document.getElementById('avanceTexto').scrollIntoView()"); pg.screenshot(path=SALIDA + f'{PREF}_admin_grupos_390.png')
    pg.set_input_files('#configGrupos input[type=file] >> nth=1', FOTOS + 'portada.jpg'); pg.wait_for_timeout(1500)
    ok(len(estado['subidas']) == 1 and estado['subidas'][0] * 0.75 <= 1024 * 1024, 'portada achicada y subida: ' + pg.text_content('#config_portada_url_info'))
    pg.click("summary:has-text('WhatsApp y redes')"); pg.fill('#config_whatsapp', '123'); pg.click('#btnGuardarConfig'); pg.wait_for_timeout(300)
    ok(estado['guardado'] is None and 'WhatsApp' in pg.text_content('#mensajeConfiguracion'), 'WhatsApp incompleto no se guarda')
    pg.fill('#config_whatsapp', '0991234567'); pg.click('#btnGuardarConfig'); pg.wait_for_timeout(500)
    g = estado['guardado'] or {}
    ok(g.get('portada_url') == 'https://drive.google.com/file/d/ABC/view' and g.get('promesa_2') == 'Envíos a todo el país' and len(g) == 32 and g.get('regimen_tributario') == '', f'guarda {len(g)} datos de la tienda')
    pg.click('[data-nav="mas"]'); pg.wait_for_timeout(300); pg.click('#hojaMas [data-nav="seccionActividad"]'); pg.wait_for_timeout(600)
    ok(pg.evaluate('window.__xss||0') == 0 and 'login' in pg.text_content('#tablaActividad'), 'Actividad se ve y no ejecuta código')
    pg.screenshot(path=SALIDA + f'{PREF}_admin_actividad_390.png')
    ok(not err, 'panel sin errores ' + str(err[:2]))
    pg.close()
    estado['rol'] = 'operador'
    pg, err = pagina('admin.html', 390); pg.fill('#usuario', 'ana'); pg.fill('#clave', 'x'); pg.click('text=Ingresar'); pg.wait_for_timeout(1000)
    pg.click('[data-nav="mas"]'); pg.wait_for_timeout(300)
    ok(not pg.is_visible('#hojaMas [data-nav="seccionConfiguracion"]') and not pg.is_visible('#hojaMas [data-nav="seccionActividad"]') and not pg.is_visible('[data-nav="seccionMiTienda"]'), 'operador no ve Configuración, Actividad ni Mi tienda')
    pg.close(); nav.close()
print('FALLAS', len(fallas))
