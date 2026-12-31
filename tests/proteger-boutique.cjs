/* BOUTIQUE · guardia antirregresión (2.10.0). Se corre ANTES de cada «súbelo»: node tests/proteger-boutique.cjs
   Revisa sin navegador lo que ya nos rompió una vez o lo que no debe perderse al adaptar cosas de otros sistemas. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..');
const leer = f => fs.readFileSync(path.join(R, f), 'utf8');
let fallas = 0;
const ok = (c, t) => { console.log((c ? '✅ ' : '❌ ') + t); if (!c) fallas++; };

const tienda = leer('js/tienda.js');
const VERSION = (/var VERSION = '([\d.]+)'/.exec(tienda) || [])[1];
ok(!!VERSION, 'tienda.js tiene VERSION: ' + VERSION);

/* 1. Una sola versión en todas las páginas (la falla del 30/12: página nueva con archivo viejo). */
const paginas = fs.readdirSync(R).filter(f => f.endsWith('.html'));
const vistas = {};
for (const p of paginas) {
  const h = leer(p);
  for (const m of h.matchAll(/(?:src|href)="((?:js|css)\/[\w.-]+\.(?:js|css))\?v=([\d.]+)"/g)) {
    (vistas[m[2]] = vistas[m[2]] || []).push(p + ' → ' + m[1]);
    ok(fs.existsSync(path.join(R, m[1])), `${p}: existe ${m[1]}`);
  }
}
const versiones = Object.keys(vistas);
/* js nuevos (mapa, comprobante, voz) pueden llevar su propia versión fija; lo importante: tienda/config/licencia/css iguales a VERSION */
for (const p of paginas) {
  const h = leer(p);
  for (const m of h.matchAll(/(js\/(?:tienda|config|licencia|panel|panel2|ui|llenar|marcas|licencia-panel)\.js|css\/(?:tienda|panel)\.css)\?v=([\d.]+)/g))
    if (m[2] !== VERSION) ok(false, `${p}: ${m[1]} pide v=${m[2]} y la versión es ${VERSION}`);
}
ok(true, 'versiones usadas en ?v=: ' + versiones.join(', '));
const adm = leer('admin.html');
ok(adm.includes('Pantalla ' + VERSION), 'admin.html muestra «Pantalla ' + VERSION + '»');
ok(leer('instalar.html').includes('VERSION_PANTALLA = "' + VERSION + '"'), 'instalar.html VERSION_PANTALLA = ' + VERSION);
ok(/config\.js [\d.]+ ·/.test(leer('js/config.js')), 'config.js lleva su número de versión arriba');

/* 2. Todo el JavaScript se puede leer (archivos y scripts dentro de cada página). */
for (const f of fs.readdirSync(path.join(R, 'js')).filter(f => f.endsWith('.js'))) {
  try { new vm.Script(leer('js/' + f), { filename: f }); ok(true, 'js/' + f + ' sin errores de escritura'); }
  catch (e) { ok(false, 'js/' + f + ': ' + e.message); }
}
for (const p of paginas) {
  let i = 0;
  for (const m of leer(p).matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
    i++; if (/type="(application\/ld\+json|module)"/.test(m[0])) continue;
    try { new vm.Script(m[1], { filename: p + '#' + i }); } catch (e) { ok(false, `${p} script ${i}: ${e.message}`); }
  }
}
ok(true, 'scripts dentro de las páginas revisados');
try { new vm.Script(leer('functions/_middleware.js').replace(/export /g, ''), { filename: '_middleware.js' }); ok(true, 'vista previa al compartir (Cloudflare) sin errores'); }
catch (e) { ok(false, '_middleware.js: ' + e.message); }

/* 3. Las páginas no se caen si llega un tienda.js viejo (funciones nuevas siempre preguntadas antes de usarlas). */
for (const [p, fns] of [['producto.html', ['notaPrecio']], ['checkout.html', ['filaImpuesto', 'tipoZona']], ['pedido.html', ['filaImpuesto', 'leerGuia']]]) {
  const h = leer(p);
  for (const fn of fns) {
    const usos = (h.match(new RegExp('T\\.' + fn + '\\(', 'g')) || []).length, guardas = (h.match(new RegExp('T\\.' + fn + ' \\?|if \\(T\\.' + fn + '\\)', 'g')) || []).length;
    ok(usos === 0 || guardas >= 1, `${p}: T.${fn} protegido si llega un tienda.js viejo (${usos} usos, ${guardas} guardas)`);
  }
}
ok(/window\.BoutiqueComprobante \?/.test(leer('checkout.html')) && /window\.BoutiqueComprobante \?/.test(leer('pedido.html')), 'comprobante: si no carga js/comprobante.js queda el botón simple');
ok(/window\.BoutiqueMapa && window\.BoutiqueMapa\.mapa/.test(leer('checkout.html')), 'mapa: si no carga js/mapa.js la ubicación igual se guarda');

