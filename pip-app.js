
const $ = selector => document.querySelector('#pipRoot').querySelector(selector);
const artIndex={
  '📚':9,'🧮':10,'🚀':11,'📖':9,'✏️':12,'🎯':7,'⏰':14,'🌳':1,'💬':13,'🧠':6,'🌍':13,'🎨':15,
  '🐣':0,'⭐':5,'🏆':4,'💎':7,'🗺️':13,'👑':4,'🎲':6,'🔁':7
};
function toy(id,extra='') {
  return '<i class="toy '+extra+'" data-art="'+id+'" aria-hidden="true"></i>';
}
const words = [
 ['🍎','Apfel'],['🐶','Hund'],['🐱','Katze'],['🌞','Sonne'],['🌙','Mond'],
 ['🐟','Fisch'],['🐭','Maus'],['🐘','Elefant'],['🌳','Baum'],['🚗','Auto'],
 ['🦊','Fuchs'],['🐸','Frosch'],['🐝','Biene'],['🏠','Haus'],['🚲','Fahrrad'],
 ['🐰','Hase'],['🦁','Löwe'],['🐢','Schildkröte'],['🍐','Birne'],['🌷','Tulpe']
];
const rhymes = [['Haus','Maus'],['Hose','Rose'],['Tisch','Fisch'],['Hut','Mut'],['Ball','Schall'],['Brot','Boot'],['Stein','Bein'],['Nase','Vase'],['Hase','Blase'],['Baum','Traum']];
const digits = ['null','eins','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn','elf','zwölf','dreizehn','vierzehn','fünfzehn','sechzehn','siebzehn','achtzehn','neunzehn','zwanzig'];
function random(min,max) { return min + Math.floor(Math.random()*(max-min+1)); }
function pick(list) { return list[random(0,list.length-1)]; }
function shuffle(list) {
  const copy = [...list];
  for (let i=copy.length-1;i>0;i--) {
    const j=random(0,i);
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}
function task(question,prompt,answer,pool,spoken=prompt,style='') {
  const others = shuffle([...new Set(pool)].filter(value => value !== answer)).slice(0,2);
  return {question,prompt,answer,options:shuffle([answer,...others]),spoken,style};
}
function math(question,prompt,answer,spoken) {
  const pool = [-2,-1,1,2,5,10].map(delta => answer+delta).filter(n=>n>=0 && n<=100);
  return task(question,prompt,answer,pool,spoken);
}
const games = [
  ['🖼️','Bilder lesen',()=>{
    const [icon,word]=pick(words);
    return task('Welches Wort passt zum Bild?',icon,word,words.map(pair=>pair[1]),'','picture');
  }],
  ['🔤','Anfangslaut',()=>{
    const [icon,word]=pick(words);
    return task('Mit welchem Buchstaben beginnt das Wort?',icon,word[0],words.map(pair=>pair[1][0]),word,'picture');
  }],
  ['✏️','Wortlücken',()=>{
    const word=pick(words)[1];
    const index=random(1,word.length-1);
    return task('Welcher Buchstabe fehlt?',word.slice(0,index)+'_'+word.slice(index+1),word[index],[...'abcdefghijklmnopqrstuvwxyz'],word);
  }],
  ['🎵','Reimpaare',()=>{
    const [word,answer]=pick(rhymes);
    return task('Was reimt sich auf …',word,answer,rhymes.map(pair=>pair[1]).filter(other=>other.slice(-3)!==answer.slice(-3)));
  }],
  ['🍓','Zählen',()=>{
    const amount=random(1,10);
    return task('Wie viele Erdbeeren siehst du?',amount,amount,[1,2,3,4,5,6,7,8,9,10],'','count');
  }],
  ['🔢','Zahlwörter',()=>{
    const number=random(0,20);
    return task('Welche Zahl ist das?',digits[number],number,digits.map((_,i)=>i));
  }],
  ['➕','Plusrechnen',()=>{
    const a=random(1,limit-1), b=random(1,limit-a);
    return math('Wie viel ist das?',a+' + '+b,a+b,a+' plus '+b);
  }],
  ['➖','Minusrechnen',()=>{
    const a=random(2,limit), b=random(1,a);
    return math('Was bleibt übrig?',a+' − '+b,a-b,a+' minus '+b);
  }],
  ['⭐','Malnehmen',()=>{
    const [a,b]=factors();
    return math('Wie viel ist das?',a+' × '+b,a*b,a+' mal '+b);
  }],
  ['🔎','Fehlende Zahl',()=>{
    const [a,b]=factors();
    return task('Welche Zahl fehlt?',a+' × ? = '+a*b,b,range,a+' mal welche Zahl ergibt '+a*b+'?');
  }],
  ['🍰','Teilen',()=>{
    const [a,b]=factors();
    return task('Teile gleichmässig auf.',a*b+' ÷ '+a,b,range,a*b+' geteilt durch '+a);
  }],
  ['🐾','Zahlenreihen',()=>{
    const [a]=factors();
    const start=random(0,7);
    const series=[start*a,(start+1)*a,(start+2)*a];
    return task('Wie geht die Reihe weiter?',series.join(' · ')+' · ?', (start+3)*a,range.map(n=>n*a).filter(n=>!series.includes(n)),series.join(', '));
  }]
];

// Die ersten zwölf Spielnummern bleiben für vorhandene Spielstände erhalten.
function pairs(icon,title,question,data,reverse=false) {
  const rows=data.split('|').map(entry=>entry.split(':'));
  games.push([icon,title,()=>{
    const row=pick(rows);
    const answers=reverse ? 0 : 1;
    return task(question,row[1-answers],row[answers],rows.map(pair=>pair[answers]));
  }]);
}
const animals='🐶:Hund|🐱:Katze|🐴:Pferd|🐭:Maus|🐰:Hase|🐮:Kuh|🐷:Schwein|🐵:Affe|🐯:Tiger|🦉:Eule|🐘:Elefant|🐸:Frosch';
const fruits='🍏:Apfel|🍐:Birne|🍊:Orange|🍋:Zitrone|🍌:Banane|🍉:Melone|🍇:Trauben|🍓:Erdbeere|🍒:Kirschen|🍍:Ananas';
pairs('🐾','Tiernamen','Finde das passende Tier.',animals,true);
pairs('🍒','Obstladen','Was liegt im Obstkorb?',fruits);
pairs('↔️','Gegenteile','Was bedeutet das Gegenteil?','heiss:kalt|gross:klein|lang:kurz|hoch:tief|hell:dunkel|langsam:schnell|laut:leise|schwer:leicht|jung:alt|nass:trocken|voll:leer|dick:dünn');
pairs('📚','Einzahl & Mehrzahl','Wie heisst die Mehrzahl?','Buch:Bücher|Haus:Häuser|Apfel:Äpfel|Hund:Hunde|Katze:Katzen|Maus:Mäuse|Kind:Kinder|Ball:Bälle|Fuss:Füsse|Blume:Blumen|Baum:Bäume|Auto:Autos');
pairs('🧩','Wörter verbinden','Setze die Wörter zusammen.','Sonne + Brille:Sonnenbrille|Haus + Tür:Haustür|Regen + Bogen:Regenbogen|Schule + Tasche:Schultasche|Zahn + Bürste:Zahnbürste|Hand + Schuh:Handschuh|Baum + Haus:Baumhaus|Wasser + Fall:Wasserfall|Schnee + Mann:Schneemann');
pairs('📖','Lesedetektive','Lies genau und finde die Antwort.','Mia hat einen roten Ball. Welche Farbe hat er?:Rot|Noah nimmt den Bus zur Schule. Womit fährt er?:Bus|Lina pflückt drei Äpfel. Wie viele sind es?:Drei|Der Hund schläft im Garten. Wo schläft er?:Im Garten|Am Dienstag geht Ben schwimmen. Wann?:Dienstag|Die Katze jagt eine Maus. Wen jagt sie?:Eine Maus|Lea trinkt Wasser zum Frühstück. Was trinkt sie?:Wasser|Im Winter baut Emil einen Schneemann. Wann?:Im Winter');
const abc=[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
for(const step of [1,-1]) {
  games.push([step===1?'➡️':'⬅️',step===1?'ABC vorwärts':'ABC rückwärts',()=>{
    const i=random(1,24);
    return task(step===1?'Was kommt im ABC danach?':'Was kommt im ABC davor?',abc[i],abc[i+step],abc);
  }]);
}
games.push(['🔡','Kleinbuchstaben',()=>{
  const letter=pick(abc);
  return task('Finde den kleinen Buchstaben.',letter,letter.toLowerCase(),abc.map(x=>x.toLowerCase()));
}]);
pairs('📝','Der, die, das','Welcher Artikel gehört davor?','Haus:das|Maus:die|Tisch:der|Brot:das|Banane:die|Wald:der|Buch:das|Fuchs:der|Sonne:die|Auto:das|Zug:der|Schule:die|Kissen:das|Garten:der|Katze:die');
games.push(['🔍','Letzter Buchstabe',()=>{
  const word=pick(words)[1];
  return task('Wie endet das Wort?',word,word.at(-1),[...'abcdefghijklmnopqrstuvwxyz']);
}]);
games.push(['🥁','Silben klatschen',()=>{
  const word=pick(['Kat-ze','Son-ne','Hund','Ba-na-ne','E-le-fant','Scho-ko-la-de','Baum','Feu-er-wehr','Schmet-ter-ling','Was-ser','To-ma-te','Ball','An-a-nas','Mar-me-la-de']);
  return task('Wie viele Silben hörst du?',word.replaceAll('-',''),word.split('-').length,[1,2,3,4]);
}]);
let limit=20;
for(const step of [-1,1]) {
  games.push([step<0?'⏪':'⏩',step<0?'Vorgänger':'Nachfolger',()=>{
    const n=random(1,limit-1);
    return math(step<0?'Eins weniger als …':'Eins mehr als …',n,n+step,String(n));
  }]);
}
for(const highest of [true,false]) {
  games.push([highest?'🐘':'🐜',highest?'Grösste Zahl':'Kleinste Zahl',()=>{
    const pool=shuffle(Array.from({length:limit+1},(_,i)=>i)).slice(0,3);
    return task('Welche Zahl ist am '+(highest?'grössten?':'kleinsten?'),highest?'🐘':'🐜',highest?Math.max(...pool):Math.min(...pool),pool,'');
  }]);
}
games.push(['⚖️','Vergleichen',()=>{
  const a=random(0,limit), b=random(0,4)===0?a:random(0,limit);
  return task('Welches Zeichen passt?',a+' ? '+b,a>b?'>':a<b?'<':'=',['>','<','='],a+' verglichen mit '+b);
}],['👯','Gerade Zahlen',()=>{
  const half=limit/2;
  const even=random(0,half)*2;
  const odds=Array.from({length:half},(_,i)=>2*i+1);
  return task('Welche Zahl ist gerade?','👯',even,odds,'');
}]);
games.push(['🍒','Verdoppeln',()=>{
  const n=random(1,limit/2);
  return math('Was ist das Doppelte?',n,n*2,String(n));
}],['🍕','Halbieren',()=>{
  const n=random(1,limit/2);
  return math('Was ist die Hälfte?',n*2,n,String(n*2));
}],['🎯','Zahlenfreunde',()=>{
  const a=random(0,limit);
  return math('Was fehlt bis '+limit+'?',a+' + ? = '+limit,limit-a,a+' plus welche Zahl ergibt '+limit);
}],['🕵️','Rechenzeichen',()=>{
  const a=random(2,limit-1), b=random(1,Math.min(a,limit-a));
  const sign=pick(['+','−']);
  return task('Welches Zeichen fehlt?',a+' ? '+b+' = '+(sign==='+'?a+b:a-b),sign,['+','−'],'');
}],['🛒','Einkaufen',()=>{
  const a=random(1,limit-1), b=random(1,limit-a);
  return math('Wie viele Franken zahlst du?', 'Buch: '+a+' Fr. · Ball: '+b+' Fr.',a+b,'Ein Buch kostet '+a+' Franken und ein Ball '+b+' Franken.');
}],['🎈','Ballongeschichten',()=>{
  const a=random(3,limit), b=random(1,a);
  const story='Du hast '+a+' Ballons. '+b+' fliegen weg.';
  return math('Wie viele bleiben?',story,a-b,story);
}]);
const hours=[...'🕐🕑🕒🕓🕔🕕🕖🕗🕘🕙🕚🕛'];
const halves=[...'🕜🕝🕞🕟🕠🕡🕢🕣🕤🕥🕦🕧'];
for(const half of [false,true]) {
  games.push(['🕒',half?'Halbe Stunden':'Volle Stunden',()=>{
    const i=random(0,11);
    const times=hours.map((_,n)=>(n+1)+(half?':30':':00'));
    return task('Wie spät ist es?',(half?halves:hours)[i],times[i],times,'','picture');
  }]);
}
function calendar(icon,title,question,values) {
  games.push([icon,title,()=>{
    const i=random(0,values.length-1);
    return task(question,values[i],values[(i+1)%values.length],values);
  }]);
}
calendar('📅','Wochentage','Welcher Tag kommt danach?','Montag Dienstag Mittwoch Donnerstag Freitag Samstag Sonntag'.split(' '));
calendar('🗓️','Monate','Welcher Monat folgt darauf?','Januar Februar März April Mai Juni Juli August September Oktober November Dezember'.split(' '));
calendar('🍂','Jahreszeiten','Welche Jahreszeit folgt darauf?',['Frühling','Sommer','Herbst','Winter']);
games.push(['⏰','Später am Tag',()=>{
  const a=random(1,18), b=random(1,5);
  return task('Wie spät ist es in '+b+(b===1?' Stunde?':' Stunden?'),a+' Uhr',(a+b)+' Uhr',[a+b-1,a+b+1,a,a+b-2].map(n=>n+' Uhr'));
}]);
pairs('🦆','Tierkinder','Wie heisst das Junge?','Kuh:Kalb|Pferd:Fohlen|Schaf:Lamm|Hund:Welpe|Schwein:Ferkel|Huhn:Küken|Ziege:Zicklein|Reh:Kitz');
pairs('🐝','Tierstimmen','Wer macht dieses Geräusch?','Miau:Katze|Wau wau:Hund|Kikeriki:Hahn|Muh:Kuh|Oink:Schwein|Mäh:Schaf|I-ah:Esel|Quak quak im Teich:Frosch');
pairs('🌿','Tiere und Futter','Was frisst dieses Tier besonders gern?','Koala:Eukalyptus|Panda:Bambus|Ameisenbär:Ameisen|Grosser Blauwal:Krill|Raupe des Seidenspinners:Maulbeerblätter|Vampirfledermaus:Blut');
pairs('🌻','Pflanzenwissen','Was passt?','Nimmt Wasser aus der Erde auf:Wurzel|Daraus keimt eine Pflanze:Samen|Lockt mit bunten Blättern Bienen an:Blüte|Dicke Mitte eines Baumes:Stamm|Grüner Farbstoff im Blatt:Chlorophyll|Schützt den Baum von aussen:Rinde');
pairs('🌦️','Wetter','Welches Wetter zeigt das Bild?','🌧️:Regen|❄️:Schnee|🌫️:Nebel|☀️:Sonnenschein|🌈:Regenbogen|🌪️:Wirbelsturm|⚡:Blitz|☁️:Wolken');
pairs('🪐','Weltraum','Was ist gesucht?','Der rote Planet:Mars|Unser Heimatplanet:Erde|Unser nächster Stern:Sonne|Umkreist die Erde als natürlicher Begleiter:Mond|Grösster Planet im Sonnensystem:Jupiter|Planet mit den auffälligsten Ringen:Saturn|Nächster Planet an der Sonne:Merkur|Unsere Galaxie:Milchstrasse');
const english=[
 ['🐕','Animals','Hund:dog|Katze:cat|Vogel:bird|Maus:mouse|Pferd:horse|Hase:hare|Fisch:fish|Affe:monkey|Löwe:lion|Bär:bear'],
 ['🎨','Colours','rot:red|blau:blue|gelb:yellow|grün:green|weiss:white|schwarz:black|braun:brown|grau:grey|rosa:pink|lila:purple'],
 ['🔢','Numbers','eins:one|zwei:two|drei:three|vier:four|fünf:five|sechs:six|sieben:seven|acht:eight|neun:nine|zehn:ten|elf:eleven|zwölf:twelve'],
 ['🥪','Food','Brot:bread|Milch:milk|Apfel:apple|Käse:cheese|Wasser:water|Ei:egg|Erdbeere:strawberry|Reis:rice|Kartoffel:potato|Kuchen:cake'],
 ['🎒','School','Buch:book|Bleistift:pencil|Stuhl:chair|Schule:school|Papier:paper|Lineal:ruler|Fenster:window|Tür:door|Tafel:blackboard|Tasche:bag'],
 ['💬','Hello!','Hallo:Hello|Danke:Thank you|Bitte beim Bitten:Please|Guten Morgen:Good morning|Gute Nacht:Good night|Auf Wiedersehen:Goodbye|Wie geht es dir?:How are you?|Ja:Yes|Nein:No|Bis bald:See you soon']
];
for(const [icon,title,data] of english) pairs(icon,title,'Wie sagst du das auf Englisch?',data);

const icons=[...'🍓🍏🍋🍇🐸🐵🦊🐼🐯🐝🐙🐳'];
for(const length of [2,3]) {
  games.push(['🧩',length===2?'Zweiermuster':'Dreiermuster',()=>{
    const pattern=shuffle(icons).slice(0,length);
    const row=Array.from({length:length*2+1},(_,i)=>pattern[i%length]);
    return task('Was kommt als Nächstes?',row.join(' ')+' ?',pattern[1],icons,'');
  }]);
}
games.push(['🪞','Spiegelbilder',()=>{
  const row=shuffle(icons).slice(0,3);
  const [a,b,c]=row;
  return task('Welche Folge ist rückwärts gelesen?',row.join(''),c+b+a,[a+b+c,b+c+a,c+a+b],'');
}],['👀','Ausreisser',()=>{
  const [a,b]=shuffle(icons);
  const row=Array(7).fill(a);
  row[random(0,6)]=b;
  return task('Was siehst du nur einmal?',row.join(' '),b,[a,...icons.filter(x=>x!==b).slice(0,2)],'');
}],['🔎','Suchbild',()=>{
  const [a,b]=shuffle(icons);
  const n=random(1,7);
  const row=shuffle([...Array(n).fill(a),...Array(8-n).fill(b)]);
  return task('Wie oft siehst du '+a+'?',row.join(' '),n,range,'');
}],['🧠','Merk dir das!',()=>{
  const set=shuffle(icons);
  return task('Merke dir die drei Bilder.',set.slice(0,3).join(' '),pick(set.slice(0,3)),set.slice(3),'','memory');
}]);
pairs('🏔️','Schweiz','Was passt zur Schweiz?','Bundesstadt:Bern|Währung:Franken|Grösste Stadt:Zürich|Langer Fluss durch Basel:Rhein|Berg bei Zermatt:Matterhorn|Kanton mit Lugano:Tessin|See zwischen Lausanne und Genf:Genfersee|Anzahl Kantone:26');
pairs('🌍','Hauptstädte','Wie heisst die Hauptstadt?','Deutschland:Berlin|Frankreich:Paris|Italien:Rom|Österreich:Wien|Spanien:Madrid|Portugal:Lissabon|Griechenland:Athen|Japan:Tokio|Ägypten:Kairo|Schweden:Stockholm|Norwegen:Oslo|Dänemark:Kopenhagen');
pairs('🧭','Kontinente','Auf welchem Kontinent liegt das Land?','Schweiz:Europa|Italien:Europa|China:Asien|Japan:Asien|Kenia:Afrika|Marokko:Afrika|Kanada:Nordamerika|Mexiko:Nordamerika|Brasilien:Südamerika|Chile:Südamerika');
pairs('🗺️','Himmelsrichtungen','Was liegt auf einer genordeten Karte …','oben:Norden|unten:Süden|rechts:Osten|links:Westen|oben rechts:Nordosten|unten links:Südwesten|oben links:Nordwesten|unten rechts:Südosten');
pairs('🏝️','Landschaften','Welcher Begriff passt?','Land ganz von Wasser umgeben:Insel|Sand direkt am Meer:Strand|Wasser fliesst über eine hohe Kante:Wasserfall|Hoher Gipfel:Berg|Gebiet mit sehr vielen Bäumen:Wald|Sehr trockenes Gebiet:Wüste|Grosse, langsam fliessende Eismasse:Gletscher');
pairs('🚂','Unterwegs','Welches Fahrzeug ist gemeint?','Fährt auf Schienen:Zug|Taucht unter Wasser:U-Boot|Hat Pedale und zwei Räder:Fahrrad|Fliegt mit einem grossen Rotor:Helikopter|Schwebt mit warmer Luft:Heissluftballon|Segelt über den See:Segelboot|Bringt Satelliten ins All:Rakete');
const colours='🔴:Rot|🟠:Orange|🟡:Gelb|🟢:Grün|🔵:Blau|🟣:Lila|⚫:Schwarz|⚪:Weiss|🟤:Braun';
pairs('🎨','Farben erkennen','Welche Farbe siehst du?',colours);
pairs('🖌️','Farbkleckse','Tippe auf die passende Farbe.',colours,true);
pairs('🔺','Ecken zählen','Wie viele Ecken hat die Form?','Dreieck:3|Rechteck:4|Quadrat:4|Kreis:0|Fünfeck:5|Sechseck:6|Achteck:8|Siebeneck:7');
pairs('🧊','Körper','Welche Form passt am besten?','Fussball:Kugel|Getränkedose:Zylinder|Spielwürfel:Würfel|Schuhkarton:Quader|Eistüte ohne Eis:Kegel|Pyramide von Gizeh:Pyramide');
pairs('📐','Formen finden','Welche Form ist das?','🔺:Dreieck|🟦:Quadrat|🔵:Kreis|🔶:Raute|⭐:Stern|💚:Herz');
pairs('🎭','Farben mischen','Was entsteht beim Mischen von Malfarben?','Rot + Gelb:Orange|Blau + Gelb:Grün|Rot + Blau:Violett|Rot + Weiss:Rosa|Schwarz + Weiss:Grau|Blau + Weiss:Hellblau');
const range = [1,2,3,4,5,6,7,8,9,10];
for (const n of range) $('#factor').add(new Option(n+'er-Reihe',n));
function factors() {
  return [(!$('#options').hidden && !$('#table').hidden && Number($('#factor').value)) || pick(range),pick(range)];
}
const storageKey='lernfuchs-classic-v1';
let canStore=true;
function pipStorageNotice(message) {
  const notice=$('#pipStorageNotice');
  notice.textContent=message;
  notice.hidden=false;
}
function readProgress() {
  try {
    const raw=localStorage.getItem(storageKey)??localStorage.getItem('lernfuchs-v1');
    if(raw===null) return {};
    if(raw.length<=2000000) {
      const data=JSON.parse(raw);
      if(isRecord(data)) return data;
    }
  } catch {
    // Auch bei gesperrtem Browserspeicher kann die App lokal weiterlaufen.
  }
  canStore=false;
  pipStorageNotice('Spielstand nicht lesbar. Du kannst für diese Sitzung weiterspielen.');
  return {};
}
function isRecord(value) {
  return value!==null && typeof value==='object' && !Array.isArray(value);
}
function validCount(value,max=Number.MAX_SAFE_INTEGER) {
  return Number.isSafeInteger(value) && value>=0 && value<=max;
}
function validQuestion(item) {
  const text=value=>typeof value==='string' && value.length<=512;
  const part=value=>text(value)||validCount(value,10000);
  return isRecord(item) && ids.includes(item.id) && text(item.question) &&
    part(item.prompt) && part(item.spoken) && part(item.answer) &&
    ['', 'picture', 'count', 'memory'].includes(item.style) &&
    (item.style!=='count'||(validCount(item.prompt,10)&&item.prompt>0)) &&
    Array.isArray(item.options) && item.options.length>=2 && item.options.length<=3 &&
    item.options.every(part) && item.options.includes(item.answer);
}
function validAttempt(attempt) {
  if(!isRecord(attempt)) return false;
  const {round,results,pending}=attempt;
  if(!Array.isArray(round)||round.length!==roundSize||!round.every(validQuestion)) return false;
  if(!Array.isArray(results)||results.length!==roundSize||
     !results.every(value=>value===null||typeof value==='boolean')) return false;
  // Offene Aufgaben stehen genau einmal in der Warteschlange. Zuerst
  // kommen unbeantwortete Aufgaben, erst danach die Wiederholungen.
  const fresh=results.indexOf(null);
  if(fresh<0 && results.filter(Boolean).length>=passMark) return false;
  const openCount=results.filter(value=>value!==true).length;
  return Array.isArray(pending) && pending.length===openCount &&
    new Set(pending).size===openCount &&
    pending.every(i=>validCount(i,roundSize-1)&&results[i]!==true) &&
    (fresh<0 || results.slice(fresh).every((value,i)=>value===null && pending[i]===fresh+i));
}
function cleanProgress(data) {
  const list=value=>Array.isArray(value)?value:[];
  const gameIds=value=>[...new Set(list(value).filter(id=>ids.includes(id)))];
  const state={
    played:gameIds(data.played),likes:gameIds(data.likes),best:{},trails:[],climbs:{},
    errors:list(data.errors).filter(validQuestion).slice(0,20),
    chapter:validCount(data.chapter,worlds.length-1)?data.chapter:0,
    day:data.day===today()?data.day:''
  };
  for(const key of ['stars','daily','rounds','perfect']) state[key]=validCount(data[key])?data[key]:0;
  state.coins=validCount(data.coins)?data.coins:4;
  state.perfect=Math.min(state.perfect,state.rounds);
  const finished=new Set(list(data.trails));
  // Vor der Einführung des Bergpfads zählten gespielte Spiele zur ersten Etappe.
  if(!Object.hasOwn(data,'climbs')) {
    for(const id of state.played) finished.add('0-'+id);
  }
  for(const id of ids) {
    if(isRecord(data.best)&&validCount(data.best[id],100)) state.best[id]=data.best[id];
    for(const [leg,trail] of trails.entries()) {
      const key=leg+'-'+id;
      if(finished.has(key)) {
        state.trails.push(key);
        continue;
      }
      const saved=isRecord(data.climbs)?data.climbs[key]:null;
      if(isRecord(saved)&&saved.cleared===trail.size){
        state.trails.push(key);
        continue;
      }
      if(!isRecord(saved)||!validCount(saved.cleared,trail.size-1)) continue;
      const points=validCount(saved.points,saved.cleared*roundSize)?saved.points:0;
      const climb={cleared:saved.cleared,points};
      if(validAttempt(saved.attempt)) climb.attempt=saved.attempt;
      state.climbs[key]=climb;
    }
  }
  return state;
}
function save() {
  $('#stars').textContent=progress.stars;
  for(const coin of document.querySelectorAll('.coinCount')) coin.textContent=progress.coins;
  $('.goal progress').value=Math.min(progress.daily,10);
  $('.goal small').textContent=Math.min(progress.daily,10)+' / 10';
  const bridge=window.LernBridge;
  if(bridge && bridge.hasChild && bridge.hasChild()){
    if(!bridge.savePip(progress)) pipStorageNotice('Speichern nicht möglich. Dein Fortschritt bleibt nur in dieser Sitzung erhalten.');
    return;
  }
  if(!canStore) return;
  try {
    localStorage.setItem(storageKey,JSON.stringify(progress));
  } catch {
    canStore=false;
    pipStorageNotice('Speichern nicht möglich. Dein Fortschritt bleibt nur in dieser Sitzung erhalten.');
  }
}
function button(text,action,style='') {
  const element=document.createElement('button');
  element.textContent=text;
  element.onclick=action;
  element.className=style;
  return element;
}
const worlds=[
  ['📚','Wortspiele',0,[0,1,2,3,12,13]],
  ['🧮','Zahlen',1,[4,5,6,7,24,25]],
  ['🚀','Einmaleins',2,[8,9,10,11]],
  ['📖','Lesen',3,[14,15,16,17]],
  ['✏️','ABC-Schule',4,[18,19,20,21,22,23]],
  ['🎯','Rechenprofis',5,[26,27,28,29,30,31,32,33,34,35]],
  ['⏰','Zeit',2,[36,37,38,39,40,41]],
  ['🌳','Natur',1,[42,43,44,45,46,47]],
  ['💬','Englisch',5,[48,49,50,51,52,53]],
  ['🧠','Logik',4,[54,55,56,57,58,59]],
  ['🌍','Weltreise',3,[60,61,62,63,64,65]],
  ['🎨','Farben & Formen',5,[66,67,68,69,70,71]]
];
// Die Anzeige ist nach Themen sortiert. Gespeicherte IDs folgen weiter der ursprünglichen Reihenfolge.
const subjects=[
  {title:'Sprachen',worlds:[0,4,3,8]},
  {title:'Mathematik',worlds:[1,2,5]},
  {title:'Wissen & Alltag',worlds:[6,7,10]},
  {title:'Denken & Gestalten',worlds:[9,11]}
];
const worldOrder=subjects.flatMap(subject=>subject.worlds);
const palettes=[
 ['#ebe4ff','#dbceff','#57339f'],['#d8f6ea','#b4e8d3','#11664d'],
 ['#ffe5cd','#facdab','#98441a'],['#dcefff','#beddf9','#225681'],
 ['#ffe2ef','#f9c8dc','#95285b'],['#fff0b7','#f7df8e','#73500d']
];
function paint(element,theme) {
  ['--tint','--edge','--accent'].forEach((key,i)=>element.style.setProperty(key,palettes[theme][i]));
}
const content=$('#content');
const ids=games.map((_,i)=>i);
function worldOf(i) { return worlds.find(world=>world[3].includes(i)); }
function done(list) { return list.filter(id=>progress.played.includes(id)).length; }
function today() { return new Date().toDateString(); }
function updateDay() {
  if(progress.day!==today()) {
    progress.day=today();
    progress.daily=0;
  }
}
let page='start',search='',expanded=-1,scrollPosition=0;
function showPage(target,restore=false) {
  stopAudio();
  closeCatch?.();
  mapObserver?.disconnect();
  stepObserver?.disconnect();
  page=target;
  updateDay();
  save();
  $('#home').hidden=false;
  $('#play').hidden=true;
  
  for(const tab of document.querySelectorAll('nav button')) {
    if(tab.dataset.page===(page==='start'?'worlds':page==='all'?'arcade':page)) tab.setAttribute('aria-current','page');
    else tab.removeAttribute('aria-current');
  }
  content.replaceChildren();
  if(page==='start') dashboard();
  else if(page==='worlds') worldMenu();
  else if(page==='awards') awards();
  else if(page==='arcade') hall();
  else catalog();
  window.scrollTo(0,restore?scrollPosition:0);
  if(page==='start'){
    const here=content.querySelector('.ready,.summit.reached');
    if(here && content.querySelector('.passed')){
      window.scrollBy(0,here.getBoundingClientRect().top-innerHeight*.3);
    }
  }
}
function heading(text) {
  const h=document.createElement('h2');
  h.textContent=text;
  content.append(h);
}

function selectChapter(i) {
  selectedKey=null;
  chapter=i;
  progress.chapter=i;
  save();
  showPage('start');
}
const trails=[
  {name:'Entdecken',size:25},
  {name:'Üben',size:35},
  {name:'Meistern',size:50}
];
function drawPip(canvas,pose) {
  canvas.width=320;
  canvas.height=340;
  const ctx=canvas.getContext('2d');
  ctx.scale(2,2);
  const navy='#26394b', orange='#f99b25', teal='#099e90', white='#fffdf6';
  function oval(x,y,rx,ry,color,angle=0) {
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.ellipse(x,y,rx,ry,angle,0,2*Math.PI);
    ctx.fill();
  }
  function shape(path,color) {
    ctx.fillStyle=color;
    ctx.fill(new Path2D(path));
  }
  if(pose==='logo') {
    ctx.translate(-36,8);
    ctx.scale(1.45,1.45);
  } else {
    oval(79,154,61,9,'#eae9e5');
    oval(56,150,21,8,orange,-.12);
    oval(105,150,21,8,orange,.14);
    oval(80,106,48,47,navy);
    oval(80,113,37,36,white);
    oval(32,103,11,28,navy,.52);
    oval(128,pose==='wave'?75:103,12,30,navy,pose==='wave'?.65:-.52);
    shape('M91 93 L110 89 L127 126 L108 131 Z',teal);
    oval(80,95,46,12,teal);
  }
  oval(80,64,49,40,navy);
  shape('M42 75 C40 45 67 43 80 61 C93 43 120 45 118 75 C114 110 46 110 42 75',white);
  for(const x of [62,98]) {
    if(pose==='wave' && x===98) {
      ctx.strokeStyle=navy;
      ctx.lineWidth=4;
      ctx.lineCap='round';
      ctx.stroke(new Path2D('M92 72 Q98 63 104 72'));
    } else oval(x,70,4,6,navy);
    oval(x<80?53:107,81,7,4,'#ffb397');
  }
  shape('M69 78 Q80 68 91 78 Q80 92 69 78',orange);
  ctx.save();
  ctx.translate(77,37);
  ctx.rotate(-.12);
  oval(0,-24,11,11,'#ffbd42');
  shape('M-42 3 C-42 -36 42 -36 42 3 Z',teal);
  ctx.fillStyle='#33c2a5';
  ctx.beginPath();
  ctx.roundRect(-46,-5,92,15,7);
  ctx.fill();
  ctx.restore();
  if(pose==='book') {
    shape('M35 103 L80 115 L125 103 L121 139 L80 151 L39 139 Z','#d57619');
    shape('M38 100 Q63 100 80 112 Q97 100 122 100 L121 131 L80 143 L39 131 Z','#fff3d2');
    shape('M34 105 L78 116 L78 147 L38 136 Z M82 116 L126 105 L122 136 L82 147 Z','#ffa826');
    oval(37,121,10,15,navy,-.7);
    oval(123,121,10,15,navy,.7);
  }
}
function addPip(parent,pose) {
  const canvas=document.createElement('canvas');
  canvas.className='pip '+pose;
  canvas.setAttribute('aria-hidden','true');
  drawPip(canvas,pose);
  parent.append(canvas);
}
function lessonSymbol(kind,passed,locked) {
  const canvas=document.createElement('canvas');
  canvas.width=96;
  canvas.height=96;
  canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d');
  ctx.scale(3,3);
  ctx.fillStyle=locked?'#557889':'white';
  const shapes={
    mic:'M11 6 A5 5 0 0 1 21 6 V15 A5 5 0 0 1 11 15 Z M5 12 H8 V15 A8 8 0 0 0 24 15 V12 H27 V15 Q27 24 18 26 V29 H22 V32 H10 V29 H14 V26 Q5 24 5 15 Z',
    tiles:'M2 2H14V14H2Z M18 2H30V14H18Z M2 18H14V30H2Z M18 18H30V30H18Z',
    judge:'M2 10 L6 6 L11 11 L20 1 L24 5 L11 19 Z M16 18 L19 15 L23 19 L27 15 L30 18 L26 22 L30 26 L27 29 L23 25 L19 29 L16 26 L20 22 Z',
    mix:'M1 4H7Q12 4 16 12L13 16Q9 9 6 9H1Z M1 23H6Q10 23 15 13T24 5V1L31 8L24 15V10Q21 10 17 19T6 28H1Z M17 21L20 17Q23 23 25 23V19L32 26L25 32V28Q21 28 17 21Z',
    book:'M2 6 Q8 3 15 7 V28 Q9 24 2 26 Z M17 7 Q24 3 30 6 V26 Q24 24 17 28 Z',
    pencil:'M4 22 L21 5 L28 12 L11 29 L3 30 Z M23 3 Q26 0 29 4 Q33 8 30 10 Z',
    listen:'M2 16 A14 14 0 0 1 30 16 V25 Q30 29 26 29 H22 V15 H26 A10 10 0 0 0 6 15 H10 V29 H6 Q2 29 2 25 Z',
    star:'M16 1 L21 11 L32 12 L24 20 L26 31 L16 25 L6 31 L8 20 L0 12 L11 11 Z',
    check:'M1 17 L6 12 L13 19 L26 5 L31 10 L13 29 Z',
    plus:'M12 3 H20 V12 H29 V20 H20 V29 H12 V20 H3 V12 H12 Z',
    minus:'M3 12 H29 V20 H3 Z',
    times:'M3 8 L8 3 L16 11 L24 3 L29 8 L21 16 L29 24 L24 29 L16 21 L8 29 L3 24 L11 16 Z'
  };
  const symbol=passed?'check':kind;
  ctx.fill(new Path2D(shapes[symbol]));
  return canvas;
}
function paintMountain(canvas,leg) {
  const width=canvas.clientWidth, height=canvas.clientHeight;
  if(!width || !height) return;
  const scale=Math.min(2,window.devicePixelRatio||1);
  canvas.width=Math.round(width*scale);
  canvas.height=Math.round(height*scale);
  const ctx=canvas.getContext('2d');
  ctx.scale(scale,scale);
  function shape(path,color) {
    ctx.fillStyle=color;
    ctx.fill(new Path2D(path));
  }
  function oval(x,y,rx,ry,color) {
    ctx.beginPath();
    ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    ctx.fillStyle=color;
    ctx.fill();
  }
  const colors=[
    ['#aedff2','#89bbd3','#5896b7','#e6f5fb'],
    ['#f9d4a7','#c4aac6','#858eb7','#f2eff9'],
    ['#8b9bda','#777dbc','#53669e','#e5ecff']
  ][leg];
  const sky=ctx.createLinearGradient(0,0,0,215);
  sky.addColorStop(0,colors[0]);
  sky.addColorStop(1,'#fff9dc');
  ctx.fillStyle=sky;
  ctx.fillRect(0,0,width,height);
  ctx.save();
  ctx.scale(width/500,1);
  oval(389,52,30*500/width,30,'#fff4bd');
  for(const [x,y] of [[56,34],[422,80],[253,48]]) {
    oval(x,y,39,6,'#ffffffa8');
    oval(x-10,y-5,16,9,'#ffffffa8');
  }
  shape('M0 130 L96 38 L168 109 L235 65 L306 117 L359 81 L414 122 L500 68 V240 H0 Z',colors[1]);
  shape('M50 82 L96 38 L141 82 L111 71 L100 83 L86 67 Z M199 89 L235 65 L267 89 L236 80 L223 87 Z','#fffdf8');
  shape('M0 104 L76 135 L173 86 L285 148 L384 74 L500 165 V260 H0 Z',colors[2]);
  shape('M335 111 L384 74 L427 108 L400 101 L390 112 L375 96 Z M136 105 L173 86 L213 108 L170 99 Z','#fcffff');
  shape('M0 141 Q94 121 240 160 Q385 104 500 138 V'+height+' H0 Z',colors[3]);
  shape('M0 175 Q146 123 322 167 Q430 197 500 150 V'+height+' H0 Z','#ffffffa8');
  ctx.restore();
  function tree(x,y,s) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(s,s);
    oval(0,0,24,5,'#d3e5ec');
    ctx.fillStyle='#835845';
    ctx.fillRect(-3,-16,6,17);
    shape('M-23 -9 L-12 -29 L-18 -27 L-8 -45 L-13 -43 L0 -69 L13 -43 L8 -45 L18 -27 L12 -29 L23 -9 Q0 -2 -23 -9','#377f79');
    shape('M-13 -43 L0 -69 L13 -43 L2 -49 L-2 -44 L-6 -47 Z M-20 -12 L-9 -28 L-14 -16 L-7 -19 L-10 -14 Z','#f9ffff');
    ctx.restore();
  }
  tree(width-45,151,.85);
  tree(width-20,164,.61);
  ctx.save();
  ctx.translate(55,147);
  if(width<420) ctx.scale(.8,.8);
  oval(0,10,44,9,'#cddfe5');
  ctx.fillStyle='#985332';
  ctx.fillRect(-30,-21,60,31);
  ctx.fillStyle='#603e37';
  ctx.fillRect(15,-47,8,19);
  shape('M-39 -17 L-5 -48 L39 -17 Z','#b26338');
  shape('M-39 -17 L-5 -50 L39 -17 L34 -12 L-5 -39 L-36 -11 Z','#fff');
  ctx.fillStyle='#5a423d';
  ctx.fillRect(-9,-15,15,25);
  ctx.fillStyle='#ffd570';
  for(const x of [-23,12]) ctx.fillRect(x,-12,9,11);
  oval(21,-54,6,4,'#ffffffa0');
  oval(26,-63,9,5,'#ffffff80');
  ctx.restore();
}
function pine(x,y,size,tone='#377f79'){
  return `<g transform="translate(${x} ${y}) scale(${size})">
    <ellipse rx="23" ry="5" fill="#c8e0ea"/>
    <path fill="#875a41" d="M-3 0h6v-20h-6Z"/>
    <path fill="${tone}" d="M-23 -9 -12 -29 -18 -27 -8 -45 -13 -43 0 -69 13 -43 8 -45 18 -27 12 -29 23 -9Q0 -2 -23 -9"/>
    <path fill="#fff" d="M-13 -43 0 -69 13 -43 2 -49 -2 -44 -6 -47Z M-18 -27 -9 -42 -10 -33 1 -30 -9 -28Z M-22 -10 -13 -27 -15 -16 -7 -19 -11 -13Z"/>
  </g>`;
}
function alpineScene(kind,east){
  const ground='<ellipse cx="80" cy="110" rx="73" ry="13" fill="#deedf4"/>';
  let art=ground;
  if(kind==='chalet'){
    art+=pine(126,100,1.2,'#569a93')+pine(26,106,.86)+`
      <path fill="#975332" d="M39 66 76 38 115 66V110H39Z"/>
      <path fill="#bd7141" d="M39 66 76 38 115 66V77H39Z"/>
      <path fill="#774633" d="M94 60V32H107V65Z"/>
      <path d="M93 32h15" stroke="#fff" stroke-width="6"/>
      <path d="M30 73 76 36 124 73" stroke="#774633" stroke-width="11" stroke-linejoin="round"/>
      <path d="M29 67 76 30 125 67" stroke="#fff" stroke-width="10" stroke-linejoin="round"/>
      <path fill="#573934" d="M68 110V82H86V110Z"/>
      <path fill="#ffdc78" d="M47 82H61V97H47Z M93 82H107V97H93Z"/>
      <path stroke="#b16a40" stroke-width="2" d="M54 82V97M100 82V97M47 89h14M93 89h14"/>
      <circle cx="76" cy="61" r="6" fill="#ffe5a0"/>
      <circle cx="81" cy="97" r="1.8" fill="#ffd762"/>
      <g fill="#d4e5ec"><circle cx="101" cy="21" r="5"/><circle cx="109" cy="12" r="7"/></g>
      <path fill="#fff" d="M35 111Q50 102 65 111T105 110L122 115H35Z"/>`+pine(134,113,.69);
  }else if(kind==='bridge'){
    art+=pine(35,79,.91,'#579f97')+pine(126,80,1.05)+pine(143,86,.56)+`
      <path fill="#9ad4e9" d="M52 74Q107 88 62 99T47 124H107Q81 115 105 106T93 74Z"/>
      <path fill="none" stroke="#fff" stroke-width="3" d="M81 96h13m-30 9h15m6 9h9"/>
      <path stroke="#784434" stroke-width="11" d="M18 92Q80 69 142 92"/>
      <path stroke="#bf7949" stroke-width="7" d="M18 88Q80 65 142 88"/>
      <path stroke="#955737" stroke-width="6" d="M25 89V64M53 80V56M80 78V53M107 80V56M135 89V64M38 90V104M122 90V104"/>
      <path stroke="#bc7541" stroke-width="7" d="M19 66Q80 40 141 66"/>
      <path stroke="#fff" stroke-width="5" d="M19 62Q80 36 141 62"/>`;
  }else if(kind==='snowman'){
    art+=pine(40,105,1.13)+pine(17,113,.55,'#65a49a')+`
      <path stroke="#885338" stroke-width="5" d="M96 88 56 67M98 88 138 59M128 66V55"/>
      <g stroke="#c0dce9" stroke-width="3" fill="white"><circle cx="96" cy="90" r="26"/><circle cx="96" cy="52" r="20"/></g>
      <path stroke="#f58632" stroke-width="9" d="M78 68Q96 75 114 68M109 69l9 20"/>
      <path fill="#1c817e" d="M74 47Q83 9 112 32L117 46Z"/>
      <circle fill="#ffac36" cx="97" cy="24" r="7"/>
      <path fill="#fc8222" d="M92 54 71 59 93 61Z"/>
      <g fill="#233e55"><circle cx="87" cy="51" r="2.6"/><circle cx="100" cy="51" r="2.6"/><circle cx="95" cy="85" r="3"/><circle cx="95" cy="98" r="3"/></g>`;
  }else{
    art+=pine(77,99,1.36,'#5a9e99')+pine(37,111,.88)+pine(119,103,1.1,'#287069')+pine(92,117,.72);
  }
  return '<svg aria-hidden="true" class="scenery '+kind+(east?' east':'')+'" viewBox="0 0 160 130">'+art+'</svg>';
}
let mapObserver,stepObserver;
function drawClimb(container,station,completed) {
  const size=trails[station.leg].size;
  const map=document.createElement('div');
  map.className='climb';
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  canvas.className='mountain';
  container.append(canvas,map);
  const turns=[0,-18,-22,0,18,22,0,-16,-22,0,20,14,0,-19,-13,0,16,22];
  const bends=Array.from({length:size},(_,i)=>turns[i%turns.length]);
  for(let i=0;i<size;i++) {
    const cleared=i<completed,locked=i>completed;
    const node=button('',()=>start(station.id,station,i),cleared?'passed':locked?'locked':'ready');
    const kind=modeAt(i);
    const name='Schritt '+(i+1)+' · '+modes[kind];
    node.dataset.kind=kind;
    node.title=name;
    node.disabled=locked;
    node.setAttribute('aria-label',name+(cleared?' wiederholen':locked?' gesperrt':' starten'));
    node.classList.add('stone');
    node.style.left=(50+bends[i])+'%';
    const face=document.createElement('b');
    face.append(lessonSymbol(kind,cleared,locked));
    if(locked){
      const number=document.createElement('span');
      number.className='stepNumber';
      number.textContent=i+1;
      node.append(number);
    }
    node.append(face);
    if(!cleared&&!locked) node.setAttribute('aria-current','step');
    const row=document.createElement('div');
    row.className='trailRow'+(cleared?' done':locked?'':' active');
    const x=50+bends[i],end=i+1<size?50+bends[i+1]:50;
    row.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="M'+x+' 0 C'+x+' 48 '+end+' 52 '+end+' 100"/></svg>';
    if(i===completed){
      addPip(row,'wave');
      row.querySelector('.pip').style[bends[i]>0?'left':'right']='4%';
    }else if(i%3===1 || (i%3===2 && i===completed+1)){
      const scenes=['chalet','bridge','forest','snowman','bridge','chalet','forest'];
      const kind=scenes[Math.floor(i/3)%scenes.length];
      row.insertAdjacentHTML('beforeend',alpineScene(kind,bends[i]<0));
      if(i%3===2 || i+1===completed) row.lastElementChild.classList.add('shift');
    }else if(i>0 && i%3===0){
      row.insertAdjacentHTML('beforeend','<svg aria-hidden="true" class="scenery compact" viewBox="0 0 85 80">'+pine(27,72,.98)+pine(60,73,.62,'#60a799')+'</svg>');
    }
    row.append(node);
    map.append(row);
  }
  const summit=document.createElement('div');
  summit.className='summit'+(station.passed?' reached':'');
  summit.innerHTML='<i></i><span>'+(station.passed?'Geschafft!':'Ziel')+'</span>';
  map.append(summit);

  const draw=()=>paintMountain(canvas,station.leg);
  draw();
  mapObserver=new ResizeObserver(draw);
  mapObserver.observe(canvas);
}
const roundSize=10;
const passMark=8;
let progress=cleanProgress({});
let chapter=progress.chapter;
let attempt=null;
let activeStop=null;
let selectedKey=null;
function stations(worldIndex=chapter) {
  const list=worlds[worldIndex][3];
  let open=true;
  return trails.flatMap((trail,leg)=>list.map((id,index)=>{
    const key=leg+'-'+id;
    const passed=progress.trails.includes(key);
    const station={id,leg,index,key,passed,open};
    if(!passed) open=false;
    return station;
  }));
}
function clearedCount(station) {
  return station.passed?trails[station.leg].size:progress.climbs[station.key]?.cleared??0;
}
function summits(stops) {
  return trails.filter((trail,leg)=>stops.every(stop=>stop.leg!==leg||stop.passed)).length;
}
function flags(stops) {
  const earned=summits(stops);
  const row=document.createElement('span');
  row.className='flags';
  row.setAttribute('role','img');
  row.setAttribute('aria-label',earned+' von drei Gipfelfahnen');
  for(const [index,trail] of trails.entries()) {
    const flag=document.createElement('i');
    flag.title=trail.name;
    flag.className=index<earned?'won':'';
    row.append(flag);
  }
  return row;
}
function lessonPicker(stops,current) {
  const dialog=document.createElement('dialog');
  dialog.className='lessons';
  dialog.setAttribute('aria-label','Lektionen in '+worlds[chapter][1]);
  const top=document.createElement('div');
  top.className='row';
  const title=document.createElement('h2');
  title.textContent=worlds[chapter][1];
  top.append(title,button('Schliessen',()=>dialog.close()));
  dialog.append(top);
  for(const [leg,trail] of trails.entries()) {
    const label=document.createElement('h3');
    label.textContent=(leg+1)+'. '+trail.name+(leg<summits(stops)?' ✓':'');
    dialog.append(label);
    for(const stop of stops.filter(item=>item.leg===leg)) {
      const item=button('',()=>{
        if(!stop.open) return;
        dialog.close();
        selectedKey=stop.key;
        showPage('start');
      });
      item.disabled=!stop.open;
      if(stop.key===current.key) item.setAttribute('aria-current','step');
      const status=stop.passed?'Geschafft':stop.open?clearedCount(stop)+' / '+trail.size:'Gesperrt';
      item.innerHTML='<span>'+games[stop.id][1]+'</span><small>'+status+'</small>';
      dialog.append(item);
    }
  }
  content.append(dialog);
  dialog.showModal();
  dialog.querySelector('[aria-current]').scrollIntoView({block:'center'});
}
function dashboard() {
  const stops=stations();
  const next=stops.find(stop=>!stop.passed);
  const current=stops.find(stop=>stop.key===selectedKey && stop.open)??next??stops.at(-1);
  const trail=trails[current.leg];
  const cleared=clearedCount(current);
  const daily=Math.min(progress.daily,10);
  const route=document.createElement('div');
  route.className='route';
  route.innerHTML=`
    <article class="journey">
      <div class="chapter">
        <button class="worldMenu">‹ Welten</button>
        <button class="overview">
          <small>${worlds[chapter][1]} · ${trail.name}</small>
          <strong>${games[current.id][1]}</strong>
        </button>
        <button class="listButton" aria-label="Alle Lektionen">☰</button>
      </div>
      <div class="lessonProgress">
        <span>Lektion ${stops.indexOf(current)+1} von ${stops.length}</span>
        <progress aria-label="Schritte geschafft" max="${trail.size}" value="${cleared}"></progress>
        <strong>${cleared} / ${trail.size}</strong>
      </div>
      <section class="pathFlow" aria-label="Bergpfad von oben nach unten"></section>
      <div class="launch"></div>
    </article>
    <aside class="rail">
      <section class="box companion">
        <div class="row"><h3>Tagesziel</h3><strong>${daily} / 10</strong></div>
        <div class="mascot"></div>
        <progress max="10" value="${daily}" aria-label="Tagesziel"></progress>
        <small>${daily===10?'Geschafft! Gut gemacht.':daily===9?'Noch eine Aufgabe!':'Noch '+(10-daily)+' Aufgaben'}</small>
      </section>
      <section class="box training"><h3>Mit Pip üben</h3></section>
    </aside>
    <div class="mobileQuick"></div>`;
  content.append(route);
  addPip(route.querySelector('.mascot'),'book');
  const coins=button('',()=>showPage('arcade'),'coinLink');
  coins.innerHTML='<i class="gold" aria-hidden="true">★</i> Spielhalle <strong>'+progress.coins+' Münzen</strong>';
  route.querySelector('.rail').append(coins);
  route.querySelector('.worldMenu').onclick=()=>{
    showPage('worlds');
    const tile=document.querySelectorAll('.world')[worldOrder.indexOf(chapter)];
    tile.focus({preventScroll:true});
    tile.scrollIntoView({block:'nearest'});
  };
  for(const trigger of route.querySelectorAll('.overview,.listButton')) {
    trigger.onclick=()=>lessonPicker(stops,current);
  }
  drawClimb(route.querySelector('.pathFlow'),current,cleared);
  const launch=route.querySelector('.launch');
  if(!current.passed) {
    const pending=progress.climbs[current.key]?.attempt;
    const done=pending?pending.results.filter(Boolean).length:0;
    const label='▶ '+modes[modeAt(cleared)]+' · '+(pending&&done>0?'Weiter ('+done+' richtig)':'Schritt '+(cleared+1)+' starten');
    launch.append(button(label,()=>start(current.id,current,cleared),'primary go'));
    const reward=document.createElement('div');
    reward.className='earnings';
    reward.innerHTML='<i class="gold" aria-hidden="true">★</i> +2 Münzen für diesen Schritt';
    launch.append(reward);
    route.querySelector('.trailRow.active').append(launch);
    const currentNode=route.querySelector('.ready');
    const jump=button('Schritt '+(cleared+1),()=>{
      currentNode.focus({preventScroll:true});
      window.scrollBy(0,currentNode.getBoundingClientRect().top-innerHeight*.3);
    },'jumpStep');
    jump.hidden=true;
    route.append(jump);
    const backToStep=button('',jump.onclick,'returnStep');
    backToStep.hidden=true;
    route.querySelector('.rail').append(backToStep);
    stepObserver=new IntersectionObserver(([entry])=>{
      jump.hidden=backToStep.hidden=entry.isIntersecting;
      backToStep.textContent=(entry.boundingClientRect.top<0?'↑ ':'↓ ')+'Zurück zu Schritt '+(cleared+1);
      jump.textContent=(entry.boundingClientRect.top<0?'↑ ':'↓ ')+'Schritt '+(cleared+1);
    },{rootMargin:'0px 0px -90px 0px'});
    stepObserver.observe(currentNode);
  } else if(next) {
    launch.append(button('Weiter zu „'+games[next.id][1]+'“ ↓',()=>{
      selectedKey=next.key;
      showPage('start');
    },'primary go'));
  } else {
    launch.append(button('Welt geschafft · Zur Sammlung',()=>showPage('awards'),'primary go'));
  }
  const training=route.querySelector('.training');
  const quick=route.querySelector('.mobileQuick');
  function shortcut(icon,title,action,parent) {
    const item=button('',action);
    item.innerHTML=toy(artIndex[icon])+title;
    parent.append(item);
    return item;
  }
  const lernwelt=button('',()=>window.LernBridge?.openLernwelt(),'lernweltLink');
  lernwelt.innerHTML='<span class="lwIco" aria-hidden="true">🦊</span>Lernfuchs-Spiele';
  const more=document.createElement('details');
  more.className='rail-more';
  const moreSum=document.createElement('summary');
  moreSum.textContent='Gipfelfahnen & mehr';
  const collection=button('Gipfelfahnen',()=>{
    showPage('awards');
    $('.passport').open=true;
  },'flagLink');
  collection.append(flags(stops));
  more.append(moreSum,collection);
  shortcut('🎲','Mischrunde',()=>start(-1),more);
  if(progress.errors.length) shortcut('🔁','Nochmal üben ('+progress.errors.length+')',()=>start(-2),more);
  shortcut('🏆',done(ids)+' / 72 Spiele',()=>showPage('awards'),more);
  training.append(lernwelt,more);
  quick.append(lernwelt);
  shortcut('🎲','Mischrunde',()=>start(-1),quick);
  if(progress.errors.length) shortcut('🔁','Nochmal üben ('+progress.errors.length+')',()=>start(-2),quick);
}
function worldMenu() {
  heading('Deine Lernwelten');
  const path=stations();
  const next=path.find(stop=>!stop.passed);
  if(next && (progress.climbs[next.key]?.attempt || clearedCount(next)>0 || path.some(stop=>stop.passed))) {
    const resume=button('',()=>{
      selectedKey=next.key;
      showPage('start');
    },'resume');
    resume.innerHTML=toy(artIndex[worlds[chapter][0]])+'<div>Weiterlernen<small>'+worlds[chapter][1]+' · '+games[next.id][1]+'</small></div>';
    content.append(resume);
  }
  const lernwelt=button('',()=>window.LernBridge?.openLernwelt(),'lernweltBanner');
  lernwelt.innerHTML='<span class="lwIco" aria-hidden="true">🦊</span><span class="lwText"><strong>Lernfuchs-Spiele</strong><small>82 Spiele zum Lesen, Rechnen und Entdecken</small></span><span class="lwArrow" aria-hidden="true">→</span>';
  const tiles=document.createElement('div');
  tiles.className='tiles worlds-all';
  for(const i of worldOrder) {
    const [icon,name,theme]=worlds[i];
    const tile=button('',()=>selectChapter(i),'world');
    paint(tile,theme);
    tile.setAttribute('aria-label',name);
    const list=stations(i);
    const count=list.filter(stop=>stop.passed).length;
    const current=list.find(item=>!item.passed);
    const fraction=current?clearedCount(current)/trails[current.leg].size:0;
    tile.innerHTML=toy(artIndex[icon])+'<span class="world-name">'+name+'</span><small>'+count+' / '+list.length+'</small><progress aria-label="'+name+'" value="'+(count+fraction)+'" max="'+list.length+'"></progress>';
    tiles.append(tile);
  }
  content.append(lernwelt,tiles);
}
function gameEntry(i,refresh) {
  const [icon,title]=games[i];
  const entry=document.createElement('div');
  entry.className='entry';
  const play=button('',()=>start(i),'game');
  const record=progress.best[i];
  play.innerHTML=toy(artIndex[icon]??artIndex[worldOf(i)[0]])+'<div>'+title+(record!==undefined?'<br><small>Bestwert '+record+' %</small>':progress.played.includes(i)?' ✓':'')+'</div>';
  const heart=button('',()=>{
    const liked=progress.likes.includes(i);
    progress.likes=liked?progress.likes.filter(id=>id!==i):[...progress.likes,i];
    save();
    if(page==='likes') refresh();
    else mark();
  },'heart');
  function mark() {
    const liked=progress.likes.includes(i);
    heart.textContent=liked?'♥':'♡';
    heart.setAttribute('aria-pressed',liked);
  }
  heart.setAttribute('aria-label',title+' als Lieblingsspiel');
  mark();
  entry.append(play,heart);
  return entry;
}
function searchKey(value) {
  return value.toLowerCase().trim().replace(/1\s*[x×*]\s*1/g,'einmaleins')
    .replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss');
}
function wallet(){
  const balance=document.createElement('div');
  balance.className='wallet';
  balance.innerHTML='<i class="gold" aria-hidden="true">★</i><strong class="coinCount">'+progress.coins+'</strong> Münzen';
  return balance;
}
function earnCoins(){
  selectedKey=null;
  if(stations().every(stop=>stop.passed)) showPage('worlds');
  else showPage('start');
}
let closeCatch=null;
const arcade=[
  ['Korbfang','Fange die richtige Antwort.'],
  ['Paarinsel','Verbinde Bild und Wort.'],
  ['Leuchtbojen','Tippe die Lichter der Reihe nach an.'],
  ['Zahlenrutsch','Sortiere die Zahlen von 1 bis 8.']
];
function spendCoin(){
  if(progress.coins<1) return false;
  progress.coins--;
  save();
  return true;
}
function gameArt(id){
  const art=[
    '<path fill="#df8135" d="M46 57h88l-10 33H56z"/><path stroke="#994c21" stroke-width="4" d="M53 74h74m-56-14 4 29m34-29-4 29"/><rect x="40" y="51" width="100" height="12" rx="6" fill="#ffb040"/><g fill="#fff" stroke="#19889a" stroke-width="3"><circle cx="57" cy="27" r="17"/><circle cx="121" cy="20" r="15"/></g><g fill="#17627e"><text x="57" y="35">7</text><text x="121" y="28">3</text></g>',
    '<g transform="rotate(-12 64 50)"><rect x="32" y="12" width="61" height="76" rx="10" fill="#207c91" stroke="#fff" stroke-width="4"/><path fill="#fbd576" d="m62 27 7 14 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2z"/></g><g transform="rotate(11 114 51)"><rect x="86" y="14" width="61" height="76" rx="10" fill="#fff"/><text x="116" y="59" font-size="18" fill="#186978">Stern</text></g>',
    '<path d="M10 76q12 12 25 0t25 0t25 0t25 0t25 0t25 0" stroke="#978bdc" stroke-width="5" fill="none"/>'+['#ff6955','#ffaf14','#009f93'].map((fill,i)=>'<g transform="translate('+(46+i*44)+' '+(i===1?30:43)+')"><path fill="'+fill+'" d="m-11 0-7 25q18 12 36 0L11 0Z"/><circle fill="'+fill+'" cy="-4" r="10"/><path stroke="#fff" stroke-width="6" d="M-13 12h26"/></g>').join('')+'<path stroke="#ef9823" stroke-linecap="round" stroke-width="4" d="M90 9V3m15 12 5-5m-35 5-5-5"/>',
    [1,2,3,4,5,6,7,8].map((n,i)=>'<g transform="translate('+(45+i%3*31)+' '+(5+Math.floor(i/3)*31)+')"><rect width="28" height="28" rx="6" fill="'+(i===7?'#fa823e':'#147f78')+'"/><text x="14" y="21" fill="#fff" font-size="19">'+n+'</text></g>').join('')
  ];
  return '<svg viewBox="0 0 180 100" aria-hidden="true" text-anchor="middle" font-size="22" font-weight="900">'+art[id]+'</svg>';
}
function hall(){
  const area=document.createElement('section');
  area.className='arcade';
  area.innerHTML='<h2>Spielhalle</h2><p>Ein neuer Lernschritt bringt 2 Münzen. Eine Spielrunde kostet 1 Münze.</p>';
  area.insertBefore(wallet(),area.querySelector('p'));
  if(!progress.coins) area.append(button('Münzen verdienen → Zum Lernpfad',()=>earnCoins(),'primary'));
  const grid=document.createElement('div');
  grid.className='shelves';
  for(const [i,[name,description]] of arcade.entries()){
    const card=document.createElement('article');
    card.innerHTML='<div class="poster" aria-hidden="true">'+gameArt(i)+'</div><h3>'+name+'</h3><p>'+description+'</p>';
    const play=button('Spiel öffnen',()=>i?miniGame(i):openCatch());
    card.append(play);
    grid.append(card);
  }
  area.append(grid,button('Kostenlos üben →',()=>showPage('all'),'practiceLink'));
  content.append(area);
}
function miniGame(id){
  const [name]=arcade[id];
  content.replaceChildren();
  const area=document.createElement('section');
  area.className='mini';
  area.append(button('‹ Spielhalle',()=>showPage('arcade')));
  const title=document.createElement('h2');
  title.textContent=name;
  const status=document.createElement('p');
  status.setAttribute('role','status');
  status.textContent=id===1?'Finde sechs Paare aus Bildern und Wörtern.':id===2?'Schau zuerst zu und tippe dann die leuchtenden Formen in derselben Reihenfolge an.':'Tippe auf eine Zahl neben dem freien Feld. Sortiere von 1 bis 8.';
  const board=document.createElement('div');
  board.className='board game'+id;
  const play=button('Start · 1 Münze',()=>{
    if(!area.isConnected||play.hidden) return;
    if(!spendCoin()) return earnCoins();
    play.hidden=true;
    board.replaceChildren();
    if(id===1) pairsGame();
    if(id===2) lightsGame();
    if(id===3) slideGame();
  },'primary');
  function price(again=false){
    play.hidden=false;
    play.textContent=progress.coins?(again?'Nochmal':'Start')+' · 1 Münze':'Münzen verdienen → Zum Lernpfad';
  }
  function end(message){
    status.textContent=message;
    for(const key of board.children) key.disabled=true;
    price(true);
  }
  function later(fn,ms){
    setTimeout(()=>{if(board.isConnected) fn()},ms);
  }
  area.append(title,wallet(),status,board,play);
  content.append(area);
  window.scrollTo(0,0);
  price();
  function pairsGame(){
    let first=null,busy=false,found=0,turns=0;
    const cards=shuffle(shuffle([...words]).slice(0,6).flatMap(([icon,word])=>[[icon,word],[word,word]]));
    status.textContent='Finde Bild und Wort · 0 / 6';
    for(const [label,word] of cards){
      const key=button('?',()=>{
        if(busy||key.disabled) return;
        key.textContent=label;
        key.disabled=true;
        key.className='face';
        if(!first){first={key,word};return}
        turns++;
        if(word===first.word){
          found++;
          key.className=first.key.className='matched';
          first=null;
          if(found===6) return end('Alle Paare in '+turns+' Zügen gefunden!');
        }else{
          busy=true;
          later(()=>{
            for(const tile of [key,first.key]){tile.disabled=false;tile.textContent='?';tile.className=''}
            first=null;
            busy=false;
          },1100);
        }
        status.textContent=found+' / 6 Paare · '+turns+' Züge';
      });
      board.append(key);
    }
  }
  function lightsGame(){
    const sequence=[];
    let pos=0,waiting=true;
    function flash(i,duration){
      const tile=board.children[i];
      tile.classList.add('lit');
      later(()=>tile.classList.remove('lit'),duration);
    }
    function showLights(){
      waiting=true;
      pos=0;
      sequence.push(random(0,3));
      status.textContent='Schau genau hin · '+sequence.length+' / 8';
      sequence.forEach((n,i)=>later(()=>flash(n,510),500+i*800));
      later(()=>{waiting=false;status.textContent='Du bist dran! · '+sequence.length+' / 8'},500+sequence.length*800);
    }
    for(const [i,symbol] of ['●','▲','★','■'].entries()){
      const key=button(symbol,()=>{
        if(waiting) return;
        if(sequence[pos]!==i){
          waiting=true;
          return end('Bis Stufe '+sequence.length+'! Jetzt wäre '+board.children[sequence[pos]].textContent+' dran gewesen.');
        }
        flash(i,180);
        if(++pos===sequence.length){
          if(pos===8) return end('Alle acht Folgen geschafft!');
          showLights();
        }
      });
      board.append(key);
    }
    showLights();
  }
  function slideGame(){
    const tiles=[1,2,3,4,5,6,7,8,0];
    let moves=0;
    const solved=()=>tiles.join('')==='123456780';
    function neighbours(){
      const blank=tiles.indexOf(0);
      return tiles.map((_,i)=>i).filter(i=>Math.abs(i%3-blank%3)+Math.abs(Math.floor(i/3)-Math.floor(blank/3))===1);
    }
    function swap(i){
      const blank=tiles.indexOf(0);
      [tiles[blank],tiles[i]]=[tiles[i],0];
      return blank;
    }
    let prev=-1;
    for(let n=0;n<18||solved();n++) prev=swap(pick(neighbours().filter(i=>i!==prev)));
    function draw(){
      board.replaceChildren();
      status.textContent='Sortiere 1 bis 8 · '+moves+' Züge';
      for(const [i,n] of tiles.entries()){
        const key=button(n?String(n):'',()=>{
          if(!neighbours().includes(i)) return;
          swap(i);moves++;draw();
          if(solved()) end('Geschafft in '+moves+' Zügen!');
        });
        key.disabled=!neighbours().includes(i);
        if(!n) key.className='empty';
        board.append(key);
      }
    }
    draw();
  }
}

function openCatch() {
  stopAudio();
  scrollPosition=window.scrollY;
  $('#home').hidden=true;
  $('#catcher').hidden=false;
  $('#catchBalance').replaceChildren(wallet());
  window.scrollTo(0,0);
  const field=$('#field'), basket=$('#basket'), score=$('#catchScore');
  const prompt=$('#catchPrompt'), info=$('#catchInfo'), controls=$('#catchKeys');
  const toggle=$('#catchToggle');
  const topic=$('#catchTopic');
  const drops=[...field.querySelectorAll('.drop')];
  let lane=1,wave=0,caught=0,elapsed=0,last=0,frame=0,delay=0;
  let target,options,running=false,between=false;
  const keys=new AbortController();
  function move(value) {
    lane=Math.max(0,Math.min(2,value));
    basket.style.left=(lane+.5)*100/3+'%';
    for(const [i,key] of [...controls.children].entries()) key.setAttribute('aria-pressed',i===lane);
  }
  function prepare() {
    wave++;
    elapsed=0;
    between=false;
    let pool;
    if(topic.value==='letters') {
      const [icon,word]=pick(words);
      prompt.textContent='Anfang von '+icon+' '+word+'?';
      target=word[0];
      pool=abc;
    } else {
      const times=topic.value==='times';
      const a=random(1,10),b=random(1,10);
      target=times?a*b:a+b;
      prompt.textContent=a+(times?' × ':' + ')+b+' = ?';
      pool=[target+1,target-1,target+2,target+3].filter(n=>n<=100);
    }
    options=task('', '', target,pool).options;
    drops.forEach((drop,i)=>{
      drop.textContent=options[i];
      drop.style.top='0px';
      drop.className='drop';
    });
    info.textContent='Fange die richtige Antwort!';
    score.textContent='Runde '+wave+' / 10 · '+caught+' Treffer';
  }
  function tick(now) {
    if(!running) return;
    const delta=last?Math.min(now-last,80):0;
    last=now;
    if(between) {
      delay-=delta;
      if(delay<=0) prepare();
    } else {
      elapsed+=delta;
      const fraction=Math.min(1,elapsed/(5400-wave*210));
      const distance=field.clientHeight-basket.offsetHeight-drops[0].offsetHeight+9;
      for(const drop of drops) drop.style.top=distance*fraction+'px';
      if(fraction===1) {
        const hit=options[lane]===target;
        drops[options.indexOf(target)].classList.add('hit');
        if(hit) {
          caught++;
          progress.stars++;
          updateDay();
          progress.daily++;
          save();
        } else drops[lane].classList.add('missed');
        info.textContent=hit?'Gefangen! +1 Stern':'Richtig war '+target+'.';
        score.textContent='Runde '+wave+' / 10 · '+caught+' Treffer';
        between=true;
        delay=1200;
        if(wave===10) {
          pause();
          toggle.textContent=progress.coins?'Nochmal · 1 Münze':'Zum Lernpfad';
          topic.disabled=false;
          prompt.textContent=caught+' von 10 gefangen!';
          return;
        }
      }
    }
    frame=requestAnimationFrame(tick);
  }
  function pause() {
    running=false;
    cancelAnimationFrame(frame);
    toggle.textContent='Weiterspielen';
  }
  toggle.onclick=()=>{
    if(running) return pause();
    if(!wave||wave===10&&between) {
      if(!spendCoin()) return earnCoins();
      wave=0;
      caught=0;
      topic.disabled=true;
      prepare();
    }
    last=0;
    running=true;
    toggle.textContent='Pause';
    frame=requestAnimationFrame(tick);
  };
  controls.replaceChildren();
  for(const [i,name] of ['Links','Mitte','Rechts'].entries()) {
    controls.append(button(name,()=>move(i)));
  }
  field.onpointerdown=event=>{
    const rect=field.getBoundingClientRect();
    move(Math.floor(3*(event.clientX-rect.left)/rect.width));
  };
  window.addEventListener('keydown',event=>{
    if(event.target===topic) return;
    if(event.key==='ArrowLeft'||event.key==='ArrowRight') {
      event.preventDefault();
      move(lane+(event.key==='ArrowLeft'?-1:1));
    }
  },{signal:keys.signal});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden && running) pause();
  },{signal:keys.signal});
  closeCatch=()=>{
    pause();
    keys.abort();
    field.onpointerdown=null;
    toggle.onclick=null;
    $('#catcher').hidden=true;
    closeCatch=null;
  };
  $('#exitCatch').onclick=()=>showPage('arcade',true);
  topic.disabled=false;
  toggle.textContent=progress.coins?'Start · 1 Münze':'Münzen verdienen → Zum Lernpfad';
  prompt.textContent='Korbfang';
  info.textContent='Tippe auf eine Spur oder benutze die Pfeiltasten.';
  score.textContent='10 Runden';
  for(const drop of drops) { drop.className='drop'; drop.textContent='?'; drop.style.top='15%'; }
  move(1);
}

