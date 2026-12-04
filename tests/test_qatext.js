// QA text pass (3 Dec 2026): lines a Polish player saw in English, half-translated or with a broken placeholder on the
// released build, plus the world rename: no Skyrim person or place name left in the game's text.
//   node tests/test_qatext.js  -> "qatext ok (N checks)"
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
let n = 0, fails = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log("FAIL " + m); } };
function load(lang) {
  const c = { console: { log() {}, warn() {}, error() {} }, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Uint8ClampedArray, Int32Array, Uint16Array, Int16Array, Uint32Array,
    Object, Array, Set, Map, WeakMap, WeakSet, Proxy, Reflect, Number, String, RegExp, Symbol, Promise, Error, TypeError, process, structuredClone,
    performance: { now: () => 0 }, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0, navigator: { language: lang, languages: [lang] } };
  c.localStorage = { getItem: (k) => (k === "rotn_prefs" ? JSON.stringify({ lang }) : null), setItem() {}, removeItem() {} };
  c.NC2_FORCE = true; c.window = c; c.globalThis = c; vm.createContext(c);
  for (const f of fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)))
    if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^(const|let) (\w+) =/gm, "var $2 =").replace(/^class (\w+)/gm, "var $1 = class $1"), c, { filename: f }); } catch (e) { /* page-only module */ } }
  try { c.I18N.add(null, c.I18N_SWEEP3_FIX); } catch (e) { /* fine */ }
  return c;
}
const c = load("pl"), I = c.I18N, R = c.WORLDNAMES;
const pl = (en) => R.rn(I.tr(en) ?? en, "pl");   // what the screen shows: Polish, then our own names
// English, broken placeholders and half-translated lines that were on screen
const WANT = {
  "Reward: 25 gold, Potion of Health": "Nagroda: 25 złota, Mikstura zdrowia",
  "+25 gold; your side gets war points in The Pale.": /^\+25 złota; twoja strona zdobywa punkty wojenne/,
  "needs One-Handed 80 and Bladesman or Bone Breaker or Hack and Slash": "wymaga: Broń jednoręczna 80 i Szermierz lub Łamacz kości lub Siekanina",
  "Zoom the stars": "Przybliżanie gwiazd", "Show the whole tree": "Pokaż całe drzewko", "Zoom in": "Przybliż", "Zoom out": "Oddal",
  "Dragons over The Pale · in 3 days": /^Smoki nad: \S.* · za 3 dni$/,
  "2/3 dragons down": "Strącone smoki: 2/3",
  "Follower · from Whiterun": "Towarzysz · z Kornhaldu",
  "Dragons over Whiterun": "Smoki nad Kornhaldem",
  "Hide Armor ✓": "Futrzana zbroja ✓",
  "Steel Mace of Sundering": "Stalowy buzdygan skruszenia",
  "Wearing Hide Armor (20 armor). Tap one to put it on.": "Masz na sobie: Futrzana zbroja (20 pancerza). Stuknij, żeby założyć.",
  "Hunting grounds": "Tereny łowieckie",
};
for (const [en, want] of Object.entries(WANT)) { const got = pl(en); ok(want instanceof RegExp ? want.test(got) : got === want, `${en} → ${got} (want ${want})`); }
ok(!/\{g\}/.test(I.tr("You beat Bob in the Arena and took your 30 gold. Rating 5.") || ""), "{g} left unfilled in a story line");
// the rumour counter no longer shares s.rw.seen with rewards.js ("Rumours heard: [object Object]")
const rsrc = fs.readFileSync(W + "rumours.js", "utf8");
ok(!/r\.seen\+\+|Rumours heard: \$\{r\.seen\}/.test(rsrc), "rumours.js counts in r.seen (clashes with rewards.js)");
// the objective banner translates the whole line before cutting it short
ok(/I18N\.tr\(String\(text\)\)[\s\S]{0,200}short\(text\)/.test(fs.readFileSync(W + "hud2.js", "utf8")), "hud2.js objFlash cuts the English line before translating");
// cooking lists: no English ingredient names in Polish
ok(/szt\. dowolnej ryby/.test(fs.readFileSync(W + "craftqol.js", "utf8")), "craftqol.js: 'any fish' has no Polish");
// Skyrim people and places that the rename table missed (seen on screen in the released game)
const OLD = ["Skulvar", "Annekke", "Crag-Jumper", "Elda Early-Dawn", "Galmar", "Stone-Fist", "Rikke", "Karliah", "Gallus", "Jurgen Windcaller", "Sinding",
  "Battle-Born", "Black-Briar", "Silver-Blood", "Shatter-Shield", "Gray-Mane", "Whitemane", "Brunwulf", "Sleeping Giant", "Honningbrew", "Pelagius", "Mistveil",
  "Palace of the Kings", "Arnbjorn", "Babette", "Vekel", "Vipir", "Enthir", "Urzoga", "Yamarz", "Borri", "Talvas", "Gjalund", "Erikur", "Thonar", "Torbjorn", "Verner",
  "Brina Merilis", "Sergius Turrianus", "Dalia Pure-Spring", "Gestor", "Neloren", "Marence", "Oengul", "War-Anvil", "Sadri", "Zaria", "Retching", "Arvak"];
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const rx = new RegExp(`(?<![\\p{L}])(${OLD.map(esc).join("|")})(?![\\p{L}])`, "u");
const ce = load("en");
const left = {};
for (const f of fs.readdirSync(W)) {
  if (!/\.js$/.test(f) || /^(i18n|worldnames|patchnotes|names2)/i.test(f)) continue;
  const s = fs.readFileSync(W + f, "utf8");
  for (const m of s.matchAll(/"((?:[^"\\\n]|\\.){3,400})"|`((?:[^`\\]|\\.){3,400})`/g)) {
    const t = m[1] ?? m[2];
    for (const [lang, ctx] of [["en", ce], ["pl", c]]) { const r = ctx.WORLDNAMES.rn(t, lang); const h = r.match(rx); if (h) { left[h[1]] = left[h[1]] || `${f} (${lang}): ${r.slice(0, 90)}`; } }
  }
}
for (const [k, v] of Object.entries(left)) ok(false, `old name "${k}" left: ${v}`);
n += OLD.length;