/* 4. Lo adaptado de otros sistemas sigue ahí. */
const chk = leer('checkout.html'), p2 = leer('js/panel2.js'), cfg = leer('js/config.js');
const marcas = [
  [chk, 'id="btnGps"', 'ubicación: «Usar mi ubicación» (MiPedido)'], [chk, 'id="btnPegar"', 'ubicación: «Pegar ubicación»'], [chk, 'id="btnUbicWa"', 'ubicación: «Por WhatsApp»'],
  [chk, 'referenciaConUbicacion', 'ubicación viaja en la referencia (≤120)'], [chk, 'id="zonasLista"', 'zonas como tarjetas'], [chk, "tipo === 'tarde'", 'error al enviar con causa real'],
  [chk, 'el pedido YA llegó', 'pantalla final segura'], [p2, 'Ver en el mapa', 'panel: «Ver en el mapa»'], [p2, 'data-mover-v', 'panel: ordenar zonas ↑ ↓'],
  [p2, 'aviso-cuentas', 'panel: aviso de cuentas faltantes'], [p2, 'Nuevo pedido de', 'panel: voz «Nuevo pedido de …» (MiPedido)'], [p2, 'comprobante_ref', 'panel: n.º de transacción'],
  [adm, 'js/voz.js', 'panel carga el motor de voz'], [leer('js/comprobante.js'), 'data-cmp-ref', 'comprobante con n.º de transacción'],
  [leer('js/comprobante.js'), 'v < 92', 'barra honesta (no llega a 100 % antes de confirmar)'], [leer('js/tienda.js'), 'function sri()', 'impuestos SRI informativos'],
  [cfg, '/*TIENDAS*/', 'enlaces cortos ?t='], [leer('pedido.html'), 'BoutiqueComprobante.ocupado()', '«Mi pedido» no borra la foto que se está eligiendo'],
  [adm, 'const LECTURAS =', 'panel rápido: lecturas compartidas'], [adm, 'if (!esLectura) memoria.clear();', 'panel rápido: guardar borra lo leído (nunca dato viejo)'],
  [adm, 'g.pendiente || Date.now() - g.t < 3000', 'panel rápido: lo leído vale solo 3 s'], [adm, 'pintarCargando()', 'esqueletos mientras carga'],
  [leer('js/llenar.js'), "'&fresco=' + Date.now()", 'Llenar/Quitar siempre lee lo último de la hoja'],
  [leer('js/tienda.js'), 'function tipoZona(', 'zona local o paquetería'], [chk, 'id="bloquePaq"', 'pago: datos de paquetería (ciudad y cédula)'],
  [chk, "if (paq && ubic) quitarUbicacion();", 'paquetería nunca manda el mapa'], [p2, 'envio_tipos: JSON.stringify', 'panel guarda el tipo de cada zona'],
  [p2, 'return { nombre: z.nombre, costo: z.costo, tiempo: z.tiempo }', 'zonas al Cloud sin campos nuevos (script viejo)'], [p2, 'data-repartidor', 'panel: enviar al repartidor'],
  [p2, 'data-guia-emp', 'panel: paquetería + guía'], [leer('pedido.html'), 'Rastrear en ', '«Mi pedido»: rastrear paquete'],
  [chk, "si(conf.pago_contraentrega) && !paq", 'paquetería nunca contra entrega'], [chk, 'contraentrega_tope', 'tope de contra entrega'], [chk, 'WhatsApp para coordinar el pago', 'paquetería sin cuenta: WhatsApp'],
  [chk, 'id="paqSale"', 'aviso: sale cuando confirmemos tu pago'], [p2, 'La foto del comprobante no es el dinero', 'verificar: revisar el banco'], [leer('admin.html'), 'id="vTopeCE"', 'panel: tope de contra entrega'],
  [leer('version.json'), JSON.parse(leer('version.json')).version === (leer('js/tienda.js').match(/VERSION = '([\d.]+)'/) || [])[1] ? '"version"' : 'VERSION_JSON_DESFASADO', 'version.json igual a la versión de la tienda (actualización automática)']
];
for (const [txt, k, t] of marcas) ok(txt.includes(k), t);
for (const [txt, k, t] of [[p2, 'avisar_stock: true', 'verificar: avisa si ya no hay unidades'], [p2, 'function sinEnlaces(', 'repartidor: sin enlaces del cliente'], [cfg, 'roto || !codigo ?', 'dominio sin anotar nunca abre la tienda original'], [cfg, 'window.BOUTIQUE_SITIO', 'la dirección del cliente decide la tienda'], [leer('instalar.html'), 'id="direccion"', 'instalador: dirección propia'],
  [leer('instalar.html'), 'new URL(".", location.href)', 'instalador: enlaces correctos sin .html'], [leer('functions/_middleware.js'), 'async function hojaDelSitio(', 'vista previa conoce los dominios propios']]) ok(txt.includes(k), t);
