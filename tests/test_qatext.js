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
console.log(fails ? `FAILED ${fails} of ${n}` : `qatext ok (${n} checks)`);
process.exit(fails ? 1 : 0);
