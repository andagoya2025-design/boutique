'use strict';
/* BOUTIQUE 2.14.0 · Revisor de DOMINIOS (js/config.js). Correr ANTES de publicar: node herramientas/revisar-tiendas.cjs
   Lee el TEXTO: una dirección escrita dos veces no se ve al ejecutar (gana la última en silencio). */
const fs = require('fs'), path = require('path');
const RESERVADAS = JSON.parse((/const RESERVADAS = (\[[^\]]*\])/.exec(fs.readFileSync(path.join(__dirname, '../instalar.html'), 'utf8')) || [])[1] || '[]'); /* la misma lista del instalador */
function revisar(texto) {
  const e = [], m = /\/\*DOMINIOS\*\/(\{[^]*?\})\/\*FIN DOMINIOS\*\//.exec(texto);
  if (!m) return ['No encuentro la lista entre /*DOMINIOS*/ y /*FIN DOMINIOS*/.'];
  let claves; try { const o = JSON.parse(m[1]); claves = Object.keys(o); if (claves.some(k => typeof o[k] !== 'string')) return ['Cada dirección debe llevar un texto: el código de su hoja u otra dirección.']; } catch (x) { return ['La lista está mal escrita (comillas dobles, comas y sin comentarios).']; }
  const orig = (/ORIGINAL = '([^']+)'/.exec(texto) || [])[1], valido = v => /^AKfy[A-Za-z0-9_-]{20,}$/.test(v), filas = [];
  for (const f of m[1].matchAll(/"([^"]*)"\s*:\s*"([^"]*)"/g)) filas.push([f[1], f[2].trim()]);
  if (new Set(filas.map(f => f[0])).size !== claves.length) e.push('Hay líneas que no se entienden: revise comillas y comas.');
  const sitios = new Map(), hojas = new Map();
  for (const [h, v] of filas) {
    if (!/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(h) || /^www\./.test(h)) e.push('«' + h + '»: escríbala en minúsculas, sin www ni https.');
    if (h === 'boutique.iasyndigital.fyi' || /pages\.dev$/.test(h)) e.push('«' + h + '» es la pantalla de todos: no se anota.');
    if (h === 'iasyndigital.fyi' || RESERVADAS.includes(h.replace(/\.iasyndigital\.fyi$/, ''))) e.push('«' + h + '» es de otro sistema.');
    if (sitios.has(h)) e.push('Dirección repetida: «' + h + '».');
    sitios.set(h, v);
  }
  for (const [h, v] of filas) {
    if (valido(v)) {
      if (v === orig) e.push('«' + h + '» apunta a la tienda original.');
      if (hojas.has(v) && hojas.get(v) !== h) e.push('Una hoja, una dirección: «' + h + '» repite la hoja de «' + hojas.get(v) + '». Escriba "' + h + '": "' + hojas.get(v) + '".');
      else hojas.set(v, h);
    } else {
      let a = v, n = 0; while (sitios.has(a) && !valido(sitios.get(a)) && n++ < 3) a = sitios.get(a);
      if (!sitios.has(a) || !valido(sitios.get(a))) e.push('«' + h + '» no lleva a ninguna hoja.');
    }
  }
  return e;
}
module.exports = { revisar };
if (require.main === module) {
  const e = revisar(fs.readFileSync(process.argv[2] || path.join(__dirname, '../js/config.js'), 'utf8'));
  if (e.length) { console.error('NO publicar:\n- ' + e.join('\n- ')); process.exit(1); }
  console.log('Direcciones de tiendas: todo en orden.');
}
