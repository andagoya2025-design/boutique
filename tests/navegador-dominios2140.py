"""Boutique 2.14.0 · la dirección del cliente decide la tienda (enlaces ajenos, alias, hoja repetida, app, comprar) e instalador con dirección propia."""
import os, json, re
__file__ = os.path.abspath(__file__)
src = open(os.path.join(os.path.dirname(__file__), 'navegador-panel200.py')).read(); exec(src[:src.index('MEDIR =')])
cfg = open(RAIZ + '/js/config.js', encoding='utf-8').read()
ORIG = re.search(r"ORIGINAL = '([^']+)'", cfg).group(1)
H = {n: 'AKfycb' + n * 6 + 'x' * 20 for n in ('ana', 'eva', 'luz')}
LISTA = {'ana.iasyndigital.fyi': H['ana'], 'modaana.com': 'ana.iasyndigital.fyi', 'eva.com': H['eva'], 'copia.com': H['eva'], 'mala.com': ORIG, 'vuelta.com': 'vuelta2.com', 'vuelta2.com': 'vuelta.com'}
cfg2 = re.sub(r'/\*DOMINIOS\*/.*?/\*FIN DOMINIOS\*/', lambda m: '/*DOMINIOS*/' + json.dumps(LISTA) + '/*FIN DOMINIOS*/', cfg, flags=re.S)
NOMBRES = {H['ana']: 'Moda Ana', H['eva']: 'Eva Store', H['luz']: 'Luz', ORIG: 'ORIGINAL'}
def catalogo(n): return {'ok': True, 'data': {'configuracion': {'nombre_tienda': n, 'whatsapp': '593991234567', 'version': '2.3.0'}, 'categorias': [], 'productos': [{'id_producto': 'P1', 'nombre': 'Polo de ' + n, 'precio': 10, 'precio_oferta': '', 'stock': 5, 'estado': 'activo', 'categoria': 'Ropa', 'galeria': [], 'colores': [], 'combina': [], 'stock_variantes': {}, 'destacado': 'si'}]}}
llam = []; inst = {'instalado': False}
def google(r):
    m = re.search(r'/macros/s/([^/]+)/exec', r.request.url); c = m.group(1) if m else '?'
    cuerpo = r.request.post_data or ''; llam.append(c)
    if 'validarLicencia' in cuerpo: j = {'ok': True, 'producto_tipo': 'tienda', 'cliente': 'Luz'}
    elif 'amarrarLicencia' in cuerpo: j = {'ok': True}
    elif '"instalar"' in cuerpo: inst['instalado'] = True; j = {'ok': True}
    elif 'accion=estado' in r.request.url: j = {'ok': True, 'sistema': 'BOUTIQUE', 'version': '2.3.0', 'instalado': inst['instalado'] or c != H['luz'], 'nombre_tienda': NOMBRES.get(c, '?')}
    elif c in NOMBRES: j = catalogo(NOMBRES[c])
    else: j = {'ok': False}
    r.fulfill(body=json.dumps(j), content_type='application/json', headers={'Access-Control-Allow-Origin': '*'})
local = B.rstrip('/')
def sitio(r):
    u = urllib.parse.urlsplit(r.request.url)
    if u.netloc.startswith('drive.') or 'qrserver' in u.netloc or 'google' in u.netloc: return r.abort()
    if u.path == '/js/config.js': return r.fulfill(body=cfg2, content_type='application/javascript')
    r.fulfill(response=r.fetch(url=local + u.path + (('?' + u.query) if u.query else '')))
