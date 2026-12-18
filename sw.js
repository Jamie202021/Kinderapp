/* Lernfuchs Service Worker – Offline-Cache mit Versionierung */
const CACHE_VERSION = "lernfuchs-v4.8.6";
const PRECACHE = [
  "./",
  "./index.html",
  "./app",
  "./styles.css",
  "./data.js",
  "./games.js",
  "./pip-app.js",
  "./app.js",
  "./koa-3d.png",
  "./manifest.webmanifest",
  "./sw.js",
  "./icons/icon-32.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./fonts/Fredoka-500.woff2",
  "./fonts/Fredoka-700.woff2",
  "./fonts/Bangers-400.woff2",
  "./fonts/Orbitron-700.woff2",
  "./fonts/MedievalSharp-400.woff2",
  "./fonts/Chewy-400.woff2"
];


const root = new URL("./",self.location.href);
const assets = new Set(PRECACHE.map(file=>new URL(file,root).href));
self.addEventListener("install", event => {
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE_VERSION);
    await cache.addAll([...assets].map(url=>new Request(url,{cache:"reload",redirect:"error",credentials:"omit"})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k.startsWith("lernfuchs-v")&&k!==CACHE_VERSION).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const req=event.request;
  if(req.method!=="GET") return;
  const url=new URL(req.url);
  const version=url.searchParams.get("v");
  if(url.search && (url.search!=="?v="+version||"lernfuchs-v"+version!==CACHE_VERSION)) return;
  url.search="";
  if(!assets.has(url.href)) return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE_VERSION);
    if(req.mode==="navigate"){
      try {
        const response=await fetch(req);
        if(response.status<500) return response;
        return (await cache.match("./index.html"))||response;
      } catch { return (await cache.match("./index.html"))||Response.error(); }
    }
    return (await cache.match(url.href))||fetch(req);
  })());
});