function catalog() {
  const likes=page==='likes';
  heading(likes?'Meine Lieblinge':'Spiele nach Thema');
  const results=document.createElement('div');
  const field=document.createElement('input');
  field.type='search';
  field.placeholder='Spiel oder Lernwelt suchen';
  field.setAttribute('aria-label','Spiele suchen');
  field.value=search;
  field.oninput=()=>{search=field.value;fill();};
  function fill() {
    results.replaceChildren();
    const query=searchKey(search);
    for(const subject of subjects) {
      const section=document.createElement('section');
      section.className='subject';
      for(const index of subject.worlds) {
        const [icon,title,theme,gameIds]=worlds[index];
        const matches=gameIds.filter(id=>{
          const label=searchKey([subject.title,title,games[id][1]].join(' '));
          return (!likes||progress.likes.includes(id)) && label.includes(query);
        });
        if(!matches.length) continue;
        const group=document.createElement('details');
        group.className='gameGroup';
        paint(group,theme);
        const summary=document.createElement('summary');
        summary.innerHTML=toy(artIndex[icon])+title+'<small>'+matches.length+(matches.length===1?' Spiel':' Spiele')+'</small>';
        group.open=!!query || likes || expanded===index;
        group.ontoggle=()=>{
          if(query||likes||!group.isConnected) return;
          if(group.open) {
            if(expanded!==index) group.scrollIntoView({block:'start'});
            expanded=index;
          } else if(expanded===index) expanded=-1;
        };
        if(!query&&!likes) group.name='games';
        const grid=document.createElement('div');
        grid.className='catalog';
        for(const id of matches) grid.append(gameEntry(id,fill));
        group.append(summary,grid);
        section.append(group);
      }
      if(section.children.length) {
        const title=document.createElement('h3');
        title.textContent=subject.title;
        section.prepend(title);
        results.append(section);
      }
    }
    if(!results.children.length) {
      const empty=document.createElement('div');
      empty.className='box';
      empty.textContent=likes&&!progress.likes.length?'Tippe auf das Herz neben einem Spiel, um es hier zu speichern.':'Kein Spiel gefunden. Probiere ein anderes Wort.';
      results.append(empty);
      if(likes&&!progress.likes.length) results.append(button('Spiele entdecken',()=>{
        search='';
        showPage('all');
      },'primary'));
    }
    field.hidden=likes&&!progress.likes.length;
  }
  fill();
  content.append(field,results);
}
function awards() {
  heading('Meine Sammlung');
  const record=document.createElement('details');
  record.className='passport';
  const total=worlds.reduce((sum,world,i)=>sum+summits(stations(i)),0);
  record.innerHTML='<summary>Gipfelfahnen · '+total+' / 36</summary>';
  const table=document.createElement('div');
  for(const i of worldOrder) {
    const item=button(worlds[i][1],()=>selectChapter(i));
    item.append(flags(stations(i)));
    table.append(item);
  }
  record.append(table);
  content.append(record);
  const badges=[
    ['🐣','Erste Runde',progress.rounds,1,'Runde'],
    ['⭐','Sternfänger',progress.stars,25,'Sterne'],
    ['🏆','Goldpinguin',progress.stars,100,'Sterne'],
    ['💎','Fehlerfrei',progress.perfect,5,'perfekte Runden'],
    ['🗺️','Entdecker',done(ids),20,'Spiele'],
    ['👑','Lernkrone',done(ids),72,'Spiele'],
    ...worlds.map(([icon,title,theme,list])=>[icon,title,done(list),list.length,'Spiele'])
  ];
  const grid=document.createElement('div');
  grid.className='tiles badges';
  for(const [icon,title,value,goal,unit] of badges) {
    const card=document.createElement('div');
    const earned=value>=goal;
    card.className='box '+(earned?'earned':'locked');
    card.innerHTML=toy(artIndex[icon])+'<h3>'+title+'</h3><small>'+Math.min(value,goal)+' / '+goal+' '+unit+'</small><progress max="'+goal+'" value="'+value+'" aria-label="'+title+'"></progress>';
    if(artIndex[icon]===0) addPip(card.querySelector('.toy'),'logo');
    grid.append(card);
  }
  content.append(grid);
}
for(const tab of document.querySelectorAll('nav button[data-page]')) tab.onclick=()=>{
  search='';
  expanded=-1;
  showPage(tab.dataset.page);
};
for(const tab of document.querySelectorAll('nav button[data-lernwelt]')) tab.onclick=()=>window.LernBridge?.openLernwelt();
let game,round,position,points,spoken,firstTry;
const modes={
  book:'Auswählen',pencil:'Eingeben',listen:'Zuhören',mic:'Sprechen',
  tiles:'Einsetzen',star:'Merken',judge:'Stimmt das?',mix:'Bunte Runde'
};
const rotation=['book','pencil','listen','judge','tiles','star','mix'];
function modeAt(step){
  if(step===3) return 'mic';
  return rotation[(step>3?step-1:step)%rotation.length];
}
let lessonMode='book';
function exerciseAt(i){
  return lessonMode==='mix'?rotation[i%(rotation.length-1)]:lessonMode;
}
function canListen(){
  return !!window.speechSynthesis && (!window.LernBridge || window.LernBridge.speechAllowed());
}
let endRecording=null;
function stopAudio() {
  window.speechSynthesis?.cancel();
  endRecording?.();
  endRecording=null;
}
function speakText(text,lang='de-DE') {
  if(!canListen()) return;
  speechSynthesis.cancel();
  const utterance=new SpeechSynthesisUtterance(text);
  utterance.lang=lang;
  utterance.rate=.82;
  speechSynthesis.speak(utterance);
}
function speakingControls() {
  const controls=$('#module');
  const status=document.createElement('small');
  const recorderButton=button('Aufnehmen',record);
  const player=document.createElement('audio');
  player.controls=true;
  player.hidden=true;
  let stream,recorder,timer,clip,closed=false;
  function release() {
    clearTimeout(timer);
    if(recorder?.state==='recording') recorder.stop();
    stream?.getTracks().forEach(track=>track.stop());
  }
  function forget() {
    player.pause();
    player.removeAttribute('src');
    player.hidden=true;
    if(clip) URL.revokeObjectURL(clip);
    clip=null;
  }
  endRecording=()=>{
    closed=true;
    release();
    forget();
  };
  async function record() {
    if(recorder?.state==='recording') {
      recorderButton.disabled=true;
      release();
      return;
    }
    recorderButton.disabled=true;
    window.speechSynthesis?.cancel();
    forget();
    try {
      stream=await navigator.mediaDevices.getUserMedia({audio:true});
      if(closed) return release();
      const chunks=[];
      recorder=new MediaRecorder(stream);
      recorder.ondataavailable=event=>chunks.push(event.data);
      recorder.onstop=()=>{
        if(closed) return;
        clip=URL.createObjectURL(new Blob(chunks,{type:recorder.mimeType}));
        player.src=clip;
        player.hidden=false;
        recorderButton.textContent='Noch einmal aufnehmen';
        recorderButton.disabled=false;
        status.textContent='Hör dir deine Stimme an und wähle die Antwort.';
      };
      recorder.start();
      recorderButton.textContent='Stopp';
      recorderButton.disabled=false;
      status.textContent='Sprich jetzt. Nach 6 Sekunden stoppt die Aufnahme.';
      timer=setTimeout(release,6000);
    } catch {
      release();
      recorderButton.hidden=true;
      status.textContent='Sprich laut vor und wähle dann die Antwort.';
    }
  }
  recorderButton.hidden=!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
  status.textContent=recorderButton.hidden?'Sprich laut vor und wähle die Antwort.':'Sag die Antwort laut und tippe sie an. Die Aufnahme ist freiwillig.';
  controls.append(recorderButton,player,status);
}
window.addEventListener('pagehide',stopAudio);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) stopAudio();
});
function textAnswer(current,tiles) {
  const controls=$('#module');
  const form=document.createElement('form');
  const input=document.createElement('input');
  input.placeholder=tiles?'Wähle die passende Antwort':'Deine Antwort';
  input.setAttribute('aria-label','Deine Antwort');
  input.autocomplete='off';
  input.spellcheck=false;
  input.autocapitalize='off';
  input.maxLength=120;
  input.readOnly=tiles;
  if(/^\d+$/.test(String(current.answer))) input.inputMode='numeric';
  const submit=button('Prüfen',null,'primary');
  submit.type='submit';
  submit.disabled=true;
  input.oninput=()=>{submit.disabled=!input.value.trim();};
  form.append(input);
  const expected=String(current.answer);
  if(tiles) {
    const bank=document.createElement('div');
    bank.className='wordBank';
    for(const option of current.options) {
      const key=button(String(option),()=>{
        input.value=String(option);
        for(const choice of bank.children) choice.setAttribute('aria-pressed',String(choice===key));
        input.oninput();
      });
      key.type='button';
      key.setAttribute('aria-pressed','false');
      bank.append(key);
    }
    form.append(bank);
  }
  form.onsubmit=event=>{
    event.preventDefault();
    if(!input.value.trim()||submit.disabled) return;
    const matches=current.id===20?input.value.trim()===expected:searchKey(input.value)===searchKey(expected);
    input.readOnly=true;
    input.className=matches?'right':'wrong';
    checkPathAnswer(current,submit,matches?current.answer:null);
    for(const key of form.querySelectorAll('button')) key.disabled=true;
  };
  form.append(submit);
  controls.append(form);
}