TIENDAS_ = set(NOMBRES)
with sync_playwright() as p:
    nav = p.chromium.launch()
    def nuevo(ancho=390):
        c = nav.new_context(viewport={'width': ancho, 'height': 800}, service_workers='block'); c.route(re.compile(r'^https://'), sitio); c.route('https://script.google.com/**', google); return c
    c = nuevo(); pg = c.new_page()
    def ver(u):
        llam.clear(); pg.goto('https://' + u); pg.wait_for_timeout(900); return pg.text_content('body'), set(llam) & TIENDAS_
    ajenos = ['', '?x=' + H['eva'], '?x=' + ORIG, '?t=prueba', '?muestra=urbana', '?x=roto']
    for host in ('ana.iasyndigital.fyi', 'www.modaana.com', 'modaana.com'):
        for q in ajenos:
            t, ll = ver(host + '/index.html' + q)
            ok(ll == {H['ana']} and 'Moda Ana' in t and 'prueba' not in str(llam), f'{host}{q[:14]}: abre solo Moda Ana {[NOMBRES[x] for x in ll]}')
    for pag in ('catalogo.html', 'producto.html?id=P1', 'checkout.html', 'pedido.html', 'cambios.html', 'privacidad.html', 'admin.html'):
        t, ll = ver('eva.com/' + pag + ('&' if '?' in pag else '?') + 'x=' + H['ana'])
        ok(ll <= {H['eva']} and pg.evaluate('BOUTIQUE_API').split('/s/')[1].startswith(H['eva']), f'eva.com/{pag}: enlace de Ana no abre Ana')
    t, ll = ver('eva.com/index.html'); hrefs = pg.evaluate("[...document.querySelectorAll('a[href]')].map(a=>a.href).join(' ')")
    ok('AKfy' not in hrefs, 'los enlaces de la tienda no llevan el código')
    man = pg.evaluate("fetch(document.querySelector('link[rel=manifest]').href).then(r=>r.json())")
    ok(man['start_url'].startswith('https://eva.com/') and 'x=' not in man['start_url'] and 'AKfy' not in json.dumps(man), 'app instalada abre eva.com: ' + man['start_url'])
    for host in ('copia.com', 'mala.com', 'vuelta.com', 'nadie.com', 'constructor'):
        for q in ('', '?x=' + H['ana'], '?muestra=urbana'):
            t, ll = ver(host + '/index.html' + q); ok('aún no está conectada' in t and not ll, f'{host}{q[:10]}: bloqueada')
    for q, n in (('', 'ORIGINAL'), ('?x=' + H['ana'], 'Moda Ana'), ('?x=' + H['luz'], 'Luz')):
        t, ll = ver('boutique.iasyndigital.fyi/index.html' + q); ok(ll == {k for k, v in NOMBRES.items() if v == n}, f'pantalla de todos{q[:6]}: {n} sigue igual')
    c.close()
    # instalador
    for ancho in (320, 390, 1280):
        inst['instalado'] = False; c = nuevo(ancho); pg = c.new_page(); er = []; pg.on('pageerror', lambda e: er.append(str(e)))
        pg.goto('https://boutique.iasyndigital.fyi/instalar.html?lic=IAS-261231-ABC12'); pg.wait_for_timeout(500)
        def dire(v): pg.fill('#direccion', v); pg.dispatch_event('#direccion', 'change'); return pg.text_content('#aviso_direccion')
        ok('«ana2»' in dire('Ana') and '«ana2»' in dire('https://www.ana.iasyndigital.fyi/x'), f'{ancho}: ocupada propone ana2')
        ok('ya la usa' in dire('modaana.com') and '«pedidos2»' in dire('pedidos'), f'{ancho}: dominio ocupado y nombre reservado')
        ok('letras' in dire('a_b!') and 'no se puede' in dire('a.b.iasyndigital.fyi'), f'{ancho}: inválidas')
        ok('modaluz.iasyndigital.fyi' in dire('Moda Lúz'), f'{ancho}: limpia espacios y tildes')
        for k, v in {'exec': f"https://script.google.com/macros/s/{H['luz']}/exec", 'nombre_tienda': 'Luz', 'whatsapp': '0991234567', 'usuario': 'luz', 'clave': 'inventada1', 'clave2': 'inventada1'}.items(): pg.fill('#' + k, v)
        pg.fill('#direccion', 'ana'); pg.click('#btnInstalar'); pg.wait_for_timeout(700)
        ok(not pg.is_visible('#modal') and not inst['instalado'], f'{ancho}: con dirección ocupada no instala')
        pg.screenshot(path=SAL + f'dom_ocupada_{ancho}.png')
        pg.fill('#direccion', 'modaluz'); pg.click('#btnInstalar'); pg.wait_for_timeout(700)
        ok('modaluz.iasyndigital.fyi' in pg.text_content('#resumen'), f'{ancho}: resumen con la dirección'); pg.click('#btnConfirmar'); pg.wait_for_selector('#btnPanel', state='visible', timeout=20000); pg.wait_for_timeout(300)
        t = pg.text_content('#listo')
        ok(pg.is_visible('#activar') and 'modaluz.iasyndigital.fyi' in t and 'boutique.iasyndigital.fyi/index.html?x=' + H['luz'] in t, f'{ancho}: enlaces que ya funcionan y datos para activar')
        pg.evaluate("window.__c='';Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.__c=t}}})"); pg.click('#btnActivar'); d = pg.evaluate('__c')
        ok('modaluz' in d and H['luz'] in d and 'inventada1' not in d and 'IAS-' not in d, f'{ancho}: copia sin clave ni licencia')
        ok(pg.evaluate('document.documentElement.scrollWidth') <= ancho and not er, f'{ancho}: sin desborde ni errores {er[:1]}')
        ok(pg.evaluate("Math.min(...[...document.querySelectorAll('#listo *')].filter(e=>e.offsetParent&&e.textContent.trim()).map(e=>parseFloat(getComputedStyle(e).fontSize)))") >= 13, f'{ancho}: letra 13 o más')
        pg.screenshot(path=SAL + f'dom_listo_{ancho}.png'); c.close()
    c = nuevo(); pg = c.new_page(); pg.goto('https://boutique.iasyndigital.fyi/instalar.html?lic=IAS-261231-ABC12'); pg.fill('#exec', f"https://script.google.com/macros/s/{H['ana']}/exec"); pg.dispatch_event('#exec', 'change'); pg.wait_for_selector('#btnPanel', state='visible', timeout=20000); pg.wait_for_timeout(300)
    t = pg.text_content('#enlaces'); ok('https://ana.iasyndigital.fyi/index.html' in t and 'AKfy' not in t, 'hoja ya activa: da sus enlaces propios'); c.close()
    # tienda ya instalada que pide dirección después
    inst['instalado'] = True; c = nuevo(320); pg = c.new_page(); er = []; pg.on('pageerror', lambda e: er.append(str(e)))
    pg.goto('https://boutique.iasyndigital.fyi/instalar.html?lic=IAS-261231-ABC12'); pg.fill('#exec', f"https://script.google.com/macros/s/{H['luz']}/exec"); pg.dispatch_event('#exec', 'change'); pg.wait_for_selector('#btnPanel', state='visible', timeout=20000); pg.wait_for_timeout(300)
    ok('¿Quieres una dirección propia?' in pg.text_content('#activar') and pg.is_visible('#direccion') and not pg.is_visible('#btnActivar'), 'ya instalada: puede pedir dirección')
    pg.fill('#direccion', 'modañana.com'); ok('modañana.com (xn--' in pg.text_content('#aviso_direccion') and pg.is_visible('#btnActivar'), 'dominio con ñ no se cambia por otro')
    pg.fill('#direccion', 'ana'); ok('«ana2»' in pg.text_content('#aviso_direccion') and not pg.is_visible('#btnActivar'), 'ocupada: no deja copiar')
    pg.fill('#direccion', 'luzañil'); ok('luzanil.iasyndigital.fyi' in pg.text_content('#aviso_direccion') and pg.input_value('#direccion') == 'luzañil', 'nombre gratis sin tildes')
    ok(pg.evaluate('document.documentElement.scrollWidth') <= 320 and not er, f'sin desborde ni errores {er[:1]}'); pg.screenshot(path=SAL + 'dom_despues_320.png'); c.close()
    # el mismo dominio cambia de hoja y Google no responde: no se ve la tienda anterior
    c = nuevo(); pg = c.new_page(); ver('eva.com/index.html'); viejo = cfg2; cfg2 = cfg2.replace('"eva.com": "' + H['eva'], '"eva.com": "' + H['luz'])
    c.route('https://script.google.com/**', lambda r: r.abort()); t, ll = ver('eva.com/index.html'); ok('Eva Store' not in t, 'dominio con hoja nueva: no muestra la anterior'); cfg2 = viejo; c.close()
    # dirección vieja de GitHub
    c = nuevo(); pg = c.new_page(); c.route('https://andagoya2025-design.github.io/**', lambda r: r.fulfill(response=r.fetch(url=local + urllib.parse.urlsplit(r.request.url).path.replace('/boutique', '', 1))))
    pg.goto('https://andagoya2025-design.github.io/boutique/index.html?x=' + H['ana']); pg.wait_for_timeout(1500)
    ok(pg.url == 'https://boutique.iasyndigital.fyi/index.html?x=' + H['ana'] and 'Moda Ana' in pg.text_content('body'), 'enlace viejo de GitHub llega a su tienda ' + pg.url); c.close()
    nav.close()
print('FALLAS', len(F))
