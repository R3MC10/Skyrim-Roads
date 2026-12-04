// Our own names (WORLDNAMES, hidden behind the new campaign): with the switch on, no Skyrim name is left in anything the
// game can show, in English or in Polish; with it off nothing changes.
//   node tests/test_rename.js   -> "rename ok (N checks)" / list of leftovers
// How: every string literal in game/*.js is run through WORLDNAMES.rn (as the screen layer does) and searched for old
// names: every old English name of the table, every old Polish case form, and EXTRA below (Skyrim words the table must
// cover). Plain words that also exist outside the old game (Steward, Legate, Glass, Elven, Centurion, Troll, Moonstone…) are not checked;
// its titles and materials (Jarl, Thane, Housecarl, Ebony, Dragonbone…) are, since 4 Dec 2026.
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
let n = 0, fails = 0; const bad = [];
const OK = (x, m) => { n++; if (!x) { fails++; if (bad.length < 80) bad.push(m); } };
function load(lang, on) {
  const c = { console: { log() {}, warn() {}, error() {} }, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, RegExp, process };
  c.localStorage = { getItem: (k) => (k === "rotn_prefs" ? JSON.stringify({ lang }) : null), setItem() {}, removeItem() {} };
  c.NC2_FORCE = on; vm.createContext(c);
  for (const f of fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)))
    if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/gm, "var $1 ="), c, { filename: f }); } catch (e) { /* page-only module */ } }
  return c;
}
// Skyrim words that must be renamed (a table gap shows up here)
const EXTRA = ("Skyrim|Tamriel|Whiterun|Solitude|Windhelm|Riften|Markarth|Falkreath|Morthal|Dawnstar|Winterhold|Riverwood|Rorikstead|Ivarstead|Helgen|" +
  "Solstheim|Sovngarde|Nord|Khajiit|Argonian|Dunmer|Altmer|Bosmer|Orsimer|Dwemer|Falmer|Draugr|Hagraven|Spriggan|Chaurus|Skeever|Horker|Mudcrab|" +
  "Slaughterfish|Dremora|Atronach|Akatosh|Talos|Mara|Dibella|Arkay|Kynareth|Stendarr|Zenithar|Julianos|Azura|Boethiah|Hircine|Malacath|Mephala|Meridia|" +
  "Molag Bal|Namira|Nocturnal|Peryite|Sanguine|Sheogorath|Vaermina|Mehrunes|Dagon|Hermaeus Mora|Clavicus Vile|Thalmor|Stormcloak|Dawnguard|Volkihar|" +
  "Greybeards|Forsworn|Companions|Thieves Guild|Dark Brotherhood|Jorrvaskr|Dragonsreach|High Hrothgar|Blackreach|Septim|Dovahkiin|Dragonborn|Thu'um|" +
  "Ulfric|Balgruuf|Lydia|Alduin|Miraak|Paarthurnax|Serana|Harkon|Wabbajack|Oghma Infinium|Volendrung|Mzark|Glenmoril|Nirnroot|Skooma|" +
  // magic (worldnames_magic.js): spells, schools, shouts, magic perks and tomes (plain words like Fear or Calm are renamed in the data only)
  "Fireball|Firebolt|Ice Spike|Lightning Bolt|Chain Lightning|Ice Storm|Icy Spear|Incinerate|Thunderbolt|Fire Rune|Frost Rune|Lightning Rune|Flame Cloak|" +
  "Wall of Flames|Fire Storm|Lightning Storm|Fast Healing|Close Wounds|Grand Healing|Healing Hands|Heal Other|Lesser Ward|Steadfast Ward|Greater Ward|" +
  "Turn Undead|Repel Undead|Guardian Circle|Circle of Protection|Bane of the Undead|Vampire's Bane|Oakflesh|Stoneflesh|Ironflesh|Ebonyflesh|Dragonhide|" +
  "Candlelight|Magelight|Telekinesis|Mass Paralysis|Conjure Familiar|Conjure Flame Atronach|Conjure Dremora Lord|Bound Sword|Bound Bow|Raise Zombie|" +
  "Reanimate Corpse|Dead Thrall|Soul Trap|Detect Life|Clairvoyance|Call to Arms|Mayhem|Pacify|Hysteria|Spell Absorption|Divine Intervention|" +
  "Destruction|Restoration|Alteration|Conjuration|Illusion|Mysticism|Spell Tome|Unrelenting Force|Whirlwind Sprint|Fus Ro Dah|Dragonrend|" +
  "Augmented Flames|Necromage|Twin Souls|Atromancy|Avoid Death|Quiet Casting|Master of the Mind|Destruction Dual Casting|Dark Souls|" +
  // 3rd pass (4 Dec 2026): titles, stat words, lore words, creatures, artifacts, ingredients and gear materials
  "Magicka|Jarl|Jarls|Thane|Housecarl|Court Wizard|Court wizard|Arch-Mage|Archmage|Harbinger|Listener|Night Mother|Sithis|Moth Priest|Soul Gem|Soul gem|" +
  "Ice Wraith|Ice wraith|Ash spawn|Lurker|Seeker|Scamp|Shadowmere|Nightingale|High Elf|Wood Elf|Dark Elf|Dark elf|Wood elf|Summerset Isles|Hist|Hist-Blood|Histskin|" +
  "Masser|Secunda|Ebony|Dragonbone|Dragonscale|Dragonplate|Bonemold|Dragonstone|Nordic|Glass Smithing|Glass Claw|Wuuthrad|Jagged Crown|Savior's Hide|" +
  "Black Star|Eye of Magnus|Gauldur|Dragonbane|Wolf Queen|Sigil Stone|Void Salts|Sweetroll|Deathbell|Elves Ear|Canis Root|Mora Tapinella|Frost Mirriam|" +
  "Scathecraw|Spawn Ash|Trama Root|Felsaad|Ri'saad|Ma'dran|DovahDave|" +
  "Morning Star|Sun's Dawn|First Seed|Rain's Hand|Second Seed|Midyear|Sun's Height|Last Seed|Hearthfire|Frostfall|Sun's Dusk|Evening Star").split("|");
