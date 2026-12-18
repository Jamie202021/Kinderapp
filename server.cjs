'use strict';
const http = require('node:http');
const { readFileSync, existsSync } = require('node:fs');
const { join, extname } = require('node:path');
const { createHash } = require('node:crypto');

const types = {
  '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.webmanifest':'application/manifest+json',
  '.png':'image/png', '.woff2':'font/woff2', '.jpg':'image/jpeg', '.jpeg':'image/jpeg',
  '.webp':'image/webp', '.svg':'image/svg+xml', '.webm':'video/webm', '.mp4':'video/mp4'
};
const digest = data => 'sha384-' + createHash('sha384').update(data).digest('base64');
const headers = {
  'X-Content-Type-Options':'nosniff',
  'X-Frame-Options':'DENY',
  'Referrer-Policy':'no-referrer',
  'Cross-Origin-Opener-Policy':'same-origin',
  'Cross-Origin-Resource-Policy':'same-origin',
  'Permissions-Policy':'camera=(), geolocation=(), microphone=(self), payment=(), usb=(), display-capture=(), serial=(), bluetooth=()',
  'Strict-Transport-Security':'max-age=31536000',
  'Cache-Control':'no-cache',
  'Content-Security-Policy':"default-src 'none'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'none'"
};

/* ---------- Echte Schweizerdeutsch-Stimme (Suisse Speech) ---------- */
/* Der Schlüssel kommt nur aus der Umgebung und wird nie an den Browser gegeben. */
const TTS_ENDPOINT = 'https://api.suisse-speech.ch/v1/tts';
const TTS_MODEL = 'swift';
const TTS_STYLE = 'freundlich, ruhig und deutlich für Kinder';
const TTS_SPEED = 0.9;
const TTS_MAX_CHARS = 800;
const TTS_BODY_LIMIT = 8192;
const TTS_DIALECTS = {
  standard: 'Schweizerdeutsch',
  zurich: 'Züritüütsch',
  bern: 'Bärndütsch',
  basel: 'Baaseldütsch',
  luzern: 'Lozärnerdütsch'
};
const TTS_VOICES = new Set(['anna', 'lea', 'mia', 'nora', 'vera', 'elin', 'stefan', 'reto', 'lukas', 'jonas', 'andrin', 'felix']);
const TTS_CACHE_MAX_BYTES = 16 * 1024 * 1024;
const TTS_CACHE_MAX_ITEMS = 160;
const TTS_WINDOW_MS = 60000;
const TTS_MAX_PER_WINDOW = 40;
const ttsCache = new Map();
let ttsCacheBytes = 0;
const ttsHits = new Map();
let ttsAuthWarned = false;

