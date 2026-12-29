'use strict';
const CACHE='ignite-hub-2027-v8-supporting-scriptures';
const ASSETS=['./','./index.html','./styles-v8.css','./app-v8.js','./bible-v8.js','./bible-license.txt','./ignite-church.webp','./content.json?v=8','./manifest.json','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>(k.startsWith('ignite-40-days-')||k.startsWith('ignite-hub-2027-'))&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
 const url=new URL(e.request.url);const path=url.pathname;
 if(e.request.mode==='navigate'){
   e.respondWith(fetch(e.request).then(r=>{if(!r.ok)throw Error('Unavailable');return r}).catch(()=>caches.match('./index.html')));return;
 }
 if(ASSETS.some(a=>new URL(a,self.registration.scope).pathname===path)){
   e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(hit=>hit||fetch(e.request)));
 }
});
