/* Polish fight log coverage (node). Loads the whole game like index.html with Polish on, plays many Auto fights
   (every build, many foes, followers, levels), and checks every log line the player would read goes through the translator.
   node test_i18n_fightlog.js [fights]     -> prints the share of translated lines and the untranslated ones (LIST=1 for all).
   Fails if fewer than MIN (default 0.9) of the distinct log lines come out Polish. */
const fs = require("fs"), path = require("path"), vm = require("vm");
const W = process.env.W || path.join(__dirname, "../game/");
const N = +(process.argv[2] || process.env.RUNS || 160), MIN = +(process.env.MIN || 0.9);
const html = fs.readFileSync(W + "index.html", "utf8");
const files = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]).filter((f) => !/^http/.test(f));
const c = { process: { env: {} }, console: { log() {}, warn() {}, error() {}, info() {} }, Math: Object.create(Math), Date, JSON, Float64Array, Float32Array, Uint8Array, Uint8ClampedArray, Int32Array, Uint16Array, Int16Array, Uint32Array,
  Object, Array, Set, Map, WeakMap, WeakSet, Proxy, Reflect, Number, String, RegExp, Symbol, Promise, Error, TypeError, structuredClone, performance: { now: () => 0 },
  setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0,
  navigator: { language: "pl-PL", languages: ["pl-PL"] }, localStorage: { getItem: (k) => (k === "rotn_prefs" ? JSON.stringify({ lang: "pl" }) : null), setItem() {}, removeItem() {} } };
