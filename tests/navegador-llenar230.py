"""Boutique 2.3.0 · «Llenar con las prendas de muestra» desde el panel (Cloud falso con hoja en memoria):
5 categorías, 10 prendas con galería/colores/stock por variante, «combina» y looks con los ids NUEVOS,
portadas con enlaces completos, cupón URBANA10, sin tocar WhatsApp ni cuentas, sin duplicar al repetir,
operador no lo ve, y los 3 arreglos vistos en el celular del dueño."""
import os, json
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(RAIZ, 'tests', 'navegador-panel200.py'), encoding='utf-8').read().split('MEDIR =')[0]
g = {'__file__': os.path.join(RAIZ, 'tests', 'x.py')}; exec(src, g)
ok, correr, F, SAL = g['ok'], g['correr'], g['F'], g['SAL']
from playwright.sync_api import sync_playwright
def abrir(pg, q):
    pg.goto(g['B'] + 'admin.html' + q); pg.wait_for_timeout(1200)
    if pg.is_visible('#usuario'): pg.fill('#usuario', 'jose'); pg.fill('#clave', 'x'); pg.click('text=Ingresar'); pg.wait_for_timeout(1800)
MUESTRA = json.load(open(os.path.join(RAIZ, 'muestra/urbana/datos.json'), encoding='utf-8'))

def hoja_falsa(pg):
    BASE = {'nombre_tienda': 'Mi Boutique', 'slogan': 'Lo mío', 'whatsapp': '593990000000', 'cupones': [{'codigo': 'MIO5', 'tipo': '%', 'valor': 5}],
            'envio_zonas': [{'nombre': 'Norte', 'costo': 3, 'tiempo': '24 h'}], 'portadas': [{'pc': 'https://drive.google.com/mia', 'cel': '', 'titulo': 'Mía'}], 'looks': [], 'version': '2.1.0'}
    H = {'cats': [], 'prods': [], 'config': dict(BASE), 'llamadas': []}
    def r_(r):
        c = {}
        try: c = json.loads(r.request.post_data or '{}')
        except Exception: pass
        u = r.request.url; a = c.get('accion') or (u.split('accion=')[1].split('&')[0] if 'accion=' in u else '')
        R = None
        if a == 'categoriasAdmin': R = {'ok': True, 'data': H['cats']}
        elif a == 'productosAdmin': R = {'ok': True, 'data': H['prods']}
        elif a == 'guardarCategoria':
            H['llamadas'].append(a); H['cats'].append({'id_categoria': 'CAT%d' % (len(H['cats']) + 1), 'nombre': c['nombre'], 'imagen_url': c.get('imagen_url'), 'estado': 'activo'}); R = {'ok': True}
        elif a == 'guardarProducto':
            H['llamadas'].append(a); p = dict(c); p['id_producto'] = 'PRO-%03d' % (len(H['prods']) + 1); p['estado'] = 'activo'; H['prods'].append(p); R = {'ok': True, 'id_producto': p['id_producto']}
        elif a == 'actualizarProducto':
            H['llamadas'].append(a)
            for p in H['prods']:
                if p['id_producto'] == c['id_producto']: p.update(c)
            R = {'ok': True}
        elif a == 'configuracion': R = {'ok': True, 'data': {k: v for k, v in H['config'].items() if k != 'cupones'}}
        elif a == 'configuracionAdmin': R = {'ok': True, 'data': dict(H['config'])}
        elif a in ('cambiarEstadoProducto', 'cambiarEstadoCategoria'):
            H['llamadas'].append(a); L, k = (H['prods'], 'id_producto') if a == 'cambiarEstadoProducto' else (H['cats'], 'id_categoria')
            for x in L:
                if x[k] == c[k]: x['estado'] = c['estado']
            R = {'ok': True}
        elif a == 'actualizarConfiguracion': H['llamadas'].append(a); H['config'].update(c.get('valores') or {}); R = {'ok': True}
        if R is None: return r.fallback()
        r.fulfill(body=json.dumps(R), content_type='application/json', headers={'Access-Control-Allow-Origin': '*'})
    pg.route('https://script.google.com/**', r_)
    return H

