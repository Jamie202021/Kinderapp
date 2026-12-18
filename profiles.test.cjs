'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {randomBytes}=require('node:crypto');
const {mkdtempSync,unlinkSync,rmdirSync}=require('node:fs');
const {join}=require('node:path');
const {tmpdir}=require('node:os');
const {createServer}=require('./server.cjs');
const password=randomBytes(24).toString('hex');

async function start(t,opts){
  const server=createServer(opts);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  const close=()=>new Promise(resolve=>server.close(resolve));
  t.after(async()=>{if(server.listening) await close()});
  const post=(path,body,cookie='')=>fetch(origin+path,{method:'POST',
    headers:{origin,cookie,'content-type':'application/json'},body:JSON.stringify(body)});
  const get=(path,cookie='')=>fetch(origin+path,{headers:{cookie}});
  return {close,post,get};
}

test('Ohne Speicher und Passwort bleibt die Lernwelt lokal nutzbar',async t=>{
  const {post,get}=await start(t,{directory:'',password:''});
  assert.equal((await get('/')).status,200);
  assert.equal((await post('/api/admin/login',{user:'Admin',password})).status,503);
  assert.equal((await get('/api/admin/profiles')).status,401);
  assert.equal((await post('/api/profiles',{})).status,503);
});

test('Freigabe, dauerhafte Speicherung, Admin-Sitzung, Widerruf und Ablauf',async t=>{
  const directory=mkdtempSync(join(tmpdir(),'lf-test-'));
  const file=join(directory,'lernfuchs.sqlite');
  t.after(()=>{unlinkSync(file);rmdirSync(directory)});
  const p={key:randomBytes(32).toString('hex'),consent:true,avatar:'🦊',band:'5–6'};
  const path='/api/profiles',list='/api/admin/profiles',login='/api/admin/login';
  const first=await start(t,{directory,password});
  assert.equal((await first.post(path,{...p,consent:false})).status,400);
  assert.equal((await first.post(path,{...p,name:'Demo'})).status,400);
  const receipt=await first.post(path,p);
  assert.equal(receipt.status,201);
  const {code}=await receipt.json();
  await first.post(path,p);
  await first.close();
  const {post,get,close}=await start(t,{directory,password});
  assert.equal((await get(list)).status,401);
  assert.equal((await post(login,{user:'Admin',password:'invalid'})).status,401);
  const auth=await post(login,{user:'Admin',password});
  assert.equal(auth.status,200);
  const raw=auth.headers.get('set-cookie');
  assert.match(raw,/Secure; HttpOnly; SameSite=Strict/);
  const cookie=raw.split(';')[0];
  const response=await get(list,cookie);
  assert.equal(response.headers.get('cache-control'),'no-store');
  const {records}=await response.json();
  assert.equal(records.length,1);
  assert.equal(records[0].code,code);
  assert.deepEqual(Object.keys(records[0]).sort(),['avatar','band','code','created']);
  assert.match(await (await get('/admin',cookie)).text(),/Freigegebene Profile/);
  await post(path+'/revoke',{key:p.key});
  assert.deepEqual(await (await get(list,cookie)).json(),{records:[]});
  await post('/api/admin/logout',{},cookie);
  assert.equal((await get(list,cookie)).status,401);
  await post(path,p);
  await close();
  const {DatabaseSync}=require('node:sqlite');
  const db=new DatabaseSync(file);
  db.exec('UPDATE profiles SET created=1');
  db.close();
  const next=await start(t,{directory,password});
  await next.close();
  const check=new DatabaseSync(file);
  assert.equal(check.prepare('SELECT count(*) AS n FROM profiles').get().n,0);
  check.close();
});

test('Einrichtung ist einmalig, Freigaben und Löschung sind getrennt geschützt',async t=>{
  const directory=mkdtempSync(join(tmpdir(),'lf-admin-'));
  t.after(()=>{unlinkSync(join(directory,'lernfuchs.sqlite'));rmdirSync(directory)});
  const code=randomBytes(32).toString('hex');
  const setupHash=require('node:crypto').createHash('sha256').update(code).digest('hex');
  const options={directory,password:'',setupHash};
  const first=await start(t,options);
  const setup='/api/admin/setup';
  assert.equal((await first.post(setup,{code:'bad',password})).status,403);
  assert.equal((await first.post(setup,{code,password:'short'})).status,400);
  assert.equal((await first.post(setup,{code,password})).status,201);
  await first.close();
  const {get,post,close}=await start(t,options);
  assert.equal((await post(setup,{code,password})).status,403);
  const auth=await post('/api/admin/login',{user:'Admin',password});
  const cookie=auth.headers.get('set-cookie').split(';')[0];
  const identity={consent:true,parent:'Test',child:'Beispiel',age:6};
  const data={key:randomBytes(32).toString('hex'),consent:true,avatar:'🦊',band:'5–6'};
  for(const value of [{consent:false},{age:7},{birthdate:'invalid'}])
    assert.equal((await post('/api/profiles',{...data,identity:{...identity,...value}})).status,400);
  assert.equal((await post('/api/profiles',{...data,identity})).status,201);
  const list=async()=> (await (await get('/api/admin/profiles',cookie)).json()).records;
  const [p]=await list();
  assert.equal(p.child,identity.child);
  const del='/api/admin/delete';
  assert.equal((await post(del,p)).status,401);
  assert.equal((await post(del,{...p,created:1},cookie)).status,404);
  assert.equal((await post(del,p,cookie)).status,200);
  assert.deepEqual(await list(),[]);
  await close();
  const db=new (require('node:sqlite').DatabaseSync)(join(directory,'lernfuchs.sqlite'));
  assert.equal(db.prepare('SELECT count(*) AS n FROM details').get().n,0);
  db.close();
});
