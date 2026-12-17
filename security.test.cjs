// Benötigt Node.js und Playwright. Ausführen mit node --test security.test.cjs
const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {pathToFileURL} = require('node:url');
const {createHash} = require('node:crypto');
const {chromium} = require('playwright');

const file = join(__dirname, 'index.html');
const url = pathToFileURL(file).href;
const storageKey = 'lernfuchs-v1';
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
  assert.equal(await page.locator('.pathFlow').count(),0);
  assert.ok(await page.locator('#play').isHidden());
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
  await page.click('.ready');
  assert.match(await page.innerText('#score'),/^0 \/ 10/);
});

test('Zehn Antworten und acht richtige sind erforderlich, auch nach dem Neuladen', async t => {
  const page = await openApp(t);
  await page.locator('.world').first().click();
  assert.equal(await page.locator('.stone.locked:disabled').count(),24);
  await page.click('.ready');
  async function answer(correct) {
    const expected = await page.evaluate(() => String(round[position].answer));
    if (await page.locator('#module input').count()) {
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
  assert.equal(await page.innerText('#coins'),'4');
  const missed = await page.innerText('#prompt');
  await page.reload();
  await page.click('.resume');
  assert.ok(await page.locator('#play').isHidden());
  await page.click('.ready');
  assert.equal(await page.innerText('#prompt'),missed);
  assert.match(await page.innerText('#score'),/^7 \/ 10/);
  await answer(true);
  await page.click('#actions .primary');
  assert.equal(await page.locator('.stone.passed').count(),1);
  await page.click('.ready');
  for (let i=0; i<8; i++) {
    await answer(true);
    await page.click('#actions .primary');
  }
  await page.click('#back');
  assert.equal(await page.locator('.stone.passed').count(),1);
  await page.click('.ready');
  for (let i=0; i<2; i++) {
    await answer(false);
    await page.click('#actions .primary');
  }
  assert.equal(await page.locator('.stone.passed').count(),2);
  assert.equal(await page.innerText('#coins'),'8');
});
test('Lernpfad bleibt mittig und öffnet Aufgaben erst beim Antippen', async t => {
  const page = await openApp(t);
  await page.locator('.world').first().click();
  for(const width of [320,375,900,1280]) {
    await page.setViewportSize({width,height:700});
    const path=await page.locator('.pathFlow').boundingBox();
    assert.ok(Math.abs(path.x+path.width/2-width/2)<2);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    const steps=await page.locator('.stone').evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().top));
    assert.ok(steps.every((y,i)=>!i || y>steps[i-1]));
  }
  await page.click('.worldMenu');
  assert.equal(await page.locator('.world').count(),12);
  await page.locator('.world').nth(1).click();
  await page.click('.listButton');
  await page.click('.lessons [aria-current]');
  assert.ok(await page.locator('#play').isHidden());
  await page.click('.ready');
  assert.ok(await page.locator('#play').isVisible());
  await page.click('#back');
  await page.click('[data-page=arcade]');
  await page.click('.practiceLink');
  await page.click('[data-page=worlds]');
  assert.equal(await page.locator('.pathFlow').count(),0);
  await page.locator('.world').first().click();
  assert.ok(await page.locator('.ready').isVisible());
  assert.ok(await page.locator('#play').isHidden());
});

test('Die Spielhalle berechnet nur gestartete Runden und behält den Kontostand', async t => {
  const page=await openApp(t);
  await page.click('.wallet');
  const cards=page.locator('.shelves button');
  assert.equal(await cards.count(),4);
  await cards.first().click();
  assert.equal(await page.innerText('#coins'),'4');
  for(const action of ['Start','Pause','Weiterspielen']) {
    await page.click('#catchToggle');
    assert.equal(await page.innerText('#coins'),'3',action);
  }
  await page.click('#exitCatch');
  for(let i=1;i<4;i++){
    await cards.nth(i).click();
    await page.click('.mini .primary');
    assert.ok(await page.locator('.board button').count()>0);
    assert.equal(await page.innerText('#coins'),String(3-i));
    await page.click('[data-page=arcade]');
  }
  await page.reload();
  assert.equal(await page.innerText('#coins'),'0');
  await page.click('.wallet');
  await cards.nth(1).click();
  await page.click('.mini .primary');
  assert.ok(await page.locator('.ready').isVisible());
  assert.equal(await page.innerText('#coins'),'0');
});

test('Der Lernpfad scrollt mit der gesamten Seite', async t => {
  const page=await openApp(t);
  await page.setViewportSize({width:360,height:720});
  await page.locator('.world').first().click();
  await page.evaluate(()=>window.scrollBy(0,650));
  assert.equal(await page.evaluate(()=>window.scrollY),650);
  assert.ok((await page.locator('.pathFlow').boundingBox()).y<0);
  assert.equal(await page.locator('.pathFlow').evaluate(node=>node.scrollHeight===node.clientHeight),true);
  assert.ok((await page.locator('.stone').nth(5).boundingBox()).y<400);
});
