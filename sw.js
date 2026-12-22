const C='budget-v26',L='budget-lib-1';
const FILES=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-180.png'];
// Big parts of the app (receipt scanner, PDF reader, sync). They rarely change, so they are kept in their own cache and downloaded once.
const LIBS=['lib-firebase.js','lib-pdf.js','lib-pdf-worker.js','lib-tesseract.js','lib-ocr-engine.js','lib-ocr-eng.txt'];
const isLib=u=>LIBS.some(f=>new URL(u).pathname.endsWith('/'+f));
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
async function fillLibs(){const c=await caches.open(L);for(const f of LIBS){if(await c.match(f))continue;try{const r=await fetch(f,{cache:'reload'});if(r.ok)await c.put(f,r)}catch(e){}}}
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!==L).map(x=>caches.delete(x)))).then(()=>self.clients.claim()).then(()=>{fillLibs()}))});
const put=(req,res)=>{if(res.ok&&new URL(req.url).origin===location.origin){const cl=res.clone();caches.open(isLib(req.url)?L:C).then(c=>c.put(req,cl))}return res};
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  const page=r.mode==='navigate'||/\/(index\.html)?$/.test(new URL(r.url).pathname);
  if(page){
    // App page: use the newest version when online, the saved copy when offline or slow.
    const net=fetch(r,{cache:'no-cache'}).then(res=>{if(res.ok){const cl=res.clone();caches.open(C).then(c=>{c.put('./',cl.clone());c.put('index.html',cl)})}return res});
    const saved=()=>caches.match('./').then(x=>x||caches.match('index.html'));
    e.respondWith(new Promise(ok=>{let done=false;const t=setTimeout(()=>saved().then(x=>{if(x&&!done){done=true;ok(x)}}),4000);
      net.then(res=>{if(!done){done=true;clearTimeout(t);ok(res)}}).catch(()=>saved().then(x=>{if(!done){done=true;clearTimeout(t);ok(x||Response.error())}}))}));
    return}
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(x=>x||fetch(r).then(res=>put(r,res))))});
self.addEventListener('message',e=>{if(e.data==='fill-libs')e.waitUntil(fillLibs())});
