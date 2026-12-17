// Benötigt Node.js und Playwright. Ausführen mit node --test pip.security.test.cjs
const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {pathToFileURL} = require('node:url');
const {createHash} = require('node:crypto');
const {chromium} = require('playwright');

const file = join(__dirname, 'pip.html');
const url = pathToFileURL(file).href;
const storageKey = 'lernfuchs-classic-v1';
let browser;

before(async () => {
  browser = await chromium.launch(process.platform === 'win32' ? {channel:'msedge'} : {});
});
after(async () => { await browser?.close(); });

test('Browserregeln erlauben nur die vorgesehenen Skripte, Stile und lokalen Bilder', () => {
  const html = readFileSync(file, 'utf8').replace(/\r\n?/g, '\n');
  const policy = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  const directives = policy.split(';').map(part => part.trim());
  for (const name of ['default-src','base-uri','form-action','object-src','connect-src']) {
    assert.ok(directives.includes(name+" 'none'"), name);
  }
  assert.ok(directives.includes("img-src 'self'"));
  assert.ok(directives.includes("media-src blob:"));
  for (const tag of ['script','style']) {
    const body = html.split('<'+tag+'>')[1].split('</'+tag+'>')[0];
    const hash = createHash('sha256').update(body).digest('base64');
    const rule = directives.find(item => item.startsWith(tag+'-src '));
    assert.equal(rule, tag+"-src 'sha256-"+hash+"'");
  }
});

async function openApp(t, saved) {
  const context = await browser.newContext();
  t.after(() => context.close());
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type()==='error') errors.push(message.text());
  });
  const requests = [];
  page.on('request', request => requests.push(request.url()));
  await page.goto(url);
  if (saved!==undefined) {
    await page.evaluate(([key,value]) => localStorage.setItem(key,value), [storageKey,saved]);
    await page.reload();
  }
  assert.equal(await page.locator('.world').count(),12);
  t.after(() => {
    assert.deepEqual(errors,[]);
    const allowed = [url,new URL('koa-3d.png',url).href];
    assert.ok(requests.every(request => allowed.includes(request)));
  });
  return page;
}

test('Alte Fortschritte bleiben erhalten, unvollständige Felder erhalten Standardwerte', async t => {
  const page = await openApp(t, JSON.stringify({
    stars:7, played:[0], likes:[0,0,999], best:{0:90,1:120}, chapter:99, errors:[null]
  }));
  const data = await page.evaluate(key => JSON.parse(localStorage.getItem(key)),storageKey);
  assert.equal(data.stars,7);
  assert.deepEqual(data.likes,[0]);
  assert.deepEqual(data.best,{0:90});
  assert.equal(data.chapter,0);
  assert.deepEqual(data.trails,['0-0']);
  assert.deepEqual(data.errors,[]);
});

test('Nicht lesbare Spielstände werden beim Start nicht überschrieben', async t => {
  const saved = '{"stars":';
  const page = await openApp(t,saved);
  assert.ok(await page.locator('#storageNotice').isVisible());
  assert.equal(await page.evaluate(key => localStorage.getItem(key),storageKey),saved);
});

test('Eine unvollständige Runde wird ohne Verlust fertiger Schritte neu begonnen', async t => {
  const page = await openApp(t,JSON.stringify({
    climbs:{'0-0':{cleared:1,points:8,attempt:{round:[],pending:[]}}}
  }));
  await page.locator('.world').first().click();
  assert.equal(await page.locator('.stone.passed').count(),1);
  assert.equal(await page.locator('.stone.locked:disabled').count(),23);
  await page.click('.go');
  assert.match(await page.innerText('#score'),/^0 \/ 10/);
});