function adaptTask(item,id,kind){
  if(kind==='tiles'){
    if(id===67) return games[66][2]();
    if(id===2) return task('Welches Wort passt in die Lücke?',item.prompt,item.spoken,words.map(pair=>pair[1]),item.spoken);
    if(id===1) return task('Welches Wort passt zum Bild?',item.prompt,item.spoken,words.map(pair=>pair[1]),item.spoken,'picture');
    if(id===22) return task('Welches Wort endet auf …',item.answer,item.prompt,words.map(pair=>pair[1]).filter(word=>word.at(-1)!==item.answer));
    if([18,19,20].includes(id)){
      const [picture,word]=pick(words);
      return task('Welches Wort beginnt mit '+word[0]+'?',picture,word,words.map(pair=>pair[1]).filter(other=>other[0]!==word[0]),word,'picture');
    }
  }
  if((kind==='pencil'||kind==='tiles') && [28,33].includes(id)){
    const names={'>':'grösser als','<':'kleiner als','=':'gleich','+':'plus','−':'minus'};
    return task('Welches Wort passt an die Stelle von „?“',item.prompt,names[item.answer],item.options.map(v=>names[v]));
  }
  if(kind==='pencil'&&id===67) return games[66][2]();
  return item;
}
function showModule(current,kind){
  const controls=$('#module');
  const prompt=$('#prompt');
  const picture=value=>/\p{Extended_Pictographic}/u.test(String(value));
  const needsOptions=[26,27,29].includes(current.id);
  if(kind==='pencil'||kind==='tiles'){
    if(needsOptions) prompt.textContent=current.options.join('   ·   ');
    textAnswer(current,kind==='tiles'||picture(current.answer));
    return;
  }
  if(kind==='judge'){
    const suggestion=current.options[0];
    const valid=suggestion===current.answer;
    const claim=document.createElement('strong');
    claim.className='claim';
    claim.textContent='Pips Antwort: '+suggestion;
    if(needsOptions) prompt.textContent=current.options.join('   ·   ');
    spoken+='. '+claim.textContent+'. Stimmt das?';
    controls.append(claim);
    for(const [i,label] of ['Stimmt','Stimmt nicht'].entries()){
      const key=button(label,()=>{
        const correct=valid===(i===0);
        for(const b of controls.querySelectorAll('button')) if(b!==key) b.disabled=true;
        checkPathAnswer(current,key,correct?current.answer:null);
        key.disabled=true;
        key.className=correct?'right':'wrong';
      });
      controls.append(key);
    }
    return;
  }
  if(kind==='mic') speakingControls();
  if(kind==='listen'){
    const readAnswer=!picture(current.answer);
    const phrase=String(readAnswer?current.answer:current.spoken||current.prompt);
    if(phrase.trim() && !picture(phrase)){
      const lang=readAnswer && current.id>=48 && current.id<=53?'en-US':'de-DE';
      const message=readAnswer?'Welche Antwort hörst du?':current.question;
      $('#question').textContent=$('#question').textContent.replace(current.question,message);
      spoken=message+' '+phrase;
      prompt.className=phrase.length>12?'long':'';
      prompt.textContent=phrase;
      if(canListen()){
        prompt.hidden=true;
        const reveal=button('Text zeigen',()=>{prompt.hidden=false;reveal.hidden=true});
        controls.append(button('▶ Anhören',()=>speakText(phrase,lang),'primary'),reveal);
      }else{
        $('#question').textContent='Finde die passende Antwort zum Text.';
      }
    }
  }
  offer(current);
}

