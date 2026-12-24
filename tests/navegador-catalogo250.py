"""Boutique 2.5.0 · catálogo inteligente: subcategorías, marca/submarca, filtros de talla, color, precio, ofertas (tienda)
y panel «Marcas y subcategorías» + formulario de prenda con subcategoría, marca y submarca."""
import os, json
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(RAIZ, 'tests', 'navegador-panel200.py'), encoding='utf-8').read().split('MEDIR =')[0]
exec(src)

MARCAS = [{'nombre': 'Bella Moda', 'submarcas': ['Noche', 'Esencial']}, {'nombre': 'Urbano', 'submarcas': []}]
SUBS = [{'categoria': 'Hombre', 'subs': ['Polos', 'Camisas']}]

def conMarcas(pg, E):
    def r2(r):
        u = r.request.url; c = {}
        try: c = json.loads(r.request.post_data or '{}')
        except Exception: pass
        a = c.get('accion') or (u.split('accion=')[1].split('&')[0] if 'accion=' in u else '')
        if a in ('configuracion', 'configuracionAdmin'):
            d = {'nombre_tienda': 'Urbana', 'version': '2.2.0', 'marcas': json.dumps(MARCAS), 'subcategorias': json.dumps(SUBS)}
            return r.fulfill(body=json.dumps({'ok': True, 'data': d}), content_type='application/json', headers={'Access-Control-Allow-Origin': '*'})
        r.fallback()
    pg.route('https://script.google.com/**', r2)

