"""Boutique 2.13.0 · versión del panel, enlace que no es de un mapa, aviso de unidades agotadas al verificar y dirección sin anotar."""
import os, json
__file__ = os.path.abspath(__file__)
src = open(os.path.join(os.path.dirname(__file__), 'navegador-panel200.py')).read(); exec(src[:src.index('MEDIR =')])
MALO = 'https://premios-gratis.example/entrar'
def ped(n, ref, estado='nuevo'):
    return {'numero': n, 'fecha': '2026-12-31T13:00:00Z', 'cliente': 'Cliente ' + n, 'telefono': '0991234567', 'items': [{'id': 'P1', 'nombre': 'Polo azul', 'cantidad': 1, 'subtotal': 19.9}], 'subtotal': 19.9, 'costo_envio': 3, 'total': 22.9, 'estado': estado, 'entrega': 'envio', 'zona': 'Norte', 'direccion': 'Calle 1', 'referencia': ref, 'pago': 'contraentrega', 'codigo': 'x'}
TRAMPA = ped('0043', 'https://maps.app.goo.gl/bueno1 HTTP://malo.example/a malo.com/entrar', 'verificado'); TRAMPA['direccion'] = 'Cdla.Kennedy mz.3 villa 5 https://malo.example/b'
PEDS = [TRAMPA, ped('0041', 'casa · ' + MALO, 'verificado'), ped('0040', 'https://maps.app.goo.gl/abc123', 'verificado'), ped('0042', '')]
with sync_playwright() as p:
    nav = p.chromium.launch(); g = globals(); g['nav'] = nav
    for ancho in (320, 390, 1280):
        pg, err, E, ctx = correr('2.3.0', ancho=ancho); estados = []
        def extra(r):
            c = {}
            try: c = json.loads(r.request.post_data or '{}')
            except Exception: pass
            a = c.get('accion') or ''
            u = r.request.url
            if 'accion=pedidosAdmin' in u or a == 'pedidosAdmin': return r.fulfill(body=json.dumps({'ok': True, 'data': PEDS, 'resumen': {'nuevos': 1, 'ultimo': '0042', 'semana': [], 'mas_vendidos': []}}), content_type='application/json')
            if a == 'estadoPedido':
                estados.append(c)
                if not c.get('forzar'): return r.fulfill(body=json.dumps({'ok': False, 'falta_stock': True, 'mensaje': 'Ya no hay unidades suficientes.\n\n«Polo azul»: piden 1, quedan 0'}), content_type='application/json')
                return r.fulfill(body=json.dumps({'ok': True, 'mensaje': 'Listo'}), content_type='application/json')
            return r.fallback()
        pg.route('https://script.google.com/**', extra)
        v = pg.evaluate("document.getElementById('versionPanel').textContent")
        ok('Pantalla ' + pg.evaluate('Tienda.VERSION') in v and 'Cloud 2.3.0 ✓' in v, f'{ancho}: el panel dice la versión real: {v}')
        pg.evaluate("window.panelOlvidar && panelOlvidar(); mostrarSeccion('seccionPedidos')"); pg.wait_for_timeout(1500)
        t41 = pg.locator('.ped-tarjeta:has-text("#0041")'); t40 = pg.locator('.ped-tarjeta:has-text("#0040")')
        ok(t41.locator('.ped-mapa').count() == 0 and 'no es de un mapa conocido' in t41.text_content() and MALO in t41.text_content(), f'{ancho}: enlace extraño se muestra con advertencia, no como mapa')
        ok(t40.locator('.ped-mapa').count() == 1, f'{ancho}: mapa de Google sigue con «Ver en el mapa»')
        pg.evaluate("window.__abierto=[]; window.open=(u)=>{__abierto.push(u); return null;}")
        t41.locator('[data-repartidor]').click(); pg.wait_for_timeout(200)
        m = urllib.parse.unquote(pg.evaluate("__abierto.filter(x=>x&&x.indexOf('wa.me')>-1)[0]||''"))
        ok(MALO not in m and 'Confirme la ubicación con el cliente' in m, f'{ancho}: el enlace extraño no le llega al repartidor')
        pg.evaluate("__abierto=[]"); pg.locator('.ped-tarjeta:has-text("#0043") [data-repartidor]').click(); pg.wait_for_timeout(200)
        m = urllib.parse.unquote(pg.evaluate("__abierto.filter(x=>x&&x.indexOf('wa.me')>-1)[0]||''"))
        ok('malo' not in m.lower() and 'Ubicación: https://maps.app.goo.gl/bueno1' in m and 'Cdla.Kennedy mz.3 villa 5' in m, f'{ancho}: varios enlaces mezclados: solo pasa el mapa y la dirección queda intacta')
        ok(pg.evaluate('document.documentElement.scrollWidth') <= ancho, f'{ancho}: sin desborde')
        b = pg.locator('.ped-tarjeta:has-text("#0042") [data-p2="verificado"]')
        b.click(); pg.wait_for_timeout(700)
        ok('quedan 0' in pg.text_content('.ui-caja') and estados[-1].get('avisar_stock') is True, f'{ancho}: avisa que ya no hay unidades')
        pg.screenshot(path=SAL + f'seguro_stock_{ancho}.png')
        pg.click('.ui-caja [data-no]'); pg.wait_for_timeout(500)
        ok(len(estados) == 1 and b.is_enabled(), f'{ancho}: «Volver» no verifica y el botón sigue disponible')
        b.click(); pg.wait_for_timeout(700); pg.click('.ui-caja [data-si]'); pg.wait_for_timeout(800)
        ok(estados[-1].get('forzar') is True, f'{ancho}: «Sí, continuar» verifica')
        ok(not err, f'{ancho}: sin errores {err[:2]}'); ctx.close()
    # zona guardada con espacio al final
    pg = nav.new_page(); pg.goto(B + 'index.html?muestra=urbana'); pg.wait_for_timeout(600)
    ok(pg.evaluate("Tienda.tipoZona('Daule', {envio_tipos: JSON.stringify({'Daule ': 'paqueteria'})})") == 'paqueteria', 'zona guardada como «Daule » sigue siendo paquetería')
    pg.close()
    # dirección sin anotar
    ctx = nav.new_context(viewport={'width': 390, 'height': 800}); llamadas = []
    local = B.rstrip('/')
    def sitio(r):
        u = urllib.parse.urlsplit(r.request.url)
        resp = r.fetch(url=local + u.path + (('?' + u.query) if u.query else ''))
        r.fulfill(response=resp)
    for h in ('mitienda-sin-anotar.com', 'boutique.iasyndigital.fyi', 'abc123.boutique-dsk.pages.dev'):
        ctx.route(f'https://{h}/**', sitio)
    ctx.route('https://script.google.com/**', lambda r: (llamadas.append(r.request.url), r.fulfill(body='{"ok":false}', content_type='application/json')))
    pg = ctx.new_page()
    def ver(url):
        llamadas.clear(); pg.goto(url); pg.wait_for_timeout(900)
        return pg.text_content('body'), list(llamadas)
    t, ll = ver('https://mitienda-sin-anotar.com/index.html')
    ok('aún no está conectada' in t and not any('AKfycbxA9tk' in x for x in ll), 'dominio sin anotar y sin código: bloqueado, no abre la tienda original')
    pg.screenshot(path=SAL + 'seguro_dominio_390.png')
    for q in ('index.html?muestra=a', 'index.html?a=1&muestra=-', 'checkout.html?muestra=a', 'admin.html?muestra=urbana', 'index.html?t=prueba', 'index.html?muestra=urbana', 'admin?muestra=urbana'.replace('admin?', 'admin.html?x=&')):
        t, ll = ver('https://mitienda-sin-anotar.com/' + q)
        ok('aún no está conectada' in t and not any('AKfycbxA9tk' in x for x in ll), f'dominio sin anotar no se salta con {q}')
    ctx.route('**/instalar?*', lambda r: r.fulfill(body=open(RAIZ + '/instalar.html', encoding='utf-8').read(), content_type='text/html'))
    ver('https://boutique.iasyndigital.fyi/instalar?lic=IAS-1'); s_ = pg.evaluate('SITIO')
    ok(s_ == 'https://boutique.iasyndigital.fyi/', f'instalador en vivo (sin .html): enlaces limpios y sin licencia {s_}')
    for url, n in (('https://boutique.iasyndigital.fyi/index.html', 'dirección propia'), ('https://abc123.boutique-dsk.pages.dev/index.html', 'vista previa'),
                   ('https://boutique.iasyndigital.fyi/index.html?t=prueba', 'enlace corto en la pantalla de todos'), ('https://mitienda-sin-anotar.com/instalar.html', 'instalador'),
                   ('https://boutique.iasyndigital.fyi/index.html?muestra=Urbana', 'muestra (también con mayúscula)')):
        t, ll = ver(url)
        ok('aún no está conectada' not in t and 'enlace está incompleto' not in t, f'{n}: abre')
    ctx.unroute_all(behavior='ignoreErrors'); nav.close()
print('FALLAS', len(F))
