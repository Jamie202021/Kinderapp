// Lernfuchs – Schutztests (weitergeführt aus security.test.cjs von Luis)
// Benötigt Node.js und Playwright. Ausführen mit: node --test security.test.cjs
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { join, extname, normalize } = require('node:path');
const { createHash } = require('node:crypto');
const http = require('node:http');
const { chromium } = require('playwright');

const root = __dirname;
const APP_KEY = 'lernwelt-v2';
const CHILD_PREFIX = 'lernwelt-v2:child:';
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.cjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.json': 'application/json; charset=utf-8'
};
const now = new Date();
const Y = now.getFullYear();
const birthForAge = age => (Y - age) + '-01-01';

let server;
let base;
let browser;

before(async () => {
  server = require("./server.cjs").createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = 'http://127.0.0.1:' + server.address().port + '/';
  browser = await chromium.launch(process.platform === 'win32' ? { channel: 'msedge' } : {});
});

after(async () => {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
});

/* ================= STATISCHE PRÜFUNGEN ================= */

test('Browserregeln erlauben nur eigene Skripte, Stile und lokale Bilder', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8').replace(/\r\n?/g, '\n');
  const policy = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  const directives = policy.split(';').map(part => part.trim());
  for (const name of ['default-src', 'object-src', 'base-uri', 'form-action', 'frame-src', 'script-src-attr']) {
    assert.ok(directives.includes(name + " 'none'"), name + " 'none'");
  }
  for (const name of ['connect-src', 'font-src', 'manifest-src', 'worker-src']) {
    assert.ok(directives.includes(name + " 'self'"), name + " 'self'");
  }
  const img = directives.find(item => item.startsWith('img-src '));
  assert.ok(img.includes("'self'") && img.includes('data:'), 'img-src erlaubt lokal und data:');
  const style = directives.find(item => item.startsWith('style-src '));
  assert.ok(style.includes("'self'"), 'style-src self');

  const inline = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(inline, 'Inline-Skript für das frühe Design');
  const hash = createHash('sha256').update(inline[1], 'utf8').digest('base64');
  assert.equal(html.split('<script>').length - 1, 1, 'genau ein Inline-Skript');
  const scriptSrc = directives.find(item => item.startsWith('script-src '));
  assert.equal(scriptSrc, "script-src 'self' 'sha256-" + hash + "'");
  assert.ok(!/\son[a-z]+\s*=/i.test(html), 'keine Inline-Event-Handler');
  assert.ok(!/<script[^>]+src="https?:/i.test(html), 'keine externen Skripte');
  assert.ok(!/<link[^>]+href="https?:/i.test(html), 'keine externen Styles oder Schriften');
});

test('Keine externen Ressourcen und alle lokalen Dateien vorhanden', () => {
  const files = ['index.html', 'styles.css', 'app.js', 'pip-app.js', 'games.js', 'data.js', 'sw.js', 'manifest.webmanifest'];
  for (const name of files) {
    const text = readFileSync(join(root, name), 'utf8');
    const urls = (text.match(/https?:\/\/[^\s"'<>)]+/g) || []).filter(url => !/^https?:\/\/www\.w3\.org\//.test(url));
    assert.deepEqual(urls, [], name + ' enthält keine externen URLs');
  }
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  const localRefs = ['styles.css', 'data.js', 'games.js', 'pip-app.js', 'app.js', 'manifest.webmanifest', 'icons/icon-32.png', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];
  for (const ref of localRefs) {
    assert.ok(html.includes(ref), 'index.html verweist auf ' + ref);
    assert.ok(existsSync(join(root, ref)), ref + ' existiert');
  }
  const manifest = JSON.parse(readFileSync(join(root, 'manifest.webmanifest'), 'utf8'));
  for (const icon of manifest.icons) {
    const iconPath = icon.src.replace(/^\.\//, '');
    assert.ok(existsSync(join(root, iconPath)), iconPath + ' existiert');
  }
  const sw = readFileSync(join(root, 'sw.js'), 'utf8');
  for (const ref of files.concat(['koa-3d.png', 'icons/icon-32.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'])) {
    assert.ok(sw.includes('"./' + ref + '"'), 'Service Worker lädt ' + ref + ' vor');
  }
});

test('PWA-Manifest ist vollständig und installierbar', () => {
  const manifest = JSON.parse(readFileSync(join(root, 'manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.name, 'Lernfuchs – Lernwelt');
  assert.equal(manifest.short_name, 'Lernfuchs');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.lang, 'de-CH');
  assert.ok(manifest.start_url === './' || manifest.start_url === './index.html');
  assert.equal(manifest.scope, './');
  assert.ok(/^#[0-9a-f]{6}$/i.test(manifest.theme_color));
  assert.ok(/^#[0-9a-f]{6}$/i.test(manifest.background_color));
  const sizes = manifest.icons.map(icon => icon.sizes);
  for (const needed of ['32x32', '180x180', '192x192', '512x512']) {
    assert.ok(sizes.includes(needed), 'Icon ' + needed);
  }
  assert.ok(manifest.icons.some(icon => icon.purpose === 'maskable' && icon.sizes === '512x512'), 'mindestens ein maskable Icon');
  const sw = readFileSync(join(root, 'sw.js'), 'utf8');
  assert.match(sw, /const CACHE_VERSION = "lernfuchs-v\d+\.\d+\.\d+"/);
  assert.ok(sw.includes('caches.keys()') && sw.includes('caches.delete('), 'alte Caches werden gelöscht');
  assert.ok(sw.includes('self.skipWaiting()') && sw.includes('self.clients.claim()'));
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  assert.ok(html.includes('name="theme-color"') && html.includes('rel="apple-touch-icon"') && html.includes('rel="manifest"'));
  assert.ok(html.includes('apple-mobile-web-app-capable'));
  assert.ok(html.includes('name="viewport"') && html.includes('viewport-fit=cover'));
});

/* ================= BROWSER-HILFEN ================= */

async function openApp(t, opts = {}) {
  const context = await browser.newContext();
  t.after(() => context.close());
  for (const [key, value] of Object.entries(opts.storage || {})) {
    await context.addInitScript(([k, v]) => {
      try { localStorage.setItem(k, v); } catch (e) { /* ignore */ }
    }, [key, value]);
  }
  const page = await context.newPage();
  page.setDefaultTimeout(7000);
  const errors = [];
  const requests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('request', request => requests.push(request.url()));
  await page.goto(base + 'index.html', { waitUntil: 'load' });
  await page.waitForSelector('#profileView:not([hidden])');
  if (!opts.ownAssertions) {
    t.after(() => {
      assert.deepEqual(errors, [], 'keine Fehler in der Konsole');
      assert.deepEqual(requests.filter(url => !url.startsWith(base)), [], 'keine externen Anfragen');
    });
  }
  return { page, context, errors, requests };
}

async function adminLogin(page) {
  await page.waitForSelector('#adminLoginForm');
  await page.fill('#adminUser', 'admin');
  await page.fill('#adminPin', 'Test-Login-Dachs-92');
  if(await page.locator('#repeatAccess').count()) await page.fill('#repeatAccess','Test-Login-Dachs-92');
  await page.click('#adminLoginForm button[type=submit]');
  await page.waitForSelector('#adminPanel:not([hidden])');
}

async function openAdminFromProfile(page) {
  if (await page.locator('#firstChildBtn').count()) await page.click('#firstChildBtn');
  else await page.click('#pickAdminBtn');
  await page.waitForSelector('#adminGate:not([hidden]), #adminPanel:not([hidden])');
  if (await page.locator('#adminLoginForm').count()) await adminLogin(page);
}

async function addChild(page, name, age) {
  if (!(await page.locator('#adminPanel:not([hidden])').count())) await openAdminFromProfile(page);
  if (!(await page.locator('#childForm').count())) {
    await page.click('#newChildBtn');
    await page.waitForSelector('#childForm');
  }
  await page.fill('#childName', name);
  await page.fill('#childBirth', birthForAge(age));
  await page.click('#childSaveBtn');
  await page.waitForSelector('#childForm', { state: 'detached' });
}

async function backToProfile(page) {
  if (await page.locator('#adminView:not([hidden])').count()) await page.click('#adminBackBtn');
  else if (await page.locator('#playView:not([hidden])').count()) { await page.click('#backBtn'); await page.click('#profileBtn'); }
  else if (await page.locator('#homeView:not([hidden])').count()) await page.click('#profileBtn');
  else if (await page.locator('#pipRoot:not([hidden])').count()) await page.click('#profileBtn');
  await page.waitForSelector('#profileView:not([hidden])');
}

async function enterChild(page, name) {
  if (!(await page.locator('#profileView:not([hidden])').count())) await backToProfile(page);
  await page.locator('.profile-card', { hasText: name }).click();
  // Die vereinte App startet nach der Profilwahl mit Pips Lernwelten (Bergpfad).
  await page.waitForSelector('#pipRoot:not([hidden])');
}

async function openLernwelt(page) {
  await page.click('#pipRoot nav .navLernwelt');
  await page.waitForSelector('#homeView:not([hidden])');
}

async function readPip(page, name) {
  return page.evaluate(([appKey, childName]) => {
    const app = JSON.parse(localStorage.getItem(appKey));
    const child = app.children.find(c => c.name === childName);
    const raw = child ? localStorage.getItem('lernpip-v1:child:' + child.id) : null;
    return raw ? JSON.parse(raw) : null;
  }, [APP_KEY, name]);
}

async function readState(page, name) {
  return page.evaluate(([appKey, prefix, childName]) => {
    const app = JSON.parse(localStorage.getItem(appKey));
    const child = app.children.find(c => c.name === childName);
    const raw = child ? localStorage.getItem(prefix + child.id) : null;
    return { app, child, state: raw ? JSON.parse(raw) : null, raw };
  }, [APP_KEY, CHILD_PREFIX, name]);
}

async function currentAnswer(page, name) {
  const info = await readState(page, name);
  const resume = info.state.resume;
  assert.ok(resume && Array.isArray(resume.tasks), 'Runde hat einen Resume-Stand');
  return String(resume.tasks[resume.index].answer);
}

async function clickOption(page, value, wrong) {
  const idx = await page.evaluate(([val, wantWrong]) => {
    const els = [...document.querySelectorAll('.option')];
    const right = els.findIndex(el => el.getAttribute('aria-label') === val || el.textContent.trim() === val);
    if (wantWrong) return els.findIndex((el, i) => i !== right);
    return right;
  }, [String(value), !!wrong]);
  assert.ok(idx >= 0, 'Antwortoption gefunden: ' + value);
  await page.locator('.option[data-opt="' + idx + '"]').click();
  await page.waitForTimeout(70);
}

/* ================= TESTS ================= */

test('Start zeigt die Profilauswahl, lädt offline-fähig und bleibt fehlerfrei', async t => {
  const { page, context, requests, errors } = await openApp(t);
  assert.match(await page.title(), /Lernfuchs/);
  assert.equal(await page.locator('#profileView').isVisible(), true);
  assert.equal(await page.locator('#firstChildBtn').count(), 1);
  assert.equal(await page.locator('#storageNotice').isVisible(), false);
  assert.equal(await page.locator('#foxCompanion').isVisible(), true);

  // Service Worker aktiv, Cache versioniert und vollständig
  await page.evaluate(() => navigator.serviceWorker.ready);
  for (let i = 0; i < 30; i += 1) {
    const keys = await page.evaluate(() => caches.keys());
    if (keys.length) break;
    await page.waitForTimeout(100);
  }
  const swInfo = await page.evaluate(async () => {
    const keys = await caches.keys();
    const cache = keys.length ? await caches.open(keys[0]) : null;
    const urls = cache ? (await cache.keys()).map(r => new URL(r.url).pathname) : [];
    const reg = await navigator.serviceWorker.getRegistration();
    return { keys, urls, active: !!(reg && reg.active) };
  });
  assert.equal(swInfo.keys.length, 1);
  assert.match(swInfo.keys[0], /^lernfuchs-v\d+\.\d+\.\d+$/);
  assert.equal(swInfo.active, true);
  assert.ok(swInfo.urls.includes('/index.html') && swInfo.urls.includes('/app.js') && swInfo.urls.includes('/manifest.webmanifest'));
  assert.ok(swInfo.urls.some(url => url.endsWith('/icons/icon-maskable-512.png')));
  for (let i = 0; i < 30; i += 1) {
    if (await page.evaluate(() => !!navigator.serviceWorker.controller)) break;
    await page.waitForTimeout(100);
  }
  assert.equal(await page.evaluate(() => !!navigator.serviceWorker.controller), true);

  // Manifest und Icons sind abrufbar
  const manifest = await page.evaluate(async () => {
    const res = await fetch('manifest.webmanifest');
    return { status: res.status, json: await res.json() };
  });
  assert.equal(manifest.status, 200);
  assert.equal(manifest.json.display, 'standalone');
  for (const icon of manifest.json.icons) {
    const status = await page.evaluate(async src => (await fetch(src)).status, icon.src);
    assert.equal(status, 200, icon.src);
  }

  // Offline-Neustart liefert die App aus dem Cache
  const errorMark = errors.length;
  await context.setOffline(true);
  try {
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('#profileView:not([hidden])');
    assert.match(await page.title(), /Lernfuchs/);
    assert.equal(await page.locator('#firstChildBtn').count(), 1);
  } finally {
    await context.setOffline(false);
  }
  // Offline darf der Browser fehlgeschlagene Netzanfragen (z. B. Manifest) melden; echte Skriptfehler nicht.
  const offlineNoise = errors.splice(errorMark).filter(message => !/ERR_INTERNET_DISCONNECTED|Failed to load resource|Manifest fetch/i.test(message));
  errors.push(...offlineNoise);
  assert.ok(requests.every(url => url.startsWith(base)));
});

test('Alte Lernfuchs-Fortschritte werden in ein Kinderprofil übernommen', async t => {
  const legacy = {
    stars: 7,
    theme: 'weltraum',
    sound: false,
    stickers: ['bilder', 'gibt-es-nicht'],
    played: { bilder: { runs: 2, best: 3, last: 5 } },
    favorites: ['bilder', 'unbekannt'],
    daily: { date: now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0'), count: 4 }
  };
  const { page } = await openApp(t, { storage: { 'lernwelt-v1': JSON.stringify(legacy) } });
  const card = await page.locator('.profile-card').innerText();
  assert.ok(card.includes('Mein Kind'));
  assert.ok(card.includes('⭐ 7'));
  const info = await readState(page, 'Mein Kind');
  assert.equal(info.child.avatar, '🦊');
  assert.equal(info.state.stars, 7);
  assert.equal(info.state.theme, 'weltraum');
  assert.equal(info.state.sound, false);
  assert.deepEqual(info.state.stickers, ['bilder']);
  assert.deepEqual(info.state.favorites, ['bilder']);
  assert.equal(info.state.played.bilder.runs, 2);
});

test('Nicht lesbare Spielstände werden beim Start nicht überschrieben', async t => {
  const saved = '{"children":';
  const { page } = await openApp(t, { storage: { [APP_KEY]: saved } });
  assert.equal(await page.locator('#storageNotice').isVisible(), true);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), APP_KEY), saved);
  assert.equal(await page.locator('.profile-card').count(), 0);
  await page.waitForTimeout(900);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), APP_KEY), saved);
});

test('Kinder anlegen: Passwort einrichten, kurze Eingabe abgelehnt, Alter passt Spiele an', async t => {
  const { page } = await openApp(t);
  await page.click('#firstChildBtn');
  await page.waitForSelector('#adminLoginForm');
  // Hinweis auf Standard-PIN ist sichtbar, bevor man angemeldet ist
  const hint = await page.locator('.admin-hint').innerText();
  assert.match(hint, /12 Zeichen/);
  assert.doesNotMatch(hint, /1234/);
  // Falsche PIN wird abgelehnt
  await page.fill('#adminUser', 'admin');
  await page.fill('#adminPin', '0000');
  await page.click('#adminLoginForm button[type=submit]');
  await page.waitForSelector('#adminError:not([hidden])');
  assert.equal(await page.locator('#adminError').isVisible(), true);
  assert.equal(await page.locator('#adminPanel').isVisible(), false);
  await page.fill('#adminUser', 'admin');
  await page.fill('#adminPin', 'Test-Login-Dachs-92');
  if(await page.locator('#repeatAccess').count()) await page.fill('#repeatAccess','Test-Login-Dachs-92');
  await page.click('#adminLoginForm button[type=submit]');
  await page.waitForSelector('#adminPanel:not([hidden])');

  await addChild(page, 'Lina', 5);
  await addChild(page, 'Noah', 9);
  await addChild(page, 'Mia', 4);
  const list = await page.locator('#adminContent').innerText();
  assert.match(list, /Schlauer Fuchs \(5–6 Jahre\)/);
  assert.match(list, /Lernprofi \(9\+ Jahre\)/);
  assert.match(list, /Kleiner Fuchs \(3–4 Jahre\)/);

  await backToProfile(page);
  const cards = await page.locator('.profile-card').allInnerTexts();
  assert.equal(cards.length, 3);
  assert.ok(cards.some(text => text.includes('Lina') && text.includes('5 Jahre') && text.includes('Schlauer Fuchs')));
  assert.ok(cards.some(text => text.includes('Noah') && text.includes('9 Jahre') && text.includes('Lernprofi')));
  assert.ok(cards.some(text => text.includes('Mia') && text.includes('4 Jahre') && text.includes('Kleiner Fuchs')));

  const expected = await page.evaluate(() => {
    const games = window.LERN_APP.GAMES;
    return {
      total: games.length,
      mini: games.filter(g => g.minAge <= 5).length,
      schlau: games.filter(g => g.minAge <= 6).length,
      gross: games.filter(g => g.minAge <= 8).length
    };
  });
  assert.equal(expected.total, 82);
  assert.equal(await page.evaluate(() => window.LERN_APP.GAMES.some(g => g.id === "schuhebinden")), false);

  // Lina (5): gefilterte Spiele, 3 Antwortoptionen
  await enterChild(page, 'Lina');
  await openLernwelt(page);
  assert.match(await page.locator('#heroAge').innerText(), /Schlauer Fuchs \(5–6 Jahre\)/);
  assert.equal(await page.locator('.game-card').count(), expected.schlau);
  await page.locator('.game-main[data-play="bilder"]').click();
  await page.waitForSelector('.quiz-question');
  assert.equal(await page.locator('.option').count(), 3);
  await page.click('#backBtn');

  // Mia (4): weniger Spiele, nur 2 Antwortoptionen
  await enterChild(page, 'Mia');
  await openLernwelt(page);
  assert.match(await page.locator('#heroAge').innerText(), /Kleiner Fuchs \(3–4 Jahre\)/);
  assert.equal(await page.locator('.game-card').count(), expected.mini);
  await page.locator('.game-main[data-play="bilder"]').click();
  await page.waitForSelector('.quiz-question');
  assert.equal(await page.locator('.option').count(), 2);
  await page.click('#backBtn');

  // Noah (9): alle Spiele, eigener leerer Fortschritt
  await enterChild(page, 'Noah');
  await openLernwelt(page);
  assert.match(await page.locator('#heroAge').innerText(), /Lernprofi \(9\+ Jahre\)/);
  assert.equal(await page.locator('.game-card').count(), expected.gross);
  assert.equal((await page.locator('#starCount').innerText()).trim(), '0');
  const noah = await readState(page, 'Noah');
  assert.equal(noah.state.stars, 0);
  assert.equal(noah.state.mistakes.length, 0);
});

test('Aufgabe lösen, falsche Antwort, Sterne, Fehler wiederholen, Resume und Fortschritt nach Reload', async t => {
  const { page } = await openApp(t);
  await openAdminFromProfile(page);
  await addChild(page, 'Lina', 5);
  await backToProfile(page);
  await enterChild(page, 'Lina');
  await openLernwelt(page);

  // Runde starten: Aufgabe 1 absichtlich falsch, danach richtig; Rest richtig
  await page.locator('.game-main[data-play="bilder"]').click();
  await page.waitForSelector('.quiz-question');
  const firstAnswer = await currentAnswer(page, 'Lina');
  await clickOption(page, firstAnswer, true);
  assert.match(await page.locator('#feedback').getAttribute('class'), /bad/);
  let mid = await readState(page, 'Lina');
  assert.equal(mid.state.mistakes.length, 1, 'falsche Antwort landet im Übungsbereich');
  await clickOption(page, firstAnswer, false);
  assert.match(await page.locator('#feedback').getAttribute('class'), /good/);
  await page.click('#nextBtn');
  for (let i = 1; i < 5; i += 1) {
    const answer = await currentAnswer(page, 'Lina');
    await clickOption(page, answer, false);
    await page.waitForSelector('#nextBtn');
    await page.click('#nextBtn');
    await page.waitForTimeout(120);
  }
  await page.waitForSelector('.result');
  assert.match(await page.locator('.result-text').innerText(), /4 von 5/);
  let after = await readState(page, 'Lina');
  assert.equal(after.state.stars, 4);
  assert.equal(after.state.mistakes.length, 1);
  assert.equal(after.state.played.bilder.runs, 1);
  assert.deepEqual(after.state.stickers, ['bilder']);
  assert.equal(after.state.resume, null);

  // Zurück zu Home: Fehler wiederholen ist sichtbar
  await page.click('[data-action="home"]');
  await page.waitForSelector('#homeView:not([hidden])');
  assert.equal(await page.locator('#reviewBtn').isVisible(), true);
  assert.match(await page.locator('#reviewBtn').innerText(), /1/);

  // Fortschritt übersteht das Neuladen
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('#profileView:not([hidden])');
  await enterChild(page, 'Lina');
  await openLernwelt(page);
  assert.equal((await page.locator('#starCount').innerText()).trim(), '4');
  assert.equal(await page.locator('#reviewBtn').isVisible(), true);

  // Fehler gezielt wiederholen: richtig gelöst → Fehler verschwindet
  await page.click('#reviewBtn');
  await page.waitForSelector('.quiz-question');
  const mistakeAnswer = await page.evaluate(([appKey, prefix]) => {
    const app = JSON.parse(localStorage.getItem(appKey));
    const child = app.children.find(c => c.name === 'Lina');
    const st = JSON.parse(localStorage.getItem(prefix + child.id));
    return String(st.mistakes[0].task.answer);
  }, [APP_KEY, CHILD_PREFIX]);
  await clickOption(page, mistakeAnswer, false);
  await page.waitForSelector('#nextBtn');
  await page.click('#nextBtn');
  await page.waitForSelector('.result');
  assert.match(await page.locator('.result h2').innerText(), /geübt/);
  await page.click('[data-action="home"]');
  await page.waitForSelector('#homeView:not([hidden])');
  after = await readState(page, 'Lina');
  assert.equal(after.state.mistakes.length, 0);
  assert.equal(await page.locator('#reviewBtn').isVisible(), false);

  // Mitten in einer Runde aufhören → nach dem Neuladen wartet der Resume-Stand in der Lernwelt
  await page.locator('.game-main[data-play="bilder"]').click();
  await page.waitForSelector('.quiz-question');
  const a1 = await currentAnswer(page, 'Lina');
  await clickOption(page, a1, false);
  await page.waitForSelector('#nextBtn');
  await page.click('#nextBtn');
  await page.waitForTimeout(150);
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('#profileView:not([hidden])');
  await enterChild(page, 'Lina');
  await openLernwelt(page);
  const resumeChip = page.locator('.resume-chip');
  assert.equal(await resumeChip.isVisible(), true);
  assert.match(await resumeChip.innerText(), /Bilder lesen/);
  await resumeChip.click();
  await page.waitForSelector('#playView:not([hidden])');
  assert.equal(await page.locator('#playTitle').innerText(), 'Bilder lesen');
  // Zurück-Knopf bricht die Runde ab und löscht den Resume-Stand
  await page.click('#backBtn');
  await page.waitForSelector('#homeView:not([hidden])');
  const aborted = await readState(page, 'Lina');
  assert.equal(aborted.state.resume, null);
});

test('Gipfelfahnen: 10 Aufgaben mit 8 richtigen hissen die erste Fahne', async t => {
  const childId = 'ktestfahne';
  const app = {
    version: 2,
    children: [{ id: childId, name: 'Fina', birthdate: birthForAge(6), avatar: '🦊', createdAt: 1 }],
    activeChildId: '',
    lastTheme: 'fuchs',
    admin: { username: 'admin', pin: '1234', speech: true, lockedThemes: [] }
  };
  const childState = {
    version: 2,
    stars: 2,
    catStats: { sprache: { answered: 10, correct: 8 } },
    totals: { answered: 10, correct: 8 }
  };
  const { page } = await openApp(t, {
    storage: {
      [APP_KEY]: JSON.stringify(app),
      [CHILD_PREFIX + childId]: JSON.stringify(childState)
    }
  });
  await enterChild(page, 'Fina');
  await openLernwelt(page);
  assert.equal((await page.locator('#summitCount').innerText()).trim(), '1 von 21 Gipfelfahnen');
  assert.equal(await page.locator('.summit-flag.won').count(), 1);
  const card = page.locator('[data-summit-cat="sprache"]');
  assert.equal(await card.locator('.summit-flag.won').count(), 1);
  assert.match(await card.getAttribute('aria-label'), /1 von 3 Gipfelfahnen/);
  assert.match(await card.textContent(), /Noch 20 Aufgaben bis Fahne 2/);
});

test('Admin: Fortschritt pro Kind, Design sperren, Vorlesen global aus, Passwort ändern', async t => {
  const { page } = await openApp(t);
  await openAdminFromProfile(page);
  await addChild(page, 'Lina', 5);
  await addChild(page, 'Noah', 9);
  await backToProfile(page);

  // Lina spielt eine Runde Bilder lesen
  await enterChild(page, 'Lina');
  await openLernwelt(page);
  await page.locator('.game-main[data-play="bilder"]').click();
  await page.waitForSelector('.quiz-question');
  for (let i = 0; i < 5; i += 1) {
    const answer = await currentAnswer(page, 'Lina');
    await clickOption(page, answer, false);
    await page.waitForSelector('#nextBtn');
    await page.click('#nextBtn');
    await page.waitForTimeout(110);
  }
  await page.waitForSelector('.result');
  await page.click('[data-action="home"]');
  await page.waitForSelector('#homeView:not([hidden])');

  // Admin: Fortschritt pro Kind
  await page.click('#profileBtn');
  await page.waitForSelector('#profileView:not([hidden])');
  await page.click('#pickAdminBtn');
  await adminLogin(page);
  await page.click('[data-admin-tab="fortschritt"]');
  await page.locator('[data-progress-child]', { hasText: 'Lina' }).click();
  await page.waitForTimeout(120);
  const linaStats = await page.locator('.admin-stats').innerText();
  assert.match(linaStats, /5\s+Sterne/);
  assert.match(linaStats, /1\/82\s+Gespielte Spiele/);
  assert.match(await page.locator('.admin-row.done').innerText(), /Bilder lesen/);
  await page.locator('[data-progress-child]', { hasText: 'Noah' }).click();
  await page.waitForTimeout(120);
  const noahStats = await page.locator('.admin-stats').innerText();
  assert.match(noahStats, /0\s+Sterne/);

  // Einstellungen: Design sperren, Vorlesen aus, PIN ändern
  await page.click('[data-admin-tab="einstellungen"]');
  await page.click('[data-toggle-theme="weltraum"]');
  await page.waitForTimeout(100);
  assert.match(await page.locator('[data-toggle-theme="weltraum"]').innerText(), /Gesperrt/);
  await page.uncheck('#setSpeech');
  await page.waitForTimeout(100);
  assert.equal(await page.locator('#setSpeech').isChecked(), false);

  await page.fill('#credPinCur', '9999');
  await page.fill('#credPinNew', 'Test-Login-Fisch-45');
  await page.fill('#credPinRep', 'Test-Login-Fisch-45');
  await page.click('#credsForm button[type=submit]');
  await page.waitForSelector('#credsMsg:not([hidden])');
  assert.match(await page.locator('#credsMsg').innerText(), /aktuelle Passwort/);
  await page.fill('#credPinCur', 'Test-Login-Dachs-92');
  await page.fill('#credPinNew', 'Test-Login-Fisch-45');
  await page.fill('#credPinRep', 'Test-Login-Fisch-45');
  await page.click('#credsForm button[type=submit]');
  await page.waitForFunction(()=>document.querySelector('#credPinCur').value==='');

  await page.click('#adminLogoutBtn');
  await page.waitForSelector('#adminLoginForm');
  assert.doesNotMatch(await page.locator('.admin-hint').innerText(), /1234/);
  await page.fill('#adminUser', 'admin');
  await page.fill('#adminPin', 'Test-Login-Dachs-92');
  if(await page.locator('#repeatAccess').count()) await page.fill('#repeatAccess','Test-Login-Dachs-92');
  await page.click('#adminLoginForm button[type=submit]');
  await page.waitForSelector('#adminError:not([hidden])');
  assert.equal(await page.locator('#adminError').isVisible(), true);
  await page.fill('#adminUser', 'admin');
  await page.fill('#adminPin', 'Test-Login-Fisch-45');
  await page.click('#adminLoginForm button[type=submit]');
  await page.waitForSelector('#adminPanel:not([hidden])');
  await page.click('#adminBackBtn');
  await page.waitForSelector('#profileView:not([hidden])');

  // Kind merkt die Einstellungen: gesperrtes Design fehlt, Lernfuchs und Pip bleiben stumm
  await enterChild(page, 'Lina');
  await page.click('#themeBtn');
  await page.waitForSelector('#themeModal[open]');
  assert.equal(await page.locator('[data-theme-pick="weltraum"]').count(), 0);
  assert.equal(await page.locator('[data-theme-pick]').count(), 8);
  await page.click('#themeModal [data-close]');
  await page.waitForTimeout(150);
  await page.click('#foxBubbleClose');
  assert.equal(await page.locator('#foxBubble').isHidden(),true);
  await page.click('#foxBtn');
  await page.waitForTimeout(200);
  assert.equal(await page.locator('#foxBubble').isVisible(), true);
  assert.equal(await page.locator('#foxSpeakBtn').evaluate(el => getComputedStyle(el).display), 'none');
  assert.equal(await page.locator('#readBtn').isHidden(), true);
  assert.equal(await page.locator('#pipRoot #read').isHidden(), true);
});

test('Namen werden sicher dargestellt und Löschen entfernt auch den Fortschritt', async t => {
  const { page } = await openApp(t);
  await openAdminFromProfile(page);
  await addChild(page, '<b>X</b>', 10);
  const adminInfo = await page.locator('.admin-child', { hasText: '<b>X</b>' }).locator('.ac-info').innerHTML();
  assert.ok(adminInfo.includes('&lt;b&gt;X&lt;/b&gt;'));
  assert.equal(await page.locator('.admin-child .ac-info b b').count(), 0);

  await backToProfile(page);
  const card = page.locator('.profile-card', { hasText: '<b>X</b>' });
  assert.equal(await card.count(), 1);
  assert.equal(await card.locator('.pc-name').innerText(), '<b>X</b>');
  assert.equal(await page.locator('.pc-name b').count(), 0);
  assert.equal(await page.evaluate(() => typeof window.__xss), 'undefined');

  const before = await readState(page, '<b>X</b>');
  assert.ok(before.child && before.state);

  await page.click('#pickAdminBtn');
  await adminLogin(page);
  const row = page.locator('.admin-child', { hasText: '<b>X</b>' });
  await row.locator('[data-del-child]').click();
  await page.waitForTimeout(120);
  assert.match(await page.locator('.admin-confirm').innerText(), /wirklich löschen/);
  await page.click('[data-cancel-del="1"]');
  await page.waitForTimeout(100);
  assert.equal(await page.locator('.admin-child').count(), 1);
  await row.locator('[data-del-child]').click();
  await page.waitForTimeout(120);
  await page.click('[data-confirm-del]');
  await page.waitForTimeout(180);
  assert.equal(await page.locator('.admin-child').count(), 0);
  const after = await page.evaluate(([appKey, prefix, id]) => ({
    app: JSON.parse(localStorage.getItem(appKey)),
    childRaw: localStorage.getItem(prefix + id),
    pipRaw: localStorage.getItem('lernpip-v1:child:' + id)
  }), [APP_KEY, CHILD_PREFIX, before.child.id]);
  assert.equal(after.app.children.length, 0);
  assert.equal(after.childRaw, null);
  assert.equal(after.pipRaw, null);
});

test('Pip-Bergpfad ist die Startseite, rechnet pro Kind und teilt Sterne mit der Lernwelt', async t => {
  const { page } = await openApp(t);
  await openAdminFromProfile(page);
  await addChild(page, 'Lina', 5);
  await addChild(page, 'Noah', 9);
  await backToProfile(page);

  await enterChild(page, 'Lina');
  assert.equal(await page.locator('#pipRoot #content .world').count(), 12);
  assert.equal(await page.locator('#pipRoot .lernweltBanner').isVisible(), true);
  assert.equal(await page.locator('#pipRoot nav .navLernwelt').isVisible(), true);

  // Welt wählen → Bergpfad im Seitenfluss mit 25 Schritten, Brücken und Hütten
  await page.locator('#pipRoot #content .world', { hasText: 'Zahlen' }).first().click();
  await page.waitForSelector('#pipRoot .pathFlow');
  assert.equal(await page.locator('#pipRoot .stone').count(), 25);
  assert.ok(await page.locator('#pipRoot .scenery.bridge').count() > 0, 'Holzbrücke sichtbar');
  assert.ok(await page.locator('#pipRoot .scenery.chalet').count() > 0, 'Hütte sichtbar');
  const tops = await page.locator('#pipRoot .stone').evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().top));
  assert.ok(tops.every((y, i) => !i || y > tops[i - 1]), 'Pfad läuft abwärts');

  // Schritt 1: zehn richtige Antworten → +2 Münzen, 10 Sterne
  await page.locator('#pipRoot .launch button.primary').click();
  await page.waitForSelector('#pipRoot #play:not([hidden])');
  for (let i = 0; i < 10; i += 1) {
    const answer = await page.evaluate(() => String(round[position].answer));
    const pattern = new RegExp('^\\s*' + answer.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$');
    await page.locator('#pipRoot #choices button').filter({ hasText: pattern }).click();
    await page.locator('#pipRoot #actions button.primary').click();
  }
  await page.waitForSelector('#pipRoot .pathFlow');
  assert.equal(await page.locator('#pipRoot .stone.passed').count(), 1);
  assert.equal((await page.locator('#starCount').innerText()).trim(), '10');
  assert.equal((await page.locator('#pipRoot #stars').innerText()).trim(), '10');
  let pip = await readPip(page, 'Lina');
  assert.equal(pip.coins, 6);
  assert.equal(pip.climbs['0-4'].cleared, 1);
  let lina = await readState(page, 'Lina');
  assert.equal(lina.state.stars, 10);
  assert.equal(lina.state.daily.count, 10);

  // Zurück zu den Profilen: Karte zeigt Sterne, Münzen und Bergpfad-Schritte
  await page.click('#profileBtn');
  await page.waitForSelector('#profileView:not([hidden])');
  const card = await page.locator('.profile-card', { hasText: 'Lina' }).innerText();
  assert.match(card, /⭐ 10/);
  assert.match(card, /🪙 6/);
  assert.match(card, /Bergpfad · 1 Schritt/);

  // Noah hat eigenen, leeren Fortschritt und 4 Startmünzen
  await enterChild(page, 'Noah');
  assert.equal((await page.locator('#starCount').innerText()).trim(), '0');
  assert.equal(await page.evaluate(() => progress.coins), 4);
  await openLernwelt(page);
  assert.match(await page.locator('#heroAge').innerText(), /Lernprofi \(9\+ Jahre\)/);
  assert.equal(await page.locator('.game-card').count(), 82);

  // Lina wieder: Fortschritt und Sterne sind erhalten, „Weiterlernen“ führt zum Pfad
  await enterChild(page, 'Lina');
  assert.equal((await page.locator('#starCount').innerText()).trim(), '10');
  const resume = page.locator('#pipRoot #content .resume');
  assert.match(await resume.innerText(), /Weiterlernen/);
  await resume.click();
  await page.waitForSelector('#pipRoot .pathFlow');
  assert.equal(await page.locator('#pipRoot .stone.passed').count(), 1);
  await page.click('#pipRoot .go');
  const input=page.locator('#pipRoot #module input');
  await input.fill(await page.evaluate(()=>String(round[position].answer)));
  await page.click('#pipRoot #module .primary');
  assert.match(await page.innerText('#pipRoot #score'),/^1 \/ 10/);
});

test('Vereinte App bleibt auf 768×1024 und 390×844 ohne Querscrollen', async t => {
  const { page } = await openApp(t);
  await openAdminFromProfile(page);
  await addChild(page, 'Lina', 5);
  await backToProfile(page);
  for (const size of [{ width: 768, height: 1024 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(size);
    await backToProfile(page);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Profil ohne Querscrollen ' + size.width);
    await enterChild(page, 'Lina');
    assert.equal(await page.locator('#pipRoot #content .world').count(), 12);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Lernwelten ohne Querscrollen ' + size.width);
    await page.locator('#pipRoot #content .world', { hasText: 'Zahlen' }).first().click();
    await page.waitForSelector('#pipRoot .pathFlow');
    assert.equal(await page.locator('#pipRoot .stone').count(), 25);
    assert.ok(await page.locator('#pipRoot .launch button.primary').isVisible(), 'Startknopf sichtbar');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Bergpfad ohne Querscrollen ' + size.width);
    await openLernwelt(page);
    assert.ok(await page.locator('#toPipBtn').isVisible(), 'Weg zurück zum Bergpfad sichtbar');
    assert.ok(await page.locator('.game-card').count() > 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Lernwelt ohne Querscrollen ' + size.width);
  }
});

test('Elternzugang, Tagesprämie, Kleidung und lokale Sicherung',async t=>{
  const {page}=await openApp(t);
  await addChild(page,'Robin',8);
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('lernwelt-v2')));
  assert.equal(saved.admin.pin,'');
  assert.equal(saved.admin.verifier.length,69);
  assert.ok(!JSON.stringify(saved).includes('Test-Login'));
  await enterChild(page,'Robin');
  await page.evaluate(()=>{progress.daily=10;showPage('worlds');});
  await page.locator('.pipCoach button',{hasText:'abholen'}).click();
  assert.equal(await page.evaluate(()=>progress.coins),5);
  assert.equal(await page.locator('.pipCoach button',{hasText:'abholen'}).count(),0);
  await page.evaluate(()=>showPage('arcade'));
  await page.click('.pipShop summary');
  page.once('dialog',dialog=>dialog.accept());
  await page.locator('.pipShop button').nth(1).click();
  assert.deepEqual(await page.evaluate(()=>[progress.coins,progress.outfit]),[2,1]);
  await backToProfile(page);
  await openAdminFromProfile(page);
  await page.click('[data-admin-tab="fortschritt"]');
  await page.locator('summary',{hasText:'Lokale Sicherung'}).click();
  page.once('dialog',dialog=>dialog.accept());
  await page.click('#restoreChild');
  await enterChild(page,'Robin');
  assert.equal(await page.evaluate(()=>progress.coins),4);
});

test('Fino begleitet den Pfad und lässt sich auf schmalen Handys einklappen',async t=>{
  const {page}=await openApp(t);
  await page.setViewportSize({width:320,height:700});
  await page.click('#foxBtn');
  assert.match(await page.innerText('#foxBubbleText'),/Erwachsenen/);
  await addChild(page,'Mia',7);
  await enterChild(page,'Mia');
  assert.match(await page.innerText('#foxBubbleText'),/Lernwelt/);
  await page.locator('#pipRoot .world').first().click();
  assert.match(await page.innerText('#foxBubbleText'),/8 von 10/);
  await page.click('.launch button.primary');
  assert.match(await page.innerText('#foxBubbleText'),/Antworten/);
  const i=await page.evaluate(()=>round[position].options.findIndex(x=>x!==round[position].answer));
  await page.locator('#pipRoot #choices button').nth(i).click();
  assert.match(await page.innerText('#foxBubbleText'),/Lösung/);
  await page.click('#foxBubbleClose');
  await page.click('#pipRoot #actions button.primary');
  assert.equal(await page.locator('#foxBubble').isVisible(),false);
  assert.equal(await page.locator('#foxBtn .finoFox').evaluate(el=>getComputedStyle(el).animationName),'floatSoftly');
  await page.click('#foxBtn');
  assert.equal(await page.locator('#foxBubble').isVisible(),true);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.click('#pipRoot [data-page="arcade"]');
  assert.match(await page.innerText('#foxBubbleText'),/Münze/);
});

test('Fino schwebt, bleibt beim Einklappen in Bewegung und respektiert reduzierte Bewegung',async t=>{
  const {page}=await openApp(t);
  await page.emulateMedia({reducedMotion:'no-preference'});
  const fox=page.locator('#foxBtn .finoFox');
  assert.equal(await fox.locator('.brush').evaluate(el=>getComputedStyle(el).animationName),'wag');
  const motion=()=>fox.evaluate(el=>getComputedStyle(el).animationName);
  assert.equal(await motion(),'glide');
  const travel=await fox.evaluate(el=>{
    const glide=el.getAnimations().find(a=>a.animationName==='glide');
    glide.pause();
    glide.currentTime=0;
    const x=el.getBoundingClientRect().x;
    glide.currentTime=4500;
    return el.getBoundingClientRect().x-x;
  });
  assert.ok(travel>25);
  assert.equal(await page.locator('#finoMotion').count(),0);
  await page.evaluate(()=>localStorage.setItem('fino-still','yes'));
  await page.reload();
  await fox.waitFor();
  await page.hover('#foxBtn');
  await page.focus('#foxBtn');
  assert.equal(await fox.evaluate(el=>getComputedStyle(el).animationPlayState),'running');
  await page.click('#foxBtn');
  await page.click('#foxBubbleClose');
  assert.equal(await motion(),'glide');
  assert.equal(await fox.evaluate(el=>el.getAnimations()[0].playState),'running');
  await page.emulateMedia({reducedMotion:'reduce'});
  assert.equal(await motion(),'none');
});

test('Zwei lokale Elternkonten behalten getrennte Kinder und Lernstände',async t=>{
  const {page}=await openApp(t);
  await page.setViewportSize({width:360,height:800});
  await addChild(page,'Mia',7);
  await enterChild(page,'Mia');
  await page.evaluate(()=>{progress.coins=8;save()});
  await backToProfile(page);
  await page.click('#pickAdminBtn');
  await page.click('[data-access=create]');
  const submit=async(user,pw)=>{
    await page.fill('#adminUser',user);
    await page.fill('#adminPin',pw);
    if(await page.locator('#repeatAccess').count()) await page.fill('#repeatAccess',pw);
    await page.click('#adminLoginForm button[type=submit]');
  };
  await submit('ADMIN','Test-Login-Eule-45');
  await page.waitForSelector('#adminError:not([hidden])');
  assert.match(await page.innerText('#adminError'),/vergeben/);
  await submit('Eule','Test-Login-Eule-45');
  await page.waitForSelector('#adminPanel:not([hidden])');
  assert.equal(await page.locator('.admin-child').count(),0);
  await addChild(page,'Jonas',9);
  await backToProfile(page);
  assert.equal(await page.locator('.profile-card').count(),1);
  assert.match(await page.innerText('#profileGrid'),/Jonas/);
  await page.reload();
  await page.click('#pickAdminBtn');
  await submit('admin','Test-Login-Eule-45');
  await page.waitForSelector('#adminError:not([hidden])');
  await adminLogin(page);
  assert.equal(await page.locator('.admin-child').count(),1);
  assert.match(await page.innerText('#adminContent'),/Mia/);
  await enterChild(page,'Mia');
  assert.equal(await page.evaluate(()=>progress.coins),8);
  await backToProfile(page);
  await openAdminFromProfile(page);
  await page.click('#adminLogoutBtn');
  await page.click('#adminBackBtn');
  await page.reload();
  await page.waitForSelector('#resumeAccount');
  assert.equal(await page.locator('.profile-card').count(),0);
  await page.click('#resumeAccount');
  await submit('eule','Test-Login-Eule-45');
  await page.waitForSelector('#adminPanel:not([hidden])');
  assert.match(await page.innerText('#adminContent'),/Jonas/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
});

test('Ein bestehender Einzelzugang behält beim ersten Kontowechsel seine Kinder',async t=>{
  const {page}=await openApp(t);
  await addChild(page,'Alex',8);
  await backToProfile(page);
  // Datenformat vor der Einführung mehrerer Konten.
  await page.evaluate(()=>{
    const old=JSON.parse(localStorage.getItem('lernwelt-v2'));
    delete old.otherAccounts;
    delete old.children[0].locked;
    localStorage.setItem('lernwelt-v2',JSON.stringify(old));
  });
  await page.reload();
  await page.click('#pickAdminBtn');
  await page.click('[data-access=create]');
  assert.equal(await page.locator('#adminGate a[href="/admin"]').count(),0);
  await page.fill('#adminUser','testkonto');
  await page.fill('#adminPin','Reh-am-Waldrand-47');
  await page.fill('#repeatAccess','Reh-am-Waldrand-47');
  await page.click('#adminLoginForm button[type=submit]');
  await page.waitForSelector('#adminPanel:not([hidden])');
  assert.equal(await page.locator('.admin-child').count(),0);
  const stored=await page.evaluate(()=>localStorage.getItem('lernwelt-v2'));
  assert.ok(!stored.includes('Alex'));
  await page.click('#adminLogoutBtn');
  await page.reload();
  await page.click('#resumeAccount');
  await adminLogin(page);
  assert.match(await page.innerText('#adminContent'),/Alex/);
  await page.click('[data-admin-tab="einstellungen"]');
  assert.equal(await page.locator('#adminContent a[href="/admin"]').innerText(),'Verwaltung');
  await page.fill('#credUser','TESTKONTO');
  await page.fill('#credPinCur','Test-Login-Dachs-92');
  await page.click('#credsForm button[type=submit]');
  await page.waitForSelector('#credsMsg:not([hidden])');
  assert.match(await page.innerText('#credsMsg'),/vergeben/);
});

test('Abmeldung schützt Namen und Geburtstag auch nach Neuladen und bei beschädigten Daten',async t=>{
  const {page}=await openApp(t);
  await addChild(page,'TestBirke',7);
  await backToProfile(page);
  await page.evaluate(()=>{
    const data=JSON.parse(localStorage.getItem('lernwelt-v2'));
    delete data.children[0].locked;
    localStorage.setItem('lernwelt-v2',JSON.stringify(data));
  });
  await page.reload();
  await openAdminFromProfile(page);
  await page.click('#adminLogoutBtn');
  await page.waitForSelector('#adminLoginForm');
  const snapshot=await page.evaluate(()=>localStorage.getItem('lernwelt-v2'));
  assert.ok(!snapshot.includes('TestBirke') && !snapshot.includes(birthForAge(7)));
  const parsed=JSON.parse(snapshot);
  const c=parsed.otherAccounts[0].children[0];
  assert.ok(c.locked.body && c.locked.iv);
  c.locked.body='AAAA';
  await page.evaluate(value=>localStorage.setItem('lernwelt-v2',value),JSON.stringify(parsed));
  await page.reload();
  await page.click('#resumeAccount');
  await page.fill('#adminUser','admin');
  await page.fill('#adminPin','Test-Login-Dachs-92');
  await page.click('#adminLoginForm button[type=submit]');
  await page.waitForSelector('#adminError:not([hidden])');
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('lernwelt-v2'))),parsed);
  await page.evaluate(value=>localStorage.setItem('lernwelt-v2',value),snapshot);
  await page.reload();
  await page.click('#resumeAccount');
  await adminLogin(page);
  assert.match(await page.innerText('#adminContent'),/TestBirke/);
});

test('Zentrale Abmeldung sperrt beide offenen Admin-Tabs',async t=>{
  const fs=require('node:fs');
  const dir=fs.mkdtempSync(join(require('node:os').tmpdir(),'lf-tabs-'));
  const password=require('node:crypto').randomBytes(24).toString('hex');
  const srv=require('./server.cjs').createServer({directory:dir,password});
  await new Promise(resolve=>srv.listen(0,'127.0.0.1',resolve));
  const ctx=await browser.newContext();
  t.after(async()=>{
    await ctx.close();
    await new Promise(resolve=>srv.close(resolve));
    fs.unlinkSync(join(dir,'lernfuchs.sqlite'));
    fs.rmdirSync(dir);
  });
  const url='http://127.0.0.1:'+srv.address().port+'/admin';
  const first=await ctx.newPage(),second=await ctx.newPage();
  await first.goto(url);
  await first.fill('#user','Admin');
  await first.fill('#password',password);
  await first.click('#login button');
  await first.waitForSelector('#logout');
  await second.goto(url);
  await second.waitForSelector('#logout');
  await first.click('#logout');
  await Promise.all([first,second].map(p=>p.waitForSelector('#login',{timeout:5000})));
  assert.equal(await second.locator('#panel').count(),0);
});

test('Registrierung ohne Admin über Startseite und Verwaltung, auch mit altem PIN-Konto',async t=>{
  const {page}=await openApp(t);
  await page.goto(base+'admin');
  await page.click('a[href="/app#elternkonto"]');
  await page.waitForSelector('#repeatAccess');
  await page.evaluate(()=>{
    localStorage.setItem('lernwelt-v2',JSON.stringify({
      admin:{username:'Alt',pin:'7359'},children:[{id:'x',name:'Birke',birthdate:'2018-01-01'}]
    }));
  });
  await page.reload();
  await page.click('#createParent');
  await page.fill('#adminUser','NeuesKonto');
  await page.fill('#adminPin','Neuer-Zugang-321');
  await page.fill('#repeatAccess','Neuer-Zugang-321');
  await page.click('#adminLoginForm button');
  await page.waitForSelector('#childForm');
  const data=await page.evaluate(()=>localStorage.getItem('lernwelt-v2'));
  assert.ok(!data.includes('Birke'));
  assert.equal(JSON.parse(data).children.length,0);
  await page.click('#adminLogoutBtn');
  await page.reload();
  await page.click('#resumeAccount');
  await page.fill('#adminUser','Alt');
  await page.fill('#adminPin','7359');
  await page.click('#adminLoginForm button');
  await page.waitForSelector('#adminPanel:not([hidden])');
  assert.match(await page.innerText('#adminContent'),/Birke/);
});
