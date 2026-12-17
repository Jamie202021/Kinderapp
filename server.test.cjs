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
  assert.equal(hashes.length,html.includes('pip-app.js')?5:0);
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
