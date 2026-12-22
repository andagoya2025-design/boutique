import threading, http.server, functools
from playwright.sync_api import sync_playwright
H=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=__import__('os').path.dirname(__import__('os').path.dirname(__import__('os').path.abspath(__file__)))))
H.RequestHandlerClass.log_message=lambda *a:None
threading.Thread(target=H.serve_forever,daemon=True).start()
B=f'http://127.0.0.1:{H.server_address[1]}/'; F=[]
def ok(c,m): print(('✅ ' if c else '❌ ')+m); (None if c else F.append(m))
with sync_playwright() as p:
  nav=p.chromium.launch()
  for pag in ('index','catalogo','privacidad'):
    for w in (320,390,1280):
      pg=nav.new_page(viewport={'width':w,'height':900}); err=[]; pg.on('pageerror',lambda e:err.append(str(e)))
      sg=[]; pg.route('https://script.google.com/**',lambda r:(sg.append(r.request.url),r.abort()))
      pg.route('https://www.google.com/**',lambda r:r.fulfill(body='<body style="margin:0;background:#e8e2d6"></body>',content_type='text/html'))
      pg.goto(B+pag+'.html?muestra=urbana'); pg.wait_for_timeout(1200)
      pg.evaluate('window.scrollTo(0,document.body.scrollHeight)'); pg.wait_for_timeout(700); pg.evaluate('window.scrollTo(0,0)'); pg.wait_for_timeout(200)
      malas=pg.evaluate("[...document.querySelectorAll('img')].filter(i=>!i.complete||!i.naturalWidth).length")
      n=pg.evaluate("document.querySelectorAll('.producto').length")
      hojas=[u for u in sg if 'licencia' not in u and 'AKfycbyUnx0' not in u]
      ok(not err and not malas and pg.evaluate('document.documentElement.scrollWidth')<=w and not hojas, f'{pag} {w}: {n} productos, fotos ok, sin pedir a la hoja {hojas[:1]} {err[:1]}')
      pg.screenshot(path=f'/tmp/m_{pag}_{w}.png',full_page=w!=1280)
      if pag=='index' and w==390:
        ok(pg.text_content('title').startswith('Urbana Store'),'nombre Urbana Store')
        ok('muestra=urbana' in pg.get_attribute('a.boton-oro','href') and 'muestra=urbana' in pg.get_attribute('.categoria','href'),'enlaces conservan la muestra')
        ok(not pg.is_visible('a[data-x="admin.html"]'),'sin «Acceso del negocio» en la muestra')
        pg.click('.producto [data-muestra-wa] >> nth=0'); pg.wait_for_timeout(200)
        ok(pg.is_visible('.aviso-muestra'),'Consultar explica la muestra')
        ok('Tienda de muestra' in pg.text_content('.pie-bajo'),'pie dice «Tienda de muestra»')
      if pag=='catalogo' and w==390:
        ok(pg.evaluate("document.querySelectorAll('.etiqueta.agotado').length")==1,'bomber Agotado')
        ok(n==10,'10 productos')
      pg.close()
  # sin muestra: sigue usando la hoja
  pg=nav.new_page(); sg=[]; pg.route('https://script.google.com/**',lambda r:(sg.append(r.request.url),r.abort())); pg.goto(B+'index.html'); pg.wait_for_timeout(800)
  ok(any('catalogoCompleto' in u for u in sg),'sin ?muestra la tienda sigue leyendo su hoja'); nav.close()
print('FALLAS',len(F))
