/* Polish translation audit, static half (node). Finds English the player can see that the translator (i18n.js) has no Polish for:
   1. string literals in game/*.js that look like player text (labels, sentences, HTML text, template lines)
   2. names and descriptions in the game's data tables (items, foes, perks, spells, places, quests…), read from the live
      globals after loading the whole game the way index.html does.
   Writes tests/out_i18n/static.json; tests/i18n_audit_ui.py adds what it sees on screen and writes untranslated.json.
   node i18n_audit.js            -> prints counts per area
   W=/path/to/game/ for another game folder. */
const fs = require("fs"), path = require("path"), vm = require("vm");
const W = process.env.W || path.join(__dirname, "../game/");
const OUT = path.join(__dirname, "out_i18n");
fs.mkdirSync(OUT, { recursive: true });

/* ---- which translator batch a file belongs to (first match wins). Keep in step with the batch plan in i18n.js. */
const AREAS = [
  ["tips_help_patchnotes", /^(patchnotes|guide|.*tips|onboard|first30|skillinfo|tomeinfo|tooltip|bugreport|notices|remind|notify|access|desktop|pcupdate|perfmode)\.js$/],
  ["books_lore", /^(tomes|books?|lore|bards|spellbook)\.js$/],
  ["quests_story", /^(quests|introquests|sidequest|questitems|civilwar|dawnguard|daedric|dragons|solstheim|solworld|thuum|wars|legendary|leghunt|heists?|heistscene|crises|curses|beastpaths|blackreach|dwemer|deepdelve|expedition|dun\w*|dungeons|dungeongames|treasure|vision|sides)\.js$/],
  ["npc_dialogue_encounters", /^(encounters|events|eventcards|greet|visits|reactions|rumours|npctasks|followers2|followerbonds|followertab|followerai|folbuild|bonds|livingworld|guards|priests|meeko|pets|names|commissions|worldevents|wevents|greatevents|festivals|tourney\w*|crafair|craftfair|bounty|halls?|immerse|gevstack)\.js$/],
  ["places_map", /^(world|terrain|\w*map\w*|towns|place\w*|locscreen|locintro|arrivearea|areaui|hold\w*|explore|roam|caravan\w*|wagons|horse\w*|riding|mapride|home\w*|longhouse|fp\w*|travelart|wxmatters|weatherfx)\.js$/],
  ["crafting_gathering", /^(smith\w*|craft\w*|cooking|enchant\w*|alchemy|gather\w*|harvest\w*|fishing|fishart|hunt\w*|minegame|lockgame|pickgame|runecraft|jewelry|ammo|mg_games|minigame|economy)\.js$/],
  ["fights_log", /^(engine|fight\w*|tb\w*|combat\w*|combo|foe\w*|initiative|initroster|bossfight|arena|mountcombat|poisonfight|sharedfight|pvpdeath|defeat|difficulty|strategy|gore\w*|phonefight|noautoplay|battlescene|chargebar|sneak\w*|movepreview|reactions)\.js$/],
  ["party_social", /^(party\w*|coop|mp|social|invites|friendjoin|account|nickname|channel|clans|guilds|lootvote|netsync|p2pnet|servernet|livecursor|achievements|unlocks|samever|backup)\.js$/],
  ["magic_perks_skills", /^(perk\w*|magic|spell\w*|powers|shouts2|skillup|levelup|afflictions|racefx|thuum|partyspells|aiset)\.js$/],
  ["items", /^(data|items?|itemcmp|invqol|rarity|stacks|market|bargains|shopcap|tradewin|mktboard|cloaks|gearlook|rewards|homestash|hotbar|favwheel|questitems|potionfx)\.js$/],
];
const areaOf = (f) => (AREAS.find(([, re]) => re.test(f)) || ["ui"])[0];
const SKIPFILES = /^(i18n\w*|three\.min|.*art|.*rig\w*|.*fx\d?|assets|sound|motion|glrender|glmap|maptiles|scenegrade|colorcode|polish|artfit|fitcanvas|snowfx|sparks|dioram\w*|titlevideo|titlelogo|avatar|appear|bustart|figart|dollfront|gameicons|fxicons|lightfx|creaturerigdata|gripdata|bscdata|store|search)\.js$/;

/* ---- load the game with Polish on */
const html = fs.readFileSync(W + "index.html", "utf8");
const files = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]).filter((f) => !/^http/.test(f));
const c = { process: { env: {} }, console: { log() {}, warn() {}, error() {}, info() {} }, Math: Object.create(Math), Date, JSON, Float64Array, Float32Array, Uint8Array, Uint8ClampedArray, Int32Array, Uint16Array, Int16Array, Uint32Array,
  Object, Array, Set, Map, WeakMap, WeakSet, Proxy, Reflect, Number, String, RegExp, Symbol, Promise, Error, TypeError, structuredClone, performance: { now: () => 0 },
  setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0,
  navigator: { language: "pl-PL", languages: ["pl-PL"] }, localStorage: { getItem: (k) => (k === "rotn_prefs" ? JSON.stringify({ lang: "pl" }) : null), setItem() {}, removeItem() {} } };
