// New campaign (hidden, CAMPAIGN2): every player-facing text has real Polish.
// Loads the whole game with the campaign on and Polish chosen, walks every nc registry (quests, talks, scenes, companions,
// banter, items, uniques, trinkets, factions, regions, jobs, gates, foes, bosses, Ember/legend/Remembering) and checks:
//  1. every {en, pl} pair has a non-empty pl that isn't just the English (proper names like "Fort Amol" may stay the same);
//  2. no pl text reads like English (English function words, no Polish letters);
//  3. every English-only text line (say/text/title/name/desc/line/…) is translated by the dictionary (I18N.tr);
//  4. English mode leaves English lines English.
//   W=/path/to/game/ node test_nc_pl.js   -> "nc_pl ok (N pairs, M lines)"
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
function load(lang) {
  const c = { console: { log() {}, warn() {}, error() {} }, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, process };
  c.localStorage = { getItem: (k) => (k === "rotn_prefs" ? JSON.stringify({ lang }) : null), setItem() {}, removeItem() {} };
  c.NC2_FORCE = true;
  vm.createContext(c);
  for (const f of fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)))
    if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/gm, "var $1 ="), c, { filename: f }); } catch (e) { /* page-only module */ } }
  return c;
}
let n = 0, fails = 0; const bad = [];
const OK = (x, m) => { n++; if (!x) { fails++; if (bad.length < 60) bad.push(m); } };
const EN = /\b(the|you|your|and|with|of|is|are|for|this|that|it|he|she|they|was|not|will|have|from|what)\b/i;
const PLCH = /[ąćęłńóśźż]/i;
const TXT = /^(say|text|title|name|desc|line|story|blurb|hint|lines|cap|caption|note|label|reward|intro|tale|msg|toast|done|fail|ok)$/;
const ROOTS = /^(NC|DIALOGUE2|SCENES|COMPANIONS|COMPDATA|TRINKETS|GATEDATA|GATES|BOSSFIGHT)/;
const properName = (s) => s.split(/\s+/).every((w) => /^[A-ZĄĆĘŁŃÓŚŹŻ0-9'’-]/.test(w));
function walk(c, onPair, onLine) {
  const seen = new Set();
  const go = (o, p, d) => {
    if (!o || typeof o !== "object" || seen.has(o) || d > 14) return; seen.add(o);
    const pair = typeof o.en === "string";
    if (pair) onPair(o, p);
    for (const k of Object.keys(o)) {
      let v; try { v = o[k]; } catch (e) { continue; }
      if (!pair && typeof v === "string" && (TXT.test(k) || (Array.isArray(o) && TXT.test(String(p.split(".").pop()))))) onLine(v, p + "." + k);
      if (v && typeof v === "object") go(v, p + "." + k, d + 1);
    }
  };
  for (const r of Object.keys(c).filter((k) => ROOTS.test(k))) go(c[r], r, 0);
}
// Polish
const pl = load("pl"); pl.CAMPAIGN2 && pl.CAMPAIGN2.set && pl.CAMPAIGN2.set(true);
const tr = (s) => { try { return pl.I18N.tr(s); } catch (e) { return s; } };
let pairs = 0, lines = 0;
walk(pl, (o, p) => {
  pairs++;
  OK(typeof o.pl === "string" && o.pl.trim(), p + ": no Polish for \"" + o.en + "\"");
  if (typeof o.pl !== "string") return;
  OK(o.pl !== o.en || properName(o.en) || o.en.split(/\s+/).length < 2, p + ": Polish is the English: \"" + o.en + "\"");
  OK(!(EN.test(o.pl) && !PLCH.test(o.pl) && o.pl.split(/\s+/).length > 3), p + ": Polish reads like English: \"" + o.pl + "\"");
}, (v, p) => {
  if (!/^[A-Z]/.test(v) || v.split(/\s+/).length < 2 || PLCH.test(v) || /[{}<>_]/.test(v)) return;
  lines++;
  const t = tr(v);
  OK(t !== v || properName(v), p + ": English-only line not in the dictionary: \"" + v + "\"");
  OK(!(t !== v && EN.test(t) && !PLCH.test(t)), p + ": half-English after translation: \"" + t + "\"");
});
// trinket effect lines (trinkets.js describe) are Polish in Polish mode
if (pl.TRINKETS && pl.D) {
  const ENW = /\b(more|damage|health|magicka|stamina|faster|when|you|the|foe|guard|chance|stronger|better|cheaper)\b/i;
  for (const [id, it] of Object.entries(pl.D.ITEMS)) if (it && it.slot === "trinket" && it.tfx) {
    const line = pl.TRINKETS.describe(it).join(" · ");
    OK(!ENW.test(line), "trinket " + id + " effect line is Polish: \"" + line + "\"");
  }
}
OK(pairs > 5000, "the campaign has its texts loaded: " + pairs + " pairs");
// English stays English
const en = load("en");
OK(en.I18N.lang() === "en", "English mode is English");
{ const s = "A dog that nobody ever named. It makes no sound at all."; OK(en.I18N.t(s) === s, "English mode shows English lines"); OK(pl.I18N.tr(s) !== s, "Polish mode shows Polish lines"); }
{ let polishLeak = 0; walk(en, (o) => { if (typeof o.pl === "string" && en.I18N.t(o.en) === o.pl && o.pl !== o.en) polishLeak++; }, () => {}); OK(polishLeak === 0, "English mode never shows the Polish of a pair: " + polishLeak); }
// Heroine forms: every new-campaign module hands its Polish through I18N.fin (-łeś → -łaś, {g:man|woman})
for (const f of fs.readdirSync(W).filter((f) => /^(nc_.*|ncjobs|dialogue2|companions|scenes)\.js$/.test(f))) {
  const src = fs.readFileSync(W + f, "utf8");
  OK(!/x\[lang\(\)\] \?\? x\.en/.test(src), f + ": picks Polish without I18N.fin (heroine forms)");
}
pl.I18N.setSex("f");
OK(pl.I18N.fin("Jesteś {g:ranny|ranna}. Zszedłeś schodami.") === "Jesteś ranna. Zeszłaś schodami.", "heroine forms work: " + pl.I18N.fin("Jesteś {g:ranny|ranna}. Zszedłeś schodami."));
OK(pl.I18N.fin("Odszedłeś, podszedłeś, przyszedłeś, wszedłeś.") === "Odeszłaś, podeszłaś, przyszłaś, weszłaś.", "heroine forms of -szedł: " + pl.I18N.fin("Odszedłeś, podszedłeś, przyszedłeś, wszedłeś."));
pl.I18N.setSex("m");
if (bad.length) console.log(bad.join("\n"));
console.log(fails ? `nc_pl FAILED ${fails} of ${n}` : `nc_pl ok (${pairs} pairs, ${lines} lines, ${n} checks)`);
process.exit(fails ? 1 : 0);