let a = 7; c.Math.random = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
c.window = c; c.globalThis = c;
vm.createContext(c);
for (const f of files) {
  if (!fs.existsSync(W + f)) continue;
  try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^(const|let|class) (\w+)/gm, (m, k, n) => (k === "class" ? `var ${n} = class ${n}` : `var ${n}`)), c, { filename: f }); } catch (e) { /* screens that need a browser */ }
}
const { I18N, G, D } = c, TBFIGHT = c.TB;
I18N.setSex("m");
if (process.env.EVAL) { console.log(eval(process.env.EVAL)); process.exit(0); }
if (process.env.TRY) { for (const l of fs.readFileSync(process.env.TRY, "utf8").split("\n").filter(Boolean)) console.log(l + "\n   => " + (I18N.tr(l) ?? "(none)") + (process.env.DBG ? "\n   fl: " + c.FIGHTLOG_PL.tr(l) + "\n   body: " + c.FIGHTLOG_PL.body(l.trim()) : "")); process.exit(0); }
const lines = new Map();   // english line -> {n, pl}
const note = (t) => { if (!t || !/[A-Za-z]{2}/.test(t)) return; const e = lines.get(t) || { n: 0, pl: I18N.tr(t) ?? t }; e.n++; lines.set(t, e); };
const builds = [["One-Handed", "Heavy Armor", "Blocking"], ["Two-Handed", "Heavy Armor"], ["Archery", "Sneak", "Light Armor"], ["Destruction", "Restoration", "Conjuration"], ["One-Handed", "Destruction", "Light Armor"]];
const kit = [["iron_sword", "iron_armor", "iron_shield"], ["steel_battleaxe", "steel_armor"], ["hunting_bow", "leather_armor"], [null, "mage_robes"], ["steel_sword", "leather_armor"]];
const encs = (D.ENCOUNTERS || []).filter((e) => e && e.name);
let fights = 0, errs = 0;
for (let i = 0; i < N; i++) {
  const b = i % builds.length, L = [3, 8, 15, 25, 40][Math.floor(i / builds.length) % 5];
  try {
    const s = G.newSave("sim", "Sim", ["nord", "breton", "khajiit", "dunmer"][i % 4]); s._test = true; s.level = L;
    for (const k of builds[b]) if (s.skills[k]) s.skills[k].lvl = Math.min(100, 15 + L * 2);
    s.hpBonus = L * 6; s.mpBonus = b === 3 ? L * 8 : L * 2; s.spBonus = L * 3;
    for (const id of kit[b]) if (id && D.ITEMS?.[id]) { G.give(s, id, 1); try { G.equip?.(s, id); } catch {} }
    G.give(s, "potion_health", 2);
    if (i % 3 === 0 && c.TOWNS?.followerMax) s.follower = { id: ["lydia", "faendal", "marcurio"][i % 3 === 0 ? (i / 3) % 3 : 0], hp: 9999, ts: G.now() };
    if (i % 3 === 0 && s.follower) s.follower.hp = c.TOWNS.followerMax(s, s.follower.id);
    const e = encs[(i * 7) % encs.length];
    const f = new G.Fight(s, G.scaleEnemy({ ...e }, L));
    const ss = TBFIGHT.simulate(f, { trySneak: i % 4 === 0 });
    for (const ev of ss.ev || []) { note(ev.text); for (const p of String(ev.text || "").split(" · ")) if (p !== ev.text) note(p); }
    for (const l of f.log || []) { for (const k of ["me", "them"]) if (l[k]) note(l[k]); }
    fights++;
  } catch (e) { errs++; if (errs < 4) console.log("fight error:", e.message); }
}
const all = [...lines.entries()];
/* still English: no Polish came back, or English words are left in it (names of foes/places may stay English, so only common words count) */
const ENG = /(?<![\p{L}'])(you|your|you're|the|hits|casts|attacks|takes|and|with|from|into|its|it|at|of|shoots|heals|misses|raises|power|turn|turns|foe|blow|guard|stamina|health|magicka|damage|burning|poisoned|bleeding|chilled|winded|staggers|blocked|caught|shield|more|round|rounds|left|still|Victory|Defeated|steps|front|sets)(?![\p{L}'])/iu;
const bad = all.filter(([en, e]) => ENG.test(e.pl.replace(/\b[A-Z][a-z]+(?: [A-Z][a-z]+)*'s\b/g, "")));
const share = all.length ? 1 - bad.length / all.length : 1;
console.log(`fight log in Polish: ${fights} fights, ${all.length} distinct lines, ${Math.round(share * 1000) / 10}% translated, ${bad.length} not`);
const show = process.env.LIST ? bad : bad.sort((x, y) => y[1].n - x[1].n).slice(0, 25);
for (const [en, e] of show) console.log("  ×" + e.n + "  " + en + (process.env.PL ? "\n        => " + e.pl : ""));
if (process.env.SAMPLE) for (const [en, e] of all.filter((_, i) => i % Math.max(1, Math.floor(all.length / +process.env.SAMPLE)) === 0)) console.log("  " + en + "\n   → " + e.pl);
if (process.env.OUT) fs.writeFileSync(process.env.OUT, bad.map(([en]) => en).join("\n"));
{ const v = c.FIGHTLOG_PL.tr("??? → you: Bandit hits 57 (blocked 52%)"), j = c.FIGHTLOG_PL.tr("Strike → you: Bandit hits 19 ·  jolted (−4 magicka) (guard −2)");
  const er = c.FIGHTLOG_PL.tr("Erase → you: Bandit reaches into you and wymazuje z twojego paska Płomienie na 2 tury: hits 38 ·  jolted (−8 magicka) (guard −7)");
  { const x = c.FIGHTLOG_PL.tr("Strike → you: Bandit hits 9 ·  chilled (−2 stamina) (widzisz, co nadchodzi: zablokowane) (guard −2)");
    if (!x || /chilled|guard/.test(x)) { console.log("FAIL: answered boss blow stays English: " + x); process.exit(1); } }
  { const miss = new Set(), walk = (o) => { if (!o || typeof o !== "object") return; if (Array.isArray(o)) return o.forEach(walk); for (const [k, v] of Object.entries(o)) { if ((k === "hz" || k === "add") && typeof v === "string") { if (I18N.tr(v) == null) miss.add(v); } else walk(v); } };
    walk(c.NCENDDATA.DRAGONS); walk(c.NCENDDATA.SEASONS); if (miss.size) { console.log("FAIL: endgame hazard/add names with no Polish: " + [...miss].join(", ")); process.exit(1); } }
  { const x = c.FIGHTLOG_PL.tr("Rime Dart: 6 · Combo! Steam Burst +55 +flank");
    if (!x || /Combo|Steam/.test(x) || x.includes("+flank")) { console.log("FAIL: a combo with +flank stays English: " + x); process.exit(1); } }
  for (const l of ["Rite of Unmaking: you begin the rite (1× Void Salts used). It lands in 2 rounds, keep chanting! · Rite of Unmaking: the chant goes on (1 more round)",
    " · Unmaking: the avatar of the hollow smile comes apart at the seams (Vulnerable ×6), +148 magicka"]) { const x = c.FIGHTLOG_PL.tr(l);
    if (!x || /begin the rite|comes apart|avatar of/.test(x)) { console.log("FAIL: rite line stays English: " + x); process.exit(1); } }
  if (!er || /hits|jolted|guard/.test(er)) { console.log("FAIL: the Erasers' blow stays English: " + er); process.exit(1); }
  if (!j || /jolted|guard/.test(j)) { console.log("FAIL: jolted + guard stays English: " + j); process.exit(1); }   // [qa_top] a move veiled by the realm's Veiled rooms
  if (!v || /\byou\b/.test(v) || !/^\?\?\? → ty/.test(v)) { console.log("FAIL: veiled move line stays English: " + v); process.exit(1); } }
if (share < MIN) { console.log("FAIL: under " + MIN * 100 + "%"); process.exit(1); }
console.log("ALL OK");
