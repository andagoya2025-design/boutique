/* BOUTIQUE 2.7.0 · Vista previa al compartir (WhatsApp, Facebook, Instagram, Telegram).
   Los programas que arman la vista previa no ejecutan JavaScript: leen las etiquetas <meta og:…> del HTML.
   Esta función de Cloudflare Pages pone en la portada, el catálogo y cada prenda el nombre, precio y foto
   de ESA tienda (?x=… / original / ?muestra=urbana). Si algo falla, devuelve la página igual que siempre. */
const ORIGINAL = 'AKfycbxA9tk1tcHdZAc060QzsIhpa182s-OEZq_ZeaBBjWh06kg1tQVex_XRJx7RnYng34PXYg';
const PAGINAS = { '/': 'inicio', '/index': 'inicio', '/index.html': 'inicio', '/catalogo': 'catalogo', '/catalogo.html': 'catalogo', '/producto': 'producto', '/producto.html': 'producto' };
const CACHE_SEG = 600;

function valido(x) { return /^AKfy[A-Za-z0-9_-]{20,}$/.test(x || ''); }
function lista(v) { if (Array.isArray(v)) return v; try { const x = JSON.parse(v || '[]'); return Array.isArray(x) ? x : []; } catch (e) { return []; } }
function texto(v, n) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n || 200); }
function dinero(n) { const v = Number(n); return isFinite(v) && v > 0 ? '$' + v.toFixed(2) : ''; }
function imagen(u, origen, ancho) {
  const t = String(u || '').trim(); if (!t) return '';
  let id = '';
  if (t.indexOf('/file/d/') > -1) id = t.split('/file/d/')[1].split('/')[0];
  else if (/drive\.google\.com/.test(t) && t.indexOf('id=') > -1) id = t.split('id=')[1].split('&')[0];
  if (id) return 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w' + (ancho || 1200);
  if (/^muestra\/[a-z0-9-]+\/[\w.-]+\.(jpg|jpeg|png|webp)$/i.test(t)) return origen + '/' + t;
  return /^https:\/\//.test(t) ? t : '';
}

async function conTiempo(promesa, ms) {
  let t; const corte = new Promise((_, mal) => { t = setTimeout(() => mal(new Error('tiempo')), ms); });
  try { return await Promise.race([promesa, corte]); } finally { clearTimeout(t); }
}

// Enlaces cortos ?t=nombre: la lista vive en js/config.js entre las marcas TIENDAS y FIN.
async function tiendas(ctx, url) {
  try {
    const r = await ctx.env.ASSETS.fetch(new URL('/js/config.js', url.origin));
    const m = /\/\*TIENDAS\*\/(\{[^]*?\})\/\*FIN\*\//.exec(await r.text());
    const o = m ? JSON.parse(m[1]) : {};
    const limpio = {}; Object.keys(o).forEach(k => { if (valido(o[k])) limpio[k] = o[k]; });
    return limpio;
  } catch (e) { return {}; }
}

// Direcciones propias: la misma lista y las mismas reglas de js/config.js (alias, una hoja una dirección, nunca la original).
async function hojaDelSitio(ctx, url, host) {
  try {
    const r = await ctx.env.ASSETS.fetch(new URL('/js/config.js', url.origin));
    const normal = v => String(v || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/\.$/, '').replace(/^www\./, '');
    const m = /\/\*DOMINIOS\*\/(\{[^]*?\})\/\*FIN DOMINIOS\*\//.exec(await r.text());
    const o = m ? JSON.parse(m[1]) : {}, tiene = h => Object.prototype.hasOwnProperty.call(o, h);
    let h = host, n = 0;
    while (tiene(h) && !valido(String(o[h]).trim()) && n++ < 3) h = normal(o[h]);
    const x = tiene(h) ? String(o[h]).trim() : '';
    if (!valido(x) || x === ORIGINAL) return '';
    return h !== host || Object.keys(o).find(k => String(o[k]).trim() === x) === h ? x : '';
  } catch (e) { return ''; }
}

