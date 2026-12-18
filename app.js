(function () {
  "use strict";

  const { CATEGORIES, THEMES, GAMES, PUZZLE_PICS } = window.LERN_APP;
  const D = window.LERN_DATA;

  const APP_KEY = "lernwelt-v2";
  const CHILD_PREFIX = "lernwelt-v2:child:";
  const LEGACY_KEY = "lernwelt-v1";
  const LEGACY_PIP_KEY = "lernfuchs-v1";
  const PIP_PREFIX = "lernpip-v1:child:";
  const PIP_LEGACY_KEY = "lernfuchs-classic-v1";
  const PIP_CLAIM_KEY = "lernpip-v1:legacy-claimed";
  const GOAL = 10;
  const GAME_COUNT = GAMES.length;
  const HOME_TITLE = "Lernfuchs – Lernen & Spielen";
  const PIP_TITLE = "Lernfuchs – Pips Bergpfad";
  const CAT_COLORS = { sprache: "#ff8a65", schreiben: "#b07cff", zahlen: "#4fa8ff", wissen: "#4fbf7f", welt: "#2fb8b0", denken: "#ffb020", alltag: "#ff6f91" };
  const AVATARS = ["🦊", "🐼", "🦁", "🐯", "🐰", "🐸", "🐨", "🐙", "🦄", "🚀", "🌈", "⭐", "🐶", "🐱", "🐧", "🦕", "🌸", "⚽", "🎨", "🧸"];
  const FLAG_STEPS = [{ answered: 10, correct: 8 }, { answered: 30, correct: 24 }, { answered: 60, correct: 48 }];
  const DEFAULT_ADMIN = { username: "admin", pin: "", speech: true, lockedThemes: [] };
  const RESUME_KINDS = ["quiz", "order", "shop", "puzzle"];
  const COINS = [500, 200, 100, 50];

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const ESC_MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const esc = value => String(value == null ? "" : value).replace(/[&<>"']/g, ch => ESC_MAP[ch]);
  const isEmojiOnly = text => /^[\p{Extended_Pictographic}\uFE0F\u200D\s]+$/u.test(String(text).trim());
  const random = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const shuffle = list => {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = random(0, i);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const speechOK = "speechSynthesis" in window && typeof window.SpeechSynthesisUtterance === "function";
  const SPEECH_LANG = "de-CH";

  let stage, homeView, playView, profileView, adminView, pipRoot, treasureModal, themeModal, treasureBody, themeBody, factorSelect;
  let foxCompanion, foxBubble;
  let audioCtx = null;
  let toastTimer = null;

  let voice = null;
  let lastFocus = null;
  let storageBroken = false;

  const ui = { filter: "all", query: "", ageFilter: "all", ageFit: true, browseCat: "sprache" };
  const SHORT_CATS = { sprache: "Sprache", schreiben: "Schreiben", zahlen: "Zahlen", wissen: "Wissen", welt: "Welt", denken: "Logik", alltag: "Alltag" };
  const THEME_PREVIEW = {
    fuchs: ["🍂", "✨", "🦊"], eis: ["❄️", "⛄", "❄️"], ozean: ["🐠", "🫧", "🐟"],
    dino: ["🌿", "🦕", "🌋"], zauber: ["✨", "🦄", "🌙"], bauernhof: ["☁️", "🐮", "🌻"],
    rennbahn: ["🏁", "🏎️", "⚡"], regenbogen: ["🌈", "🎈", "💖"], weltraum: ["🚀", "🪐", "⭐"]
  };
  let session = null;

  /* ================= HELPERS: DATUM & ALTER ================= */

  function todayKey() {
    const d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function parseBirthdate(str) {
    if (typeof str !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return null;
    const parts = str.split("-").map(Number);
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    if (dt.getFullYear() !== parts[0] || dt.getMonth() !== parts[1] - 1 || dt.getDate() !== parts[2]) return null;
    if (dt.getTime() > Date.now()) return null;
    if (parts[0] < 2000) return null;
    return dt;
  }

  function calcAge(birthdate) {
    const b = parseBirthdate(birthdate);
    if (!b) return null;
    const now = new Date();
    let age = now.getFullYear() - b.getFullYear();
    const md = now.getMonth() - b.getMonth();
    if (md < 0 || (md === 0 && now.getDate() < b.getDate())) age -= 1;
    return Math.max(0, age);
  }

  function formatBirthdate(str) {
    const b = parseBirthdate(str);
    if (!b) return "";
    return String(b.getDate()).padStart(2, "0") + "." + String(b.getMonth() + 1).padStart(2, "0") + "." + b.getFullYear();
  }

  function ageProfile(age) {
    if (age == null) {
      return { key: "standard", name: "Schlauer Fuchs", range: "5–6 Jahre", options: 3, autoRead: true, maxAge: 6, catchSpeed: 1 };
    }
    if (age <= 4) return { key: "mini", name: "Kleiner Fuchs", range: "3–4 Jahre", options: 2, autoRead: true, maxAge: 5, catchSpeed: 0.85 };
    if (age <= 6) return { key: "schlau", name: "Schlauer Fuchs", range: "5–6 Jahre", options: 3, autoRead: true, maxAge: 6, catchSpeed: 1 };
    if (age <= 8) return { key: "gross", name: "Grosser Fuchs", range: "7–8 Jahre", options: 3, autoRead: false, maxAge: 8, catchSpeed: 1.1 };
    return { key: "profi", name: "Lernprofi", range: "9+ Jahre", options: 3, autoRead: false, maxAge: 8, catchSpeed: 1.25 };
  }

  /* ================= STORAGE: APP & KINDER ================= */

  function safeParse(raw) {
    try { return JSON.parse(raw); } catch (e) { return undefined; }
  }

  function newChildId() {
    return "k" + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36);
  }

  function defaultApp() {
    return {
      version: 2,
      children: [],
      activeChildId: "",
      lastTheme: "fuchs",
      admin: { username: DEFAULT_ADMIN.username, pin: "", verifier: "", speech: true, lockedThemes: [] }
    };
  }

  function normalizeApp(raw) {
    const base = defaultApp();
    if (!raw || typeof raw !== "object") return base;
    if (Array.isArray(raw.children)) {
      base.children = raw.children.filter(c => c && typeof c === "object" && typeof c.id === "string").map(c => ({
        id: String(c.id).slice(0, 40),
        ...(c.locked ? {locked:c.locked} : {}),
        name: String(c.name == null ? "Kind" : c.name).trim().slice(0, 24) || "Kind",
        birthdate: parseBirthdate(c.birthdate) ? c.birthdate : "",
        avatar: AVATARS.includes(c.avatar) ? c.avatar : "🦊",
        createdAt: Number(c.createdAt) || 0
      })).slice(0, 12);
    }
    const ids = new Set(base.children.map(c => c.id));
    base.activeChildId = ids.has(raw.activeChildId) ? raw.activeChildId : "";
    const validThemes = new Set(THEMES.map(t => t.id));
    base.lastTheme = validThemes.has(raw.lastTheme) ? raw.lastTheme : "fuchs";
    const a = raw.admin && typeof raw.admin === "object" ? raw.admin : {};
    base.admin = {
      username: typeof a.username === "string" && a.username.trim() ? a.username.trim().slice(0, 24) : DEFAULT_ADMIN.username,
      verifier: typeof a.verifier==="string" && /^[A-Za-z0-9+/]{22}==\.[A-Za-z0-9+/]{43}=$/.test(a.verifier) ? a.verifier : "",
      pin: !a.verifier && a.pin!=="1234" && typeof a.pin === "string" && /^\d{4,8}$/.test(a.pin) ? a.pin : DEFAULT_ADMIN.pin,
      ...(a.pendingRekey===true?{pendingRekey:true}:{}),
      ...(a.legacyPin===true?{legacyPin:true}:{}),
      speech: a.speech !== false,
      lockedThemes: Array.isArray(a.lockedThemes) ? [...new Set(a.lockedThemes.filter(id => validThemes.has(id) && id !== "fuchs"))] : []
    };
    return base;
  }

  function defaultChildState() {
    return {
      version: 2,
      stars: 0,
      theme: "fuchs",
      sound: true,
      stickers: [],
      played: {},
      favorites: [],
      daily: { date: todayKey(), count: 0 },
      themesUsed: ["fuchs"],
      settings: { factor: 0 },
      mistakes: [],
      catStats: {},
      totals: { answered: 0, correct: 0 },
      resume: null
    };
  }

  // Nur Darstellungen zulassen, die der lokale Aufgabengenerator erzeugt.
  const graphicTags = new Set(["span","div","b","svg","circle","line","text","rect","polygon","path"]);
  const graphicAttrs = new Set(["class","role","aria-label","aria-hidden","viewBox","x","y","x1","y1","x2","y2","cx","cy","r","width","height","rx","ry","d","points","text-anchor"]);
  function validGraphic(markup) {
    if (markup == null || markup === "") return true;
    if (typeof markup !== "string" || markup.length > 12000) return false;
    const template = document.createElement("template");
    template.innerHTML = markup;
    const nodes = template.content.querySelectorAll("*");
    if (nodes.length > 150) return false;
    for (const node of nodes) {
      if (!graphicTags.has(node.localName)) return false;
      for (const {name,value} of node.attributes) {
        if (name === "style" && /^(?:color|background):#[0-9a-f]{6}$/i.test(value)) continue;
        if (name === "fill" && value === "currentColor") continue;
        if (!graphicAttrs.has(name) || value.length > 2048) return false;
      }
    }
    return true;
  }
  function validSavedTask(t,kind) {
    const list=(v,max)=>Array.isArray(v)&&v.length>0&&v.length<=max;
    const text=v=>typeof v==="string"&&v.length<=512;
    const scalar=v=>text(v)||Number.isFinite(v);
    if(!t || typeof t!=="object" || !text(t.question)) return false;
    if(kind==="puzzle") return [2,3].includes(t.rows)&&[2,3].includes(t.cols)&&Number.isInteger(t.picIndex)&&!!PUZZLE_PICS[t.picIndex];
    if(kind==="order") return list(t.steps,10)&&list(t.order,10)&&t.steps.length===t.order.length&&
      t.steps.every(s=>s&&text(s.text)&&text(s.emoji)&&t.order.includes(s.text))&&t.order.every(text);
    if(kind==="shop"){
      const product=p=>p&&text(p.name)&&text(p.emoji);
      return list(t.list,6)&&list(t.shelf,12)&&t.shelf.every(product)&&
        t.list.every(p=>product(p)&&[1,2].includes(p.qty)&&Number.isSafeInteger(p.priceCents))&&
        Number.isSafeInteger(t.totalCents)&&t.totalCents>0&&t.totalCents<100000;
    }
    if(kind!=="quiz" || !scalar(t.answer) || !list(t.options,10) || !validGraphic(t.promptHTML)) return false;
    return t.options.every(o=>scalar(o)||(o&&scalar(o.value??o.text)&&validGraphic(o.html))) &&
      t.options.some(o=>String(o.value??o.text??o)===String(t.answer));
  }

  function normalizeResume(r, validIds) {
    if (!r || typeof r !== "object" || !validIds.has(r.gameId)) return null;
    const game = GAMES.find(g=>g.id===r.gameId);
    if (r.restart || !RESUME_KINDS.includes(game.kind) || !Array.isArray(r.tasks) ||
        r.tasks.length>game.maxStars || !r.tasks.every(t=>validSavedTask(t,game.kind))) {
      return { gameId: r.gameId, restart: true };
    }
    if (!Array.isArray(r.tasks) || !r.tasks.length || !Number.isFinite(Number(r.index))) return { gameId: r.gameId, restart: true };
    return {
      gameId: r.gameId,
      tasks: r.tasks,
      index: Math.max(0, Math.min(r.tasks.length - 1, Math.floor(Number(r.index)))),
      stars: Math.max(0, Math.floor(Number(r.stars) || 0))
    };
  }

  function normalizeChildState(raw) {
    const base = defaultChildState();
    if (!raw || typeof raw !== "object") return base;
    const validIds = new Set(GAMES.map(g => g.id));
    const validThemes = new Set(THEMES.map(t => t.id));
    base.stars = Number.isFinite(Number(raw.stars)) && Number(raw.stars) > 0 ? Math.floor(Number(raw.stars)) : 0;
    base.theme = validThemes.has(raw.theme) ? raw.theme : "fuchs";
    base.sound = raw.sound !== false;
    if(raw.collectionUnlocked===true) base.collectionUnlocked=true;
    base.stickers = Array.isArray(raw.stickers) ? [...new Set(raw.stickers.filter(id => validIds.has(id)))] : [];
    base.favorites = Array.isArray(raw.favorites) ? [...new Set(raw.favorites.filter(id => validIds.has(id)))] : [];
    if (raw.played && typeof raw.played === "object") {
      for (const id of Object.keys(raw.played)) {
        if (!validIds.has(id)) continue;
        const p = raw.played[id] || {};
        base.played[id] = {
          runs: Math.max(0, Math.floor(Number(p.runs) || 0)),
          best: Math.max(0, Math.floor(Number(p.best) || 0)),
          last: Number(p.last) || 0
        };
      }
    }
    base.daily = raw.daily && raw.daily.date === todayKey()
      ? { date: raw.daily.date, count: Math.max(0, Math.floor(Number(raw.daily.count) || 0)) }
      : { date: todayKey(), count: 0 };
    base.themesUsed = Array.isArray(raw.themesUsed) ? [...new Set(raw.themesUsed.filter(id => validThemes.has(id)))] : [];
    if (!base.themesUsed.includes(base.theme)) base.themesUsed.push(base.theme);
    if (!base.themesUsed.includes("fuchs")) base.themesUsed.push("fuchs");
    base.settings = { factor: Math.max(0, Math.min(10, Math.floor(Number(raw.settings && raw.settings.factor) || 0))) };
    base.mistakes = Array.isArray(raw.mistakes)
      ? raw.mistakes.slice(0,24).filter(m => m && validIds.has(m.gameId) && validSavedTask(m.task,"quiz"))
          .map(m => ({ gameId: m.gameId, task: m.task, key: String(m.key || ""), ts: Number(m.ts) || 0 }))
      : [];
    base.catStats = {};
    if (raw.catStats && typeof raw.catStats === "object") {
      for (const c of CATEGORIES) {
        const s = raw.catStats[c.id];
        if (s && typeof s === "object") {
          base.catStats[c.id] = {
            answered: Math.max(0, Math.floor(Number(s.answered) || 0)),
            correct: Math.max(0, Math.floor(Number(s.correct) || 0))
          };
        }
      }
    }
    base.totals = {
      answered: Math.max(0, Math.floor(Number(raw.totals && raw.totals.answered) || 0)),
      correct: Math.max(0, Math.floor(Number(raw.totals && raw.totals.correct) || 0))
    };
    base.resume = normalizeResume(raw.resume, validIds);
    return base;
  }

  function loadChildState(id) {
    try {
      const raw = window.localStorage.getItem(CHILD_PREFIX + id);
      if (raw != null) {
        const parsed = safeParse(raw);
        if (parsed !== undefined) return normalizeChildState(parsed);
      }
    } catch (e) { /* storage blocked */ }
    return defaultChildState();
  }

  const backupKey=id=>"lernwelt-backup:"+id;
  function snapshot(id, force=false) {
    try {
      const key=backupKey(id);
      const old=safeParse(localStorage.getItem(key)||"null");
      if(!force && old?.day===todayKey() && Date.now()-old.time<3600000) return;
      const child=localStorage.getItem(CHILD_PREFIX+id);
      const pip=localStorage.getItem(PIP_PREFIX+id);
      if(!child || !safeParse(child) || (pip && !safeParse(pip))) return;
      const data=JSON.stringify({day:todayKey(),time:Date.now(),child,pip});
      if(data.length<160000 && (force || data.length<80000)) localStorage.setItem(key,data);
    } catch { /* Bei Platzmangel hat der aktuelle Stand Vorrang. */ }
  }
  function backupPanel(id) {
    try {
      const b=safeParse(localStorage.getItem(backupKey(id))||"null");
      if(!b || !Number.isFinite(b.time)) return "";
      return '<details class="admin-block"><summary>Lokale Sicherung vom '+esc(new Date(b.time).toLocaleString("de-CH"))+'</summary>'+
        '<p>Ersetzt Lernfortschritt und Münzen dieses Kindes. Die Sicherung liegt nur in diesem Browser.</p>'+
        '<button type="button" class="btn btn-soft" id="restoreChild">Diesen Stand wiederherstellen</button></details>';
    } catch { return ""; }
  }
  function restoreChild(id) {
    if(!childById(id) || !confirm("Aktuellen Fortschritt durch die Sicherung ersetzen?")) return;
    try {
      const b=JSON.parse(localStorage.getItem(backupKey(id)));
      const child=JSON.stringify(normalizeChildState(JSON.parse(b.child)));
      if(b.pip!==null && (typeof b.pip!=="string" || !JSON.parse(b.pip))) throw Error();
      const old=localStorage.getItem(CHILD_PREFIX+id);
      localStorage.setItem(CHILD_PREFIX+id,child);
      try {
        if(b.pip===null) localStorage.removeItem(PIP_PREFIX+id);
        else localStorage.setItem(PIP_PREFIX+id,b.pip);
      } catch(error) {
        if(old===null) localStorage.removeItem(CHILD_PREFIX+id);
        else localStorage.setItem(CHILD_PREFIX+id,old);
        throw error;
      }
      renderAdminContent();
      showToast("Sicherung wiederhergestellt");
    } catch { showToast("Wiederherstellung fehlgeschlagen"); }
  }
  function saveChildStateTo(id, childState) {
    snapshot(id);
    try { window.localStorage.setItem(CHILD_PREFIX + id, JSON.stringify(childState)); } catch (e) { /* ignore */ }
  }

  function migrateLegacy() {
    let legacy = null;
    let pip = null;
    let pipClassic = null;
    try {
      const raw = window.localStorage.getItem(LEGACY_KEY);
      if (raw) {
        const parsed = safeParse(raw);
        if (parsed && typeof parsed === "object") legacy = parsed;
      }
      const pipRaw = window.localStorage.getItem(LEGACY_PIP_KEY);
      if (pipRaw) {
        const parsed = safeParse(pipRaw);
        if (parsed && typeof parsed === "object") pip = parsed;
      }
      const classicRaw = window.localStorage.getItem(PIP_LEGACY_KEY);
      if (classicRaw) {
        const parsed = safeParse(classicRaw);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) pipClassic = parsed;
      }
    } catch (e) { return null; }
    if (!legacy && !pip && !pipClassic) return null;
    const freshApp = defaultApp();
    const child = { id: newChildId(), name: "Mein Kind", birthdate: "", avatar: "🦊", createdAt: Date.now() };
    freshApp.children.push(child);
    let st = defaultChildState();
    if (legacy) {
      const source = {};
      ["stars", "theme", "sound", "stickers", "played", "favorites", "daily", "themesUsed", "settings"].forEach(k => {
        if (Object.prototype.hasOwnProperty.call(legacy, k)) source[k] = legacy[k];
      });
      st = normalizeChildState(source);
      if (Number.isFinite(Number(legacy.stars)) && Number(legacy.stars) > st.stars) st.stars = Math.floor(Number(legacy.stars));
    } else if (pipClassic && Number.isFinite(Number(pipClassic.stars))) {
      st.stars = Math.max(0, Math.floor(Number(pipClassic.stars)));
    } else if (pip && Number.isFinite(Number(pip.stars))) {
      st.stars = Math.max(0, Math.floor(Number(pip.stars)));
    }
    if (pipClassic) {
      const classicStars = Number.isFinite(Number(pipClassic.stars)) ? Math.max(0, Math.floor(Number(pipClassic.stars))) : 0;
      if (classicStars > st.stars) st.stars = classicStars;
      if (pipClassic.day === new Date().toDateString() && Number.isFinite(Number(pipClassic.daily))) {
        const classicDaily = Math.max(0, Math.floor(Number(pipClassic.daily)));
        if (classicDaily > st.daily.count) st.daily = { date: todayKey(), count: classicDaily };
      }
    }
    freshApp.lastTheme = st.theme;
    saveChildStateTo(child.id, st);
    try {
      if (pipClassic && window.localStorage.getItem(PIP_PREFIX + child.id) == null) {
        window.localStorage.setItem(PIP_PREFIX + child.id, JSON.stringify({ ...pipClassic, stars: st.stars, daily: st.daily.count, day: new Date().toDateString() }));
        window.localStorage.setItem(PIP_CLAIM_KEY, child.id);
      }
      window.localStorage.setItem(APP_KEY, JSON.stringify(freshApp));
    } catch (e) { /* ignore */ }
    return freshApp;
  }

  let otherAccounts=[];
  let familySnapshot=null;
  function loadApp() {
    let raw = null;
    try { raw = window.localStorage.getItem(APP_KEY); } catch (e) { return defaultApp(); }
    if(raw==null){
      const migrated=migrateLegacy();
      try {familySnapshot=localStorage.getItem(APP_KEY);} catch {}
      return migrated || defaultApp();
    }
    familySnapshot=raw;
    const parsed = safeParse(raw);
    if (parsed === undefined) { storageBroken = true; return defaultApp(); }
    if(Array.isArray(parsed?.otherAccounts)){
      otherAccounts=parsed.otherAccounts.map(raw=>{
        const family=normalizeApp(raw);
        if(family.children.every(c=>c.locked)){
          family.children=family.children.map(({id,locked})=>({id,locked}));
        }
        return family;
      });
      if(otherAccounts.some(family=>!family.admin.verifier)) storageBroken=true;
    }
    return normalizeApp(parsed);
  }

  function saveApp() {
    if (storageBroken) return;
    try { writeFamily(app,otherAccounts); } catch (e) { /* ignore */ }
  }

  function saveState() {
    if (!activeChild) return;
    app.lastTheme = state.theme;
    saveChildStateTo(activeChild.id, state);
    saveApp();
  }

  /* ================= PIP-BERGPHAD: BRÜCKE & FORTSCHRITT PRO KIND ================= */

  function readPipBlob(childId) {
    try {
      const raw = window.localStorage.getItem(PIP_PREFIX + childId);
      if (raw == null) return null;
      const parsed = safeParse(raw);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
    } catch (e) { return null; }
  }

  function dailyForState(st) {
    return st && st.daily && st.daily.date === todayKey() ? Math.max(0, Math.floor(Number(st.daily.count) || 0)) : 0;
  }

  // Sterne und Tagesziel gehören dem R2-Kindzustand. Höhere Pip-Werte (z. B. aus der
  // Klassik-Übernahme) werden übernommen, damit nie Fortschritt verloren geht.
  function absorbPipState(childId, blob) {
    const st = loadChildState(childId);
    let stars = Math.max(0, Math.floor(Number(st.stars) || 0));
    let daily = dailyForState(st);
    let changed = false;
    if (blob && Number.isFinite(Number(blob.stars))) {
      const blobStars = Math.max(0, Math.floor(Number(blob.stars)));
      if (blobStars > stars) { stars = blobStars; changed = true; }
    }
    if (blob && blob.day === new Date().toDateString() && Number.isFinite(Number(blob.daily))) {
      const blobDaily = Math.max(0, Math.floor(Number(blob.daily)));
      if (blobDaily > daily) { daily = blobDaily; changed = true; }
    }
    if (changed) {
      st.stars = stars;
      st.daily = { date: todayKey(), count: daily };
      saveChildStateTo(childId, st);
      if (activeChild && activeChild.id === childId) {
        state.stars = st.stars;
        state.daily = st.daily;
      }
    }
    return { stars, daily };
  }

  function claimLegacyPip() {
    if (!app.children.length) return;
    try {
      if (window.localStorage.getItem(PIP_CLAIM_KEY)) return;
      const legacy = window.localStorage.getItem(PIP_LEGACY_KEY);
      if (!legacy) return;
      const parsed = safeParse(legacy);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return;
      const first = app.children[0];
      const canon = absorbPipState(first.id, parsed);
      const existing = readPipBlob(first.id);
      let blob;
      if (existing) {
        blob = existing;
        for (const key of ["played", "likes", "trails"]) {
          const oldList = Array.isArray(parsed[key]) ? parsed[key] : [];
          const curList = Array.isArray(blob[key]) ? blob[key] : [];
          blob[key] = [...new Set([...curList, ...oldList])];
        }
        if (!Number.isFinite(Number(blob.coins)) && Number.isFinite(Number(parsed.coins))) blob.coins = Math.max(0, Math.floor(Number(parsed.coins)));
        if (parsed.climbs && typeof parsed.climbs === "object" && !Array.isArray(parsed.climbs)) {
          if (!blob.climbs || typeof blob.climbs !== "object" || Array.isArray(blob.climbs)) blob.climbs = {};
          for (const key of Object.keys(parsed.climbs)) if (!(key in blob.climbs)) blob.climbs[key] = parsed.climbs[key];
        }
        if ((!blob.best || typeof blob.best !== "object") && parsed.best && typeof parsed.best === "object") blob.best = parsed.best;
        if (!Array.isArray(blob.errors) && Array.isArray(parsed.errors)) blob.errors = parsed.errors;
      } else {
        blob = parsed;
      }
      blob.stars = canon.stars;
      blob.daily = canon.daily;
      blob.day = new Date().toDateString();
      window.localStorage.setItem(PIP_PREFIX + first.id, JSON.stringify(blob));
      window.localStorage.setItem(PIP_CLAIM_KEY, first.id);
    } catch (e) { /* ignore */ }
  }

  function pipDataFor(childId) {
    const blob = readPipBlob(childId);
    if (!blob) return null;
    const arr = v => (Array.isArray(v) ? v : []);
    const climbs = blob.climbs && typeof blob.climbs === "object" ? blob.climbs : {};
    let cleared = arr(blob.trails).length;
    for (const key of Object.keys(climbs)) {
      const c = climbs[key];
      if (c && Number.isFinite(Number(c.cleared))) cleared += Math.max(0, Math.floor(Number(c.cleared)));
    }
    return {
      blob,
      coins: Number.isFinite(Number(blob.coins)) ? Math.max(0, Math.floor(Number(blob.coins))) : 4,
      cleared,
      classicPlayed: arr(blob.played).length,
      trails: arr(blob.trails).length
    };
  }

  function syncPipCounters(stars, daily) {
    if (!activeChild) return;
    const s = Math.max(0, Math.floor(Number(stars) || 0));
    const d = Math.max(0, Math.floor(Number(daily) || 0));
    let changed = false;
    if (s > state.stars) { state.stars = s; changed = true; }
    if (!state.daily || state.daily.date !== todayKey()) { state.daily = { date: todayKey(), count: 0 }; changed = true; }
    if (d > state.daily.count) { state.daily.count = d; changed = true; }
    if (!changed) return;
    saveChildStateTo(activeChild.id, state);
    saveApp();
    updateHeader();
    updateDailyUI();
    if (document.body.dataset.view === "home" && !session) updateHeroPersonal();
  }

  function savePipProgress(progress) {
    if (!activeChild || !progress || typeof progress !== "object") return false;
    snapshot(activeChild.id);
    syncPipCounters(progress.stars, progress.daily);
    const canonical = { ...progress, stars: state.stars, daily: dailyForState(state), day: new Date().toDateString() };
    progress.stars = canonical.stars;
    progress.daily = canonical.daily;
    progress.day = canonical.day;
    let ok = true;
    try { window.localStorage.setItem(PIP_PREFIX + activeChild.id, JSON.stringify(canonical)); }
    catch (e) { ok = false; }
    return ok;
  }

  let app = loadApp();
  let state = defaultChildState();
  let activeChild = null;
  let adminAuthed = false;
  let adminTab = "kinder";
  let adminReturn = "profile";
  let pendingNewChild = false;
  let adminFormOpen = false;
  let adminEditingId = null;
  let adminAvatarSel = "🦊";
  let adminDeleteId = null;
  let adminProgressId = "";
  let adminResetConfirm = false;

  function childById(id) {
    return app.children.find(c => c.id === id) || null;
  }

  /* Die App-Hälften sprechen nur über diese Brücke miteinander. */
  window.LernBridge = {
    guide(text) { pipTip=text; if(document.body.dataset.view==="pip") refreshGuide(); },
    hasChild() { return !!activeChild; },
    loadPip(childId) {
      const blob = readPipBlob(childId) || {};
      const canon = absorbPipState(childId, blob);
      return { ...blob, stars: canon.stars, daily: canon.daily, day: new Date().toDateString() };
    },
    savePip(progress) { return savePipProgress(progress); },
    collectionUnlocked() { return !!activeChild && state.collectionUnlocked===true; },
    getStars() { return activeChild ? state.stars : 0; },
    getDaily() {
      if (!activeChild) return 0;
      if (!state.daily || state.daily.date !== todayKey()) return 0;
      return state.daily.count;
    },
    openLernwelt() { openLernwelt(); },
    speechAllowed() { return app.admin.speech !== false && (!activeChild || state.sound !== false); }
  };

  function currentAge() {
    return activeChild ? calcAge(activeChild.birthdate) : null;
  }

  function currentProf() {
    return ageProfile(currentAge());
  }

  // Das aktive Konto bleibt für vorhandene Installationen im bisherigen Format.
  // Inaktive Konten und der Wechsel werden gemeinsam in einem Schreibvorgang gesichert.
  let accessMode="login";
  const needsSetup=()=>accessMode==="create";
  const accountName=name=>name.trim().normalize("NFC").toLowerCase();
  function accounts(){
    return app.admin.verifier || app.admin.pin ? [app,...otherAccounts] : otherAccounts;
  }
  function findAccount(user){
    return accounts().find(item=>accountName(item.admin.username)===accountName(user));
  }
  function writeFamily(current,others){
    if(storageBroken || localStorage.getItem(APP_KEY)!==familySnapshot)
      throw Error("Kontostand hat sich geändert");
    const next=JSON.stringify({...current,otherAccounts:others});
    localStorage.setItem(APP_KEY,next);
    familySnapshot=next;
  }
  // A different PBKDF2 salt domain separates this key from the stored login verifier.
  let profileKey=null;
  async function familyKey(password,verifier){
    const bytes=new TextEncoder();
    const base=await crypto.subtle.importKey("raw",bytes.encode(password),"PBKDF2",false,["deriveKey"]);
    return crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",iterations:600000,
      salt:bytes.encode("lernwelt/private/v1/"+verifier.split(".")[0])},base,
      {name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
  }
  const pack=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
  const unpack=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  function cipherParams(id,iv){
    return {name:"AES-GCM",iv,additionalData:new TextEncoder().encode("child/v1/"+id)};
  }
  async function protectChild(key,child){
    const {locked,...data}=child;
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const body=await crypto.subtle.encrypt(cipherParams(data.id,iv),key,new TextEncoder().encode(JSON.stringify(data)));
    return {...data,locked:{iv:pack(iv),body:pack(body)}};
  }
  async function openFamily(family,key){
    const children=await Promise.all(family.children.map(async c=>{
      if(!c.locked) return protectChild(key,c);
      const data=await crypto.subtle.decrypt(cipherParams(c.id,unpack(c.locked.iv)),key,unpack(c.locked.body));
      const original=JSON.parse(new TextDecoder().decode(data));
      if(original.id!==c.id) throw Error("Ungültiges Profil");
      return {...original,locked:c.locked};
    }));
    return {...family,children};
  }
  function inactive(family){
    if(family.children.some(c=>!c.locked)) throw Error("Zuerst anmelden");
    return {...family,activeChildId:"",children:family.children.map(({id,locked})=>({id,locked}))};
  }
  // Old releases kept a PBKDF2 verifier but no encrypted copy. Use the
  // verifier once as a wrapping secret and persist only its domain-separated
  // digest. The next successful login reseals with the normal password key.
  async function migrationDigest(verifier){
    const data=new TextEncoder().encode("lernwelt/migration/v1/"+verifier);
    return verifier.split(".")[0]+"."+pack(await crypto.subtle.digest("SHA-256",data));
  }
  async function parkLegacy(family){
    if(family.admin.pin){
      const verifier=await newVerifier(family.admin.pin);
      const key=await familyKey(family.admin.pin,verifier);
      const opened=await openFamily(family,key);
      return inactive({...opened,admin:{...family.admin,verifier,pin:"",legacyPin:true}});
    }
    if(family.children.every(c=>c.locked))return inactive(family);
    const verifier=family.admin.verifier;
    const key=await familyKey(verifier,verifier);
    const children=await Promise.all(family.children.map(c=>protectChild(key,c)));
    const admin={...family.admin,verifier:await migrationDigest(verifier),pendingRekey:true};
    return inactive({...family,admin,children});
  }
  function switchFamily(next,previous,key,parked){
    const others=accounts().filter(item=>item!==previous).map(item=>item===app?(parked||inactive(item)):item);
    writeFamily(next,others);
    profileKey=key;
    otherAccounts=others;
    app=next;
    activeChild=null;
    state=defaultChildState();
    adminProgressId="";
    adminEditingId=adminDeleteId=null;
    adminFormOpen=adminResetConfirm=false;
    adminAvatarSel="🦊";
    $("#profileGrid").replaceChildren();
    applyTheme(app.lastTheme,{save:false});
  }
  function signOut(){
    clearTimeout(adminTimer);
    adminAuthed=false;
    pendingNewChild=false;
    accessMode="login";
    try { switchFamily(defaultApp(),null,null); }
    catch { showToast("Abmelden nicht gespeichert. Bitte lade die Seite neu."); }
    renderAdmin();
  }

  async function derivePassword(password, salt) {
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
    const bytes = await crypto.subtle.deriveBits({
      name:"PBKDF2", hash:"SHA-256", iterations:600000, salt:Uint8Array.from(atob(salt), c=>c.charCodeAt(0))
    }, key, 256);
    return salt+"."+btoa(String.fromCharCode(...new Uint8Array(bytes)));
  }
  function newVerifier(password) {
    return derivePassword(password,btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))));
  }
  let adminTimer;
  function renewAdmin() {
    clearTimeout(adminTimer);
    if(adminAuthed) adminTimer=setTimeout(signOut,300000);
  }
  window.addEventListener("storage",e=>{
    if(e.key!==APP_KEY && e.key!==null) return;
    const next=localStorage.getItem(APP_KEY);
    if(next===familySnapshot) return;
    const record=safeParse(next||"null");
    const other=record?.admin;
    if(!other || other.username!==app.admin.username || other.verifier!==app.admin.verifier ||
        other.pin!==app.admin.pin || JSON.stringify(record.children)!==JSON.stringify(app.children) ||
        JSON.stringify(record.otherAccounts||[])!==JSON.stringify(otherAccounts)){
      location.reload();
      return;
    }
    familySnapshot=next;
  });
  function storeAccess(user,verifier,key,children) {
    const admin={...app.admin,username:user,verifier,pin:""};
    if(verifier!==app.admin.verifier) delete admin.legacyPin;
    writeFamily({...app,admin,children},otherAccounts);
    profileKey=key;
    app.children=children;
    app.admin=admin;
  }
  async function unlock(form,user,password){
    const lock="lernwelt-access";
    const status=safeParse(localStorage.getItem(lock)||"{}")||{};
    const setup=needsSetup();
    if(!setup && Date.now()<status.until) return "Bitte warte noch "+Math.ceil((status.until-Date.now())/1000)+" Sekunden.";
    if(!user || !password) return "Bitte gib Benutzername und Passwort ein.";
    if(setup && (user.length<3 || user.length>24 || password.trim().length<12 || password.length>128))
      return "Wähle einen Namen mit 3 bis 24 Zeichen und ein Passwort ab 12 Zeichen.";
    if(setup && password!==form.querySelector("#repeatAccess").value) return "Die Passwörter stimmen nicht überein.";
    const target=findAccount(user);
    if(setup && target) return "Dieser Benutzername ist schon vergeben. Melde dich an oder wähle einen anderen Namen.";
    const verifier=setup || target?.admin.pin ? await newVerifier(password) :
      await derivePassword(password,target?.admin.verifier.split(".")[0] || "AAAAAAAAAAAAAAAAAAAAAA==");
    if(!form.isConnected || form.closest("[hidden]")) return "Bitte erneut öffnen.";
    const valid=setup || (target && (target.admin.pin ? password===target.admin.pin :
      (target.admin.pendingRekey ? await migrationDigest(verifier) : verifier)===target.admin.verifier));
    if(!valid){
      const count=(Number(status.count)||0)+1;
      localStorage.setItem(lock,JSON.stringify({count,until:count>=5?Date.now()+Math.min(300000,30000*(count-4)):0}));
      return "Zugangsdaten stimmen nicht.";
    }
    const fresh=accounts().length ? defaultApp() : app;
    const next=setup ? {...fresh,admin:{...fresh.admin,username:user,verifier,pin:""}} : target;
    const key=await familyKey(password,verifier);
    const rekey=next.admin.pendingRekey;
    const opened=await openFamily(next,rekey ? await familyKey(verifier,verifier) : key);
    if(rekey){
      opened.children=await Promise.all(opened.children.map(c=>protectChild(key,c)));
      opened.admin={...opened.admin};
      delete opened.admin.pendingRekey;
    }
    opened.admin={...opened.admin,pin:"",verifier,...(opened.admin.pin?{legacyPin:true}:{})};
    const parked=target!==app && (app.admin.verifier || app.admin.pin) ? await parkLegacy(app) : null;
    if(!form.isConnected || form.closest("[hidden]")) return "Bitte erneut öffnen.";
    switchFamily(opened,target,key,parked);
    accessMode="login";
    if(!setup)localStorage.removeItem(lock);
    return "";
  }

  /* ================= SOUND & SPRECHEN ================= */

  function audio() {
    if (!state.sound) return null;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();
      return audioCtx;
    } catch (e) { return null; }
  }

  function tone(freq, delay, dur, type, vol) {
    const ctx = audio();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    } catch (e) { /* ignore audio errors */ }
  }

  const sfx = {
    click() { tone(620, 0, 0.07, "triangle", 0.07); },
    flip() { tone(430, 0, 0.08, "sine", 0.07); },
    correct() { tone(523.25, 0, 0.12, "sine", 0.11); tone(659.25, 0.09, 0.12, "sine", 0.11); tone(783.99, 0.18, 0.2, "sine", 0.12); },
    wrong() { tone(300, 0, 0.14, "triangle", 0.08); tone(215, 0.12, 0.2, "triangle", 0.07); },
    star() { tone(880, 0, 0.1, "sine", 0.09); tone(1174.66, 0.07, 0.16, "sine", 0.08); },
    finish() { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, i * 0.11, 0.24, "triangle", 0.1)); }
  };

  function hasSpeechEngine() {
    return speechOK || !!(window.LernfuchsSpeech && typeof window.LernfuchsSpeech.serverReady === "function" && window.LernfuchsSpeech.serverReady());
  }

  function speechAllowed() {
    return hasSpeechEngine() && app.admin.speech !== false;
  }

  function pickVoice() {
    if (!speechOK) return null;
    try {
      if (window.LernfuchsSpeech && typeof window.LernfuchsSpeech.pickVoice === "function") {
        voice = window.LernfuchsSpeech.pickVoice(SPEECH_LANG);
        return voice;
      }
      const voices = window.speechSynthesis.getVoices() || [];
      voice = voices.find(v => /^de[-_]CH/i.test(v.lang)) || voices.find(v => /^de/i.test(v.lang)) || null;
    } catch (e) { voice = null; }
    return voice;
  }

  function speechVoiceHint() {
    if (app.admin.speech === false) return "Vorlesen ist im Erwachsenenbereich ausgeschaltet.";
    if (!speechOK) return "Vorlesen ist auf diesem Gerät nicht verfügbar.";
    const engine = window.LernfuchsSpeech;
    const v = pickVoice();
    if (v && engine && engine.isSwissVoice(v)) {
      return "Gerätestimme: " + v.name + " (" + String(v.lang || "de-CH").replace("_", "-") + ").";
    }
    return "Die echte Schweizerdeutsch-Stimme ist auf dem Server nicht eingerichtet. Als Rückfall nutzt dieses Gerät «" + (v ? v.name + " (" + String(v.lang || "").replace("_", "-") + ")" : "die Standardstimme") + "».";
  }

  function updateSpeechVoiceHint() {
    const el = $("#setSpeechVoice");
    if (!el) return;
    const engine = window.LernfuchsSpeech;
    const write = info => {
      if (!el.isConnected) return;
      if (info && info.configured) {
        el.textContent = "Echte Schweizerdeutsch-Stimme aktiv («" + (info.dialectName || "Schweizerdeutsch") + "», Suisse Speech). Texte werden nur zum Vorlesen an Suisse Speech gesendet.";
      } else {
        el.textContent = speechVoiceHint();
      }
    };
    write(null);
    if (engine && typeof engine.ttsInfo === "function") {
      Promise.resolve(engine.ttsInfo()).then(write).catch(() => {});
    }
  }

  function cancelSpeech() {
    if (window.LernfuchsSpeech && typeof window.LernfuchsSpeech.stop === "function") {
      try { window.LernfuchsSpeech.stop(); return; } catch (e) { /* ignore */ }
    }
    if (!speechOK) return;
    try { window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  }

  function speakText(text) {
    if (!hasSpeechEngine() || !text || app.admin.speech === false || !state || !state.sound) return;
    cancelSpeech();
    if (window.LernfuchsSpeech && typeof window.LernfuchsSpeech.speak === "function") {
      try { window.LernfuchsSpeech.speak(text, SPEECH_LANG); return; } catch (e) { /* ignore */ }
    }
    if (!speechOK) return;
    try {
      const u = new window.SpeechSynthesisUtterance(text);
      u.rate = 0.85;
      u.pitch = 1.05;
      if (window.LernfuchsSpeech && typeof window.LernfuchsSpeech.applyVoice === "function") {
        window.LernfuchsSpeech.applyVoice(u, SPEECH_LANG);
      } else {
        const v = voice || pickVoice();
        if (v) u.voice = v;
        u.lang = v ? String(v.lang || SPEECH_LANG).replace("_", "-") : SPEECH_LANG;
      }
      window.speechSynthesis.speak(u);
    } catch (e) { /* ignore */ }
  }

  function scheduleAutoRead(text) {
    if (!session || !text) return;
    const prof = session.prof || ageProfile(null);
    if (!prof.autoRead || !speechAllowed() || !state.sound) return;
    session.timers.push(setTimeout(() => {
      if (session && !session.done && !session.answered) speakText(text);
    }, 420));
  }

  /* ================= LERNFUCHS-BEGLEITER ================= */

  function homeGreeting() {
    return activeChild ? "Hallo, " + activeChild.name + "!" : "Hallo!";
  }

  function kindHelp(kind) {
    const map = {
      quiz: "Lies die Frage oder tippe auf Vorlesen und wähle dann die richtige Antwort.",
      trace: "Spure die Punkte mit dem Finger nach. „Zeig mir wie“ zeigt dir ein Beispiel.",
      build: "Tippe die Buchstaben in der richtigen Reihenfolge an.",
      memory: "Tippe auf zwei Karten und finde gleiche Bildpaare.",
      order: "Tippe die Schritte von 1 bis zum Schluss in der richtigen Reihenfolge an.",
      shop: "Lege die Produkte vom Einkaufszettel in den Korb und bezahle dann mit Münzen.",
      puzzle: "Ziehe ein Teil auf ein anderes – oder tippe zwei Teile an, um sie zu tauschen.",
      catch: "Bewege den Korb mit den Knöpfen oder tippe in die Spur und fange die richtige Antwort."
    };
    return map[kind] || "";
  }

  function foxTipForGame(game) {
    if (!game) return "";
    if (game.id === "wiederholen") return "Fehler wiederholen: Hier kommen Aufgaben, die noch nicht geklappt haben. Beim zweiten Mal schaffst du sie bestimmt!";
    return game.title + ": " + game.desc + " " + kindHelp(game.kind);
  }

  let pipTip="";
  let quiet=false;
  function foxContextTip() {
    const view=document.body.dataset.view;
    if(view==="profile" && !app.admin.verifier && otherAccounts.length) return "Bitte einen Erwachsenen, sich anzumelden.";
    if(view==="profile") return app.children.length
      ? "Tippe auf dein Bild. Dann zeige ich dir deine Lernwelten."
      : "Erstelle zusammen mit einem Erwachsenen dein erstes Profil.";
    if(view==="admin") {
      if(!adminAuthed) return needsSetup()?"Erstelle dein eigenes Konto für diesen Browser.":"Melde dich mit deinem Elternzugang an.";
      if(adminTab==="fortschritt") return "Wähle ein Kind aus, um Fortschritte und Sicherungen zu sehen.";
      if(adminTab==="einstellungen") return "Hier kannst du das Vorlesen und die Designs einstellen.";
      return adminFormOpen?"Wähle ein Bild und einen Spitznamen für dein Kind.":"Über „Neues Kind“ legst du ein weiteres Profil an.";
    }
    if(view==="pip") return pipTip;
    if(view==="home") return "Such dir ein Spiel aus. Mit den Filtern findest du dein Lieblingsthema.";
    if(view==="play" && session){
      if(session.done) return "Runde geschafft! Schau dir deine Sterne an oder übe noch einmal.";
      if(session.answered) return session.index+1>=session.total?"Gut gemacht! Schau dir dein Ergebnis an.":"Gut gemacht! Jetzt geht es zur nächsten Aufgabe.";
      if(session.game.kind==="quiz" && session.firstTry===false) return "Noch ein Versuch. Vergleiche die übrigen Antworten.";
      return kindHelp(session.game.kind)||session.game.desc;
    }
    return "";
  }

  // Freie Plätze im normalen Seitenfluss. Vor der ersten Aufgabe steht die
  // Hilfe beim Lernziel, beim Spielen in der Nähe der jeweiligen Aufgabe.
  function perch(view) {
    const pip=view==="pip";
    const lesson=pip && !$("#play").hidden;
    const catchGame=pip && !$("#catcher").hidden;
    let anchor;
    let side=false;
    if(view==="profile") anchor=$("#profileView .profile-head");
    else if(view==="admin") anchor=$("#adminGate");
    else if(view==="home") anchor=$("#homeView .hero");
    else if(view==="play") { anchor=$("#gameStage"); side=true; }
    else if(catchGame) anchor=$("#catchInfo");
    else if(lesson) { anchor=$("#panel"); side=true; }
    else if(pip) {
      anchor=$("#content .pathFlow, #content .worlds-all, #content .shelves, #content .board");
      side=!!$("#content .pathFlow, #content .board");
      if(!anchor) anchor=$("#content");
    }
    if(!anchor) return;
    const moved=anchor.previousElementSibling!==foxCompanion;
    if(moved) anchor.before(foxCompanion);
    foxCompanion.classList.toggle("east",side);
    foxCompanion.classList.toggle("resting",view==="admin" || view==="play" || lesson || catchGame || (pip && !!$("#content .board")));
  }
  function refreshGuide() {
    if(!foxCompanion) return;
    const view=document.body.dataset.view;
    perch(view);
    const tip=foxContextTip();
    foxCompanion.classList.toggle("won",/^(Gut gemacht|Geschafft|Richtig|Jetzt hast|Runde geschafft|Gut geübt)/.test(tip));
    const el=$("#foxBubbleText");
    if(el.textContent!==tip) el.textContent=tip;
    const collapsed=quiet || !tip || (view==="profile" && !foxCompanion.classList.contains("talking"));
    foxBubble.hidden=collapsed;
    foxCompanion.hidden=false;
    $("#foxBtn").setAttribute("aria-expanded",String(!collapsed));
    $("#foxSpeakBtn").hidden=!activeChild || !speechAllowed() || view==="admin";
    foxCompanion.classList.toggle("folded",collapsed);
  }
  function foxHide() {
    foxCompanion?.classList.remove("talking");
    if(foxBubble) foxBubble.hidden=true;
  }
  function updateFoxVisibility() {
    refreshGuide();
  }

  function speakBubble() {
    if (!foxBubble || foxBubble.hidden) return;
    if (!hasSpeechEngine()) { showToast("Vorlesen ist auf diesem Gerät nicht verfügbar."); return; }
    if (app.admin.speech === false) { showToast("Vorlesen ist im Erwachsenenbereich ausgeschaltet."); return; }
    if (!state.sound || !activeChild) { showToast("🔇 Ton ist aus – schalte ihn oben ein, um vorzulesen."); return; }
    const text = $("#foxBubbleText");
    if (text && text.textContent) speakText(text.textContent);
  }

  /* ================= THEME, HEADER & TAGESZIEL ================= */

  function themeAllowed(id) {
    return id === "fuchs" || !app.admin.lockedThemes.includes(id);
  }

  /* Jedes Design bekommt eine eigene, bewegte Welt: Schnee, Fische, Sterne, Dinos, Rennautos … */
  function renderThemeScene(id) {
    const back = $("#themeScene"), front = $("#themeSceneFront");
    if (!back) return;
    const b = [], f = [];
    const add = (arr, cls, vars, text) => arr.push('<span class="' + cls + '" style="' + vars + '">' + (text || "") + "</span>");
    const v = (i, m, extra) => "left:" + ((i * 37 + 5) % 100) + "%;" + (extra || "");
    if (id === "eis") {
      const flakes = ["❄", "❅", "❆", "•", "❄", "✦"];
      for (let i = 0; i < 28; i += 1) add(b, "flake" + (i % 3 === 0 ? " big" : ""), "left:" + ((i * 37 + 5) % 100) + "%;--dur:" + (7 + (i * 5) % 9) + "s;--delay:-" + ((i * 17) % 14) + "s;--size:" + (10 + (i * 7) % 16) + "px;--drift:" + (-40 + (i * 23) % 80) + "px", flakes[i % flakes.length]);
      for (let i = 0; i < 10; i += 1) add(f, "flake flake-front", "left:" + ((i * 41 + 11) % 100) + "%;--dur:" + (5 + (i * 3) % 6) + "s;--delay:-" + ((i * 19) % 10) + "s;--size:" + (8 + (i * 5) % 10) + "px;--drift:" + (-30 + (i * 13) % 60) + "px", i % 2 ? "❄" : "❅");
      b.push('<i class="drift d1"></i><i class="drift d2"></i><i class="drift d3"></i><span class="scene-deco deco-a">⛄</span><span class="scene-deco deco-b">🐧</span><span class="scene-deco deco-c">🌲</span>');
    } else if (id === "ozean") {
      b.push('<i class="ray r1"></i><i class="ray r2"></i><i class="ray r3"></i><i class="seabed"></i>');
      for (let i = 0; i < 6; i += 1) b.push('<i class="weed w' + i + '"></i>');
      const fish = ["🐠", "🐟", "🐡", "🐬", "🐢", "🦈", "🐠"];
      fish.forEach((em, i) => add(b, "fish " + (i % 2 ? "fish-rl" : "fish-lr"), "top:" + (8 + i * 12) + "%;--dur:" + (18 + i * 5) + "s;--delay:-" + (i * 6) + "s;--size:" + (26 + (i % 3) * 12) + "px;--wave:" + (10 + (i * 7) % 20) + "px", em));
      add(b, "jelly", "left:82%;top:16%;--dur:9s", "🪼");
      for (let i = 0; i < 18; i += 1) add(b, "bubble", "left:" + ((i * 29 + 7) % 96) + "%;--dur:" + (7 + (i * 4) % 9) + "s;--delay:-" + ((i * 13) % 12) + "s;--size:" + (6 + (i * 5) % 18) + "px;--sway:" + (-20 + (i * 11) % 40) + "px");
      for (let i = 0; i < 7; i += 1) add(f, "bubble bubble-front", "left:" + ((i * 43 + 17) % 96) + "%;--dur:" + (6 + (i * 3) % 6) + "s;--delay:-" + ((i * 17) % 9) + "s;--size:" + (8 + (i * 4) % 12) + "px;--sway:" + (-16 + (i * 9) % 32) + "px");
      [["🐠", 20, 28, -3, 24], ["🐟", 54, 34, -13, 22], ["🐡", 78, 24, -21, 26]].forEach(([em, top, dur, delay, size]) => add(f, "fish fish-front fish-lr", "top:" + top + "%;--dur:" + dur + "s;--delay:" + delay + "s;--size:" + size + "px;--wave:12px", em));
    } else if (id === "weltraum") {
      b.push('<i class="nebula n1"></i><i class="nebula n2"></i>');
      for (let i = 0; i < 44; i += 1) add(b, "star" + (i % 4 === 0 ? " star-big" : ""), "left:" + ((i * 53 + 3) % 100) + "%;top:" + ((i * 29 + 7) % 100) + "%;--dur:" + (2 + (i * 3) % 5) + "s;--delay:-" + ((i * 7) % 6) + "s");
      ["🪐", "🌕", "🌍"].forEach((em, i) => add(b, "planet p" + i, "--dur:" + (9 + i * 4) + "s", em));
      add(b, "comet c1", "", ""); add(b, "comet c2", "", "");
      add(b, "rocket", "left:8%;top:14%;--dur:14s", "🚀");
      for (let i = 0; i < 8; i += 1) add(f, "star star-front", "left:" + ((i * 47 + 9) % 100) + "%;top:" + ((i * 31 + 13) % 100) + "%;--dur:" + (3 + (i * 2) % 4) + "s;--delay:-" + i + "s");
    } else if (id === "dino") {
      b.push('<i class="scene-sun"></i><i class="scene-volcano"></i><i class="scene-jungle"></i>');
      for (let i = 0; i < 5; i += 1) b.push('<i class="smoke sm' + i + '"></i>');
      for (let i = 0; i < 11; i += 1) add(b, "leaf", "left:" + ((i * 43 + 5) % 100) + "%;--dur:" + (8 + (i * 3) % 8) + "s;--delay:-" + ((i * 11) % 10) + "s;--size:" + (16 + (i * 5) % 14) + "px;--drift:" + (-50 + (i * 17) % 100) + "px", i % 2 ? "🍃" : "🌿");
      add(b, "dino d1", "left:2%;bottom:2%;--dur:7s", "🦕"); add(b, "dino d2", "right:2%;bottom:2%;--dur:8s", "🦖");
      for (let i = 0; i < 4; i += 1) add(f, "leaf leaf-front", "left:" + ((i * 37 + 15) % 100) + "%;--dur:" + (7 + i) + "s;--delay:-" + (i * 2) + "s;--size:" + (14 + i * 2) + "px;--drift:" + (-30 + i * 20) + "px", "🍃");
    } else if (id === "zauber") {
      b.push('<i class="moon"></i><i class="castle"></i>');
      for (let i = 0; i < 32; i += 1) add(b, "spark" + (i % 3 === 0 ? " spark-gold" : ""), "left:" + ((i * 47 + 5) % 100) + "%;top:" + ((i * 31 + 9) % 90) + "%;--dur:" + (2 + (i * 3) % 4) + "s;--delay:-" + ((i * 5) % 5) + "s", i % 4 === 0 ? "✦" : (i % 4 === 1 ? "✨" : "·"));
      for (let i = 0; i < 12; i += 1) add(b, "firefly", "left:" + ((i * 59 + 7) % 100) + "%;top:" + (20 + (i * 23) % 65) + "%;--dur:" + (6 + (i * 3) % 6) + "s;--delay:-" + i + "s;--dx:" + (-30 + (i * 13) % 60) + "px;--dy:" + (-20 - (i * 7) % 40) + "px");
      add(b, "unicorn", "left:70%;top:10%;--dur:8s", "🦄");
      for (let i = 0; i < 6; i += 1) add(f, "spark spark-front", "left:" + ((i * 41 + 13) % 100) + "%;top:" + ((i * 37 + 11) % 95) + "%;--dur:" + (3 + i % 3) + "s;--delay:-" + i + "s", i % 2 ? "✦" : "✨");
    } else if (id === "bauernhof") {
      b.push('<i class="scene-sun sun-rays"></i><i class="barn"></i><i class="hills"></i><i class="fence"></i>');
      for (let i = 0; i < 4; i += 1) add(b, "cloud cl" + i, "left:" + (i * 27 - 6) + "%;top:" + (6 + (i % 2) * 9) + "%;--dur:" + (58 + i * 18) + "s;--delay:-" + (i * 16) + "s", "☁️");
      for (let i = 0; i < 5; i += 1) add(b, "fly", "left:" + ((i * 39 + 12) % 90) + "%;top:" + (30 + (i * 17) % 45) + "%;--dur:" + (7 + i * 2) + "s;--delay:-" + (i * 2) + "s;--dx:" + (30 + i * 12) + "px;--dy:" + (-18 - i * 4) + "px", i % 2 ? "🦋" : "🐝");
      add(b, "cow", "right:3%;bottom:12%;--dur:6s", "🐄");
      for (let i = 0; i < 3; i += 1) add(f, "fly fly-front", "left:" + (25 + i * 25) + "%;top:" + (35 + i * 10) + "%;--dur:" + (8 + i) + "s;--delay:-" + (i * 2) + "s;--dx:" + (30 + i * 16) + "px;--dy:" + (-20 - i * 6) + "px", "🦋");
    } else if (id === "rennbahn") {
      b.push('<i class="checker-top"></i><i class="road"></i><i class="cone co1"></i><i class="cone co2"></i>');
      for (let i = 0; i < 10; i += 1) add(b, "speedline sl" + (i % 3), "top:" + (6 + i * 9) + "%;--dur:" + (2.4 + (i % 4) * 0.5) + "s;--delay:-" + ((i * 0.7) % 3) + "s;--len:" + (40 + (i * 13) % 60) + "px");
      add(b, "flag", "right:3%;top:22%;--dur:2.4s", "🏁"); add(b, "flag f2", "left:4%;top:56%;--dur:3s", "🏁");
      for (let i = 0; i < 5; i += 1) add(f, "speedline sl-front", "top:" + (12 + i * 18) + "%;--dur:" + (1.8 + i * 0.3) + "s;--delay:-" + (i * 0.5) + "s;--len:" + (50 + i * 8) + "px");
    } else if (id === "regenbogen") {
      b.push('<i class="rainbow-arc"></i><i class="cloud-bank cb1"></i><i class="cloud-bank cb2"></i>');
      for (let i = 0; i < 4; i += 1) add(b, "cloud cl" + i, "left:" + (i * 28 - 8) + "%;top:" + (8 + (i % 2) * 8) + "%;--dur:" + (52 + i * 16) + "s;--delay:-" + (i * 15) + "s", "☁️");
      const floats = ["🎈", "💖", "⭐", "🌈", "🫧", "✨"];
      for (let i = 0; i < 12; i += 1) add(b, "floaty", "left:" + ((i * 37 + 6) % 94) + "%;top:" + (20 + (i * 29) % 65) + "%;--dur:" + (6 + (i * 3) % 6) + "s;--delay:-" + ((i * 5) % 8) + "s;--dx:" + (-14 + (i * 7) % 28) + "px;--size:" + (16 + (i * 5) % 14) + "px", floats[i % floats.length]);
      for (let i = 0; i < 6; i += 1) add(f, "floaty floaty-front", "left:" + ((i * 43 + 11) % 94) + "%;top:" + (12 + i * 14) + "%;--dur:" + (5 + i % 3) + "s;--delay:-" + i + "s;--dx:" + (-12 + i * 5) + "px;--size:" + (14 + (i % 3) * 4) + "px", i % 2 ? "✨" : "💖");
    } else {
      b.push('<i class="scene-hill h1"></i><i class="scene-hill h2"></i>');
      for (let i = 0; i < 10; i += 1) add(b, "leaf", "left:" + ((i * 43 + 8) % 100) + "%;--dur:" + (9 + (i * 3) % 8) + "s;--delay:-" + ((i * 11) % 10) + "s;--size:" + (15 + (i * 5) % 12) + "px;--drift:" + (-45 + (i * 19) % 90) + "px", i % 3 === 0 ? "🍂" : (i % 3 === 1 ? "🍁" : "🌿"));
      for (let i = 0; i < 9; i += 1) add(b, "firefly ff", "left:" + ((i * 53 + 9) % 96) + "%;top:" + (22 + (i * 27) % 60) + "%;--dur:" + (6 + (i * 3) % 5) + "s;--delay:-" + i + "s;--dx:" + (-22 + (i * 11) % 44) + "px;--dy:" + (-16 - (i * 5) % 30) + "px");
      for (let i = 0; i < 5; i += 1) add(f, "spark front-spark", "left:" + ((i * 41 + 7) % 96) + "%;top:" + (15 + (i * 21) % 70) + "%;--dur:" + (3 + i % 3) + "s;--delay:-" + i + "s", "✨");
    }
    back.className = "theme-scene scene-" + id;
    if (front) front.className = "theme-scene-front front-" + id;
    back.innerHTML = b.join("");
    if (front) front.innerHTML = f.join("");
  }

  function applyTheme(id, opts) {
    opts = opts || {};
    let theme = THEMES.find(t => t.id === id && themeAllowed(t.id)) || THEMES[0];
    document.documentElement.dataset.theme = theme.id;
    renderThemeScene(theme.id);
    document.dispatchEvent(new CustomEvent("lernfuchs:theme", { detail: theme.id }));
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme.themeColor);
    if (activeChild) {
      state.theme = theme.id;
      if (!state.themesUsed.includes(theme.id)) state.themesUsed.push(theme.id);
    }
    app.lastTheme = theme.id;
    const greeting = $("#heroGreeting");
    if (greeting) greeting.textContent = theme.greeting;
    const text = $("#heroText");
    if (text) text.textContent = theme.text;
    const mascot = $("#heroMascot");
    if (mascot) mascot.textContent = theme.mascot;
    const float = $("#heroFloat");
    if (float) float.innerHTML = theme.floaters.map((f, i) => '<span style="--i:' + i + '" aria-hidden="true">' + f + "</span>").join("");
    const tLabel = $("#themeBtnLabel");
    if (tLabel) tLabel.textContent = "Design";
    const themeBtn = $("#themeBtn");
    if (themeBtn) themeBtn.setAttribute("aria-label", "Design wählen. Aktuell: " + theme.name);
    if (opts.save !== false) {
      if (activeChild) saveState();
      else saveApp();
    }
    if (session && session.game.kind === "trace" && !session.done && session.trace) renderTraceCanvas();
  }

  function updateHeader() {
    const view = document.body.dataset.view || "profile";
    const count = $("#starCount");
    if (count) count.textContent = activeChild ? state.stars : 0;
    const soundBtn = $("#soundBtn");
    if (soundBtn) {
      soundBtn.setAttribute("aria-pressed", state.sound ? "true" : "false");
      const label = $("#soundLabel");
      if (label) label.textContent = state.sound ? "Ton an" : "Ton aus";
      soundBtn.hidden = !activeChild || view === "admin" || view === "profile";
    }
    const pbtn = $("#profileBtn");
    if (pbtn) {
      pbtn.hidden = !activeChild || view === "profile" || view === "admin";
      if (activeChild) {
        const nm = $("#profileBtnName");
        if (nm) nm.textContent = activeChild.name;
        pbtn.setAttribute("aria-label", "Profil wechseln. Aktuell: " + activeChild.name);
      }
    }
    const themeBtn = $("#themeBtn");
    if (themeBtn) themeBtn.hidden = !activeChild || view === "admin" || view === "profile";
    const treasureBtn = $("#treasureBtn");
    if (treasureBtn) treasureBtn.hidden = !activeChild || view === "admin" || view === "profile";
    const readBtn = $("#readBtn");
    if (readBtn) readBtn.hidden = !speechAllowed();
    const foxSpeak = $("#foxSpeakBtn");
    if (foxSpeak) foxSpeak.hidden = !speechAllowed();
    if (window.PipWorld && typeof window.PipWorld.refreshSpeech === "function") {
      try { window.PipWorld.refreshSpeech(); } catch (e) { /* ignore */ }
    }
    updateFoxVisibility();
  }

  function updateDailyUI() {
    if (!activeChild) return;
    if (!state.daily || state.daily.date !== todayKey()) state.daily = { date: todayKey(), count: 0 };
    const fill = $("#dailyFill");
    const text = $("#dailyText");
    const shown = Math.min(state.daily.count, GOAL);
    if (fill) fill.style.width = Math.round(shown / GOAL * 100) + "%";
    if (text) text.textContent = state.daily.count >= GOAL ? "🎉 Tagesziel geschafft!" : shown + " von " + GOAL + " Aufgaben";
    const goal = $("#dailyGoal");
    if (goal) goal.classList.toggle("done", state.daily.count >= GOAL);
  }

  function countDaily(n) {
    if (!activeChild) return;
    if (!state.daily || state.daily.date !== todayKey()) state.daily = { date: todayKey(), count: 0 };
    state.daily.count += n || 1;
    updateDailyUI();
    saveState();
  }

  function awardStar() {
    if (!activeChild) return;
    state.stars += 1;
    if (session) session.stars += 1;
    updateHeader();
    pulseStars();
    if (session) updateProgress();
    saveState();
  }

  function pulseStars() {
    const el = $("#sessionStars");
    if (!el) return;
    el.classList.remove("bump");
    void el.offsetWidth;
    el.classList.add("bump");
  }

  function showToast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2800);
  }

  /* ================= DIALOGE ================= */

  function openDialog(dialog) {
    if (!dialog) return;
    lastFocus = document.activeElement;
    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
  }

  function closeDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.close === "function" && dialog.open) dialog.close();
    else dialog.removeAttribute("open");
  }

  function closeAllModals() {
    closeDialog(treasureModal);
    closeDialog(themeModal);
  }

  /* ================= SCHATZKISTE & DESIGN-MODAL ================= */

  function totalFlags() {
    return CATEGORIES.reduce((n, c) => n + catFlags(c.id), 0);
  }

  function renderTreasure() {
    if (!treasureBody) return;
    const validIds = new Set(GAMES.map(g => g.id));
    const stickers = state.stickers.filter(id => validIds.has(id));
    const playedIds = state.collectionUnlocked ? [...validIds] : Object.keys(state.played).filter(id => validIds.has(id) && state.played[id].runs > 0);
    const rounds = playedIds.reduce((n, id) => n + (state.played[id]?.runs || 0), 0);
    const themesUsed = Math.max(1, state.themesUsed.length);
    const flags = totalFlags();
    const badges = [
      ["🎈", "Erstes Spiel geschafft", rounds >= 1],
      ["⭐", "25 Sterne gesammelt", state.stars >= 25],
      ["🌟", "100 Sterne gesammelt", state.stars >= 100],
      ["💫", "250 Sterne gesammelt", state.stars >= 250],
      ["🚩", "Erste Gipfelfahne", flags >= 1],
      ["🏔️", "5 Gipfelfahnen", flags >= 5],
      ["🎮", "3 Spiele ausprobiert", playedIds.length >= 3],
      ["🏆", "10 Spiele ausprobiert", playedIds.length >= 10],
      ["🧭", "30 Spiele ausprobiert", playedIds.length >= 30],
      ["🎨", "3 Designs ausprobiert", themesUsed >= 3],
      ["🎁", "10 Sticker gesammelt", stickers.length >= 10],
      ["👑", "Alle " + GAMES.length + " Sticker", stickers.length >= GAMES.length]
    ];
    if(state.collectionUnlocked) for(const badge of badges) badge[2]=true;
    const stats = [
      [state.stars, "Sterne"],
      [stickers.length + "/" + GAMES.length, "Sticker"],
      [playedIds.length + "/" + GAMES.length, "Spiele"],
      [flags + "/" + (CATEGORIES.length * 3), "Gipfelfahnen"]
    ];
    treasureBody.innerHTML =
      '<div class="stats-row">' + stats.map(s =>
        '<div class="stat-card"><span class="stat-num">' + esc(s[0]) + '</span><span class="stat-label">' + esc(s[1]) + "</span></div>"
      ).join("") + "</div>" +
      (state.collectionUnlocked?'<p class="modal-sub small">Sammlung manuell freigeschaltet</p>':'') +
      '<h3 class="section-title">🏅 Deine Abzeichen</h3>' +
      '<div class="badges">' + badges.map(b =>
        '<span class="badge ' + (b[2] ? "earned" : "locked") + '"><span aria-hidden="true">' + (b[2] ? b[0] : "🔒") + "</span> " + esc(b[1]) + "</span>"
      ).join("") + "</div>" +
      '<h3 class="section-title">🎁 Dein Sticker-Album <span class="title-note">(' + stickers.length + " von " + GAMES.length + ")</span></h3>" +
      '<p class="modal-sub small">Spiele eine Runde fertig – dann bekommst du den Sticker für dieses Spiel.</p>' +
      '<div class="sticker-grid">' + GAMES.map(g => {
        const earned = stickers.includes(g.id);
        return '<div class="sticker ' + (earned ? "earned" : "locked") + '" title="' + esc(earned ? g.title : "Noch nicht freigeschaltet") + '" aria-label="' + esc(g.title + (earned ? " – freigeschaltet" : " – noch offen")) + '">' +
          '<span class="s-emoji" aria-hidden="true">' + (earned ? g.icon : "?") + "</span>" +
          '<span class="s-name">' + (earned ? esc(g.title) : "???") + "</span></div>";
      }).join("") + "</div>";
  }

  function openTreasure() {
    renderTreasure();
    openDialog(treasureModal);
  }

  function renderThemeModal() {
    if (!themeBody) return;
    const unlocked = THEMES.filter(t => themeAllowed(t.id));
    themeBody.innerHTML =
      (unlocked.length < THEMES.length ? '<p class="theme-locked-note">🔒 ' + unlocked.length + " von " + THEMES.length + " Designs sind für dich da." + "</p>" : "") +
      '<div class="theme-grid">' + unlocked.map(t =>
        '<button class="theme-card" type="button" data-theme-pick="' + t.id + '" aria-pressed="' + (state.theme === t.id ? "true" : "false") + '" aria-label="Design ' + esc(t.name) + ", " + esc(t.tag) + ", " + esc(t.ages) + '">' +
        '<span class="theme-preview tp-' + t.id + '"><span class="tp-scene" aria-hidden="true">' +
        (THEME_PREVIEW[t.id] || []).map((e, i) => '<i style="--i:' + i + '">' + e + "</i>").join("") +
        '</span><span class="tp-emoji" aria-hidden="true">' + t.emoji + "</span></span>" +
        '<span class="theme-name">' + esc(t.name) + "</span>" +
        '<span class="theme-tag">' + esc(t.tag) + "</span>" +
        '<span class="theme-check" aria-hidden="true">✓</span></button>'
      ).join("") + "</div>";
  }

  function openThemeModal() {
    if (!activeChild) return;
    renderThemeModal();
    openDialog(themeModal);
  }

  /* ================= GIPFELFAHNEN & FEHLER ================= */

  function catFlags(catId) {
    if(state.collectionUnlocked)return FLAG_STEPS.length;
    const s = (state.catStats && state.catStats[catId]) || { answered: 0, correct: 0 };
    let n = 0;
    for (const f of FLAG_STEPS) {
      if (s.answered >= f.answered && s.correct >= f.correct) n += 1;
    }
    return n;
  }

  function taskKey(t) {
    if (t && t.key) return String(t.key);
    if (!t) return "";
    return [t.question || "", t.promptHTML || t.prompt || "", t.answer == null ? "" : t.answer].join("|");
  }

  function cloneTask(task) {
    try { return JSON.parse(JSON.stringify(task)); } catch (e) { return null; }
  }

  function addMistake(gameId, task) {
    const copy = cloneTask(task);
    if (!copy) return;
    const key = taskKey(task);
    state.mistakes = state.mistakes.filter(m => !(m.gameId === gameId && m.key === key));
    state.mistakes.unshift({ gameId, task: copy, key, ts: Date.now() });
    if (state.mistakes.length > 24) state.mistakes.length = 24;
    saveState();
  }

  function removeMistake(gameId, task) {
    const key = taskKey(task);
    const before = state.mistakes.length;
    state.mistakes = state.mistakes.filter(m => !(m.gameId === gameId && m.key === key));
    if (state.mistakes.length !== before) saveState();
  }

  function completeTask(earned, gameOverride, taskOverride) {
    refreshGuide();
    const game = gameOverride || (session && session.game);
    if (!game || !activeChild) return;
    const task = taskOverride || (session && session.tasks ? session.tasks[session.index] : null);
    const cat = CATEGORIES.some(c => c.id === game.cat) ? game.cat : "denken";
    const before = catFlags(cat);
    state.totals.answered += 1;
    if (earned) state.totals.correct += 1;
    const cs = state.catStats[cat] || (state.catStats[cat] = { answered: 0, correct: 0 });
    cs.answered += 1;
    if (earned) cs.correct += 1;
    if (task && game.kind === "quiz") {
      if (earned || session.review) removeMistake(game.id, task);
      else addMistake(game.id, task);
    }
    const after = catFlags(cat);
    saveResume();
    saveState();
    if (after > before) {
      const catDef = CATEGORIES.find(c => c.id === cat);
      const title = catDef ? catDef.title : cat;
      setTimeout(() => {
        sfx.star();
        showToast("🚩 Neue Gipfelfahne: " + title + "!");
      }, 450);
    }
  }

  /* ================= PROFILANSICHT ================= */

  function hideAllViews() {
    [profileView, adminView, homeView, playView].forEach(v => { if (v) v.hidden = true; });
    if (pipRoot) pipRoot.hidden = true;
  }

  function pausePip() {
    if (window.PipWorld && typeof window.PipWorld.pause === "function") {
      try { window.PipWorld.pause(); } catch (e) { /* ignore */ }
    }
  }

  function showProfileView() {
    pausePip();
    cancelSpeech();
    if (session) { cancelDemo(); clearSessionTimers(); }
    session = null;
    activeChild = null;
    app.activeChildId = "";
    saveApp();
    closeAllModals();
    foxHide();
    hideAllViews();
    document.body.dataset.view = "profile";
    if (profileView) profileView.hidden = false;
    document.title = HOME_TITLE;
    applyTheme(app.lastTheme, { save: false });
    renderProfiles();
    updateHeader();
    window.scrollTo(0, 0);
  }

  /* ================= VEREINTE APP: PIP <-> LERNWELT ================= */

  function openLernwelt() {
    if (!activeChild) return;
    pausePip();
    cancelSpeech();
    if (session) { cancelDemo(); clearSessionTimers(); }
    session = null;
    closeAllModals();
    foxHide();
    hideAllViews();
    document.body.dataset.view = "home";
    if (homeView) homeView.hidden = false;
    document.title = HOME_TITLE;
    renderHome();
    updateHeader();
    window.scrollTo(0, 0);
  }

  function showPipView(fresh) {
    if (!activeChild) { showProfileView(); return; }
    pausePip();
    cancelSpeech();
    if (session) { cancelDemo(); clearSessionTimers(); }
    session = null;
    closeAllModals();
    foxHide();
    [profileView, adminView, homeView, playView].forEach(v => { if (v) v.hidden = true; });
    if (pipRoot) pipRoot.hidden = false;
    document.body.dataset.view = "pip";
    document.title = PIP_TITLE;
    if (window.PipWorld) {
      if (fresh) window.PipWorld.activate(activeChild.id);
      else window.PipWorld.show();
    }
    updateHeader();
    window.scrollTo(0, 0);
  }

  function renderProfiles() {
    const notice = $("#storageNotice");
    if (notice) {
      notice.hidden = !storageBroken;
      if (storageBroken) notice.textContent = "Die gespeicherten Daten konnten nicht gelesen werden. Es wurde nichts überschrieben. Bitte lösche die Webseitendaten dieser Seite im Browser und lade sie neu.";
    }
    const grid = $("#profileGrid");
    if (!grid) return;
    $("#createParent").hidden=!accounts().length && !app.children.length;
    $("#profileView h1").textContent=app.children.length?"Wer lernt heute?":"Hallo, ich bin Fino!";
    if (!app.children.length) {
      if(!app.admin.verifier && otherAccounts.length){
        grid.innerHTML='<div class="profile-empty"><p>Melde dich an, um deine Kinderprofile zu sehen.</p><button class="btn btn-primary" type="button" id="resumeAccount">Anmelden</button></div>';
        return;
      }
      grid.innerHTML = '<div class="profile-empty"><p>Entdecke 12 Lernwelten und 82 Spiele zum Lesen, Rechnen und Staunen.</p>' +
        '<button class="btn btn-primary" type="button" id="firstChildBtn">' + (accounts().length?"Kind hinzufügen":"Elternkonto erstellen") + '</button>' +
        '<div class="profile-note"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/></svg>Mit einem Erwachsenen einrichten</div><button type="button" id="familyAccess">Für Erwachsene</button></div>';
      return;
    }
    grid.innerHTML = app.children.map(c => {
      const st = loadChildState(c.id);
      const age = calcAge(c.birthdate);
      const prof = ageProfile(age);
      const lastId = st.resume ? st.resume.gameId : Object.keys(st.played).sort((a, b) => (st.played[b].last || 0) - (st.played[a].last || 0))[0];
      const lastGame = lastId ? GAMES.find(g => g.id === lastId) : null;
      const pip = pipDataFor(c.id);
      const coins = pip ? pip.coins : 4;
      const cleared = pip ? pip.cleared : 0;
      const ageText = age == null ? "Alter noch offen" : age + " Jahre · " + prof.name;
      const lastLine = cleared > 0
        ? "🏔️ Bergpfad · " + cleared + (cleared === 1 ? " Schritt" : " Schritte")
        : "🏔️ Bergpfad · Startklar";
      const resumeLine = st.resume && lastGame ? "▶️ " + esc(lastGame.title) + " wartet in der Lernwelt" : "";
      return '<button class="profile-card" type="button" data-child="' + esc(c.id) + '" aria-label="Profil von ' + esc(c.name) + ' öffnen">' +
        '<span class="pc-avatar" aria-hidden="true">' + c.avatar + "</span>" +
        '<span class="pc-name">' + esc(c.name) + "</span>" +
        '<span class="pc-age">' + esc(ageText) + "</span>" +
        '<span class="pc-last">' + lastLine + "</span>" +
        (resumeLine ? '<span class="pc-resume">' + resumeLine + "</span>" : "") +
        '<span class="pc-stars">⭐ ' + st.stars + " · 🪙 " + coins + " · 🎁 " + st.stickers.length + "</span></button>";
    }).join("");
  }

  /* ================= KIND EINTRETEN & HOME ================= */

  function enterChild(id) {
    const child = childById(id);
    if (!child) return;
    cancelSpeech();
    if (session) { cancelDemo(); clearSessionTimers(); }
    session = null;
    closeAllModals();
    foxHide();
    activeChild = child;
    app.activeChildId = id;
    saveApp();
    state = loadChildState(id);
    if (app.admin.lockedThemes.includes(state.theme)) { state.theme = "fuchs"; saveState(); }
    if (!state.daily || state.daily.date !== todayKey()) state.daily = { date: todayKey(), count: 0 };
    ui.filter = "all";
    ui.query = "";
    ui.ageFilter = "all";
    ui.ageFit = true;
    ui.browseCat = "sprache";
    const searchInput = $("#searchInput");
    if (searchInput) searchInput.value = "";
    hideAllViews();
    applyTheme(state.theme, { save: false });
    if (pipRoot && window.PipWorld) {
      showPipView(true);
      const token=location.hash.slice(1);
      if(/^[a-f0-9]{48}$/.test(token)){
        crypto.subtle.digest("SHA-256",new TextEncoder().encode(token)).then(bytes=>{
          const digest=Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,"0")).join("");
          if(digest!=="24ee675bf4e2e236b746c9e0a905ba29801b8d6b2b286cae63c9d5add7b8c222" || activeChild!==child)return;
          history.replaceState(null,"",location.pathname);
          const btn=document.createElement("button");
          btn.className="btn btn-primary";
          btn.textContent="Sammlungen einmalig freischalten für "+child.name;
          btn.onclick=()=>{
            if(activeChild!==child || document.body.dataset.view!=="pip" || localStorage.getItem(APP_KEY)!==familySnapshot)return;
            const old=readPipBlob(id);
            if(!old || old.trails?.length!==216)return;
            snapshot(id,true);
            const next={...state,collectionUnlocked:true,stars:Math.max(250,state.stars),
              stickers:GAMES.map(g=>g.id),daily:{date:todayKey(),count:Math.max(GOAL,state.daily.count)}};
            const prev=localStorage.getItem(CHILD_PREFIX+id);
            localStorage.setItem(CHILD_PREFIX+id,JSON.stringify(next));
            try{
              localStorage.setItem(PIP_PREFIX+id,JSON.stringify({...old,stars:next.stars,
                daily:next.daily.count,day:new Date().toDateString(),owned:[0,1,2,3]}));
            }catch(e){localStorage.setItem(CHILD_PREFIX+id,prev);throw e}
            location.reload();
          };
          pipRoot.querySelector(".worlds-all")?.before(btn);
        });
      }
    } else if (state.resume && GAMES.some(g => g.id === state.resume.gameId)) {
      const game = GAMES.find(g => g.id === state.resume.gameId);
      startGame(game.id, { resume: state.resume });
      showToast("Willkommen zurück, " + child.name + "! Du machst bei " + game.title + " weiter.");
    } else {
      document.body.dataset.view = "home";
      if (homeView) homeView.hidden = false;
      document.title = HOME_TITLE;
      renderHome();
      updateHeader();
      window.scrollTo(0, 0);
    }
  }

  function updateAgeBanner() {
    const el = $("#heroAge");
    if (!el) return;
    const age = currentAge();
    const prof = currentProf();
    if (age == null) el.textContent = "Alter im Erwachsenenbereich ergänzen · Standard " + prof.range;
    else el.textContent = "Passt zu " + age + "-Jährigen · " + prof.name + " (" + prof.range + ")";
  }

  function updateHeroPersonal() {
    if (!activeChild) return;
    const title = $("#heroGreeting");
    if (title) title.textContent = "Hallo, " + activeChild.name + "!";
    const lead = $("#heroText");
    if (lead) {
      const prof = currentProf();
      const n = GAMES.filter(g => g.minAge <= prof.maxAge).length;
      lead.textContent = n + " Spiele warten auf dich.";
    }
  }

  function renderContinue() {
    const section = $("#continueSection");
    const list = $("#continueList");
    if (!section || !list) return;
    let html = "";
    if (state.resume) {
      const g = GAMES.find(x => x.id === state.resume.gameId);
      if (g) {
        html += '<button class="continue-chip resume-chip" type="button" data-resume="1">' +
          '<span class="cc-emoji" aria-hidden="true">▶️</span>' +
          '<span class="cc-title">Weiterspielen: ' + esc(g.title) + "</span>" +
          '<span class="cc-best">' + (state.resume.restart ? "Neu starten" : "⭐ " + (state.resume.stars || 0) + " / " + g.maxStars) + "</span></button>";
      }
    }
    const recent = !state.resume ? [] : Object.keys(state.played)
      .filter(id => state.played[id] && state.played[id].runs > 0 && GAMES.some(g => g.id === id))
      .sort((a, b) => (state.played[b].last || 0) - (state.played[a].last || 0))
      .slice(0, 2)
      .filter(id => !state.resume || id !== state.resume.gameId)
      .map(id => GAMES.find(g => g.id === id));
    html += recent.map(g => {
      const p = state.played[g.id];
      return '<button class="continue-chip" type="button" data-play="' + g.id + '">' +
        '<span class="cc-emoji" aria-hidden="true">' + g.icon + "</span>" +
        '<span class="cc-title">' + esc(g.title) + "</span>" +
        '<span class="cc-best">⭐ ' + (p.best || 0) + "/" + g.maxStars + "</span></button>";
    }).join("");
    list.innerHTML = html;
    section.hidden = !html;
  }

  function renderReview() {
    const text = $("#reviewText");
    const btn = $("#reviewBtn");
    if (!text || !btn) return;
    const n = state.mistakes.length;
    const section = $("#reviewSection");
    if (n > 0) {
      if (section) section.hidden = false;
      text.textContent = n === 1 ? "Eine Aufgabe wartet auf dich. Übe sie noch einmal!" : n + " Aufgaben warten auf dich. Übe sie noch einmal!";
      btn.hidden = false;
      btn.disabled = false;
      btn.textContent = "Jetzt üben (" + n + ")";
    } else {
      if (section) section.hidden = true;
      text.textContent = "Noch keine Fehler – super gemacht!";
      btn.hidden = true;
      btn.disabled = true;
    }
  }

  function countFlagsFor(childState, catId) {
    if(childState.collectionUnlocked)return FLAG_STEPS.length;
    const s = (childState.catStats && childState.catStats[catId]) || { answered: 0, correct: 0 };
    let n = 0;
    for (const f of FLAG_STEPS) {
      if (s.answered >= f.answered && s.correct >= f.correct) n += 1;
    }
    return n;
  }

  function renderSummit() {
    const grid = $("#summitGrid");
    const count = $("#summitCount");
    if (!grid) return;
    const total = CATEGORIES.reduce((n, c) => n + catFlags(c.id), 0);
    if (count) count.textContent = total + " von " + (CATEGORIES.length * 3) + " Gipfelfahnen";
    grid.innerHTML = CATEGORIES.map(c => {
      const s = state.catStats[c.id] || { answered: 0, correct: 0 };
      const flags = catFlags(c.id);
      let statusText;
      if (flags >= 3) statusText = "Alle 3 Fahnen! 🏆";
      else {
        const next = FLAG_STEPS[flags];
        const need = Math.max(0, Math.max(next.answered - s.answered, next.correct - s.correct));
        statusText = "Noch " + need + (need === 1 ? " Aufgabe" : " Aufgaben") + " bis Fahne " + (flags + 1);
      }
      return '<button class="summit-card' + (flags >= 3 ? " complete" : "") + '" type="button" data-summit-cat="' + c.id + '" style="--cat:' + CAT_COLORS[c.id] + '" aria-label="' + esc(c.title + ": " + flags + " von 3 Gipfelfahnen. " + statusText) + '">' +
        '<span class="summit-top"><span class="summit-ico" aria-hidden="true">' + c.icon + "</span><span class=\"summit-name\">" + esc(c.title) + "</span></span>" +
        '<span class="summit-mtn" aria-hidden="true">' +
          '<i class="summit-flag' + (flags > 0 ? " won" : "") + '" style="left:6%;top:62%">🚩</i>' +
          '<i class="summit-flag' + (flags > 1 ? " won" : "") + '" style="left:39%;top:36%">🚩</i>' +
          '<i class="summit-flag' + (flags > 2 ? " won" : "") + '" style="left:70%;top:8%">🚩</i>' +
          '<svg viewBox="0 0 120 64" preserveAspectRatio="none"><path d="M4 62 L40 30 L56 44 L84 8 L116 62 Z" fill="var(--surface-3)" stroke="var(--border)" stroke-width="2"/><path d="M10 58 C28 52 32 44 42 36 S62 34 70 22 S84 14 90 10" fill="none" stroke="var(--cat)" stroke-width="3" stroke-dasharray="5 5" stroke-linecap="round"/></svg>' +
        "</span>" +
        '<span class="summit-status">' + esc(statusText) + "</span></button>";
    }).join("");
  }

  function renderChips() {
    const wrap = $("#filterChips");
    if (!wrap) return;
    const prof = currentProf();
    const age = currentAge();
    const fits = g => g.minAge <= prof.maxAge;
    const fitCount = GAMES.filter(fits).length;
    const scope = ui.ageFit && ui.filter !== "fav" ? fits : (() => true);
    const activeCat = ui.filter === "fav" ? "fav" : (ui.filter !== "all" ? ui.filter : ui.browseCat);
    let html = CATEGORIES.map(c =>
      '<button class="chip chip-cat' + (activeCat === c.id ? " is-active" : "") + '" type="button" data-filter="' + c.id + '" aria-pressed="' + (activeCat === c.id ? "true" : "false") + '">' +
      '<span class="chip-ico" aria-hidden="true">' + c.icon + '</span><span class="chip-label">' + esc(SHORT_CATS[c.id] || c.title) + "</span></button>"
    ).join("");
    html += '<button class="chip chip-cat chip-fav' + (activeCat === "fav" ? " is-active" : "") + '" type="button" data-filter="fav" aria-pressed="' + (activeCat === "fav" ? "true" : "false") + '"><span class="chip-ico" aria-hidden="true">💗</span><span class="chip-label">Lieblinge</span></button>';
    html += '<details class="chip-more"><summary>Mehr</summary><div class="chip-more-row">' +
      '<button class="chip chip-util" type="button" data-filter="fit" aria-pressed="' + (ui.ageFit ? "true" : "false") + '">🎯 ' + (ui.ageFit ? "Nur Spiele für " + (age == null ? "dich" : age + " Jahre") : "Alle Spiele zeigen") + " (" + fitCount + ")</button>" +
      '<button class="chip chip-util" type="button" data-filter="all" aria-pressed="' + (ui.filter === "all" ? "true" : "false") + '">🌟 Alle Spiele</button>' +
      "</div></details>";
    wrap.innerHTML = html;
  }

  function gameCardHTML(g) {
    const p = state.played[g.id];
    const isFav = state.favorites.includes(g.id);
    const kindLabels = { trace: "✏️ Nachspuren", build: "🧱 Bauen", memory: "🃏 Paare", order: "🔢 Sortieren", shop: "🪙 Bezahlen", puzzle: "🧩 Puzzle", catch: "🧺 Fangen" };
    const kindLabel = kindLabels[g.kind] || "";
    return '<article class="game-card" data-cat="' + g.cat + '">' +
      '<button class="game-main" type="button" data-play="' + g.id + '" aria-label="' + esc(g.title + ": " + g.desc) + '">' +
      '<span class="game-icon" aria-hidden="true">' + g.icon + "</span>" +
      '<span class="game-text">' +
      '<span class="game-title">' + esc(g.title) + "</span>" +
      '<span class="game-desc">' + esc(g.desc) + "</span>" +
      '<span class="game-meta">' +
      '<span class="age-pill">ab ' + g.minAge + " J.</span>" +
      (kindLabel ? '<span class="age-pill kind-pill">' + kindLabel + "</span>" : "") +
      (p && p.runs > 0 ? '<span class="best-pill">⭐ ' + (p.best || 0) + "/" + g.maxStars + "</span>" : "") +
      "</span></span></button>" +
      '<button class="fav-btn' + (isFav ? " active" : "") + '" type="button" data-fav="' + g.id + '" aria-pressed="' + (isFav ? "true" : "false") + '" aria-label="' + esc((isFav ? "Von Lieblingen entfernen: " : "Zu Lieblingen hinzufügen: ") + g.title) + '">' + (isFav ? "💗" : "🤍") + "</button>" +
      "</article>";
  }

  function renderGames() {
    const listEl = $("#gamesList");
    if (!listEl) return;
    renderChips();
    const prof = currentProf();
    const age = currentAge();
    const fits = g => g.minAge <= prof.maxAge;
    const q = ui.query.trim().toLowerCase();
    let visible = GAMES.filter(g => {
      if (ui.filter === "fav") return state.favorites.includes(g.id);
      if (ui.filter !== "all") return g.cat === ui.filter;
      return true;
    });
    if (ui.ageFit && ui.filter !== "fav") visible = visible.filter(fits);
    if (q) visible = visible.filter(g => (g.title + " " + g.desc).toLowerCase().includes(q));
    const totalLabel = $("#libraryTitle");
    if (totalLabel) totalLabel.textContent = "Was möchtest du spielen?";
    const subLabel = $(".library-sub");
    if (subLabel) subLabel.textContent = visible.length + " Spiele für " + (age == null ? "dich" : age + "-Jährige") + " · Tippe auf ein Thema!";
    if (!visible.length) {
      let msg = "Nichts gefunden. Versuch es mit einem anderen Wort. 🔍";
      if (ui.filter === "fav" && !q) msg = "Noch keine Lieblinge. Tippe bei einem Spiel auf das Herz 🤍, dann findest du es hier schnell wieder. 💗";
      else if (q) msg = "Kein Spiel mit „" + esc(ui.query.trim()) + "“ gefunden. Versuch es mit einem anderen Wort. 🔍";
      else if (ui.ageFit) msg = "Hier gibt es für dein Alter noch keine Spiele. Tippe oben auf „🎯“, um alle Spiele zu sehen.";
      listEl.innerHTML = '<div class="empty">' + msg + "</div>";
      return;
    }
    const single = ui.filter === "all" && !q;
    let shownCat = ui.browseCat;
    if (single && !visible.some(g => g.cat === shownCat)) shownCat = (CATEGORIES.find(c => visible.some(g => g.cat === c.id)) || {}).id || "";
    let html = "";
    for (const cat of CATEGORIES) {
      const items = visible.filter(g => g.cat === cat.id);
      if (!items.length) continue;
      html += '<section class="cat-section' + (single && cat.id === shownCat ? " is-browse" : "") + '" data-cat="' + cat.id + '" style="--cat:' + CAT_COLORS[cat.id] + '" aria-labelledby="cat-' + cat.id + '">' +
        '<div class="cat-head"><h2 id="cat-' + cat.id + '">' + cat.icon + " " + esc(cat.title) + "</h2>" +
        '<span class="cat-count">' + items.length + " " + (items.length === 1 ? "Spiel" : "Spiele") + "</span>" +
        '<span class="cat-sub">' + esc(cat.sub) + "</span></div>" +
        '<div class="cards">' + items.map(gameCardHTML).join("") + "</div></section>";
    }
    listEl.dataset.single = single ? "1" : "0";
    listEl.innerHTML = html;
  }

  function renderHome() {
    if (!activeChild) return;
    applyTheme(state.theme, { save: false });
    updateHeader();
    updateDailyUI();
    updateAgeBanner();
    updateHeroPersonal();
    renderContinue();
    renderReview();
    renderSummit();
    renderGames();
    saveState();
  }

  /* ================= ADMINBEREICH ================= */

  function openAdmin(newChild,create=false) {
    pausePip();
    accessMode=!create && accounts().length ? "login" : "create";
    pendingNewChild = !!newChild;
    adminAuthed = false;
    adminTab = "kinder";
    adminFormOpen = false;
    adminEditingId = null;
    adminDeleteId = null;
    adminResetConfirm = false;
    adminAvatarSel = "🦊";
    activeChild = null;
    app.activeChildId = "";
    saveApp();
    foxHide();
    hideAllViews();
    document.body.dataset.view = "admin";
    if (adminView) adminView.hidden = false;
    document.title = "Erwachsenenbereich – Lernfuchs";
    renderAdmin();
    updateHeader();
    window.scrollTo(0, 0);
  }

  function adminExit() {
    clearTimeout(adminTimer);
    $("#adminPanel").replaceChildren();
    $("#adminGate").replaceChildren();
    adminAuthed = false;
    adminFormOpen = false;
    adminEditingId = null;
    showProfileView();
  }

  function renderAdmin() {
    refreshGuide();
    const gate = $("#adminGate");
    const panel = $("#adminPanel");
    if (!gate || !panel) return;
    if (!adminAuthed) {
      panel.replaceChildren();
      panel.hidden = true;
      gate.hidden = false;
      gate.innerHTML =
        '<div class="admin-card">' +
          '<div class="accountModes" role="group" aria-label="Elternzugang">' +
            '<button type="button" data-access="login" aria-pressed="'+!needsSetup()+'">Anmelden</button>' +
            '<button type="button" data-access="create" aria-pressed="'+needsSetup()+'">Konto erstellen</button>' +
          '</div>' +
          '<p class="accountInfo">'+(needsSetup() ?
            (accounts().length ? 'Dein neues Konto hat eine eigene Kinderliste. Bestehende Profile bleiben bei ihrem Konto.' :
             'Hier richtest du deinen persönlichen Elternzugang ein. Vorhandene Kinderprofile bleiben erhalten.') :
            (accounts().length ? 'Melde dich mit deinem Benutzernamen und Passwort an.' : 'Hier gibt es noch kein Konto. Wähle „Konto erstellen“.'))+'</p>' +
          (!needsSetup() && accounts().some(f=>f.admin.pin || f.admin.legacyPin) ?
            '<p class="accountInfo">Bei älteren Konten gilt die bisherige PIN als Passwort. Bitte ändere sie nach der Anmeldung in den Einstellungen.</p>' : '') +
          '<form id="adminLoginForm" novalidate>' +
            '<label class="field" for="adminUser">Benutzername<input id="adminUser" name="username" type="text" autocomplete="username" maxlength="24" autocapitalize="none" spellcheck="false" required></label>' +
            '<label class="field" for="adminPin">Passwort<input id="adminPin" name="password" type="password" maxlength="128" autocomplete="'+(needsSetup()?'new':'current')+'-password" required></label>' +
            (needsSetup()?'<label class="field">Passwort wiederholen<input type="password" id="repeatAccess" maxlength="128" autocomplete="new-password" required></label>':'') +
            '<p id="adminError" class="admin-error" role="alert" hidden></p>' +
            '<p class="admin-hint">'+(needsSetup()?'Wähle mindestens 12 Zeichen. Es gibt keine Wiederherstellung per E-Mail.':'Nach 5 Minuten ohne Eingabe wirst du abgemeldet.')+'</p>' +
            '<button class="btn btn-primary admin-submit" type="submit">'+(needsSetup()?'Konto erstellen':'Anmelden')+'</button>' +
          '</form><p class="localAccount">Die Konten und Lernstände sind nur in diesem Browser verfügbar.</p>' +
        "</div>";
      return;
    }
    gate.replaceChildren();
    gate.hidden = true;
    panel.hidden = false;
    panel.innerHTML =
      '<div class="admin-card admin-panel-card">' +
        '<div class="admin-panel-head"><div><h2>Erwachsenenbereich</h2><p class="admin-lead"><span class="accountUser">Konto von '+esc(app.admin.username)+'</span> · Mit „Zurück“ geht es zur Kinderliste.</p></div>' +
        '<button class="btn btn-soft" type="button" id="adminLogoutBtn">Abmelden</button></div>' +
        '<div class="admin-tabs" role="tablist" aria-label="Erwachsenenbereich">' +
          [["kinder", "Kinder"], ["fortschritt", "Fortschritt"], ["einstellungen", "Einstellungen"]].map(t =>
            '<button class="admin-tab" type="button" role="tab" data-admin-tab="' + t[0] + '" aria-selected="' + (adminTab === t[0] ? "true" : "false") + '">' + t[1] + "</button>").join("") +
        "</div>" +
        '<div id="adminContent" class="admin-content"></div>' +
      "</div>";
    renderAdminContent();
  }

  function renderAdminContent() {
    refreshGuide();
    const box = $("#adminContent");
    if (!box) return;
    if (adminTab === "kinder") box.innerHTML = adminKinderHTML();
    else if (adminTab === "fortschritt") box.innerHTML = adminProgressHTML();
    else { box.innerHTML = adminSettingsHTML(); updateSpeechVoiceHint(); }
  }

  // The revocation key stays separate from game saves and profile exports.
  const sharePrefix = "lf-railway-share-v1:";
  const sharing = new Set();
  function currentShare(id) {
    try {
      const raw = JSON.parse(localStorage.getItem(sharePrefix + id));
      if (raw && /^[a-f0-9]{64}$/.test(raw.key) && (!raw.expires || raw.expires > Date.now())) return raw;
    } catch {}
    return null;
  }
  function shareInfo(id) {
    const entry = currentShare(id);
    if (!entry) return "";
    const label = /^[a-f0-9]{12}$/.test(entry.code) ?
      "Profilcode " + entry.code + " · bis " + new Date(entry.expires).toLocaleDateString("de-CH") :
      "Freigabe noch nicht bestätigt";
    return '<small>' + label + '</small><button type="button" class="btn btn-soft" data-revoke="' + esc(id) + '">Freigabe widerrufen</button>';
  }
  async function profileRequest(path, data) {
    const r = await fetch(path, {
      method: "POST", credentials: "omit", redirect: "error", cache: "no-store",
      headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
      signal: AbortSignal.timeout(10000)
    });
    if (!r.ok) throw Error("Profilserver nicht verfügbar");
    return r.json();
  }
  async function shareNewProfile(id, age, avatar, named) {
    sharing.add(id);
    try {
      const key = Array.from(crypto.getRandomValues(new Uint8Array(32)), b=>b.toString(16).padStart(2,"0")).join("");
      const band = age <= 4 ? "2–4" : age <= 6 ? "5–6" : age <= 8 ? "7–8" : "9–14";
      const local = JSON.parse(localStorage.getItem(APP_KEY));
      if (!local?.children?.some(c=>c.id===id)) throw Error("Profil nicht gespeichert");
      localStorage.setItem(sharePrefix + id, JSON.stringify({key}));
      const data={key,band,avatar,consent:true};
      if(named) data.identity={parent:local.admin.username,child:local.children.find(c=>c.id===id).name,age,consent:true};
      const {code,expires} = await profileRequest("/api/profiles",data);
      if (!/^[a-f0-9]{12}$/.test(code) || !Number.isFinite(expires)) throw Error("Keine Bestätigung");
      localStorage.setItem(sharePrefix + id, JSON.stringify({key,code,expires}));
      if (adminAuthed) showToast("Profil freigegeben");
    } catch {
      if (adminAuthed) showToast("Online-Freigabe nicht bestätigt. Bitte Verbindung prüfen.");
    } finally {
      sharing.delete(id);
      if (adminAuthed && !adminFormOpen && adminTab==="kinder") renderAdminContent();
    }
  }
  async function revokeShare(id) {
    if (sharing.has(id)) { showToast("Bitte kurz warten."); return false; }
    const entry = currentShare(id);
    if (!entry) return true;
    sharing.add(id);
    try {
      await profileRequest("/api/profiles/revoke", {key:entry.key});
      localStorage.removeItem(sharePrefix + id);
      return true;
    } catch {
      showToast("Widerruf nicht bestätigt. Bitte online erneut versuchen.");
      return false;
    } finally { sharing.delete(id); }
  }

  function adminKinderHTML() {
    const today = todayKey();
    if (adminFormOpen) {
      const editing = adminEditingId ? childById(adminEditingId) : null;
      return '<form id="childForm" class="admin-form" novalidate>' +
        "<h3>" + (editing ? "Kind bearbeiten" : "Neues Kind anlegen") + "</h3>" +
        '<label class="field" for="childName">Name<input id="childName" name="name" type="text" maxlength="20" autocomplete="off" value="' + esc(editing ? editing.name : "") + '" required></label>' +
        '<label class="field" for="childBirth">Geburtsdatum<input id="childBirth" name="birthdate" type="date" min="2000-01-01" max="' + today + '" value="' + esc(editing ? editing.birthdate : "") + '" required></label>' +
        '<p class="field-hint">Das Alter wird bei jedem Öffnen neu aus dem Geburtsdatum berechnet. Spiele und Schwierigkeit passen sich automatisch an (z. B. 3–4, 5–6 oder 7–8 Jahre).</p>' +
        '<fieldset class="avatar-picker"><legend>Avatar</legend>' + AVATARS.map(a =>
          '<button class="avatar-opt" type="button" data-avatar="' + a + '" aria-pressed="' + (adminAvatarSel === a ? "true" : "false") + '" aria-label="Avatar ' + a + '">' + a + "</button>").join("") + "</fieldset>" +
        (editing && currentShare(editing.id) ? '<p>Die Freigabe bleibt unverändert. Für neue Angaben zuerst die Freigabe widerrufen.</p>' :
          '<fieldset><legend>Freiwillige Freigabe</legend>' +
          '<label class="switch-row"><input type="radio" name="shareMode" checked><span>Nur auf diesem Gerät</span></label>' +
          '<label class="switch-row"><input type="radio" name="shareMode" id="shareProfile"><span>Profilcode, Avatar, Altersgruppe und Zeitpunkt freigeben</span></label>' +
          '<label class="switch-row"><input type="radio" name="shareMode" id="shareDetails"><span>Zusätzlich meinen Benutzernamen, den Kindernamen und das Alter in Jahren freigeben</span></label>' +
          '<p class="field-hint">Mit der Freigabe stimme ich als erziehungsberechtigte Person der Speicherung für die Admin-Übersicht bei Railway in Kalifornien (USA) für 30 Tage zu. Geburtstag und Spielstand bleiben hier. Widerruf unter Kinder.</p></fieldset>') +
        '<p id="childFormError" class="admin-error" role="alert" hidden></p>' +
        '<div class="admin-form-actions"><button class="btn btn-primary" type="submit" id="childSaveBtn">' + (editing ? "Änderungen speichern" : "Kind anlegen") + '</button><button class="btn btn-soft" type="button" id="childCancelBtn">Abbrechen</button></div>' +
        "</form>";
    }
    return '<div class="admin-list-head"><h3>Kinder (' + app.children.length + ")</h3><button class=\"btn btn-primary\" type=\"button\" id=\"newChildBtn\">Neues Kind</button></div>" +
      (app.children.length
        ? '<div class="admin-children">' + app.children.map(c => {
            const age = calcAge(c.birthdate);
            const prof = ageProfile(age);
            const st = loadChildState(c.id);
            return '<div class="admin-child">' +
              '<span class="ac-avatar" aria-hidden="true">' + c.avatar + "</span>" +
              '<div class="ac-info"><b>' + esc(c.name) + "</b>" +
              "<small>" + (c.birthdate ? formatBirthdate(c.birthdate) + " · " + (age == null ? "?" : age + " Jahre") + " · " + prof.name + " (" + prof.range + ")" : "Geburtsdatum fehlt · Standard 5–6 Jahre") + "</small>" +
              "<small>⭐ " + st.stars + " Sterne · 🎁 " + st.stickers.length + " Sticker · 🔁 " + st.mistakes.length + " Fehler zum Üben</small>" + shareInfo(c.id) + "</div>" +
              '<div class="ac-actions"><button class="btn btn-soft" type="button" data-edit-child="' + esc(c.id) + '">Bearbeiten</button><button class="btn btn-soft danger" type="button" data-del-child="' + esc(c.id) + '">Löschen</button></div>' +
              (adminDeleteId === c.id
                ? '<div class="admin-confirm" role="alert"><p>„' + esc(c.name) + "“ wirklich löschen? Der gesamte Fortschritt dieses Kindes geht verloren.</p>" +
                  '<div class="admin-form-actions"><button class="btn btn-primary danger-solid" type="button" data-confirm-del="' + esc(c.id) + '">Ja, löschen</button><button class="btn btn-soft" type="button" data-cancel-del="1">Abbrechen</button></div></div>'
                : "") +
              "</div>";
          }).join("") + "</div>"
        : '<p class="admin-empty">Noch keine Kinder angelegt. Lege das erste Kind über „Neues Kind“ an.</p>');
  }

  function themeNameOf(id) {
    const t = THEMES.find(x => x.id === id);
    return t ? t.name : "Lernfuchs";
  }

  function adminProgressHTML() {
    if (!app.children.length) return '<p class="admin-empty">Noch keine Kinder angelegt. Lege zuerst unter „Kinder“ ein Profil an.</p>';
    if (!app.children.some(c => c.id === adminProgressId)) adminProgressId = app.children[0].id;
    const child = childById(adminProgressId);
    const st = loadChildState(child.id);
    const age = calcAge(child.birthdate);
    const prof = ageProfile(age);
    const played = GAMES.filter(g => st.played[g.id] && st.played[g.id].runs > 0);
    const flags = CATEGORIES.reduce((n, c) => n + countFlagsFor(st, c.id), 0);
    const pip = pipDataFor(child.id);
    const pipCoins = pip ? pip.coins : 4;
    const pipCleared = pip ? pip.cleared : 0;
    const pipPlayed = pip ? pip.classicPlayed : 0;
    const stats = [
      [st.stars, "Sterne"],
      [st.stickers.length + "/" + GAMES.length, "Sticker"],
      [played.length + "/" + GAMES.length, "Gespielte Spiele"],
      [st.totals.correct + "/" + st.totals.answered, "Richtig beantwortet"],
      [st.mistakes.length, "Fehler zum Üben"],
      [flags + "/" + (CATEGORIES.length * 3), "Gipfelfahnen"],
      [pipCoins, "Münzen"],
      [pipCleared, "Bergpfad-Schritte"]
    ];
    return "<h3>Fortschritt ansehen</h3>" +
      (st.collectionUnlocked?'<p>Sammlungen manuell freigeschaltet. Die Spiel- und Antwortstatistik zeigt die tatsächlich gespielten Runden.</p>':'') +
      '<div class="admin-child-pick" role="group" aria-label="Kind wählen">' + app.children.map(c =>
        '<button class="chip" type="button" data-progress-child="' + esc(c.id) + '" aria-pressed="' + (c.id === child.id ? "true" : "false") + '">' + c.avatar + " " + esc(c.name) + "</button>").join("") + "</div>" +
      '<p class="admin-progress-sub">' + child.avatar + " <b>" + esc(child.name) + "</b> · " + (age == null ? "Alter offen (Standard 5–6)" : age + " Jahre · " + prof.name + " (" + prof.range + ")") +
      " · Tagesziel " + Math.min(st.daily.count, GOAL) + "/" + GOAL + " · Design: " + esc(themeNameOf(st.theme)) +
      " · 🪙 " + pipCoins + " Münzen · 🏔️ " + pipCleared + (pipCleared === 1 ? " Bergpfad-Schritt" : " Bergpfad-Schritte") + " · " + pipPlayed + "/72 Klassiker</p>" +
      '<div class="admin-stats">' + stats.map(s => '<div class="admin-stat"><b>' + esc(s[0]) + "</b><small>" + esc(s[1]) + "</small></div>").join("") + "</div>" +
      backupPanel(child.id) +
      "<h4>Bereiche</h4>" +
      '<div class="admin-cats">' + CATEGORIES.map(c => {
        const s = st.catStats[c.id] || { answered: 0, correct: 0 };
        const f = countFlagsFor(st, c.id);
        return '<div class="admin-cat" style="--cat:' + CAT_COLORS[c.id] + '"><span class="acat-ico" aria-hidden="true">' + c.icon + "</span><div><b>" + esc(c.title) + "</b><small>" + s.answered + " Aufgaben · " + s.correct + " richtig · " + f + "/3 Fahnen</small></div></div>";
      }).join("") + "</div>" +
      "<h4>Spiele</h4>" +
      '<div class="admin-table" role="table" aria-label="Fortschritt pro Spiel">' + CATEGORIES.map(c => {
        const games = GAMES.filter(g => g.cat === c.id);
        if (!games.length) return "";
        return '<div class="admin-table-cat">' + c.icon + " " + esc(c.title) + "</div>" + games.map(g => {
          const p = st.played[g.id];
          const detail = p && p.runs > 0 ? p.runs + "× gespielt · Beste ⭐ " + (p.best || 0) + "/" + g.maxStars : "noch nicht gespielt";
          return '<div class="admin-row' + (p && p.runs > 0 ? " done" : "") + '" role="row"><span class="ar-name">' + g.icon + " " + esc(g.title) + '</span><span class="ar-val">' + detail + "</span></div>";
        }).join("");
      }).join("") + "</div>" +
      '<div class="admin-reset">' + (adminResetConfirm
        ? '<div class="admin-confirm"><p>Fortschritt von „' + esc(child.name) + "“ wirklich zurücksetzen? Sterne, Sticker, Fahnen und Fehler gehen verloren.</p>" +
          '<div class="admin-form-actions"><button class="btn btn-primary danger-solid" type="button" id="resetConfirmBtn">Ja, zurücksetzen</button><button class="btn btn-soft" type="button" id="resetCancelBtn">Abbrechen</button></div></div>'
        : '<button class="btn btn-soft danger" type="button" id="resetProgressBtn">🗑️ Fortschritt zurücksetzen</button>') + "</div>";
  }

  function adminSettingsHTML() {
    return "<h3>Einstellungen</h3>" +
      '<section class="admin-block"><h4>Vorlesen</h4>' +
      '<label class="switch-row"><input type="checkbox" id="setSpeech"' + (app.admin.speech !== false ? " checked" : "") + '><span><b>Vorlesen erlauben (global)</b><small>Wenn aus, bleiben der Vorlesen-Knopf und der Lernfuchs überall stumm. Die Sprechblasen zeigen den Text weiter an.</small></span></label>' +
      '<p id="setSpeechVoice" class="field-hint speech-voice-hint" role="status"></p></section>' +
      '<section class="admin-block"><h4>Designs</h4>' +
      '<p class="admin-lead">Gesperrte Designs erscheinen bei den Kindern nicht in der Design-Auswahl. „Lernfuchs“ bleibt immer verfügbar.</p>' +
      '<div class="admin-themes">' + THEMES.map(t => {
        const locked = !themeAllowed(t.id);
        return '<div class="admin-theme' + (locked ? " locked" : "") + '"><span class="at-emoji" aria-hidden="true">' + t.emoji + '</span><span class="at-name">' + esc(t.name) + "<small>" + esc(t.ages) + "</small></span>" +
          (t.id === "fuchs" ? '<span class="at-fixed">Immer frei</span>' : '<button class="btn btn-soft at-toggle" type="button" data-toggle-theme="' + t.id + '" aria-pressed="' + (!locked) + '">' + (locked ? "🔒 Gesperrt" : "✓ Freigegeben") + "</button>") + "</div>";
      }).join("") + "</div></section>" +
      '<section class="admin-block"><h4>Zugang</h4>' +
      '<form id="credsForm" class="admin-form" novalidate>' +
      '<label class="field" for="credUser">Benutzername<input id="credUser" type="text" maxlength="24" autocomplete="username" autocapitalize="none" spellcheck="false" value="' + esc(app.admin.username) + '" required></label>' +
      '<label class="field" for="credPinCur">Aktuelles Passwort<input id="credPinCur" type="password" maxlength="128" autocomplete="current-password" required></label>' +
      '<label class="field" for="credPinNew">Neues Passwort<input id="credPinNew" type="password" maxlength="128" autocomplete="new-password" placeholder="mindestens 12 Zeichen"></label>' +
      '<label class="field" for="credPinRep">Neues Passwort wiederholen<input id="credPinRep" type="password" maxlength="128" autocomplete="new-password"></label>' +
      '<p class="field-hint">Das Passwort gilt für diesen Browser. Es schützt die Bedienung des Elternbereichs.</p>' +
      '<p id="credsMsg" class="admin-error" role="alert" hidden></p>' +
      '<div class="admin-form-actions"><button class="btn btn-primary" type="submit">Zugang speichern</button></div></form></section>' +
      '<p class="admin-hint"><a class="footer-link" href="/admin">Verwaltung</a></p>';
  }

  /* ================= SESSION HELFER ================= */

  function clearSessionTimers() {
    if (!session) return;
    (session.timers || []).forEach(id => clearTimeout(id));
    session.timers = [];
    if (session.catch) {
      session.catch.running = false;
      if (session.catch.raf) cancelAnimationFrame(session.catch.raf);
      session.catch.raf = 0;
    }
  }

  function makeRound(game, total, factor, prof) {
    const tasks = [];
    const seen = new Set();
    const mk = () => game.make({ factor, prof });
    for (let tries = 0; tries < 250 && tasks.length < total; tries += 1) {
      const t = mk();
      if (!t) continue;
      const k = taskKey(t);
      if (seen.has(k)) continue;
      seen.add(k);
      tasks.push(t);
    }
    for (let guard = 0; tasks.length < total && guard < 250; guard += 1) {
      const t = mk();
      if (!t) continue;
      if (tasks.length && taskKey(t) === taskKey(tasks[tasks.length - 1])) continue;
      tasks.push(t);
    }
    while (tasks.length < total) {
      const t = mk();
      if (!t) break;
      tasks.push(t);
    }
    return tasks;
  }

  function newSession(game, total, prof) {
    return {
      game,
      index: 0,
      total,
      stars: 0,
      tasks: [],
      firstTry: true,
      answered: false,
      done: false,
      speak: "",
      options: [],
      answerIndex: -1,
      timers: [],
      trace: null,
      build: null,
      memory: null,
      order: null,
      shop: null,
      puzzle: null,
      catch: null,
      prof: prof || ageProfile(null),
      review: false,
      reviewGameIds: [],
      resumed: false
    };
  }

  function saveResume() {
    if (!session || session.done || !activeChild) return;
    if (session.review) return;
    const g = session.game;
    if (RESUME_KINDS.includes(g.kind) && session.tasks.length) {
      const nextIdx = session.answered && !session.review && session.index < session.total - 1 ? session.index + 1 : session.index;
      state.resume = { gameId: g.id, tasks: session.tasks, index: nextIdx, stars: session.stars };
    } else if (g.id !== "wiederholen") {
      state.resume = { gameId: g.id, restart: true };
    }
    saveState();
  }

  function startGame(id, opts) {
    opts = opts || {};
    const game = GAMES.find(g => g.id === id);
    if (!game || !activeChild) return;
    cancelDemo();
    clearSessionTimers();
    cancelSpeech();
    closeAllModals();
    foxHide();
    const prof = currentProf();
    let resume = opts.resume || null;
    if (resume && resume.gameId !== id) resume = null;
    session = newSession(game, game.maxStars, prof);
    if (resume && !resume.restart && Array.isArray(resume.tasks) && resume.tasks.length && RESUME_KINDS.includes(game.kind)) {
      session.tasks = resume.tasks;
      session.index = Math.min(resume.index, session.tasks.length - 1);
      session.total = session.tasks.length;
      session.stars = Math.min(resume.stars || 0, session.total);
      session.resumed = true;
    }
    if (["quiz", "trace", "build", "order", "shop", "puzzle"].includes(game.kind) && !session.resumed) {
      session.tasks = makeRound(game, session.total, state.settings.factor || 0, prof);
    }
    hideAllViews();
    document.body.dataset.view = "play";
    if (playView) playView.hidden = false;
    const icon = $("#playIcon");
    if (icon) icon.textContent = game.icon;
    const title = $("#playTitle");
    if (title) title.textContent = game.title;
    document.title = game.title + " – Lernfuchs";
    const bar = $("#progressBar");
    if (bar) bar.style.width = "0%";
    const starsEl = $("#sessionStars");
    if (starsEl) starsEl.textContent = "⭐ " + session.stars;
    sfx.click();
    saveResume();
    if (game.kind === "memory") startMemory();
    else if (game.kind === "catch") startCatchGame();
    else renderCurrent();
    updateHeader();
    try { window.history.pushState({ view: "play", game: id }, ""); } catch (e) { /* ignore */ }
    window.scrollTo(0, 0);
  }

  function startReview() {
    if (!activeChild) return;
    if (!state.mistakes.length) { showToast("Noch keine Aufgaben zum Wiederholen – super! 🎉"); return; }
    cancelDemo();
    clearSessionTimers();
    cancelSpeech();
    closeAllModals();
    foxHide();
    const entries = state.mistakes.slice(0, 5);
    const game = { id: "wiederholen", icon: "🔁", title: "Fehler wiederholen", desc: "Aufgaben noch einmal üben", kind: "quiz", cat: "denken", minAge: 4, maxStars: entries.length, option: null };
    session = newSession(game, entries.length, currentProf());
    session.review = true;
    session.tasks = entries.map(e => e.task);
    session.reviewGameIds = entries.map(e => e.gameId);
    hideAllViews();
    document.body.dataset.view = "play";
    if (playView) playView.hidden = false;
    const icon = $("#playIcon");
    if (icon) icon.textContent = game.icon;
    const title = $("#playTitle");
    if (title) title.textContent = game.title;
    document.title = game.title + " – Lernfuchs";
    const bar = $("#progressBar");
    if (bar) bar.style.width = "0%";
    const starsEl = $("#sessionStars");
    if (starsEl) starsEl.textContent = "⭐ 0";
    sfx.click();
    renderCurrent();
    updateHeader();
    window.scrollTo(0, 0);
  }

  function leaveGame() {
    if (session && !session.review && activeChild) {
      state.resume = null;
      saveState();
    }
    showHome();
  }

  function showHome() {
    if (!activeChild) { showProfileView(); return; }
    cancelDemo();
    clearSessionTimers();
    cancelSpeech();
    closeAllModals();
    foxHide();
    session = null;
    hideAllViews();
    document.body.dataset.view = "home";
    if (homeView) homeView.hidden = false;
    document.title = HOME_TITLE;
    renderHome();
    updateHeader();
    window.scrollTo(0, 0);
  }

  function updateProgress() {
    if (!session) return;
    let done = 0;
    if (session.done) done = session.total;
    else if (session.game.kind === "memory") done = session.memory ? session.memory.matched.size / 2 : 0;
    else if (session.game.kind === "catch") done = session.catch ? session.catch.wave - (session.catch.between ? 0 : 1) : 0;
    else done = session.index + (session.answered ? 1 : 0);
    const bar = $("#progressBar");
    if (bar) bar.style.width = Math.max(0, Math.min(100, Math.round(done / session.total * 100))) + "%";
    const stars = $("#sessionStars");
    if (stars) stars.textContent = "⭐ " + session.stars;
  }

  function nextTask() {
    if (!session || session.done || !session.answered) return;
    if (session.index >= session.total - 1) {
      finishRound();
      return;
    }
    session.index += 1;
    session.answered = false;
    session.firstTry = true;
    saveResume();
    renderCurrent();
    updateHeader();
    window.scrollTo(0, 0);
  }

  function renderCurrent() {
    refreshGuide();
    if (!session) return;
    const kind = session.game.kind;
    if (kind === "trace") renderTrace();
    else if (kind === "build") renderBuild();
    else if (kind === "memory") renderMemory();
    else if (kind === "order") renderOrder();
    else if (kind === "shop") renderShop();
    else if (kind === "puzzle") renderPuzzle();
    else renderQuiz();
  }

  function finishRound() {
    if (!session || session.done) return;
    session.done = true;
    refreshGuide();
    session.answered = true;
    cancelSpeech();
    if (session.catch) {
      session.catch.running = false;
      if (session.catch.raf) cancelAnimationFrame(session.catch.raf);
      session.catch.raf = 0;
    }
    const game = session.game;
    const isReview = session.review === true;
    let isNewSticker = false;
    let prevRuns = 0;
    let prevBest = 0;
    if (!isReview) {
      const prev = state.played[game.id] || { runs: 0, best: 0, last: 0 };
      prevRuns = prev.runs || 0;
      prevBest = prev.best || 0;
      const isNewStickerLocal = !state.stickers.includes(game.id);
      state.played[game.id] = { runs: prevRuns + 1, best: Math.max(prevBest, session.stars), last: Date.now() };
      if (isNewStickerLocal) state.stickers.push(game.id);
      isNewSticker = isNewStickerLocal;
    }
    state.resume = null;
    updateHeader();
    saveState();
    sfx.finish();
    renderResult(isNewSticker, prevRuns, prevBest);
  }

  /* ================= QUIZ ENGINE ================= */

  function normalizeOption(opt) {
    if (opt && typeof opt === "object") {
      const value = String(opt.value != null ? opt.value : (opt.text != null ? opt.text : ""));
      const text = String(opt.text != null ? opt.text : value);
      return {
        value,
        html: opt.html || esc(text),
        aria: String(opt.aria || text || value),
        short: opt.short === true,
        isEmoji: false
      };
    }
    const raw = String(opt);
    const emoji = isEmojiOnly(raw);
    return {
      value: raw,
      html: emoji ? '<span class="opt-emoji" aria-hidden="true">' + esc(raw) + "</span>" : esc(raw),
      aria: emoji ? (D.EMOJI_NAMES[raw] || raw) : raw,
      short: emoji || raw.length <= 5,
      isEmoji: emoji
    };
  }

  function promptMarkup(t) {
    if (t.promptHTML) {
      const cls = t.promptClass || "html";
      return '<div class="prompt prompt-' + esc(cls) + '">' + t.promptHTML + "</div>";
    }
    if (!t.prompt) return "";
    const text = String(t.prompt);
    let cls = t.promptClass;
    if (!cls) {
      if (isEmojiOnly(text)) cls = /\s/.test(text.trim()) ? "emoji-row" : "picture";
      else if (text.length > 16) cls = "long";
      else cls = "big";
    }
    if (cls === "picture" || cls === "emoji-row") {
      return '<div class="prompt prompt-picture" aria-hidden="true">' + esc(text) + "</div>";
    }
    if (cls === "clue") {
      return '<div class="prompt prompt-clue"><div class="clue-box"><span class="clue-text">' + esc(text) + "</span></div></div>";
    }
    return '<div class="prompt prompt-' + esc(cls) + '">' + esc(text) + "</div>";
  }

  function factorBarHTML(game) {
    if (!game || game.option !== "factor") return "";
    const cur = state.settings.factor || 0;
    const options = ['<option value="0"' + (cur === 0 ? " selected" : "") + ">Gemischt</option>"]
      .concat(Array.from({ length: 10 }, (_, i) => '<option value="' + (i + 1) + '"' + (cur === i + 1 ? " selected" : "") + ">" + (i + 1) + "er-Reihe</option>"));
    return '<div class="factor-bar"><label for="factorSelect">Reihe üben:</label>' +
      '<select id="factorSelect">' + options.join("") + "</select>" +
      '<span class="factor-hint">Wechsel startet die Runde neu.</span></div>';
  }

  function buildQuizSpeak(task, options) {
    const parts = [];
    if (task.question) parts.push(task.question);
    if (task.spoken) parts.push(task.spoken);
    const names = options.map(o => o.aria).filter(Boolean);
    if (names.length) parts.push("Zur Auswahl stehen: " + names.join(", ") + ".");
    return parts.join(" ");
  }

  function quizOptionsFor(t, prof) {
    let options = (t.options || []).map(normalizeOption);
    if (prof && prof.options === 2 && options.length > 2) {
      const ansIdx = options.findIndex(o => o.value === String(t.answer));
      if (ansIdx >= 0) {
        const wrong = options.filter((_, i) => i !== ansIdx);
        options = shuffle([options[ansIdx], pick(wrong)]);
      }
    }
    return options;
  }

  function renderQuiz() {
    const t = session.tasks[session.index];
    const game = session.game;
    session.firstTry = true;
    session.answered = false;
    const options = quizOptionsFor(t, session.prof);
    session.options = options;
    session.answerIndex = options.findIndex(o => o.value === String(t.answer));
    const allShort = options.every(o => o.short);
    const layout = allShort ? "cols-" + options.length : "auto";
    stage.innerHTML =
      factorBarHTML(game) +
      '<h2 class="quiz-question">' + esc(t.question || "") + "</h2>" +
      promptMarkup(t) +
      '<div class="options ' + layout + '" role="group" aria-label="Antworten">' +
      options.map((o, i) => '<button class="option" type="button" data-opt="' + i + '" aria-label="' + esc(o.aria) + '">' + o.html + "</button>").join("") +
      "</div>" +
      '<div class="feedback" id="feedback" role="status" aria-live="polite"></div>';
    session.speak = buildQuizSpeak(t, options);
    factorSelect = $("#factorSelect");
    updateProgress();
    scheduleAutoRead(session.speak);
  }

  function originGameForCurrentTask() {
    if (session.review && session.reviewGameIds) {
      const g = GAMES.find(x => x.id === session.reviewGameIds[session.index]);
      if (g) return g;
    }
    return session.game;
  }

  function answerQuiz(i) {
    if (!session || session.answered || session.game.kind !== "quiz") return;
    const t = session.tasks[session.index];
    const game = originGameForCurrentTask();
    const btn = stage.querySelector('.option[data-opt="' + i + '"]');
    const fb = $("#feedback");
    if (!btn || !fb) return;
    if (i === session.answerIndex) {
      session.answered = true;
      const earned = session.firstTry;
      btn.classList.add("right");
      $$(".option", stage).forEach((el, idx) => {
        el.disabled = true;
        if (idx !== i) el.classList.add("dim");
      });
      if (earned) awardStar();
      countDaily(1);
      completeTask(earned, game, t);
      sfx.correct();
      const last = session.index >= session.total - 1;
      const praise = earned ? pick(["Richtig! ⭐", "Super! ⭐", "Toll gemacht! ⭐", "Klasse! ⭐"]) : "Richtig! 👍";
      const explain = t.explain && String(t.explain) !== String(t.answer)
        ? '<span class="explain">' + esc(t.explain) + "</span>" : "";
      fb.className = "feedback good";
      fb.innerHTML = "<span>" + praise + "</span>" + explain +
        '<button class="btn btn-primary" id="nextBtn" type="button">' + (last ? "Fertig 🎉" : "Weiter →") + "</button>";
      updateProgress();
    } else {
      session.firstTry = false;
      refreshGuide();
      addMistake(game.id, t);
      btn.classList.add("wrong");
      btn.disabled = true;
      sfx.wrong();
      fb.className = "feedback bad";
      fb.innerHTML = "<span>" + pick(["Fast! Probier es nochmal. 💪", "Das war es nicht. Versuch es nochmal! 🌈", "Kein Problem – probier ein anderes Feld! 🍀"]) + "</span>";
    }
  }

  function changeFactor(value) {
    state.settings.factor = Math.max(0, Math.min(10, Number(value) || 0));
    saveState();
    if (!session) return;
    const game = session.game;
    cancelSpeech();
    clearSessionTimers();
    session.index = 0;
    session.stars = 0;
    session.answered = false;
    session.done = false;
    session.tasks = makeRound(game, session.total, state.settings.factor, session.prof);
    renderQuiz();
    showToast(state.settings.factor ? "Reihe " + state.settings.factor + " gestartet" : "Gemischt gestartet");
  }

  /* ================= ORDER ENGINE (MORGENROUTINE) ================= */

  function renderOrder() {
    const t = session.tasks[session.index];
    session.firstTry = true;
    session.answered = false;
    session.speak = t.spoken || "Bringe die Schritte in die richtige Reihenfolge.";
    session.order = { steps: t.steps, order: t.order, placed: [], wrong: false };
    stage.innerHTML =
      '<div class="order-wrap">' +
        '<h2 class="quiz-question">' + esc(t.question) + "</h2>" +
        '<p class="order-hint">Tippe die Schritte in der richtigen Reihenfolge an.</p>' +
        '<div class="order-slots" id="orderSlots" aria-live="polite"></div>' +
        '<div class="order-pool" role="group" aria-label="Schritte sortieren">' +
          t.steps.map((s, i) => '<button class="order-step" type="button" data-order-tap="' + i + '" aria-label="' + esc(s.text) + '"><span class="os-emoji" aria-hidden="true">' + s.emoji + '</span><span class="os-label">' + esc(s.text) + "</span></button>").join("") +
        "</div>" +
        '<div class="feedback" id="feedback" role="status" aria-live="polite"></div>' +
      "</div>";
    renderOrderSlots();
    updateProgress();
    scheduleAutoRead(session.speak);
  }

  function renderOrderSlots() {
    const o = session && session.order;
    if (!o) return;
    const slots = $("#orderSlots");
    if (slots) {
      slots.innerHTML = o.steps.map((_, i) => {
        const placed = o.placed[i];
        return '<div class="order-slot' + (placed ? " filled" : "") + '"><span class="os-num">' + (i + 1) + "</span>" +
          '<span class="os-body">' + (placed ? '<span class="os-emoji" aria-hidden="true">' + placed.emoji + "</span><span>" + esc(placed.text) + "</span>" : '<span class="os-empty">?</span>') + "</span></div>";
      }).join("");
    }
    $$(".order-step", stage).forEach(btn => {
      const ref = Number(btn.dataset.orderTap);
      const used = o.placed.some(p => p.ref === ref);
      btn.disabled = used;
      btn.classList.toggle("placed", used);
    });
  }

  function tapOrder(i) {
    const o = session && session.order;
    if (!o || session.answered) return;
    const step = o.steps[i];
    if (!step || o.placed.some(p => p.ref === i)) return;
    const expected = o.order[o.placed.length];
    const fb = $("#feedback");
    if (step.text === expected) {
      o.placed.push({ ref: i, emoji: step.emoji, text: step.text });
      sfx.click();
      renderOrderSlots();
      if (o.placed.length === o.order.length) {
        session.answered = true;
        const earned = !o.wrong;
        if (earned) awardStar();
        countDaily(1);
        completeTask(earned);
        sfx.correct();
        const last = session.index >= session.total - 1;
        if (fb) {
          fb.className = "feedback good";
          fb.innerHTML = "<span>" + (earned ? "Perfekt sortiert! ⭐" : "Super sortiert! 👍") + "</span>" +
            '<button class="btn btn-primary" id="nextBtn" type="button">' + (last ? "Fertig 🎉" : "Weiter →") + "</button>";
        }
        updateProgress();
      } else if (fb) {
        fb.className = "feedback";
        fb.innerHTML = "";
      }
    } else {
      o.wrong = true;
      session.firstTry = false;
      const btn = stage.querySelector('.order-step[data-order-tap="' + i + '"]');
      if (btn) {
        btn.classList.add("shake");
        setTimeout(() => btn.classList.remove("shake"), 460);
      }
      sfx.wrong();
      if (fb) {
        fb.className = "feedback bad";
        fb.innerHTML = "<span>Noch nicht – welcher Schritt kommt zuerst? 💪</span>";
      }
    }
  }

  /* ================= SHOP ENGINE (EINKAUFSLADEN) ================= */

  function fmtChf(cents) {
    const value = cents / 100;
    return (cents % 100 === 0 ? String(value) : value.toFixed(2)) + " Fr.";
  }

  function shopListHTML(t, shop) {
    const pay = shop && shop.phase === "pay";
    return t.list.map(it => {
      const have = shop ? (shop.basket[it.name] || 0) : 0;
      const done = pay || have >= it.qty;
      return '<div class="shop-list-item' + (done ? " done" : "") + '" data-list-item="' + esc(it.name) + '">' +
        '<span class="sli-emoji" aria-hidden="true">' + it.emoji + "</span>" +
        '<span class="sli-name">' + esc(it.name) + "</span>" +
        '<span class="sli-qty">' + (pay ? "✓ " + it.qty + "×" : have + " / " + it.qty) + "</span></div>";
    }).join("");
  }

  function renderShop() {
    const t = session.tasks[session.index];
    if (!t) return;
    session.firstTry = true;
    session.answered = false;
    session.speak = t.spoken || "Lege die Produkte in den Korb und bezahle.";
    session.shop = { phase: "pick", basket: {}, firstTry: true, coins: [], paid: 0 };
    stage.innerHTML =
      '<div class="shop-wrap">' +
        '<div class="shop-receipt"><h2 class="shop-receipt-title">📝 Einkaufszettel</h2><div class="shop-receipt-items" id="shopList">' + shopListHTML(t, session.shop) + "</div></div>" +
        '<div id="shopArea"></div>' +
        '<div class="feedback" id="feedback" role="status" aria-live="polite"></div>' +
      "</div>";
    renderShopArea();
    updateProgress();
    scheduleAutoRead(session.speak);
  }

  function shopAllInBasket(t, shop) {
    return t.list.every(it => (shop.basket[it.name] || 0) >= it.qty);
  }

  function renderShopArea() {
    const t = session.tasks[session.index];
    const shop = session.shop;
    const area = $("#shopArea");
    if (!t || !shop || !area) return;
    if (shop.phase === "pick") {
      area.innerHTML =
        '<h3 class="shop-step">1. Lege alles in den Korb</h3>' +
        '<div class="shop-shelf" role="group" aria-label="Produkte im Laden">' + t.shelf.map(p =>
          '<button class="shop-product" type="button" data-shop-item="' + esc(p.name) + '" aria-label="' + esc(p.name) + ' in den Korb legen"><span class="sp-emoji" aria-hidden="true">' + p.emoji + '</span><span class="sp-name">' + esc(p.name) + '</span><span class="sp-count" data-shelf-count="' + esc(p.name) + '"></span></button>'
        ).join("") + "</div>" +
        '<div class="shop-basket"><span class="sb-icon" aria-hidden="true">🧺</span><span id="basketSummary">Korb ist leer</span></div>' +
        '<div class="shop-next"><button class="btn btn-primary" id="shopPayBtn" type="button" hidden>💳 Weiter zur Kasse</button></div>';
      updateShopPick();
    } else {
      area.innerHTML =
        '<h3 class="shop-step">2. Bezahle an der Kasse</h3>' +
        '<div class="shop-total">Zusammen: <b>' + fmtChf(t.totalCents) + "</b></div>" +
        '<div class="shop-till"><span class="till-label">Bezahlt:</span> <b id="paidValue">0 Fr.</b><span id="paidCoins" class="paid-coins"></span></div>' +
        '<div class="coin-row" role="group" aria-label="Münzen zum Bezahlen">' + COINS.map(c =>
          '<button class="coin coin-' + c + '" type="button" data-coin="' + c + '" aria-label="' + fmtChf(c) + ' einwerfen">' + fmtChf(c) + "</button>"
        ).join("") + "</div>" +
        '<div class="shop-pay-actions"><button class="btn btn-soft" type="button" id="coinUndo">↩️ Münze zurück</button><button class="btn btn-primary" type="button" id="shopCheckBtn">Bezahlen ✓</button></div>';
      updateShopPaid();
    }
  }

  function updateShopPick() {
    const t = session.tasks[session.index];
    const shop = session.shop;
    if (!t || !shop || shop.phase !== "pick") return;
    $$("[data-shelf-count]", stage).forEach(el => {
      const name = el.dataset.shelfCount;
      const n = shop.basket[name] || 0;
      el.textContent = n > 0 ? "×" + n : "";
    });
    $$("[data-list-item]", stage).forEach(el => {
      const name = el.dataset.listItem;
      const need = t.list.find(it => it.name === name);
      if (!need) return;
      const have = shop.basket[name] || 0;
      const qty = el.querySelector(".sli-qty");
      if (qty) qty.textContent = have + " / " + need.qty;
      el.classList.toggle("done", have >= need.qty);
    });
    const summary = $("#basketSummary");
    if (summary) {
      const parts = t.list.map(it => { const n = shop.basket[it.name] || 0; return n > 0 ? n + "× " + it.name : null; }).filter(Boolean);
      summary.textContent = parts.length ? "Im Korb: " + parts.join(", ") : "Korb ist leer";
    }
    const payBtn = $("#shopPayBtn");
    const ready = shopAllInBasket(t, shop);
    if (payBtn) payBtn.hidden = !ready;
    const list = $("#shopList");
    if (list) list.innerHTML = shopListHTML(t, shop);
    if (ready && !shop.readyAnnounced) {
      shop.readyAnnounced = true;
      const fb = $("#feedback");
      if (fb) {
        fb.className = "feedback good";
        fb.innerHTML = "<span>Alles im Korb! 🎉 Tippe auf „Weiter zur Kasse“.</span>";
      }
    }
  }

  function tapShopItem(name) {
    const t = session.tasks[session.index];
    const shop = session && session.shop;
    if (!t || !shop || shop.phase !== "pick" || session.answered) return;
    const need = t.list.find(it => it.name === name);
    const have = shop.basket[name] || 0;
    const fb = $("#feedback");
    const btn = stage.querySelector('.shop-product[data-shop-item="' + name + '"]');
    if (need && have < need.qty) {
      shop.basket[name] = have + 1;
      sfx.click();
      if (fb && !shopAllInBasket(t, shop)) { fb.className = "feedback"; fb.innerHTML = ""; }
      updateShopPick();
    } else {
      shop.firstTry = false;
      session.firstTry = false;
      sfx.wrong();
      if (btn) {
        btn.classList.remove("shake");
        void btn.offsetWidth;
        btn.classList.add("shake");
      }
      if (fb) {
        fb.className = "feedback bad";
        fb.innerHTML = "<span>" + (!need ? "Das steht nicht auf dem Einkaufszettel. 🛒" : "Davon hast du schon genug im Korb. ✔️") + "</span>";
      }
    }
  }

  function shopToPay() {
    const t = session.tasks[session.index];
    const shop = session && session.shop;
    if (!t || !shop || !shopAllInBasket(t, shop) || session.answered) return;
    shop.phase = "pay";
    shop.coins = [];
    shop.paid = 0;
    const fb = $("#feedback");
    if (fb) { fb.className = "feedback"; fb.innerHTML = ""; }
    const list = $("#shopList");
    if (list) list.innerHTML = shopListHTML(t, shop);
    renderShopArea();
    sfx.click();
  }

  function updateShopPaid() {
    const shop = session && session.shop;
    if (!shop) return;
    const val = $("#paidValue");
    if (val) val.textContent = fmtChf(shop.paid);
    const coinsEl = $("#paidCoins");
    if (coinsEl) coinsEl.textContent = shop.coins.length ? shop.coins.map(fmtChf).join(" + ") : "";
  }

  function tapCoin(cents) {
    const shop = session && session.shop;
    if (!shop || shop.phase !== "pay" || session.answered) return;
    shop.coins.push(cents);
    shop.paid += cents;
    sfx.click();
    updateShopPaid();
  }

  function undoCoin() {
    const shop = session && session.shop;
    if (!shop || shop.phase !== "pay" || session.answered || !shop.coins.length) return;
    shop.paid -= shop.coins.pop();
    sfx.click();
    updateShopPaid();
  }

  function checkShopPay() {
    const t = session.tasks[session.index];
    const shop = session && session.shop;
    const fb = $("#feedback");
    if (!t || !shop || shop.phase !== "pay" || session.answered) return;
    if (shop.paid === t.totalCents) {
      session.answered = true;
      const earned = shop.firstTry && session.firstTry;
      if (earned) awardStar();
      countDaily(1);
      completeTask(earned);
      sfx.correct();
      $$(".coin, #shopCheckBtn, #coinUndo", stage).forEach(el => { el.disabled = true; });
      const last = session.index >= session.total - 1;
      if (fb) {
        fb.className = "feedback good";
        fb.innerHTML = "<span>" + (earned ? "Stimmt genau! ⭐" : "Stimmt genau! 👍") + "</span>" +
          '<button class="btn btn-primary" id="nextBtn" type="button">' + (last ? "Fertig 🎉" : "Weiter →") + "</button>";
      }
      updateProgress();
    } else {
      shop.firstTry = false;
      session.firstTry = false;
      sfx.wrong();
      if (fb) {
        fb.className = "feedback bad";
        fb.innerHTML = "<span>" + (shop.paid < t.totalCents ? "Es fehlt noch Geld. Zähle die Münzen noch einmal. 🪙" : "Das ist zu viel! Nimm mit „Münze zurück“ etwas weg. 🪙") + "</span>";
      }
    }
  }

  /* ================= PUZZLE ENGINE ================= */

  function puzzleBgStyle(t, piece) {
    const pic = PUZZLE_PICS[t.picIndex] || PUZZLE_PICS[0];
    const url = "url(&quot;data:image/svg+xml," + encodeURIComponent(pic.svg).replace(/'/g, "%27") + "&quot;)";
    const col = piece % t.cols;
    const row = Math.floor(piece / t.cols);
    const posX = t.cols > 1 ? (col / (t.cols - 1)) * 100 : 0;
    const posY = t.rows > 1 ? (row / (t.rows - 1)) * 100 : 0;
    return "background-image:" + url + ";background-size:" + (t.cols * 100) + "% " + (t.rows * 100) + "%;background-position:" + posX + "% " + posY + "%";
  }

  function renderPuzzle() {
    const t = session.tasks[session.index];
    if (!t) return;
    session.firstTry = true;
    session.answered = false;
    session.speak = t.spoken || "Ziehe oder tippe die Teile, bis das Bild fertig ist.";
    const n = t.rows * t.cols;
    let grid = shuffle(Array.from({ length: n }, (_, i) => i));
    if (grid.every((p, i) => p === i)) grid = [...grid.slice(1), grid[0]];
    session.puzzle = { grid, selected: null, moves: 0, solved: false, dragging: null, suppressClickUntil: 0 };
    const title = (PUZZLE_PICS[t.picIndex] || {}).title || "";
    stage.innerHTML =
      '<div class="puzzle-wrap">' +
        '<h2 class="quiz-question">' + esc(t.question || "Setze das Bild zusammen") + "</h2>" +
        '<p class="puzzle-hint">Ziehe ein Teil auf ein anderes – oder tippe zwei Teile an, um sie zu tauschen.</p>' +
        '<div class="puzzle-board" id="puzzleBoard" style="--cols:' + t.cols + ';--rows:' + t.rows + '" role="group" aria-label="Puzzle ' + esc(title) + '"></div>' +
        '<div class="puzzle-info"><span id="puzzleMoves">0 Züge</span><span class="puzzle-target">' + (PUZZLE_PICS[t.picIndex] ? PUZZLE_PICS[t.picIndex].title : "") + "</span></div>" +
        '<div class="feedback" id="feedback" role="status" aria-live="polite"></div>' +
      "</div>";
    renderPuzzleBoard();
    updateProgress();
    scheduleAutoRead(session.speak);
  }

  function renderPuzzleBoard() {
    const p = session && session.puzzle;
    const t = session && session.tasks[session.index];
    if (!p || !t) return;
    const board = $("#puzzleBoard");
    if (!board) return;
    board.innerHTML = p.grid.map((piece, pos) =>
      '<button class="puzzle-tile' + (p.selected === pos ? " selected" : "") + (p.solved ? " solved" : "") + '" type="button" data-puzzle-pos="' + pos + '" aria-label="Puzzleteil ' + (pos + 1) + (p.selected === pos ? ", ausgewählt" : "") + '"' + (p.solved ? " disabled" : "") + ' style="' + puzzleBgStyle(t, piece) + '"></button>'
    ).join("");
    const mv = $("#puzzleMoves");
    if (mv) mv.textContent = p.moves + (p.moves === 1 ? " Zug" : " Züge");
  }

  function puzzleSolved() {
    const p = session.puzzle;
    p.solved = true;
    p.selected = null;
    session.answered = true;
    renderPuzzleBoard();
    const board = $("#puzzleBoard");
    if (board) board.classList.add("solved");
    awardStar();
    countDaily(1);
    completeTask(true);
    sfx.correct();
    $$(".puzzle-tile", stage).forEach(el => { el.disabled = true; });
    const last = session.index >= session.total - 1;
    const fb = $("#feedback");
    if (fb) {
      fb.className = "feedback good";
      fb.innerHTML = "<span>Bild fertig! ⭐</span>" + '<button class="btn btn-primary" id="nextBtn" type="button">' + (last ? "Fertig 🎉" : "Weiter →") + "</button>";
    }
    cancelSpeech();
    if (speechAllowed() && state.sound) speakText("Super, das Bild ist fertig!");
    showToast("🧩 Puzzle fertig!");
    updateProgress();
  }

  function swapPuzzle(a, b) {
    const p = session && session.puzzle;
    if (!p || p.solved || a === b) return;
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0 || a >= p.grid.length || b >= p.grid.length) return;
    const gi = p.grid;
    const tmp = gi[a];
    gi[a] = gi[b];
    gi[b] = tmp;
    p.moves += 1;
    p.selected = null;
    sfx.flip();
    if (gi.every((piece, i) => piece === i)) puzzleSolved();
    else renderPuzzleBoard();
  }

  function tapPuzzle(pos) {
    const p = session && session.puzzle;
    if (!p || p.solved) return;
    if (Date.now() < p.suppressClickUntil) return;
    if (p.selected == null) {
      p.selected = pos;
      sfx.click();
      renderPuzzleBoard();
      return;
    }
    if (p.selected === pos) {
      p.selected = null;
      sfx.click();
      renderPuzzleBoard();
      return;
    }
    const a = p.selected;
    p.selected = null;
    swapPuzzle(a, pos);
  }

  /* ================= CATCH ENGINE (FANGSPIEL) ================= */

  function makeCatchQuestion(prof) {
    const modes = prof.key === "mini" ? ["rechnen", "zaehlen", "anfang"] : ["rechnen", "zaehlen", "anfang", "mehr"];
    const mode = pick(modes);
    if (mode === "anfang") {
      const pair = pick(D.WORDS);
      const word = pair[1];
      const target = word[0];
      const others = shuffle([..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].filter(ch => ch !== target)).slice(0, 2);
      return {
        question: "Mit welchem Buchstaben beginnt „" + word + "“?",
        promptHTML: '<span class="catch-emoji" aria-hidden="true">' + pair[0] + "</span>",
        answer: target,
        options: shuffle([target, ...others]),
        spoken: "Mit welchem Buchstaben beginnt " + word + "?"
      };
    }
    if (mode === "zaehlen") {
      const sets = [["🍓", "Erdbeeren"], ["⭐", "Sterne"], ["🎈", "Ballons"], ["🍎", "Äpfel"], ["🐟", "Fische"], ["🍪", "Kekse"]];
      const set = pick(sets);
      const n = random(2, prof.key === "mini" ? 6 : 9);
      const nums = new Set([n]);
      const deltas = shuffle([1, -1, 2, -2, 3, -3]);
      for (const d of deltas) {
        if (nums.size >= 3) break;
        if (n + d > 0) nums.add(n + d);
      }
      return {
        question: "Wie viele " + set[1] + " siehst du?",
        promptHTML: '<span class="catch-count" aria-hidden="true">' + set[0].repeat(n) + "</span>",
        answer: String(n),
        options: shuffle([...nums].map(String)),
        spoken: "Wie viele " + set[1] + " siehst du?"
      };
    }
    if (mode === "mehr") {
      const a = random(1, 20);
      let b = random(1, 20);
      while (b === a) b = random(1, 20);
      const hi = Math.max(a, b);
      const lo = Math.min(a, b);
      let extra = hi + 1 <= 20 && hi + 1 !== lo ? hi + 1 : lo - 1;
      if (extra < 0 || extra === hi || extra === lo) extra = hi + 2;
      return {
        question: "Welche Zahl ist grösser: " + a + " oder " + b + "?",
        promptHTML: "",
        answer: String(hi),
        options: shuffle([String(lo), String(hi), String(extra)]),
        spoken: "Welche Zahl ist grösser? " + a + " oder " + b + "?"
      };
    }
    const max = prof.key === "mini" ? 5 : 10;
    const plus = prof.key === "mini" ? true : Math.random() < 0.65;
    let a, b, ans;
    if (plus) {
      a = random(1, max);
      b = random(1, Math.max(1, max - a));
      ans = a + b;
    } else {
      a = random(3, max + 2);
      b = random(1, a - 1);
      ans = a - b;
    }
    const nums = new Set([ans]);
    const deltas = shuffle([1, -1, 2, -2, 3, -3]);
    for (const d of deltas) {
      if (nums.size >= 3) break;
      if (ans + d >= 0) nums.add(ans + d);
    }
    return {
      question: a + (plus ? " + " : " − ") + b + " = ?",
      promptHTML: "",
      answer: String(ans),
      options: shuffle([...nums].map(String)),
      spoken: a + (plus ? " plus " : " minus ") + b + "?"
    };
  }

  function startCatchGame() {
    session.total = session.game.maxStars;
    session.answered = false;
    session.done = false;
    session.catch = { lane: 1, wave: 0, caught: 0, between: false, delay: 0, elapsed: 0, last: 0, running: false, raf: 0, q: null, options: [], speed: (session.prof && session.prof.catchSpeed) || 1 };
    stage.innerHTML =
      '<div class="catch-wrap">' +
        '<h2 class="catch-question" id="catchQuestion"></h2>' +
        '<div class="catch-prompt" id="catchPrompt"></div>' +
        '<div class="catch-field" id="catchField" aria-label="Spielbereich Fangspiel">' +
          '<span class="catch-drop" data-drop="0"></span><span class="catch-drop" data-drop="1"></span><span class="catch-drop" data-drop="2"></span>' +
          '<div class="catch-basket" id="catchBasket" aria-hidden="true">🧺<span class="catch-fox">🦊</span></div>' +
        "</div>" +
        '<p class="catch-info" id="catchInfo" role="status" aria-live="polite"></p>' +
        '<div class="catch-controls" role="group" aria-label="Korb bewegen">' +
          '<button class="btn btn-soft catch-move" type="button" data-catch-lane="0" aria-label="Korb nach links">⬅️ Links</button>' +
          '<button class="btn btn-soft catch-move" type="button" data-catch-lane="1" aria-label="Korb in die Mitte">⏺️ Mitte</button>' +
          '<button class="btn btn-soft catch-move" type="button" data-catch-lane="2" aria-label="Korb nach rechts">➡️ Rechts</button>' +
        "</div>" +
        '<p class="catch-score">Runde <span id="catchWave">0</span> / ' + session.total + ' · <span id="catchCaught">0</span> Treffer</p>' +
      "</div>";
    moveCatchLane(1, true);
    prepareCatchWave();
    updateProgress();
    session.catch.running = true;
    session.catch.last = 0;
    session.catch.raf = requestAnimationFrame(catchTick);
  }

  function moveCatchLane(lane, silent) {
    const c = session && session.catch;
    if (!c) return;
    c.lane = Math.max(0, Math.min(2, lane));
    const basket = $("#catchBasket");
    if (basket) basket.style.left = ((c.lane + 0.5) * 100 / 3) + "%";
    $$(".catch-move", stage).forEach(btn => btn.setAttribute("aria-pressed", Number(btn.dataset.catchLane) === c.lane ? "true" : "false"));
    if (!silent) sfx.click();
  }

  function prepareCatchWave() {
    const c = session && session.catch;
    if (!c) return;
    c.wave += 1;
    c.elapsed = 0;
    c.between = false;
    c.q = makeCatchQuestion(session.prof || ageProfile(null));
    c.options = c.q.options;
    const qEl = $("#catchQuestion");
    if (qEl) qEl.textContent = c.q.question;
    const pEl = $("#catchPrompt");
    if (pEl) pEl.innerHTML = c.q.promptHTML || "";
    $$(".catch-drop", stage).forEach((d, i) => {
      d.textContent = c.options[i] || "";
      d.style.top = "0px";
      d.style.left = ((i + 0.5) * 100 / 3) + "%";
      d.classList.remove("hit", "missed", "caught");
    });
    const waveEl = $("#catchWave");
    if (waveEl) waveEl.textContent = c.wave;
    const info = $("#catchInfo");
    if (info) info.textContent = "Fange die richtige Antwort!";
    const caughtEl = $("#catchCaught");
    if (caughtEl) caughtEl.textContent = c.caught;
    session.speak = c.q.spoken || c.q.question;
    scheduleAutoRead(session.speak);
  }

  function catchTick(now) {
    const c = session && session.catch;
    if (!c || !c.running || session.done) return;
    const delta = c.last ? Math.min(80, now - c.last) : 0;
    c.last = now;
    if (c.between) {
      c.delay -= delta;
      if (c.delay <= 0) {
        if (c.wave >= session.total) {
          c.running = false;
          c.raf = 0;
          session.answered = true;
          finishRound();
          return;
        }
        prepareCatchWave();
      }
    } else {
      c.elapsed += delta;
      const dur = Math.max(2400, 5200 - c.wave * 120) / (c.speed || 1);
      const frac = Math.min(1, c.elapsed / dur);
      const field = $("#catchField");
      const basket = $("#catchBasket");
      const drops = $$(".catch-drop", stage);
      if (field && basket && drops.length) {
        const fieldH = field.clientHeight;
        const dropH = drops[0].offsetHeight || 56;
        const dist = Math.max(0, fieldH - basket.offsetHeight - dropH + 4);
        drops.forEach(d => { d.style.top = Math.round(dist * frac) + "px"; });
      }
      if (frac >= 1) {
        const hit = c.options[c.lane] === c.q.answer;
        const correctIdx = c.options.indexOf(c.q.answer);
        if (drops[correctIdx]) drops[correctIdx].classList.add("hit");
        const info = $("#catchInfo");
        if (hit) {
          if (drops[c.lane]) drops[c.lane].classList.add("caught");
          c.caught += 1;
          awardStar();
          countDaily(1);
          completeTask(true);
          sfx.correct();
          if (info) info.textContent = "Gefangen! +1 Stern ⭐";
        } else {
          if (drops[c.lane]) drops[c.lane].classList.add("missed");
          completeTask(false);
          sfx.wrong();
          if (info) info.textContent = "Richtig war: " + c.q.answer;
        }
        const caughtEl = $("#catchCaught");
        if (caughtEl) caughtEl.textContent = c.caught;
        c.between = true;
        c.delay = 1250;
        updateProgress();
      }
    }
    c.raf = requestAnimationFrame(catchTick);
  }

  /* ================= TRACE ENGINE ================= */

  function sampleStroke(stroke, step) {
    const pts = [];
    if (!stroke || !stroke.length) return pts;
    if (stroke.length === 1) {
      pts.push({ x: stroke[0][0] * 3.6, y: stroke[0][1] * 3.6 });
      return pts;
    }
    for (let i = 0; i < stroke.length - 1; i += 1) {
      const ax = stroke[i][0] * 3.6;
      const ay = stroke[i][1] * 3.6;
      const bx = stroke[i + 1][0] * 3.6;
      const by = stroke[i + 1][1] * 3.6;
      const len = Math.hypot(bx - ax, by - ay);
      const n = Math.max(1, Math.ceil(len / step));
      for (let k = 0; k < n; k += 1) pts.push({ x: ax + (bx - ax) * (k / n), y: ay + (by - ay) * (k / n) });
    }
    const last = stroke[stroke.length - 1];
    pts.push({ x: last[0] * 3.6, y: last[1] * 3.6 });
    return pts;
  }

  function setupCanvas() {
    const canvas = $("#traceCanvas");
    if (!canvas || !session || !session.trace) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(360 * dpr);
    canvas.height = Math.round(360 * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    session.trace.canvas = canvas;
    session.trace.ctx = ctx;
    return ctx;
  }

  function drawUserStroke(ctx, stroke) {
    const pts = stroke.points;
    if (!pts.length) return;
    ctx.save();
    ctx.strokeStyle = stroke.color;
    ctx.fillStyle = stroke.color;
    ctx.globalAlpha = 0.92;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 14;
    if (pts.length === 1) {
      ctx.beginPath();
      ctx.arc(pts[0].x, pts[0].y, 7, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function renderTraceCanvas() {
    if (!session || session.game.kind !== "trace" || !session.trace) return;
    const tr = session.trace;
    const ctx = tr.ctx || setupCanvas();
    if (!ctx) return;
    const task = tr.task;
    const css = getComputedStyle(document.documentElement);
    const guide = css.getPropertyValue("--guide").trim() || "#c9b89c";
    const watermark = css.getPropertyValue("--guide-watermark").trim() || "rgba(0,0,0,.06)";
    const paper = css.getPropertyValue("--trace-bg").trim() || "#ffffff";
    ctx.clearRect(0, 0, 360, 360);
    ctx.save();
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, 360, 360);
    if (task.type === "letters" || task.type === "numbers") {
      ctx.strokeStyle = guide;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 8]);
      for (const y of [36, 180, 320]) {
        ctx.beginPath();
        ctx.moveTo(24, y);
        ctx.lineTo(336, y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.fillStyle = watermark;
      ctx.font = '800 250px "Baloo 2", "Nunito", "Segoe UI", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(task.char), 180, 186);
      ctx.restore();
    }
    const strokes = task.strokes || [];
    for (const stroke of strokes) {
      const pts = sampleStroke(stroke, 7);
      ctx.fillStyle = guide;
      for (const p of pts) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (task.type !== "shapes") {
      const placed = [];
      strokes.forEach((stroke, i) => {
        const sx = stroke[0][0];
        const sy = stroke[0][1];
        const next = stroke[1] || stroke[0];
        const dx = next[0] - sx;
        const dy = next[1] - sy;
        const len = Math.hypot(dx, dy) || 1;
        let px = sx * 3.6;
        let py = sy * 3.6;
        for (const shift of [0, 7, 11, 15, 20]) {
          const cx = (sx + dx / len * shift) * 3.6;
          const cy = (sy + dy / len * shift) * 3.6;
          if (placed.every(p => Math.hypot(p.x - cx, p.y - cy) >= 26)) {
            px = cx;
            py = cy;
            break;
          }
        }
        placed.push({ x: px, y: py });
        ctx.beginPath();
        ctx.fillStyle = "#22a06b";
        ctx.arc(px, py, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = '800 15px "Nunito", "Segoe UI", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(i + 1), px, py + 0.5);
      });
    }
    for (const stroke of tr.userStrokes) drawUserStroke(ctx, stroke);
    if (tr.demo) {
      const pts = tr.demo.points;
      if (!pts || !pts.length) return;
      const idx = Math.max(0, Math.min(pts.length - 1, Math.floor(tr.demo.progress * (pts.length - 1))));
      ctx.save();
      ctx.strokeStyle = "#ff8a00";
      ctx.lineWidth = 12;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      for (let i = 0; i <= idx; i += 1) {
        if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
        else ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.fillStyle = "#ff8a00";
      ctx.arc(pts[idx].x, pts[idx].y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.fillStyle = "#ffffff";
      ctx.arc(pts[idx].x - 3, pts[idx].y - 3, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function cancelDemo() {
    const tr = session && session.trace;
    if (!tr) return;
    if (tr.demoRaf) cancelAnimationFrame(tr.demoRaf);
    if (tr.demoTimer) clearTimeout(tr.demoTimer);
    tr.demoRaf = 0;
    tr.demoTimer = 0;
    if (tr.demo) {
      tr.demo = null;
      renderTraceCanvas();
    }
  }

  function runDemo() {
    const tr = session && session.trace;
    if (!tr || session.answered) return;
    cancelDemo();
    const points = [];
    for (const stroke of tr.task.strokes || []) points.push(...sampleStroke(stroke, 5));
    if (points.length < 2) return;
    const duration = Math.min(4200, Math.max(1400, points.length * 12));
    const start = performance.now();
    tr.demo = { points, progress: 0 };
    const step = now => {
      if (!session || session.trace !== tr || !tr.demo) return;
      const p = Math.max(0, Math.min(1, (now - start) / duration));
      tr.demo.progress = p;
      renderTraceCanvas();
      if (p < 1) {
        tr.demoRaf = requestAnimationFrame(step);
      } else {
        tr.demoRaf = 0;
        tr.demoTimer = setTimeout(() => {
          if (session && session.trace === tr && tr.demo) {
            tr.demo = null;
            tr.demoTimer = 0;
            renderTraceCanvas();
          }
        }, 450);
      }
    };
    tr.demoRaf = requestAnimationFrame(step);
  }

  function bindCanvas() {
    const canvas = $("#traceCanvas");
    if (!canvas) return;
    const pos = e => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) / rect.width * 360,
        y: (e.clientY - rect.top) / rect.height * 360
      };
    };
    canvas.addEventListener("pointerdown", e => {
      if (!session || !session.trace || session.answered) return;
      e.preventDefault();
      cancelDemo();
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      const stroke = { color: session.trace.color, points: [pos(e)] };
      session.trace.userStrokes.push(stroke);
      session.trace.active = stroke;
      const fbEl = $("#feedback");
      if (fbEl && fbEl.innerHTML) {
        fbEl.className = "feedback";
        fbEl.innerHTML = "";
      }
      renderTraceCanvas();
    });
    canvas.addEventListener("pointermove", e => {
      const tr = session && session.trace;
      if (!tr || !tr.active || session.answered) return;
      e.preventDefault();
      const p = pos(e);
      const pts = tr.active.points;
      const last = pts[pts.length - 1];
      if (Math.hypot(p.x - last.x, p.y - last.y) >= 1.5) {
        pts.push(p);
        renderTraceCanvas();
      }
    });
    const end = () => {
      const tr = session && session.trace;
      if (tr) tr.active = null;
    };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
    canvas.addEventListener("lostpointercapture", end);
  }

  function renderTrace() {
    const t = session.tasks[session.index];
    if (!t) return;
    session.firstTry = true;
    session.answered = false;
    session.speak = t.speak || "Spure nach.";
    const palette = ["#ff5a5f", "#ff9f1c", "#2ec4b6", "#3d8bfd", "#9b5de5", "#ff6fb5", "#3a2e39"];
    session.trace = { task: t, userStrokes: [], active: null, color: palette[0], demo: null, demoRaf: 0, demoTimer: 0, canvas: null, ctx: null };
    stage.innerHTML =
      '<div class="trace-head"><span class="trace-hint">' + esc(t.hint || "") + "</span></div>" +
      '<div class="trace-layout">' +
      '<div class="trace-board"><canvas id="traceCanvas" width="360" height="360" aria-label="Schreibfeld: ' + esc(t.char || t.name || "") + ' nachspuren"></canvas></div>' +
      '<div class="trace-side">' +
      '<div class="crayon-row" role="group" aria-label="Stiftfarbe wählen">' +
      palette.map((c, i) => '<button class="crayon" type="button" data-color="' + c + '" aria-label="Stiftfarbe ' + (i + 1) + '" aria-pressed="' + (i === 0 ? "true" : "false") + '" style="background:' + c + '"></button>').join("") +
      "</div>" +
      '<button class="btn btn-soft" id="demoBtn" type="button">✨ Zeig mir wie</button>' +
      '<button class="btn btn-soft" id="clearBtn" type="button">🧽 Nochmal</button>' +
      '<button class="btn btn-primary" id="traceDoneBtn" type="button">Fertig ✓</button>' +
      "</div></div>" +
      '<div class="feedback" id="feedback" role="status" aria-live="polite"></div>';
    setupCanvas();
    renderTraceCanvas();
    bindCanvas();
    updateProgress();
    scheduleAutoRead(session.speak);
  }

  function clearTrace() {
    const tr = session && session.trace;
    if (!tr || session.answered) return;
    cancelDemo();
    tr.userStrokes = [];
    tr.active = null;
    const fb = $("#feedback");
    if (fb) {
      fb.className = "feedback";
      fb.innerHTML = "";
    }
    renderTraceCanvas();
  }

  function evaluateTrace() {
    const tr = session && session.trace;
    if (!tr || session.answered) return;
    const fb = $("#feedback");
    const userStrokes = tr.userStrokes.filter(s => s.points.length);
    const totalPoints = userStrokes.reduce((n, s) => n + s.points.length, 0);
    if (!totalPoints) {
      fb.className = "feedback bad";
      fb.innerHTML = "<span>Spure zuerst die Linien mit dem Finger oder der Maus nach. ✍️</span>";
      sfx.click();
      return;
    }
    const target = [];
    for (const stroke of tr.task.strokes || []) target.push(...sampleStroke(stroke, 6));
    const targetSegs = [];
    for (const stroke of tr.task.strokes || []) {
      const pts = stroke.map(p => ({ x: p[0] * 3.6, y: p[1] * 3.6 }));
      if (pts.length === 1) targetSegs.push([pts[0], pts[0]]);
      else for (let i = 0; i < pts.length - 1; i += 1) targetSegs.push([pts[i], pts[i + 1]]);
    }
    const userSegs = [];
    const userSamples = [];
    for (const s of userStrokes) {
      const pts = s.points;
      if (pts.length === 1) {
        userSegs.push([pts[0], pts[0]]);
        userSamples.push(pts[0]);
        continue;
      }
      for (let i = 0; i < pts.length - 1; i += 1) {
        const a = pts[i];
        const b = pts[i + 1];
        userSegs.push([a, b]);
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        const n = Math.max(1, Math.ceil(len / 5));
        for (let k = 0; k < n; k += 1) userSamples.push({ x: a.x + (b.x - a.x) * (k / n), y: a.y + (b.y - a.y) * (k / n) });
      }
      userSamples.push(pts[pts.length - 1]);
    }
    const distToSeg = (p, seg) => {
      const a = seg[0];
      const b = seg[1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len2 = dx * dx + dy * dy;
      let t = len2 ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2 : 0;
      t = Math.max(0, Math.min(1, t));
      return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
    };
    const nearAny = (p, segs, tol) => {
      for (const seg of segs) if (distToSeg(p, seg) <= tol) return true;
      return false;
    };
    let covered = 0;
    for (const p of target) if (nearAny(p, userSegs, 30)) covered += 1;
    const coverage = target.length ? covered / target.length : 1;
    let inside = 0;
    for (const p of userSamples) if (nearAny(p, targetSegs, 40)) inside += 1;
    const precision = userSamples.length ? inside / userSamples.length : 0;
    if (coverage >= 0.62 && precision >= 0.42) {
      session.answered = true;
      cancelDemo();
      const earned = session.firstTry;
      if (earned) awardStar();
      countDaily(1);
      completeTask(earned);
      sfx.correct();
      const last = session.index >= session.total - 1;
      fb.className = "feedback good";
      fb.innerHTML = "<span>" + (earned ? "Super nachgespurt! ⭐" : "Toll nachgespurt! 👍") + "</span>" +
        '<button class="btn btn-primary" id="nextBtn" type="button">' + (last ? "Fertig 🎉" : "Weiter →") + "</button>";
      updateProgress();
      renderTraceCanvas();
    } else {
      session.firstTry = false;
      cancelDemo();
      tr.userStrokes = [];
      tr.active = null;
      renderTraceCanvas();
      sfx.wrong();
      fb.className = "feedback bad";
      fb.innerHTML = "<span>Fast! Spure die Punkte noch etwas genauer nach. Du schaffst das! 💪</span>";
    }
  }

  /* ================= BUILD ENGINE ================= */

  function renderBuild() {
    const t = session.tasks[session.index];
    if (!t) return;
    session.firstTry = true;
    session.answered = false;
    session.speak = t.spoken || "Baue das Wort für das Bild.";
    const letters = [...t.word.toUpperCase()];
    let tiles = shuffle(letters.map((letter, i) => ({ letter, id: i, used: false })));
    if (letters.length > 1 && tiles.every((tile, i) => tile.letter === letters[i])) tiles = shuffle(tiles);
    session.build = { letters, tiles, filled: [], answered: false };
    stage.innerHTML =
      '<div class="build-layout">' +
      '<div class="build-emoji" aria-hidden="true">' + t.emoji + "</div>" +
      '<div class="build-slots" aria-label="Wort mit ' + letters.length + ' Buchstaben">' +
      letters.map((_, i) => '<span class="slot" data-slot="' + i + '"></span>').join("") + "</div>" +
      '<div class="build-tiles" role="group" aria-label="Buchstaben">' +
      tiles.map((tile, i) => '<button class="tile" type="button" data-tile="' + i + '" aria-label="Buchstabe ' + tile.letter + '">' + esc(tile.letter) + "</button>").join("") +
      "</div>" +
      '<div class="build-tools"><button class="btn btn-soft" id="buildClear" type="button">🧽 Nochmal</button></div>' +
      '<div class="feedback" id="feedback" role="status" aria-live="polite"></div>' +
      "</div>";
    updateProgress();
    scheduleAutoRead(session.speak);
  }

  function tapTile(index) {
    const b = session && session.build;
    const fb = $("#feedback");
    if (!b || b.answered || !fb) return;
    const tile = b.tiles[index];
    if (!tile || tile.used) return;
    const el = stage.querySelector('.tile[data-tile="' + index + '"]');
    if (!el) return;
    const expected = b.letters[b.filled.length];
    if (tile.letter === expected) {
      tile.used = true;
      b.filled.push(tile);
      el.classList.add("used");
      el.disabled = true;
      const slot = stage.querySelector('.slot[data-slot="' + (b.filled.length - 1) + '"]');
      if (slot) {
        slot.textContent = tile.letter;
        slot.classList.add("filled");
      }
      sfx.click();
      if (b.filled.length === b.letters.length) {
        b.answered = true;
        session.answered = true;
        const earned = session.firstTry;
        if (earned) awardStar();
        countDaily(1);
        completeTask(earned);
        sfx.correct();
        const t = session.tasks[session.index];
        const last = session.index >= session.total - 1;
        fb.className = "feedback good";
        fb.innerHTML = "<span>" + (earned ? "Super gebaut! ⭐" : "Super gebaut! 👍") + " <b>" + esc(t.word) + "</b></span>" +
          '<button class="btn btn-primary" id="nextBtn" type="button">' + (last ? "Fertig 🎉" : "Weiter →") + "</button>";
        updateProgress();
      } else {
        fb.className = "feedback";
        fb.innerHTML = "";
      }
    } else {
      session.firstTry = false;
      el.classList.add("shake");
      setTimeout(() => el.classList.remove("shake"), 460);
      sfx.wrong();
      fb.className = "feedback bad";
      fb.innerHTML = "<span>Fast! Welcher Buchstabe kommt als Nächstes? Probier es nochmal. 💪</span>";
    }
  }

  function clearBuild() {
    const b = session && session.build;
    if (!b || b.answered) return;
    b.filled = [];
    b.tiles.forEach(tile => { tile.used = false; });
    $$(".slot", stage).forEach(s => {
      s.textContent = "";
      s.classList.remove("filled");
    });
    $$(".tile", stage).forEach(el => {
      el.classList.remove("used", "shake");
      el.disabled = false;
    });
    const fb = $("#feedback");
    if (fb) {
      fb.className = "feedback";
      fb.innerHTML = "";
    }
    sfx.click();
  }

  /* ================= MEMORY ENGINE ================= */

  function startMemory() {
    const pairs = shuffle(D.MEMORY_POOL).slice(0, session.total);
    const cards = [];
    pairs.forEach((p, idx) => {
      cards.push({ pair: idx, emoji: p[0], name: p[1] });
      cards.push({ pair: idx, emoji: p[0], name: p[1] });
    });
    session.memory = { cards: shuffle(cards), open: [], matched: new Set(), moves: 0, wrong: 0, lock: false };
    session.answered = false;
    session.speak = "Finde alle " + session.total + " Bildpaare. Tippe auf zwei Karten und merke dir, wo die Bilder sind.";
    renderMemory();
    scheduleAutoRead(session.speak);
  }

  function renderMemory() {
    const m = session.memory;
    stage.innerHTML =
      '<div class="memory-info"><span id="memoryMoves">0 Züge</span><span aria-hidden="true">·</span><span id="memoryFound">0 von ' + session.total + " Paaren</span></div>" +
      '<div class="memory-grid" role="group" aria-label="Memory-Karten">' +
      m.cards.map((c, i) =>
        '<button class="mem-card" type="button" data-card="' + i + '" aria-label="Karte ' + (i + 1) + ': verdeckt">' +
        '<span class="mem-inner">' +
        '<span class="mem-front" aria-hidden="true">?</span>' +
        '<span class="mem-back" aria-hidden="true"><span class="mem-emoji">' + c.emoji + '</span><span class="mem-name">' + esc(c.name) + "</span></span>" +
        "</span></button>"
      ).join("") + "</div>" +
      '<div class="feedback" id="feedback" role="status" aria-live="polite"></div>';
    updateProgress();
  }

  function flipCard(i) {
    const m = session && session.memory;
    if (!m || m.lock) return;
    const card = m.cards[i];
    if (!card || m.matched.has(i) || m.open.includes(i)) return;
    const el = stage.querySelector('.mem-card[data-card="' + i + '"]');
    if (!el) return;
    el.classList.add("flipped");
    el.setAttribute("aria-label", card.name);
    sfx.flip();
    m.open.push(i);
    if (m.open.length < 2) return;
    m.moves += 1;
    const movesEl = $("#memoryMoves");
    if (movesEl) movesEl.textContent = m.moves + (m.moves === 1 ? " Zug" : " Züge");
    const a = m.open[0];
    const b = m.open[1];
    if (m.cards[a].pair === m.cards[b].pair) {
      m.open = [];
      m.matched.add(a);
      m.matched.add(b);
      [a, b].forEach(idx => {
        const ce = stage.querySelector('.mem-card[data-card="' + idx + '"]');
        if (ce) {
          ce.classList.add("matched");
          ce.disabled = true;
        }
      });
      awardStar();
      countDaily(1);
      completeTask(true);
      sfx.correct();
      const foundEl = $("#memoryFound");
      if (foundEl) foundEl.textContent = (m.matched.size / 2) + " von " + session.total + " Paaren";
      updateProgress();
      if (m.matched.size / 2 >= session.total) {
        session.answered = true;
        const fb = $("#feedback");
        if (fb) {
          fb.className = "feedback good";
          fb.innerHTML = "<span>Alle Paare gefunden! 🎉</span>";
        }
        session.timers.push(setTimeout(() => {
          if (session && session.memory === m) finishRound();
        }, 650));
      }
    } else {
      m.lock = true;
      m.wrong += 1;
      sfx.wrong();
      session.timers.push(setTimeout(() => {
        if (!session || session.memory !== m) return;
        [a, b].forEach(idx => {
          const ce = stage.querySelector('.mem-card[data-card="' + idx + '"]');
          if (ce) {
            ce.classList.remove("flipped");
            ce.setAttribute("aria-label", "Karte " + (idx + 1) + ": verdeckt");
          }
        });
        m.open = [];
        m.lock = false;
      }, 950));
    }
  }

  /* ================= RESULT ================= */

  function launchConfetti(amount) {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const layer = $("#confetti");
    if (!layer) return;
    const colors = ["#ff5a5f", "#ffb703", "#06d6a0", "#3d8bfd", "#9b5de5", "#ff6fb5", "#ffd23f"];
    for (let i = 0; i < amount; i += 1) {
      const piece = document.createElement("span");
      piece.className = "confetti-piece";
      piece.style.left = (Math.random() * 100) + "vw";
      piece.style.background = colors[i % colors.length];
      piece.style.animationDuration = (2.2 + Math.random() * 1.8) + "s";
      piece.style.animationDelay = (Math.random() * 0.5) + "s";
      piece.style.width = (6 + Math.random() * 8) + "px";
      piece.style.height = (10 + Math.random() * 10) + "px";
      if (Math.random() < 0.35) piece.style.borderRadius = "50%";
      layer.appendChild(piece);
      setTimeout(() => piece.remove(), 5200);
    }
  }

  function renderResult(isNewSticker, prevRuns, prevBest) {
    const game = session.game;
    const total = session.total;
    const stars = session.stars;
    const ratio = total ? stars / total : 0;
    const isReview = session.review === true;
    const title = isReview
      ? (stars >= Math.ceil(total * 0.6) ? "Super geübt! 💪" : "Gut geübt! 💪")
      : (ratio >= 1 ? "Perfekt! 🎉" : ratio >= 0.7 ? "Super gemacht! ⭐" : ratio >= 0.4 ? "Gut geübt! 👍" : "Weiter so! 💪");
    const theme = THEMES.find(t => t.id === state.theme) || THEMES[0];
    session.speak = "Du hast " + stars + " von " + total + " Sternen gesammelt. " + (ratio >= 0.7 ? "Super gemacht!" : "Gut geübt!");
    let note = "";
    if (game.kind === "memory" && session.memory) note = "Du hast " + session.memory.moves + " Züge gebraucht.";
    else if (!isReview && !isNewSticker && prevRuns > 0 && stars > prevBest) note = "Neuer Rekord für dieses Spiel! 🏆";
    if (isReview && state.mistakes.length) note = "Es warten noch " + state.mistakes.length + " Aufgaben im Übungsbereich auf dich.";
    stage.innerHTML =
      '<div class="result">' +
      '<div class="result-badge" aria-hidden="true">' + game.icon + "</div>" +
      '<div class="result-stars" aria-hidden="true">' +
      Array.from({ length: total }, (_, i) => '<span class="' + (i < stars ? "" : "off") + '">⭐</span>').join("") + "</div>" +
      "<h2>" + title + "</h2>" +
      '<p class="result-text">Du hast <b>' + stars + " von " + total + "</b> Sternen gesammelt.</p>" +
      (note ? '<p class="result-note">' + esc(note) + "</p>" : "") +
      (isNewSticker ? '<p class="result-note new">🎁 Neuer Sticker: ' + esc(game.title) + " " + game.icon + "</p>" : "") +
      '<p class="result-mascot" aria-hidden="true">' + theme.mascot + " " + esc(theme.greeting) + "</p>" +
      '<div class="result-actions">' +
      '<button class="btn btn-primary" type="button" data-action="replay">' + (isReview ? "🔁 Nochmal üben" : "🔁 Nochmal spielen") + "</button>" +
      '<button class="btn btn-soft" type="button" data-action="home">🏠 Anderes Spiel wählen</button>' +
      "</div></div>";
    if (isNewSticker) showToast("🎁 Neuer Sticker: " + game.title);
    if (ratio >= 0.4) launchConfetti(ratio >= 1 ? 70 : 36);
    updateProgress();
  }

  /* ================= EVENTS ================= */

  function toggleFavorite(id) {
    const i = state.favorites.indexOf(id);
    if (i >= 0) {
      state.favorites.splice(i, 1);
      sfx.click();
      showToast("💔 Aus den Lieblingen entfernt");
    } else {
      state.favorites.push(id);
      sfx.star();
      const g = GAMES.find(x => x.id === id);
      showToast("💗 " + (g ? g.title : "Spiel") + " ist jetzt ein Liebling!");
    }
    saveState();
    renderGames();
  }

  function onHomeClick(e) {
    if (!activeChild) return;
    const fav = e.target.closest("[data-fav]");
    if (fav) {
      toggleFavorite(fav.dataset.fav);
      return;
    }
    const play = e.target.closest("[data-play]");
    if (play) {
      startGame(play.dataset.play);
      return;
    }
    const resumeBtn = e.target.closest("[data-resume]");
    if (resumeBtn) {
      if (state.resume) startGame(state.resume.gameId, { resume: state.resume });
      return;
    }
    const chip = e.target.closest("[data-filter]");
    if (chip) {
      sfx.click();
      if (chip.dataset.filter === "fit") {
        ui.ageFit = !ui.ageFit;
        if (ui.ageFit && ui.filter === "fav") ui.filter = "all";
      } else {
        ui.filter = chip.dataset.filter;
        if (chip.dataset.filter === "all") { ui.query = ""; ui.browseCat = "sprache"; const si = $("#searchInput"); if (si) si.value = ""; }
        else if (chip.dataset.filter !== "fav") ui.browseCat = chip.dataset.filter;
      }
      renderGames();
      return;
    }
    const sum = e.target.closest("[data-summit-cat]");
    if (sum) {
      sfx.click();
      ui.filter = sum.dataset.summitCat;
      ui.browseCat = sum.dataset.summitCat;
      renderGames();
      const lib = $(".library");
      if (lib && lib.scrollIntoView) lib.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (e.target.closest("#reviewBtn")) {
      if (!state.mistakes.length) return;
      sfx.click();
      startReview();
      return;
    }
    if (e.target.closest("#mixBtn")) {
      const prof = currentProf();
      const pool = GAMES.filter(g => g.minAge <= prof.maxAge);
      startGame(pick(pool.length ? pool : GAMES).id);
      return;
    }
    if (e.target.closest("#heroThemeBtn")) {
      sfx.click();
      openThemeModal();
    }
  }

  function onStageClick(e) {
    if (!session) return;
    const actionEl = e.target.closest("[data-action]");
    if (actionEl) {
      sfx.click();
      if (actionEl.dataset.action === "replay") {
        if (session.review) startReview();
        else startGame(session.game.id);
      } else if (actionEl.dataset.action === "home") showHome();
      return;
    }
    if (e.target.closest("#nextBtn")) {
      sfx.click();
      nextTask();
      return;
    }
    const kind = session.game.kind;
    if (kind === "quiz") {
      const opt = e.target.closest(".option");
      if (opt && !opt.disabled) answerQuiz(Number(opt.dataset.opt));
      return;
    }
    if (kind === "trace") {
      const crayon = e.target.closest(".crayon");
      if (crayon) {
        session.trace.color = crayon.dataset.color;
        $$(".crayon", stage).forEach(c => c.setAttribute("aria-pressed", c === crayon ? "true" : "false"));
        sfx.click();
        return;
      }
      if (e.target.closest("#demoBtn")) {
        sfx.click();
        runDemo();
        return;
      }
      if (e.target.closest("#clearBtn")) {
        sfx.click();
        clearTrace();
        return;
      }
      if (e.target.closest("#traceDoneBtn")) evaluateTrace();
      return;
    }
    if (kind === "build") {
      const tile = e.target.closest(".tile");
      if (tile && !tile.disabled) tapTile(Number(tile.dataset.tile));
      else if (e.target.closest("#buildClear")) clearBuild();
      return;
    }
    if (kind === "memory") {
      const card = e.target.closest(".mem-card");
      if (card && !card.disabled) flipCard(Number(card.dataset.card));
      return;
    }
    if (kind === "order") {
      const step = e.target.closest(".order-step");
      if (step && !step.disabled) tapOrder(Number(step.dataset.orderTap));
      return;
    }
    if (kind === "shop") {
      const prod = e.target.closest("[data-shop-item]");
      if (prod && !prod.disabled) { tapShopItem(prod.dataset.shopItem); return; }
      const coin = e.target.closest("[data-coin]");
      if (coin && !coin.disabled) { tapCoin(Number(coin.dataset.coin)); return; }
      if (e.target.closest("#coinUndo")) { undoCoin(); return; }
      if (e.target.closest("#shopPayBtn")) { shopToPay(); return; }
      if (e.target.closest("#shopCheckBtn")) { checkShopPay(); return; }
      return;
    }
    if (kind === "puzzle") {
      const tile = e.target.closest(".puzzle-tile");
      if (tile && !tile.disabled) tapPuzzle(Number(tile.dataset.puzzlePos));
      return;
    }
    if (kind === "catch") {
      const laneBtn = e.target.closest("[data-catch-lane]");
      if (laneBtn) { moveCatchLane(Number(laneBtn.dataset.catchLane)); return; }
      const field = e.target.closest("#catchField");
      if (field) {
        const r = field.getBoundingClientRect();
        moveCatchLane(Math.max(0, Math.min(2, Math.floor(3 * (e.clientX - r.left) / r.width))));
      }
    }
  }

  function bindPuzzleDrag() {
    if (!stage) return;
    stage.addEventListener("pointerdown", e => {
      if (!session || session.game.kind !== "puzzle" || !session.puzzle || session.puzzle.solved) return;
      const tile = e.target.closest(".puzzle-tile");
      if (!tile) return;
      session.puzzle.dragging = { from: Number(tile.dataset.puzzlePos), x: e.clientX, y: e.clientY, moved: false, over: null };
    });
    stage.addEventListener("pointermove", e => {
      const p = session && session.puzzle;
      if (!p || !p.dragging) return;
      const d = p.dragging;
      if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10) {
        d.moved = true;
        $$(".puzzle-tile", stage).forEach(el => el.classList.remove("drop-hover"));
        const src = stage.querySelector('.puzzle-tile[data-puzzle-pos="' + d.from + '"]');
        if (src) src.classList.add("drag-src");
      }
      if (d.moved) {
        $$(".puzzle-tile.drop-hover", stage).forEach(el => el.classList.remove("drop-hover"));
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const over = el && el.closest ? el.closest(".puzzle-tile") : null;
        if (over && Number(over.dataset.puzzlePos) !== d.from) {
          over.classList.add("drop-hover");
          d.over = Number(over.dataset.puzzlePos);
        } else {
          d.over = null;
        }
      }
    });
    const endDrag = e => {
      const p = session && session.puzzle;
      if (!p || !p.dragging) return;
      const d = p.dragging;
      p.dragging = null;
      $$(".puzzle-tile.drag-src, .puzzle-tile.drop-hover", stage).forEach(el => el.classList.remove("drag-src", "drop-hover"));
      if (!d.moved) return;
      p.suppressClickUntil = Date.now() + 300;
      let to = d.over;
      if (e && typeof e.clientX === "number") {
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const over = el && el.closest ? el.closest(".puzzle-tile") : null;
        if (over) to = Number(over.dataset.puzzlePos);
      }
      if (to != null && to !== d.from) {
        p.selected = null;
        swapPuzzle(d.from, to);
      }
    };
    stage.addEventListener("pointerup", endDrag);
    stage.addEventListener("pointercancel", () => {
      const p = session && session.puzzle;
      if (p) p.dragging = null;
    });
  }

  function toggleSound() {
    if (!activeChild) return;
    state.sound = !state.sound;
    if (!state.sound) cancelSpeech();
    else sfx.click();
    saveState();
    updateHeader();
    showToast(state.sound ? "🔊 Ton ist an" : "🔇 Ton ist aus");
  }

  function readCurrent() {
    if (!hasSpeechEngine()) return;
    if (app.admin.speech === false) {
      showToast("Vorlesen ist im Erwachsenenbereich ausgeschaltet.");
      return;
    }
    if (!state.sound) {
      showToast("🔇 Ton ist aus – schalte ihn oben ein, um vorzulesen.");
      return;
    }
    if (!session) return;
    if (session.speak) speakText(session.speak);
  }

  function deleteChild(id) {
    const i = app.children.findIndex(c => c.id === id);
    if (i < 0) return;
    app.children.splice(i, 1);
    try { localStorage.removeItem(backupKey(id)); } catch {}
    try { window.localStorage.removeItem(CHILD_PREFIX + id); } catch (e) { /* ignore */ }
    try { window.localStorage.removeItem(PIP_PREFIX + id); } catch (e) { /* ignore */ }
    if (app.activeChildId === id) {
      app.activeChildId = "";
      activeChild = null;
      state = defaultChildState();
    }
    saveApp();
    showToast("Kind gelöscht");
  }

  function resetChildProgress(id) {
    const old = loadChildState(id);
    const fresh = defaultChildState();
    fresh.theme = themeAllowed(old.theme) ? old.theme : "fuchs";
    snapshot(id,true);
    saveChildStateTo(id, fresh);
    try { window.localStorage.removeItem(PIP_PREFIX + id); } catch (e) { /* ignore */ }
    if (activeChild && activeChild.id === id) state = fresh;
    showToast("Fortschritt zurückgesetzt");
  }

  function toggleThemeLock(id) {
    if (id === "fuchs") return;
    const i = app.admin.lockedThemes.indexOf(id);
    const t = THEMES.find(x => x.id === id);
    if (i >= 0) app.admin.lockedThemes.splice(i, 1);
    else app.admin.lockedThemes.push(id);
    saveApp();
    sfx.click();
    showToast((app.admin.lockedThemes.includes(id) ? "🔒 " : "✓ ") + (t ? t.name : "Design") + (app.admin.lockedThemes.includes(id) ? " gesperrt" : " freigegeben"));
  }

  async function saveChildForm(form) {
    const name = form.querySelector("#childName").value.trim().replace(/\s+/g, " ");
    const birth = form.querySelector("#childBirth").value;
    const err = form.querySelector("#childFormError");
    const fail = msg => { if (err) { err.textContent = msg; err.hidden = false; } };
    if (name.length < 1 || name.length > 20) { fail("Bitte gib einen Namen mit 1 bis 20 Zeichen ein."); return; }
    const bd = parseBirthdate(birth);
    if (!bd) { fail("Bitte wähle ein gültiges Geburtsdatum."); return; }
    const age = calcAge(birth);
    if (age < 2 || age > 14) { fail("Bitte gib ein Geburtsdatum für ein Kind zwischen 2 und 14 Jahren ein."); return; }
    const id=adminEditingId || newChildId();
    const existing=childById(id);
    const updated=await protectChild(profileKey,{id,name,birthdate:birth,avatar:adminAvatarSel,createdAt:existing?.createdAt??Date.now()});
    if(!adminAuthed || !form.isConnected || (adminEditingId && adminEditingId!==id)) return;
    const named=!!form.querySelector("#shareDetails")?.checked;
    const share=named || form.querySelector("#shareProfile")?.checked;
    let shareId = null;
    if (adminEditingId) {
      const c = childById(adminEditingId);
      if (c) {
        if(share && !currentShare(c.id)) shareId=c.id;
        Object.assign(c,updated);
      }
      showToast("✓ Kind gespeichert");
    } else {
      if (app.children.length >= 12) return fail("Pro Konto sind höchstens 12 Profile möglich.");
      if (share) shareId = id;
      app.children.push(updated);
      saveChildStateTo(id, defaultChildState());
      claimLegacyPip();
      showToast("✓ " + name + " wurde angelegt");
    }
    saveApp();
    if (shareId) void shareNewProfile(shareId, age, adminAvatarSel, named);
    adminFormOpen = false;
    adminEditingId = null;
    sfx.correct();
    renderAdminContent();
  }

  async function saveCreds(form) {
    const user = form.querySelector("#credUser").value.trim();
    const cur = form.querySelector("#credPinCur").value;
    const pinNew = form.querySelector("#credPinNew").value;
    const pinRep = form.querySelector("#credPinRep").value;
    const msg = form.querySelector("#credsMsg");
    const fail = m => { if (msg) { msg.textContent = m; msg.hidden = false; } };
    if (await derivePassword(cur,app.admin.verifier.split(".")[0]) !== app.admin.verifier) return fail("Das aktuelle Passwort stimmt nicht.");
    if (user.length < 3 || user.length > 24) return fail("Der Benutzername braucht 3 bis 24 Zeichen.");
    if (otherAccounts.some(item=>accountName(item.admin.username)===accountName(user))) return fail("Dieser Benutzername ist schon vergeben.");
    if (pinNew || pinRep) {
      if (pinNew.trim().length<12 || pinNew.length>128) return fail("Das neue Passwort braucht mindestens 12 Zeichen.");
      if (pinNew !== pinRep) return fail("Die beiden neuen Passwörter stimmen nicht überein.");

    } else if (user === app.admin.username) {
      return fail("Nichts geändert. Gib ein neues Passwort ein oder ändere den Benutzernamen.");
    }
    const next=pinNew ? await newVerifier(pinNew) : app.admin.verifier;
    if(!adminAuthed || !form.isConnected) return;
    const key=await familyKey(pinNew||cur,next);
    const children=await Promise.all(app.children.map(c=>protectChild(key,c)));
    if(!adminAuthed || !form.isConnected) return;
    storeAccess(user,next,key,children);
    if (msg) { msg.hidden = true; msg.textContent = ""; }
    sfx.correct();
    showToast("✓ Zugang gespeichert");
    renderAdminContent();
  }

  async function onAdminClick(e) {
    if (e.target.closest("#adminBackBtn")) { sfx.click(); adminExit(); return; }
    if (e.target.closest("#adminLogoutBtn")) { signOut(); return; }
    if(!adminAuthed){
      const mode=e.target.closest("[data-access]")?.dataset.access;
      if(mode && mode!==accessMode){
        accessMode=mode;
        renderAdmin();
      }
      return;
    }
    const tabBtn = e.target.closest("[data-admin-tab]");
    if (tabBtn) {
      adminTab = tabBtn.dataset.adminTab;
      adminResetConfirm = false;
      if (adminTab !== "kinder") { adminFormOpen = false; adminDeleteId = null; }
      sfx.click();
      renderAdmin();
      return;
    }
    if (e.target.closest("#restoreChild")) return restoreChild(adminProgressId);
    if (e.target.closest("#newChildBtn")) {
      adminFormOpen = true;
      adminEditingId = null;
      adminAvatarSel = "🦊";
      adminDeleteId = null;
      renderAdminContent();
      return;
    }
    const editBtn = e.target.closest("[data-edit-child]");
    if (editBtn) {
      const c = childById(editBtn.dataset.editChild);
      if (c) {
        adminFormOpen = true;
        adminEditingId = c.id;
        adminAvatarSel = c.avatar;
        adminDeleteId = null;
        sfx.click();
        renderAdminContent();
      }
      return;
    }
    const delBtn = e.target.closest("[data-del-child]");
    if (delBtn) {
      adminDeleteId = delBtn.dataset.delChild;
      adminFormOpen = false;
      renderAdminContent();
      return;
    }
    const revoke = e.target.closest("[data-revoke]");
    if (revoke) {
      if (await revokeShare(revoke.dataset.revoke) && adminAuthed) {
        showToast("Freigabe widerrufen. Das lokale Profil bleibt erhalten.");
        if (!adminFormOpen) renderAdminContent();
      }
      return;
    }
    const confirmDel = e.target.closest("[data-confirm-del]");
    if (confirmDel) {
      const id = confirmDel.dataset.confirmDel;
      if (currentShare(id) && !(await revokeShare(id))) return;
      if (!adminAuthed || adminDeleteId !== id) return;
      deleteChild(id);
      adminDeleteId = null;
      renderAdminContent();
      return;
    }
    if (e.target.closest("[data-cancel-del]") || e.target.closest("#childCancelBtn")) {
      adminDeleteId = null;
      adminFormOpen = false;
      adminEditingId = null;
      renderAdminContent();
      return;
    }
    const avatarBtn = e.target.closest("[data-avatar]");
    if (avatarBtn) {
      adminAvatarSel = avatarBtn.dataset.avatar;
      $$(".avatar-opt", adminView).forEach(b => b.setAttribute("aria-pressed", b === avatarBtn ? "true" : "false"));
      sfx.click();
      return;
    }
    const progBtn = e.target.closest("[data-progress-child]");
    if (progBtn) {
      adminProgressId = progBtn.dataset.progressChild;
      adminResetConfirm = false;
      sfx.click();
      renderAdminContent();
      return;
    }
    if (e.target.closest("#resetProgressBtn")) {
      adminResetConfirm = true;
      renderAdminContent();
      return;
    }
    if (e.target.closest("#resetConfirmBtn")) {
      resetChildProgress(adminProgressId);
      adminResetConfirm = false;
      renderAdminContent();
      return;
    }
    if (e.target.closest("#resetCancelBtn")) {
      adminResetConfirm = false;
      renderAdminContent();
      return;
    }
    const themeBtn = e.target.closest("[data-toggle-theme]");
    if (themeBtn) {
      toggleThemeLock(themeBtn.dataset.toggleTheme);
      renderAdminContent();
    }
  }

  async function onAdminSubmit(e) {
    if (e.target && e.target.id === "adminLoginForm") {
      e.preventDefault();
      const user = ($("#adminUser") && $("#adminUser").value || "").trim();
      const pin = ($("#adminPin") && $("#adminPin").value) || "";
      const err = $("#adminError");
      const form=e.target;
      if(form.dataset.busy) return;
      form.dataset.busy="1";
      let reason;
      try { reason=await unlock(form,user,pin); }
      catch { reason="Zugang nicht verfügbar. Prüfe HTTPS und den Gerätespeicher."; }
      delete form.dataset.busy;
      if(!form.isConnected || form.closest("[hidden]")) return;
      if (!reason) {
        adminAuthed = true;
        renewAdmin();
        adminTab = "kinder";
        adminResetConfirm = false;
        if (pendingNewChild) {
          adminFormOpen = true;
          adminEditingId = null;
          adminAvatarSel = "🦊";
          pendingNewChild = false;
        }
        sfx.correct();
        renderAdmin();
      } else {
        if (err) {
          err.textContent = reason;
          err.hidden = false;
        }
        const card = $(".admin-card", adminView);
        if (card) {
          card.classList.remove("shake");
          void card.offsetWidth;
          card.classList.add("shake");
        }
        sfx.wrong();
        const pinEl = $("#adminPin");
        if (pinEl) { pinEl.value = ""; pinEl.focus(); }
      }
      return;
    }
    if(!adminAuthed) return;
    if (e.target && e.target.id === "childForm") {
      e.preventDefault();
      saveChildForm(e.target).catch(()=>showToast("Profil konnte nicht geschützt werden."));
      return;
    }
    if (e.target && e.target.id === "credsForm") {
      e.preventDefault();
      saveCreds(e.target).catch(()=>showToast("Zugang konnte nicht gespeichert werden."));
    }
  }

  function onAdminChange(e) {
    if(!adminAuthed) return;
    if (e.target && e.target.id === "setSpeech") {
      app.admin.speech = e.target.checked;
      if (!app.admin.speech) cancelSpeech();
      saveApp();
      updateHeader();
      showToast(app.admin.speech ? "🔊 Vorlesen ist erlaubt" : "🔇 Vorlesen ist ausgeschaltet");
    }
  }

  function bindEvents() {
    if ($("#brandBtn")) $("#brandBtn").addEventListener("click", () => {
      sfx.click();
      const view = document.body.dataset.view;
      if (view === "admin") { adminExit(); return; }
      if (view === "profile") { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
      if (!activeChild) { showProfileView(); return; }
      if (session) leaveGame();
      if (document.body.dataset.view === "home") { showPipView(false); return; }
      if (document.body.dataset.view === "pip") window.scrollTo({ top: 0, behavior: "smooth" });
    });
    if ($("#toPipBtn")) $("#toPipBtn").addEventListener("click", () => { sfx.click(); showPipView(false); });
    if ($("#backBtn")) $("#backBtn").addEventListener("click", () => { sfx.click(); leaveGame(); });
    if ($("#soundBtn")) $("#soundBtn").addEventListener("click", toggleSound);
    if ($("#themeBtn")) $("#themeBtn").addEventListener("click", () => { sfx.click(); openThemeModal(); });
    if ($("#treasureBtn")) $("#treasureBtn").addEventListener("click", () => { sfx.click(); openTreasure(); });
    if ($("#readBtn")) $("#readBtn").addEventListener("click", () => { sfx.click(); readCurrent(); });
    if ($("#profileBtn")) $("#profileBtn").addEventListener("click", () => { sfx.click(); showProfileView(); });

    if (profileView) profileView.addEventListener("click", e => {
      const card = e.target.closest("[data-child]");
      if (card) { sfx.click(); enterChild(card.dataset.child); return; }
      if (e.target.closest("#createParent")) { openAdmin(true,true); return; }
      if (e.target.closest("#firstChildBtn") || e.target.closest("#addChildBtn")) { sfx.click(); openAdmin(true); return; }
      if (e.target.closest("#pickAdminBtn, #familyAccess, #resumeAccount")) { sfx.click(); openAdmin(false); }
    });

    if (adminView) {
      adminView.addEventListener("click", renewAdmin);
      adminView.addEventListener("input", renewAdmin);
      adminView.addEventListener("click", onAdminClick);
      adminView.addEventListener("submit", onAdminSubmit);
      adminView.addEventListener("change", onAdminChange);
    }

    if (foxCompanion) {
      const foxBtn = $("#foxBtn");
      if (foxBtn) foxBtn.addEventListener("click", () => {
        sfx.click();
        quiet=!foxBubble.hidden;
        foxCompanion.classList.toggle("talking",!quiet);
        refreshGuide();
        if(quiet) cancelSpeech();
      });
      const fsb = $("#foxSpeakBtn");
      if (fsb) fsb.addEventListener("click", e => { e.stopPropagation(); speakBubble(); });
      const fbc = $("#foxBubbleClose");
      if (fbc) fbc.addEventListener("click", e => { e.stopPropagation(); quiet=true; foxHide(); refreshGuide(); cancelSpeech(); });
    }

    if (homeView) homeView.addEventListener("click", onHomeClick);
    const searchInput = $("#searchInput");
    if (searchInput) searchInput.addEventListener("input", e => {
      ui.query = e.target.value;
      renderGames();
    });
    if (stage) {
      stage.addEventListener("click", onStageClick);
      stage.addEventListener("change", e => {
        if (e.target && e.target.id === "factorSelect") changeFactor(e.target.value);
      });
    }
    [treasureModal, themeModal].forEach(dlg => {
      if (!dlg) return;
      dlg.addEventListener("click", e => {
        if (e.target === dlg || (e.target.closest && e.target.closest("[data-close]"))) closeDialog(dlg);
      });
      dlg.addEventListener("close", () => {
        if (lastFocus && typeof lastFocus.focus === "function") {
          try { lastFocus.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
        }
      });
    });
    if (themeBody) themeBody.addEventListener("click", e => {
      const pickBtn = e.target.closest("[data-theme-pick]");
      if (pickBtn && activeChild) {
        if (!themeAllowed(pickBtn.dataset.themePick)) return;
        sfx.click();
        applyTheme(pickBtn.dataset.themePick);
        updateHeroPersonal();
        closeDialog(themeModal);
        const pickedTheme = THEMES.find(t => t.id === pickBtn.dataset.themePick);
        showToast("🎨 " + (pickedTheme ? pickedTheme.name : "Design") + " ist an!");
        return;
      }
      const ageBtn = e.target.closest("[data-age]");
      if (ageBtn) {
        sfx.click();
        ui.ageFilter = ageBtn.dataset.age;
        renderThemeModal();
      }
    });
    window.addEventListener("keydown", e => {
      const tag = e.target && e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (!session || session.game.kind !== "catch" || document.body.dataset.view !== "play") return;
      if (e.key === "ArrowLeft") { e.preventDefault(); moveCatchLane((session.catch ? session.catch.lane : 1) - 1); }
      else if (e.key === "ArrowRight") { e.preventDefault(); moveCatchLane((session.catch ? session.catch.lane : 1) + 1); }
    });
    window.addEventListener("popstate", () => {
      if (session) showHome();
    });
  }

  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    if (!/^https?:$/.test(location.protocol)) return;
    try { navigator.serviceWorker.register("./sw.js").catch(() => { /* offline/unsupported */ }); } catch (e) { /* ignore */ }
  }

  /* ================= INIT ================= */

  function init() {
    homeView = $("#homeView");
    playView = $("#playView");
    profileView = $("#profileView");
    adminView = $("#adminView");
    pipRoot = $("#pipRoot");
    claimLegacyPip();
    for (const child of app.children) absorbPipState(child.id, readPipBlob(child.id));
    stage = $("#gameStage");
    treasureModal = $("#treasureModal");
    themeModal = $("#themeModal");
    treasureBody = $("#treasureBody");
    themeBody = $("#themeBody");
    foxCompanion = $("#foxCompanion");
    foxBubble = $("#foxBubble");
    if (!hasSpeechEngine()) {
      const rb = $("#readBtn");
      if (rb) rb.hidden = true;
    } else if (speechOK) {
      try { window.speechSynthesis.addEventListener("voiceschanged", () => { pickVoice(); updateSpeechVoiceHint(); }); } catch (e) { /* ignore */ }
      pickVoice();
    }
    window.addEventListener("lernfuchs:speechready", () => { updateHeader(); updateSpeechVoiceHint(); });
    bindEvents();
    bindPuzzleDrag();
    registerServiceWorker();
    showProfileView();
    if(location.hash==="#elternkonto"){
      history.replaceState(null,"",location.pathname+location.search);
      openAdmin(true,true);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