function ttsKey() {
  return String(process.env.SUISSE_SPEECH_KEY || '').trim();
}
function ttsDialect() {
  const value = String(process.env.SUISSE_SPEECH_DIALECT || 'standard').trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(TTS_DIALECTS, value) ? value : 'standard';
}
function ttsVoice() {
  const value = String(process.env.SUISSE_SPEECH_VOICE || 'anna').trim().toLowerCase();
  return TTS_VOICES.has(value) ? value : 'anna';
}
function ttsStatusPayload() {
  const dialect = ttsDialect();
  const voice = ttsVoice();
  return {
    configured: !!ttsKey(),
    provider: 'suisse-speech',
    dialect,
    dialectName: TTS_DIALECTS[dialect],
    voice,
    model: TTS_MODEL,
    maxChars: TTS_MAX_CHARS
  };
}
function sendApi(res, status, payload, method, extra) {
  const body = payload == null ? Buffer.alloc(0) : Buffer.from(JSON.stringify(payload));
  res.writeHead(status, {
    ...headers,
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    ...(extra || {})
  });
  res.end(method === 'HEAD' ? undefined : body);
}
function allowTtsRequest(ip) {
  const now = Date.now();
  const recent = (ttsHits.get(ip) || []).filter(time => now - time < TTS_WINDOW_MS);
  if (recent.length >= TTS_MAX_PER_WINDOW) {
    ttsHits.set(ip, recent);
    return false;
  }
  recent.push(now);
  ttsHits.set(ip, recent);
  if (ttsHits.size > 2000) {
    for (const [key, times] of ttsHits) {
      if (!times.length || now - times[times.length - 1] >= TTS_WINDOW_MS) ttsHits.delete(key);
    }
  }
  return true;
}
function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let done = false;
    const fail = (status, code) => {
      if (done) return;
      done = true;
      const error = new Error(code);
      error.status = status;
      reject(error);
    };
    req.on('data', chunk => {
      if (done) return;
      size += chunk.length;
      if (size > TTS_BODY_LIMIT) {
        fail(413, 'too_large');
        req.resume();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (done) return;
      done = true;
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch (e) {
        const error = new Error('invalid_json');
        error.status = 400;
        reject(error);
      }
    });
    req.on('error', () => fail(400, 'read_error'));
    req.on('aborted', () => fail(400, 'aborted'));
  });
}
function ttsCacheGet(key) {
  const item = ttsCache.get(key);
  if (!item) return null;
  ttsCache.delete(key);
  ttsCache.set(key, item);
  return item;
}
function ttsCacheSet(key, item) {
  if (ttsCache.has(key)) {
    ttsCacheBytes -= ttsCache.get(key).buffer.length;
    ttsCache.delete(key);
  }
  ttsCache.set(key, item);
  ttsCacheBytes += item.buffer.length;
  while (ttsCache.size > TTS_CACHE_MAX_ITEMS || ttsCacheBytes > TTS_CACHE_MAX_BYTES) {
    const oldest = ttsCache.keys().next().value;
    if (oldest === undefined) break;
    ttsCacheBytes -= ttsCache.get(oldest).buffer.length;
    ttsCache.delete(oldest);
  }
}
function sendAudio(req, res, buffer, type, cacheState) {
  res.writeHead(200, {
    ...headers,
    'Content-Type': type || 'audio/mpeg',
    'Content-Length': buffer.length,
    'Cache-Control': 'private, max-age=3600',
    'X-Lernfuchs-TTS': 'suisse-speech',
    'X-Lernfuchs-TTS-Cache': cacheState
  });
  res.end(req.method === 'HEAD' ? undefined : buffer);
}
async function handleTtsStatus(req, res) {
  const payload = ttsStatusPayload();
  sendApi(res, 200, payload, req.method);
}
function sameOrigin(req) {
  const site=req.headers['sec-fetch-site'];
  const host=req.headers.host;
  const local=/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  return (!site || site==='same-origin') &&
    (req.headers.origin==='https://'+host || (local && req.headers.origin==='http://'+host));
}
function clientIp(req) {
  const ip=req.headers['x-real-ip'];
  return process.env.RAILWAY_ENVIRONMENT_ID && require('node:net').isIP(ip||'')
    ? ip : req.socket.remoteAddress;
}
async function handleTts(req, res) {
  if (!sameOrigin(req)) return sendApi(res, 403, { error: 'bad_origin' }, req.method);
  const ip = clientIp(req);
  let body;
  try {
    body = await readJsonBody(req);
  } catch (error) {
    return sendApi(res, error.status || 400, { error: error.message || 'invalid_request' }, req.method);
  }
  const rawText = body && typeof body.text === 'string' ? body.text : '';
  const text = rawText.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!text) return sendApi(res, 400, { error: 'text_required' }, req.method);
  if (text.length > TTS_MAX_CHARS) return sendApi(res, 413, { error: 'text_too_long', maxChars: TTS_MAX_CHARS }, req.method);
  const lang = body && body.lang != null ? String(body.lang) : 'de-CH';
  if (!/^(de-CH|gsw|gsw-CH)(-|$)/i.test(lang)) return sendApi(res, 400, { error: 'unsupported_language' }, req.method);
  const key = ttsKey();
  if (!key) return sendApi(res, 503, { error: 'tts_not_configured' }, req.method);
  if (!allowTtsRequest("all") || !allowTtsRequest(ip)) return sendApi(res, 429, { error: 'rate_limited' }, req.method, { 'Retry-After': '30' });

  const dialect = ttsDialect();
  const voice = ttsVoice();
  const cacheKey = createHash('sha256').update(JSON.stringify([TTS_MODEL, voice, dialect, TTS_SPEED, TTS_STYLE, text])).digest('hex');
  const cached = ttsCacheGet(cacheKey);
  if (cached) return sendAudio(req, res, cached.buffer, cached.type, 'hit');

  const signal = AbortSignal.timeout(11000);
  let upstream;
  try {
    upstream = await fetch(TTS_ENDPOINT, {
      method: 'POST',
      headers: {
        'X-API-Key': key,
        'Content-Type': 'application/json',
        'Accept': 'audio/mpeg'
      },
      body: JSON.stringify({
        model: TTS_MODEL,
        text,
        voice,
        language: 'de-CH',
        dialect,
        speed: TTS_SPEED,
        style: TTS_STYLE,
        format: 'mp3'
      }),
      signal, redirect:'error'
    });
  } catch (error) {

    return sendApi(res, signal.aborted ? 504 : 502, { error: signal.aborted ? 'tts_timeout' : 'tts_unreachable' }, req.method);
  }


  if (!upstream.ok) {
    await upstream.body?.cancel();
    if ((upstream.status === 401 || upstream.status === 403) && !ttsAuthWarned) {
      ttsAuthWarned = true;
      console.warn('[tts] Suisse Speech hat den Schlüssel abgelehnt (' + upstream.status + '). Vorlesen nutzt die Gerätestimme.');
    } else if (upstream.status !== 401 && upstream.status !== 403) {
      console.warn('[tts] Suisse Speech Fehler ' + upstream.status);
    }
    if (upstream.status === 429) {
      const retry = Math.max(5, Math.min(60, Number(upstream.headers.get('retry-after')) || 30));
      return sendApi(res, 429, { error: 'tts_rate_limited' }, req.method, { 'Retry-After': String(retry) });
    }
    if (upstream.status === 400 || upstream.status === 413) return sendApi(res, 502, { error: 'tts_rejected' }, req.method);
    return sendApi(res, 502, { error: 'tts_unavailable' }, req.method);
  }
  const type = upstream.headers.get('content-type') || 'audio/mpeg';
  if (!/^audio\//i.test(type)) return sendApi(res, 502, { error: 'tts_bad_audio' }, req.method);
  let buffer;
  try {
    const chunks=[];
    let size=0;
    for await(const chunk of upstream.body){
      size+=chunk.length;
      if(size>6*1024*1024) throw Error('audio_limit');
      chunks.push(chunk);
    }
    buffer=Buffer.concat(chunks,size);
  } catch (error) {
    return sendApi(res, 502, { error: 'tts_bad_audio' }, req.method);
  }
  if (!buffer.length || buffer.length > 6 * 1024 * 1024) return sendApi(res, 502, { error: 'tts_bad_audio' }, req.method);
  ttsCacheSet(cacheKey, { buffer, type });
  return sendAudio(req, res, buffer, type, 'miss');
}

