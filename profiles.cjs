'use strict';
const { randomBytes, createHash, timingSafeEqual, scryptSync, scrypt } = require('node:crypto');
const { promisify } = require('node:util');
const { join } = require('node:path');
const page = require('./profile-page.cjs');
const hash = value => createHash('sha256').update(value).digest('hex');
const retention = 30 * 86400000;
const lifetime = 600000;
const avatarSet = Array.from('🦊🐼🦁🐯🐰🐸🐨🐙🦄🚀🌈⭐🐶🐱🐧🦕🌸⚽🎨🧸');
const bands = ['2–4','5–6','7–8','9–14'];
const derive = promisify(scrypt);
const params = {N:131072, r:8, p:1, maxmem:192*1024*1024};

module.exports = function profiles({headers, sameOrigin, readJsonBody, clientIp, directory, setupHash, setupHost, password}) {
  if(password) setupHash = null;
  let salt = randomBytes(16);
  let verifier = password && password.length >= 16 && password.length <= 256
    ? scryptSync(password,salt,32,params) : null;
  password = undefined;
  const sessions = new Map(), limits = new Map();
  let db, computing = false;
  function purge() {
    const now = Date.now();
    for (const [key,expires] of sessions) if(expires<=now) sessions.delete(key);
    for (const [key,bucket] of limits) if(bucket.end<=now) limits.delete(key);
    if(db) db.prepare('DELETE FROM profiles WHERE created <= ?').run(now-retention);
  }
  if(directory) {
    try {
      const {DatabaseSync}=require('node:sqlite');
      db=new DatabaseSync(join(directory,'lernfuchs.sqlite'));
      db.exec('PRAGMA secure_delete=ON; PRAGMA busy_timeout=2000; CREATE TABLE IF NOT EXISTS profiles (id TEXT PRIMARY KEY, avatar TEXT NOT NULL, band TEXT NOT NULL, consent INTEGER NOT NULL CHECK(consent=1), created INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS profiles_created ON profiles(created)');
      db.exec(`PRAGMA foreign_keys=ON;
        CREATE TABLE IF NOT EXISTS admin_login(singleton INTEGER PRIMARY KEY CHECK(singleton=1),salt BLOB NOT NULL,verifier BLOB NOT NULL);
        CREATE TABLE IF NOT EXISTS details(id TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,parent TEXT NOT NULL,child TEXT NOT NULL,age INTEGER NOT NULL);`);
      if(!verifier) {
        const saved=db.prepare('SELECT salt,verifier FROM admin_login WHERE singleton=1').get();
        if(saved) ({salt,verifier}=saved);
      }
      purge();
      console.info("Lernfuchs: Profildatenbank bereit.");
    } catch {
      db?.close(); db=null;
      console.error('Lernfuchs: Profildatenbank nicht verfügbar.');
    }
  }
  const timer=setInterval(()=>{try {purge()} catch {console.error('Lernfuchs: Aufbewahrungsfrist prüfen.')}},60000);
  timer.unref();
  function allowed(key,n,period) {
    const now=Date.now();
    let item=limits.get(key);
    if(!item || item.end<=now) {
      if(limits.size>=4096) return false;
      item={end:now+period,count:0}; limits.set(key,item);
    }
    return ++item.count<=n;
  }
  async function handle(req,res,path) {
    const send=(status,info,extra={})=>{
      const data=JSON.stringify(info);
      res.writeHead(status,{...headers,'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...extra});
      res.end(data);
    };
    const cookie='__Host-lfadmin';
    const session=hash((req.headers.cookie||'').match(/(?:^|;\s*)__Host-lfadmin=([a-f0-9]{64})(?:;|$)/)?.[1]||'');
    const expires=sessions.get(session)||0;
    const canSetup=Boolean(db && setupHash && !verifier && (!setupHost || req.headers.host===setupHost));
    const signedIn=expires>Date.now();
    const setCookie=(token,seconds)=>({'Set-Cookie':cookie+'='+token+'; Max-Age='+seconds+'; Secure; HttpOnly; SameSite=Strict; Path=/'});
    if(path==='/admin' || path==='/admin/') {
      if(!['GET','HEAD'].includes(req.method)) return send(405,{});
      const nonce=randomBytes(18).toString('base64');
      const ready=!!(verifier&&db);
      const html=page(nonce,ready,signedIn,expires,Boolean(db),canSetup);
      res.writeHead(200,{...headers,'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store',
        'X-Robots-Tag':'noindex, nofollow','Content-Security-Policy':headers['Content-Security-Policy']+
        "; connect-src 'self'; script-src 'nonce-"+nonce+"'; style-src 'nonce-"+nonce+"'"});
      return res.end(req.method==='HEAD'?undefined:html);
    }
    if(path==='/api/admin/profiles' && req.method==='GET') {
      if(!signedIn || !db) return send(401,{});
      const records=db.prepare('SELECT substr(id,1,12) AS code,avatar,band,created,parent,child,age FROM profiles LEFT JOIN details USING(id) WHERE created>? ORDER BY created DESC').all(Date.now()-retention)
        .map(({parent,child,age,...p})=>parent===null?p:{...p,parent,child,age});
      return send(200,{records});
    }
    if(req.method!=='POST') return send(405,{});
    if(!sameOrigin(req)) return send(403,{});
    if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||'')) return send(415,{});
    if(Number(req.headers['content-length'])>2048) return send(413,{});
    const body=await readJsonBody(req);
    if(!body || Array.isArray(body) || typeof body!=='object') return send(400,{});
    if(path==='/api/admin/logout'){
      sessions.delete(session);
      return send(200,{},setCookie('',0));
    }
    if(!db) return send(503,{});
    const ip=clientIp(req);
    if(path==='/api/admin/delete'){
      if(!(sessions.get(session)>Date.now())) return send(401,{});
      if(typeof body.code!=='string'||!/^[a-f0-9]{12}$/.test(body.code)||!Number.isSafeInteger(body.created)) return send(400,{});
      const result=db.prepare('DELETE FROM profiles WHERE id=(SELECT min(id) FROM profiles WHERE substr(id,1,12)=? AND created=? HAVING count(*)=1)').run(body.code,body.created);
      return send(result.changes===1?200:404,{});
    }
    if(path==='/api/admin/setup'){
      if(!canSetup || verifier) return send(403,{});
      if(computing || !allowed('setup:'+ip,6,300000)||!allowed('setup',40,60000)) return send(429,{});
      if(typeof body.code!=='string'||!timingSafeEqual(Buffer.from(hash(body.code)),Buffer.from(setupHash))) return send(403,{});
      if(typeof body.password!=='string'||body.password.trim().length<16||body.password.length>256) return send(400,{});
      computing=true;
      try {
        const key=await derive(body.password,salt,32,params);
        if(!db.prepare('INSERT OR IGNORE INTO admin_login VALUES (1,?,?)').run(salt,key).changes) return send(409,{});
        verifier=key;
        return send(201,{});
      } finally {computing=false;}
    }
    if(path==='/api/admin/login'){
      if(!verifier) return send(503,{});
      if(computing || !allowed('auth:'+ip,6,300000) || !allowed('auth',35,60000)) return send(429,{});
      if(typeof body.password!=='string' || body.password.length>256) return send(401,{});
      computing=true;
      try {
        const key=await derive(body.password,salt,32,params);
        if(!timingSafeEqual(key,verifier) || body.user!=='Admin') return send(401,{});
        sessions.delete(session);
        if(sessions.size>=64) sessions.delete(sessions.keys().next().value);
        const token=randomBytes(32).toString('hex');
        sessions.set(hash(token),Date.now()+lifetime);
        return send(200,{},setCookie(token,lifetime/1000));
      } finally {computing=false;}
    }
    if(typeof body.key!=='string'||!/^[a-f0-9]{64}$/.test(body.key)) return send(400,{});
    const id=hash(body.key);
    if(path==='/api/profiles/revoke'){
      db.prepare('DELETE FROM profiles WHERE id=?').run(id);
      return send(200,{});
    }
    if(path!=='/api/profiles') return send(404,{});
    const info=body.identity;
    if(info!==undefined) {
      const valid=(v,max)=>typeof v==='string' && v.trim().length>0 && v.length<=max && !/[\x00-\x1f\x7f]/.test(v);
      if(!info || info.consent!==true || Object.keys(info).length!==4 || !valid(info.parent,24) || !valid(info.child,20) ||
        !Number.isInteger(info.age) || info.age<2 || info.age>14 ||
        bands[info.age<=4?0:info.age<=6?1:info.age<=8?2:3]!==body.band) return send(400,{});
    }
    if(body.consent!==true || Object.keys(body).length!==(info?5:4) ||
      !avatarSet.includes(body.avatar) || !bands.includes(body.band)) return send(400,{});
    if(!allowed('new:'+ip,24,3600000)||!allowed('new',100,60000)) return send(429,{});
    if(db.prepare('SELECT count(*) AS n FROM profiles').get().n>=5000) return send(503,{});
    db.exec('BEGIN IMMEDIATE');
    try {
      const inserted=db.prepare('INSERT OR IGNORE INTO profiles VALUES (?,?,?,1,?)').run(id,body.avatar,body.band,Date.now());
      if(inserted.changes && info) db.prepare('INSERT INTO details VALUES (?,?,?,?)').run(id,info.parent,info.child,info.age);
      db.exec('COMMIT');
    } catch(error) { db.exec('ROLLBACK'); throw error; }
    const {created}=db.prepare('SELECT created FROM profiles WHERE id=?').get(id);
    return send(201,{code:id.slice(0,12),expires:created+retention});
  }
  return {
    handle, close(){clearInterval(timer);db?.close();sessions.clear();}
  };
};
