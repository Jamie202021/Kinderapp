'use strict';
const { gzipSync } = require('node:zlib');
const { createHash } = require('node:crypto');

module.exports = function guard(files) {
  const clients=new Map();
  const warnings=new Map();
  let voices=0;
  for(const file of new Set(files.values())){
    file.tag='W/"'+createHash('sha256').update(file.data).digest('hex')+'"';
    if(file.data.length>1024 && /^(text|application)\//.test(file.type))
      file.gzip=gzipSync(file.data);
  }

  function warn(reason){
    const now=Date.now();
    if(now-(warnings.get(reason)||0)<60000) return;
    warnings.set(reason,now);
    console.warn(JSON.stringify({event:'lernportal',reason,time:new Date(now).toISOString()}));
  }

  function allow(key,rate,burst){
    const now=Date.now();
    if(!clients.has(key) && clients.size>=4096) {
      for(const [id,c] of clients) if(now-c.at>60000) clients.delete(id);
      if(clients.size>=4096) key='shared';
    }
    const c=clients.get(key)||{tokens:burst,at:now};
    c.tokens=Math.min(burst,c.tokens+Math.max(0,now-c.at)*rate/1000);
    c.at=now;
    clients.set(key,c);
    if(c.tokens<1) return false;
    c.tokens--;
    return true;
  }

  return {
    accept(req,res,reject,ip){
      res.once('finish',()=>{
        if(res.statusCode>=500 && res.statusCode!==503) warn('server-error');
        if(res.statusCode===429) warn('request-limit');
        if([400,403,404,405,413,414,415].includes(res.statusCode) && !allow('errors',2,25))
          warn('frequent-rejections');
      });
      if(!allow('total',350,750)||!allow('ip:'+ip,18,160)){
        reject(429,{'Retry-After':'2',Connection:'close'});
        return false;
      }
      return true;
    },
    async voice(req,res,reject,handle){
      if(voices>=6 || !allow('voice',3,18)) return reject(429,{'Retry-After':'5'});
      voices++;
      try {await handle(req,res);}
      catch {if(!res.headersSent) reject(502); else res.destroy();}
      finally {voices--;}
    },
    send(req,res,out,file){
      out.ETag=file.tag;
      if(file.gzip) out.Vary='Accept-Encoding';
      if(req.headers['if-none-match']===file.tag){
        delete out['Content-Length'];
        res.writeHead(304,out);
        return res.end();
      }
      const gzip=file.gzip && /(?:^|,)\s*gzip\s*(?:,|$)/i.test(req.headers['accept-encoding']||'');
      const body=gzip?file.gzip:file.data;
      if(gzip) out['Content-Encoding']='gzip';
      out['Content-Length']=body.length;
      res.writeHead(200,out);
      res.end(req.method==='HEAD'?undefined:body);
    }
  };
};
