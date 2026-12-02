// worldnames.js: with the new campaign ON every Skyrim name on screen is ours (EN + PL, every Polish case);
// with it OFF nothing changes. Also writes NAMES2.md (the naming bible) when run with BIBLE=1.
//   node test_rename.js            checks
//   BIBLE=1 node test_rename.js    also rewrite ../NAMES2.md from game/worldnames_data.js
//   SHOW=1 node test_rename.js     print every leftover old name found in game text (to grow the table)
const fs = require("fs"), path = require("path"), vm = require("vm");
const W = process.env.W || path.join(__dirname, "../game/");
const src = (f) => fs.readFileSync(path.join(W, f), "utf8");
let fail = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { fail++; console.log("FAIL", m); } };

const html = src("index.html");
const scripts = [...html.matchAll(/<script src="([^"]+\.js)"/g)].map((m) => m[1]);
ok(scripts.indexOf("worldnames.js") > scripts.indexOf("campaign2.js") && scripts.indexOf("worldnames.js") < scripts.indexOf("i18n.js"), "worldnames.js loads after campaign2.js and before i18n.js (canvas: Polish first, our names after)");
ok(scripts.indexOf("worldnames_data.js") === scripts.indexOf("worldnames.js") - 1, "the data loads right before the engine");

function load(lang, on) {
  const c = { console, Math, Date, JSON, Object, Array, Set, Map, WeakMap, Proxy, Number, String, RegExp, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, performance: { now: () => 0 },
    navigator: { language: lang === "pl" ? "pl-PL" : "en-GB" }, localStorage: { getItem: (k) => (k === "rotn_prefs" ? JSON.stringify({ lang }) : k === "rotn_nc2" && on ? "1" : null), setItem() {}, removeItem() {} } };
  c.globalThis = c; vm.createContext(c);
  for (const f of ["data.js", "world.js", "terrain.js", "solworld.js"]) if (fs.existsSync(path.join(W, f))) vm.runInContext(src(f).replace(/^const (\w+) =/m, "var $1 ="), c);
  for (const f of ["campaign2.js", "worldnames_data.js", "worldnames.js", "names.js"]) vm.runInContext(src(f).replace(/^const (\w+) =/m, "var $1 ="), c);
  vm.runInContext(scripts.filter((f) => /^i18n/.test(f)).map(src).join("\n;") + "\n;globalThis.I18N = I18N;", c);
  c.NAMES.apply();
  return c;
}
const enOn = load("en", true), plOn = load("pl", true), enOff = load("en", false);
const WN = enOn.WORLDNAMES, WP = plOn.WORLDNAMES;
ok(WN.on() === true && enOff.WORLDNAMES.on() === false, "the layer follows the campaign switch");
const rows = WN.list();
ok(rows.length >= 450, `the naming table is full (${rows.length} names)`);

// ---------------------------------------------------------------- the table itself
const newEn = new Set(), oldEn = new Set();
for (const r of rows) { if (r.oldEn[0] === "#") continue; for (const x of r.oldEn.split("/")) oldEn.add(x); for (const x of r.newEn.split("/")) newEn.add(x); }
for (const r of rows) {
  ok(r.newEn && r.newEn !== r.oldEn, `${r.oldEn}: has a new name`);
  ok(r.note && r.note.length > 3, `${r.oldEn}: has a lore note`);
}
// idempotent: a new name never contains an old one (no ping-pong between the observer and the text)
for (const n of newEn) { const a = WN.rn(n, "en"); ok(a === n, `new English name stays itself: ${n} → ${a}`); }
for (const r of rows) for (const f of (r.newPl || "").split("|").filter(Boolean)) { const a = WP.rn(f, "pl"); ok(a === f, `new Polish form stays itself: ${f} → ${a}`); }
// unique new names (two old names may share one on purpose only when they are the same thing: Kyne/Kynareth, Dragonborn/Dovahkiin)
const SAME_OK = new Set(["Vindra", "Wyrmblood", "Grul", "Gruls", "Aurean"]);
const seen = new Map();
for (const r of rows) for (const n of new Set(r.newEn.split("/"))) { if (seen.has(n) && !SAME_OK.has(n)) ok(false, `new name used twice: ${n} (${seen.get(n)} and ${r.oldEn})`); seen.set(n, r.oldEn); }

