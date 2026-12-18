'use strict';
const http = require('node:http');
const { readFileSync, existsSync } = require('node:fs');
const { join, extname } = require('node:path');
const { createHash } = require('node:crypto');

const types = {
  '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.webmanifest':'application/manifest+json',
  '.png':'image/png'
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

// Nur öffentliche Dateien laden. Ein Request löst keinen Dateisystemzugriff aus.
function publicFiles() {
  const names = ['index.html','koa-3d.png'];
  if (existsSync(join(__dirname,'pip-app.js'))) {
    names.push('pip.html','pip-modern.html','lernfuchs.html','app.js','games.js','data.js',
      'pip-app.js','styles.css','sw.js','manifest.webmanifest',
      ...['icon-32','icon-192','icon-512','icon-maskable-512','apple-touch-icon'].map(n=>'icons/'+n+'.png'));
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
    if (!path.endsWith('.html')) continue;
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
  files.set('/',files.get('/index.html'));
  return files;
}
function createServer() {
  const files=publicFiles();
  const guard=require('./guard.cjs')(files);
  const server=http.createServer({
    maxHeaderSize:16384, headersTimeout:10000, requestTimeout:15000,
    keepAliveTimeout:5000, connectionsCheckingInterval:3000
  },(req,res)=>{
    const reject=(status,extra={})=>{
      res.writeHead(status,{...headers,...extra,'Cache-Control':'no-store','Content-Length':0});
      res.end();
    };
    const ip=req.headers['x-real-ip'];
    const client=process.env.RAILWAY_ENVIRONMENT_ID && require('node:net').isIP(ip||'') ? ip : req.socket.remoteAddress;
    if(!guard.accept(req,res,reject,client)) return;
    if(req.method!=='GET' && req.method!=='HEAD') return reject(405,{Allow:'GET, HEAD'});
    if(req.url.length>2048) return reject(414);
    if(req.headers['transfer-encoding'] || Number(req.headers['content-length']||0)!==0)
      return reject(400,{Connection:'close'});
    const file=files.get(req.url.split('?',1)[0]);
    if(!file) return reject(404);
    const out={...headers,'Content-Type':file.type,'Content-Length':file.data.length};
    if(file.policy) out['Content-Security-Policy']=file.policy;
    guard.send(req,res,out,file);
  });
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
