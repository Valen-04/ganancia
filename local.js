// Guarda los datos en este celular (localStorage) con la misma forma que usa la página: documentos "colección/id".
// También arma las copias de seguridad y comparte archivos con el menú del teléfono.
{
const PRE='gc:',META='gc-meta';
const copy=o=>JSON.parse(JSON.stringify(o));
const read=k=>{const t=localStorage.getItem(PRE+k);return t?JSON.parse(t):undefined};
const subs=new Set;const avisar=()=>subs.forEach(f=>f());
const write=(k,o)=>{try{localStorage.setItem(PRE+k,JSON.stringify(o))}catch{throw{code:'quota_exceeded'}}setTimeout(avisar)};
const mezclar=(a,b)=>{for(const k in b)a[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])?mezclar(a[k]&&typeof a[k]==='object'?a[k]:{},b[k]):b[k];return a};
const claves=()=>Object.keys(localStorage).filter(k=>k.startsWith(PRE)).map(k=>k.slice(PRE.length));
const snap=k=>{const d=read(k);return{id:k.split('/')[1],exists:d!==undefined,data:()=>d&&copy(d),metadata:{fromCache:false}}};
const oir=(f,get)=>{const g=()=>f(get());subs.add(g);setTimeout(g);return()=>subs.delete(g)};
const db={
  doc:k=>({get:async()=>snap(k),set:async o=>write(k,o),
    update:async o=>{const d=read(k);if(!d)throw{code:'invalid_argument'};write(k,mezclar(d,copy(o)))},
    acquire:async()=>({acquired:true}),onSnapshot:f=>oir(f,()=>snap(k))}),
  collection:c=>({onSnapshot:f=>oir(f,()=>({docs:claves().filter(k=>k.startsWith(c+'/')).sort().map(snap),metadata:{fromCache:false}}))})};
addEventListener('storage',e=>{if(!e.key||e.key.startsWith(PRE))avisar()});

async function compartir({filename,data}){filename=filename.normalize('NFD').replace(/[^\x20-\x7e]/g,'');const f=new File([data],filename,{type:filename.endsWith('.pdf')?'application/pdf':'text/plain'});
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]}))try{await navigator.share({files:[f],title:filename});return{status:'saved'}}
    catch(e){if(e.name==='AbortError')throw{code:'declined'}}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);return{status:'saved'}}
window.claude={use:async n=>n==='db'?db:n==='downloads'?{save:compartir}:null};

// ---- Copias
const meta=()=>{try{return JSON.parse(localStorage.getItem(META))||{}}catch{return{}}};
const setMeta=o=>{try{localStorage.setItem(META,JSON.stringify({...meta(),...o}))}catch{}};
const ultimo=()=>{let u=0;for(const k of claves()){const d=read(k);for(const g of['items','remitos'])for(const i of Object.values(d[g]||{}))u=Math.max(u,i.u||0)}return u};
const armar=()=>JSON.stringify({app:'ganancia-por-carton',version:1,fecha:new Date().toISOString(),datos:Object.fromEntries(claves().map(k=>[k,read(k)]))});
const S=(v,n)=>typeof v==='string'&&v.length<=n,F=v=>typeof v==='number'&&isFinite(v)&&v>=0,D=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v);
const base=(k,i)=>i&&typeof i==='object'&&S(k,80)&&i.id===k&&F(i.u)&&!['__proto__','constructor','prototype'].includes(k);
const VAL={
  precios:i=>S(i.m,60)&&F(i.p)&&F(i.o)&&(i.v==null||F(i.v)),
  clientes:i=>S(i.m,80),
  items:i=>['v','c','s'].includes(i.t)&&S(i.m,60)&&F(i.q)&&F(i.p)&&D(i.f)&&F(i.s)&&(i.b==null||F(i.b))&&(i.r==null||S(i.r,80)),
  remitos:i=>F(i.n)&&F(i.s)&&D(i.f)&&i.c&&S(i.c.m,80)&&S(i.cid,80)};
