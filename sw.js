/* Chỉ lưu giao diện để mở nhanh. Dữ liệu và báo giá không đi qua đây. */
const TEN='usams-2',VO=['./','index.html','app.css','app.js','cau-hinh.js','cau-noi.js','kq.html','sdk.html','manifest.webmanifest','icons/dau.png','icons/192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(TEN).then(c=>c.addAll(VO)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==TEN&&x.startsWith('usams-')).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const b=r.clone();e.waitUntil(caches.open(TEN).then(c=>c.put(e.request,b)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||Response.error())));
});