const { revisar } = require('../herramientas/revisar-tiendas.cjs');
ok(revisar(cfg).length === 0, 'direcciones de tiendas sin repetidos ' + revisar(cfg).join(' '));
{ const A = 'AKfycb' + 'a'.repeat(30), B = 'AKfycb' + 'b'.repeat(30), con = l => revisar(cfg.replace(/\/\*DOMINIOS\*\/[^]*?\/\*FIN DOMINIOS\*\//, () => '/*DOMINIOS*/{' + l + '}/*FIN DOMINIOS*/')).length;
  const O = /ORIGINAL = '([^']+)'/.exec(cfg)[1];
  ok(con(`"ana.iasyndigital.fyi": "${A}", "eva.com": "${B}", "ana.com": "ana.iasyndigital.fyi"`) === 0, 'revisor: lista buena');
  for (const [l, n] of [[`"ana.com": "${A}", "ana.com": "${B}"`, 'dirección repetida'], [`"ana.com": "${A}", "eva.com": "${A}"`, 'hoja repetida'], [`"ana.com": "${O}"`, 'tienda original'], [`"ana.com": "eva.com", "eva.com": "ana.com"`, 'alias en vuelta'], [`"www.ana.com": "${A}"`, 'www'], [`"ana.com": "x"`, 'sin hoja'], [`'ana.com': '${A}'`, 'mal escrita'], ['"ana.com": 5', 'número'], ['"ana.com": null', 'vacío'], [`"medico.iasyndigital.fyi": "${A}"`, 'dirección de otro sistema']]) ok(con(l) > 0, 'revisor atrapa: ' + n); }
ok(/js\/config\.js\?v=/.test(leer('instalar.html')), 'instalador: config.js con versión');
ok(!/'Pantalla 2\./.test(p2), 'panel2.js no lleva la versión escrita a mano');
const lista = JSON.parse((/\/\*TIENDAS\*\/(\{[^]*?\})\/\*FIN\*\//.exec(cfg) || [])[1] || 'null');
ok(lista && Object.values(lista).every(v => /^AKfy[\w-]{20,}$/.test(v)), 'lista de enlaces cortos válida: ' + JSON.stringify(Object.keys(lista || {})));

/* 5. Reglas del dueño. */
ok(/function esAdm\(\) \{ return !document\.querySelector\('\[data-nav\]\[data-solo-admin\]\.oculto'\)/.test(p2), 'esAdm mira solo el menú (la tarjeta Licencia oculta no quita el rol de dueño)');
ok(/if \(!activo\) return;/.test(leer('js/llenar.js')), '«Llenar/Quitar muestra» nunca visible para clientes (solo con ?llenar=1)');
const visibles = paginas.concat(fs.readdirSync(path.join(R, 'js')).map(f => 'js/' + f)).filter(f => !/voz\.js$/.test(f));
const conDemo = visibles.filter(f => /\bdemo\b/i.test(leer(f).replace(/<!--[\s\S]*?-->/g, '')));
ok(conDemo.length === 0, 'nunca la palabra «demo» en pantallas ' + (conDemo.length ? conDemo.join(', ') : ''));
ok(!/\bscript\b/i.test(leer('admin.html').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/Apps Script/g, '')), 'en pantalla se dice «Cloud», no «script»');

console.log('FALLAS', fallas);
process.exit(fallas ? 1 : 0);
