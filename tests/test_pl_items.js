/* Polish for every item name, description and tooltip (data-driven).
   Loads the whole game the way index.html does, Polish on, new campaign on (our own names), and runs every data table and
   name generator through what the screen actually shows (the screen translator I18N.tr, then WORLDNAMES.rn):
   items (all of D.ITEMS incl. the gear mod families and uniques, enchanted "X of Y" gear, tempered "+N"), item / spell /
   perk / skill / shout / power / effect tooltips, spells, perks, enchantments, foes, races, standing stones, skills,
   achievements, trinkets, pouches, potion effects. Fails when a line a Polish player reads still has English in it
   (proper names from NAMES2.md / worldnames are allowed), has {placeholders} / NaN / undefined, or when a generated
   Polish gear name has an adjective that doesn't agree with its noun ("Żelazna Miecz").
     node test_pl_items.js            -> counts per area, fails on any problem
     node test_pl_items.js --dump F   -> also writes every problem to file F (JSON)
   W=/path/to/game/ for another game folder. */
const fs = require("fs"), path = require("path"), vm = require("vm");
const W = process.env.W || path.join(__dirname, "../game/");

const LOADERR = [];
// ---------------------------------------------------------------- load the game (Polish, new campaign)
function load() {
  const html = fs.readFileSync(W + "index.html", "utf8");
  const files = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]).filter((f) => !/^http/.test(f));
  const store = { rotn_prefs: JSON.stringify({ lang: "pl" }), rotn_nc2: "1" };
  const c = { process: { env: {} }, console: { log() {}, warn() {}, error() {}, info() {}, debug() {} }, Math: Object.create(Math), Date, JSON, Float64Array, Float32Array, Uint8Array, Uint8ClampedArray, Int32Array, Uint16Array, Int16Array, Uint32Array,
    Object, Array, Set, Map, WeakMap, WeakSet, Proxy, Reflect, Number, String, RegExp, Symbol, Promise, Error, TypeError, structuredClone, performance: { now: () => 0 },
    setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0, matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }), location: { search: "?released&nosamples", hash: "", href: "http://x/?released&nosamples" },
    navigator: { language: "pl-PL", languages: ["pl-PL"] }, localStorage: { getItem: (k) => store[k] ?? null, setItem(k, v) { store[k] = String(v); }, removeItem(k) { delete store[k]; } } };
  let a = 99; c.Math.random = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
  c.window = c; c.globalThis = c;
  vm.createContext(c);
  for (const f of files) {
    if (!fs.existsSync(W + f) || /^(p2pnet|servernet)\.js$/.test(f)) continue;   // no network from a test
    try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^(const|let|class) (\w+)/gm, (m, k, n) => (k === "class" ? `var ${n} = class ${n}` : `var ${n}`)), c, { filename: f }); } catch (e) { LOADERR.push(f + ": " + String(e.message).slice(0, 90)); }
  }
  try { if (c.CAMPAIGN2 && c.CAMPAIGN2.set) c.CAMPAIGN2.set(true); } catch (e) { /* fine */ }
  try { if (c.NAMES && c.NAMES.apply) c.NAMES.apply(); } catch (e) { /* fine */ }
  try { if (c.GEARMOD && c.GEARMOD.build) c.GEARMOD.build(); } catch (e) { /* fine */ }
  c.I18N.setSex("m");
  return c;
}

// ---------------------------------------------------------------- what the player reads
function shower(c) {
  const I = c.I18N, WN = c.WORLDNAMES;
  const camp = (() => { try { return !!(WN && WN.on()); } catch (e) { return false; } })();
  const one = (t) => {
    const s = String(t).replace(/\s+/g, " ").trim(); if (!s) return "";
    let v = s; try { const r = I.tr(s); if (r != null) v = r; } catch (e) { /* keep */ }
    if (camp) try { v = WN.rn(v, "pl"); } catch (e) { /* keep */ }
    return v;
  };
  const ent = (x) => x.replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
  // HTML: each text node (and title / aria-label) on its own, like the screen translator does
  const html = (h) => {
    const out = [];
    const s = String(h).replace(/<(script|style)[\s\S]*?<\/\1>/gi, "");
    for (const m of s.matchAll(/\b(?:title|aria-label|placeholder)="([^"]*)"/g)) out.push([ent(m[1]), one(ent(m[1]))]);
    for (const t of s.split(/<[^>]*>/)) { const x = ent(t).trim(); if (x.length >= 2) out.push([x, one(x)]); }
    return out.filter((x) => x[1]);
  };
  return { one, html, camp };
}