function start(index,station=null,step=null) {
  if(station) {
    station=stations().find(item=>item.key===station.key && item.id===index);
    if(!station?.open) return;
    const cleared=clearedCount(station);
    step=step??Math.min(cleared,trails[station.leg].size-1);
    if(!Number.isInteger(step)||step<0||step>cleared||step>=trails[station.leg].size) return;
    selectedKey=station.key;
  }
  lessonMode=station?modeAt(step):'book';
  activeStop=station;
  if(!$('#home').hidden) scrollPosition=window.scrollY;
  game=index;
  $('#home').hidden=true;
  $('#play').hidden=false;
  $('#options').hidden=index===-2 || (page==='start' && index>=0);
  $('#table').hidden=!(index>=8 && index<=11);
  $('#range').hidden=!(index===6 || index===7 || index>=24 && index<=35);
  limit=station?[10,20,50][station.leg]:$('#range').hidden?20:Number($('#limit').value);
  const world=index>=0?worldOf(index):null;
  paint($('#panel'),world?.[2]??0);
  $('#name').textContent=index===-2?'Knifflige Aufgaben':index===-1?'Mischrunde':games[index][1];
  const size=station?roundSize:Number($('#length').value);
  const pool=station?world[3].filter(id=>id!==index):ids;
  if(station) $('#name').textContent=modes[lessonMode]+' · '+games[index][1];
  const onPath=station && step===clearedCount(station);
  const saved=onPath && progress.climbs[station.key];
  attempt=saved?.attempt??null;
  round=[];
  let order=[];
  if(attempt) round=attempt.round;
  else if(index===-2) round=shuffle(progress.errors);
  else for(let i=0;i<size;i++) {
    if(!order.length) order=shuffle(pool);
    const review=station && ((lessonMode==='mix'&&i%2===1) || (station.leg===0 && step>0 && i%4===3) || (station.leg===1 && i%3===2) || (station.leg===2 && i%2===1));
    const id=index<0 || review?order.pop():index;
    const generate=()=>adaptTask(games[id][2](),id,exerciseAt(i));
    let current=generate();
    for(let retry=0;retry<24 && round.some(old=>old.id===id && old.prompt===current.prompt && old.answer===current.answer);retry++) current=generate();
    round.push({...current,id});
  }
  if(station && !attempt) {
    attempt={
      round,
      results:Array(roundSize).fill(null),
      pending:round.map((_,i)=>i)
    };
    if(onPath) {
      // Bereits freigeschaltete Schritte aus der alten Version bleiben erhalten.
      progress.climbs[station.key]={cleared:step,points:saved?.points??0,attempt};
      save();
    }
  }
  position=attempt?attempt.pending[0]:0;
  points=attempt?attempt.results.filter(Boolean).length:0;
  show();
  window.scrollTo(0,0);
}
function menu() {
  showPage(page,page!=='start');
}
function markRound(id,score,length) {
  progress.rounds++;
  if(score===length) progress.perfect++;
  if(id<0) return;
  if(!progress.played.includes(id)) progress.played.push(id);
  progress.best[id]=Math.max(progress.best[id]||0,Math.round(score*100/length));
}
function completeStep() {
  const state=progress.climbs[activeStop.key];
  if(!state || state.attempt!==attempt || activeStop.passed) return false;
  state.cleared++;
  progress.coins+=2;
  state.points+=points;
  delete state.attempt;
  const size=trails[activeStop.leg].size;
  if(state.cleared===size) {
    progress.trails.push(activeStop.key);
    markRound(activeStop.leg===0?game:-1,state.points,size*roundSize);
    delete progress.climbs[activeStop.key];
    activeStop.passed=true;
  }
  return true;
}
function stepResult(advanced,lastCorrection) {
  const actions=$('#actions');
  const feedback=$('#pipFeedback');
  const finished=advanced && activeStop.passed;
  const next=stations().find(stop=>!stop.passed);
  const title=finished?(next?'Lektion geschafft!':'Welt geschafft!'):'Runde geschafft!';
  $('#question').textContent=title;
  $('#choices').replaceChildren();
  $('#prompt').className='';
  $('#prompt').innerHTML=toy(finished?4:5);
  feedback.textContent=points+' von '+roundSize+' richtig';
  if(lastCorrection) {
    const correction=document.createElement('p');
    correction.textContent=lastCorrection;
    feedback.append(correction);
  }
  const summary=document.createElement('p');
  if(finished && activeStop.index===worlds[chapter][3].length-1) {
    const trophy=document.createElement('div');
    trophy.className='earnedFlag';
    trophy.append(flags(stations()),'Gipfelfahne für „'+trails[activeStop.leg].name+'“!');
    feedback.append(trophy);
  }
  if(!advanced) summary.textContent='Gut wiederholt!';
  else if(finished) summary.textContent=next?'Neu: '+games[next.id][1]:'Alle Lektionen dieser Welt sind geschafft.';
  else summary.textContent='Schritt '+(clearedCount(activeStop)+1)+' ist frei!';
  if(advanced) summary.textContent+=' +2 Münzen';
  feedback.append(summary);
  spoken=title+' '+feedback.innerText;
  actions.append(button('Zum Pfad',menu,'primary'));
  actions.append(button('Spielhalle · '+progress.coins+' Münzen',()=>showPage('arcade')));
  if(finished && next) {
    actions.append(button('Nächste Lektion',()=>{selectedKey=next.key;showPage('start')}));
  }
  if(finished && !next) actions.append(button('Meine Sammlung',()=>showPage('awards')));
}
function showScore() {
  $('#score').hidden=!attempt;
  if(!attempt) return;
  $('#score').textContent=points+' / '+roundSize+' richtig · Ziel: '+passMark;
  const dots=$('#dots').children;
  attempt.results.forEach((result,i)=>{
    dots[i].className=result===true?'filled':result===false?'miss':'';
  });
}
function checkPathAnswer(current,choice,option) {
  if(choice.disabled || position!==attempt.pending[0]) return;
  stopAudio();
  $('#prompt').hidden=false;
  if(['mic','listen'].includes(exerciseAt(position))) $('#module').replaceChildren();
  const right=option===current.answer;
  const retry=attempt.results[position]===false;
  const same=item=>item.id===current.id && item.prompt===current.prompt && item.answer===current.answer;
  for(const item of $('#choices').children) {
    item.disabled=true;
    if(item.textContent===String(current.answer)) item.className='right';
  }
  // Jede Aufgabe hat einen festen Platz in der Runde. Fehler wandern ans Ende.
  attempt.pending.shift();
  attempt.results[position]=right;
  if(right) {
    points++;
    if(!retry) progress.stars++;
    progress.errors=progress.errors.filter(item=>!same(item));
    updateDay();
    progress.daily++;
  } else {
    choice.className='wrong';
    attempt.pending.push(position);
    if(!progress.errors.some(same)) progress.errors=[current,...progress.errors].slice(0,20);
  }
  showScore();
  const allAnswered=!attempt.results.includes(null);
  if(allAnswered && points>=passMark) {
    $('#module').replaceChildren();
    const advanced=completeStep();
    save();
    stepResult(advanced,right?'':'Bei der letzten Aufgabe war „'+current.answer+'“ richtig.');
  } else {
    save();
    let message=right?(retry?'Jetzt stimmt es!':'Richtig!'):'Richtig ist „'+current.answer+'“.';
    if(allAnswered) {
      const missing=passMark-points;
      message+=missing===1?' Noch eine richtige Antwort.':' Noch '+missing+' richtige Antworten.';
    } else if(!right) message+=' '+hintFor(current);
    $('#pipFeedback').textContent=message;
    $('#actions').append(button(allAnswered?'Fehler üben →':'Weiter →',()=>{
      position=attempt.pending[0];
      show();
      window.scrollTo(0,0);
    },'primary'));
  }
  const action=$('#actions button');
  action.focus({preventScroll:true});
  action.scrollIntoView({block:'nearest'});
}
function finish() {
  markRound(game,points,round.length);
  save();
  $('#question').textContent='Geschafft! Alle '+round.length+' Aufgaben gelöst.';
  $('#prompt').innerHTML=toy(4);
  spoken=$('#question').textContent+' Du hast '+points+' Sterne gesammelt.';
  $('#pipFeedback').textContent=points+' von '+round.length+' Sternen beim ersten Versuch';
  if(game!==-2) $('#actions').append(button('Nochmal spielen',()=>start(game),'primary'));
  if(progress.errors.length) $('#actions').append(button('Kniffliges üben',()=>start(-2)));
  $('#actions').append(button('Zurück',menu));
}
function show() {
  stopAudio();
  $('#module').replaceChildren();
  $('#prompt').hidden=false;
  const kind=exerciseAt(position);
  const current=round[position];
  $('#dots').replaceChildren();
  for(let i=0;i<round.length;i++) {
    const dot=document.createElement('i');
    if(!attempt && i<position) dot.className='filled';
    $('#dots').append(dot);
  }
  showScore();
  $('#choices').replaceChildren();
  $('#actions').replaceChildren();
  $('#pipFeedback').textContent='';
  $('#prompt').className='';
  $('#name').focus({preventScroll:true});
  if(!current) return finish();
  firstTry=true;
  const prefix=attempt?.results[position]===false?'Wiederholung':(position+1)+' / '+round.length;
  $('#question').textContent=prefix+' · '+current.question;
  $('#prompt').className=String(current.prompt).length>13?'long':current.style;
  if(current.style==='count') {
    $('#prompt').replaceChildren();
    for(let i=0;i<current.prompt;i++) {
      const fruit=document.createElement('span');
      fruit.textContent='🍓';
      $('#prompt').append(fruit);
    }
  } else $('#prompt').textContent=current.prompt;
  spoken=current.question+' '+current.spoken;
  if(current.style==='memory'||kind==='star') {
    $('#module').textContent='Merke dir die Aufgabe. Gleich wird sie verdeckt.';
    $('#actions').append(button('Ich bin bereit!',()=>{
      $('#prompt').textContent='❓';
      $('#module').replaceChildren();
      if(current.style==='memory') $('#question').textContent='Welches Bild war dabei?';
      spoken=$('#question').textContent;
      $('#actions').replaceChildren();
      offer(current);
    },'primary'));
  } else showModule(current,kind);
}
function offer(current) {
  const compact=current.options.every(option=>String(option).length<=3);
  $('#choices').classList.toggle('compact',compact);
  $('#choices').style.setProperty('--columns',current.options.length);
  spoken+='. Zur Auswahl stehen '+current.options.join(', ');
  for(const option of current.options) {
    const choice=button(option,()=>check(current,choice,option));
    $('#choices').append(choice);
  }
}
function hintFor(current) {
  const numbers=String(current.prompt).match(/\d+/g)?.map(Number);
  switch(current.id) {
    case 4: return 'Zähle von links nach rechts. Eine volle Reihe hat fünf Beeren.';
    case 6: return 'Starte bei '+numbers[0]+' und zähle '+numbers[1]+' weiter.';
    case 7: return 'Starte bei '+numbers[0]+' und zähle '+numbers[1]+' zurück.';
    case 8: return 'Zähle '+numbers[0]+' Mal die '+numbers[1]+' dazu.';
    case 9: return 'Zähle in '+numbers[0]+'er-Schritten bis '+numbers[1]+'. Wie viele Schritte brauchst du?';
    case 10: return 'Verteile '+numbers[0]+' Dinge auf '+numbers[1]+' gleich grosse Gruppen.';
    case 11: return 'Schau auf den Abstand zwischen den ersten zwei Zahlen.';
    case 3: return 'Sprich beide Wörter laut. Klingen die Enden gleich?';
    case 1: return 'Sprich das Wort langsam. Was hörst du ganz am Anfang?';
    case 2: return 'Lies die Buchstaben vor und nach der Lücke.';
    case 24: return 'Zähle von der gezeigten Zahl einen Schritt rückwärts.';
    case 25: return 'Zähle von der gezeigten Zahl einen Schritt vorwärts.';
    case 26: return 'Welche Zahl liegt auf dem Zahlenstrahl am weitesten rechts?';
    case 27: return 'Welche Zahl liegt auf dem Zahlenstrahl am weitesten links?';
    case 28: return 'Die offene Seite zeigt zur grösseren Zahl. Sind beide gleich, nimm das Gleichheitszeichen.';
    case 29: return 'Welche Zahl lässt sich ohne Rest in Zweiergruppen aufteilen?';
    case 30: return 'Zähle die Zahl zu sich selbst dazu.';
    case 31: return 'Teile die Zahl in zwei gleich grosse Gruppen.';
    case 32: return 'Zähle von der ersten Zahl bis zur Zielzahl. Wie viele Schritte brauchst du?';
    case 34: return 'Zähle beide Preise zusammen.';
    case 35: return 'Ziehe die weggeflogenen Ballons von der Anfangszahl ab.';
    default: return 'Probier es noch einmal. Du schaffst das!';
  }
}
function check(current,choice,option) {
  if(attempt) return checkPathAnswer(current,choice,option);
  const same=item=>item.id===current.id && item.prompt===current.prompt && item.answer===current.answer;
  if(option!==current.answer) {
    choice.className='wrong';
    choice.disabled=true;
    firstTry=false;
    if(!progress.errors.some(same)) progress.errors=[current,...progress.errors].slice(0,20);
    save();
    $('#pipFeedback').textContent=hintFor(current);
    return;
  }
  choice.className='right';
  for(const item of $('#choices').children) item.disabled=true;
  if(firstTry) {
    points++;
    progress.stars++;
    progress.errors=progress.errors.filter(item=>!same(item));
  }
  updateDay();
  progress.daily++;
  save();
  $('#pipFeedback').innerHTML=firstTry?toy(5)+'Richtig! Ein Stern für dich.':'Richtig! Gut weitergemacht.';
  const next=button(position===round.length-1?'Ergebnis ansehen':'Weiter →',()=>{
    position++;
    show();
    window.scrollTo(0,0);
  },'primary');
  $('#actions').append(next);
  next.focus({preventScroll:true});
  next.scrollIntoView({block:'nearest'});
}
$('#back').onclick=menu;

