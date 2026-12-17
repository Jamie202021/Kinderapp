(function () {
  "use strict";

  const D = window.LERN_DATA;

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
  const isEmojiOnly = text => /^[\p{Extended_Pictographic}\uFE0F\u200D\s]+$/u.test(String(text).trim());
  const cap = text => text.charAt(0).toUpperCase() + text.slice(1);
  const pad2 = n => String(n).padStart(2, "0");
  const ABC = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
  const LOWERCASE = [..."abcdefghijklmnopqrstuvwxyzäöü"];

  const CATEGORIES = [
    { id: "sprache", icon: "🔤", title: "Buchstaben & Sprache", sub: "Lesen, reimen und Wörter entdecken" },
    { id: "schreiben", icon: "✍️", title: "Schreiben & Gestalten", sub: "Spuren, Wörter bauen, kreativ sein" },
    { id: "zahlen", icon: "🔢", title: "Zahlen & Rechnen", sub: "Zählen, rechnen, Uhrzeit und mehr" },
    { id: "wissen", icon: "🌍", title: "Natur & Wissen", sub: "Tiere, Pflanzen, Farben und Formen" },
    { id: "welt", icon: "🌐", title: "Welt & Englisch", sub: "Länder, Fahrzeuge und erste englische Wörter" },
    { id: "denken", icon: "🧠", title: "Logik & Spass", sub: "Memory, Muster und Knobelspiele" },
    { id: "alltag", icon: "🏠", title: "Alltag & Spiele", sub: "Morgenroutine, Schuhe binden, Einkaufen, Puzzle und Fangspiel" }
  ];

  const THEMES = [
    {
      id: "fuchs", name: "Lernfuchs", emoji: "🦊", tag: "Gemütlich & schlau", ages: "4–10 Jahre",
      filters: ["young", "older"], mascot: "🦊", floaters: ["✨", "📚", "🌟"],
      greeting: "Hallo, kleiner Lernfuchs!",
      text: "Schau dich um: 83 Spiele zum Schreiben, Rechnen, Entdecken und Staunen warten auf dich!",
      preview: ["#ffdc79", "#6743d6", "#fff8ec"], themeColor: "#fff8ec"
    },
    {
      id: "weltraum", name: "Weltraum", emoji: "🚀", tag: "Für Sternegucker", ages: "7–10 Jahre",
      filters: ["older"], mascot: "🚀", floaters: ["🪐", "⭐", "🌙"],
      greeting: "Hallo, Weltraumforscher!",
      text: "Reise durch die Galaxis und trainiere dein Wissen in 83 Spielen. Bereit zum Abheben?",
      preview: ["#1b2450", "#6fe7ff", "#0f1535"], themeColor: "#0f1535"
    },
    {
      id: "ozean", name: "Unterwasser", emoji: "🐳", tag: "Meer & Meeresbewohner", ages: "4–9 Jahre",
      filters: ["young", "older"], mascot: "🐳", floaters: ["🫧", "🐠", "🐚"],
      greeting: "Hallo, Meeresentdecker!",
      text: "Tauche ein in eine bunte Welt voller Buchstaben, Zahlen und Meeresabenteuer!",
      preview: ["#0d8fd9", "#ffd166", "#e8f9ff"], themeColor: "#e8f9ff"
    },
    {
      id: "dino", name: "Dinowelt", emoji: "🦕", tag: "Dinos & Abenteuer", ages: "4–9 Jahre",
      filters: ["young", "older"], mascot: "🦕", floaters: ["🌿", "🥚", "🌋"],
      greeting: "Hallo, Dino-Fan!",
      text: "Stampfe mit den Dinos durch die Lernwelt und entdecke 78 spannende Spiele!",
      preview: ["#4f9c45", "#ffb703", "#f4f7e4"], themeColor: "#f4f7e4"
    },
    {
      id: "zauber", name: "Zauberwald", emoji: "🦄", tag: "Magie & Einhörner", ages: "4–9 Jahre",
      filters: ["young", "older"], mascot: "🦄", floaters: ["✨", "💫", "🦋"],
      greeting: "Hallo, Zauberkind!",
      text: "Magie liegt in der Luft: Lerne spielend mit Einhörnern, Feen und Sternen!",
      preview: ["#a24de0", "#ff7bb5", "#fbf0ff"], themeColor: "#fbf0ff"
    },
    {
      id: "bauernhof", name: "Bauernhof", emoji: "🐮", tag: "Tiere & Natur", ages: "3–7 Jahre",
      filters: ["young"], mascot: "🐮", floaters: ["🌻", "🐥", "🥕"],
      greeting: "Hallo, Hofentdecker!",
      text: "Auf dem Bauernhof gibt es viel zu lernen. Komm mit auf den Hof und sammle Sterne!",
      preview: ["#5bbd4a", "#ffcf4a", "#f3fbe9"], themeColor: "#f3fbe9"
    },
    {
      id: "rennbahn", name: "Rennbahn", emoji: "🏎️", tag: "Schnell & spannend", ages: "5–10 Jahre",
      filters: ["young", "older"], mascot: "🏎️", floaters: ["🏁", "⚡", "🏆"],
      greeting: "Hallo, Rennfahrer!",
      text: "Startklar für die Lernstrecke? Gib Gas, löse Aufgaben und sammle Sterne!",
      preview: ["#e23b2e", "#ffc400", "#1e1e26"], themeColor: "#fff4ee"
    },
    {
      id: "eis", name: "Eiswelt", emoji: "⛄", tag: "Winter & Schnee", ages: "4–10 Jahre",
      filters: ["young", "older"], mascot: "⛄", floaters: ["❄️", "🐧", "✨"],
      greeting: "Hallo, Schneefreund!",
      text: "Kuschelig kalt und voller Abenteuer – entdecke die Eiswelt und sammle Sterne!",
      preview: ["#7fd3f7", "#2e7dd1", "#eef9ff"], themeColor: "#eef9ff"
    },
    {
      id: "regenbogen", name: "Regenbogen", emoji: "🌈", tag: "Kunterbunt", ages: "3–6 Jahre",
      filters: ["young"], mascot: "🌈", floaters: ["⭐", "💖", "✨"],
      greeting: "Hallo, Regenbogenkind!",
      text: "Bunte Farben, viel Spass und jede Menge Sterne zum Sammeln!",
      preview: ["#ff8fb1", "#7c5cff", "#fff7fb"], themeColor: "#fff7fb"
    }
  ];

  const GAMES = [];

  function add(game) {
    const packed = Object.assign({ kind: "quiz", maxStars: 5, option: null }, game);
    GAMES.push(packed);
    return packed;
  }

  function task(question, prompt, answer, pool, opts) {
    opts = opts || {};
    const answerStr = String(answer);
    const promptStr = prompt == null ? "" : String(prompt);
    const wrong = shuffle([...new Set((pool || []).map(String))].filter(v => v !== answerStr && v !== promptStr)).slice(0, 2);
    const options = opts.options || shuffle([answerStr, ...wrong]);
    const spoken = opts.spoken !== undefined ? opts.spoken : (promptStr === "" || isEmojiOnly(promptStr) ? "" : promptStr);
    return {
      question,
      prompt: promptStr,
      promptHTML: opts.promptHTML || "",
      promptClass: opts.promptClass || "",
      answer: answerStr,
      options,
      spoken,
      explain: opts.explain || "",
      key: opts.key || ""
    };
  }

  function numberTask(question, prompt, answer, opts) {
    opts = opts || {};
    const min = opts.min == null ? 0 : opts.min;
    const max = opts.max == null ? 20 : opts.max;
    const answerNum = Number(answer);
    const nums = new Set([answerNum]);
    const deltas = shuffle(opts.deltas || [1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 10, -10]);
    for (const d of deltas) {
      if (nums.size >= 3) break;
      const n = answerNum + d;
      if (n >= min && n <= max) nums.add(n);
    }
    for (let d = 1; nums.size < 3 && d < 400; d += 1) {
      for (const n of [answerNum + d, answerNum - d]) {
        if (nums.size < 3 && n >= min && n <= max) nums.add(n);
      }
    }
    const promptStr = prompt == null ? "" : String(prompt);
    return {
      question,
      prompt: promptStr,
      promptHTML: opts.promptHTML || "",
      promptClass: opts.promptClass || "math",
      answer: String(answerNum),
      options: opts.options || shuffle([...nums].map(String)),
      spoken: opts.spoken !== undefined ? opts.spoken : promptStr,
      explain: opts.explain || "",
      key: opts.key || ""
    };
  }

  function addPair(id, icon, title, cat, minAge, desc, question, data, opts) {
    opts = opts || {};
    const rows = data.split("|").map(entry => {
      const cut = entry.lastIndexOf(":");
      return [entry.slice(0, cut), entry.slice(cut + 1)];
    });
    const reverse = !!opts.reverse;
    const promptIdx = reverse ? 1 : 0;
    const answerIdx = reverse ? 0 : 1;
    add({
      id, icon, title, cat, desc, minAge,
      make() {
        const row = pick(rows);
        const prompt = row[promptIdx];
        const answer = row[answerIdx];
        const pool = rows.map(r => r[answerIdx]);
        const spoken = isEmojiOnly(prompt) ? "" : prompt;
        return task(question, prompt, answer, pool, {
          promptClass: opts.promptClass || (isEmojiOnly(prompt) ? "picture" : ""),
          spoken
        });
      }
    });
  }

  function addCalendar(id, icon, title, desc, minAge, question, values) {
    add({
      id, icon, title, cat: "zahlen", desc, minAge,
      make() {
        const i = random(0, values.length - 1);
        return task(question, values[i], values[(i + 1) % values.length], values, { promptClass: "word" });
      }
    });
  }

  function symbolOption(symbol) {
    const names = { ">": "grösser als", "<": "kleiner als", "=": "gleich", "+": "plus", "−": "minus" };
    return { value: symbol, text: symbol, aria: names[symbol] || symbol, short: true };
  }

  function timeOption(text) {
    const parts = text.split(":");
    if (parts.length !== 2) return { value: text, text, aria: text, short: true };
    const h = Number(parts[0]);
    const m = Number(parts[1]);
    return { value: text, text, aria: h + " Uhr" + (m ? " " + m : ""), short: true };
  }

  function emojiOption(pair) {
    const emoji = pair[0];
    return {
      value: emoji,
      html: '<span class="opt-emoji" aria-hidden="true">' + emoji + '</span>',
      aria: pair[1] || D.EMOJI_NAMES[emoji] || emoji,
      short: true
    };
  }

  function regularPolygon(sides, cx, cy, radius) {
    const pts = [];
    for (let i = 0; i < sides; i += 1) {
      const ang = (-90 + i * 360 / sides) * Math.PI / 180;
      pts.push((cx + Math.cos(ang) * radius).toFixed(1) + "," + (cy + Math.sin(ang) * radius).toFixed(1));
    }
    return pts.join(" ");
  }

  function clockSVG(hour, minute) {
    let numbers = "";
    for (let n = 1; n <= 12; n += 1) {
      const ang = (n * 30 - 90) * Math.PI / 180;
      const x = 100 + Math.cos(ang) * 70;
      const y = 100 + Math.sin(ang) * 70 + 5;
      numbers += '<text class="clock-num" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="middle">' + n + "</text>";
    }
    const hourAng = ((hour % 12) * 30 + minute * 0.5 - 90) * Math.PI / 180;
    const minAng = (minute * 6 - 90) * Math.PI / 180;
    const hx = 100 + Math.cos(hourAng) * 43;
    const hy = 100 + Math.sin(hourAng) * 43;
    const mx = 100 + Math.cos(minAng) * 68;
    const my = 100 + Math.sin(minAng) * 68;
    return '<svg class="clock-svg" viewBox="0 0 200 200" role="img" aria-label="Analoguhr">' +
      '<circle class="clock-face" cx="100" cy="100" r="92"/>' +
      numbers +
      '<line class="clock-hand hour" x1="100" y1="100" x2="' + hx.toFixed(1) + '" y2="' + hy.toFixed(1) + '"/>' +
      '<line class="clock-hand minute" x1="100" y1="100" x2="' + mx.toFixed(1) + '" y2="' + my.toFixed(1) + '"/>' +
      '<circle class="clock-pin" cx="100" cy="100" r="7"/></svg>';
  }

  const SIMILAR = {
    A: ["a", "d", "o"], B: ["b", "d", "p"], C: ["c", "e", "o"], D: ["d", "b", "p"], E: ["e", "f", "l"],
    F: ["f", "t", "e"], G: ["g", "q", "c"], H: ["h", "n", "k"], I: ["i", "l", "j"], J: ["j", "i", "g"],
    K: ["k", "h", "r"], L: ["l", "i", "t"], M: ["m", "n", "w"], N: ["n", "m", "h"], O: ["o", "c", "q"],
    P: ["p", "q", "b"], Q: ["q", "p", "g"], R: ["r", "k", "n"], S: ["s", "z", "c"], T: ["t", "f", "l"],
    U: ["u", "v", "n"], V: ["v", "u", "y"], W: ["w", "v", "m"], X: ["x", "k", "y"], Y: ["y", "v", "x"],
    Z: ["z", "s", "n"], Ä: ["ä", "a", "ö"], Ö: ["ö", "o", "ü"], Ü: ["ü", "u", "ö"]
  };

  /* ================= BUCHSTABEN & SPRACHE ================= */

  add({
    id: "bilder", icon: "🖼️", title: "Bilder lesen", cat: "sprache", minAge: 4,
    desc: "Finde das richtige Wort zum Bild.",
    make() {
      const [emoji, word] = pick(D.WORDS);
      return task("Welches Wort passt zum Bild?", emoji, word, D.WORDS.map(w => w[1]), { promptClass: "picture", spoken: "" });
    }
  });

  addPair("tiernamen", "🐾", "Tiernamen", "sprache", 4, "Welches Tier passt zu diesem Namen?",
    "Welches Tier passt zum Namen?",
    "🐶:Hund|🐱:Katze|🐴:Pferd|🐭:Maus|🐰:Hase|🐮:Kuh|🐷:Schwein|🐵:Affe|🐯:Tiger|🦉:Eule|🐘:Elefant|🐸:Frosch|🐻:Bär|🐼:Panda|🐨:Koala|🦒:Giraffe|🦓:Zebra|🐧:Pinguin",
    { reverse: true, promptClass: "word" });

  addPair("obst", "🍒", "Obstladen", "sprache", 4, "Was liegt im Obstkorb?",
    "Was liegt im Obstkorb?",
    "🍏:Apfel|🍐:Birne|🍊:Orange|🍋:Zitrone|🍌:Banane|🍉:Melone|🍇:Trauben|🍓:Erdbeere|🍒:Kirschen|🍍:Ananas");

  add({
    id: "anfang", icon: "🔤", title: "Anfangslaut", cat: "sprache", minAge: 5,
    desc: "Mit welchem Buchstaben beginnt das Wort?",
    make() {
      const [emoji, word] = pick(D.WORDS);
      return task("Mit welchem Buchstaben beginnt das Wort?", emoji, word[0], D.WORDS.map(w => w[1][0]), { promptClass: "picture", spoken: "Das Wort heisst " + word + ".", key: word });
    }
  });

  add({
    id: "letzter", icon: "🔍", title: "Letzter Buchstabe", cat: "sprache", minAge: 5,
    desc: "Wie endet das Wort?",
    make() {
      const word = pick(D.WORDS.filter(w => w[1].length >= 4))[1];
      return task("Wie endet das Wort?", word, word.slice(-1), LOWERCASE, { promptClass: "word", spoken: word, key: word });
    }
  });

  add({
    id: "luecken", icon: "✏️", title: "Wortlücken", cat: "sprache", minAge: 6,
    desc: "Welcher Buchstabe fehlt im Wort?",
    make() {
      const word = pick(D.WORDS.filter(w => w[1].length >= 4 && w[1].length <= 9))[1];
      const chars = [...word];
      const index = random(1, chars.length - 1);
      const answer = chars[index].toLowerCase();
      const pool = LOWERCASE.filter(ch => ch !== answer);
      const promptHTML = '<span class="gap-word">' + chars.map((ch, i) =>
        i === index ? '<span class="gap-blank" aria-label="Lücke">?</span>' : "<span>" + ch + "</span>"
      ).join("") + "</span>";
      const before = chars.slice(0, index).join("");
      const after = chars.slice(index + 1).join("");
      return task("Welcher Buchstabe fehlt?", word, answer, pool, {
        promptHTML, promptClass: "gap", spoken: "", key: word + index,
        explain: before + answer + after
      });
    }
  });

  add({
    id: "reime", icon: "🎵", title: "Reimpaare", cat: "sprache", minAge: 5,
    desc: "Finde das Wort, das sich reimt.",
    make() {
      const pair = pick(D.RHYMES);
      const flip = Math.random() < 0.5;
      const prompt = flip ? pair[1] : pair[0];
      const answer = flip ? pair[0] : pair[1];
      const tail = word => word.slice(-2).toLowerCase();
      const pool = D.RHYMES.flat().filter(w => w !== prompt && w !== answer && tail(w) !== tail(prompt));
      const wrong = shuffle([...new Set(pool)]).slice(0, 2);
      return {
        question: "Was reimt sich darauf?",
        prompt,
        promptClass: "word",
        answer,
        options: shuffle([answer, ...wrong]),
        spoken: prompt,
        explain: "",
        key: prompt + answer
      };
    }
  });

  add({
    id: "silben", icon: "👏", title: "Silben klatschen", cat: "sprache", minAge: 5,
    desc: "Wie viele Silben hörst du?",
    make() {
      const hyphen = pick(D.SYLLABLES);
      const parts = hyphen.split("-");
      const word = parts.join("");
      return task("Wie viele Silben hörst du?", word, parts.length, [1, 2, 3, 4], {
        promptClass: "word", spoken: word, explain: "Silben: " + parts.join(" · "), key: word
      });
    }
  });

  add({
    id: "grossklein", icon: "🔠", title: "Gross & klein", cat: "sprache", minAge: 5,
    desc: "Finde den kleinen Buchstaben.",
    make() {
      const upper = pick([..."ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ"]);
      const lower = upper.toLowerCase();
      const similar = (SIMILAR[upper] || []).filter(ch => ch !== lower);
      const pool = [...new Set([...similar, ...shuffle(LOWERCASE)])];
      return task("Finde den kleinen Buchstaben.", upper, lower, pool, {
        promptClass: "letter", spoken: "Welcher kleine Buchstabe gehört zu " + upper + "?"
      });
    }
  });

  function abcTask(direction) {
    const idx = direction > 0 ? random(0, 24) : random(1, 25);
    const prompt = ABC[idx];
    const answer = ABC[idx + direction];
    const wrong = [];
    if (ABC[idx - direction]) wrong.push(ABC[idx - direction]);
    if (ABC[idx + 2 * direction]) wrong.push(ABC[idx + 2 * direction]);
    const pool = [...new Set([...wrong, ...shuffle(ABC)])];
    const spoken = direction > 0 ? "Welcher Buchstabe kommt nach " + prompt + "?" : "Welcher Buchstabe kommt vor " + prompt + "?";
    return task(direction > 0 ? "Was kommt im ABC danach?" : "Was kommt im ABC davor?", prompt, answer, pool, { promptClass: "letter", spoken });
  }

  add({ id: "abc", icon: "➡️", title: "ABC vorwärts", cat: "sprache", minAge: 5, desc: "Was kommt im Alphabet danach?", make: () => abcTask(1) });
  add({ id: "abc-rueck", icon: "⬅️", title: "ABC rückwärts", cat: "sprache", minAge: 6, desc: "Was kommt im Alphabet davor?", make: () => abcTask(-1) });

  addPair("artikel", "📝", "Der, die, das", "sprache", 6, "Der, die oder das?",
    "Welcher Artikel gehört davor?",
    "Haus:das|Maus:die|Tisch:der|Brot:das|Banane:die|Wald:der|Buch:das|Fuchs:der|Sonne:die|Auto:das|Zug:der|Schule:die|Kissen:das|Garten:der|Katze:die|Ball:der|Blume:die|Fenster:das|Apfel:der|Tür:die",
    { promptClass: "word" });

  addPair("mehrzahl", "📚", "Einzahl & Mehrzahl", "sprache", 6, "Wie heisst die Mehrzahl?",
    "Wie heisst die Mehrzahl?",
    "Buch:Bücher|Haus:Häuser|Apfel:Äpfel|Hund:Hunde|Katze:Katzen|Maus:Mäuse|Kind:Kinder|Ball:Bälle|Fuss:Füsse|Blume:Blumen|Baum:Bäume|Auto:Autos|Tisch:Tische|Stuhl:Stühle|Bild:Bilder|Hand:Hände|Zug:Züge|Brot:Brote",
    { promptClass: "word" });

  addPair("gegenteile", "↔️", "Gegenteile", "sprache", 6, "Finde das Gegenteil.",
    "Was ist das Gegenteil?",
    D.OPPOSITES, { promptClass: "word" });

  addPair("wortbau", "🧩", "Wörter verbinden", "sprache", 6, "Setze zwei Wörter zu einem zusammen.",
    "Setze die Wörter zusammen.",
    "Sonne + Brille:Sonnenbrille|Haus + Tür:Haustür|Regen + Bogen:Regenbogen|Schule + Tasche:Schultasche|Zahn + Bürste:Zahnbürste|Hand + Schuh:Handschuh|Baum + Haus:Baumhaus|Wasser + Fall:Wasserfall|Schnee + Mann:Schneemann|Feuer + Wehr:Feuerwehr|Fuss + Ball:Fussball|Apfel + Baum:Apfelbaum",
    { promptClass: "word" });

  addPair("lesen", "📖", "Lesedetektive", "sprache", 6, "Lies genau und finde die Antwort.",
    "Lies genau und finde die Antwort.",
    "Mia hat einen roten Ball. Welche Farbe hat er?:Rot|Noah nimmt den Bus zur Schule. Womit fährt er?:Bus|Lina pflückt drei Äpfel. Wie viele sind es?:Drei|Der Hund schläft im Garten. Wo schläft er?:Im Garten|Am Dienstag geht Ben schwimmen. Wann?:Am Dienstag|Die Katze jagt eine Maus. Wen jagt sie?:Eine Maus|Lea trinkt Wasser zum Frühstück. Was trinkt sie?:Wasser|Im Winter baut Emil einen Schneemann. Wann?:Im Winter|Tom füttert den Hasen mit Karotten. Was frisst der Hase?:Karotten|Sara liest ein Buch über Dinosaurier. Was liest sie?:Ein Buch über Dinosaurier",
    { promptClass: "sentence" });

  /* ================= SCHREIBEN & GESTALTEN ================= */

  function traceTask(type, item) {
    if (type === "letters") {
      return {
        kind: "trace", type, char: item.char, strokes: item.strokes,
        hint: item.char + " wie " + item.example + " " + item.emoji,
        speak: "Spure den Buchstaben " + item.char + " nach. " + item.char + " wie " + item.example + ".",
        key: "letter-" + item.char
      };
    }
    if (type === "numbers") {
      return {
        kind: "trace", type, char: item.char, strokes: item.strokes,
        hint: item.char + " · " + item.word,
        speak: "Spure die Zahl " + item.char + " nach.",
        key: "number-" + item.char
      };
    }
    return {
      kind: "trace", type, char: item.name, strokes: item.strokes,
      hint: item.emoji + " " + item.name,
      speak: "Spure " + item.article + " " + item.name + " nach.",
      key: "shape-" + item.name
    };
  }

  add({
    id: "schreiben", icon: "✍️", title: "Buchstaben schreiben", cat: "schreiben", minAge: 4,
    desc: "Spure Buchstaben mit Finger oder Stift nach.", kind: "trace", maxStars: 4,
    make() { return traceTask("letters", pick(D.TRACE.letters)); }
  });

  add({
    id: "zahlen-schreiben", icon: "🖍️", title: "Zahlen schreiben", cat: "schreiben", minAge: 4,
    desc: "Spure die Zahlen von 0 bis 9 nach.", kind: "trace", maxStars: 4,
    make() { return traceTask("numbers", pick(D.TRACE.numbers)); }
  });

  add({
    id: "formen-spuren", icon: "🔷", title: "Formen nachspuren", cat: "schreiben", minAge: 4,
    desc: "Spure Kreis, Stern und mehr nach.", kind: "trace", maxStars: 4,
    make() { return traceTask("shapes", pick(D.TRACE.shapes)); }
  });

  add({
    id: "bauen", icon: "🧱", title: "Wörter bauen", cat: "schreiben", minAge: 6,
    desc: "Baue Wörter aus Buchstaben.", kind: "build", maxStars: 5,
    make() {
      const [emoji, word] = pick(D.BUILD_WORDS);
      return {
        kind: "build", emoji, word,
        spoken: "Baue das Wort für das Bild. Tippe die Buchstaben in der richtigen Reihenfolge an.",
        key: word
      };
    }
  });

  /* ================= ZAHLEN & RECHNEN ================= */

  add({
    id: "zaehlen", icon: "🍓", title: "Zählen", cat: "zahlen", minAge: 4,
    desc: "Zähle die Bilder und wähle die Zahl.",
    make() {
      const sets = [["🍓", "Erdbeeren"], ["🍎", "Äpfel"], ["⭐", "Sterne"], ["🎈", "Ballons"], ["🐟", "Fische"], ["🌸", "Blumen"], ["🐞", "Marienkäfer"], ["🍪", "Kekse"], ["🚗", "Autos"], ["🐥", "Küken"]];
      const [emoji, plural] = pick(sets);
      const amount = random(1, 10);
      const promptHTML = '<div class="count-grid" aria-hidden="true">' + Array.from({ length: amount }, () => "<span>" + emoji + "</span>").join("") + "</div>";
      return numberTask("Wie viele " + plural + " siehst du?", "", amount, {
        min: 1, max: 12, deltas: [1, -1, 2, -2, 3, -3], promptHTML, promptClass: "count",
        spoken: "", key: plural + amount
      });
    }
  });

  add({
    id: "zahlwoerter", icon: "💬", title: "Zahlwörter", cat: "zahlen", minAge: 5,
    desc: "Finde die Zahl zum Zahlwort.",
    make() {
      const n = random(0, 20);
      const word = D.NUMBER_WORDS[n];
      return numberTask("Welche Zahl ist das?", word, n, {
        min: 0, max: 20, deltas: [1, -1, 2, -2, 3, -3, 5, -5], promptClass: "word", spoken: word
      });
    }
  });

  add({
    id: "bilderrechnen", icon: "🍎", title: "Bilder rechnen", cat: "zahlen", minAge: 5,
    desc: "Rechne mit Bildern.",
    make() {
      const emoji = pick(["🍎", "🍓", "🎈", "⭐", "🐟", "🍪", "🚗", "🐥"]);
      const plus = Math.random() < 0.6;
      let a, b, answer;
      if (plus) {
        a = random(1, 6);
        b = random(1, Math.min(5, 10 - a));
        answer = a + b;
      } else {
        a = random(3, 10);
        b = random(1, Math.min(5, a - 1));
        answer = a - b;
      }
      const group = n => '<span class="count-group">' + Array.from({ length: n }, () => "<span>" + emoji + "</span>").join("") + "</span>";
      const promptHTML = '<div class="calc-visual" aria-hidden="true">' + group(a) +
        '<span class="calc-sign">' + (plus ? "+" : "−") + "</span>" + group(b) + '<span class="calc-sign">= ?</span></div>';
      return numberTask("Wie viel ist das?", "", answer, {
        min: 0, max: 12, deltas: [1, -1, 2, -2, 3, -3], promptHTML, promptClass: "calc",
        spoken: a + (plus ? " plus " : " minus ") + b
      });
    }
  });

  add({
    id: "plus", icon: "➕", title: "Plusrechnen", cat: "zahlen", minAge: 6, desc: "Plusrechnen bis 20.",
    make() {
      const a = random(1, 19);
      const b = random(1, 20 - a);
      return numberTask("Wie viel ist das?", a + " + " + b + " = ?", a + b, { min: 0, max: 20, spoken: a + " plus " + b });
    }
  });

  add({
    id: "minus", icon: "➖", title: "Minusrechnen", cat: "zahlen", minAge: 6, desc: "Minusrechnen bis 20.",
    make() {
      const a = random(2, 20);
      const b = random(1, a);
      return numberTask("Wie viel ist das?", a + " − " + b + " = ?", a - b, { min: 0, max: 20, spoken: a + " minus " + b });
    }
  });

  add({
    id: "plusminus100", icon: "💯", title: "Rechnen bis 100", cat: "zahlen", minAge: 8, desc: "Plus und Minus bis 100.",
    make() {
      const plus = Math.random() < 0.5;
      let a, b, answer;
      if (plus) {
        a = random(2, 16) * 5;
        b = random(1, (100 - a) / 5) * 5;
        answer = a + b;
      } else {
        a = random(3, 20) * 5;
        b = random(1, a / 5) * 5;
        answer = a - b;
      }
      return numberTask("Wie viel ist das?", a + (plus ? " + " : " − ") + b + " = ?", answer, {
        min: 0, max: 100, deltas: [5, -5, 10, -10, 15, -15, 20, -20], spoken: a + (plus ? " plus " : " minus ") + b
      });
    }
  });

  add({
    id: "malnehmen", icon: "✖️", title: "Malnehmen", cat: "zahlen", minAge: 7, desc: "Das kleine Einmaleins üben.", option: "factor",
    make(ctx) {
      const a = ctx && ctx.factor ? ctx.factor : random(1, 10);
      const b = random(1, 10);
      const answer = a * b;
      const near = [a * (b - 1), a * (b + 1), (a - 1) * b, (a + 1) * b, answer + 1, answer - 1].filter(n => n > 0 && n !== answer);
      return numberTask("Wie viel ist das?", a + " × " + b + " = ?", answer, {
        min: 1, max: 110, deltas: [...new Set(near.map(n => n - answer))], spoken: a + " mal " + b, key: a + "x" + b
      });
    }
  });

  add({
    id: "fehlende", icon: "🔎", title: "Fehlende Zahl", cat: "zahlen", minAge: 7, desc: "Welche Zahl fehlt in der Malaufgabe?", option: "factor",
    make(ctx) {
      const a = ctx && ctx.factor ? ctx.factor : random(2, 10);
      const b = random(1, 10);
      return numberTask("Welche Zahl fehlt?", a + " × ? = " + a * b, b, {
        min: 1, max: 10, deltas: [1, -1, 2, -2, 3, -3], spoken: a + " mal welche Zahl ergibt " + a * b + "?", key: a + "x" + b
      });
    }
  });

  add({
    id: "teilen", icon: "🍰", title: "Teilen", cat: "zahlen", minAge: 7, desc: "Teile gleichmässig auf.", option: "factor",
    make(ctx) {
      const a = ctx && ctx.factor ? ctx.factor : random(2, 10);
      const b = random(1, 10);
      return numberTask("Teile gleichmässig auf.", a * b + " ÷ " + a + " = ?", b, {
        min: 1, max: 10, deltas: [1, -1, 2, -2, 3, -3], spoken: a * b + " geteilt durch " + a, key: a + "x" + b
      });
    }
  });

  add({
    id: "reihen", icon: "🐾", title: "Zahlenreihen", cat: "zahlen", minAge: 7, desc: "Wie geht die Zahlenreihe weiter?",
    make() {
      const step = pick([2, 3, 4, 5, 10]);
      const start = random(1, 7);
      const terms = [start, start + 1, start + 2].map(n => n * step);
      const answer = (start + 3) * step;
      return numberTask("Wie geht die Reihe weiter?", terms.join(" · ") + " · ?", answer, {
        min: 0, max: 150, deltas: [step, -step, 2 * step, -2 * step, 1, -1], spoken: terms.join(", ")
      });
    }
  });

  function neighbourTask(direction) {
    const n = random(1, 19);
    const answer = n + direction;
    return numberTask(direction < 0 ? "Eins weniger als …" : "Eins mehr als …", String(n), answer, {
      min: 0, max: 20, deltas: [1, -1, 2, -2, 3, -3], spoken: String(n)
    });
  }

  add({ id: "vorgaenger", icon: "⏪", title: "Vorgänger", cat: "zahlen", minAge: 5, desc: "Eins weniger als …", make: () => neighbourTask(-1) });
  add({ id: "nachfolger", icon: "⏩", title: "Nachfolger", cat: "zahlen", minAge: 5, desc: "Eins mehr als …", make: () => neighbourTask(1) });

  function extremeTask(high) {
    const nums = shuffle(Array.from({ length: 21 }, (_, i) => i)).slice(0, 3);
    const answer = high ? Math.max(...nums) : Math.min(...nums);
    return {
      question: high ? "Welche Zahl ist am grössten?" : "Welche Zahl ist am kleinsten?",
      prompt: "", promptHTML: "", promptClass: "", answer: String(answer),
      options: shuffle(nums.map(String)), spoken: "", explain: "", key: ""
    };
  }

  add({ id: "groesste", icon: "🐘", title: "Grösste Zahl", cat: "zahlen", minAge: 5, desc: "Finde die grösste Zahl.", make: () => extremeTask(true) });
  add({ id: "kleinste", icon: "🐜", title: "Kleinste Zahl", cat: "zahlen", minAge: 5, desc: "Finde die kleinste Zahl.", make: () => extremeTask(false) });

  add({
    id: "vergleichen", icon: "⚖️", title: "Vergleichen", cat: "zahlen", minAge: 6,
    desc: "Setze das richtige Zeichen: <, > oder =.",
    make() {
      const a = random(0, 20);
      const b = random(0, 3) === 0 ? a : random(0, 20);
      const answer = a > b ? ">" : a < b ? "<" : "=";
      return {
        question: "Welches Zeichen passt?",
        prompt: a + " ? " + b,
        promptClass: "math",
        answer,
        options: shuffle([symbolOption(">"), symbolOption("<"), symbolOption("=")]),
        spoken: a + " verglichen mit " + b,
        explain: "", key: a + "?" + b
      };
    }
  });

  add({
    id: "gerade", icon: "👯", title: "Gerade Zahlen", cat: "zahlen", minAge: 6, desc: "Finde die gerade Zahl.",
    make() {
      const even = random(0, 10) * 2;
      const odds = Array.from({ length: 10 }, (_, i) => i * 2 + 1);
      return {
        question: "Welche Zahl ist gerade?", prompt: "", promptHTML: "", promptClass: "",
        answer: String(even),
        options: shuffle([String(even), ...shuffle(odds).slice(0, 2).map(String)]),
        spoken: "", explain: "Gerade Zahlen enden auf 0, 2, 4, 6 oder 8.", key: ""
      };
    }
  });

  add({
    id: "verdoppeln", icon: "🍒", title: "Verdoppeln", cat: "zahlen", minAge: 6, desc: "Was ist das Doppelte?",
    make() {
      const n = random(1, 10);
      return numberTask("Was ist das Doppelte?", String(n), n * 2, { min: 2, max: 20, deltas: [1, -1, 2, -2, 3, -3], spoken: String(n) });
    }
  });

  add({
    id: "halbieren", icon: "🍕", title: "Halbieren", cat: "zahlen", minAge: 6, desc: "Was ist die Hälfte?",
    make() {
      const n = random(1, 10);
      return numberTask("Was ist die Hälfte?", String(n * 2), n, { min: 1, max: 10, deltas: [1, -1, 2, -2, 3, -3], spoken: String(n * 2) });
    }
  });

  add({
    id: "zahlenfreunde", icon: "🎯", title: "Zahlenfreunde", cat: "zahlen", minAge: 6, desc: "Was fehlt bis 20?",
    make() {
      const a = random(1, 19);
      return numberTask("Was fehlt bis 20?", a + " + ? = 20", 20 - a, { min: 0, max: 20, spoken: a + " plus welche Zahl ergibt 20?" });
    }
  });

  add({
    id: "rechenzeichen", icon: "🕵️", title: "Rechenzeichen", cat: "zahlen", minAge: 6, desc: "Plus oder Minus?",
    make() {
      const a = random(2, 19);
      const b = random(1, Math.min(a, 20 - a));
      const sign = pick(["+", "−"]);
      const result = sign === "+" ? a + b : a - b;
      return {
        question: "Welches Rechenzeichen fehlt?",
        prompt: a + " ? " + b + " = " + result,
        promptClass: "math",
        answer: sign,
        options: shuffle([symbolOption("+"), symbolOption("−")]),
        spoken: "Welches Zeichen passt zwischen " + a + " und " + b + ", damit " + result + " herauskommt?",
        explain: "", key: a + "?" + b + "=" + result
      };
    }
  });

  add({
    id: "einkaufen", icon: "🛒", title: "Einkaufen", cat: "zahlen", minAge: 6, desc: "Rechne mit Franken.",
    make() {
      const items = [
        ["📘", "das Buch"], ["⚽", "der Ball"], ["🍎", "der Apfel"], ["✏️", "der Stift"],
        ["🧸", "der Teddy"], ["🍞", "das Brot"], ["🍌", "die Banane"], ["🎨", "das Malset"]
      ];
      const chosen = shuffle(items).slice(0, 2);
      const a = random(1, 9);
      const b = random(1, 9);
      const shortLabel = item => item[1].replace(/^(der|die|das) /, "");
      const promptHTML = '<div class="shop-list">' + chosen.map((item, i) =>
        '<span class="shop-item"><span class="shop-emoji" aria-hidden="true">' + item[0] + "</span>" +
        cap(shortLabel(item)) + " <b>" + (i === 0 ? a : b) + " Fr.</b></span>"
      ).join('<span class="shop-plus" aria-hidden="true">+</span>') + "</div>";
      const story = cap(chosen[0][1]) + " kostet " + a + " Franken und " + chosen[1][1] + " kostet " + b + " Franken.";
      return numberTask("Wie viel zahlst du zusammen?", "", a + b, {
        min: 0, max: 20, deltas: [1, -1, 2, -2, 3, -3], promptHTML, promptClass: "shop",
        spoken: story, key: chosen[0][1] + a + chosen[1][1] + b
      });
    }
  });

  add({
    id: "ballons", icon: "🎈", title: "Ballongeschichten", cat: "zahlen", minAge: 6, desc: "Löse die Ballongeschichte.",
    make() {
      const a = random(3, 20);
      const b = random(1, a - 1);
      const story = "Du hast " + a + " Ballons. " + b + " fliegen weg.";
      return numberTask("Wie viele Ballons bleiben?", story, a - b, {
        min: 0, max: 20, deltas: [1, -1, 2, -2, 3, -3], promptClass: "sentence", spoken: story
      });
    }
  });

  add({
    id: "uhr", icon: "🕰️", title: "Uhrzeit lesen", cat: "zahlen", minAge: 6, desc: "Lies die Uhrzeit auf der Analoguhr.",
    make() {
      const hour = random(1, 12);
      const minute = pick([0, 15, 30, 45]);
      const correct = hour + ":" + pad2(minute);
      const candidates = [];
      for (const m of [0, 15, 30, 45]) {
        if (m !== minute) candidates.push(hour + ":" + pad2(m));
      }
      candidates.push(((hour % 12) + 1) + ":" + pad2(minute));
      candidates.push((((hour + 10) % 12) + 1) + ":" + pad2(minute));
      const wrong = shuffle([...new Set(candidates)].filter(t => t !== correct)).slice(0, 2);
      return {
        question: "Wie spät ist es auf der Uhr?",
        prompt: "", promptHTML: clockSVG(hour, minute), promptClass: "clock",
        answer: correct,
        options: shuffle([correct, ...wrong]).map(timeOption),
        spoken: "Schau genau auf die Uhr.",
        explain: "Es ist " + hour + " Uhr" + (minute ? " " + minute : "") + ".", key: correct
      };
    }
  });

  add({
    id: "zeit", icon: "⏰", title: "Zeit-Rechnen", cat: "zahlen", minAge: 7, desc: "Rechne Stunden dazu oder weg.",
    make() {
      const later = Math.random() < 0.5;
      const a = later ? random(6, 19) : random(5, 20);
      const b = random(1, 4);
      const result = later ? a + b : a - b;
      const correct = result + " Uhr";
      const candidates = [result + 1, result - 1, a, result + 2, result - 2]
        .filter(n => n >= 0 && n <= 23 && n !== result && n !== a)
        .map(n => n + " Uhr");
      const wrong = shuffle([...new Set(candidates)]).slice(0, 2);
      const question = "Wie spät ist es " + b + " " + (b === 1 ? "Stunde" : "Stunden") + (later ? " später?" : " früher?");
      return {
        question, prompt: a + " Uhr", promptClass: "word", answer: correct,
        options: shuffle([correct, ...wrong]).map(text => ({ value: text, text, aria: text, short: true })),
        spoken: a + " Uhr",
        explain: "Von " + a + " Uhr " + b + " " + (b === 1 ? "Stunde" : "Stunden") + (later ? " später" : " früher") + " ist es " + result + " Uhr.",
        key: a + "|" + b + "|" + later
      };
    }
  });

  addCalendar("wochentage", "📅", "Wochentage", "Welcher Tag kommt danach?", 5, "Welcher Tag kommt danach?",
    ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"]);
  addCalendar("monate", "🗓️", "Monate", "Welcher Monat folgt?", 6, "Welcher Monat folgt darauf?",
    ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"]);
  add({
    id: "jahreszeiten", icon: "🍂", title: "Jahreszeiten", cat: "zahlen", minAge: 5,
    desc: "Welche Jahreszeit kommt danach?",
    make() {
      const seasons = ["Frühling", "Sommer", "Herbst", "Winter"];
      const i = random(0, 3);
      if (random(0, 4) === 0) {
        return task("Welche Jahreszeit war vor dem " + seasons[i] + "?", seasons[i], seasons[(i + 3) % 4], seasons, { promptClass: "word", spoken: "", key: "vor-" + i });
      }
      return task("Welche Jahreszeit kommt danach?", seasons[i], seasons[(i + 1) % 4], seasons, { promptClass: "word", key: "nach-" + i });
    }
  });

  /* ================= NATUR & WISSEN ================= */

  addPair("tierkinder", "🐣", "Tierkinder", "wissen", 5, "Wie heisst das Junge?",
    "Wie heisst das Junge?",
    "Kuh:Kalb|Pferd:Fohlen|Schaf:Lamm|Hund:Welpe|Katze:Kätzchen|Schwein:Ferkel|Huhn:Küken|Ziege:Zicklein|Reh:Kitz|Ente:Entenküken",
    { promptClass: "word" });

  addPair("tierstimmen", "🐝", "Tierstimmen", "wissen", 4, "Wer macht dieses Geräusch?",
    "Wer macht dieses Geräusch?",
    "Miau:Katze|Wau wau:Hund|Kikeriki:Hahn|Muh:Kuh|Oink:Schwein|Mäh:Schaf|I-ah:Esel|Quak quak:Frosch|Summ summ:Biene|Piep piep:Küken",
    { promptClass: "word" });

  addPair("tierfutter", "🌿", "Tiere & Futter", "wissen", 5, "Was frisst das Tier gern?",
    "Was frisst dieses Tier gern?",
    "Koala:Eukalyptus|Panda:Bambus|Hase:Karotten|Maus:Käse|Eichhörnchen:Nüsse|Biene:Blütennektar|Kuh:Gras|Affe:Bananen",
    { promptClass: "word" });

  addPair("pflanzen", "🌻", "Pflanzenwissen", "wissen", 7, "Was passt zur Pflanze?",
    "Was passt zur Pflanze?",
    "Nimmt Wasser aus der Erde auf:Wurzel|Daraus wächst eine neue Pflanze:Samen|Lockt mit bunten Farben Bienen an:Blüte|Trägt Äste und Blätter:Stamm|Macht aus Sonnenlicht Energie:Blatt|Schützt den Baum von aussen:Rinde",
    { promptClass: "sentence" });

  addPair("wetter", "🌦️", "Wetter", "wissen", 4, "Welches Wetter ist das?",
    "Welches Wetter zeigt das Bild?",
    "🌧️:Regen|❄️:Schnee|🌫️:Nebel|☀️:Sonnenschein|🌈:Regenbogen|🌪️:Wirbelsturm|⚡:Blitz|☁️:Wolken");

  addPair("weltraum", "🪐", "Weltraum", "wissen", 8, "Reise zu Planeten und Sternen.",
    "Was ist gesucht?",
    "Der rote Planet:Mars|Unser Heimatplanet:Erde|Unser nächster Stern:Sonne|Umkreist die Erde als natürlicher Begleiter:Mond|Grösster Planet im Sonnensystem:Jupiter|Planet mit den auffälligsten Ringen:Saturn|Nächster Planet an der Sonne:Merkur|Unsere Galaxie:Milchstrasse",
    { promptClass: "clue" });

  add({
    id: "natur", icon: "🧪", title: "Natur-Quiz", cat: "wissen", minAge: 6,
    desc: "Fragen über Tiere, Pflanzen und die Erde.",
    make() {
      const [icon, question, right, w1, w2] = pick(D.NATURE_QUESTIONS);
      return task("Weisst du die Antwort?", "", right, [w1, w2], {
        promptHTML: '<div class="clue-box"><span class="clue-icon" aria-hidden="true">' + icon + '</span><span class="clue-text">' + question + "</span></div>",
        promptClass: "clue", spoken: question
      });
    }
  });

  add({
    id: "farben", icon: "🎨", title: "Farben erkennen", cat: "wissen", minAge: 3,
    desc: "Erkenne die Farbe.",
    make() {
      const color = pick(D.COLORS);
      return task("Welche Farbe siehst du?", "", color.name, D.COLORS.map(c => c.name), {
        promptHTML: '<span class="color-blob" style="background:' + color.hex + '" aria-hidden="true"></span>',
        promptClass: "color", spoken: ""
      });
    }
  });

  add({
    id: "farbkleckse", icon: "🖌️", title: "Farbkleckse", cat: "wissen", minAge: 4,
    desc: "Finde den Farbklecks zum Wort.",
    make() {
      const color = pick(D.COLORS);
      const others = shuffle(D.COLORS.filter(c => c.name !== color.name)).slice(0, 2);
      const options = shuffle([color, ...others]).map(c => ({
        value: c.name,
        html: '<span class="color-dot" style="background:' + c.hex + '" aria-hidden="true"></span>',
        aria: c.name, short: true
      }));
      return {
        question: "Tippe auf die passende Farbe.", prompt: color.name, promptHTML: "", promptClass: "word",
        answer: color.name, options, spoken: color.name, explain: "Das ist " + color.name + ".", key: ""
      };
    }
  });

  add({
    id: "formen", icon: "🔷", title: "Formen erkennen", cat: "wissen", minAge: 4,
    desc: "Erkenne Kreis, Stern und mehr.",
    make() {
      const name = pick(Object.keys(D.SHAPE_SVGS));
      const color = pick(D.SHAPE_COLORS);
      const svg = '<svg class="shape-svg" viewBox="0 0 120 120" aria-hidden="true" style="color:' + color + '" fill="currentColor">' + D.SHAPE_SVGS[name] + "</svg>";
      return task("Wie heisst diese Form?", "", name, Object.keys(D.SHAPE_SVGS), {
        promptHTML: svg, promptClass: "shape", spoken: "", key: name
      });
    }
  });

  add({
    id: "ecken", icon: "🔺", title: "Ecken zählen", cat: "wissen", minAge: 6,
    desc: "Zähle die Ecken einer Form.",
    make() {
      const sides = pick([0, 3, 4, 5, 6, 7, 8]);
      const names = { 0: "Kreis", 3: "Dreieck", 4: "Viereck", 5: "Fünfeck", 6: "Sechseck", 7: "Siebeneck", 8: "Achteck" };
      const color = pick(D.SHAPE_COLORS);
      const shape = sides === 0
        ? '<circle cx="60" cy="60" r="46"/>'
        : '<polygon points="' + regularPolygon(sides, 60, 60, 50) + '"/>';
      const svg = '<svg class="shape-svg" viewBox="0 0 120 120" aria-hidden="true" style="color:' + color + '" fill="currentColor">' + shape + "</svg>";
      const deltas = [0, 3, 4, 5, 6, 7, 8].filter(n => n !== sides).map(n => n - sides);
      return numberTask("Wie viele Ecken hat die Form?", "", sides, {
        min: 0, max: 8, deltas, promptHTML: svg, promptClass: "shape", spoken: "",
        explain: "Das ist ein " + names[sides] + ".", key: "corners-" + sides
      });
    }
  });

  addPair("koerper", "🧊", "Körper", "wissen", 7, "Kugel, Würfel oder Zylinder?",
    "Welche Form passt am besten?",
    "Fussball:Kugel|Getränkedose:Zylinder|Spielwürfel:Würfel|Schuhkarton:Quader|Eistüte ohne Eis:Kegel|Pyramide von Gizeh:Pyramide",
    { promptClass: "word" });

  addPair("schweiz", "🏔️", "Schweiz", "wissen", 7, "Was weisst du über die Schweiz?",
    "Was passt zur Schweiz?",
    "Bundesstadt:Bern|Währung:Franken|Grösste Stadt:Zürich|Langer Fluss durch Basel:Rhein|Berg bei Zermatt:Matterhorn|Kanton mit Lugano:Tessin|See zwischen Lausanne und Genf:Genfersee|Anzahl Kantone:26",
    { promptClass: "word" });

  addPair("farben-mischen", "🎭", "Farben mischen", "wissen", 6, "Welche Farbe entsteht beim Mischen?",
    "Was entsteht beim Mischen von Malfarben?",
    "Rot + Gelb:Orange|Blau + Gelb:Grün|Rot + Blau:Violett|Rot + Weiss:Rosa|Schwarz + Weiss:Grau|Blau + Weiss:Hellblau",
    { promptClass: "word" });

  /* ================= WELT & ENGLISCH ================= */

  addPair("hauptstaedte", "🌍", "Hauptstädte", "welt", 8, "Wie heisst die Hauptstadt?",
    "Wie heisst die Hauptstadt?",
    "Deutschland:Berlin|Frankreich:Paris|Italien:Rom|Österreich:Wien|Spanien:Madrid|Portugal:Lissabon|Griechenland:Athen|Japan:Tokio|Ägypten:Kairo|Schweden:Stockholm|Norwegen:Oslo|Dänemark:Kopenhagen",
    { promptClass: "word" });

  addPair("kontinente", "🧭", "Kontinente", "welt", 8, "Wo liegt das Land?",
    "Auf welchem Kontinent liegt das Land?",
    "Schweiz:Europa|Italien:Europa|China:Asien|Japan:Asien|Kenia:Afrika|Marokko:Afrika|Kanada:Nordamerika|Mexiko:Nordamerika|Brasilien:Südamerika|Chile:Südamerika",
    { promptClass: "word" });

  addPair("himmelsrichtungen", "🗺️", "Himmelsrichtungen", "welt", 7, "Norden, Süden, Osten, Westen.",
    "Was liegt auf einer genordeten Karte …",
    "oben:Norden|unten:Süden|rechts:Osten|links:Westen|oben rechts:Nordosten|unten links:Südwesten|oben links:Nordwesten|unten rechts:Südosten",
    { promptClass: "word" });

  addPair("landschaften", "🏝️", "Landschaften", "welt", 7, "Insel, Berg oder Wüste?",
    "Welcher Begriff passt?",
    "Land ganz von Wasser umgeben:Insel|Sand direkt am Meer:Strand|Wasser fliesst über eine hohe Kante:Wasserfall|Hoher Gipfel:Berg|Gebiet mit sehr vielen Bäumen:Wald|Sehr trockenes Gebiet:Wüste|Grosse, langsam fliessende Eismasse:Gletscher",
    { promptClass: "sentence" });

  addPair("unterwegs", "🚂", "Unterwegs", "welt", 5, "Welches Fahrzeug ist gemeint?",
    "Welches Fahrzeug ist gemeint?",
    "Fährt auf Schienen:Zug|Taucht unter Wasser:U-Boot|Hat Pedale und zwei Räder:Fahrrad|Fliegt mit einem grossen Rotor:Helikopter|Schwebt mit warmer Luft:Heissluftballon|Segelt über den See:Segelboot|Bringt Satelliten ins All:Rakete",
    { promptClass: "sentence" });

  addPair("en-animals", "🐕", "Tiere auf Englisch", "welt", 6, "Tiere auf Englisch.",
    "Wie sagst du das auf Englisch?",
    "Hund:Dog|Katze:Cat|Vogel:Bird|Maus:Mouse|Pferd:Horse|Hase:Rabbit|Fisch:Fish|Affe:Monkey|Löwe:Lion|Bär:Bear",
    { promptClass: "word" });

  addPair("en-colours", "🎨", "Farben auf Englisch", "welt", 6, "Farben auf Englisch.",
    "Wie sagst du das auf Englisch?",
    "rot:Red|blau:Blue|gelb:Yellow|grün:Green|weiss:White|schwarz:Black|braun:Brown|grau:Grey|rosa:Pink|lila:Purple",
    { promptClass: "word" });

  addPair("en-numbers", "🔢", "Zahlen auf Englisch", "welt", 6, "Zahlen auf Englisch.",
    "Wie sagst du das auf Englisch?",
    "eins:One|zwei:Two|drei:Three|vier:Four|fünf:Five|sechs:Six|sieben:Seven|acht:Eight|neun:Nine|zehn:Ten|elf:Eleven|zwölf:Twelve",
    { promptClass: "word" });

  addPair("en-food", "🥪", "Essen auf Englisch", "welt", 6, "Essen auf Englisch.",
    "Wie sagst du das auf Englisch?",
    "Brot:Bread|Milch:Milk|Apfel:Apple|Käse:Cheese|Wasser:Water|Ei:Egg|Erdbeere:Strawberry|Reis:Rice|Kartoffel:Potato|Kuchen:Cake",
    { promptClass: "word" });

  addPair("en-school", "🎒", "Schule auf Englisch", "welt", 6, "Schulsachen auf Englisch.",
    "Wie sagst du das auf Englisch?",
    "Buch:Book|Bleistift:Pencil|Stuhl:Chair|Schule:School|Papier:Paper|Lineal:Ruler|Fenster:Window|Tür:Door|Tafel:Blackboard|Tasche:Bag",
    { promptClass: "word" });

  addPair("en-hello", "💬", "Hello!", "welt", 6, "Erste Sätze auf Englisch.",
    "Wie sagst du das auf Englisch?",
    "Hallo:Hello|Danke:Thank you|Bitte (höflich fragen):Please|Guten Morgen:Good morning|Gute Nacht:Good night|Auf Wiedersehen:Goodbye|Wie geht es dir?:How are you?|Ja:Yes|Nein:No|Bis bald:See you soon",
    { promptClass: "word" });

  /* ================= LOGIK & SPASS ================= */

  add({
    id: "memory", icon: "🃏", title: "Memory", cat: "denken", minAge: 4,
    desc: "Finde alle Bildpaare!", kind: "memory", maxStars: 6
  });

  add({
    id: "muster", icon: "🔁", title: "Muster fortsetzen", cat: "denken", minAge: 5,
    desc: "Wie geht das Muster weiter?",
    make() {
      const chosen = shuffle(D.PATTERN_POOL).slice(0, 3);
      const plen = Math.random() < 0.6 ? 2 : 3;
      const pattern = chosen.slice(0, plen);
      const shownLen = plen * 2 + random(0, plen - 1);
      const seq = [];
      for (let i = 0; i < shownLen; i += 1) seq.push(pattern[i % plen]);
      const answer = pattern[shownLen % plen];
      const promptHTML = '<div class="pattern-row">' +
        seq.map(p => '<span class="seq-tile" aria-label="' + p[1] + '">' + p[0] + "</span>").join("") +
        '<span class="seq-tile seq-unknown" aria-label="Was kommt als Nächstes?">?</span></div>';
      const wrong = shuffle(D.PATTERN_POOL.filter(p => p[0] !== answer[0])).slice(0, 2);
      return {
        question: "Wie geht das Muster weiter?",
        prompt: "", promptHTML, promptClass: "pattern",
        answer: answer[0],
        options: shuffle([answer, ...wrong]).map(emojiOption),
        spoken: "", explain: "", key: promptHTML
      };
    }
  });

  add({
    id: "spiegelbilder", icon: "🪞", title: "Spiegelbilder", cat: "denken", minAge: 6,
    desc: "Welche Folge ist rückwärts gelesen?",
    make() {
      const [pa, pb, pc] = shuffle(D.PATTERN_POOL).slice(0, 3);
      const promptHTML = '<div class="pattern-row">' + [pa, pb, pc].map(p =>
        '<span class="seq-tile" aria-label="' + p[1] + '">' + p[0] + "</span>").join("") + "</div>";
      const rowOption = arr => ({
        value: arr.map(p => p[0]).join(" "),
        html: '<span class="opt-emoji-row" aria-hidden="true">' + arr.map(p => p[0]).join(" ") + "</span>",
        aria: arr.map(p => p[1]).join(", "),
        short: true
      });
      const options = shuffle([rowOption([pc, pb, pa]), rowOption([pa, pb, pc]), rowOption([pb, pc, pa]), rowOption([pc, pa, pb])]);
      return {
        question: "Welche Folge ist rückwärts gelesen?",
        prompt: "", promptHTML, promptClass: "pattern",
        answer: rowOption([pc, pb, pa]).value,
        options, spoken: "Lies die drei Bilder von hinten nach vorne.", explain: "", key: promptHTML
      };
    }
  });

  add({
    id: "ausreisser", icon: "👀", title: "Ausreisser", cat: "denken", minAge: 5,
    desc: "Was siehst du nur einmal?",
    make() {
      const [a, b] = shuffle(D.PATTERN_POOL).slice(0, 2);
      const row = Array(7).fill(a[0]);
      row[random(0, 6)] = b[0];
      const promptHTML = '<div class="pattern-row">' + row.map(emoji => {
        const pair = emoji === b[0] ? b : a;
        return '<span class="seq-tile" aria-label="' + pair[1] + '">' + emoji + "</span>";
      }).join("") + "</div>";
      const wrong = shuffle(D.PATTERN_POOL.filter(p => p[0] !== b[0] && p[0] !== a[0])).slice(0, 2);
      return {
        question: "Was siehst du nur einmal?",
        prompt: "", promptHTML, promptClass: "pattern",
        answer: b[0], options: shuffle([b, ...wrong]).map(emojiOption),
        spoken: "", explain: "", key: promptHTML
      };
    }
  });

  add({
    id: "suchbild", icon: "🔎", title: "Suchbild", cat: "denken", minAge: 5,
    desc: "Zähle, wie oft du etwas siehst.",
    make() {
      const [a, b] = shuffle(D.PATTERN_POOL).slice(0, 2);
      const n = random(1, 7);
      const row = shuffle([...Array(n).fill(a[0]), ...Array(8 - n).fill(b[0])]);
      const promptHTML = '<div class="such-target"><span class="seq-tile" aria-label="Gesuchtes Symbol: ' + a[1] + '">' + a[0] + "</span></div>" +
        '<div class="pattern-row tight">' + row.map(emoji => {
        const pair = emoji === a[0] ? a : b;
        return '<span class="seq-tile" aria-label="' + pair[1] + '">' + emoji + "</span>";
      }).join("") + "</div>";
      return numberTask("Wie oft siehst du das gesuchte Symbol?", "", n, {
        min: 0, max: 8, deltas: [1, -1, 2, -2, 3, -3, 4, -4], promptHTML, promptClass: "pattern",
        spoken: "Zähle, wie oft du das gesuchte Symbol siehst.", key: a[1] + n
      });
    }
  });

  add({
    id: "passtnicht", icon: "🤔", title: "Was passt nicht?", cat: "denken", minAge: 5,
    desc: "Welches Bild passt nicht?",
    make() {
      const set = pick(D.ODD_SETS);
      const items = shuffle(set.items);
      const promptHTML = '<div class="pattern-row odd-row">' + items.map(emoji =>
        '<span class="seq-tile" aria-label="' + (D.EMOJI_NAMES[emoji] || emoji) + '">' + emoji + "</span>").join("") + "</div>";
      const options = shuffle(items).map(emoji => ({
        value: emoji,
        html: '<span class="opt-emoji" aria-hidden="true">' + emoji + "</span>",
        aria: D.EMOJI_NAMES[emoji] || emoji, short: true
      }));
      return {
        question: "Welches Bild passt nicht zu den anderen?",
        prompt: "", promptHTML, promptClass: "pattern",
        answer: set.odd, options, spoken: "", explain: set.reason, key: promptHTML
      };
    }
  });

  /* ================= ALLTAG & SPIELE ================= */

  const ROUTINES = [
    { key: "morgen", title: "Morgenroutine", steps: [["🛏️", "Aufstehen"], ["👕", "Anziehen"], ["🪥", "Zähneputzen"], ["🥣", "Frühstücken"], ["👟", "Schuhe anziehen"]] },
    { key: "abend", title: "Abendroutine", steps: [["🍽️", "Abendessen"], ["🛁", "Waschen"], ["🦷", "Zähneputzen"], ["🦊", "Pyjama anziehen"], ["📖", "Geschichte lesen"]] },
    { key: "haende", title: "Händewaschen", steps: [["🚰", "Wasser aufdrehen"], ["💧", "Hände nass machen"], ["🧼", "Einseifen"], ["🚿", "Abspülen"], ["🧻", "Abtrocknen"]] },
    { key: "schule", title: "Schulstart", steps: [["🥣", "Frühstücken"], ["🪥", "Zähneputzen"], ["🎒", "Schulranzen packen"], ["👟", "Schuhe anziehen"], ["🚪", "Losgehen"]] },
    { key: "tisch", title: "Vor dem Essen", steps: [["🧼", "Hände waschen"], ["🍽️", "Tisch decken"], ["🪑", "Hinsetzen"], ["🙏", "Guten Appetit wünschen"]] }
  ];

  add({
    id: "morgenroutine", icon: "🌅", title: "Morgenroutine", cat: "alltag", minAge: 4, kind: "order",
    desc: "Bringe die Schritte in die richtige Reihenfolge.",
    make() {
      const r = pick(ROUTINES);
      let steps = shuffle(r.steps.map((s, i) => ({ emoji: s[0], text: s[1], ref: i })));
      if (steps.every((s, i) => s.ref === i)) steps = [...steps.slice(1), steps[0]];
      return {
        kind: "order", title: r.title,
        question: "Was kommt zuerst? Bringe „" + r.title + "“ in die richtige Reihenfolge.",
        steps,
        order: r.steps.map(s => s[1]),
        spoken: "Bringe die Schritte in die richtige Reihenfolge. Tippe zuerst auf den ersten Schritt.",
        explain: "", key: r.key
      };
    }
  });

  const SHOE_STEPS = [
    { step: 1, text: "Kreuze die Schnürsenkel übereinander.", hint: "Tippe auf die Mitte, wo sich die Senkel kreuzen.", hot: { x: 49, y: 58 } },
    { step: 2, text: "Zieh einen Senkel unter dem anderen durch.", hint: "Tippe auf die Stelle, wo der Senkel unten durchkommt.", hot: { x: 57, y: 54 } },
    { step: 3, text: "Forme mit einem Senkel eine Schlaufe.", hint: "Tippe auf die Schlaufe.", hot: { x: 36, y: 52 } },
    { step: 4, text: "Wickle den anderen Senkel um die Schlaufe.", hint: "Tippe auf die Stelle, wo der Senkel herumgelegt wird.", hot: { x: 58, y: 49 } },
    { step: 5, text: "Steck ihn durch die Schlaufe und zieh fest – fertig ist die Schleife!", hint: "Tippe auf die Schleife, um sie festzuziehen.", hot: { x: 51, y: 55 } }
  ];

  add({
    id: "schuhebinden", icon: "👟", title: "Schuhe binden", cat: "alltag", minAge: 4, kind: "steps",
    desc: "Lerne Schritt für Schritt die Schleife zu binden.",
    steps: SHOE_STEPS,
    explain: "Schuhe binden lernt man Schritt für Schritt. Tippe immer auf den leuchtenden Punkt."
  });

  const SHOP_PRODUCTS = [
    { emoji: "🍎", name: "Apfel", price: 1 }, { emoji: "🍌", name: "Banane", price: 1 },
    { emoji: "🥕", name: "Karotte", price: 1 }, { emoji: "🍞", name: "Brot", price: 3 },
    { emoji: "🥛", name: "Milch", price: 2 }, { emoji: "🧀", name: "Käse", price: 4 },
    { emoji: "🧦", name: "Socken", price: 3 }, { emoji: "📗", name: "Buch", price: 5 },
    { emoji: "🍪", name: "Keks", price: 2 }, { emoji: "✏️", name: "Stift", price: 2 },
    { emoji: "🍦", name: "Glace", price: 2.5 }, { emoji: "🖍️", name: "Malfarbe", price: 1.5 }
  ];
  const cents = price => Math.round(price * 100);

  add({
    id: "einkaufsladen", icon: "🛒", title: "Einkaufsladen", cat: "alltag", minAge: 5, kind: "shop",
    desc: "Lege die Produkte in den Korb und bezahle mit Münzen.",
    make(opts) {
      const prof = (opts && opts.prof) || { key: "schlau" };
      const mini = prof.key === "mini";
      const older = prof.key === "gross" || prof.key === "profi";
      const pool = SHOP_PRODUCTS.filter(p => older || Number.isInteger(p.price));
      const listCount = older ? 3 : 2;
      const chosen = shuffle(pool).slice(0, listCount);
      const list = chosen.map(p => ({
        emoji: p.emoji, name: p.name, priceCents: cents(p.price),
        qty: mini ? 1 : random(1, 2)
      }));
      const totalCents = list.reduce((sum, it) => sum + it.priceCents * it.qty, 0);
      const distract = shuffle(pool.filter(p => !chosen.includes(p))).slice(0, Math.max(2, 6 - listCount));
      const shelf = shuffle([
        ...list.map(it => ({ emoji: it.emoji, name: it.name })),
        ...distract.map(p => ({ emoji: p.emoji, name: p.name }))
      ]);
      const totalText = (totalCents / 100).toFixed(totalCents % 100 ? 2 : 0);
      const spoken = "Einkaufszettel: " + list.map(it => it.qty + " " + it.name).join(", ") + ". Zusammen kostet alles " + totalText + " Franken.";
      return {
        kind: "shop", list, totalCents, shelf, spoken,
        question: "Einkaufszettel: Lege alles in den Korb und bezahle.",
        key: "shop-" + list.map(it => it.name + it.qty).join("-")
      };
    }
  });

  const PUZZLE_PICS = [
    { id: "rakete", title: "Rakete", svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="#1c2350"/><circle cx="34" cy="40" r="3" fill="#ffe27a"/><circle cx="162" cy="28" r="4" fill="#ffe27a"/><circle cx="172" cy="110" r="3" fill="#ffffff"/><circle cx="28" cy="140" r="3" fill="#ffffff"/><circle cx="120" cy="52" r="2.5" fill="#ffe27a"/><circle cx="152" cy="160" r="10" fill="#ffb04a" opacity=".35"/><path d="M100 26c26 20 34 56 34 92v28H66v-28c0-36 8-72 34-92z" fill="#ffffff"/><path d="M100 26c10 8 18 18 23 30H77c5-12 13-22 23-30z" fill="#ff5a5f"/><circle cx="100" cy="88" r="17" fill="#8bdcff" stroke="#3f7bd9" stroke-width="6"/><path d="M66 118l-28 30h28zM134 118l28 30h-28z" fill="#ff5a5f"/><path d="M86 152h28l-6 24-8-12-8 12z" fill="#ffb703"/></svg>' },
    { id: "fuchs", title: "Fuchs", svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="#ffe3c2"/><circle cx="38" cy="38" r="12" fill="#ffd27a"/><circle cx="166" cy="150" r="16" fill="#ffd27a" opacity=".6"/><path d="M42 48 62 78 92 62Z" fill="#f2802e"/><path d="M158 48 138 78 108 62Z" fill="#f2802e"/><path d="M42 48 62 78 78 62Z" fill="#ffd8b0"/><path d="M158 48 138 78 122 62Z" fill="#ffd8b0"/><path d="M100 56 164 104 148 156 100 178 52 156 36 104Z" fill="#f2802e"/><path d="M100 118 132 136 140 160 100 176 60 160 68 136Z" fill="#fff3e6"/><circle cx="72" cy="112" r="9" fill="#3a2a1f"/><circle cx="128" cy="112" r="9" fill="#3a2a1f"/><circle cx="75" cy="109" r="3" fill="#fff"/><circle cx="131" cy="109" r="3" fill="#fff"/><path d="M100 130 91 141 109 141Z" fill="#3a2a1f"/><path d="M100 141c0 8-8 10-14 6M100 141c0 8 8 10 14 6" stroke="#3a2a1f" stroke-width="3" fill="none" stroke-linecap="round"/></svg>' },
    { id: "fisch", title: "Fisch", svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="#bfe9ff"/><path d="M0 0h200v50C150 70 50 70 0 50Z" fill="#8fd6ff"/><circle cx="158" cy="48" r="10" fill="none" stroke="#fff" stroke-width="3"/><circle cx="140" cy="80" r="6" fill="none" stroke="#fff" stroke-width="3"/><circle cx="52" cy="120" r="8" fill="none" stroke="#fff" stroke-width="3"/><path d="M40 108 14 86 14 130Z" fill="#ff8a3d"/><path d="M42 108C72 82 118 84 142 108 118 132 72 134 42 108Z" fill="#ff9f43"/><path d="M78 94C92 76 112 76 122 92 108 98 92 98 78 94Z" fill="#ff7a2f"/><circle cx="118" cy="102" r="7" fill="#fff"/><circle cx="120" cy="102" r="3.5" fill="#3a2a1f"/><path d="M72 108c10 6 20 8 32 6" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M28 172q10-10 20 0t20 0 20 0 20 0 20 0 20 0" stroke="#4fb3e8" stroke-width="4" fill="none" opacity=".7"/></svg>' },
    { id: "blume", title: "Blume", svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="#d8f3ff"/><circle cx="162" cy="38" r="22" fill="#ffd84a"/><rect y="150" width="200" height="50" fill="#9edb7a"/><path d="M100 150V108" stroke="#3c9e4f" stroke-width="8" stroke-linecap="round"/><path d="M100 136C84 134 70 126 64 112 80 112 94 122 100 136Z" fill="#57b85f"/><path d="M100 146C116 144 130 136 136 122 120 122 106 132 100 146Z" fill="#57b85f"/><g fill="#ff7eb6"><circle cx="100" cy="54" r="18"/><circle cx="124" cy="68" r="18"/><circle cx="124" cy="96" r="18"/><circle cx="100" cy="110" r="18"/><circle cx="76" cy="96" r="18"/><circle cx="76" cy="68" r="18"/></g><circle cx="100" cy="82" r="17" fill="#ffd84a"/><circle cx="95" cy="77" r="4" fill="#fff" opacity=".6"/></svg>' },
    { id: "haus", title: "Haus", svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="#cdeeff"/><circle cx="36" cy="38" r="18" fill="#ffd84a"/><rect y="150" width="200" height="50" fill="#9edb7a"/><rect x="138" y="50" width="15" height="30" fill="#b3492f"/><circle cx="152" cy="34" r="7" fill="#ffffff" opacity=".8"/><circle cx="162" cy="26" r="5" fill="#ffffff" opacity=".7"/><rect x="56" y="92" width="88" height="70" fill="#ffe9c9"/><path d="M100 40 34 96H166Z" fill="#e2593f"/><rect x="87" y="120" width="26" height="42" rx="4" fill="#8a5a3c"/><circle cx="107" cy="142" r="2.5" fill="#ffd84a"/><rect x="65" y="106" width="22" height="22" rx="4" fill="#8bdcff" stroke="#fff" stroke-width="4"/><rect x="113" y="106" width="22" height="22" rx="4" fill="#8bdcff" stroke="#fff" stroke-width="4"/><path d="M36 152q10-10 20 0M150 156q10-10 20 0" stroke="#6dbb52" stroke-width="4" fill="none" stroke-linecap="round"/></svg>' },
    { id: "regenbogen", title: "Regenbogen", svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="#d9f2ff"/><circle cx="168" cy="34" r="16" fill="#ffd84a"/><g fill="none" stroke-width="12" stroke-linecap="round"><path d="M22 156A78 78 0 0 1 178 156" stroke="#ff5a5f"/><path d="M34 158A66 66 0 0 1 166 158" stroke="#ff9f1c"/><path d="M46 160A54 54 0 0 1 154 160" stroke="#ffd23f"/><path d="M58 162A42 42 0 0 1 142 162" stroke="#4fbf7f"/><path d="M70 164A30 30 0 0 1 130 164" stroke="#4fa8ff"/><path d="M82 166A18 18 0 0 1 118 166" stroke="#9b5de5"/></g><g fill="#fff"><ellipse cx="36" cy="160" rx="26" ry="16"/><ellipse cx="70" cy="166" rx="22" ry="14"/><ellipse cx="164" cy="160" rx="26" ry="16"/><ellipse cx="130" cy="166" rx="22" ry="14"/></g></svg>' }
  ];

  add({
    id: "puzzle", icon: "🧩", title: "Puzzle", cat: "alltag", minAge: 4, kind: "puzzle",
    desc: "Ziehe die Teile, bis das Bild fertig ist.",
    make(opts) {
      const prof = (opts && opts.prof) || { key: "schlau" };
      const rows = prof.key === "mini" ? 2 : (prof.key === "gross" || prof.key === "profi" ? 3 : 2);
      const cols = prof.key === "mini" ? 2 : 3;
      const picIndex = random(0, PUZZLE_PICS.length - 1);
      return {
        kind: "puzzle", picIndex, rows, cols,
        question: "Setze das Bild zusammen: " + PUZZLE_PICS[picIndex].title,
        spoken: "Ziehe oder tippe die Teile, bis das Bild fertig ist.",
        key: "puzzle-" + picIndex + "-" + rows + "x" + cols
      };
    }
  });

  add({
    id: "fang", icon: "🧺", title: "Fangspiel", cat: "alltag", minAge: 5, kind: "catch", maxStars: 10,
    desc: "Fange die richtige Antwort mit dem Korb auf.",
    make() { return null; }
  });

  window.LERN_APP = { CATEGORIES, THEMES, GAMES, PUZZLE_PICS, SHOE_STEPS, SHOP_PRODUCTS };
})();