test('Zehn Antworten und acht richtige sind erforderlich, auch nach dem Neuladen', async t => {
  const page = await openApp(t);
  await page.locator('.world').first().click();
  assert.equal(await page.locator('.stone.locked:disabled').count(),24);
  await page.click('.go');
  async function answer(correct) {
    const expected = await page.evaluate(() => String(round[position].answer));
    if(await page.locator('#module input').count()){
      await page.fill('#module input',correct?expected:'Anderes Wort');
      await page.click('#module .primary');
      return;
    }
    const options = page.locator('#choices button');
    const labels = await options.allTextContents();
    await options.nth(labels.findIndex(label => (label===expected)===correct)).click();
  }
  for (let i=0; i<10; i++) {
    await answer(i<7);
    await page.click('#actions .primary');
  }
  const missed = await page.innerText('#prompt');
  await page.reload();
  await page.click('.resume');
  assert.ok(await page.locator('#play').isHidden());
  await page.click('.go');
  assert.equal(await page.innerText('#prompt'),missed);
  assert.match(await page.innerText('#score'),/^7 \/ 10/);
  await answer(true);
  await page.click('#actions .primary');
  assert.equal(await page.locator('.stone.passed').count(),1);
  await page.click('.go');
  for (let i=0; i<8; i++) {
    await answer(true);
    await page.click('#actions .primary');
  }
  await page.click('#back');
  assert.equal(await page.locator('.stone.passed').count(),1);
  await page.click('.go');
  for (let i=0; i<2; i++) {
    await answer(false);
    await page.click('#actions .primary');
  }
  assert.equal(await page.locator('.stone.passed').count(),2);
  await page.locator('.stone.passed').first().click();
  for(let i=0;i<10;i++){
    await answer(true);
    await page.click('#actions .primary');
  }
  await page.click('[data-page=arcade]');
  assert.equal(await page.innerText('.arcade .coinCount'),'8');
});

test('Der klassische Pfad übernimmt Fortschritt und erhält den neueren Spielstand', async t=>{
  const page=await openApp(t);
  const original=JSON.stringify({stars:25,coins:12,climbs:{'0-0':{cleared:7,points:62}}});
  await page.evaluate(([key,data])=>{
    localStorage.removeItem(key);
    localStorage.setItem('lernfuchs-v1',data);
  },[storageKey,original]);
  await page.reload();
  assert.equal(await page.innerText('#stars'),'25');
  await page.locator('.world').first().click();
  assert.equal(await page.locator('.stone').count(),25);
  assert.equal(await page.locator('.stone.passed').count(),7);
  assert.equal(await page.locator('.ready').count(),1);
  assert.equal(await page.evaluate(()=>localStorage.getItem('lernfuchs-v1')),original);
});

test('Nur die ausgewählte Welt zeigt den abwärts laufenden Pfad im Dokument', async t=>{
  const page=await openApp(t);
  assert.equal(await page.locator('.pathFlow').count(),0);
  for(const width of [320,375,1024]){
    await page.setViewportSize({width,height:680});
    await page.locator('.world').first().click();
    const positions=await page.locator('.stone').evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().top));
    assert.ok(positions.every((y,i)=>!i||y>positions[i-1]));
    await page.evaluate(()=>window.scrollBy(0,320));
    assert.equal(await page.evaluate(()=>window.scrollY),320);
    assert.equal(Math.round(positions[0]-(await page.locator('.ready').boundingBox()).y),320);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.click('.worldMenu');
  }
});

test('Spiele kosten eine Münze erst beim Start, Pausen sind kostenlos',async t=>{
  const page=await openApp(t);
  await page.click('[data-page=arcade]');
  const cards=page.locator('.shelves button');
  assert.equal(await cards.count(),4);
  await cards.first().click();
  assert.equal(await page.innerText('#catchBalance .coinCount'),'4');
  for(let i=0;i<3;i++){
    await page.click('#catchToggle');
    assert.equal(await page.innerText('#catchBalance .coinCount'),'3');
  }
  await page.click('#exitCatch');
  for(let i=1;i<4;i++){
    await cards.nth(i).click();
    await page.click('.mini .primary');
    assert.ok(await page.locator('.board button').count()>0);
    assert.equal(await page.innerText('.mini .coinCount'),String(3-i));
    await page.click('[data-page=arcade]');
  }
  await page.reload();
  await page.click('[data-page=arcade]');
  assert.equal(await page.innerText('.arcade .coinCount'),'0');
  await cards.nth(1).click();
  await page.click('.mini .primary');
  assert.ok(await page.locator('.ready').isVisible());
});

