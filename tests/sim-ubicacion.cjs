// Simulación: 3000 combinaciones de ubicación + referencia (como las mandaría un cliente) contra el límite de 120 del Cloud.
const fs=require('fs'); const h=fs.readFileSync(require('path').join(__dirname,'..','checkout.html'),'utf8');
const tomar=n=>{const i=h.indexOf('function '+n+'('); let d=0,j=h.indexOf('{',i); for(let k=j;k<h.length;k++){if(h[k]=='{')d++; if(h[k]=='}'){d--; if(!d) return h.slice(i,k+1);}}};
let ubic=null; const src=['sacarEnlace','puntoDe','enlaceUbic','referenciaConUbicacion'].map(tomar).join('\n');
const f=new Function('ctx',`var ubic; ${src}; return {sacarEnlace,puntoDe,enlaceUbic,ref:referenciaConUbicacion,set:u=>{ubic=u}};`)();
let ok=0,mal=0; const r=n=>Math.random()*n, lat=()=>(-5+r(6)).toFixed(6), lng=()=>(-81+r(6)).toFixed(6);
const textos=['','portón negro','frente al parque, casa azul de 2 pisos junto a la farmacia Cruz Azul, timbre no sirve','Mz 12 villa 3 ñ á é','x'.repeat(120)];
for(let i=0;i<3000;i++){
  const tipo=i%5, a=lat(), b=lng();
  const entrada=[`https://www.google.com/maps/place/X/@${a},${b},17z/data=!3m1`,`https://maps.google.com/?q=${a},${b}`,`Mira ${a}, ${b} aquí`,'https://maps.app.goo.gl/'+Math.random().toString(36).slice(2,12),'texto sin nada'][tipo];
  const e=f.sacarEnlace(entrada), p=f.puntoDe(e);
  if(tipo<3){ if(!p||Math.abs(p.lat-a)>1e-6||Math.abs(p.lng-b)>1e-6){mal++; if(mal<4)console.log('punto mal',entrada,p); continue;} f.set({lat:p.lat,lng:p.lng,fuente:'enlace',enlace:e}); }
  else if(tipo===3){ if(p){mal++;continue;} f.set({lat:'',lng:'',fuente:'enlace',enlace:e}); }
  else { if(e){mal++;continue;} f.set(i%2?{fuente:'whatsapp',lat:'',lng:''}:null); }
  const ref=textos[i%textos.length], out=f.ref(ref), link=f.enlaceUbic();
  const bien = out.length<=120 && (!link || out.includes(link)) && (tipo!==4 || out===ref || out.includes('WhatsApp'));
  bien?ok++:(mal++, mal<6&&console.log('ref mal',tipo,JSON.stringify(out)));
}
console.log('OK',ok,'FALLAS',mal);
