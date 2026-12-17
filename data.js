(function () {
  "use strict";

  const WORDS = [
    ["🍎", "Apfel"], ["🐶", "Hund"], ["🐱", "Katze"], ["🌞", "Sonne"], ["🌙", "Mond"],
    ["🐟", "Fisch"], ["🐭", "Maus"], ["🐘", "Elefant"], ["🌳", "Baum"], ["🚗", "Auto"],
    ["🦊", "Fuchs"], ["🐸", "Frosch"], ["🐝", "Biene"], ["🏠", "Haus"], ["🚲", "Fahrrad"],
    ["🐰", "Hase"], ["🦁", "Löwe"], ["🐢", "Schildkröte"], ["🍐", "Birne"], ["🌷", "Tulpe"],
    ["🐴", "Pferd"], ["🐮", "Kuh"], ["🐷", "Schwein"], ["🐵", "Affe"], ["🐯", "Tiger"],
    ["🦉", "Eule"], ["🐻", "Bär"], ["🐨", "Koala"], ["🐼", "Panda"], ["🦒", "Giraffe"],
    ["🦓", "Zebra"], ["🐧", "Pinguin"], ["🐳", "Wal"], ["🐙", "Oktopus"], ["🦋", "Schmetterling"],
    ["🐞", "Marienkäfer"], ["🌸", "Blume"], ["🍌", "Banane"], ["🍇", "Trauben"], ["🍓", "Erdbeere"],
    ["🍉", "Melone"], ["🍕", "Pizza"], ["🍞", "Brot"], ["🥛", "Milch"], ["🚂", "Zug"],
    ["🚌", "Bus"], ["⚽", "Ball"], ["📚", "Buch"], ["🌧️", "Regen"], ["🪑", "Stuhl"],
    ["🛏️", "Bett"], ["🧦", "Socke"], ["👟", "Schuh"], ["🥕", "Karotte"], ["🎈", "Ballon"], ["⭐", "Stern"]
  ];

  const RHYMES = [
    ["Haus", "Maus"], ["Hose", "Rose"], ["Tisch", "Fisch"], ["Hut", "Mut"],
    ["Ball", "Schall"], ["Brot", "Boot"], ["Stein", "Bein"], ["Nase", "Vase"],
    ["Hase", "Blase"], ["Baum", "Traum"], ["Hand", "Land"], ["Sonne", "Tonne"],
    ["Kamm", "Schwamm"], ["Mütze", "Pfütze"]
  ];

  const SYLLABLES = [
    "Kat-ze", "Son-ne", "Hund", "Ba-na-ne", "E-le-fant", "Scho-ko-la-de", "Baum",
    "Feu-er-wehr", "Schmet-ter-ling", "Was-ser", "To-ma-te", "Ball", "An-a-nas",
    "Mar-me-la-de", "Gi-tar-re", "Blu-me", "Au-to", "Trom-mel", "Kar-tof-fel",
    "Schu-le", "Fin-ger", "Ap-fel", "Tisch", "Zug", "Fens-ter", "Mor-gen",
    "Som-mer", "Kür-bis", "Fuss-ball", "Eis", "Mu-sik", "Ta-nen-baum", "Kar-te",
    "Zuk-ker", "Schiff", "Pap-pe"
  ];

  const NUMBER_WORDS = [
    "null", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun",
    "zehn", "elf", "zwölf", "dreizehn", "vierzehn", "fünfzehn", "sechzehn", "siebzehn",
    "achtzehn", "neunzehn", "zwanzig"
  ];

  const OPPOSITES = "heiss:kalt|gross:klein|lang:kurz|hoch:tief|hell:dunkel|langsam:schnell|laut:leise|schwer:leicht|jung:alt|nass:trocken|voll:leer|dick:dünn";

  const COLORS = [
    { name: "Rot", hex: "#ef4444" },
    { name: "Blau", hex: "#3b82f6" },
    { name: "Gelb", hex: "#facc15" },
    { name: "Grün", hex: "#22c55e" },
    { name: "Orange", hex: "#f97316" },
    { name: "Lila", hex: "#a855f7" },
    { name: "Rosa", hex: "#f472b6" },
    { name: "Braun", hex: "#a16207" },
    { name: "Schwarz", hex: "#1f2937" },
    { name: "Weiss", hex: "#f8fafc" }
  ];

  const SHAPE_SVGS = {
    Kreis: '<circle cx="60" cy="60" r="46"/>',
    Quadrat: '<rect x="16" y="16" width="88" height="88" rx="10"/>',
    Dreieck: '<polygon points="60,12 110,104 10,104"/>',
    Rechteck: '<rect x="8" y="28" width="104" height="64" rx="10"/>',
    Stern: '<polygon points="60,10 73,44 109,45 81,67 91,102 60,82 29,102 39,67 11,45 47,44"/>',
    Herz: '<path d="M60 104 C 30 82, 10 62, 10 40 C 10 22, 26 12, 40 12 C 50 12, 57 18, 60 26 C 63 18, 70 12, 80 12 C 94 12, 110 22, 110 40 C 110 62, 90 82, 60 104 Z"/>',
    Raute: '<polygon points="60,8 108,60 60,112 12,60"/>',
    Sechseck: '<polygon points="60,8 105,34 105,86 60,112 15,86 15,34"/>'
  };

  const SHAPE_COLORS = ["#ef4444", "#3b82f6", "#f59e0b", "#22c55e", "#a855f7", "#ec4899", "#14b8a6", "#f97316"];

  const MEMORY_POOL = [
    ["🐶", "Hund"], ["🐱", "Katze"], ["🦊", "Fuchs"], ["🐼", "Panda"], ["🐸", "Frosch"],
    ["🦁", "Löwe"], ["🐢", "Schildkröte"], ["🐰", "Hase"], ["🐝", "Biene"], ["🦋", "Schmetterling"],
    ["🐙", "Oktopus"], ["🦄", "Einhorn"], ["🍎", "Apfel"], ["🍌", "Banane"], ["🍓", "Erdbeere"],
    ["🍇", "Trauben"], ["🍉", "Melone"], ["🥕", "Karotte"], ["🚀", "Rakete"], ["🌈", "Regenbogen"],
    ["⭐", "Stern"], ["🎈", "Ballon"], ["🚗", "Auto"], ["⛵", "Segelboot"]
  ];

  const BUILD_WORDS = [
    ["🐵", "Affe"], ["🍎", "Apfel"], ["🚗", "Auto"], ["⚽", "Ball"], ["🍌", "Banane"],
    ["🌳", "Baum"], ["🐝", "Biene"], ["🌸", "Blume"], ["🍞", "Brot"], ["📚", "Buch"],
    ["🦆", "Ente"], ["🦉", "Eule"], ["🐟", "Fisch"], ["🦊", "Fuchs"], ["🏠", "Haus"],
    ["🐶", "Hund"], ["🦔", "Igel"], ["🐱", "Katze"], ["🦁", "Löwe"], ["🐭", "Maus"],
    ["🌙", "Mond"], ["🐴", "Pferd"], ["🍄", "Pilz"], ["🐑", "Schaf"], ["🚢", "Schiff"],
    ["🐌", "Schnecke"], ["🌞", "Sonne"], ["⭐", "Stern"], ["🐯", "Tiger"], ["🚜", "Traktor"],
    ["🚂", "Zug"], ["🐐", "Ziege"], ["🍋", "Zitrone"], ["🎃", "Kürbis"], ["🥄", "Löffel"],
    ["☕", "Tasse"], ["☁️", "Wolke"], ["🐛", "Wurm"], ["🦷", "Zahn"], ["🦓", "Zebra"], ["🍐", "Birne"]
  ];

  const PATTERN_POOL = [
    ["🔴", "Roter Kreis"], ["🔵", "Blauer Kreis"], ["🟡", "Gelber Kreis"],
    ["🟢", "Grüner Kreis"], ["🟣", "Lila Kreis"], ["🟠", "Oranger Kreis"],
    ["⭐", "Stern"], ["❤️", "Herz"], ["🔺", "Dreieck"], ["🟦", "Blaues Quadrat"],
    ["🍎", "Apfel"], ["🍌", "Banane"], ["🍇", "Trauben"], ["🐶", "Hund"],
    ["🐱", "Katze"], ["🐰", "Hase"], ["🌙", "Mond"], ["☀️", "Sonne"]
  ];

  const ODD_SETS = [
    { items: ["🍎", "🍌", "🍇", "🚗"], odd: "🚗", reason: "🚗 ist ein Auto – die anderen sind Obst." },
    { items: ["🐶", "🐱", "🐰", "🚲"], odd: "🚲", reason: "🚲 ist ein Fahrrad – die anderen sind Tiere." },
    { items: ["🚗", "🚌", "🚲", "🍓"], odd: "🍓", reason: "🍓 ist eine Erdbeere – die anderen sind Fahrzeuge." },
    { items: ["🌞", "🌙", "⭐", "🐟"], odd: "🐟", reason: "🐟 ist ein Fisch – die anderen sind am Himmel." },
    { items: ["🔴", "🔵", "🟡", "🐸"], odd: "🐸", reason: "🐸 ist ein Frosch – die anderen sind Farben." },
    { items: ["👕", "👖", "🧦", "🍎"], odd: "🍎", reason: "🍎 ist ein Apfel – die anderen sind Kleidung." },
    { items: ["⚽", "🏀", "🎾", "🌳"], odd: "🌳", reason: "🌳 ist ein Baum – die anderen sind Bälle." },
    { items: ["🐝", "🦋", "🐞", "🐢"], odd: "🐢", reason: "🐢 ist eine Schildkröte – die anderen sind Insekten." },
    { items: ["🍕", "🍔", "🍟", "🐱"], odd: "🐱", reason: "🐱 ist eine Katze – die anderen sind Essen." },
    { items: ["🌷", "🌻", "🌹", "🚀"], odd: "🚀", reason: "🚀 ist eine Rakete – die anderen sind Blumen." },
    { items: ["🎸", "🥁", "🎺", "🐘"], odd: "🐘", reason: "🐘 ist ein Elefant – die anderen sind Musikinstrumente." },
    { items: ["✏️", "📚", "🎒", "🍌"], odd: "🍌", reason: "🍌 ist eine Banane – die anderen gehören in die Schule." },
    { items: ["🐄", "🐑", "🐖", "🦁"], odd: "🦁", reason: "🦁 ist ein Löwe – die anderen leben auf dem Bauernhof." },
    { items: ["👒", "🧢", "🎩", "🍩"], odd: "🍩", reason: "🍩 ist ein Donut – die anderen sind Hüte." },
    { items: ["⛵", "✈️", "🚂", "🐟"], odd: "🐟", reason: "🐟 ist ein Fisch – die anderen sind Fahrzeuge." },
    { items: ["❄️", "☔", "🌈", "🍪"], odd: "🍪", reason: "🍪 ist ein Keks – die anderen gehören zum Wetter." },
    { items: ["⚽", "🏀", "🐶", "🎾"], odd: "🐶", reason: "🐶 ist ein Hund – die anderen sind Bälle." },
    { items: ["🐟", "🐳", "🐙", "🦋"], odd: "🦋", reason: "🦋 ist ein Schmetterling – die anderen leben im Wasser." }
  ];

  const NATURE_QUESTIONS = [
    ["🌞", "Was brauchen Pflanzen zum Wachsen?", "Sonne und Wasser", "Fernseher und Süssigkeiten", "Schnee und Eis"],
    ["🐔", "Welches Tier legt Eier?", "Huhn", "Hund", "Katze"],
    ["🕷️", "Wie viele Beine hat eine Spinne?", "8", "6", "4"],
    ["🌸", "Welche Jahreszeit kommt nach dem Winter?", "Frühling", "Herbst", "Sommer"],
    ["🦋", "Was wird aus einer Raupe?", "Schmetterling", "Frosch", "Vogel"],
    ["🌍", "Auf welchem Planeten leben wir?", "Erde", "Mond", "Mars"],
    ["☀️", "Was spendet uns Licht und Wärme?", "Sonne", "Mond", "Sterne"],
    ["🐟", "Wo lebt ein Fisch?", "Im Wasser", "Im Nest", "In der Höhle"],
    ["🫁", "Womit atmen Menschen?", "Lunge", "Kiemen", "Flossen"],
    ["🧊", "Was ist gefrorenes Wasser?", "Eis", "Dampf", "Sand"],
    ["🍃", "Welche Farbe haben die meisten Blätter im Sommer?", "Grün", "Rot", "Blau"],
    ["🐘", "Welches ist das grösste Landtier?", "Elefant", "Giraffe", "Nashorn"],
    ["☁️", "Woher kommt der Regen?", "Aus Wolken", "Aus Bäumen", "Aus Bergen"],
    ["🌬️", "Was brauchen wir zum Atmen?", "Luft", "Sand", "Zucker"],
    ["🍌", "Welche Frucht ist gelb und krumm?", "Banane", "Apfel", "Erdbeere"],
    ["🐧", "Welcher Vogel kann nicht fliegen?", "Pinguin", "Adler", "Spatz"],
    ["🐝", "Was produzieren Bienen?", "Honig", "Milch", "Wolle"],
    ["🦎", "Welches Tier kann seine Farbe wechseln?", "Chamäleon", "Elefant", "Pferd"],
    ["🥕", "Welches Gemüse wächst unter der Erde?", "Karotte", "Gurke", "Tomate"],
    ["🌻", "Welche Blume dreht sich oft zur Sonne?", "Sonnenblume", "Tulpe", "Rose"],
    ["🧀", "Was kann man aus Milch machen?", "Käse", "Mehl", "Öl"],
    ["🌙", "Was sehen wir nachts oft am Himmel?", "Mond und Sterne", "Sonne", "Regenbogen"],
    ["❄️", "Was passiert mit Wasser, wenn es sehr kalt wird?", "Es gefriert zu Eis", "Es fängt Feuer", "Es wird zu Sand"],
    ["📅", "Wie viele Tage hat eine Woche?", "7", "5", "10"],
    ["🌡️", "Was misst man mit einem Thermometer?", "Die Temperatur", "Die Länge", "Das Gewicht"],
    ["🐸", "Was ist ein Frosch, bevor er Beine hat?", "Kaulquappe", "Raupe", "Küken"]
  ];

  const EMOJI_NAMES = {
    "🔴": "Roter Kreis", "🔵": "Blauer Kreis", "🟡": "Gelber Kreis", "🟢": "Grüner Kreis",
    "🟣": "Lila Kreis", "🟠": "Oranger Kreis", "⭐": "Stern", "❤️": "Herz", "🔺": "Dreieck",
    "🟦": "Blaues Quadrat", "🍎": "Apfel", "🍌": "Banane", "🍇": "Trauben", "🐶": "Hund",
    "🐱": "Katze", "🐰": "Hase", "🌙": "Mond", "☀️": "Sonne", "🚗": "Auto", "🚲": "Fahrrad",
    "🚌": "Bus", "🍓": "Erdbeere", "🌞": "Sonne", "🐟": "Fisch", "🐸": "Frosch", "👕": "T-Shirt",
    "👖": "Hose", "🧦": "Socke", "⚽": "Fussball", "🏀": "Basketball", "🎾": "Tennisball",
    "🌳": "Baum", "🐝": "Biene", "🦋": "Schmetterling", "🐞": "Marienkäfer", "🐢": "Schildkröte",
    "🍕": "Pizza", "🍔": "Burger", "🍟": "Pommes", "🌷": "Tulpe", "🌻": "Sonnenblume",
    "🌹": "Rose", "🚀": "Rakete", "🎸": "Gitarre", "🥁": "Trommel", "🎺": "Trompete",
    "🐘": "Elefant", "✏️": "Bleistift", "📚": "Bücher", "🎒": "Schulranzen", "🐄": "Kuh",
    "🐑": "Schaf", "🐖": "Schwein", "🦁": "Löwe", "👒": "Sonnenhut", "🧢": "Kappe",
    "🎩": "Zylinder", "🍩": "Donut", "⛵": "Segelboot", "✈️": "Flugzeug", "🚂": "Zug",
    "❄️": "Schneeflocke", "☔": "Regenschirm", "🌈": "Regenbogen", "🍪": "Keks", "🐳": "Wal",
    "🐙": "Oktopus", "🦔": "Igel", "🍄": "Pilz", "🚢": "Schiff", "🐌": "Schnecke",
    "🐯": "Tiger", "🚜": "Traktor", "🐐": "Ziege", "🍋": "Zitrone", "🎃": "Kürbis",
    "🥄": "Löffel", "☕": "Tasse", "☁️": "Wolke", "🐛": "Wurm", "🦷": "Zahn", "🦓": "Zebra",
    "🍐": "Birne", "🦆": "Ente", "🦉": "Eule", "🦊": "Fuchs", "🐵": "Affe", "🍞": "Brot",
    "📖": "Buch", "💧": "Wasser", "🦄": "Einhorn", "🥕": "Karotte", "🎈": "Ballon",
    "🐻": "Bär", "🐼": "Panda", "🐨": "Koala", "🦒": "Giraffe", "🦓": "Zebra",
    "🐧": "Pinguin", "🌸": "Blume", "🍉": "Melone", "🍕": "Pizza", "🥛": "Milch",
    "🪑": "Stuhl", "🛏️": "Bett", "👟": "Schuh", "🦏": "Nashorn", "🧥": "Jacke",
    "🪀": "Yo-Yo", "🎼": "Xylophon", "🎁": "Überraschung", "🇦🇹": "Österreich",
    "🐷": "Schwein", "🐮": "Kuh", "🐭": "Maus", "🐴": "Pferd", "🐔": "Huhn", "🦆": "Ente",
    "🐺": "Wolf", "🦌": "Reh", "🐿️": "Eichhörnchen", "🐹": "Hamster", "🐓": "Hahn", "🦋": "Schmetterling",
    "🏠": "Haus"
  };

  // Schreibwerkstatt: Linienzüge im 100x100-Raster.
  const TRACE = {
    letters: [
      { char: "A", example: "Affe", emoji: "🐵", strokes: [[[18, 88], [50, 14], [82, 88]], [[32, 62], [68, 62]]] },
      { char: "B", example: "Ball", emoji: "⚽", strokes: [[[26, 14], [26, 88]], [[26, 14], [55, 14], [69, 21], [73, 32], [69, 43], [55, 50], [26, 50]], [[26, 50], [58, 50], [74, 58], [78, 70], [73, 82], [58, 88], [26, 88]]] },
      { char: "C", example: "Clown", emoji: "🤡", strokes: [[[74, 26], [62, 16], [45, 14], [29, 24], [22, 48], [27, 72], [43, 86], [62, 86], [74, 76]]] },
      { char: "D", example: "Delfin", emoji: "🐬", strokes: [[[26, 14], [26, 88]], [[26, 14], [46, 14], [64, 22], [76, 38], [76, 64], [64, 80], [46, 88], [26, 88]]] },
      { char: "E", example: "Elefant", emoji: "🐘", strokes: [[[74, 14], [26, 14], [26, 88], [74, 88]], [[26, 50], [64, 50]]] },
      { char: "F", example: "Fisch", emoji: "🐟", strokes: [[[74, 14], [26, 14], [26, 88]], [[26, 50], [64, 50]]] },
      { char: "G", example: "Giraffe", emoji: "🦒", strokes: [[[74, 28], [63, 17], [46, 14], [29, 24], [22, 48], [27, 72], [43, 86], [63, 86], [76, 75], [76, 54], [56, 54]]] },
      { char: "H", example: "Hund", emoji: "🐶", strokes: [[[26, 14], [26, 88]], [[74, 14], [74, 88]], [[26, 50], [74, 50]]] },
      { char: "I", example: "Igel", emoji: "🦔", strokes: [[[34, 14], [66, 14]], [[50, 14], [50, 88]], [[34, 88], [66, 88]]] },
      { char: "J", example: "Jacke", emoji: "🧥", strokes: [[[64, 14], [64, 70], [58, 82], [46, 88], [32, 86], [24, 76]]] },
      { char: "K", example: "Katze", emoji: "🐱", strokes: [[[26, 14], [26, 88]], [[74, 16], [28, 52]], [[42, 42], [76, 88]]] },
      { char: "L", example: "Löwe", emoji: "🦁", strokes: [[[26, 14], [26, 88], [74, 88]]] },
      { char: "M", example: "Maus", emoji: "🐭", strokes: [[[20, 88], [20, 16], [50, 56], [80, 16], [80, 88]]] },
      { char: "N", example: "Nashorn", emoji: "🦏", strokes: [[[24, 88], [24, 16], [76, 88], [76, 14]]] },
      { char: "O", example: "Obst", emoji: "🍎", strokes: [[[50, 14], [67, 18], [78, 32], [81, 50], [78, 69], [67, 83], [50, 88], [33, 83], [22, 69], [19, 50], [22, 32], [33, 18], [50, 14]]] },
      { char: "P", example: "Pferd", emoji: "🐴", strokes: [[[26, 14], [26, 88]], [[26, 14], [55, 14], [70, 21], [75, 33], [70, 45], [55, 52], [26, 52]]] },
      { char: "Q", example: "Quelle", emoji: "💧", strokes: [[[50, 14], [67, 18], [78, 32], [81, 50], [78, 69], [67, 83], [50, 88], [33, 83], [22, 69], [19, 50], [22, 32], [33, 18], [50, 14]], [[58, 68], [82, 92]]] },
      { char: "R", example: "Rakete", emoji: "🚀", strokes: [[[26, 14], [26, 88]], [[26, 14], [55, 14], [70, 21], [75, 33], [70, 45], [55, 52], [26, 52]], [[52, 52], [78, 88]]] },
      { char: "S", example: "Sonne", emoji: "☀️", strokes: [[[74, 26], [63, 16], [47, 14], [32, 20], [27, 33], [37, 44], [56, 50], [70, 61], [73, 74], [62, 85], [46, 88], [31, 83], [23, 74]]] },
      { char: "T", example: "Tiger", emoji: "🐯", strokes: [[[20, 14], [80, 14]], [[50, 14], [50, 88]]] },
      { char: "U", example: "Uhu", emoji: "🦉", strokes: [[[24, 14], [24, 64], [30, 80], [50, 88], [70, 80], [76, 64], [76, 14]]] },
      { char: "V", example: "Vogel", emoji: "🐦", strokes: [[[20, 14], [50, 88], [80, 14]]] },
      { char: "W", example: "Wolke", emoji: "☁️", strokes: [[[14, 14], [31, 88], [50, 42], [69, 88], [86, 14]]] },
      { char: "X", example: "Xylophon", emoji: "🎼", strokes: [[[22, 14], [78, 88]], [[78, 14], [22, 88]]] },
      { char: "Y", example: "Yo-Yo", emoji: "🪀", strokes: [[[22, 14], [50, 50], [78, 14]], [[50, 50], [50, 88]]] },
      { char: "Z", example: "Zebra", emoji: "🦓", strokes: [[[22, 14], [78, 14], [22, 88], [78, 88]]] },
      { char: "Ä", example: "Äpfel", emoji: "🍎", strokes: [[[36, 6], [37, 9]], [[63, 6], [64, 9]], [[18, 94], [50, 20], [82, 94]], [[32, 68], [68, 68]]] },
      { char: "Ö", example: "Österreich", emoji: "🇦🇹", strokes: [[[36, 6], [37, 9]], [[63, 6], [64, 9]], [[50, 20], [67, 24], [78, 38], [81, 56], [78, 74], [67, 88], [50, 94], [33, 88], [22, 74], [19, 56], [22, 38], [33, 24], [50, 20]]] },
      { char: "Ü", example: "Überraschung", emoji: "🎁", strokes: [[[36, 6], [37, 9]], [[63, 6], [64, 9]], [[24, 20], [24, 70], [30, 86], [50, 94], [70, 86], [76, 70], [76, 20]]] }
    ],
    numbers: [
      { char: "0", word: "null", strokes: [[[50, 14], [66, 19], [74, 34], [74, 66], [66, 81], [50, 88], [34, 81], [26, 66], [26, 34], [34, 19], [50, 14]]] },
      { char: "1", word: "eins", strokes: [[[36, 26], [52, 14], [52, 88]], [[34, 88], [70, 88]]] },
      { char: "2", word: "zwei", strokes: [[[25, 30], [33, 18], [48, 13], [65, 17], [73, 30], [67, 46], [48, 66], [25, 88], [76, 88]]] },
      { char: "3", word: "drei", strokes: [[[27, 23], [41, 14], [59, 14], [72, 24], [72, 38], [58, 48], [44, 50]], [[44, 50], [61, 51], [75, 60], [77, 72], [68, 83], [52, 88], [34, 86], [23, 76]]] },
      { char: "4", word: "vier", strokes: [[[62, 14], [24, 64], [80, 64]], [[62, 14], [62, 90]]] },
      { char: "5", word: "fünf", strokes: [[[72, 14], [32, 14], [29, 45], [45, 40], [63, 44], [75, 57], [73, 74], [58, 88], [38, 86], [24, 79]]] },
      { char: "6", word: "sechs", strokes: [[[68, 17], [50, 15], [35, 26], [27, 46], [27, 64], [37, 80], [53, 87], [68, 81], [76, 66], [71, 51], [57, 44], [41, 48], [29, 59]]] },
      { char: "7", word: "sieben", strokes: [[[22, 14], [78, 14], [50, 88]]] },
      { char: "8", word: "acht", strokes: [[[50, 14], [34, 20], [30, 32], [39, 43], [50, 48], [63, 41], [69, 30], [64, 20], [50, 14]], [[50, 48], [33, 56], [25, 69], [31, 82], [50, 88], [69, 82], [75, 69], [67, 56], [50, 48]]] },
      { char: "9", word: "neun", strokes: [[[68, 38], [60, 21], [44, 13], [29, 21], [24, 37], [35, 50], [54, 50], [67, 40], [68, 34]], [[68, 36], [63, 88]]] }
    ],
    shapes: [
      { name: "Kreis", article: "den", emoji: "🔵", strokes: [[[50, 12], [68, 17], [82, 30], [88, 50], [82, 70], [68, 83], [50, 88], [32, 83], [18, 70], [12, 50], [18, 30], [32, 17], [50, 12]]] },
      { name: "Quadrat", article: "das", emoji: "🟦", strokes: [[[20, 20], [80, 20], [80, 80], [20, 80], [20, 20]]] },
      { name: "Dreieck", article: "das", emoji: "🔺", strokes: [[[50, 14], [86, 84], [14, 84], [50, 14]]] },
      { name: "Stern", article: "den", emoji: "⭐", strokes: [[[50, 10], [62, 38], [92, 40], [69, 61], [77, 90], [50, 74], [23, 90], [31, 61], [8, 40], [38, 38], [50, 10]]] },
      { name: "Herz", article: "das", emoji: "💖", strokes: [[[50, 86], [24, 62], [15, 42], [21, 25], [36, 18], [50, 31], [64, 18], [79, 25], [85, 42], [76, 62], [50, 86]]] },
      { name: "Raute", article: "die", emoji: "🔶", strokes: [[[50, 10], [86, 50], [50, 90], [14, 50], [50, 10]]] }
    ]
  };

  window.LERN_DATA = {
    WORDS, RHYMES, SYLLABLES, NUMBER_WORDS, OPPOSITES, COLORS, SHAPE_SVGS, SHAPE_COLORS,
    MEMORY_POOL, BUILD_WORDS, PATTERN_POOL, ODD_SETS, NATURE_QUESTIONS, EMOJI_NAMES, TRACE
  };
})();