test('Alle drei Pfade führen abwärts und springen zum aktuellen Schritt zurück', async t=>{
  const page=await openApp(t);
  await page.setViewportSize({width:375,height:750});
  for(const [leg,size] of [25,35,50].entries()){
    await page.evaluate(leg=>{
      progress.trails=stations(0).filter(stop=>stop.leg<leg).map(stop=>stop.key);
      selectChapter(0);
    },leg);
    const rows=await page.locator('.stone').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect()));
    assert.equal(rows.length,size);
    assert.ok(rows.every((r,i)=>r.left>=0&&r.right<=375&&(!i||r.top>rows[i-1].top)));
    assert.ok((await page.locator('.summit').boundingBox()).y>rows.at(-1).top);
    await page.locator('.summit').scrollIntoViewIfNeeded();
    await page.click('.jumpStep');
    const active=await page.locator('.ready').boundingBox();
    assert.ok(active.y>0&&active.y<400);
  }
});

test('Auf breiten Bildschirmen bleiben Tagesziel und Rücksprung neben dem Pfad',async t=>{
  const page=await openApp(t);
  await page.setViewportSize({width:1360,height:820});
  await page.locator('.world').first().click();
  assert.ok(await page.locator('.scenery.bridge').count()>0);
  assert.equal(await page.locator('.scenery.lift').count(),0);
  await page.evaluate(()=>window.scrollTo(0,1650));
  await page.waitForSelector('.rail .returnStep:visible');
  const side=await page.locator('.rail').boundingBox();
  const path=await page.locator('.pathFlow').boundingBox();
  assert.ok(side.x>=path.x+path.width && side.y>=0 && side.y+side.height<=820);
  await page.click('.rail .returnStep');
  const active=await page.locator('.ready').boundingBox();
  assert.ok(active.y>0 && active.y<410);
  await page.click('.rail .coinLink');
  assert.equal(await page.locator('.shelves article').count(),4);
});

test('Modulwechsel, ganze Wörter, Gegenprobe und gemischte Runden',async t=>{
  const page=await openApp(t);
  await page.setViewportSize({width:360,height:740});
  await page.locator('.world').first().click();
  assert.equal(await page.locator('.stone[data-kind="mic"]').count(),1);
  assert.equal(await page.locator('.stone[data-kind]').evaluateAll(nodes=>new Set(nodes.map(b=>b.dataset.kind)).size),8);
  async function begin(step){
    await page.evaluate(step=>{
      progress.climbs['0-0']={cleared:step,points:step*8};
      selectChapter(0);
    },step);
    await page.click('.go');
  }
  await begin(2);
  if(await page.locator('#module button').count()){
    await page.getByText('Text zeigen',{exact:true}).click();
    assert.ok(await page.locator('#prompt').isVisible());
  }
  await begin(3);
  assert.ok(await page.locator('#module small').isVisible());
  assert.equal(await page.locator('#module audio:visible').count(),0);
  await begin(4);
  const verdict=await page.evaluate(()=>round[0].options[0]===round[0].answer);
  await page.locator('#module button').nth(verdict?0:1).click();
  assert.match(await page.innerText('#score'),/^1 \/ 10/);
  await begin(5);
  const keys=page.locator('.wordBank button');
  const labels=await keys.allTextContents();
  assert.ok(labels.length===3&&labels.every(word=>word.length>1));
  const expected=await page.evaluate(()=>round[0].answer);
  await keys.nth(labels.findIndex(word=>word!==expected)).click();
  await keys.nth(labels.indexOf(expected)).click();
  await page.click('#module .primary');
  await page.click('#actions .primary');
  await page.reload();
  await page.click('.resume');
  await page.click('.go');
  assert.match(await page.innerText('#score'),/^1 \/ 10/);
  assert.equal(await page.locator('.wordBank button').count(),3);
  await begin(6);
  await page.click('#actions .primary');
  assert.equal(await page.innerText('#prompt'),'❓');
  await begin(7);
  assert.equal(await page.evaluate(()=>new Set(round.map((_,i)=>exerciseAt(i))).size),6);
});
