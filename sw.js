const CACHE='bangkok-2027-v5';
const ASSETS=['./','./index.html','./manifest.webmanifest','./icons/icon.svg',
'./payload.part01.enc','./payload.part02.enc','./payload.part03.enc','./payload.part04.enc','./payload.part05.enc',
'./payload.part06.enc','./payload.part07.enc','./payload.part08.enc','./payload.part09.enc','./payload.part10.enc'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith(
    fetch(e.request).then(r=>{
      const copy=r.clone();
      if(new URL(e.request.url).origin===self.location.origin){caches.open(CACHE).then(c=>c.put(e.request,copy));}
      return r;
    }).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(m=>m||caches.match('./index.html')))
  );
});