// ---- round 2 (3 Dec 2026): Skyrim nicknames, word-for-word Polish nicknames, lower-case daedra, captions, phone wrap
const OLD2 = ["Gormlaith", "Felldir", "Hakon One-Eye", "Kesh", "Dravynea", "Scouts-Many-Marshes", "Wuunferth", "Lisette", "Nilsine", "Leigelf", "Olfina",
  "Alfhild", "Vittoria", "Brenuin", "Jouane", "Reldith", "Lemkil", "Talsgar", "Lurbuk", "Lleril", "Morvayn", "Ravencrone", "Honey-Hand", "the Huntress", "the Unbroken",
  "the Lioness", "the Fair", "the Greater", "the Fleet", "the Builder", "Vekel the Man"];
const rx2 = new RegExp(`(?<![\\p{L}])(${OLD2.map(esc).join("|")})(?![\\p{L}])`, "u");
// the Polish text had translated Skyrim's nicknames word for word: a Polish player still knew who they were
const PLNICK = /(?<![\p{L}])(Srebrnokrwi\p{Ll}*|Wojenn\p{Ll}* Kowad\p{Ll}*|Szar\p{Ll}* Grzyw\p{Ll}*|Szarogrzyw\p{Ll}*|Białogrzyw\p{Ll}*|Kamienn\p{Ll}* Pięś\p{Ll}*|Zrodzon\p{Ll}* w (?:Boju|Bitwie)|Czarn\p{Ll}* Wrzo\p{Ll}*|Wolnozim\p{Ll}*|Ognist\p{Ll}* Brod\p{Ll}*|Niebiańsk\p{Ll}* Kuźn\p{Ll}*|Krzywoprzysi\p{Ll}*|Srebrn\p{Ll}* Dło\p{Ll}*|(?:Ylva|Aela) Łowczyni|(?:Unnbjorg|Uthgerd) Niezłomn\p{Ll}*|(?:Ragna|Mjoll) Lwic\p{Ll}*|(?:Svanhild|Elisif) Piękn\p{Ll}*|(?:Hallvard|Balgruuf) Wielki|(?:Vigge|Vipir) Chyż\p{Ll}*|(?:Veikko|Vekel) Człowiek|Kolegium(?! Bardów))(?![\p{L}])/u;
const left2 = {};
for (const f of fs.readdirSync(W)) {
  if (!/\.js$/.test(f) || /^(worldnames|patchnotes|names2|testsamples)/i.test(f)) continue;
  const s = fs.readFileSync(W + f, "utf8"), i18n = /^i18n/.test(f);
  for (const m of s.matchAll(/"((?:[^"\\\n]|\\.){3,600})"|`((?:[^`\\]|\\.){3,600})`/g)) {
    const t = m[1] ?? m[2];
    if (!i18n) { const r = ce.WORLDNAMES.rn(t, "en"), h = r.match(rx2); if (h && !/[ąćęłńóśźż]/.test(t)) left2[h[1]] = left2[h[1]] || `${f} (en): ${r.slice(0, 90)}`; }
    if (/[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/.test(t) && f !== "i18n_patchnotes_pl.js" && f !== "nc_side_haafingar.js") { const r = c.WORLDNAMES.rn(t, "pl"), h = r.match(PLNICK); if (h) left2[h[1]] = left2[h[1]] || `${f} (pl): ${r.slice(0, 90)}`; }
  }
}
for (const [k, v] of Object.entries(left2)) ok(false, `old name "${k}" left: ${v}`);
n += OLD2.length;
ok(ce.WORLDNAMES.rn("Kill three daedra.", "en") === "Kill three abyssals.", "lower-case daedra renamed in English");
ok(c.WORLDNAMES.rn("Zabij trzy daedry.", "pl") === "Zabij trzy bezdeńce.", "lower-case daedry renamed in Polish");
ok(c.WORLDNAMES.rn("Gudmar Kamienna Pięść", "pl") === "Gudmar Skalna Dłoń" && c.WORLDNAMES.rn("Skarbiec Srebrnokrwistych", "pl") === "Skarbiec Miedzianych", "Polish nicknames get our own Polish names");
ok(!/Thorns|Last Ward|Executioner/.test(I.tr("Thorns, Last Ward, Fortune, Mana Shield, Swiftness, Executioner, Huntsman and Ambusher enchantments are 25% stronger.") || ""), "perk: enchantment names in Polish");
// captions that appear a word at a time get our own names on the whole line first (a two-word name can't be renamed in halves)
ok(/RN\(typeof l === "string"/.test(fs.readFileSync(W + "scenes.js", "utf8")), "scenes.js renames a caption line before splitting it into words");
ok(/RNL\(T\(l\)\)/.test(fs.readFileSync(W + "intro.js", "utf8")), "intro.js renames a caption line before splitting it into words");
// phones: news lines, quest cards and NPC lines wrap; tab strips break onto two rows
const css = fs.readFileSync(W + "index.html", "utf8"), q2 = css.slice(css.indexOf("[qatext2]"));
ok(css.includes("[qatext2]") && css.indexOf("[qatext2]") > css.indexOf("<style>", css.indexOf("</style>")), "qatext2 CSS in the second style block");
for (const sel of [".gev-t b", ".wev-t .sub", "#tkadd .tka-t b", ".au-in .npct q", ".cgtabs", ".mn-sub", ".au-sibs", ".chips.hstabs", ".jnav"]) ok(q2.includes(sel), "qatext2 CSS covers " + sel);

// ---- round 3 (3 Dec 2026): a line-by-line read of the new campaign in Polish
// hand-written Polish in the story named places its own way: every one now matches our names (NAMES2.md)
const RN = (t) => c.WORLDNAMES.rn(t, "pl");
const SAME = { "W Pijanym Myśliwym pije.": "W Pijanym Jeleniu pije.", "Idź do Gospody pod Chorągwią.": "Idź do Gospody pod Malowaną Klaczą.",
  "Jest w drodze do Smoczego Mostu.": "Jest w drodze do Starego Łuku.", "Schody w Rifcie.": "Schody w Bursztynowej Dolinie.",
  "Przebij się do Pałacu Królów.": "Przebij się do Sali Koron.", "W Wąskim Gardle.": "W Pękniętym Kuflu.", "Stado morsów.": "Stado kłofok.",
  "Falmerska wieszczka.": "Mroczniacka wieszczka.", "Argoniańska najemniczka.": "Bagniańska najemniczka.", "Wróć do Cicera.": "Wróć do Pellina.",
  "Przynieś księgę do Arcanaeum.": "Przynieś księgę do Skarbca Wiedzy.", "Wyklęty z sercem z ciernia.": "Bezprzysiężny z sercem z ciernia.",
  "Pewien wyklęty kapłan.": "Pewien wyklęty kapłan.", "„Tak.” Cała ta biel drży.": "„Tak.” Cała ta biel drży." };
for (const [pl0, want] of Object.entries(SAME)) ok(RN(pl0) === want, `rename: ${pl0} → ${RN(pl0)} (want ${want})`);
ok(ce.WORLDNAMES.rn("My sisters rot in Cidhna Mine. An X by Lake Honrich.", "en") === "My sisters rot in Gaolstone Mine. An X by Lake Hollmere.", "Cidhna Mine and Lake Honrich renamed");
const NCOLD = /Szczurz\p{Ll}+ Nor\p{Ll}+|Szczurowisk|Smocz\p{Ll}+ Mo[sś]\p{Ll}*|Rifeten|Roriksted|Ivarsted|Kami\p{Ll}+ Shora|Glenmoril|Pszczo\p{Ll}+ i (?:Żąd|Kol)|Blad\p{Ll}+ Rubie|Pijan\p{Ll}+ Myśliw|Kra[ńn]c[ae]?\b|Rimehaven|\bMoot\p{Ll}*|Wiedźmokruk|Shroud Hearth|Gwieździe Zarannej|Kotlin\p{Ll}+ (?:Złamanego|Rozbitego) Hełmu|Jaskini\p{Ll}* Wilczej Czaszki|Thirsk|[Ff]almersk/u;
const ncLeft = [];
for (const f of fs.readdirSync(W).filter((f) => /^(nc_|ncjobs)/.test(f))) {
  for (const m of fs.readFileSync(W + f, "utf8").matchAll(/"((?:[^"\\\n]|\\.){3,900})"/g)) {
    if (!/[ąćęłńóśźż„]/.test(m[1])) continue; const r = RN(m[1]), h = r.match(NCOLD); if (h) ncLeft.push(`${f}: "${h[0]}" in ${r.slice(0, 80)}`);
  }
}
for (const x of ncLeft.slice(0, 15)) ok(false, "old Polish place name left in the new campaign: " + x);
n++;
// the hero's sex: lines said TO a man keep the man's form ({m:…}); "żebyś rozpalił" becomes "rozpaliła" for a woman
I.setSex("f");
ok(I.fin("Torvar. {m:Miałeś} jeden rozkaz. Ty {g:sam|sama}.") === "Torvar. Miałeś jeden rozkaz. Ty sama.", "{m:} keeps a man's form for a woman hero");
ok(I.fin("Gunnhilda prosi, żebyś rozpalił palenisko. Chcę, żebyś mi pomógł.") === "Gunnhilda prosi, żebyś rozpaliła palenisko. Chcę, żebyś mi pomogła.", "żebyś + past tense turns feminine");
ok(I.fin("Znalazłeś?") === "Znalazłaś?", "plain -łeś still turns feminine");
I.setSex("m");
ok(I.fin("{m:Miałeś} i {g:sam|sama}, żebyś rozpalił") === "Miałeś i sam, żebyś rozpalił", "{m:} and żebyś unchanged for a man hero");
ok(/\{m:(?:Miałeś|zaśmiałeś|Uczyłeś)\}/.test(fs.readFileSync(W + "nc_act3.js", "utf8") + fs.readFileSync(W + "nc_act1.js", "utf8")), "story lines said to men are marked {m:}");
// Hollow foes, faction bosses and gear log lines no longer introduce themselves in English
for (const en of ["Someone you know steps out of the crowd, smiling a beat too late.", "A Warden in rusted plate turns from the door he's been pounding for twenty years. Half of him is grey, and that half is smiling.",
  "Mother of the Laughing Hounds", "you hear a howl", "The realms are still sealed. Finish the story first."]) ok(/[ąćęłńóśźż]|^[A-ZŻ][a-ząćęłńóśźż]+ [A-Z]/.test(I.tr(en) || "") && (I.tr(en) || en) !== en, "Polish for: " + en);
