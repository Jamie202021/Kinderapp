'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {createServer}=require('./server.cjs');

test('Die Startseite liefert die Schutzregeln und korrekte Integritätswerte',async t=>{
  const server=createServer();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const home='http://127.0.0.1:'+server.address().port+'/';
  const response=await fetch(home);
  assert.equal(response.status,200);
  const csp=response.headers.get('content-security-policy');
  for(const directive of ["frame-ancestors 'none'","object-src 'none'","base-uri 'none'","script-src-attr 'none'"]){
    assert.ok(csp.includes(directive));
  }
  assert.equal(response.headers.get('x-content-type-options'),'nosniff');
  assert.equal(response.headers.get('referrer-policy'),'no-referrer');
  assert.ok(response.headers.get('permissions-policy').includes('camera=()'));
  const html=await response.text();
  const hashes=[...html.matchAll(/(?:src|href)="([^"]+)" integrity="(sha384-[^"]+)"/g)];
  assert.ok(hashes.length>0,'Startseite verweist auf geprüfte Dateien');
  for(const [,src,hash] of hashes){
    const page=await fetch(new URL(src,home));
    assert.equal(page.status,200);
    assert.equal(hash,'sha384-'+createHash('sha384').update(Buffer.from(await page.arrayBuffer())).digest('base64'));
  }
  for(const path of ['server.cjs','package.json','security.test.cjs']){
    assert.equal((await fetch(home+path,{method:'HEAD'})).status,404);
  }
  assert.equal((await fetch(home,{method:'POST'})).status,405);
});

test('Komprimierte Dateien, Cache und unveränderte Schutzregeln',async t=>{
  const server=createServer();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const url='http://127.0.0.1:'+server.address().port+'/';
  const compressed=await fetch(url,{headers:{'Accept-Encoding':'gzip'}});
  assert.equal(compressed.headers.get('content-encoding'),'gzip');
  const plain=await fetch(url,{headers:{'Accept-Encoding':'identity'}});
  assert.equal(await plain.text(),await compressed.text());
  const cached=await fetch(url,{headers:{'If-None-Match':plain.headers.get('etag')}});
  assert.equal(cached.status,304);
  assert.equal(cached.headers.get('content-security-policy'),plain.headers.get('content-security-policy'));
  if(require('node:fs').existsSync(__dirname+'/pip-app.js')){
    const denied=await fetch(url+'api/tts',{method:'POST',headers:{Origin:'https://example.invalid'}});
    assert.equal(denied.status,403);
    const invalid=await fetch(url+'api/tts',{method:'POST',headers:{Origin:new URL(url).origin}});
    assert.equal(invalid.status,415);
  }
});
test('Begrenzung greift und trennt unterschiedliche Clients',()=>{
  const guard=require('./guard.cjs')(new Map());
  const res={once(){}};
  let rejected=0;
  const reject=code=>{assert.equal(code,429);rejected++;};
  for(let i=0;i<180;i++) guard.accept({},res,reject,'a');
  assert.ok(rejected>0);
  assert.equal(guard.accept({},res,reject,'b'),true);
});