with sync_playwright() as p:
    nav = p.chromium.launch(); g['nav'] = nav
    for ancho, alto in ((390, 844), (1280, 900)):
        pg, err, E, ctx = correr('2.1.0', ancho=ancho, alto=alto)
        H = hoja_falsa(pg)
        pg.evaluate("mostrarSeccion('seccionMiTienda')"); pg.wait_for_timeout(400)
        ok(not pg.is_visible('[data-llenar]'), f'{ancho}: un cliente NO ve el botón')
        abrir(pg, '?llenar=1')
        ok('llenar' not in pg.url, f'{ancho}: ?llenar=1 se guarda y se borra de la dirección')
        pg.evaluate("mostrarSeccion('seccionMiTienda')"); pg.wait_for_timeout(400)
        ok(pg.is_visible('#llenarCaja [data-llenar]'), f'{ancho}: Mi tienda muestra «Llenar con las prendas de muestra»')
        pg.screenshot(path=SAL + f'l230_mitienda_{ancho}.png')
        pg.click('#llenarCaja [data-llenar]'); pg.wait_for_timeout(300)
        ok(pg.is_visible('.ui-caja') and 'WhatsApp' in pg.text_content('.ui-caja'), f'{ancho}: pide confirmar y dice que no toca WhatsApp')
        pg.click('.ui-caja [data-si]')
        pg.wait_for_selector('.ui-caja >> text=Tu tienda ya está llena', timeout=20000)
        ok('100 %' in pg.text_content('#llenarTexto'), f'{ancho}: barra de avance llega a 100 %')
        pg.screenshot(path=SAL + f'l230_listo_{ancho}.png')
        pg.click('.ui-caja [data-no]'); pg.wait_for_timeout(200)
        cats = [c['nombre'] for c in H['cats']]
        ok(cats == [c['nombre'] for c in MUESTRA['categorias']] and all(c['imagen_url'].startswith('http') for c in H['cats']), f'{ancho}: 5 categorías con foto: {cats}')
        ok(len(H['prods']) == 10, f'{ancho}: 10 prendas')
        polo = [x for x in H['prods'] if x['nombre'] == 'Polo azul marino'][0]
        ok(len(polo['galeria']) == 4 and all(u.startswith('http') for u in polo['galeria']) and len(polo['colores']) == 3 and polo['stock_variantes'].get('M|Vino') == 0, f'{ancho}: polo con galería, 3 colores y stock por variante')
        nuevos = {x['id_producto'] for x in H['prods']}
        ok(polo.get('combina') and all(i in nuevos for i in polo['combina']), f'{ancho}: «combina con» usa los ids nuevos: {polo.get("combina")}')
        cf = H['config']
        ok(cf.get('nombre_tienda') == 'Urbana Store' and len(cf.get('portadas', [])) >= 1 and all(x['pc'].startswith('http') for x in cf['portadas']), f'{ancho}: nombre y portadas con enlace completo')
        ok(cf.get('looks') and all(all(i in nuevos for i in l['productos']) and l['productos'] for l in cf['looks']), f'{ancho}: looks con los ids nuevos')
        ok([c['codigo'] for c in cf['cupones']] == ['MIO5', 'URBANA10'] and len(cf['envio_zonas']) == 5 and cf['envio_zonas'][0]['nombre'] == 'Norte', f'{ancho}: suma URBANA10 y 4 zonas SIN borrar las de la tienda')
        ok(cf['portadas'][-1]['titulo'] == 'Mía' and json.loads(cf.get('antes_muestra') or '{}').get('nombre_tienda') == 'Mi Boutique', f'{ancho}: su portada se queda y lo de antes queda respaldado')
        ok(cf['whatsapp'] == '593990000000' and 'cuentas_bancarias' not in cf, f'{ancho}: no toca WhatsApp ni cuentas bancarias')
        n = len(H['llamadas']); pg.click('#llenarCaja [data-llenar]'); pg.wait_for_timeout(300); pg.click('.ui-caja [data-si]')
        pg.wait_for_selector('.ui-caja >> text=Tu tienda ya está llena', timeout=20000)
        ok(len(H['prods']) == 10 and len(H['cats']) == 5 and [x for x in H['llamadas'][n:] if x != 'actualizarConfiguracion'] == [], f'{ancho}: al repetir no duplica nada')
        pg.click('.ui-caja [data-no]')
        ok(pg.input_value('#barraPromo') == MUESTRA['configuracion']['barra_promo'], f'{ancho}: Mi tienda se recarga (Guardar no pisa lo cargado)')
        H['prods'].append({'id_producto': 'PRO-MIA', 'nombre': 'Camisa mía', 'categoria': 'Hombre', 'estado': 'activo', 'imagen_principal_url': 'https://drive.google.com/file/d/MIA/view', 'galeria': []})
        H['prods'].append({'id_producto': 'PRO-MIA2', 'nombre': 'Polo azul marino', 'categoria': 'Hombre', 'estado': 'activo', 'imagen_principal_url': 'https://drive.google.com/file/d/MIA2/view', 'galeria': []})
        pg.click('#llenarCaja [data-quitar-muestra]'); pg.wait_for_timeout(300)
        ok(pg.is_visible('.ui-caja .ui-peligro') and 'Lo que tú subiste se queda' in pg.text_content('.ui-caja'), f'{ancho}: «Quitar» pide confirmar en rojo')
        pg.click('.ui-caja [data-si]'); pg.wait_for_selector('.ui-caja >> text=la muestra se quitó', timeout=20000)
        vivos = sorted(x['nombre'] for x in H['prods'] if x['estado'] != 'eliminado')
        ok(vivos == ['Camisa mía', 'Polo azul marino'] and [x for x in H['prods'] if x['id_producto'] == 'PRO-MIA2'][0]['estado'] == 'activo', f'{ancho}: quita las 10 de muestra y deja las de la tienda (aunque se llamen igual): {vivos}')
        cv = sorted(x['nombre'] for x in H['cats'] if x['estado'] != 'eliminado')
        ok(cv == ['Hombre'], f'{ancho}: quita categorías de muestra salvo la que tiene prendas de la tienda: {cv}')
        cf = H['config']
        ok(cf['nombre_tienda'] == 'Mi Boutique' and cf['slogan'] == 'Lo mío' and [c['codigo'] for c in cf['cupones']] == ['MIO5'] and [z['nombre'] for z in cf['envio_zonas']] == ['Norte'], f'{ancho}: vuelve el nombre, slogan, cupón y zona de la tienda')
        ok([p['titulo'] for p in cf['portadas']] == ['Mía'] and cf['looks'] == [] and cf['antes_muestra'] == '' and cf['whatsapp'] == '593990000000', f'{ancho}: portadas/looks de muestra fuera, la suya se queda')
        pg.screenshot(path=SAL + f'l230_quitado_{ancho}.png'); ok(not pg.is_visible('.ui-caja [data-no]'), f'{ancho}: aviso final con un solo botón'); pg.click('.ui-caja [data-si]')
        ok(not err, f'{ancho}: sin errores ni ventanas del navegador {err[:2]}')
        ctx.close()
    # Productos vacío: botón también ahí; texto a lo ancho
    pg, err, E, ctx = correr('2.1.0', ancho=390, alto=844)
    H = hoja_falsa(pg); abrir(pg, '?llenar=1'); pg.evaluate("cargarProductosAdmin()"); pg.wait_for_timeout(600)
    pg.evaluate("mostrarSeccion('seccionProductos')"); pg.wait_for_timeout(500)
    ok(pg.is_visible('.vacio-lindo [data-llenar]'), 'Productos vacío: botón «Llenar con las prendas de muestra»')
    w = pg.evaluate("(()=>{const v=document.querySelector('.vacio-lindo'),g=v.parentElement;return [v.getBoundingClientRect().width,g.getBoundingClientRect().width]})()")
    ok(w[0] >= w[1] - 2, f'Productos vacío: el texto usa todo el ancho {w}')
    pg.screenshot(path=SAL + 'l230_productos_vacio_390.png'); ctx.close()
    # Aviso de Cloud viejo no tapa botones; operador no ve el botón
    pg, err, E, ctx = correr('1.3.0', ancho=390, alto=844)
    pg.evaluate("mostrarSeccion('seccionMiTienda')"); pg.wait_for_timeout(400)
    ok(pg.evaluate("document.body.classList.contains('con-aviso-version')"), 'Cloud viejo: aviso ámbar activo')
    pg.evaluate("window.scrollTo(0, document.body.scrollHeight)"); pg.wait_for_timeout(300)
    tapa = pg.evaluate("(()=>{const a=document.querySelector('#versionPanel').getBoundingClientRect();return [...document.querySelectorAll('#seccionMiTienda button')].filter(b=>b.offsetParent).some(b=>{const r=b.getBoundingClientRect();return r.bottom>a.top&&r.top<a.bottom})})()")
    ok(not tapa, 'Cloud viejo: la barra ámbar ya no tapa los botones al final')
    color = pg.evaluate("getComputedStyle(document.querySelector('#seccionMiTienda .nota a')).color")
    ok(color != 'rgb(0, 0, 238)', 'enlace «Datos de la tienda» con el color de la marca: ' + color)
    pg.screenshot(path=SAL + 'l230_aviso_390.png'); ctx.close()
    # 2.5.0 · tienda llenada ANTES (sin marcas): volver a llenar pone marca/submarca/subcategoría sin tocar precio ni stock
    pg, err, E, ctx = correr('2.2.0', ancho=390, alto=844)
    H = hoja_falsa(pg); H['config']['version'] = '2.2.0'; H['config']['barra_promo'] = 'Envíos a todo el país · Cambios de talla en 7 días'
    for i, m in enumerate(MUESTRA['productos']):
        H['prods'].append({'id_producto': 'OLD-%d' % i, 'nombre': m['nombre'], 'categoria': m['categoria'], 'precio': 99, 'stock': 7, 'estado': 'activo', 'imagen_principal_url': g['B'] + m['imagen_principal_url'], 'marca': ''})
    H['prods'].append({'id_producto': 'MIA', 'nombre': 'Prenda mía', 'categoria': 'Mujer', 'precio': 10, 'stock': 1, 'estado': 'activo', 'imagen_principal_url': 'https://drive.google.com/x', 'marca': ''})
    abrir(pg, '?llenar=1'); pg.evaluate("mostrarSeccion('seccionMiTienda')"); pg.wait_for_timeout(400)
    pg.click('#llenarCaja [data-llenar]'); pg.wait_for_timeout(300); pg.click('.ui-caja [data-si]')
    pg.wait_for_selector('.ui-caja >> text=Tu tienda ya está llena', timeout=20000)
    ok('10 con marcas y subcategorías al día' in pg.text_content('.ui-caja'), 'relleno 2.5: avisa 10 prendas puestas al día')
    pg.click('.ui-caja [data-no]'); pg.wait_for_timeout(200)
    v = [x for x in H['prods'] if x['id_producto'] == 'OLD-0'][0]
    ok(len(H['prods']) == 11, 'relleno 2.5: no duplica prendas')
    ok(v.get('marca') == 'Maison Celeste' and v.get('submarca') == 'Noche' and v.get('subcategoria') == 'Vestidos', f'relleno 2.5: vestido con marca {v.get("marca")}/{v.get("submarca")}/{v.get("subcategoria")}')
    ok(v.get('precio') == 99 and v.get('stock') == 7, 'relleno 2.5: precio y stock de la tienda se respetan')
    mia = [x for x in H['prods'] if x['id_producto'] == 'MIA'][0]; ok(not mia.get('submarca') and mia.get('precio') == 10, 'relleno 2.5: prenda propia no se toca')
    mc = json.loads(H['config'].get('marcas') or '[]'); sc = json.loads(H['config'].get('subcategorias') or '[]')
    ok(len(mc) == 4 and len(sc) == 5, f'relleno 2.5: marcas {len(mc)} y subcategorías {len(sc)} en la configuración')
    ok('15 días' in H['config'].get('barra_promo', ''), 'relleno 2.5: barra pasa a 15 días')
    ok(not err, f'relleno 2.5: sin errores {err[:2]}'); ctx.close()
    pg, err, E, ctx = correr('2.1.0', rol='operador', ancho=390, alto=844)
    abrir(pg, '?llenar=1'); pg.evaluate("cargarProductosAdmin()"); pg.wait_for_timeout(500); pg.evaluate("mostrarSeccion('seccionProductos')"); pg.wait_for_timeout(300)
    ok(not pg.is_visible('[data-llenar]'), 'operador: no ve el botón de llenar'); ctx.close()
    pg, err, E, ctx = correr('2.1.0', ancho=390, alto=844)
    abrir(pg, '?llenar=1'); abrir(pg, '?llenar=0')
    pg.evaluate("mostrarSeccion('seccionMiTienda')"); pg.wait_for_timeout(300)
    ok(not pg.is_visible('[data-llenar]'), '?llenar=0 lo vuelve a esconder'); ctx.close()
print('FALLAS', len(F))
