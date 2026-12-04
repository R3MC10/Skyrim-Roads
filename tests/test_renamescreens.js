// No old Skyrim names on the first screens, in English and Polish, through the rename layer (WORLDNAMES) as the screen
// shows them: the title (tagline, page title, credits), the cold open (3 pictures) and the escape intro, character
// creation, help/guide, loading tips and patch notes. Also: no line anywhere COMPARES the game to Skyrim once renamed
// ("like in Skarnvald", "jak w Skarnvald", "SkyUI-style", "Elder Scrolls V") — those are reworded (worldnames.js META).
//   node tests/test_renamescreens.js   -> "renamescreens ok (N checks)"     Screen check: tests/renamescreens_ui.py
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
let n = 0, fails = 0; const bad = [];
const OK = (x, m) => { n++; if (!x) { fails++; if (bad.length < 60) bad.push(m); } };
function load(lang) {
  const c = { console: { log() {}, warn() {}, error() {} }, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, RegExp, process };
  c.localStorage = { getItem: (k) => (k === "rotn_prefs" ? JSON.stringify({ lang }) : null), setItem() {}, removeItem() {} };
  c.window = c; c.window.ROTN_RELEASE = undefined; vm.createContext(c);
  for (const f of fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)))
    if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/gm, "var $1 ="), c, { filename: f }); } catch (e) { /* page-only module */ } }
  return c;
}
// the old names: the same EXTRA list as test_rename.js, plus the old Polish names
const src = fs.readFileSync(path.join(__dirname, "test_rename.js"), "utf8");
const EXTRA = eval(src.match(/const EXTRA = (\([\s\S]*?\)\.split\("\|"\))/)[1]);
const PL_OLD = ["Biała Grań", "Białej Grani", "Samotnia", "Wichrowy Tron", "Wichrowego Tronu", "Rzeczna Puszcza", "Rzecznej Puszczy", "Pękninie", "Markart", "Falkret", "Gromowładni", "Gromowładnych"];
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const OLD = new RegExp(`(?<![\\p{L}\\p{N}_])(?:${[...EXTRA, ...PL_OLD].sort((a, b) => b.length - a.length).map(esc).join("|")})(?![\\p{L}\\p{N}_])`, "u");
const CMP = /(?<![\p{L}])(?:(?:like|as)(?: in)? (?:Skyrim|Skarnvald|SkyUI)|(?:Skyrim|Skarnvald|SkyUI)[- ]style|Skarnvald's own|Elder Scrolls V|Bethesda|jak (?:w )?(?:Skyrim|Skarnvald|SkyUI)|w stylu (?:Skyrim|Skarnvald|SkyUI)|SkyUI)/u;

// the release build turns the campaign on with no save loaded (title screen): window.ROTN_RELEASE.live
const en = load("en"), pl = load("pl");
OK(en.ROTN_RELEASE && en.ROTN_RELEASE.live && en.CAMPAIGN2.on() && en.WORLDNAMES.on(), "no save, release_build.js live: the campaign and the names are on");
en.WORLDNAMES._lang("en"); pl.WORLDNAMES._lang("pl");
const show = (lang, s) => {   // what the screen shows: Polish translation first, then our names (as worldnames.js does)
  if (lang === "en") return en.WORLDNAMES.rn(s, "en");
  let t = s; try { const x = pl.I18N.tr(s); if (x && typeof x === "string") t = x; } catch (e) { /* keep */ }
  return pl.WORLDNAMES.rn(t, "pl");
};
const check = (where, s) => {
  if (typeof s !== "string" || s.length < 3) return;
  for (const lang of /[ąćęłńśźż]/i.test(s) ? ["pl"] : ["en", "pl"]) {   // a Polish line is only ever shown in Polish
    const r = show(lang, s), m = r.match(OLD), c = r.match(CMP);
    OK(!m, `${where} [${lang}]: old name "${m && m[0]}" in "${r.slice(0, 140)}"`);
    OK(!c, `${where} [${lang}]: compares to the real game ("${c && c[0]}") in "${r.slice(0, 140)}"`);
  }
};
// string literals of a file (comments and code skipped by the simple literal regex, as test_rename.js does)
const LIT = /"((?:[^"\\\n]|\\.){3,})"|'((?:[^'\\\n]|\\.){3,})'|`((?:[^`\\]|\\.){3,})`/g;
const lits = (f) => { const out = []; const s = fs.readFileSync(W + f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/[^\n]*/g, "$1");
  for (const m of s.matchAll(LIT)) { const v = (m[1] || m[2] || m[3]); if (/\p{L}{3}/u.test(v) && !/^[\w./-]+\.(webp|png|mp3|js)$/.test(v)) out.push(v.replace(/\\"/g, '"').replace(/\\'/g, "'").replace(/\\n/g, "\n")); } return out; };

