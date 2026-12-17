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
  assert.equal(await page.locator('.stone.locked:disabled').count(),3);
  await page.click('.go');
  assert.match(await page.innerText('#score'),/^0 \/ 10/);
});

test('Zehn Antworten und acht richtige sind erforderlich, auch nach dem Neuladen', async t => {
  const page = await openApp(t);
  await page.locator('.world').first().click();
  assert.equal(await page.locator('.stone.locked:disabled').count(),4);
  await page.click('.go');
  async function answer(correct) {
    const expected = await page.evaluate(() => String(round[position].answer));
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
  assert.equal(await page.locator('.stone').count(),5);
  assert.equal(await page.locator('.ready').count(),1);
  assert.equal(await page.evaluate(()=>localStorage.getItem('lernfuchs-v1')),original);
});
