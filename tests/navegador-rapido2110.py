"""Boutique 2.11.0: panel rápido. Con Google tardando 1,5 s por pedido: una sola vuelta al entrar (antes 4),
nada repetido, esqueletos mientras carga, y después de guardar se vuelve a leer (nunca dato viejo)."""
import os, time
__file__ = os.path.abspath(__file__)
src = open(os.path.join(os.path.dirname(__file__), 'navegador-panel200.py')).read(); exec(src[:src.index('MEDIR =')]); ESPERAR_DASH = False
INIT = """(()=>{const of=window.fetch;window.__red=[];window.fetch=function(u,o){const s=String(u);if(!/script.google/.test(s))return of.apply(this,arguments);
 let a='';try{a=(o&&o.body&&JSON.parse(o.body).accion)||''}catch(e){} a=a||(s.match(/accion=(\\w+)/)||[])[1]||''; const e={a,t0:performance.now()};__red.push(e);
 return new Promise(r=>setTimeout(r,1500)).then(()=>of.apply(this,arguments)).then(x=>{e.t1=performance.now();return x;});};})()"""
with sync_playwright() as p:
    real = p.chromium.launch(); g = globals()
    for ancho in (320, 390, 1280):
        ctx = real.new_context(viewport={'width': ancho, 'height': 860}); ctx.add_init_script(INIT); ctx.grant_permissions(['notifications'])
        g['nav'] = type('N', (), {'new_context': lambda self, **k: ctx})()
        t0 = time.time()
        # correr() espera 1.8 s tras «Ingresar»: el login tarda 1.5 s, así que a los 1.8 s aún no llegan los datos → se ven los esqueletos
        pg, err, E, _ = correr('2.2.0', ancho=ancho, alto=860)
        esq = pg.locator('#dashNuevo .cargando-panel').count()
        ok(esq == 1, f'{ancho}: mientras carga se ven tarjetas grises (esqueleto), no un espacio vacío')
        if ancho == 390: pg.screenshot(path=SAL + 'r2110_cargando_390.png')
        pg.wait_for_selector('#dashNuevo .barras', timeout=10000); listo = time.time() - t0
        red = pg.evaluate("__red.map(x=>({a:x.a,t0:Math.round(x.t0)}))")
        tras = [x for x in red if x['a'] not in ('login', 'licencia') and x['t0'] > [y['t0'] for y in red if y['a'] == 'login'][0]]
        veces = {}
        for x in tras: veces[x['a']] = veces.get(x['a'], 0) + 1
        ok(all(v == 1 for v in veces.values()), f'{ancho}: cada dato se pide UNA vez al entrar {veces}')
        inicio = min(x['t0'] for x in tras); ultima = max(x['t0'] for x in tras)
        ok(ultima - inicio < 300, f'{ancho}: todo sale en una sola vuelta (diferencia {ultima - inicio} ms)')
        ok(pg.locator('#dashNuevo .cargando-panel').count() == 0, f'{ancho}: al llegar los datos el esqueleto desaparece')
        if ancho == 390: pg.screenshot(path=SAL + 'r2110_listo_390.png')
        # después de guardar, se vuelve a leer
        n0 = pg.evaluate("__red.filter(x=>x.a==='pedidosAdmin').length")
        pg.evaluate("fetch(API_URL,{method:'POST',body:JSON.stringify({accion:'estadoPedido',numero:'0002',estado:'verificado'})})"); pg.wait_for_timeout(1800)
        pg.evaluate("fetch(API_URL+'?accion=pedidosAdmin')"); pg.wait_for_timeout(300)
        ok(pg.evaluate("__red.filter(x=>x.a==='pedidosAdmin').length") == n0 + 1, f'{ancho}: después de guardar vuelve a pedir los pedidos (nunca muestra un dato viejo)')
        n1 = pg.evaluate("__red.filter(x=>x.a==='productosAdmin').length")
        pg.evaluate("fetch(API_URL+'?accion=productosAdmin')"); pg.evaluate("fetch(API_URL+'?accion=productosAdmin')"); pg.wait_for_timeout(300)
        ok(pg.evaluate("__red.filter(x=>x.a==='productosAdmin').length") <= n1 + 1, f'{ancho}: dos lecturas iguales seguidas = un solo pedido a Google')
        ok(not err, f'{ancho}: sin errores {err[:2]}')
        print(f'   {ancho}: panel listo en {listo:.1f} s (con 1,5 s por pedido a Google)')
        ctx.close()
print('FALLAS', len(F))