const ALLOW = new Set([]);   // add an old name here only with a reason
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const word = (list) => new RegExp(`(?<![\\p{L}\\p{N}_])(?:${[...list].sort((a, b) => b.length - a.length).map(esc).join("|")})(?![\\p{L}\\p{N}_])`, "u");

// ---- the switch
const off = load("en", false);
OK(off.WORLDNAMES && !off.WORLDNAMES.on(), "switch off: the layer is off");
const en = load("en", true), pl = load("pl", true);
OK(en.WORLDNAMES.on(), "switch on: the layer is on");
en.WORLDNAMES._lang("en"); pl.WORLDNAMES._lang("pl");
const LIST = en.WORLDNAMES.list();
OK(LIST.length > 500, "the table has " + LIST.length + " names");
// every new name is original: not equal to an old one, and no two old names share a new one in the same kind (except aliases)
const oldSet = new Set(); for (const e of LIST) for (const x of e.oldEn.split("/")) oldSet.add(x);
for (const e of LIST) for (const x of e.newEn.split("/")) OK(!oldSet.has(x) || e.oldEn.split("/").includes(x), `new name "${x}" is an old Skyrim name`);

// ---- the old names to look for
const OLD_EN = new Set(EXTRA);
for (const e of LIST) if (!e.oldEn.startsWith("#")) for (const x of e.oldEn.split("/")) if (x.length > 2) OLD_EN.add(x);
for (const a of ALLOW) OLD_EN.delete(a);
pl.WORLDNAMES.init();
const OLD_PL = new Set();
for (const f of pl.WORLDNAMES.PLF.keys()) if (f.length > 3 && /\p{Lu}/u.test(f[0])) OLD_PL.add(f);
// lower-case Polish forms (creatures, adjectives) are common-word risky: check only those of 2+ words
for (const f of pl.WORLDNAMES.PLF.keys()) if (f.length > 3 && !/\p{Lu}/u.test(f[0]) && f.includes(" ")) OLD_PL.add(f);
const RX_EN = word(OLD_EN), RX_PL = word([...OLD_PL, ...OLD_EN]);
// case-sensitive old names that are also common words (Companions…): check only with the capital
const CSRX = new RegExp(`\\b(${["Companions"].join("|")})\\b`);