// ---------------------------------------------------------------- sample sentences
const EX_EN = [
  ["Welcome to Whiterun, Nord.", "Welcome to Kornhald, Varn."],
  ["The Thalmor watch Windhelm from the Pale.", "The Gilded Eye watch Stormkrone from the Frostfells."],
  ["Clear Bleak Falls Barrow of draugr.", "Clear Grimfall Barrow of haugbui."],
  ["SKYRIM", "SKARNVALD"],
  ["Lydia carries your burdens.", "Ragnhild carries your burdens."],
  ["Orcish armor", "Grulish armor"],
  ["Shrine of Talos", "Shrine of Hjalmund"],
  ["the College of Winterhold", "the College of Rimeholt"],
  ["They aren't here.", "They aren't here."],
  ["Your companions rest.", "Your companions rest."],
];
for (const [a, b] of EX_EN) { const r = WN.rn(a, "en"); ok(r === b, `EN "${a}" → "${r}" (want "${b}")`); }
const EX_PL = [
  ["Idź do Białej Grani.", "Idź do Kornhaldu."],
  ["W Białej Grani jest targ.", "W Kornhaldzie jest targ."],
  ["Akademia w Zimowej Twierdzy", "Akademia w Szronogrodzie"],
  ["Patrol Thalmoru", "Patrol Złotego Oka"],
  ["Trzy draugry i wiedźmokruczyca.", "Trzy haugbui i wroniobaba."],
  ["Krasnoludzka sfera", "Głębokuta sfera"],
  ["Wichrowy Tron", "Burzowa Korona"],
  ["z Wichrowego Tronu", "z Burzowej Korony"],
  ["Kurhan pod Urwiskiem", "Kurhan nad Ponurym Spadem"],
  ["w Kurhanie pod Urwiskiem", "w Kurhanie nad Ponurym Spadem"],
];
for (const [a, b] of EX_PL) { const r = WP.rn(a, "pl"); ok(r === b, `PL "${a}" → "${r}" (want "${b}")`); }
ok(enOff.WORLDNAMES.rn("Whiterun", "en") === "Kornhald", "rn() itself is pure (the page layer is what checks the switch)");