// ---------------------------------------------------------------- English detector
function detector(c, more) {
  const I = c.I18N;
  const tok = (s) => String(s).match(/\p{L}[\p{L}']*\p{L}|\p{L}/gu) || [];
  const EN = new Set(), PLW = new Set();
  for (const [k, v] of Object.entries(I.PL)) { if (typeof v !== "string") continue; for (const w of tok(k)) EN.add(w.toLowerCase()); for (const w of tok(v)) PLW.add(w.toLowerCase()); }
  // every English word the sweep read (a source line that is plainly English: it has an English small word, or the screen changed it)
  for (const [en, pl] of more || []) if (!/[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/.test(en) && (en !== pl || /\b(the|of|and|to|your|you|with|for|in|on|at|is|it|a|an)\b/i.test(en))) for (const w of tok(en)) EN.add(w.toLowerCase());
  // proper names: NAMES2.md (old and new, both languages), worldnames, the names table
  const ALLOW = new Set();
  try { for (const line of fs.readFileSync(path.join(W, "../NAMES2.md"), "utf8").split("\n")) if (line.startsWith("|")) for (const w of tok(line)) ALLOW.add(w.toLowerCase()); } catch (e) { /* fine */ }
  try { for (const e of c.WORLDNAMES_DATA || []) for (const w of tok(e.slice(1, 5).join(" "))) ALLOW.add(w.toLowerCase()); } catch (e) { /* fine */ }   // the name columns, not the notes
  // words that are Polish too, and Polish words the English list happens to share
  for (const w of "a i o u w z na do to po od za ze we no on ona ono oni nie tak lub ale jak co czy mi mu go jej ich ja ty my wy pan".split(" ")) PLW.add(w);
  for (const w of "ok hp xp npc ai si pc aldmeris gro shub orsinium hist".split(" ")) ALLOW.add(w);   // a few lore names kept as they are
  const SURE = new Set("the of and with your you from into their this that when for are its has have will can".split(" "));
  for (const w of "baron lady lord".split(" ")) PLW.add(w);
  const english = (s, person) => {
    const bad = [];
    for (const [i, w] of tok(s).entries()) {
      if (person && i === 0) continue;   // a person's given name
      const l = w.toLowerCase();
      if (SURE.has(l)) { bad.push(w); continue; }
      if (l.length < 3 || ALLOW.has(l) || PLW.has(l)) continue;
      if (EN.has(l)) bad.push(w);
    }
    return bad;
  };
  return { english };
}

// ---------------------------------------------------------------- Polish agreement for gear names (adjective + noun)
const NOUN = { m: "Miecz Sztylet Topór Młot Łuk Kostur Pierścień Naszyjnik Amulet Kaptur Diadem Hełm Pancerz Napierśnik Kirys Bełt Puklerz Kolczyk Wisior Kij Szpon Pas Płaszcz Toporek Bastard Kiścień Sejmitar Tasak Nóż Oszczep Trzonek Czekan Kord Rapier Pałasz Bicz Nagolennik Kapelusz Kołczan",
  f: "Tarcza Zbroja Buława Szata Korona Obręcz Strzała Kusza Włócznia Halabarda Szabla Maczuga Brygantyna Kolczuga Przyłbica Czapka Opaska Bransoleta Peleryna Kamizelka Szpada Siekiera Kosa Laska Różdżka Glewia",
  p: "Buty Rękawice Karwasze Nagolenniki Naramienniki Szaty Trzewiki Kozaki Rękawiczki Ochraniacze" };
const GENDER = {}; for (const [g, l] of Object.entries(NOUN)) for (const w of l.split(" ")) GENDER[w.toLowerCase()] = g;
const ADJ = /^(\p{Lu}?\p{Ll}+?)(ny|na|ne|ni|wy|wa|we|wi|ki|ka|kie|ty|ta|te|ły|ła|łe|ry|ra|re|sty|sta|ste|zy|za|ze|dy|da|de|ży|ża|że|cy|ca|ce|gi|ga|gie|chy|cha|che|my|ma|me|py|pa|pe|by|ba|be|ji|ja|je|ci|cia|cie|ni|nia|nie|ski|ska|skie|cki|cka|ckie|owy|owa|owe)$/u;
function agree(name) {
  const w = String(name).split(/\s+/);
  for (let i = 0; i + 1 < w.length; i++) {
    const g = GENDER[w[i + 1].toLowerCase()]; if (!g) continue;
    const a = w[i]; if (!ADJ.test(a) || GENDER[a.toLowerCase()]) continue;
    const end = a.toLowerCase();
    const m = /(y|i)$/.test(end), f = /a$/.test(end), np = /e$/.test(end);
    if (!(m || f || np)) continue;
    if ((g === "m" && !m) || (g === "f" && !f) || (g === "p" && !np)) return `${a} ${w[i + 1]}`;
  }
  return null;
}

// ---------------------------------------------------------------- everything the player can read about things
function collect(c) {
  const S = shower(c), out = [];
  const D = c.D, G = c.G;
  const push = (area, key, en, shown) => { for (const x of [].concat(shown)) if (x) out.push(Array.isArray(x) ? { area, key, en: x[0].slice(0, 400), pl: x[1] } : { area, key, en: String(en).slice(0, 400), pl: x }); };
  let txt = (area, key, en) => { if (en == null || typeof en !== "string" || !/[A-Za-z]{2}/.test(en)) return; push(area, key, en, /<[a-z/][^>]*>/i.test(en) ? S.html(en) : S.one(en)); };
  let s = null;
  try { s = G.newSave("Alfa", "Tester", "nord"); s.level = 40; } catch (e) { /* fine */ }
  const TT = c.TIP, tip = (area, key) => { if (!TT) return; let h = null; try { h = TT.html(key, s); } catch (e) { /* fine */ } if (h) push(area, key, h, S.html(h)); };
  // items: every row in D.ITEMS (the gear mod builds its families into it), name + description + tooltip
  const inner = D.ITEMS;
  const ids = Object.keys(inner);
  for (const id of ids) {
    const it = inner[id]; if (!it) continue;
    const area = id.startsWith("mg") ? "gear families" : it.slot === "weapon" || it.damage != null ? "weapons" : it.armor != null || ["head", "chest", "hands", "feet", "shield", "ring", "neck"].includes(it.slot) ? "armour+jewellery" : /potion|poison/.test(it.type || id) ? "potions+poisons" : it.type === "ingredient" || it.ingredient ? "ingredients" : it.type === "book" || /book|note|letter/.test(it.type || "") ? "books+notes" : it.type === "food" || it.food ? "food" : "misc items";
    txt(area, "item:" + id, it.name);
    if (it.name && (it.slot === "weapon" || it.armor != null)) push(area, "item+3:" + id, it.name, S.one(c.NAMES ? c.NAMES.improved(it.name, { tq: 3 }) : it.name + " +3"));
    txt(area + " (desc)", "desc:" + id, it.desc);
    tip(area + " (tooltip)", "item:" + id);
  }
  // enchanted gear made on demand: every effect on a sword, a bow, a helmet, armour, boots, gauntlets, a shield, a ring, a necklace
  const E = c.ENCH;
  if (E) {
    const wb = ["iron_sword", "steel_greatsword", "hunting_bow", "iron_dagger", "steel_mace", "iron_war_axe", "steel_battleaxe", "iron_warhammer"].filter((b) => inner[b]);
    const ab = ["iron_helmet", "leather_armor", "iron_boots", "hide_bracers", "iron_gauntlets", "iron_shield", "steel_armor", "mage_robes"].concat(ids.filter((k) => ["ring", "neck"].includes(inner[k].slot)).slice(0, 3)).filter((b) => inner[b]);
    for (const eff of Object.keys(E.WEAPON)) for (const b of wb) { const id = `ench|${b}|${eff}|10|500`, it = D.ITEMS[id]; if (it) { txt("enchanted gear", id, it.name); tip("enchanted gear (tooltip)", "item:" + id); } }
    for (const eff of Object.keys(E.ARMOR)) for (const b of ab) { const it0 = inner[b]; const id = `ench|${b}|${eff}|10|0`, it = D.ITEMS[id]; if (it) { txt("enchanted gear", id, it.name); tip("enchanted gear (tooltip)", "item:" + id); } }
    for (const [k, v] of Object.entries(E.WEAPON)) { txt("enchantments", "ench:" + k, v[0]); for (const x of v) if (typeof x === "string" && /\s/.test(x) && !/^(the |skill:)/.test(x)) txt("enchantments", "ench:" + k, x.replace(/\{m\}/g, "10")); }
    for (const [k, v] of Object.entries(E.ARMOR)) { txt("enchantments", "ench:" + k, v[0]); for (const x of v) if (typeof x === "string" && /\s/.test(x) && !/^(the |skill:)/.test(x)) txt("enchantments", "ench:" + k, x.replace(/\{m\}/g, "10")); }
  }
  // spells, shouts, powers
  for (const [id, sp] of Object.entries(D.SPELLS || {})) { txt("spells", "spell:" + id, sp.name); txt("spells", "spell:" + id, sp.desc); tip("spells (tooltip)", "spell:" + id); }
  for (const [id, sh] of Object.entries(D.SHOUTS || {})) { txt("shouts", "shout:" + id, sh.name); txt("shouts", "shout:" + id, sh.desc); tip("shouts (tooltip)", "shout:" + id); }
  for (const [id, p] of Object.entries(D.POWERS || (c.POWERS && c.POWERS.LIST) || {})) { if (!p) continue; txt("powers", "power:" + id, p.name); txt("powers", "power:" + id, p.desc); tip("powers (tooltip)", "power:" + id); }
  // perks: every tree
  const P = c.PERKS;
  if (P) for (const [sk, tree] of Object.entries(P.TREES || {})) {
    txt("skills", "skill:" + sk, sk); tip("skills (tooltip)", "skill:" + sk);
    for (const row of tree || []) { const [id, name, , , , desc] = Array.isArray(row) ? row : [row.id, row.name, 0, 0, 0, row.desc]; txt("perks", "perk:" + id, name); txt("perks", "perk:" + id, String(desc || "").replace(/\s*\[[^\]]*\]\s*$/, "")); /* the perk screens drop the [OURS] tag */ tip("perks (tooltip)", "perk:" + id); }
  }
  // races, standing stones, foes, achievements, trinkets, pouches, potion effects, intents
  for (const [id, r] of Object.entries(D.RACES || {})) { txt("races", "race:" + id, r.name); txt("races", "race:" + id, r.desc); txt("races", "race:" + id, r.power); }
  for (const [id, st] of Object.entries(D.STONES || D.STANDING_STONES || {})) { txt("stones", "stone:" + id, st.name); txt("stones", "stone:" + id, st.desc); }
  for (const e of D.ENCOUNTERS || []) { txt("foes", "foe:" + e.name, e.name); txt("foes", "foe:" + e.name, e.desc); for (const ab of e.abilities || []) { txt("foes", "foe:" + e.name, typeof ab === "string" ? ab : ab.name); } }
  for (const a of (c.ACH && c.ACH.LIST) || []) { txt("achievements", "ach:" + a.id, a.name); txt("achievements", "ach:" + a.id, a.desc); }
  if (c.TRINKETS) for (const [id, d] of Object.entries(c.TRINKETS.DEFS || {})) { txt("trinkets", "trinket:" + id, d.name); txt("trinkets", "trinket:" + id, d.desc); try { for (const l of c.TRINKETS.detailLines(id) || []) txt("trinkets", "trinket:" + id, l); } catch (e) { /* fine */ } }
  if (c.POUCHES) for (const id of Object.keys(c.POUCHES.LIST || {})) { try { txt("pouches", "pouch:" + id, c.POUCHES.descOf(id)); } catch (e) { /* fine */ } }
  if (c.POTIONFX) for (const [id, k] of Object.entries(c.POTIONFX.KINDS || {})) { if (k && typeof k === "object") { txt("potion effects", "pfx:" + id, k.name); txt("potion effects", "pfx:" + id, k.desc); } }
  // every other table with names and descriptions players read: strings anywhere inside them that look like words
  // ([en, pl] pairs and {en, pl} objects: the Polish one is what shows)
  const PLCH = /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/;
  const looks = (x) => /[A-Za-z]{2}/.test(x) && !/^[a-z0-9_:|.\/-]+$/.test(x) && !/^[A-Z0-9_]+$/.test(x) && !/[{}<>=;]|=>|\.(js|png|webp|mp3)\b|^#|^https?:/.test(x) && (/\s/.test(x) || /^[A-Z][a-z']+$/.test(x));
  const seen = new WeakSet();
  const walk = (area, key, v, d) => {
    if (v == null || d > 6) return;
    if (typeof v === "string") { if (looks(v)) txt(area, key, v); return; }
    if (typeof v !== "object" || seen.has(v)) return; seen.add(v);
    if (Array.isArray(v)) {
      if (v.length === 2 && typeof v[0] === "string" && typeof v[1] === "string" && (PLCH.test(v[1]) || /^[A-ZĄĆĘŁŃÓŚŹŻ]/.test(v[1]) && /^[A-Z]/.test(v[0]) && v[0] !== v[1])) { if (looks(v[1])) push(area, key, v[0], S.one(v[1])); return; }
      v.slice(0, 3000).forEach((x) => walk(area, key, x, d + 1)); return;
    }
    if (typeof v.en === "string" && typeof v.pl === "string") { push(area, key, v.en, S.one(v.pl)); return; }
    for (const [k, x] of Object.entries(v).slice(0, 3000)) { if (/^(pl|code|id|ids|key|keys|icon|ic|img|art|css|cls|sfx|snd|tag|tags|flag|flags|kind|type|slot|skill|item|items|mat|mats|req|needs|look|col|color|anim|fx|pfx|on|where|biome|src|file|pal|act|acts|hide|subs|sections)$/i.test(k)) continue; walk(area, key + "." + k, x, d + 1); }
  };
  const TABLES = { achievements: [c.ACH && c.ACH.LIST], "stones+powers+shouts": [c.POWERS && c.POWERS.STONES, c.POWERS && c.POWERS.RACE, c.POWERS && c.POWERS.SHOUTS, c.POWERS && c.POWERS.ROAD_SHOUTS, c.SHOUTS2 && c.SHOUTS2.NEW],
    "races": [c.RACEFX && c.RACEFX.LIST, c.RACEFX && c.RACEFX.LORE, c.CHARGEN_ORIGINS, c.ORIGINS], "food+cooking": [c.COOK && c.COOK.FOOD, c.COOK && c.COOK.RECIPES, c.COOK && c.COOK.FISH],
    "ingredients": [c.GATHER && c.GATHER.NEW_ING], "hunting": [c.HUNT && c.HUNT.PREY, c.HUNTMOD && c.HUNTMOD.CARCASS, c.HUNTMOD && c.HUNTMOD.TROPHY, c.HUNTMOD && c.HUNTMOD.FUR],
    "careers": [c.JOBSMOD && c.JOBSMOD.CAREERS], "homes+decor": [c.HOMESMOD && c.HOMESMOD.ROOMS, c.HOMESMOD && c.HOMESMOD.DECOR, c.HSROOMS && c.HSROOMS.ROOMS, c.HOMESTEAD && c.HOMESTEAD.WINGS],
    "status icons": [c.FXICONS && c.FXICONS.TYPES], "unlocks": [c.UNLOCKS && c.UNLOCKS.TABLE, c.FEATLOCK && c.FEATLOCK.FEATS], "perks2x": [c.PERKS2X && c.PERKS2X.LIST],
    "factions": [c.SIDES && c.SIDES.LIST], "rarity": [c.RARITY && c.RARITY.NAME], "treasure": [c.TREASURE && c.TREASURE.RELICS, c.TREASURE && c.TREASURE.COLLECTORS],
    "museum": [c.MUSEUM && c.MUSEUM.TOWN], "districts": [c.TDIST && c.TDIST.KINDS, c.TDIST && c.TDIST.LIST], "names table": [c.NAMES && c.NAMES.TABLES],
    "foes": [D.ENCOUNTERS], "foe perks": [c.FOEPERKS && c.FOEPERKS.ARCH], "skill info": [c.SKILLINFO && c.SKILLINFO.INFO], "conditions": [D.CONDITIONS, D.BASIC_ACTIONS, D.PRESETS] };
  const CG = c.I18N_CHARGEN || {};
  const txt0 = txt;
  for (const [area, list] of Object.entries(TABLES)) for (const t of list) if (t) {
    if (area === "races") { txt = (a, k, en) => { if (typeof en === "string" && CG[en]) push(a, k, en, S.one(CG[en])); else txt0(a, k, en); }; walk(area, area, t, 0); txt = txt0; }
    else walk(area, area, t, 0);
  }
  // shop rows: the short line under every item's name, and why a price is up or down ("+15%: magic goods are scarce here")
  for (const id of ids) { let st = null; try { st = G.itemStats(id); } catch (e) { /* fine */ } if (st) txt("shop rows", "stats:" + id, st + " · 2 wt"); }
  const EC = c.ECON;
  if (EC) for (const cat of Object.keys(EC.LABEL || {})) for (const why of [`local ${EC.LABEL[cat]}`, `${EC.LABEL[cat]} are scarce here`]) for (const extra of ["", ", short supply today", ", a glut today", ", a caravan brought some", ", players are buying it up", ", players have been selling it"]) txt("shop rows", "econ:" + cat, `+15%: ${why}${extra}`);
  const some = ids.filter((k) => !k.includes("|")).filter((_, i) => i % 97 === 0).slice(0, 6).map((k) => inner[k].name);
  for (const w of ["is in town", "just left"]) txt("shop rows", "caravan", `\ue13b Akhira's caravan ${w}: ${some.join(", ")} are cheaper.`);
  // career ranks (bard, merchant, hunter)
  const JM = c.JOBSMOD; if (JM && JM.rankName) for (const cr of JM.CAREERS || []) for (let r = 1; r <= 8; r++) { let n = null; try { n = JM.rankName(cr, r); } catch (e) { break; } if (!n) break; txt("careers", "rank:" + cr + r, n); }
  // researched spells: every school × effect × shape gets a generated Polish name ("Ogień: wybuch (adept)")
  const SR = c.SPELLRESEARCH;
  if (s && SR && SR.design) for (const [eff, e] of Object.entries(SR.EFFECTS || {})) for (const shape of e[6] || []) { let d = null; try { d = SR.design(s, { school: e[1], effect: eff, shape }); } catch (x) { /* fine */ } if (d && d.pl) push("spell research", "research:" + eff + ":" + shape, d.name, S.one(d.pl)); }
  // the spell info card (Magic menu, spellbook, shops) and the foe card's perk line
  if (s && c.MAGIC && c.MAGIC.infoHTML) for (const id of Object.keys(D.SPELLS || {})) { let h = null; try { h = c.MAGIC.infoHTML(s, id); } catch (e) { /* fine */ } if (h) push("spell info card", "spellinfo:" + id, h, S.html(h)); }
  if (c.FOEPERKS && c.FOEPERKS.html) for (const e of D.ENCOUNTERS || []) { let h = null; try { h = c.FOEPERKS.html(e); } catch (e2) { /* fine */ } if (h) push("foe cards", "foeperks:" + e.name, h, S.html(h)); }
  for (const id of ids) { const it = inner[id]; if (it && Array.isArray(it.effects)) for (const ef of it.effects) if (typeof ef === "string") txt("ingredients", "ingeff:" + id, ef); }
  if (s && TT) for (const k of ["health", "magicka", "stamina", "armor", "damage", "gold", "carry", "level"]) { tip("stats (tooltip)", "stat:" + k); tip("stats (tooltip)", "cur:" + k); }
  return out;
}

// ---------------------------------------------------------------- check
function check(c) {
  const list = collect(c), det = detector(c, list.map((e) => [e.en, e.pl])), probs = [], byArea = {};
  const seen = new Set();
  for (const e of list) {
    const k = e.area + "\u0001" + e.pl; if (seen.has(k)) continue; seen.add(k);
    const A = (byArea[e.area] ||= { n: 0, bad: 0 }); A.n++;
    const why = [];
    const en = det.english(e.pl, /npc\.name$/.test(e.key)); if (en.length) why.push("english: " + [...new Set(en)].slice(0, 6).join(" "));
    if (/\{\w+(:\w+)?\}|\bNaN\b|\bundefined\b|\bnull\b|\[object /.test(e.pl)) why.push("broken value");
    if (/^(item|item\+3|ench\|)/.test(e.key) || e.area === "enchanted gear" || e.area === "gear families") { const a = agree(e.pl); if (a) why.push("agreement: " + a); }
    if (why.length) { A.bad++; probs.push({ ...e, why: why.join("; ") }); }
  }
  return { probs, byArea, total: list.length };
}

if (require.main === module) {
  const c = load(), r = check(c);
  console.log(`Polish items/descriptions/tooltips: ${Object.values(r.byArea).reduce((a, b) => a + b.n, 0)} distinct lines checked`);
  for (const [a, v] of Object.entries(r.byArea).sort((x, y) => y[1].bad - x[1].bad)) console.log(`  ${a.padEnd(30)} ${String(v.bad).padStart(5)} bad of ${v.n}`);
  const i = process.argv.indexOf("--dump"); if (i > 0) fs.writeFileSync(process.argv[i + 1], JSON.stringify(r.probs, null, 1));
  for (const p of r.probs.slice(0, 25)) console.log("FAIL", p.area, "·", p.key, "·", JSON.stringify(p.pl).slice(0, 160), "·", p.why);
  console.log(r.probs.length ? `FAILED: ${r.probs.length} lines still not right in Polish` : "pl items ok");
  process.exit(r.probs.length ? 1 : 0);
}
module.exports = { LOADERR, load, collect, check, agree, detector };