// Landingpage-Dateien liegen in einem eigenen Ordner und werden beim Start eingelesen.
function landingFiles() {
  const { readdirSync, statSync } = require('node:fs');
  const allowed = new Set(['.html', '.css', '.js', '.webm', '.mp4', '.jpg', '.jpeg', '.png', '.svg', '.webp']);
  const dir = join(__dirname, 'landing');
  const out = [];
  if (!existsSync(dir)) return out;
  const walk = rel => {
    for (const name of readdirSync(join(dir, rel))) {
      const sub = rel ? rel + '/' + name : name;
      const info = statSync(join(dir, sub));
      if (info.isDirectory()) { walk(sub); continue; }
      if (!allowed.has(extname(name).toLowerCase())) continue;
      const data = readFileSync(join(dir, sub));
      out.push(['/landing/' + sub, { data, hash: digest(data), type: types[extname(name).toLowerCase()] }]);
    }
  };
  walk('');
  return out;
}
// Nur öffentliche Dateien laden. Ein Request löst keinen Dateisystemzugriff aus.
function publicFiles() {
  const names = ['index.html','koa-3d.png'];
  if (existsSync(join(__dirname,'pip-app.js'))) {
    names.push('pip.html','pip-modern.html','lernfuchs.html','app.js','games.js','data.js',
      'pip-app.js','styles.css','sw.js','manifest.webmanifest',
      ...['icon-32','icon-192','icon-512','icon-maskable-512','apple-touch-icon'].map(n=>'icons/'+n+'.png'),
      ...['Fredoka-500','Fredoka-700','Bangers-400','Orbitron-700','MedievalSharp-400','Chewy-400'].map(n=>'fonts/'+n+'.woff2'));
  }
  const files = new Map();
  for (const name of names) {
    const data=readFileSync(join(__dirname,name));
    files.set('/'+name,{data,hash:digest(data),type:types[extname(name)]});
  }
  for (const [path,file] of files) {
    if (path==='/sw.js') {
      file.policy="default-src 'none'; script-src 'self'; connect-src 'self'";
      continue;
    }
    if (!path.endsWith('.html') || path==='/landing/index.html') continue;
    const scripts=[],styles=[];
    let html=file.data.toString('utf8').replace(/\r\n?/g,'\n');
    for (const [,tag,body] of html.matchAll(/<(script|style)>([\s\S]*?)<\/\1>/g)) {
      (tag==='script'?scripts:styles).push("'"+digest(body)+"'");
    }
    html=html.replace(/<(script src|link rel="stylesheet" href)="([^"?]+)([^"]*)">/g,(tag,kind,name)=>{
      const asset=files.get('/'+name);
      if (!asset) throw new Error('Fehlende Ressource: '+name);
      if (kind==='script src') scripts.push("'"+asset.hash+"'");
      return tag.slice(0,-1)+' integrity="'+asset.hash+'">';
    });
    file.data=Buffer.from(html);
    file.policy=[
      headers['Content-Security-Policy'], "frame-src 'none'", "script-src-attr 'none'",
      "script-src "+(scripts.join(' ')||"'none'"),
      "style-src 'self' "+styles.join(' '), "style-src-attr 'unsafe-inline'",
      "img-src 'self' data:", "font-src 'self'", "media-src 'self' blob:",
      "connect-src 'self'", "manifest-src 'self'", "worker-src 'self'"
    ].join('; ');
  }
  for (const [path, file] of landingFiles()) files.set(path, file);
  const landingIndex = files.get('/landing/index.html');
  if (landingIndex) {
    // Die Landingpage darf eigene Inline-Skripte und -Stile mit Hash erlauben.
    let html = landingIndex.data.toString('utf8').replace(/\r\n?/g, '\n');
    const scripts = [], styles = [];
    for (const [, tag, body] of html.matchAll(/<(script|style)>([\s\S]*?)<\/\1>/g)) {
      (tag === 'script' ? scripts : styles).push("'" + digest(body) + "'");
    }
    html = html.replace(/<(script src|link rel="stylesheet" href)="([^"?]+)([^"]*)">/g, (tag, kind, name) => {
      const asset = files.get('/' + name);
      if (!asset) throw new Error('Fehlende Ressource: ' + name);
      if (kind === 'script src') scripts.push("'" + asset.hash + "'");
      return tag.slice(0, -1) + ' integrity="' + asset.hash + '">';
    });
    landingIndex.data = Buffer.from(html);
    landingIndex.policy = [
      headers['Content-Security-Policy'], "frame-src 'none'", "script-src-attr 'none'",
      "script-src " + (scripts.join(' ') || "'none'"),
      "style-src 'self' " + styles.join(' '), "style-src-attr 'unsafe-inline'",
      "img-src 'self' data:", "font-src 'self'", "media-src 'self' blob:",
      "connect-src 'self'", "manifest-src 'self'", "worker-src 'self'"
    ].join('; ');
    files.set('/', landingIndex);
  }
  files.set('/app', files.get('/index.html'));
  return files;
}
function createServer(options={}) {
  const files=publicFiles();
  const guard = require('./guard.cjs')(files);
  const profiles=require('./profiles.cjs')({
    headers, sameOrigin, clientIp, readJsonBody,
    directory: options.directory ?? process.env.RAILWAY_VOLUME_MOUNT_PATH,
    // Only this deployment can use the owner's single-use activation code.
    setupHost: options.setupHash ? null : 'kinderappgp4.up.railway.app',
    setupHash: options.setupHash ?? (process.env.RAILWAY_VOLUME_MOUNT_PATH
      ? '3c2e5060268d020dba3bdf66415c2943816a21c77343c8bb5b2611983d8437cd' : ''),
    password: options.password ?? process.env.LERNFUCHS_ADMIN_PASSWORD
  });
  const server=http.createServer({
    maxHeaderSize:16384, headersTimeout:10000, requestTimeout:15000,
    keepAliveTimeout:5000, connectionsCheckingInterval:3000
  },(req,res)=>{
    const reject=(status,extra={})=>{
      res.writeHead(status,{...headers,...extra,'Cache-Control':'no-store','Content-Length':0});
      res.end();
    };
    if(!guard.accept(req,res,reject,clientIp(req))) return;
    if(req.url.length>2048) return reject(414);
    const pathname=req.url.split('?',1)[0];
    if(pathname==='/admin' || pathname==='/admin/' || pathname.startsWith('/api/admin/') ||
       pathname==='/api/profiles' || pathname==='/api/profiles/revoke'){
      return profiles.handle(req,res,pathname).catch(error=>{
        if(res.headersSent) return res.destroy();
        reject([400,413].includes(error.status)?error.status:503);
      });
    }
    if(pathname==='/api/tts/status'){
      if(req.method!=='GET' && req.method!=='HEAD') return reject(405,{Allow:'GET, HEAD'});
      if(req.headers['transfer-encoding'] || Number(req.headers['content-length']||0)!==0)
        return reject(400,{Connection:'close'});
      return handleTtsStatus(req,res);
    }
    if(pathname==='/api/tts'){
      if(req.method!=='POST') return reject(405,{Allow:'POST'});
      if(!sameOrigin(req)) return reject(403);
      if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||'')) return reject(415);
      if(Number(req.headers['content-length'])>TTS_BODY_LIMIT) return reject(413,{Connection:'close'});
      return guard.voice(req,res,reject,handleTts);
    }
    if(req.method!=='GET' && req.method!=='HEAD') return reject(405,{Allow:'GET, HEAD'});
    if(req.headers['transfer-encoding'] || Number(req.headers['content-length']||0)!==0)
      return reject(400,{Connection:'close'});
    if(pathname==='/app/' || pathname==='/app/index.html' || pathname==='/landing' || pathname==='/landing/'){
      const target = pathname.startsWith('/landing') ? '/' : '/app';
      res.writeHead(302,{...headers,Location:target,'Cache-Control':'no-store','Content-Length':0});
      return res.end();
    }
    const file=files.get(pathname);
    if(!file) return reject(404);
    const out={...headers,'Content-Type':file.type,'Content-Length':file.data.length};
    if(file.policy) out['Content-Security-Policy']=file.policy;
    guard.send(req,res,out,file);
  });
  server.once("close", profiles.close);
  server.maxRequestsPerSocket=100;
  server.maxConnections=512;
  return server;
}
if(require.main===module){
  const server=createServer();
  server.listen(Number(process.env.PORT||3000),'0.0.0.0');
  process.on('SIGTERM',()=>server.close());
}
module.exports={createServer};
