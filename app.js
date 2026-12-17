(function () {
  "use strict";

  const { CATEGORIES, THEMES, GAMES } = window.LERN_APP;
  const D = window.LERN_DATA;

  const STORAGE_KEY = "lernwelt-v1";
  const LEGACY_KEY = "lernfuchs-v1";
  const GOAL = 10;
  const HOME_TITLE = "Lernfuchs – 78 Lernspiele & 9 Designs";
  const CAT_COLORS = { sprache: "#ff8a65", schreiben: "#b07cff", zahlen: "#4fa8ff", wissen: "#4fbf7f", welt: "#2fb8b0", denken: "#ffb020" };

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

  let stage, homeView, playView, treasureModal, themeModal, treasureBody, themeBody, factorSelect;
  let audioCtx = null;
  let toastTimer = null;
  let voice = null;
  let lastFocus = null;

  const ui = { filter: "all", query: "", ageFilter: "all" };
  let session = null;

  /* ================= STATE ================= */

  function todayKey() {
    const d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function defaultState() {
    return {
      version: 1,
      stars: 0,
      theme: "fuchs",
      sound: true,
      stickers: [],
      played: {},
      favorites: [],
      daily: { date: todayKey(), count: 0 },
      themesUsed: ["fuchs"],
      settings: { factor: 0 }
    };
  }

  function normalizeState(raw) {
    const base = defaultState();
    if (!raw || typeof raw !== "object") return base;
    const validIds = new Set(GAMES.map(g => g.id));
    const validThemes = new Set(THEMES.map(t => t.id));
    base.stars = Number.isFinite(Number(raw.stars)) && Number(raw.stars) > 0 ? Math.floor(Number(raw.stars)) : 0;
    base.theme = validThemes.has(raw.theme) ? raw.theme : "fuchs";
    base.sound = raw.sound !== false;
    base.stickers = Array.isArray(raw.stickers) ? [...new Set(raw.stickers.filter(id => validIds.has(id)))] : [];
    base.favorites = Array.isArray(raw.favorites) ? [...new Set(raw.favorites.filter(id => validIds.has(id)))] : [];
    base.played = {};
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
    return base;
  }

  function loadState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) return normalizeState(JSON.parse(raw));
      const legacy = window.localStorage.getItem(LEGACY_KEY);
      if (legacy) {
        const old = JSON.parse(legacy);
        if (old && Number.isFinite(Number(old.stars)) && Number(old.stars) > 0) {
          const fresh = defaultState();
          fresh.stars = Math.floor(Number(old.stars));
          return fresh;
        }
      }
    } catch (e) { /* storage can be blocked */ }
    return defaultState();
  }

  function saveState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) { /* ignore quota / privacy errors */ }
  }

  const state = loadState();

  /* ================= SOUND ================= */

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

  /* ================= SPEECH ================= */

  function pickVoice() {
    if (!speechOK) return null;
    try {
      const voices = window.speechSynthesis.getVoices() || [];
      voice = voices.find(v => /^de[-_]CH/i.test(v.lang)) || voices.find(v => /^de/i.test(v.lang)) || null;
    } catch (e) { voice = null; }
    return voice;
  }

  function cancelSpeech() {
    if (!speechOK) return;
    try { window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  }

  function speakText(text) {
    if (!speechOK || !text) return;
    cancelSpeech();
    try {
      const u = new window.SpeechSynthesisUtterance(text);
      u.lang = "de-DE";
      u.rate = 0.85;
      u.pitch = 1.05;
      const v = voice || pickVoice();
      if (v) u.voice = v;
      window.speechSynthesis.speak(u);
    } catch (e) { /* ignore */ }
  }

  /* ================= THEME & HEADER ================= */

  function applyTheme(id, opts) {
    opts = opts || {};
    const theme = THEMES.find(t => t.id === id) || THEMES[0];
    document.documentElement.dataset.theme = theme.id;
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme.themeColor);
    state.theme = theme.id;
    if (!state.themesUsed.includes(theme.id)) state.themesUsed.push(theme.id);
    const greeting = $("#heroGreeting");
    if (greeting) greeting.textContent = theme.greeting;
    const text = $("#heroText");
    if (text) text.textContent = theme.text;
    const mascot = $("#heroMascot");
    if (mascot) mascot.textContent = theme.mascot;
    const float = $("#heroFloat");
    if (float) float.innerHTML = theme.floaters.map((f, i) => '<span style="--i:' + i + '" aria-hidden="true">' + f + "</span>").join("");
    const tIcon = $("#themeBtnIcon");
    if (tIcon) tIcon.textContent = theme.emoji;
    const tLabel = $("#themeBtnLabel");
    if (tLabel) tLabel.textContent = "Design";
    $("#themeBtn").setAttribute("aria-label", "Design wählen. Aktuell: " + theme.name);
    if (opts.save !== false) saveState();
    if (session && session.game.kind === "trace" && !session.done && session.trace) renderTraceCanvas();
  }

  function updateHeader() {
    const count = $("#starCount");
    if (count) count.textContent = state.stars;
    const soundBtn = $("#soundBtn");
    if (soundBtn) {
      soundBtn.setAttribute("aria-pressed", state.sound ? "true" : "false");
      const icon = $("#soundIcon");
      if (icon) icon.textContent = state.sound ? "🔊" : "🔇";
      const label = $("#soundLabel");
      if (label) label.textContent = state.sound ? "Ton an" : "Ton aus";
    }
  }

  function updateDailyUI() {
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
    if (!state.daily || state.daily.date !== todayKey()) state.daily = { date: todayKey(), count: 0 };
    state.daily.count += n || 1;
    updateDailyUI();
    saveState();
  }

  function awardStar() {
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
    toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
  }

  /* ================= DIALOGS ================= */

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

  function renderTreasure() {
    if (!treasureBody) return;
    const validIds = new Set(GAMES.map(g => g.id));
    const stickers = state.stickers.filter(id => validIds.has(id));
    const playedIds = Object.keys(state.played).filter(id => validIds.has(id) && state.played[id].runs > 0);
    const rounds = playedIds.reduce((n, id) => n + (state.played[id].runs || 0), 0);
    const themesUsed = Math.max(1, state.themesUsed.length);
    const badges = [
      ["🎈", "Erstes Spiel geschafft", rounds >= 1],
      ["⭐", "25 Sterne gesammelt", state.stars >= 25],
      ["🌟", "100 Sterne gesammelt", state.stars >= 100],
      ["💫", "250 Sterne gesammelt", state.stars >= 250],
      ["🎮", "3 Spiele ausprobiert", playedIds.length >= 3],
      ["🏆", "10 Spiele ausprobiert", playedIds.length >= 10],
      ["🧭", "30 Spiele ausprobiert", playedIds.length >= 30],
      ["🎨", "3 Designs ausprobiert", themesUsed >= 3],
      ["🎁", "10 Sticker gesammelt", stickers.length >= 10],
      ["👑", "Alle " + GAMES.length + " Sticker", stickers.length >= GAMES.length]
    ];
    const stats = [
      [state.stars, "Sterne"],
      [stickers.length + "/" + GAMES.length, "Sticker"],
      [playedIds.length + "/" + GAMES.length, "Spiele"],
      [rounds, "Runden"]
    ];
    treasureBody.innerHTML =
      '<div class="stats-row">' + stats.map(s =>
        '<div class="stat-card"><span class="stat-num">' + esc(s[0]) + '</span><span class="stat-label">' + esc(s[1]) + "</span></div>"
      ).join("") + "</div>" +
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
    const filters = [["all", "Alle Altersgruppen"], ["young", "Für Jüngere (3–6)"], ["older", "Für Ältere (7–10)"]];
    const list = THEMES.filter(t => ui.ageFilter === "all" || t.filters.includes(ui.ageFilter));
    themeBody.innerHTML =
      '<div class="age-filter" role="group" aria-label="Alter auswählen">' +
      filters.map(f => '<button class="chip" type="button" data-age="' + f[0] + '" aria-pressed="' + (ui.ageFilter === f[0] ? "true" : "false") + '">' + esc(f[1]) + "</button>").join("") +
      "</div>" +
      '<div class="theme-grid">' + list.map(t =>
        '<button class="theme-card" type="button" data-theme-pick="' + t.id + '" aria-pressed="' + (state.theme === t.id ? "true" : "false") + '" aria-label="Design ' + esc(t.name) + ", " + esc(t.tag) + ", " + esc(t.ages) + '">' +
        '<span class="theme-preview" style="background:linear-gradient(135deg,' + t.preview[0] + "," + t.preview[2] + ')">' +
        '<span class="tp-dot" style="background:' + t.preview[1] + '"></span>' +
        '<span class="tp-bar" style="background:' + t.preview[1] + '"></span>' +
        '<span class="tp-emoji">' + t.emoji + "</span></span>" +
        '<span class="theme-name">' + t.emoji + " " + esc(t.name) + "</span>" +
        '<span class="theme-tag">' + esc(t.tag) + "</span>" +
        '<span class="theme-age">' + esc(t.ages) + "</span>" +
        '<span class="theme-check" aria-hidden="true">✓</span></button>'
      ).join("") + "</div>";
  }

  function openThemeModal() {
    renderThemeModal();
    openDialog(themeModal);
  }

  /* ================= HOME ================= */

  function renderContinue() {
    const section = $("#continueSection");
    const list = $("#continueList");
    if (!section || !list) return;
    const recent = Object.keys(state.played)
      .filter(id => state.played[id] && state.played[id].runs > 0 && GAMES.some(g => g.id === id))
      .sort((a, b) => (state.played[b].last || 0) - (state.played[a].last || 0))
      .slice(0, 4)
      .map(id => GAMES.find(g => g.id === id));
    section.hidden = recent.length === 0;
    list.innerHTML = recent.map(g => {
      const p = state.played[g.id];
      return '<button class="continue-chip" type="button" data-play="' + g.id + '">' +
        '<span class="cc-emoji" aria-hidden="true">' + g.icon + "</span>" +
        '<span class="cc-title">' + esc(g.title) + "</span>" +
        '<span class="cc-best">⭐ ' + (p.best || 0) + "/" + g.maxStars + "</span></button>";
    }).join("");
  }

  function renderChips() {
    const wrap = $("#filterChips");
    if (!wrap) return;
    const favCount = state.favorites.length;
    const chips = [['all', "🌟 Alle", GAMES.length]]
      .concat(CATEGORIES.map(c => [c.id, c.icon + " " + c.title, GAMES.filter(g => g.cat === c.id).length]))
      .concat([["fav", "💗 Lieblinge", favCount]]);
    wrap.innerHTML = chips.map(c =>
      '<button class="chip" type="button" data-filter="' + c[0] + '" aria-pressed="' + (ui.filter === c[0] ? "true" : "false") + '">' +
      esc(c[1]) + ' <span class="chip-count">' + c[2] + "</span></button>"
    ).join("");
  }

  function gameCardHTML(g) {
    const p = state.played[g.id];
    const isFav = state.favorites.includes(g.id);
    const kindLabel = g.kind === "trace" ? "✏️ Nachspuren" : g.kind === "build" ? "🧱 Bauen" : g.kind === "memory" ? "🃏 Paare" : "";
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
    const q = ui.query.trim().toLowerCase();
    let visible = GAMES.filter(g => {
      if (ui.filter === "fav") return state.favorites.includes(g.id);
      if (ui.filter !== "all") return g.cat === ui.filter;
      return true;
    });
    if (q) visible = visible.filter(g => (g.title + " " + g.desc).toLowerCase().includes(q));
    const totalLabel = $("#libraryTitle");
    if (totalLabel) totalLabel.textContent = GAMES.length + " Lernspiele";
    if (!visible.length) {
      let msg = "Nichts gefunden. Versuch es mit einem anderen Wort. 🔍";
      if (ui.filter === "fav" && !q) msg = "Noch keine Lieblinge. Tippe bei einem Spiel auf das Herz 🤍, dann findest du es hier schnell wieder. 💗";
      listEl.innerHTML = '<div class="empty">' + msg + "</div>";
      return;
    }
    let html = "";
    for (const cat of CATEGORIES) {
      const items = visible.filter(g => g.cat === cat.id);
      if (!items.length) continue;
      html += '<section class="cat-section" data-cat="' + cat.id + '" style="--cat:' + CAT_COLORS[cat.id] + '" aria-labelledby="cat-' + cat.id + '">' +
        '<div class="cat-head"><h2 id="cat-' + cat.id + '">' + cat.icon + " " + esc(cat.title) + "</h2>" +
        '<span class="cat-count">' + items.length + " " + (items.length === 1 ? "Spiel" : "Spiele") + "</span>" +
        '<span class="cat-sub">' + esc(cat.sub) + "</span></div>" +
        '<div class="cards">' + items.map(gameCardHTML).join("") + "</div></section>";
    }
    listEl.innerHTML = html;
  }

  function renderHome() {
    applyTheme(state.theme, { save: false });
    updateHeader();
    updateDailyUI();
    renderContinue();
    renderGames();
  }

  /* ================= SESSION HELPERS ================= */

  function clearSessionTimers() {
    if (!session) return;
    (session.timers || []).forEach(id => clearTimeout(id));
    session.timers = [];
  }

  function taskKey(t) {
    if (t.key) return String(t.key);
    return [t.question || "", t.promptHTML || t.prompt || "", t.answer == null ? "" : t.answer].join("|");
  }

  function makeRound(game, total, factor) {
    const tasks = [];
    const seen = new Set();
    for (let tries = 0; tries < 150 && tasks.length < total; tries += 1) {
      const t = game.make({ factor });
      const k = taskKey(t);
      if (seen.has(k)) continue;
      seen.add(k);
      tasks.push(t);
    }
    for (let guard = 0; tasks.length < total && guard < 300; guard += 1) {
      const t = game.make({ factor });
      if (tasks.length && taskKey(t) === taskKey(tasks[tasks.length - 1])) continue;
      tasks.push(t);
    }
    while (tasks.length < total) tasks.push(game.make({ factor }));
    return tasks;
  }

  function startGame(id) {
    const game = GAMES.find(g => g.id === id);
    if (!game) return;
    cancelDemo();
    clearSessionTimers();
    cancelSpeech();
    closeAllModals();
    session = {
      game,
      index: 0,
      total: game.maxStars,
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
      memory: null
    };
    if (game.kind !== "memory") session.tasks = makeRound(game, session.total, state.settings.factor || 0);
    homeView.hidden = true;
    playView.hidden = false;
    $("#playIcon").textContent = game.icon;
    $("#playTitle").textContent = game.title;
    document.title = game.title + " – Lernfuchs";
    $("#progressBar").style.width = "0%";
    $("#sessionStars").textContent = "⭐ 0";
    try { window.history.pushState({ view: "play", game: id }, ""); } catch (e) { /* ignore */ }
    sfx.click();
    if (game.kind === "memory") startMemory();
    else if (game.kind === "trace") renderTrace();
    else if (game.kind === "build") renderBuild();
    else renderQuiz();
    window.scrollTo(0, 0);
  }

  function showHome() {
    cancelDemo();
    clearSessionTimers();
    cancelSpeech();
    session = null;
    playView.hidden = true;
    homeView.hidden = false;
    document.title = HOME_TITLE;
    renderHome();
    window.scrollTo(0, 0);
  }

  function updateProgress() {
    if (!session) return;
    let done = 0;
    if (session.done) done = session.total;
    else if (session.game.kind === "memory") done = session.memory ? session.memory.matched.size / 2 : 0;
    else done = session.index + (session.answered ? 1 : 0);
    const bar = $("#progressBar");
    if (bar) bar.style.width = Math.round(done / session.total * 100) + "%";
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
    renderCurrent();
  }

  function renderCurrent() {
    if (!session) return;
    const kind = session.game.kind;
    if (kind === "trace") renderTrace();
    else if (kind === "build") renderBuild();
    else if (kind === "memory") renderMemory();
    else renderQuiz();
  }

  function finishRound() {
    if (!session || session.done) return;
    session.done = true;
    session.answered = true;
    cancelSpeech();
    const game = session.game;
    const prev = state.played[game.id] || { runs: 0, best: 0, last: 0 };
    const prevRuns = prev.runs || 0;
    const prevBest = prev.best || 0;
    const isNewSticker = !state.stickers.includes(game.id);
    state.played[game.id] = { runs: prevRuns + 1, best: Math.max(prevBest, session.stars), last: Date.now() };
    if (isNewSticker) state.stickers.push(game.id);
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

  function renderQuiz() {
    const t = session.tasks[session.index];
    const game = session.game;
    session.firstTry = true;
    session.answered = false;
    const options = (t.options || []).map(normalizeOption);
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
  }

  function answerQuiz(i) {
    if (!session || session.answered || session.game.kind !== "quiz") return;
    const t = session.tasks[session.index];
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
    session.tasks = makeRound(game, session.total, state.settings.factor);
    renderQuiz();
    showToast(state.settings.factor ? "Reihe " + state.settings.factor + " gestartet" : "Gemischt gestartet");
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
      ctx.font = '800 250px "Baloo 2", "Nunito", sans-serif';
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
        ctx.font = '800 15px "Nunito", sans-serif';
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
    session.firstTry = true;
    session.answered = false;
    session.speak = t.speak || "Spure nach.";
    const palette = ["#ff5a5f", "#ff9f1c", "#2ec4b6", "#3d8bfd", "#9b5de5", "#ff6fb5", "#3a2e39"];
    session.trace = { task: t, userStrokes: [], active: null, color: palette[0], demo: null, demoRaf: 0, demoTimer: 0, canvas: null, ctx: null };
    stage.innerHTML =
      '<div class="trace-head"><span class="trace-hint">' + esc(t.hint || "") + "</span></div>" +
      '<div class="trace-layout">' +
      '<div class="trace-board"><canvas id="traceCanvas" width="360" height="360" aria-label="Schreibfeld: ' + esc(t.char) + ' nachspuren"></canvas></div>' +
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
    const ratio = stars / total;
    const title = ratio >= 1 ? "Perfekt! 🎉" : ratio >= 0.7 ? "Super gemacht! ⭐" : ratio >= 0.4 ? "Gut geübt! 👍" : "Weiter so! 💪";
    const theme = THEMES.find(t => t.id === state.theme) || THEMES[0];
    session.speak = "Du hast " + stars + " von " + total + " Sternen gesammelt. " + (ratio >= 0.7 ? "Super gemacht!" : "Gut geübt!");
    let note = "";
    if (game.kind === "memory" && session.memory) note = "Du hast " + session.memory.moves + " Züge gebraucht.";
    else if (!isNewSticker && prevRuns > 0 && stars > prevBest) note = "Neuer Rekord für dieses Spiel! 🏆";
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
      '<button class="btn btn-primary" type="button" data-action="replay">🔁 Nochmal spielen</button>' +
      '<button class="btn btn-soft" type="button" data-action="home">🏠 Anderes Spiel wählen</button>' +
      "</div></div>";
    if (isNewSticker) showToast("🎁 Neuer Sticker: " + game.title);
    if (ratio >= 0.4) launchConfetti(ratio >= 1 ? 70 : 36);
    updateProgress();
  }

  /* ================= EVENTS ================= */

  function onHomeClick(e) {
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
    const chip = e.target.closest("[data-filter]");
    if (chip) {
      ui.filter = chip.dataset.filter;
      sfx.click();
      renderGames();
      return;
    }
    if (e.target.closest("#mixBtn")) {
      const ids = GAMES.map(g => g.id);
      const current = session ? session.game.id : null;
      let id = pick(ids);
      for (let i = 0; i < 6 && id === current; i += 1) id = pick(ids);
      startGame(id);
      return;
    }
    if (e.target.closest("#heroThemeBtn")) {
      sfx.click();
      openThemeModal();
    }
  }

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

  function onStageClick(e) {
    if (!session) return;
    const actionEl = e.target.closest("[data-action]");
    if (actionEl) {
      sfx.click();
      if (actionEl.dataset.action === "replay") startGame(session.game.id);
      else if (actionEl.dataset.action === "home") showHome();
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
      if (e.target.closest("#traceDoneBtn")) {
        evaluateTrace();
      }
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
    }
  }

  function toggleSound() {
    state.sound = !state.sound;
    if (!state.sound) cancelSpeech();
    else sfx.click();
    saveState();
    updateHeader();
    showToast(state.sound ? "🔊 Ton ist an" : "🔇 Ton ist aus");
  }

  function readCurrent() {
    if (!speechOK) return;
    if (!session) return;
    if (session.speak) speakText(session.speak);
  }

  function bindEvents() {
    $("#brandBtn").addEventListener("click", () => {
      sfx.click();
      if (session) showHome();
      else {
        renderHome();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
    $("#backBtn").addEventListener("click", () => {
      sfx.click();
      showHome();
    });
    $("#soundBtn").addEventListener("click", toggleSound);
    $("#themeBtn").addEventListener("click", () => {
      sfx.click();
      openThemeModal();
    });
    $("#treasureBtn").addEventListener("click", () => {
      sfx.click();
      openTreasure();
    });
    $("#readBtn").addEventListener("click", () => {
      sfx.click();
      readCurrent();
    });
    homeView.addEventListener("click", onHomeClick);
    $("#searchInput").addEventListener("input", e => {
      ui.query = e.target.value;
      renderGames();
    });
    stage.addEventListener("click", onStageClick);
    stage.addEventListener("change", e => {
      if (e.target && e.target.id === "factorSelect") changeFactor(e.target.value);
    });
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
    themeBody.addEventListener("click", e => {
      const pickBtn = e.target.closest("[data-theme-pick]");
      if (pickBtn) {
        sfx.click();
        applyTheme(pickBtn.dataset.themePick);
        renderThemeModal();
        return;
      }
      const ageBtn = e.target.closest("[data-age]");
      if (ageBtn) {
        sfx.click();
        ui.ageFilter = ageBtn.dataset.age;
        renderThemeModal();
      }
    });
    window.addEventListener("popstate", () => {
      if (session) showHome();
    });
  }

  /* ================= INIT ================= */

  function init() {
    homeView = $("#homeView");
    playView = $("#playView");
    stage = $("#gameStage");
    treasureModal = $("#treasureModal");
    themeModal = $("#themeModal");
    treasureBody = $("#treasureBody");
    themeBody = $("#themeBody");
    if (!speechOK) {
      const rb = $("#readBtn");
      if (rb) rb.hidden = true;
    } else {
      try { window.speechSynthesis.addEventListener("voiceschanged", pickVoice); } catch (e) { /* ignore */ }
      pickVoice();
    }
    applyTheme(state.theme, { save: false });
    saveState();
    bindEvents();
    renderHome();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