let a = 99; c.Math.random = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
c.window = c; c.globalThis = c;
vm.createContext(c);
const owner = {};   // global name -> file that made it
const loadErr = [];
for (const f of files) {
  if (!fs.existsSync(W + f)) continue;
  const before = new Set(Object.keys(c));
  try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^(const|let|class) (\w+)/gm, (m, k, n) => (k === "class" ? `var ${n} = class ${n}` : `var ${n}`)), c, { filename: f }); }
  catch (e) { loadErr.push(f + ": " + String(e.message).slice(0, 80)); }
  for (const k of Object.keys(c)) if (!before.has(k)) owner[k] = f;
}
const I = c.I18N;
if (!I) { console.log("i18n.js did not load"); process.exit(1); }
I.setSex("m");

/* ---- is this English translated? */
const hasLetters = (s) => /[A-Za-z]{2}/.test(s);
const known = (s) => {
  const t = s.trim();
  if (!t || !hasLetters(t)) return true;
  if (I.tr(t) != null) return true;
  if (I.t(t) !== t) return true;   // a template I18N.t() knows
  return false;
};
/* text that isn't for players: ids, css, selectors, code, file names, urls, key names */
const NOTTEXT = [/^[#.[:]/, /^\((prefers|max-|min-|hover|pointer)/, /^[a-z0-9 _-]+$/ , /^[a-z0-9_$-]+$/, /^[a-z]+([A-Z][a-z0-9]*)+$/, /\b\d+(px|em|rem|vh|vw|ms|deg)\b/, /rgba?\(|hsla?\(|#[0-9a-f]{3,8}\b/i, /^(\w+-)+\w+$/,
  /\.(js|png|webp|jpg|mp3|ogg|json|html|css|svg)\b/i, /^https?:|^data:|^blob:/, /[{};]\s*$/, /^\s*(function|return|const|let|var|if|for)\b/, /=>|===|!==|&&|\|\|/,
  /^[A-Z_]{2,}$/, /^(bold|italic|normal)\s+\d/, /\bserif\b|sans-serif|monospace/, /^(source-over|lighter|multiply|screen|destination-\w+)$/, /^\w+\(\)$/, /^[^a-z]*$/,
  /^(top|left|right|bottom|center|middle|alphabetic|start|end|round|butt|miter|none|auto|block|flex|grid|absolute|relative|hidden|visible|pointer|transparent)$/i];
const looksText = (s) => {
  const t = s.trim();
  if (t.length < 3 || t.length > 3000 || !hasLetters(t)) return false;
  if (NOTTEXT.some((re) => re.test(t))) return false;
  const words = t.match(/[A-Za-z][a-z']+/g) || [];
  if (words.length >= 2 && /\s/.test(t)) return true;
  return /^[A-Z][a-z]{2,}[!?.…]?$/.test(t);   // one capitalised word: a label
};
const CODECTX = /(querySelector(All)?|getElementById|closest|matches|addEventListener|removeEventListener|classList\.\w+|setAttribute|getAttribute|dataset|console\.\w+|localStorage\.\w+|sessionStorage\.\w+|postMessage|fetch|import|require|new Error|throw|font|fillStyle|strokeStyle|createElement|\.type ===?|\.kind ===?|\.id ===?|\.act ===?|\.tag ===?|\.cls ===?|\.cmd ===?|startsWith|endsWith|includes|indexOf|split|join|replace|match|test)\s*\(?\s*$/;

/* ---- 1. string literals */
function literals(src) {
  const out = [];
  let i = 0, line = 1;
  const n = src.length;
  while (i < n) {
    const ch = src[i];
    if (ch === "\n") { line++; i++; continue; }
    if (ch === "/" && src[i + 1] === "/") { while (i < n && src[i] !== "\n") i++; continue; }
    if (ch === "/" && src[i + 1] === "*") { const e = src.indexOf("*/", i + 2); const seg = src.slice(i, e < 0 ? n : e + 2); line += (seg.match(/\n/g) || []).length; i = e < 0 ? n : e + 2; continue; }
    if (ch === "/" ) {   // a regex literal: skip it when the previous token can't end an expression
      let j = i - 1; while (j >= 0 && /\s/.test(src[j])) j--;
      if (j < 0 || /[(,=:[!&|?{};+\-*%<>~^]/.test(src[j]) || /\b(return|typeof|case)$/.test(src.slice(Math.max(0, j - 6), j + 1))) {
        let k = i + 1, cls = false;
        while (k < n && src[k] !== "\n") { if (src[k] === "\\") { k += 2; continue; } if (src[k] === "[") cls = true; else if (src[k] === "]") cls = false; else if (src[k] === "/" && !cls) break; k++; }
        if (src[k] === "/") { i = k + 1; continue; }
      }
      i++; continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      const q = ch, start = i, l0 = line; let s = "", k = i + 1, depth = 0, parts = [];
      while (k < n) {
        const d = src[k];
        if (d === "\\") { const e = src[k + 1]; s += e === "n" ? "\n" : e === "u" ? String.fromCharCode(parseInt(src.slice(k + 2, k + 6), 16)) : e; k += e === "u" ? 6 : 2; continue; }
        if (d === "\n") line++;
        if (q === "`" && d === "$" && src[k + 1] === "{") {   // ${…}: a marker; skip the code inside (it may hold strings of its own, scanned on their own later)
          depth = 1; let m = k + 2; const inner0 = m;
          while (m < n && depth) { if (src[m] === "{") depth++; else if (src[m] === "}") depth--; else if (src[m] === "`" || src[m] === '"' || src[m] === "'") { const qq = src[m]; m++; while (m < n && src[m] !== qq) { if (src[m] === "\\") m++; m++; } } m++; }
          parts.push(src.slice(inner0, m - 1)); s += "\u0001"; k = m; continue;
        }
        if (d === q) break;
        if (d === "\n" && q !== "`") break;
        s += d; k++;
      }
      const before = src.slice(Math.max(0, start - 40), start);
      out.push({ s, line: l0, tpl: q === "`", before, inner: parts });
      for (const p of parts) for (const x of literals(p)) out.push({ ...x, line: l0 });
      i = k + 1; continue;
    }
    i++;
  }
  return out;
}
/* pieces of a literal a player would read: HTML text between tags, title/placeholder/aria-label values */
function pieces(s) {
  const res = [];
  if (/<[a-z/][^>]*>/i.test(s)) {
    for (const m of s.matchAll(/\b(?:title|placeholder|aria-label|alt)="([^"\u0001]*)"/g)) res.push(m[1]);
    const txt = s.replace(/<(script|style)[\s\S]*?<\/\1>/gi, "").split(/<[^>]*>/);
    for (const t of txt) res.push(t);
  } else res.push(s);
  return res.map((x) => x.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim()).filter(Boolean);
}
const SAMPLES = ["3", "Lydia", "Whiterun", "Iron Sword"];
const knownTpl = (t) => {
  if (!t.includes("\u0001")) return known(t);
  const segs = t.split("\u0001");
  if (segs.every((x) => !looksText(x))) return true;   // only short glue around values ("+3 ", " / ")
  for (const v of SAMPLES) if (known(segs.join(v))) return true;
  // each text piece on its own (labels glued with values: `${n} wolves` → "wolves")
  const bits = segs.map((x) => x.trim()).filter((x) => looksText(x));
  return bits.length > 0 && bits.every((x) => known(x));
};
const found = {};   // area -> { text -> {n, files:Set, kind} }
const put = (area, text, file, kind) => {
  const A = (found[area] ||= {});
  const e = (A[text] ||= { n: 0, files: new Set(), kind });
  e.n++; e.files.add(file);
};
let scanned = 0, checked = 0;
for (const f of fs.readdirSync(W).filter((f) => f.endsWith(".js")).sort()) {
  if (SKIPFILES.test(f)) continue;
  const src = fs.readFileSync(W + f, "utf8");
  scanned++;
  for (const L of literals(src)) {
    if (CODECTX.test(L.before)) continue;
    for (let p of pieces(L.s)) {
      const shown = p.replace(/\u0001/g, "{…}");
      const plain = p.replace(/\u0001/g, " ").trim();
      if (!looksText(plain) && !(p.includes("\u0001") && p.split("\u0001").some((x) => looksText(x)))) continue;
      checked++;
      if (!knownTpl(p)) put(areaOf(f), shown, `${f}:${L.line}`, L.tpl && p.includes("\u0001") ? "template" : "text");
    }
  }
}

/* ---- 2. data tables: walk the globals for name / desc / text fields */
const FIELDS = /^(name|title|desc|description|text|label|lbl|hint|tip|blurb|flavor|flavour|line|lines|say|says|intro|outro|story|body|msg|summary|effect|effects|goal|goals|done|fail|reward|rewards|note|notes|help|info|short|long|caption|verb|kind|role|alias|place|where|what|who)$/i;
const DATAKIND = (g, keyPath) => {
  const s = (g + " " + keyPath).toLowerCase();
  for (const [k, re] of [["perk", /perk/], ["spell", /spell|magic|tome/], ["shout", /shout|thuum|word/], ["skill", /skill/], ["quest", /quest|job|bounty|task|contract/],
    ["book", /book|lore|note/], ["recipe", /recipe|cook|smith|craft|forge/], ["ingredient", /ingred|alch|herb|potion|effect/], ["follower", /follow|companion|ally/],
    ["foe", /foe|enem|encounter|creature|boss|beast|monster|draugr|dragon/], ["place", /place|town|hold|world|map|dungeon|cave|site|loc/], ["npc", /npc|vendor|trader|priest|jarl|guard|bard/],
    ["item", /item|gear|weapon|armor|armour|loot|data|ench|jewel|ammo/]]) if (re.test(s)) return k;
  return "other";
};
const seen = new WeakSet();
let dataChecked = 0;
function walkData(g, v, keyPath, depth) {
  if (!v || typeof v !== "object" || seen.has(v) || depth > 6) return;
  seen.add(v);
  const entries = Array.isArray(v) ? v.slice(0, 5000).map((x, i) => [i, x]) : Object.entries(v).slice(0, 5000);
  for (const [k, x] of entries) {
    if (typeof x === "string") {
      const isField = !Array.isArray(v) && FIELDS.test(String(k));
      const isListLine = Array.isArray(v) && FIELDS.test(keyPath.split(".").pop() || "");
      if (!(isField || isListLine)) continue;
      for (const p of pieces(x)) {
        if (!looksText(p) && !/^[A-Z][a-z]+$/.test(p)) continue;
        if (/[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/.test(p) || /\.pl\b|OVERRIDE/.test(keyPath)) continue;   // already Polish (names.js OVERRIDE pl names)
        if (/\{\w+\}/.test(p) && known(p.replace(/\{\w+\}/g, "3"))) continue;
        dataChecked++;
        if (!known(p)) {
          const area = /^(name|title|label|lbl|alias|short|place|kind|role)$/i.test(String(k)) ? "data_names" : areaOf(owner[g] || "");
          put(area, p, `${owner[g] || "?"} ${g}${keyPath ? "." + keyPath : ""}`.trim(), "data:" + DATAKIND(g, keyPath + "." + k));
        }
      }
    } else if (x && typeof x === "object" && !(typeof x === "function")) {
      walkData(g, x, Array.isArray(v) ? keyPath : (keyPath ? keyPath + "." : "") + (/^\d+$/.test(String(k)) || /^[a-z0-9_]{2,}$/.test(String(k)) && !FIELDS.test(String(k)) ? "*" : String(k)), depth + 1);
    }
  }
}
for (const [g, f] of Object.entries(owner)) {
  if (/^i18n|^three/.test(f) || SKIPFILES.test(f) || /^I18N/.test(g)) continue;
  let v; try { v = c[g]; } catch { continue; }
  if (v && typeof v === "object") walkData(g, v, "", 0);
}

/* ---- 3. glossary vs what the game already says */
const GL = c.I18N_GLOSSARY || {};
const conflicts = [];
for (const [sec, m] of Object.entries(GL)) if (sec[0] !== "_") for (const [en, pl] of Object.entries(m)) {
  const g = I.tr(en);
  if (g != null && g !== pl) conflicts.push({ text: en, n: 1, kind: "glossary:" + sec, where: [`glossary: ${pl}`, `game: ${g}`], unsure: (GL._unsure || []).includes(en) });
}
found.glossary_conflicts = {};
for (const e of conflicts) found.glossary_conflicts[e.text] = { n: 1, files: new Set(e.where), kind: e.kind + (e.unsure ? " (unsure)" : "") };

/* ---- write */
const res = { when: new Date().toISOString(), filesScanned: scanned, literalsChecked: checked, dataChecked, loadErrors: loadErr, areas: {} };
for (const [area, A] of Object.entries(found)) {
  const list = Object.entries(A).map(([text, e]) => ({ text, n: e.n, kind: e.kind, where: [...e.files].slice(0, 6) })).sort((x, y) => y.n - x.n || x.text.localeCompare(y.text));
  const files = {};
  for (const e of list) for (const w of e.where) { const f = w.split(/[: ]/)[0]; files[f] = (files[f] || 0) + 1; }
  res.areas[area] = { count: list.length, files: Object.fromEntries(Object.entries(files).sort((x, y) => y[1] - x[1])), items: list };
}
fs.writeFileSync(path.join(OUT, "static.json"), JSON.stringify(res, null, 1));
console.log(`i18n audit (static): ${scanned} files, ${checked} literal pieces + ${dataChecked} data strings checked`);
for (const [area, A] of Object.entries(res.areas).sort((x, y) => y[1].count - x[1].count)) console.log(`  ${area.padEnd(26)} ${String(A.count).padStart(6)}  top files: ${Object.keys(A.files).slice(0, 4).join(", ")}`);
if (loadErr.length) console.log(`  (${loadErr.length} modules did not load in node: ${loadErr.slice(0, 4).join("; ")}…)`);