// ---- everything the game can show: string literals of every game file
const SKIPF = /^(worldnames(_data)?\.js|arttodo\.js|artfall\.js|assets\.js)$/;
const lits = []; const LIT = /"((?:[^"\\\n]|\\.){3,})"|'((?:[^'\\\n]|\\.){3,})'|`((?:[^`\\]|\\.){3,})`/g;
for (const f of fs.readdirSync(W).filter((x) => x.endsWith(".js") && !SKIPF.test(x))) {
  const src = fs.readFileSync(W + f, "utf8");
  let m; while ((m = LIT.exec(src))) {
    const s = (m[1] || m[2] || m[3] || "").replace(/\$\{[^}]*\}/g, " ");
    if (!/\p{Lu}/u.test(s) || !/\s/.test(s) && s.length < 4) continue;          // ids and keys
    if (/^[a-z0-9_:.\-\/]+$/.test(s) || /^(https?:|#|\.|data:)/.test(s)) continue;
    if (/\/\/ |;\s*$|\) \{|=> /.test(s)) continue;                               // a literal regex caught code between two quotes
    lits.push([s, f]);
  }
}
OK(lits.length > 20000, "string literals scanned: " + lits.length);
const isPl = (s) => /[ąćęłńóśźż]/i.test(s) || /\b(się|nie|jest|ten|jak|już|tylko|żeby|albo|oraz)\b/.test(s);
const seen = new Set(); let checkedEn = 0, checkedPl = 0;
const report = (lang, s, f, m) => { const k = lang + m[0] + f; if (seen.has(k)) return; seen.add(k); OK(false, `${lang} ${f}: "${m[0]}" left in: ${s.slice(Math.max(0, m.index - 40), m.index + 60).replace(/\s+/g, " ")}`); };
for (const [s, f] of lits) {
  if (isPl(s)) {
    const r = pl.WORLDNAMES.rn(s, "pl"); checkedPl++;
    const m = r.match(RX_PL); if (m) report("PL", r, f, m); else OK(true);
  } else {
    const r = en.WORLDNAMES.rn(s, "en"); checkedEn++;
    const m = r.match(RX_EN); if (m && !(m[0] === m[0].toLowerCase())) report("EN", r, f, m); else OK(true);
    const c = r.match(CSRX); if (c) report("EN", r, f, c);
  }
}
// ---- samples that must read right
const S = [
  ["en", "Welcome to Whiterun, the heart of Skyrim.", "Welcome to Kornhald, the heart of Skarnvald."],
  ["pl", "Witaj w Białej Grani!", "Witaj w Kornhaldzie!"],
  ["pl", "Idź do Białej Grani", "Idź do Kornhaldu"],
  ["pl", "16 Gwiazdy Porannej, 15:23", "16 Pierwszego Brzasku, 15:23"],
  ["pl", "Gildia Złodziei w Riften", "Gildia Rynsztoka w Słonawie"],
  ["en", "your companions", "your companions"],
  ["pl", "twoi towarzysze", "twoi towarzysze"],
  ["en", "Blades and axes", "Blades and axes"],
  ["pl", "w całym Skyrimie", "w całym Skarnvaldzie"],
  ["pl", "Nordka z Windhelmu", "Varnka z Burzowej Korony"],
  // the preposition follows the new name's sound (z/ze, w/we)
  ["pl", "Mała sierota z Riften pamięta.", "Mała sierota ze Słonawy pamięta."],
  ["pl", "Pająki ze Shor's Stone", "Pająki z Samotnego Kamienia"],
  ["pl", "Ze sprigganką", "Z korowianką"],
  ["pl", "jest w Folgunthur.", "jest we Fjalgrundzie."],
  // an old name that didn't decline takes the case its preposition asks for (and a new one-word name gets its cases)
  ["pl", "Rolnik z Morthal się żeni.", "Rolnik z Torfowa się żeni."],
  ["pl", "Mieszkam w Morthal.", "Mieszkam w Torfowie."],
  ["pl", "Idź do Folgunthur.", "Idź do Fjalgrundu."],
  ["pl", "Kopalnia na Solstheim ma żyły.", "Kopalnia na Askholmie ma żyły."],
  ["pl", "Popłyń na Solstheim.", "Popłyń na Askholm."],
  // a past-tense verb after a renamed subject follows the new gender
  ["pl", "Biała Grań upadła w nocy.", "Kornhald upadł w nocy."],
  ["pl", "Biała Grań już się poddała.", "Kornhald już się poddał."],
  ["pl", "Wichrowy Tron przetrwał.", "Burzowa Korona przetrwała."],
  ["pl", "Samotnia nie mogła spać.", "Arnhavn nie mógł spać."],
  ["pl", "Morthal milczał.", "Torfowo milczało."],
  // women of the peoples
  ["pl", "Stara Nordka przy kopcu.", "Stara Varnka przy kopcu."],
  ["pl", "Khajiitka ze złotymi zębami.", "Mharra ze złotymi zębami."],
  ["pl", "Dunmerka z Wichrowego Tronu.", "Cindranka z Burzowej Korony."],
  ["pl", "Zabijaka z Bannered Mare", "Zabijaka z Gospody pod Malowaną Klaczą"],
  ["pl", "twoi towarzysze", "twoi towarzysze"],
  // 3rd pass: titles, stats, gear words
  ["en", "The Jarl names you Thane. Restore Magicka.", "The Earl names you Oathfriend. Restore Mana."],
  ["en", "High Elves of the Summerset Isles", "Aurelin of the Gilded Isles"],
  ["en", "Ebony Mail and a filled soul gem", "Gloomsteel Mail and a filled spirit gem"],
  ["pl", "Ostrzeż jarla! Jarl mianuje cię tanem.", "Ostrzeż namiestnika! Namiestnik mianuje cię powiernikiem."],
  ["pl", "To tanie wino.", "To tanie wino."],
  ["pl", "Czarny kamień dusz i Sztaba ebonu", "Czarny klejnot ducha i Sztaba mrokostali"],
];
for (const [l, a, b] of S) { const r = (l === "pl" ? pl : en).WORLDNAMES.rn(a, l); OK(r === b, `sample ${l}: "${a}" → "${r}", wanted "${b}"`); }
// no leftover feminine glue like "Varnijka", "Wellańczykijki" in Polish text
OK(!/ijk/.test(pl.WORLDNAMES.rn("Bretonki, Nordki i Skaalki.", "pl")), "no odd feminine endings: " + pl.WORLDNAMES.rn("Bretonki, Nordki i Skaalki.", "pl"));
// English stays English: no Polish preposition fixes there
OK(en.WORLDNAMES.rn("from Riften", "en") === "from Brackwater", "English untouched by the Polish fixes");
// a player called Lydia keeps her name (the NPC Lydia is renamed only while nobody playing has that name)
{ const c = load("en", true); c.WORLDNAMES._lang("en"); c.WORLDNAMES.protect(["Lydia"]);
  OK(c.WORLDNAMES.rn("Lydia waits in Whiterun.", "en") === "Lydia waits in Kornhald.", "a player's own name is never renamed"); }
// speed: the screen layer runs this on every text node
{ const t = Date.now(); for (let i = 0; i < 3000; i++) pl.WORLDNAMES.rn("Idź do Białej Grani, jarl " + i + " czeka w Skyrimie.", "pl");
  const ms = (Date.now() - t) / 3000; OK(ms < 0.5, "Polish rename is fast enough: " + ms.toFixed(3) + " ms a line"); }
// switch off: the screen layer never starts (rn is pure, the page hook checks on())
OK(off.WORLDNAMES.on() === false, "switch off: nothing renamed on screen");
console.log(`checked ${checkedEn} English + ${checkedPl} Polish strings, ${OLD_EN.size} old English names, ${OLD_PL.size} old Polish forms`);
if (fails) { console.log(bad.join("\n")); console.log(`${fails} FAILED of ${n}`); process.exit(1); }
console.log(`rename ok (${n} checks)`);