// 1. the title screen: tagline, logo, credits, page title, loading screen
const html = fs.readFileSync(W + "index.html", "utf8");
OK(!/Skyrim/.test(html.match(/<title>([^<]*)<\/title>/)[1]), "the page title has no Skyrim");
OK(!/<h2>[^<]*Skyrim/.test(html.split("<body")[1] || ""), "the loading screen (drawn before any script) has no Skyrim");
check("title tagline", "A shared journey across Skyrim");
const ui = fs.readFileSync(W + "ui.js", "utf8");
for (const k of ["renderTitle", "titleSubpage", "guideHTML"]) {
  const i = ui.indexOf("function " + k + "("); OK(i > 0, "ui.js has " + k);
  const body = ui.slice(i, ui.indexOf("\n  }\n", i));
  for (const m of body.matchAll(/>([^<>${}]{4,})</g)) check("ui.js " + k, m[1].trim());
}
// 2. the cold open (3 pictures) and the escape (intro.js), the new-campaign opening words, the story player
for (const f of ["intro.js", "nc_opening.js", "scenes.js", "titlelogo.js", "titleart.js"]) if (fs.existsSync(W + f)) for (const s of lits(f)) check(f, s);
// 3. character creation, help, the guide, loading tips
for (const f of ["chargen.js", "guide.js", "onboard.js", "immerse.js", "nickname.js"]) if (fs.existsSync(W + f)) for (const s of lits(f)) check(f, s);
// the Polish files of those screens (their Polish values must rename too)
for (const f of ["i18n_chargen.js", "i18n_help.js", "i18n_intro.js", "i18n_qacore.js"]) for (const s of lits(f)) for (const lang of ["pl"]) {
  const r = pl.WORLDNAMES.rn(s, "pl"), m = r.match(OLD), c = r.match(CMP);
  OK(!m, `${f} [pl]: old name "${m && m[0]}" in "${r.slice(0, 140)}"`); OK(!c, `${f} [pl]: compares to the real game ("${c && c[0]}") in "${r.slice(0, 140)}"`);
}
// 4. patch notes: every title and line, both languages
for (const e of en.PATCHNOTES.LIST) { check("patch note " + e.id, e.title); for (const i of e.items || []) check("patch note " + e.id, i); }
// 5. anywhere in the game: a line that names Skyrim/SkyUI/Elder Scrolls must not read as a comparison once renamed
for (const f of fs.readdirSync(W).filter((x) => x.endsWith(".js") && !/^(worldnames(_data)?|arttodo|artfall|assets|introart)\.js$/.test(x)))
  for (const s of lits(f)) if (/Sky(rim|UI)|Elder Scrolls/.test(s)) for (const lang of ["en", "pl"]) {
    const r = lang === "en" ? en.WORLDNAMES.rn(s, "en") : pl.WORLDNAMES.rn(s, "pl"), c = r.match(CMP);
    OK(!c, `${f} [${lang}]: compares to the real game ("${c && c[0]}") in "${r.slice(0, 140)}"`);
  }
// 6. samples the owner saw (3 Dec 2026) (magicka is called mana since the Elder Scrolls rename, #542)
const S = [
  ["pl", "Wtedy niebo nad Helgen pękło.", "Wtedy niebo nad Hjelmundem pękło."],
  ["pl", "Wspólna wędrówka przez Skyrim", "Wspólna wędrówka przez Skarnvald"],
  ["pl", "Twoja pierwsza godzina w Skyrim, krok po kroku.", "Twoja pierwsza godzina w Skarnvaldzie, krok po kroku."],
  ["en", "Health, magicka and stamina fade away when they're full, like in Skyrim. Carry weight shows.", "Health, mana and stamina fade away when they're full. Carry weight shows."],
  ["pl", "Zdrowie znikają, gdy są pełne, jak w Skyrim. Udźwig.", "Zdrowie znikają, gdy są pełne. Udźwig."],
  ["en", "Skyrim-style lockpicking mini-game (or a quick roll).", "Lockpicking mini-game (or a quick roll)."],
  ["en", "a thin Skyrim-style bar", "a thin bar"],
  ["en", "Every inn in Skyrim knows your face.", "Every inn in Skarnvald knows your face."],
];
for (const [l, a, b] of S) { const r = (l === "pl" ? pl : en).WORLDNAMES.rn(a, l); OK(r === b, `sample ${l}: "${a}" → "${r}", wanted "${b}"`); }
if (fails) { console.log(bad.join("\n")); console.log(`${fails} FAILED of ${n}`); process.exit(1); }
console.log(`renamescreens ok (${n} checks)`);