// Une la copia con lo que ya hay: de cada dato queda la versión más nueva. Nunca borra lo cargado en el celular.
function unir(txt){let c;try{c=JSON.parse(txt)}catch{throw Error('Ese archivo no es una copia de esta aplicación.')}
  if(c?.app!=='ganancia-por-carton'||c.version!==1||!c.datos||typeof c.datos!=='object')throw Error('Ese archivo no es una copia de esta aplicación.');
  const out={};let n=0;
  for(const[k,d]of Object.entries(c.datos)){
    const g=k==='precios/lista'?{items:VAL.precios}:k==='clientes/lista'?{items:VAL.clientes}:/^meses\/\d{4}-\d\d$/.test(k)?{items:VAL.items,remitos:VAL.remitos}:null;
    if(k==='config/numero'){if(!F(d?.n))throw Error('La copia está dañada.');out[k]={n:Math.max(d.n,read(k)?.n||0)};continue}
    if(!g||!d||typeof d!=='object')throw Error('La copia está dañada.');
    const o=read(k)||{};for(const s in g){if(d[s]==null)continue;o[s]=o[s]||{};for(const[id,i]of Object.entries(d[s])){if(!base(id,i)||!g[s](i))throw Error('La copia está dañada.');
      if(!(o[s][id]?.u>=i.u)){o[s][id]=i;n++}}}
    out[k]=o}
  const antes={};try{for(const k in out){antes[k]=localStorage.getItem(PRE+k);localStorage.setItem(PRE+k,JSON.stringify(out[k]))}}
  catch{for(const k in antes)antes[k]===null?localStorage.removeItem(PRE+k):localStorage.setItem(PRE+k,antes[k]);throw Error('No hay espacio en el celular para esta copia.')}
  avisar();return n}

addEventListener('DOMContentLoaded',()=>{const $=i=>document.getElementById(i);let instalar=null;
  const decir=t=>{$('cpm').textContent=t;$('cpm').hidden=!t;$('avm').textContent=t;$('avm').hidden=!t};
  function aviso(){const u=ultimo(),m=meta(),dias=m.copia?Math.floor((Date.now()-m.copia)/864e5):null,vacio=!claves().length;
    // Avisa si hay datos nuevos sin copiar hace 7 días o más (o si nunca se hizo una copia).
    const falta=!vacio&&u>(m.dato||0)&&Date.now()-(m.copia||m.inicio||0)>=7*864e5;
    $('av').hidden=!(vacio||falta);$('avt').textContent=vacio?'Para empezar, abrí el archivo de datos que te pasaron. Si no tenés, cargá los precios en la pestaña Precios.':'Hace una semana o más que no guardás una copia. Si se pierde el celular, se pierden los datos.';
    $('avb').textContent=vacio?'Abrir archivo de datos':'Hacer copia ahora';$('avb').onclick=vacio?()=>$('cpf').click():hacer;
    $('cpu').textContent=dias===null?'Todavía no hiciste ninguna copia.':'Última copia: '+(dias===0?'hoy':dias===1?'ayer':`hace ${dias} días`)+'.';$('cph').disabled=vacio}
  async function hacer(){const u=ultimo(),d=new Date,f=[d.getDate(),d.getMonth()+1,d.getFullYear()].map(x=>String(x).padStart(2,'0')).join('-');
    try{await compartir({filename:`Copia ganancia ${f}.txt`,data:armar()});setMeta({copia:Date.now(),dato:u});decir('Copia lista. Fijate que haya llegado adonde la mandaste.')}
    catch(e){decir(e?.code==='declined'?'No se mandó la copia.':'No se pudo hacer la copia. Probá de nuevo.')}aviso()}
  $('cph').onclick=hacer;$('cpr').onclick=()=>$('cpf').click();
  $('cpf').onchange=async()=>{const f=$('cpf').files[0];$('cpf').value='';if(!f)return;
    try{const n=unir(await f.text());if(!meta().inicio)setMeta({inicio:Date.now()});decir(n?`Datos cargados: ${n} ${n===1?'dato nuevo':'datos nuevos'}.`:'Esa copia no tenía nada nuevo.')}catch(e){decir(e.message||'No se pudo leer el archivo.')}aviso()};
  subs.add(()=>{if(claves().length&&!meta().inicio)setMeta({inicio:Date.now()});aviso()});aviso();
  const inst=()=>{$('ins').hidden=!instalar};
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();instalar=e;inst()});addEventListener('appinstalled',()=>{instalar=null;inst()});
  $('ins').onclick=async()=>{const p=instalar;instalar=null;inst();await p?.prompt()};
  navigator.storage?.persist?.().catch(()=>{});
  if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(()=>{})});
}