// ---------------------------------------------------------------- coverage: every displayable string in the game
// The corpus: all string literals of game/*.js (data, quests, talks, books, tips, Polish dictionaries…). After renaming, no
// old name may be left. Detector = every old English name + every old Polish form we know + Polish stems of the core names.
const strings = [];
for (const f of fs.readdirSync(W)) {
  if (!f.endsWith(".js") || /^(worldnames|worldnames_data)\.js$/.test(f)) continue;
  const s = src(f);
  for (const m of s.matchAll(/"((?:[^"\\\n]|\\.){3,})"|'((?:[^'\\\n]|\\.){3,})'|`((?:[^`\\]|\\.){3,}?)`/g)) {
    const t = (m[1] ?? m[2] ?? m[3]).replace(/\\n/g, " ");
    if (!/[A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]{3}/.test(t) || /^[\w$.-]+$/.test(t) && !/[A-Z]/.test(t)) continue;
    strings.push([f, t]);
  }
}
ok(strings.length > 20000, `corpus: ${strings.length} strings`);
// what may stay: generic words that happen to equal an old name, ids in code, file names
const ALLOW = new Set(["Abandoned Prison", "Roadside Ruins", "Earth Stone"]);
const oldNames = [...oldEn].filter((x) => x.length > 2 && !ALLOW.has(x));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const det = new RegExp(`(?<![\\p{L}\\p{N}_])(?:${oldNames.sort((a, b) => b.length - a.length).map(esc).join("|")})(?![\\p{L}\\p{N}_])`, "u");
const oldPl = [...WP.PLF.keys()].filter((x) => x.length > 3);
const detPl = new RegExp(`(?<![\\p{L}\\p{N}_])(?:${oldPl.sort((a, b) => b.length - a.length).map(esc).join("|")})(?![\\p{L}\\p{N}_])`, "u");
// code-ish strings: ids, keys, regexes, file names, CSS — not shown as written
const codeish = (t) => /^[a-z_][\w:.\-/]*$/.test(t) || /\.(js|webp|png|mp3|ogg|json)\b/.test(t) || /^[#.][\w-]/.test(t) || /=>|function\s*\(|\bconst\b|\breturn\b/.test(t);
/* Polish case forms we didn't list: a loose detector built from the old Polish nominatives of names (each word ≥5 letters
   becomes its stem + up to 4 letters: "Biał\p{L}{0,4} Gra\p{L}{0,4}" catches Białej Grani, Białą Granią…) */
const STEMKINDS = new Set(["land", "hold", "town", "place", "faction", "creature", "people"]);
const GENERIC = /^(Samotn|Pękni|Labir|Smocz|Kamie|Jaskin|Grota|Kurhan|Kopaln|Farma|Fort|Wieża|Obóz|Ruiny|Reduta|Świąty|Strażn|Przełę|Sanktu|Szczyt|Grobow|Skała|Leże|Chata|Domek|Młyn|Tartak|Gaj|Jar|Nora|Krypta|Zamek|Kaplic|Posąg|Urwisk|Komnat|Przejś|Spoczy|Bastion|Grań|Głębia|Głębin|Niecka|Ostoja|Kopiec|Zatocz|Latarn|Staw|Twierd|Wysoki|Wysok|Mroźn|Czarn|Stary|Stara|Stare|Zimow|Zachod|Północ|Połud|Wschod|Biał|Złot|Srebrn|Matka|Ponur|Mroczn|Opuszcz)/;
const stemRx = [];
for (const r of rows) {
  if (!STEMKINDS.has(r.kind)) continue;
  const nomOld = (r.oldPl || "").split("|")[0].split(",")[0];
  if (!nomOld || nomOld === r.oldEn) continue;
  const words = nomOld.split(/\s+/);
  const sig = words.filter((w) => w.length >= 5 && /^\p{Lu}/u.test(w) && !GENERIC.test(w));
  if (!sig.length) continue;
  const pat = words.map((w) => (w.length >= 5 ? esc(w.slice(0, Math.max(5, w.length - 2))) + "\\p{L}{0,4}" : esc(w))).join("\\s+");
  stemRx.push([r.oldEn, new RegExp(`(?<![\\p{L}])${pat}(?![\\p{L}])`, "u")]);
}
let leftEn = 0, leftPl = 0, leftStem = 0; const seenLeft = new Map();
for (const [f, t] of strings) {
  if (codeish(t)) continue;
  const a = WN.rn(t, "en"), m1 = a.match(det);
  if (m1) { leftEn++; const k = "EN " + m1[0]; seenLeft.set(k, (seenLeft.get(k) || 0) + 1); if (process.env.SHOW) console.log("left EN", f, JSON.stringify(m1[0]), "in", JSON.stringify(a.slice(0, 120))); }
  const b = WP.rn(t, "pl"), m2 = b.match(detPl) || b.match(det);
  for (const [name, re] of stemRx) { const m3 = b.match(re); if (m3) { leftStem++; const k = "PLSTEM " + name + ": " + m3[0]; seenLeft.set(k, (seenLeft.get(k) || 0) + 1); if (process.env.SHOW) console.log("left PL form", f, name, JSON.stringify(m3[0]), "in", JSON.stringify(b.slice(0, 120))); break; } }
  if (m2) { leftPl++; const k = "PL " + m2[0]; seenLeft.set(k, (seenLeft.get(k) || 0) + 1); if (process.env.SHOW) console.log("left PL", f, JSON.stringify(m2[0]), "in", JSON.stringify(b.slice(0, 120))); }
}
console.log(`leftovers after renaming: EN ${leftEn}, PL ${leftPl}, PL unlisted case forms ${leftStem} (distinct ${seenLeft.size})`);
if (process.env.SHOW) console.log([...seenLeft].sort((a, b) => b[1] - a[1]).slice(0, 80).map(([k, v]) => `${k}×${v}`).join(", "));
ok(leftEn === 0, `no old English name left in game text (${leftEn})`);
ok(leftPl === 0, `no old name left in Polish game text (${leftPl})`);
ok(leftStem <= (+process.env.STEMMAX || 0), `no unlisted Polish case form of an old name (${leftStem})`);

// ---------------------------------------------------------------- the naming bible
if (process.env.BIBLE) {
  const KIND = { land: "The land and the lands around it", hold: "The holds", town: "Towns and cities", race: "Peoples", god: "Gods and old princes (background)", faction: "Factions, halls and families", creature: "Creatures", word: "Materials, money and words", place: "Places on the map", people: "People, wyrms and figures" };
  const nom = (s) => (s || "").split("|")[0];
  const gen = (s) => (s || "").split("|")[1] || "";
  const loc = (s) => (s || "").split("|")[5] || "";
  let md = `# NAMES2 — our own names (the naming bible)\n\nRemigiusz, 2 Dec 2026: with the new campaign everything that came from Skyrim gets our own original name — same map, same places and creatures, only new names. The game shows these names while the new campaign is on (\`game/worldnames.js\`); ids and saves keep the old ones. This file is made from \`game/worldnames_data.js\` (\`BIBLE=1 node tests/test_rename.js\`). Polish: mianownik / dopełniacz / miejscownik.\n\n**${rows.length} names.** Generic animals and monsters (wolf, bear, troll, giant, mammoth, spider, skeleton, vampire, werewolf, dragon) keep their names: they are not Skyrim's.\n`;
  const by = {};
  for (const r of rows) (by[r.kind] ||= []).push(r);
  for (const [k, title] of Object.entries(KIND)) {
    if (!by[k]) continue;
    md += `\n## ${title} (${by[k].length})\n\n| Skyrim | Ours (EN) | Ours (PL) | dopełniacz | miejscownik | Note |\n|---|---|---|---|---|---|\n`;
    for (const r of by[k]) {
      const p = WP.rn(nom(r.oldPl) || r.oldEn.split("/")[0], "pl");
      const pn = nom(r.newPl) || p || r.newEn.split("/")[0];
      md += `| ${r.oldEn} | ${r.newEn} | ${pn} | ${gen(r.newPl)} | ${loc(r.newPl)} | ${r.note} |\n`;
    }
  }
  fs.writeFileSync(path.join(W, "../NAMES2.md"), md);
  console.log("wrote NAMES2.md");
}
console.log(fail ? `${fail} FAILED of ${checks}` : `rename ok (${checks} checks)`);
process.exit(fail ? 1 : 0);