with sync_playwright() as p:
    nav = p.chromium.launch()
    # ---------- Tienda (vitrina Urbana) ----------
    for ancho, alto in ((320, 700), (390, 844), (1280, 900)):
        ctx = nav.new_context(viewport={'width': ancho, 'height': alto}); pg = ctx.new_page(); err = []
        pg.on('pageerror', lambda e: err.append(str(e))); pg.route('https://script.google.com/**', lambda r: r.abort())
        pg.goto(B + 'catalogo.html?muestra=urbana'); pg.wait_for_timeout(1500)
        n0 = pg.eval_on_selector_all('.productos .producto', 'e=>e.length'); ok(n0 == 10, f'{ancho}: 10 prendas ({n0})')
        ok(pg.is_hidden('#subchips') or pg.eval_on_selector_all('#subchips .chip', 'e=>e.length') == 0, f'{ancho}: sin categoría no hay subcategorías')
        pg.click('#chips .chip >> text=Mujer'); pg.wait_for_timeout(300)
        ok(pg.eval_on_selector_all('#subchips .chip', 'e=>e.map(x=>x.textContent)') == ['Todo Mujer', 'Vestidos', 'Blusas'], f'{ancho}: subcategorías de Mujer')
        pg.click('#subchips .chip >> text=Vestidos'); pg.wait_for_timeout(300)
        ok(pg.eval_on_selector_all('.productos .producto', 'e=>e.length') == 1, f'{ancho}: filtra Vestidos')
        pg.click('#subchips .chip >> text=Todo Mujer'); pg.click('#chips .chip >> text=Todo'); pg.wait_for_timeout(200)
        marcas = pg.eval_on_selector_all('#marca option', 'e=>e.map(x=>x.value)')
        ok(marcas == ['', 'Urbana Mujer', 'Urbana Hombre', 'Urbana Denim', 'Urbana Pasos'], f'{ancho}: marcas en orden del panel {marcas}')
        ok(pg.is_disabled('#submarca'), f'{ancho}: submarca apagada sin marca')
        pg.select_option('#marca', 'Urbana Hombre'); pg.wait_for_timeout(200)
        ok(pg.eval_on_selector_all('.productos .producto', 'e=>e.length') == 4, f'{ancho}: marca Urbana Hombre = 4')
        pg.select_option('#submarca', 'Calle'); pg.wait_for_timeout(200)
        ok(pg.eval_on_selector_all('.productos .producto', 'e=>e.length') == 2, f'{ancho}: Urbana Hombre · Calle = 2')
        ok('Urbana Hombre · Calle' in pg.text_content('.productos .producto .producto-marca'), f'{ancho}: tarjeta muestra Marca · Submarca')
        pg.click('.act >> nth=0'); pg.wait_for_timeout(200)  # quita marca → submarca también
        ok(pg.eval_on_selector_all('.productos .producto', 'e=>e.length') == 10, f'{ancho}: chip quita marca y submarca')
        if ancho < 1000:
            pg.click('#abrirFiltros'); pg.wait_for_timeout(350); ok(pg.is_visible('#panelFiltros .pf-t'), f'{ancho}: hoja de filtros abre')
        pg.click('.pf-t >> text="M"'); pg.wait_for_timeout(150)
        pg.click('#soloOferta'); pg.wait_for_timeout(150)
        n = pg.eval_on_selector_all('.productos .producto', 'e=>e.length'); ok(0 < n < 10, f'{ancho}: talla M + ofertas = {n}')
        pg.fill('#precioMax', '20'); pg.wait_for_timeout(250)
        precios = pg.eval_on_selector_all('.productos .producto', 'e=>e.length')
        ok(precios <= n, f'{ancho}: precio hasta $20 reduce ({precios})')
        if ancho < 1000:
            ok(('Ver ' + str(precios)) in pg.text_content('#pfVer'), f'{ancho}: botón «Ver N prendas»')
            ok(pg.text_content('#nFiltros').strip() == '3', f'{ancho}: insignia 3 filtros')
            pg.screenshot(path=SAL + f'c250_hoja_{ancho}.png'); pg.click('#pfVer'); pg.wait_for_timeout(300)
            ok(not pg.is_visible('#panelFiltros .pf-t'), f'{ancho}: «Ver» cierra la hoja')
        pg.click('#limpiar'); pg.wait_for_timeout(200)
        ok(pg.eval_on_selector_all('.productos .producto', 'e=>e.length') == 10 and pg.input_value('#precioMax') == '', f'{ancho}: Quitar filtros limpia todo')
        pg.fill('#buscar', 'esencial'); pg.wait_for_timeout(400)
        ok(pg.eval_on_selector_all('.productos .producto', 'e=>e.length') == 1, f'{ancho}: buscar por submarca')
        pg.fill('#buscar', ''); pg.wait_for_timeout(300)
        w = pg.evaluate('document.documentElement.scrollWidth'); ok(w <= ancho, f'{ancho}: sin desborde ({w})')
        chicos = pg.evaluate("""[...document.querySelectorAll('.sel-caja select,.pf-t,.pf-c,.act,.btn-filtros,#subchips .chip')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<36).length""")
        ok(chicos == 0, f'{ancho}: botones de 36 px o más ({chicos}) ' + pg.evaluate("""[...document.querySelectorAll('.sel-caja select,.pf-t,.pf-c,.act,.btn-filtros,#subchips .chip')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<36).map(e=>e.className+e.id+':'+e.getBoundingClientRect().height).join(',')"""))
        pg.click('#chips .chip >> text=Mujer'); pg.wait_for_timeout(200); pg.screenshot(path=SAL + f'c250_cat_{ancho}.png', full_page=ancho > 1000)
        pg.goto(B + 'producto.html?muestra=urbana&id=MU-01'); pg.wait_for_timeout(1200)
        ok('Urbana Mujer · Noche' in (pg.text_content('main') or ''), f'{ancho}: ficha muestra Marca · Submarca')
        ok(not err, f'{ancho}: sin errores {err}'); ctx.close()

    # ---------- 2.5.1 · Tienda real llenada ANTES con la muestra: se ve igual que la muestra sin tocar la hoja ----------
    M = json.load(open(os.path.join(RAIZ, 'muestra/urbana/datos.json'), encoding='utf-8'))
    viejos = []
    for x in M['productos']:
        y = {k: v for k, v in x.items() if k not in ('marca', 'submarca', 'subcategoria')}; y['imagen_principal_url'] = B + x['imagen_principal_url']
        y['galeria'] = json.dumps([B + u for u in x.get('galeria', [])]); y['colores'] = json.dumps(x.get('colores', [])); viejos.append(y)
    viejos.append({'id_producto': 'MIA', 'nombre': 'Blusa mía', 'categoria': 'Mujer', 'precio': 12, 'stock': 3, 'estado': 'activo', 'imagen_principal_url': B + 'muestra/urbana/' + M['productos'][1]['imagen_principal_url'].split('/')[-1].replace('blusa', 'zz') , 'marca': ''})
    viejos[-1]['imagen_principal_url'] = 'https://drive.google.com/mia'
    confv = dict(M['configuracion']); confv['barra_promo'] = 'Envíos a todo el país · Cambios de talla en 7 días'; confv.pop('marcas', None); confv.pop('subcategorias', None)
    for k in ('portadas', 'looks'): confv[k] = json.dumps(confv.get(k, []))
    datos_v = {'configuracion': confv, 'categorias': M['categorias'], 'productos': viejos}
    for ancho, alto in ((390, 844), (1280, 900)):
        ctx = nav.new_context(viewport={'width': ancho, 'height': alto}); pg = ctx.new_page(); err = []
        pg.on('pageerror', lambda e: err.append(str(e)))
        pg.route('https://script.google.com/**', lambda r: r.fulfill(body=json.dumps({'ok': True, 'data': datos_v}), content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}))
        pg.goto(B + 'catalogo.html'); pg.wait_for_timeout(1800)
        ok('15 días' in (pg.text_content('.barra-promo') or ''), f'original {ancho}: barra dice 15 días')
        ok(pg.eval_on_selector_all('#marca option', 'e=>e.length') == 5, f'original {ancho}: salen las 4 marcas de la muestra')
        pg.click('#chips .chip >> text=Mujer'); pg.wait_for_timeout(300)
        ok(pg.eval_on_selector_all('#subchips .chip', 'e=>e.map(x=>x.textContent)') == ['Todo Mujer', 'Vestidos', 'Blusas'], f'original {ancho}: subcategorías igual que la muestra')
        ok(pg.eval_on_selector_all('.productos .producto', 'e=>e.length') == 3, f'original {ancho}: prenda propia también se ve en Mujer')
        mia = pg.evaluate("[...document.querySelectorAll('.productos .producto')].filter(e=>e.textContent.includes('Blusa mía')).map(e=>!!e.querySelector('.producto-marca'))")
        ok(mia == [False], f'original {ancho}: prenda propia no recibe marca inventada {mia}')
        pg.screenshot(path=SAL + f'c251_original_{ancho}.png')
        ok(not err, f'original {ancho}: sin errores {err}'); ctx.close()
    # ---------- Panel ----------
    pg, err, E, ctx = correr('2.2.0'); conMarcas(pg, E)
    ok(pg.is_visible('.lado-panel [data-nav="seccionMarcas"]'), 'panel: menú «Marcas y subcategorías»')
    pg.click('.lado-panel [data-nav="seccionMarcas"]'); pg.wait_for_timeout(700)
    ok(pg.eval_on_selector_all('[data-mn]', 'e=>e.map(x=>x.value)') == ['Bella Moda', 'Urbano'], 'panel: carga marcas')
    pg.fill('#mNueva', 'Denim Co.'); pg.click('#mAgregar'); pg.wait_for_timeout(100)
    pg.fill('#mNueva', 'bella moda'); pg.click('#mAgregar'); ok('ya está' in pg.text_content('#mensajeMarcas'), 'panel: no repite marca')
    pg.fill('[data-msa="2"]', 'Clásico'); pg.press('[data-msa="2"]', 'Enter'); pg.wait_for_timeout(100)
    pg.fill('[data-msa="1"]', 'Calle'); pg.press('[data-msa="1"]', 'Enter'); pg.wait_for_timeout(100)
    pg.click('[data-msq="0:1"]'); pg.wait_for_timeout(100)  # quita Esencial
    pg.click('[data-msube="2"]'); pg.wait_for_timeout(100)  # Denim sube sobre Urbano
    pg.fill('[data-ssa="Jeans"]', 'Mom'); pg.press('[data-ssa="Jeans"]', 'Enter'); pg.wait_for_timeout(100)
    pg.screenshot(path=SAL + 'c250_panel_marcas_1280.png', full_page=True)
    pg.click('#btnGuardarMarcas'); pg.wait_for_timeout(500); v = E['config'] or {}
    m = json.loads(v.get('marcas', '[]')); s = json.loads(v.get('subcategorias', '[]'))
    ok(m == [{'nombre': 'Bella Moda', 'submarcas': ['Noche']}, {'nombre': 'Denim Co.', 'submarcas': ['Clásico']}, {'nombre': 'Urbano', 'submarcas': ['Calle']}], f'panel: guarda marcas {m}')
    ok({'categoria': 'Jeans', 'subs': ['Mom']} in s and {'categoria': 'Hombre', 'subs': ['Polos', 'Camisas']} in s, f'panel: guarda subcategorías {s}')
    ok('Guardado' in pg.text_content('#mensajeMarcas'), 'panel: aviso guardado')
    # quitar marca pide confirmación premium
    pg.click('[data-mq="1"]'); pg.wait_for_timeout(300); ok(pg.is_visible('text=¿Quitar la marca «Denim Co.»'), 'panel: quitar pide confirmación'); pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    # formulario de prenda
    pg.click('.lado-panel [data-nav="seccionProductos"]'); pg.click('#seccionProductos .btn-oro'); pg.wait_for_timeout(600)
    pg.set_input_files('#galeriaArchivo', ['/tmp/foto.png']); pg.wait_for_timeout(900)
    ok(pg.is_hidden('#cajaSubcat'), 'prenda: subcategoría oculta sin categoría')
    pg.fill('#nombre', 'Polo nuevo'); pg.select_option('#categoria', 'Hombre'); pg.wait_for_timeout(150)
    ok(pg.is_visible('#cajaSubcat') and pg.eval_on_selector_all('#subcategoria option', 'e=>e.map(x=>x.value)') == ['', 'Polos', 'Camisas'], 'prenda: subcategorías de Hombre')
    pg.select_option('#subcategoria', 'Polos'); pg.screenshot(path=SAL + 'c250_prenda_paso1_1280.png', full_page=True)
    pg.click('#pasoSiguiente'); pg.wait_for_timeout(200)
    ok(pg.is_visible('#marcaSel') and pg.is_hidden('#marca'), 'prenda: marca es lista')
    pg.select_option('#marcaSel', 'Bella Moda'); pg.wait_for_timeout(100)
    ok(pg.is_visible('#cajaSubmarca'), 'prenda: aparece submarca'); pg.select_option('#submarca', 'Noche')
    pg.screenshot(path=SAL + 'c250_prenda_paso2_1280.png', full_page=True); pg.fill('#precio', '20'); pg.click('[data-talla-rapida="M"]'); pg.wait_for_timeout(200); pg.fill('#stock', '2')
    pg.click('#pasoSiguiente'); pg.wait_for_timeout(200); pg.click('#btnGuardar'); pg.wait_for_timeout(700); d = E['producto'] or {}
    ok(d.get('subcategoria') == 'Polos' and d.get('marca') == 'Bella Moda' and d.get('submarca') == 'Noche', f'prenda: guarda {d.get("subcategoria")}/{d.get("marca")}/{d.get("submarca")}')
    ok(not err, f'panel: sin errores {err}'); ctx.close()

    # panel celular + Cloud viejo
    pg, err, E, ctx = correr('2.1.0', ancho=390, alto=844)
    pg.evaluate("window.mostrarSeccion ? mostrarSeccion('seccionMarcas') : null"); pg.wait_for_timeout(700)
    ok('2.2.0' in pg.text_content('#avisoMarcas'), 'Cloud 2.1.0: pide actualizar a 2.2.0')
    pg.click('#btnGuardarMarcas'); pg.wait_for_timeout(300); ok('2.2.0' in pg.text_content('#mensajeMarcas') and not E['config'], 'Cloud 2.1.0: no guarda')
    w = pg.evaluate('document.documentElement.scrollWidth'); ok(w <= 390, f'panel 390 sin desborde ({w})')
    pg.screenshot(path=SAL + 'c250_panel_marcas_390.png', full_page=True)
    ok(not err, f'panel 390: sin errores {err}'); ctx.close()
    # 2.5.2 · hoja llenada con la muestra sin marcas: el panel propone las marcas de ejemplo
    pg, err, E, ctx = correr('2.2.0', ancho=390, alto=844)
    M2 = json.load(open(os.path.join(RAIZ, 'muestra/urbana/datos.json'), encoding='utf-8'))
    def r3(r):
        u = r.request.url; a = u.split('accion=')[1].split('&')[0] if 'accion=' in u else ''
        if a == 'productosAdmin': return r.fulfill(body=json.dumps({'ok': True, 'data': [{'id_producto': 'X', 'nombre': 'Vestido', 'categoria': 'Mujer', 'estado': 'activo', 'imagen_principal_url': B + 'muestra/urbana/x.jpg'}]}), content_type='application/json', headers={'Access-Control-Allow-Origin': '*'})
        r.fallback()
    pg.route('https://script.google.com/**', r3)
    pg.evaluate("productosAdminGlobal = []"); pg.evaluate("mostrarSeccion('seccionMarcas')"); pg.wait_for_timeout(900)
    ok(pg.eval_on_selector_all('[data-mn]', 'e=>e.map(x=>x.value)') == [m['nombre'] for m in M2['configuracion']['marcas']], 'panel 2.5.2: propone marcas de ejemplo')
    ok('ejemplo' in pg.text_content('#mensajeMarcas'), 'panel 2.5.2: avisa que son de ejemplo')
    pg.screenshot(path=SAL + 'c252_panel_ejemplo_390.png', full_page=True)
    pg.click('#btnGuardarMarcas'); pg.wait_for_timeout(500); ok(len(json.loads((E['config'] or {}).get('marcas', '[]'))) == 4, 'panel 2.5.2: se guardan con un toque')
    ok(not err, f'panel 2.5.2: sin errores {err}'); ctx.close()
    nav.close()
print('FALLAS', len(F)); [print(' -', x) for x in F]