// story wording: holds are władztwa, the Moot is the Wiec, act II's title
const a2 = fs.readFileSync(W + "nc_act2.js", "utf8");
ok(a2.includes("Akt II: Głodne władztwa") && !/Głodne twierdze/.test(a2), "act II: Głodne władztwa");
ok(!/Twierdze są głodne/.test(fs.readFileSync(W + "nc_act1.js", "utf8")), "act I ending: władztwa, not twierdze");

// ---- round 4 (3 Dec 2026): the new mods read in Polish (districts, road tales, dungeons, careers, homes) + side/faction lines
const src4 = (f) => fs.readFileSync(W + f, "utf8");
// the mods' own Polish goes through I18N.fin, so a woman hero is spoken to as a woman
for (const f of ["towndistricts.js", "dyndun.js", "roadtales.js", "jobsmod.js", "homesmod.js"]) ok(/const FIN = /.test(src4(f)) && /PL\(\) \? FIN\(/.test(src4(f)), f + ": Polish lines go through I18N.fin");
I.setSex("f");
ok(I.fin("„Nigdy go nie {g:widziałem|widziałam}”. Czujesz się {g:silniejszy|silniejsza}.") === "„Nigdy go nie widziałam”. Czujesz się silniejsza.", "{g:} picks the woman's form");
ok(I.tr("Tired") === "Zmęczona" && I.tr("Ready to roll") === "Gotowa do przewrotu", "survival and dodge states for a woman hero: " + I.tr("Tired") + " / " + I.tr("Ready to roll"));
I.setSex("m");
ok(I.tr("Tired") === "Zmęczony" && I.tr("Ready to roll") === "Gotowy do przewrotu", "survival and dodge states for a man hero");
const rt = src4("roadtales_data.js");
for (const bad of ["„Nigdy go nie widziałem”", "„Już się zaciągnąłem gdzie indziej”", "Czujesz się silniejszy", "Odwabi go", "z szronu", "Wytargować uczciwą", "Myślisz życzenie", "z różańcem"]) ok(!rt.includes(bad), "road tales: " + bad);
// districts: titles in front of names are Polish, the NPC isn't always a man, the alleys aren't the Pale
const td = src4("towndistricts.js");
ok(/"Sister Ylva": "Siostra Ylva"/.test(td) && /"Gravekeeper Orm": "Grabarz Orm"/.test(td) && !/esc\(d\.npc\.name\)/.test(td), "districts: Polish titles in people's names");
ok(!/poszedł do domu|siostry tarczy|Domokrążczyni/.test(td), "districts: wording");
ok(R.rn("Światła na masztach i plusk wody o pale.", "pl") === "Światła na masztach i plusk wody o pale.", "Polish 'pale' (stakes) is not the Frostfells");
ok(R.rn("w Pale", "pl") !== "w Pale", "the old name Pale is still renamed");
// one name for the bards' school: the Hall of Voices (jobs mod) = the old Bards College
ok(ce.WORLDNAMES.rn("The Bards College", "en") === "The Hall of Voices" && R.rn("Wstąp do Kolegium Bardów.", "pl") === "Wstąp do Sali Głosów.", "Bards College → Hall of Voices");
// job tasks: no wrong plural after a number, titles with a colon
const jd = src4("jobsmod_data.js");
ok(!/\{n\} (skrzyń|zwierząt|trofeów)|Mistrz skald(?!\p{L})|Tytuł [A-ZŁ]|Spółdzielnia/u.test(jd + src4("i18n_jobsmod.js")), "jobs: plurals and titles");
// three perks that had no Polish
ok(I.tr("Ember Warmth") === "Ciepło Żaru" && I.tr("Hired Hand") === "Najemna ręka", "perk names in Polish");
ok(c.PERKDESC_PL && /^Twoje moce Żaru/.test(c.PERKDESC_PL["Your Ember powers heal and burn 15/30% more."] || ""), "perk description in Polish");
// the Smiler is the Uśmiechacz everywhere (the main story's word), and holds are władztwa
let sm = "";
for (const f of fs.readdirSync(W).filter((f) => /^nc_.*\.js$/.test(f))) { const t = src4(f); const h = t.match(/Uśmiechnięt(?:ego|ych|ym)(?! Kanclerz)(?=[\s.,!?”"])|\bholdzie\b/); if (h) sm += f + ": " + h[0] + " "; }
ok(!sm, "Smiler / hold wording: " + sm);
// test_polishsweep's two: a " · " piece inside a pattern, an icon in front of a dictionary line
ok(I.tr("Attack: 8 · familiar 14") === "Atak: 8 · chowaniec 14", "' · ' pieces inside '{plot}: {what}'");
ok(I.tr(" Something by the road") === " Coś przy drodze", "icon in front kept");
// QA 5: leftovers from playing in Polish
ok(pl("The Giant's Stomp did most of the damage (62%).") === "Najwięcej obrażeń zadał ruch „Tupnięcie” (Olbrzym): 62%.", "defeat line names the foe in Polish, no '(The Giant)': " + pl("The Giant's Stomp did most of the damage (62%)."));
ok(pl("The Giant was too strong this time.") === "Tym razem za silny przeciwnik: Olbrzym.", "defeat line without 'The'");
ok(pl("Set them to Down, Middle, Up") === "Ustaw je: w dół, w środek, w górę", "lever puzzle buttons: " + pl("Set them to Down, Middle, Up"));
ok(pl("Set them to Eagle, Fox, Owl") === "Ustaw je: Orzeł, Lis, Sowa", "rune puzzle buttons");
ok(/kolejność: \$\{order\.map\(say\)/.test(src4("dyndun.js")), "rune puzzle text names the runes in Polish");
ok(pl("Quest added: Lesson: Saddle Up") === "Nowe zadanie: Lekcja: Na koń", "lesson in the Quest added toast: " + pl("Quest added: Lesson: Saddle Up"));
ok(pl("My Thane. It's good to see you in Whiterun.") === "Mój tanie. Dobrze cię widzieć w Kornhaldzie.", "thane greeting: " + pl("My Thane. It's good to see you in Whiterun."));
ok(R.rn("W Forcie Kastav trzymają jeńców. Idziesz do Fortu Kastav.", "pl") === "W Forcie Ravnsund trzymają jeńców. Idziesz do Fortu Ravnsund.", "forts renamed in every Polish case");
ok(pl("You wander too close to a giant's camp. The giant raises its club.") === "Podchodzisz za blisko obozu olbrzyma. Olbrzym unosi maczugę.", "giants are olbrzymy");
{ const fpsrc = src4("foeperks.js"); ok(/notable = [^\n]*\.map\(tr\)/.test(fpsrc) && /tr\(fp\.archName\)/.test(fpsrc), "foe perk line ('Warrior · Armsman, Shield Wall') translated piece by piece");
  const FP = c.FOEPERKS; if (FP && FP.label) { const lab = FP.label({ name: "Bandit chief", level: 20, tags: ["humanoid", "elite"], dmg: 20, health: 200 }); ok(!lab || !/Armsman|Shield Wall|Warrior/.test(lab), "foe perk line in Polish: " + lab); } }
ok(pl("The necromancer master falls. In the chest behind it: 246 gold, Bone Meal.") === "Mistrz nekromancji pada. W skrzyni za nim: 246 złota, Mączka kostna.", "dungeon boss (lower-case name) in Polish: " + pl("The necromancer master falls. In the chest behind it: 246 gold, Bone Meal."));
ok(pl("Found so far: 542 gold, Bone Meal, Torn map piece 2/4 (ash).") === "Znalezione do tej pory: 542 złota, Mączka kostna, Podarty kawałek mapy 2/4 (popiół).", "dungeon finds list in Polish: " + pl("Found so far: 542 gold, Bone Meal, Torn map piece 2/4 (ash)."));
ok(pl("1000 charge · 0.5 wt") === "ładunek 1000 · 0.5 wagi", "shop row weight and soul gem charge in Polish: " + pl("1000 charge · 0.5 wt"));
// [endgame QA] a quest step's card: "New objective: <title>. <the step's text, two or more sentences>" and the story's skill line
try { c.CAMPAIGN2.set(true); c.NCQ.register(); } catch (e) { /* the campaign's lines */ }
{
  const a = pl("New objective: Banners to the Ashfold. Every banner the north has left is gathering at the rim camp on the edge of the grey. Go and stand with them.");
  ok(a === "Nowy cel: Chorągwie na Popielisko. Każda chorągiew, jaka jeszcze została północy, zbiera się w obozie na skraju szarości. Idź i stań z nimi.", "new objective with a two-sentence step in Polish: " + a);
  const b = pl("Hjarta burns again. What you've lived through sharpens your skills. Smithing increased to 94.");
  ok(!/lived through|increased/.test(b), "story skill line in Polish: " + b);
}
// [endgame QA] the endgame's messages with names in them come in Polish (realm cleared, hunt claimed)
try {
  const S = c.G.newSave("qe", "Asta", "nord"); S.nc2f = { epilogue: 1, endgame: 1 };
  const r = c.NCEND.afterAct(S, { p: "vaskareth", tier: 0, mods: [] }, { cleared: true, text: "" });
  ok(/Awatar rozpada się/.test(r.text) && !/breaks apart|gold/.test(r.text), "realm cleared in Polish: " + r.text);
} catch (e) { ok(false, "realm cleared in Polish: " + e.message); }
// [endgame QA] nc_endgame_data.js loads after i18n.js: its avatar, dragon and artifact names still reach the translator
ok(pl("The avatar of the quiet that eats falls. In the chest behind it: 321 gold, Elven Sword.").startsWith("Awatar Ciszy, Która Pożera pada."), "realm avatar name in a dungeon boss line in Polish: " + pl("The avatar of the quiet that eats falls. In the chest behind it: 321 gold, Elven Sword."));
ok(pl("Skorvahl the Unburied") === "Skorvahl Niepogrzebany", "ancient dragon name in Polish: " + pl("Skorvahl the Unburied"));
// [qa-party] English family names left in Polish ("Grimolf Secret-Fire", "Hallgeir Ash-Hilt"): every "First Family-Name" in the game's
// files reads Polish on a Polish screen (titles, skills and words that aren't names are skipped)
{ const NOTNAME = /^(The|An|A|Fortify|New|Uses|Mountain|Riekling|Taca|Hand|Halvard Nigdy|Kapitan Nigdy|Zegarek Nigdy)\b/;
  const seen = new Set(), left = [];
  for (const f of fs.readdirSync(W)) if (f.endsWith(".js") && !/^(i18n|worldnames|patchnotes)/.test(f))
    for (const m of fs.readFileSync(W + f, "utf8").matchAll(/\b[A-Z][a-z]+ [A-Z][a-z]+-[A-Z][a-z]+\b/g)) if (!NOTNAME.test(m[0]) && !seen.has(m[0])) {
      seen.add(m[0]); const p = pl(m[0]); if (p.includes(m[0].split(" ")[1])) left.push(m[0] + " → " + p); }
  ok(!left.length, "English family names in Polish: " + left.slice(0, 8).join(", "));
  ok(pl("Grimolf Secret-Fire") === "Grimolf Tajemny Ogień" && pl("Skulvar Sable-Hilt") === "Hallgeir Popielna Rękojeść", "court wizard and stablemaster in Polish: " + pl("Farengar Secret-Fire") + ", " + pl("Skulvar Sable-Hilt")); }
// [mainfix] one Polish word for junk on every screen: "rupieć / rupiecie" (not "złom", "graty" or "śmieci"; "złom" stays only for Dwemer scrap metal)
{ const OLDJUNK = /(?<![\p{L}])(złom\p{Ll}*|Złom\p{Ll}*|grat(?:y|ów|ami)|Graty|śmieci\p{Ll}*|Śmieci)(?![\p{L}])/u, bad = [];
  for (const f of fs.readdirSync(W)) if (/^i18n.*\.js$/.test(f) && !/patchnotes/.test(f))
    for (const m of fs.readFileSync(W + f, "utf8").matchAll(/"((?:[^"\\]|\\.)*\bjunk\b(?:[^"\\]|\\.)*)"\s*:\s*"((?:[^"\\]|\\.)*)"/gi)) if (OLDJUNK.test(m[2]) || !/rupie/i.test(m[2])) bad.push(f + ": " + m[1] + " → " + m[2]);
  ok(!bad.length, "junk not called rupieć/rupiecie in Polish: " + bad.slice(0, 6).join(" | "));
  for (const en of ["Junk", "Sell junk", "Sell all junk?", "No junk to sell.", "Put junk in", "No junk in your pack.", "Marked junk", "Sold 3 things of junk for 40 gold.", " Sell all junk · 3 · 40g",
    "Iron Sword marked Junk. Sell all your junk in one tap at any shop.", "Iron Sword is no longer marked Junk."]) { const got = I.tr(en) ?? en; ok(/rupie/i.test(got) && !OLDJUNK.test(got), `junk word in Polish: ${en} → ${got}`); }
  for (const f of ["invmarks.js", "invqol.js", "townview.js", "herohub.js", "fakechat.js"]) { const src = fs.existsSync(W + f) ? fs.readFileSync(W + f, "utf8") : "";
    const left = [...src.matchAll(/[`"]([^`"\n]*)[`"]/g)].map((m) => m[1]).filter((t) => OLDJUNK.test(t)); ok(!left.length, `${f}: old junk word in Polish text: ${left.slice(0, 3).join(" | ")}`); }
}
console.log(fails ? `FAILED ${fails} of ${n}` : `qatext ok (${n} checks)`);
process.exit(fails ? 1 : 0);
