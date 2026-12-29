"""Boutique 2.6.3 · tarjeta «Licencia» en Datos de la tienda (vigente, por vencer, pausada, sin licencia)."""
import os, json, re
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(RAIZ, 'tests', 'navegador-panel200.py'), encoding='utf-8').read().split('MEDIR =')[0]
g = {'__file__': os.path.join(RAIZ, 'tests', 'x.py')}; exec(src, g)
ok, correr, F, SAL = g['ok'], g['correr'], g['F'], g['SAL']
from playwright.sync_api import sync_playwright
TIENDA = re.search(r"var TIENDA = '([^']+)'", open(os.path.join(RAIZ, 'js/licencia.js'), encoding='utf-8').read()).group(1)
CASOS = {
  'vigente': ({'ok': True, 'estado': 'vigente', 'color': 'verde', 'codigo': 'IAS-261229-ORIG1', 'producto': 'Boutique', 'vence': '2027-12-29', 'dias': 365, 'whatsapp': '593986535080', 'mensaje': 'Licencia al día.'}, ['Al día', 'IAS-261229-ORIG1', '29 de diciembre de 2027', '365 días']),
  'aviso': ({'ok': True, 'estado': 'aviso', 'color': 'amarillo', 'codigo': 'IAS-261229-ORIG1', 'vence': '2027-01-03', 'dias': 5, 'whatsapp': '593986535080', 'mensaje': 'Tu licencia vence en 5 días.'}, ['Por vencer', 'vence en 5 días', 'Renovar por WhatsApp']),
  'cerrada': ({'ok': True, 'estado': 'cerrada', 'color': 'rojo', 'codigo': 'IAS-261229-ORIG1', 'vence': '2026-12-01', 'dias': 0, 'whatsapp': '593986535080', 'mensaje': 'Tu licencia está pausada.'}, ['Pausada']),
  'no_existe': ({'ok': False, 'estado': 'no_existe', 'whatsapp': '593986535080'}, ['Sin licencia registrada', 'Pedir mi licencia']),
}
with sync_playwright() as p:
    nav = p.chromium.launch(); g['nav'] = nav
    for nombre, (resp, esperado) in CASOS.items():
        for ancho in ((390, 1280) if nombre == 'vigente' else (390,)):
            pg, err, E, ctx = correr('2.2.0', ancho=ancho, alto=844)
            pg.route(TIENDA + '**', (lambda resp: lambda r: r.fulfill(body=json.dumps(resp), content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}))(resp))
            pg.evaluate("localStorage.clear()"); pg.evaluate("IASYNLicencia.revisar()"); pg.wait_for_timeout(600)
            if nombre == 'cerrada' and pg.is_visible('#iasynLicVer'): pg.click('#iasynLicVer')
            pg.evaluate("mostrarSeccion('seccionConfiguracion')"); pg.wait_for_timeout(500)
            t = pg.text_content('#tarjetaLicencia') if pg.is_visible('#tarjetaLicencia') else ''
            ok(all(x in t for x in esperado), f'{nombre} {ancho}: {esperado} en «{t[:90]}»')
            ok(pg.evaluate('document.documentElement.scrollWidth') <= ancho, f'{nombre} {ancho}: sin desborde')
            if nombre in ('vigente', 'no_existe'): pg.screenshot(path=SAL + f'l263_{nombre}_{ancho}.png')
            ok(not err, f'{nombre}: sin errores {err[:2]}'); ctx.close()
    nav.close()
print('FALLAS', len(F)); [print(' -', x) for x in F]
