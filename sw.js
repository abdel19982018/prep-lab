// Offline support: pages and data come from the network when it's there and from the cache when it isn't.
const CORE='pl-core-v1',MODELS='pl-models-v1',KEEP=[CORE,MODELS];
const PRE=["./", "icon-192.png"];
const FONTS="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,400&display=swap";
self.addEventListener('install',e=>{e.waitUntil((async()=>{
 const c=await caches.open(CORE);
 await Promise.all(PRE.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})));
 try{const r=await fetch(FONTS);if(r.ok){await c.put(FONTS,r.clone());const css=await r.text();
  await Promise.all([...css.matchAll(/url\((https:[^)]+)\)/g)].map(m=>c.add(m[1]).catch(()=>{})))}}catch(e){}
 self.skipWaiting()})())});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('pl-')&&!KEEP.includes(k))await caches.delete(k);
 await self.clients.claim()})())});
async function networkFirst(req,key){
 const c=await caches.open(CORE);
 try{const r=await Promise.race([fetch(req),new Promise((_,j)=>setTimeout(()=>j('slow'),4000))]);
  if(r&&r.ok)c.put(key||req,r.clone());return r}
 catch(e){return (await c.match(key||req,{ignoreSearch:true}))||(await c.match('./'))||Response.error()}}
async function cacheFirst(req,name){
 const c=await caches.open(name),hit=await c.match(req,{ignoreSearch:true});if(hit)return hit;
 const r=await fetch(req);if(r.ok||r.type==='opaque')c.put(req,r.clone());return r}
self.addEventListener('fetch',e=>{
 const req=e.request;if(req.method!=='GET')return;
 const u=new URL(req.url);
 if(/goatcounter|zgo\.at/.test(u.hostname))return;
 if(req.mode==='navigate')return e.respondWith(networkFirst(req,'./'));
 if(u.origin===location.origin){
  if(u.pathname.endsWith('.glb'))return e.respondWith(cacheFirst(req,MODELS));
  return e.respondWith(networkFirst(req,u.pathname.endsWith('/index.html')?'./':undefined));}
 if(/fonts\.(googleapis|gstatic)\.com|unpkg\.com/.test(u.hostname))return e.respondWith(cacheFirst(req,CORE));
});