for(const select of document.querySelectorAll('#options select')) select.onchange=()=>start(game);
$('#read').hidden=!window.speechSynthesis || (window.LernBridge && !window.LernBridge.speechAllowed());
$('#read').onclick=()=>{
  if(window.LernBridge && !window.LernBridge.speechAllowed()) return;
  speechSynthesis.cancel();
  const speech=new SpeechSynthesisUtterance(spoken);
  speech.lang='de-DE';
  speech.rate=.85;
  speechSynthesis.speak(speech);
};
addPip($('#basket'),'wave');
if($('.logo')) addPip($('.logo'),'logo');
function resetTransient(){
  selectedKey=null; activeStop=null; attempt=null; search=''; expanded=-1; scrollPosition=0;
  try { closeCatch?.(); } catch(e) { /* ignore */ }
  stopAudio();
}
function refreshSpeech(){
  const allowed=!(window.LernBridge && !window.LernBridge.speechAllowed());
  $('#read').hidden=!window.speechSynthesis || !allowed;
  if(!allowed) stopAudio();
}
window.PipWorld={
  activate(childId){
    const bridge=window.LernBridge;
    progress=cleanProgress(bridge&&bridge.loadPip?bridge.loadPip(childId):readProgress());
    if(bridge){ progress.stars=bridge.getStars(); progress.daily=bridge.getDaily(); }
    updateDay();
    chapter=progress.chapter;
    resetTransient();
    page='worlds';
    showPage('worlds');
    refreshSpeech();
  },
  show(){
    const bridge=window.LernBridge;
    if(bridge){ progress.stars=bridge.getStars(); progress.daily=bridge.getDaily(); }
    const target=(page==='play'||page==='catcher')?'worlds':page;
    showPage(target,true);
    refreshSpeech();
  },
  pause(){
    try { closeCatch?.(); } catch(e) { /* ignore */ }
    stopAudio();
  },
  refreshSpeech,
  currentPage(){ return page; }
};
refreshSpeech();
