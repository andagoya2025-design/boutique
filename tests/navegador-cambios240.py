"""Boutique 2.4.0 · Cambios y devoluciones: página para el cliente (por defecto 15 días, excepciones, WhatsApp),
enlaces en el pie, en la prenda y al comprar; panel «Pagos y envíos» con mínimo 15 días (ley de Ecuador)."""
import os, json
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(RAIZ, 'tests', 'navegador-panel200.py'), encoding='utf-8').read().split('MEDIR =')[0]
g = {'__file__': os.path.join(RAIZ, 'tests', 'x.py')}; exec(src, g)
ok, correr, F, SAL, B = g['ok'], g['correr'], g['F'], g['SAL'], g['B']
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    nav = p.chromium.launch(); g['nav'] = nav
    for ancho, alto in ((320, 640), (390, 844), (1280, 900)):
        ctx = nav.new_context(viewport={'width': ancho, 'height': alto}); pg = ctx.new_page(); err = []
        pg.on('pageerror', lambda e: err.append(str(e)))
        pg.goto(B + 'cambios.html?muestra=urbana'); pg.wait_for_timeout(1200)
        t = pg.text_content('#politica')
        ok('15 días' in t and 'Ropa interior' in t and 'en dinero' in t and 'etiquetas originales' in t and 'Revisamos la prenda' in t and 'Primero te ofrecemos el cambio' in t, f'{ancho}: página con 15 días, condiciones, revisión, cambio primero y dinero')
        ok(pg.evaluate('document.documentElement.scrollWidth') <= ancho, f'{ancho}: sin desborde')
        pg.screenshot(path=SAL + f'c240_pagina_{ancho}.png', full_page=True)
        pg.goto(B + 'index.html?muestra=urbana'); pg.wait_for_timeout(900)
        ok(pg.locator('footer a:has-text("Cambios y devoluciones")').count() == 1, f'{ancho}: enlace en el pie')
        pg.goto(B + 'producto.html?muestra=urbana&id=MU-04'); pg.wait_for_timeout(1200)
        ok(pg.is_visible('.linea-cambios') and '15 días' in pg.text_content('.linea-cambios'), f'{ancho}: aviso en la prenda')
        ok(not err, f'{ancho}: sin errores {err[:2]}'); ctx.close()
    pg, err, E, ctx = correr('2.1.0', ancho=390, alto=844)
    pg.evaluate("mostrarSeccion('seccionVentas')"); pg.wait_for_timeout(900)
    ok(pg.input_value('#vCambiosDias') == '15' and 'Ropa interior' in pg.input_value('#vCambiosEx'), 'panel: valores por defecto')
    pg.screenshot(path=SAL + 'c240_panel_390.png', full_page=True)
    pg.fill('#vCambiosDias', '7'); E.pop('config', None); pg.click('#btnGuardarVentas'); pg.wait_for_timeout(500)
    ok('al menos 15 días' in pg.text_content('#mensajeVentas') and 'config' not in E, 'panel: menos de 15 días no se guarda')
    ok(pg.input_value('#vCambiosForma') == 'cambio_primero' and pg.input_value('#vCambiosRevision') == '3' and pg.is_checked('#vCambiosEmpaque'), 'panel: forma, revisión y empaque por defecto')
    pg.select_option('#vCambiosForma', 'solo_si_no_hay'); pg.wait_for_timeout(100)
    ok('abogado' in pg.text_content('#vCambiosFormaAviso'), 'panel: la opción estricta avisa consultar al abogado')
    pg.fill('#vCambiosRevision', '2'); pg.click('#vCambiosEmpaque')
    pg.fill('#vCambiosDias', '30'); pg.select_option('#vCambiosEnvio', 'tienda'); pg.fill('#vCambiosEx', ''); pg.fill('#vCambiosNota', 'Cambios de lunes a sábado.')
    pg.click('#btnGuardarVentas'); pg.wait_for_timeout(700)
    v = E.get('config') or {}
    ok(v.get('cambios_dias') == '30' and v.get('cambios_envio') == 'tienda' and v.get('cambios_excepciones') == '' and v.get('cambios_nota') == 'Cambios de lunes a sábado.' and v.get('cambios_forma') == 'solo_si_no_hay' and v.get('cambios_revision') == '2' and v.get('cambios_empaque') == 'no', f'panel: guarda la política {json.dumps({k: v.get(k) for k in v if k.startswith("cambios")}, ensure_ascii=False)}')
    ok(not err, f'panel: sin errores {err[:2]}'); ctx.close()
print('FALLAS', len(F))