async function datosTienda(ctx, url) {
  const host = url.hostname.toLowerCase().replace(/\.$/, '').replace(/^www\./, '');
  const propia = /^(boutique\.iasyndigital\.fyi|([a-z0-9-]+\.)?boutique-dsk\.pages\.dev|localhost|127\.0\.0\.1)$/.test(host);
  const muestra = propia ? url.searchParams.get('muestra') : '';
  if (muestra && /^[a-z0-9-]{1,30}$/.test(muestra)) {
    const r = await ctx.env.ASSETS.fetch(new URL('/muestra/' + muestra + '/datos.json', url.origin));
    return r.ok ? await r.json() : null;
  }
  let x = propia ? (valido(url.searchParams.get('x')) ? url.searchParams.get('x') : '') : await hojaDelSitio(ctx, url, host);
  const t = propia ? (url.searchParams.get('t') || '').toLowerCase() : '';
  if (!x && t) { x = (await tiendas(ctx, url))[t] || ''; if (!x) return null; }
  if (!x && propia) x = ORIGINAL;
  if (!x) return null;
  const api = 'https://script.google.com/macros/s/' + x + '/exec?accion=catalogoCompleto';
  const cache = caches.default, llave = new Request('https://cache.boutique/og/' + x);
  const guardado = await cache.match(llave);
  if (guardado) return await guardado.json();
  const r = await conTiempo(fetch(api, { redirect: 'follow', headers: { 'Accept': 'application/json' } }), 4000);
  const j = await r.json();
  if (!j || !j.ok || !j.data) return null;
  ctx.waitUntil(cache.put(llave, new Response(JSON.stringify(j.data), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=' + CACHE_SEG } })));
  return j.data;
}

function armar(pagina, d, url) {
  const c = d.configuracion || {}, origen = url.origin;
  const tienda = texto(c.nombre_tienda, 60) || 'Boutique';
  const portada = lista(c.portadas)[0] || {};
  const fotoTienda = imagen(c.imagen_compartir, origen) || imagen(portada.pc || portada.cel, origen) || imagen(c.portada_url, origen) || imagen(c.logo_url, origen, 600);
  const desc = texto(c.descripcion_google || c.slogan, 180);
  if (pagina === 'producto') {
    const id = url.searchParams.get('id') || '';
    const p = (d.productos || []).find(q => String(q.id_producto) === id);
    if (p) {
      const normal = Number(p.precio) || 0, oferta = Number(p.precio_oferta) || 0;
      const precio = oferta > 0 && oferta < normal ? dinero(oferta) + ' (antes ' + dinero(normal) + ')' : dinero(normal);
      const marca = texto([p.marca, p.submarca].filter(Boolean).join(' · '), 60);
      const tallas = texto(p.talla, 60);
      const partes = [precio, marca, tallas ? 'Tallas: ' + tallas.replace(/\s*[·|,]\s*/g, ', ') : '', texto(p.descripcion, 120)].filter(Boolean);
      return { titulo: texto(p.nombre, 80) + ' · ' + tienda, descripcion: partes.join(' · ') || desc, foto: imagen(p.imagen_principal_url, origen) || fotoTienda, tipo: 'product' };
    }
  }
  if (pagina === 'catalogo') return { titulo: 'Catálogo · ' + tienda, descripcion: desc || 'Mira todas nuestras prendas y pide por WhatsApp.', foto: fotoTienda, tipo: 'website' };
  return { titulo: tienda + (c.slogan ? ' · ' + texto(c.slogan, 60) : ''), descripcion: desc || 'Moda, calzado y accesorios.', foto: fotoTienda, tipo: 'website' };
}

function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

export async function onRequest(ctx) {
  const url = new URL(ctx.request.url);
  const pagina = PAGINAS[url.pathname];
  const respuesta = await ctx.next();
  if (!pagina || ctx.request.method !== 'GET' || respuesta.status !== 200 || !/text\/html/.test(respuesta.headers.get('content-type') || '')) return respuesta;
  try {
    const d = await datosTienda(ctx, url);
    if (!d) return respuesta;
    const m = armar(pagina, d, url);
    const etiquetas = [
      ['property', 'og:type', m.tipo], ['property', 'og:title', m.titulo], ['property', 'og:description', m.descripcion],
      ['property', 'og:url', url.href], ['property', 'og:site_name', texto((d.configuracion || {}).nombre_tienda, 60) || 'Boutique'],
      ['name', 'description', m.descripcion], ['name', 'twitter:card', m.foto ? 'summary_large_image' : 'summary'],
      ['name', 'twitter:title', m.titulo], ['name', 'twitter:description', m.descripcion]
    ];
    if (m.foto) etiquetas.push(['property', 'og:image', m.foto], ['property', 'og:image:alt', m.titulo], ['name', 'twitter:image', m.foto]);
    const html = etiquetas.map(([a, k, v]) => '<meta ' + a + '="' + k + '" content="' + esc(v) + '">').join('');
    const nueva = new HTMLRewriter()
      .on('meta[property^="og:"]', { element(e) { e.remove(); } })
      .on('meta[name="description"]', { element(e) { e.remove(); } })
      .on('meta[name^="twitter:"]', { element(e) { e.remove(); } })
      .on('title', { element(e) { e.setInnerContent(m.titulo); } })
      .on('head', { element(e) { e.append(html, { html: true }); } })
      .transform(respuesta);
    const h = new Headers(nueva.headers); h.set('Cache-Control', 'public, max-age=300');
    return new Response(nueva.body, { status: nueva.status, headers: h });
  } catch (e) {
    return respuesta;
  }
}
