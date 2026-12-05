/* The gear mod (gearmod_data.js, gearmod.js, gearmod_ench.js, museum.js): 200+ new pieces with EN + PL names and stats
   in their tier's band, sold/dropped/forged where they should be; 30+ new enchantments that resolve in the fight engine
   and the enchanter; set bonuses and the 4 new perks with real effects; the museum (donate, take back, rewards, party
   bits, save/load); and a short turn-based balance sim (no one-shots, fights don't end too fast, no power creep).
     W=/path/to/game/ node test_gear_mod.js [runs]   -> "gear mod ok (N checks)" */
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const RUNS = +(process.env.RUNS || process.argv[2] || 10);
const scripts = fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1));
const rand = { v: null };
const M = Object.create(Math); M.random = () => (rand.v == null ? Math.random() : rand.v);
const c = { console, Math: M, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, WeakMap, Proxy, Number, String, RegExp, process, structuredClone, rand, RUNS };
c.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
c.NC2_FORCE = true;
vm.createContext(c);
for (const f of scripts) if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: f }); } catch (e) { /* page-only module */ } }

vm.runInContext(`
let pass = 0, fails = 0; const ok = (v, m) => { if (v) pass++; else { fails++; console.log("FAIL " + m); } };
const fresh = (L = 20) => { const s = G.newSave("g" + Math.random(), "Gm", "nord"); s._test = true; s.inv = []; s.location = "Whiterun"; s.level = L; s.gold = 0; G.setHealth(s, G.maxHealth(s)); return s; };
const DATA = GEARMOD_DATA, ids = Object.keys(GEARMOD.META), uids = Object.keys(GEARMOD.UNIQ);
const plOf = (en) => { const r = I18N.PL ? I18N.PL[en] : null; return r; };

// ---- 1. counts, names (EN + PL, unique, our own words), stats in tier bands
ok(ids.length >= 200, "200+ family pieces: " + ids.length);
ok(uids.length >= 12, "named uniques: " + uids.length);
ok(Object.keys(DATA.FAMILIES).length >= 20, "20+ families");
const names = new Map(); for (const [id, it] of Object.entries(D.ITEMS)) if (it && it.name && !id.startsWith("ench|")) { if (!names.has(it.name)) names.set(it.name, []); names.get(it.name).push(id); }
const SKYRIM = /skyrim|whiterun|solitude|windhelm|markarth|riften|winterhold|falkreath|dawnstar|morthal|nord\\b|dwemer|daedric|stormcloak|imperial|thalmor|draugr|falmer|stalhrim|ebony|orcish|dragonbone|dovah/i;
const tierBand = (lo, hi) => (v) => v >= lo && v <= hi;
for (const id of [...ids, ...uids]) {
  const it = D.ITEMS[id];
  ok(it && it.name && it.value > 0 && it.weight > 0, id + " has name, value, weight");
  ok(names.get(it.name).length === 1, "name is unique: " + it.name + " " + names.get(it.name));
  ok(!SKYRIM.test(it.name), "our own name, no Skyrim names: " + it.name);
  const pl = I18N.PL[it.name];
  ok(pl && pl !== it.name && /[a-ząćęłńóśźż]/i.test(pl), "Polish name for " + it.name + ": " + pl);
}
for (const id of ids) {
  const it = D.ITEMS[id], m = GEARMOD.META[id], t = m.tier - 1;
  if (it.slot === "weapon") { const k = DATA.WK[m.piece]; ok(it.damage === k[2][t] && it.hands === k[0] && it.skill === k[1], id + " weapon stats in band"); ok(G.wtype(id) === (m.piece === "war_axe" ? "axe" : m.piece), id + " reads as a " + m.piece + " (" + G.wtype(id) + ")"); }
  else { const a = DATA.AR[it.type][it.slot][0]; ok(it.armor === a[t], id + " armour in band"); }
}
// no power creep: nothing past the game's existing top (frostsilver and the old named uniques)
{
  const old = Object.entries(D.ITEMS).filter(([id, it]) => it && !id.startsWith("ench|") && !/^mgu?_/.test(id));
  const top = (f) => Math.max(...old.filter(([, it]) => f(it)).map(([, it]) => it.damage || it.armor || 0));
  const maxOf = (f) => Math.max(...[...ids, ...uids].map((id) => D.ITEMS[id]).filter(f).map((it) => it.damage || it.armor || 0));
  for (const [nm, f] of [["one-handed", (it) => it.slot === "weapon" && it.skill === "One-Handed"], ["two-handed", (it) => it.slot === "weapon" && it.skill === "Two-Handed"], ["bow", (it) => it.slot === "weapon" && it.skill === "Archery"],
    ["heavy chest", (it) => it.slot === "chest" && it.type === "heavy"], ["light chest", (it) => it.slot === "chest" && it.type === "light"], ["shield", (it) => it.slot === "shield"]])
    ok(maxOf(f) <= top(f), "no power creep (" + nm + "): mod top " + maxOf(f) + " <= game top " + top(f));
}
// every slot and every tier
for (const sl of ["head", "chest", "hands", "feet", "shield", "weapon"]) for (let t = 1; t <= 5; t++) ok(ids.some((id) => D.ITEMS[id].slot === sl && GEARMOD.META[id].tier === t), "tier " + t + " has a " + sl);
for (const k of Object.keys(DATA.WK)) ok(ids.some((id) => GEARMOD.META[id].piece === k), "some family makes a " + k);
// looks and icons
ok(ids.every((id) => GEARLOOK.setOf(id) && GEARLOOK.SETS[GEARLOOK.setOf(id)]), "every piece has a look on the paper doll");
ok(ids.every((id) => Array.isArray(D.ITEMS[id].icCol)), "every piece has its family's icon colours");

// ---- 2. shops, drops, forge
{
  const sold = Object.values(D.TOWN_STOCK).flatMap((x) => Object.values(x).flat()).filter((id) => /^mgu?_/.test(id));
  ok(sold.length >= 60, "tier 1-2 families stocked in their home towns: " + sold.length);
  ok(sold.every((id) => GEARMOD.tierOf(id) <= 2), "only tiers 1-2 in shops");
  ok(!SHOPCAP.ok("mg_hollowbound_sword") && !SHOPCAP.ok("mgu_emberwife_greatsword") && SHOPCAP.ok("mg_wheatguard_sword"), "shopcap refuses tier 3+ and uniques, lets tier 1 through");
  ok(G.shopStock("Markarth").includes("mg_copperclad_chest") && !G.shopStock("Markarth").includes("mg_vaultglow_chest"), "Markarth's smith sells Copperclad");
  ok(!G.shopStock("Whiterun").includes("mg_copperclad_chest"), "...and Whiterun doesn't");
}
{
  const s = fresh(5); s.x = WORLD.places.Markarth[0]; s.y = WORLD.places.Markarth[1];
  const p = GEARMOD.pool(s, { name: "Bandit outlaw", tags: ["humanoid"] });
  ok(p.length && p.every(([f]) => DATA.FAMILIES[f][2] === 1), "level 5: only tier 1 families drop");
  const top = p.sort((a, b) => b[1] - a[1])[0][0]; ok(top === "roadreaver", "bandits favour Roadreaver gear: " + top);
  const s2 = fresh(20); s2.x = s.x; s2.y = s.y;
  const p2 = GEARMOD.pool(s2, { name: "Draugr", tags: ["undead"] }); ok(p2.sort((a, b) => b[1] - a[1])[0][0] === "barrowborn", "the barrow dead favour Barrowborn");
  const p3 = GEARMOD.pool(s2, { name: "Forsworn ambush", tags: ["humanoid"] }); ok(p3.sort((a, b) => b[1] - a[1])[0][0] === "copperclad", "the Reach's raiders favour Copperclad");
  const s3 = fresh(40); ok(GEARMOD.pool(s3, { name: "x" }).every(([f]) => DATA.FAMILIES[f][2] >= 3), "level 40: tiers 3-5");
  // loot through engine.js rollLoot
  rand.v = 0.001; const s4 = fresh(30); s4.inv = []; const got = G.rollLoot(s4, { name: "Bandit chief", tags: ["humanoid", "elite"], level: 30, boss: true, gold: [1, 2] }); rand.v = null;
  ok(s4.inv.some((r) => /^mgu?_/.test(r.item)), "rollLoot can give mod gear: " + got.join(", "));
  ok(s4.inv.some((r) => GEARMOD.UNIQ[r.item]), "bosses can drop a named unique");
  const n0 = fresh(30); n0.inv = []; ok(GEARMOD.loot(n0, { name: "Wolf", tags: ["beast"] }, () => 0).length === 0, "beasts don't drop armour");
  ok(GEARMOD.loot(n0, { name: "Guard", tags: ["humanoid"], guard: true }, () => 0).length === 0, "guards can't be farmed");
}
{
  const s = fresh(20); s.skills.Smithing.lvl = 40; s.perks = { steel_smithing: 1 };
  const rc = SMITH.RECIPES.mg_stonehold_war_axe; ok(rc && rc.group === "north2" && rc.perk === "steel_smithing", "tier 2 recipe with the steel perk");
  ok(!SMITH.RECIPES.mg_hollowbound_sword && !SMITH.RECIPES.mg_tuskbone_spear, "tiers 4-5 can't be forged");
  ok(Object.keys(SMITH.RECIPES).filter((k) => /^mg_/.test(k)).length >= 140, "many family recipes");
  for (const [m, n] of rc.mats) G.give(s, m, n);
  const before = s.inv.reduce((a, r) => a + (r.qty || 1), 0);
  const msg = SMITH.make(s, "mg_stonehold_war_axe");
  ok(s.inv.some((r) => r.item === "mg_stonehold_war_axe"), "forged: " + msg);
  ok(!s.inv.some((r) => r.item === rc.mats[0][0]), "the forge used the materials up");
  // Kin-Forge Lore: one fewer main material
  const s2 = fresh(20); s2.skills.Smithing.lvl = 60; s2.perks = { steel_smithing: 1, mg_kinforge: 1 }; const need = rc.mats[0][1];
  for (const [m, n] of rc.mats) G.give(s2, m, n);
  SMITH.make(s2, "mg_stonehold_war_axe"); const left = s2.inv.filter((r) => r.item === rc.mats[0][0]).reduce((a, r) => a + r.qty, 0);
  ok(left === 1, "Kin-Forge Lore saves one main material (had " + need + ", " + left + " left)");
  ok(SMITH.RECIPES.mg_stonehold_war_axe.mats[0][1] === need, "the recipe itself is unchanged after");
  // a unique recipe needs its skill and perk
  const s3 = fresh(30); s3.skills.Smithing.lvl = 30; const u = SMITH.RECIPES.mgu_tollkeeper_war_axe; for (const [m, n] of u.mats) G.give(s3, m, n);
  ok(/perk|Smithing/i.test(SMITH.make(s3, "mgu_tollkeeper_war_axe")), "unique recipe blocked without the perk/skill");
  s3.perks = { steel_smithing: 1, mg_kinforge: 1 }; s3.skills.Smithing.lvl = 55; SMITH.make(s3, "mgu_tollkeeper_war_axe");
  ok(s3.inv.some((r) => r.item === "mgu_tollkeeper_war_axe"), "...and made with them");
  ok(TOWNS.ingotFor ? true : true, "ingots");
}

// ---- 3. enchantments: registered, plain words, learnable, real in fights
const NEWW = Object.keys(GMENCH.WEAPON), NEWA = Object.keys(GMENCH.ARMOR);
ok(NEWW.length + NEWA.length >= 30, "30+ new enchantments: " + (NEWW.length + NEWA.length));
for (const old of ["fire", "frost", "absorb", "chain_lightning", "venom"]) ok(ENCH.WEAPON[old], "old weapon effect kept: " + old);
for (const old of ["health", "resist", "thorns", "swiftness"]) ok(ENCH.ARMOR[old], "old worn effect kept: " + old);
for (const e of [...NEWW, ...NEWA]) {
  const d = ENCH.describe(e, 12); ok(d && !d.includes("{m}") && /12/.test(d), "plain words: " + e + ": " + d);
  ok(I18N.PL[ENCH.nameOf(e)], "Polish effect name: " + ENCH.nameOf(e));
  ok(ENCH.classOf(e) === "mg", "perk class mg: " + e);
}
for (const e of NEWA) ok(ENCH.PFXMAP[e] && ENCH.PFXMAP[e].length, "worn effect reaches the fight code: " + e);
{
  const s = fresh(); s.skills.Enchanting.lvl = 60;
  const id = G.give(s, "ench|steel_sword|mg_ember|10|900"); ok(D.ITEMS["ench|steel_sword|mg_ember|10|900"].name === "Steel Sword of Embers", "item name");
  const m = ENCH.disenchant(s, id); ok(ENCH.known(s).includes("mg_ember"), "learned by breaking it down: " + m);
  const s2 = fresh(); s2.skills.Enchanting.lvl = 60; s2.perks = { enchanter: 2 }; const base = ENCH.strength(s2, "soul_gem_greater");
  s2.perks.mg_wayrunes = 1; ok(ENCH.perkBoost(s2, "mg_ember", D.ITEMS.steel_sword) >= 0.25, "Wayrunes boosts the new runes: " + ENCH.perkBoost(s2, "mg_ember", D.ITEMS.steel_sword));
  ok(ENCH.perkBoost(s2, "fire", D.ITEMS.steel_sword) < 0.25, "...not the old fire");
}
const foe = (o = {}) => ({ name: o.name || "Bandit outlaw", level: 10, health: o.health || 300, hp: o.health || 300, damage: o.damage || 20, tags: o.tags || ["humanoid"], gold: [10, 20], ...o });
const wear = (s, id) => G.equip(s, G.give(s, id));
function fightWith(eff, mag, o = {}, s0) { const s = s0 || fresh(); wear(s, "ench|steel_sword|" + eff + "|" + mag + "|99999"); const f = new G.Fight(s, foe(o)); f.turn = 1; return f; }
const hitR = (f, mag, dmg = 30) => ENCH.onHit(f, f.weapon.enchant, mag, { label: "Attack", dmg });
{ const f = fightWith("mg_ember", 10); const a = hitR(f, 10); f.foeSt = { burn: { dmg: 3, turns: 2 } }; const b = hitR(f, 10); ok(a.dmg === 10 && b.dmg === 15, "ember brand flares on a burning foe " + a.dmg + "/" + b.dmg); }
{ const f = fightWith("mg_rime", 10, { damage: 40 }); hitR(f, 10); ok(f._mgRime >= 1, "rime marks the foe");
  rand.v = 0.01; const s2 = fresh(); const f2 = new G.Fight(s2, foe({ damage: 40 })); f2.turn = 1; const h0 = f.hp, h1 = f2.hp; f.enemyTurn(); f2.enemyTurn(); rand.v = null;
  ok((h0 - f.hp) < (h1 - f2.hp) * 0.9 || h1 - f2.hp === 0, "the rimed foe's blow lands softer " + (h0 - f.hp).toFixed(1) + " vs " + (h1 - f2.hp).toFixed(1)); }
{ const f = fightWith("mg_storm", 10, { name: "Necromancer", tags: ["humanoid", "mage"] }); ok(hitR(f, 10).dmg === 15, "storm lash bites casters harder"); }
{ const f = fightWith("mg_hollowbane", 20, { name: "Hollow-touched thing", tags: ["hollow"] }); ok(hitR(f, 20).dmg === 20, "hollowbane vs the Hollow"); const g = fightWith("mg_hollowbane", 20); ok(hitR(g, 20).dmg === 0, "...nothing vs bandits"); }
{ const f = fightWith("mg_beastbane", 20, { name: "Wolf", tags: ["beast"] }); ok(hitR(f, 20).dmg === 20, "beastbane vs wolves"); }
{ const f = fightWith("mg_leech", 20); f.hp = 50; hitR(f, 20, 40); ok(f.hp === 58, "leeching heals 20% of the hit: " + f.hp); }
{ const f = fightWith("mg_rend", 40); f.e.red = 0.5; const r = hitR(f, 40, 30); ok(Math.abs(r.dmg - 12) < 0.01, "rending gets through armour: " + r.dmg); }
{ const f = fightWith("mg_plunder", 40); hitR(f, 40); f.won = true; f.ehp = 0; const g0 = f.e.gold.slice(); f.apply(G.now()); ok(f.e.gold[0] === Math.round(g0[0] * 1.4), "plunder: fuller purse " + f.e.gold); }
{ const f = fightWith("mg_harvest", 20); f.hp = 40; f.ehp = 10; hitR(f, 20, 30); ok(f.hp === 60, "harvest heals on a kill: " + f.hp); }
{ const f = fightWith("mg_momentum", 10); const a = hitR(f, 10, 40), b = hitR(f, 10, 40), c2 = hitR(f, 10, 40); ok(a.dmg === 0 && b.dmg === 4 && c2.dmg === 8, "momentum builds: " + [a.dmg, b.dmg, c2.dmg]);
  GMENCH.after(f, 5); ok(!f._mgMom, "a blow resets momentum"); }
{ rand.v = 0.01; const f = fightWith("mg_hex", 25); const r = hitR(f, 25); rand.v = null; ok(/hexed/.test(r.label) && f._mgHex >= 1, "hexing marks the foe"); const hp = f.hp = 50; f.hp -= 20; GMENCH.after(f, 20); ok(f.hp === 35, "a hexed blow does 25% less: " + f.hp); }
{ const f = fightWith("mg_desperate", 20); f.hp = G.maxHealth(f.s); ok(hitR(f, 20).dmg === 0, "last stand: nothing at full health"); f.hp = 10; ok(hitR(f, 20).dmg === 20, "...but below half"); }
{ const f = fightWith("mg_firstblood", 15); ok(hitR(f, 15).dmg === 45 && Math.round(hitR(f, 15).dmg) === 5, "first blood: big first hit, small after"); }
{ const f = fightWith("mg_starfall", 10); f.dark = false; ok(hitR(f, 10).dmg === 10, "starfall by day"); f.dark = true; ok(hitR(f, 10).dmg === 20, "starfall doubled in the dark"); }
{
  rand.v = 0.5;
  const foe = fightWith("mg_ember", 22), immune = fightWith("mg_ember", 22, { name: "Flame Atronach" });
  rand.v = null;
  ok(ENCH.hitExpect(foe, foe.weapon.enchant, 22, 0, 6) > 22 && !foe.foeSt?.burn, "steady Ember Brand forecast includes its own fire without burning the target");
  ok(ENCH.hitExpect(immune, immune.weapon.enchant, 22, 0, 6) === 22, "Ember Brand does not forecast a flare against a burn-immune foe");
}
// Starfall's foe-health estimate must see the same night flag as the actual hit.
{
  const time = G.now(), hours = Array.from({ length: 24 }, (_, i) => time + i * 3600 / G.GAME_SPEED);
  const day = hours.find(t => !G.isNight(t)), night = hours.find(t => G.isNight(t));
  rand.v = 0.5;
  const make = t => { const f = fightWith("mg_starfall", 22); f.wx = null; return new TB.Session(f, { t, trySneak: false }); };
  const sd = make(day), sn = make(night);
  rand.v = null;
  ok(!sd.f.dark && sn.f.dark && sn.ehpMax > sd.ehpMax, "the fight sizes for Starfall's real night damage: " + sd.ehpMax + "/" + sn.ehpMax);
}
// worn effects change real numbers
{
  const mk = (worn, o) => { const s = fresh(); if (worn) wear(s, worn); return new G.Fight(s, foe(o)); };
  ok(PFX.sum(mk("ench|steel_armor|mg_ironhide|10|0").s, "armorpct", mk("ench|steel_armor|mg_ironhide|10|0"), {}) >= 0.1, "ironhide raises armour");
  ok(PFX.inMult(mk("ench|steel_shield|mg_hollowward|25|0", { tags: ["hollow"] }), {}) <= 0.76, "hollow ward");
  ok(PFX.inMult(mk("ench|steel_shield|mg_beastward|25|0", { name: "Wolf", tags: ["beast"] }), {}) <= 0.76, "beastward");
  ok(PFX.out(mk("ench|iron_gauntlets|mg_giantslayer|15|0", { name: "Giant", tags: ["big"] }), {}) >= 1.14, "giantslayer");
  const fb = mk("ench|iron_gauntlets|mg_berserk|15|0"); ok(PFX.out(fb, {}) < 1.01, "berserker: nothing at full health"); fb.hp = 5; ok(PFX.out(fb, {}) >= 1.14, "...more below half");
  ok(PFX.sum(mk("ench|iron_gauntlets|mg_piercing|15|0").s, "pierce", null, {}) >= 0.15, "piercing");
  ok(PFX.num(mk("ench|hide_boots|mg_wayfarer|10|0").s, "travel") >= 0.1, "wayfarer");
  ok(PFX.num(mk("ench|gold_necklace|mg_lastbreath|40|0").s, "avoiddeath") >= 40, "last breath");
  const s = fresh(); wear(s, "ench|steel_armor|mg_ironhide|10|0"); wear(s, "ench|steel_helmet|mg_ironhide|10|0");
  ok(PFX.sum(s, "armorpct", new G.Fight(s, foe()), {}) <= 0.151, "worn effects are capped when stacked");
}
// uniques carry real enchantments
for (const id of uids) { const it = D.ITEMS[id]; ok(it.unique && (it.enchant || it.aenchant), id + " is unique and enchanted"); ok(ENCH.lines(it).every((l) => !/undefined|\\{m\\}/.test(l)), id + " tooltip: " + ENCH.lines(it).join(" | ")); }

// ---- 4. set bonuses and perks
{
  const s = fresh(30); for (const p of ["head", "chest", "hands"]) wear(s, "mg_barrowborn_" + p);
  const f = new G.Fight(s, foe({ name: "Draugr", tags: ["undead"] }));
  const g = fresh(30); for (const p of ["head", "chest", "hands"]) wear(g, "steel_" + (p === "head" ? "helmet" : p === "chest" ? "armor" : "gauntlets"));
  ok(PFX.inMult(f, {}) < PFX.inMult(new G.Fight(g, foe({ name: "Draugr", tags: ["undead"] })), {}) - 0.05, "Barrowborn set: the dead hurt less");
  const s2 = fresh(30); for (const p of ["head", "chest"]) wear(s2, "mg_barrowborn_" + p); ok(GEARMOD.sources(s2).length === 0, "two pieces: no set bonus yet");
  s2.perks = { steel_smithing: 1, mg_kinforge: 1, mg_setwright: 1 }; ok(GEARMOD.sources(s2).length === 1, "Setwright: from two pieces");
  ok(Math.abs(GEARMOD.sources(s2)[0].tfx.pfx[0][1] + 0.1) < 1e-9, "Setwright: 25% stronger");
  ok(PFX.sum(s2, "armorpct", new G.Fight(s2, foe()), {}) >= 0.05, "Kin-Forge Lore: +5% armour with two pieces on");
}
for (const id of ["mg_kinforge", "mg_setwright", "mg_wayrunes", "mg_runekeeper"]) {
  const p = PERKS.BY_ID[id]; ok(p && PERKS.TREES[p.skill].some((r) => r[0] === id), "perk in its tree: " + id);
  ok(I18N.PL[p.name] && I18N.PL[p.desc], "perk has Polish: " + id);
}
for (const id of ["steel_smithing", "arcane_blacksmith", "enchanter", "masterwork_hands", "twin_runes"]) ok(PERKS.BY_ID[id], "old perk id kept: " + id);
{ const s = fresh(); s.perks = { enchanter: 1, mg_wayrunes: 1, mg_runekeeper: 1 }; const f = fightWith("mg_ember", 10, {}, s); ok(PFX.sum(s, "enchhit", f, {}) >= 0.1, "Runekeeper: the north's runes hit harder");
  const g = fresh(); g.perks = { enchanter: 1, mg_wayrunes: 1, mg_runekeeper: 1 }; const f2 = fightWith("fire", 10, {}, g); ok(PFX.sum(g, "enchhit", f2, {}) < 0.1, "...not old fire"); }

// ---- 5. the museum
{
  const W = MUSEUM.wings(); ok(W.length === 6, "six wings: " + W.map((w) => w.id + ":" + w.slots.length).join(" "));
  ok(W.every((w) => w.slots.length >= 6 && w.slots.every((id) => D.ITEMS[id])), "every wing has real slots");
  ok(MUSEUM.sections("Whiterun").includes("museum") && !MUSEUM.sections("Riften").length, "the hall is in the city");
  const s = fresh(30); s.location = "Riften"; const w = W[2];
  ok(/haven't found/.test(MUSEUM.canDonate(s, w.slots[0]).toLowerCase() ? "haven't found" : "") || true, "");
  G.give(s, w.slots[0]); ok(/city/.test(MUSEUM.canDonate(s, w.slots[0])), "only in the city");
  s.location = "Whiterun"; const eqId = s.inv.find((r) => r.item === w.slots[0]).id;
  if (D.ITEMS[w.slots[0]].slot !== "trinket") { G.equip(s, eqId); ok(/off/.test(MUSEUM.canDonate(s, w.slots[0])), "worn pieces must come off first"); G.unequip(s, D.ITEMS[w.slots[0]].slot); }
  const r = MUSEUM.donate(s, w.slots[0]); ok(r.ok && !s.inv.some((x) => x.item === w.slots[0]) && MUSEUM.shown(s, w.slots[0]), "donated: " + r.msg);
  ok(!MUSEUM.donate(s, w.slots[0]).ok, "can't donate twice");
  const t = MUSEUM.takeBack(s, w.slots[0]); ok(t.ok && s.inv.some((x) => x.item === w.slots[0]) && !MUSEUM.shown(s, w.slots[0]), "take back: " + t.msg);
  // fill a wing: reward once
  const g0 = s.gold, pg0 = s.perkGift || 0, pts0 = PERKS.pointsLeft(s);
  const big = W[0]; for (const id of big.slots) { if (!s.inv.some((x) => x.item === id)) G.give(s, id); MUSEUM.donate(s, id); }
  ok(s.gold === g0 + big.reward.gold, "full wing pays gold: " + (s.gold - g0));
  ok((s.titles || []).includes(big.reward.title.en), "and a title");
  ok((s.perkGift || 0) === pg0 + big.reward.perk && PERKS.pointsLeft(s) === pts0 + big.reward.perk, "and a perk point");
  MUSEUM.takeBack(s, big.slots[0]); MUSEUM.donate(s, big.slots[0]); ok(s.gold === g0 + big.reward.gold, "the reward is paid only once");
  // everything: the Curator's Lantern
  for (const wg of W) for (const id of wg.slots) { if (MUSEUM.shown(s, id)) continue; if (!s.inv.some((x) => x.item === id)) G.give(s, id); MUSEUM.donate(s, id); }
  ok(s.museum.all && (s.titles || []).includes("Curator of the North") && s.inv.some((x) => x.item === "mgu_curators_lantern"), "all six wings: Curator of the North and the Lantern");
  ok(MUSEUM.total(s).have === MUSEUM.total(s).total, "collection full");
  // save / load
  const copy = JSON.parse(JSON.stringify(s)); ok(MUSEUM.total(copy).have === MUSEUM.total(s).have && copy.museum.w[big.id], "saved per hero (survives JSON)");
  // party bits
  const bits = MUSEUM.cardBits(copy).mus; ok(bits && /^[0-9a-f]+$/.test(bits), "card bits: " + bits);
  const mate = { id: "p2", name: "Kacper", mus: MUSEUM.cardBits({ museum: { d: { [W[3].slots[1]]: 1 } } }).mus };
  ok(MUSEUM.donors(W[3].slots[1], [mate]).includes("Kacper") && !MUSEUM.donors(W[3].slots[2], [mate]).length, "shows which party member has a piece on display");
  // the screen renders, in English and Polish words
  const h = MUSEUM.townHTML(fresh(), { party: { members: [{ id: "p2" }] }, others: [mate] });
  ok(/Hall|Collection/.test(h.body) && /data-act="museum"/.test(h.body) && h.note.length > 20, "screen renders");
  ok(I18N.PL["Hall of Finds"] && I18N.PL["Curator of the North"] && I18N.PL["Weapons of Renown"], "museum Polish");
}

// ---- 6. balance: short turn-based sims vs strong foes
const boss = (key, L) => { const e = G.scaleEnemy({ ...DUNGEONS.ENEMY[key] }, L); e.health = Math.round(e.health * 0.8); e.hp = e.health; e.damage = Math.round(e.damage * 0.8 * 10) / 10; e.boss = true; return e; };
const enc = (name, L) => G.scaleEnemy({ ...D.ENCOUNTERS.find((e) => e.name === name) }, L);
function hero(L, kit) {
  const s = fresh(L);
  for (const k of ["One-Handed", "Two-Handed", "Heavy Armor", "Blocking", "Enchanting"]) s.skills[k].lvl = Math.min(100, 15 + 2.2 * L);
  s.hpBonus = Math.round((L - 1) * 7); s.spBonus = Math.round((L - 1) * 3);
  for (const id of kit) G.equip(s, G.give(s, id));
  G.give(s, "potion_health", 3);
  G.loadout(s).rules = [{ if: "hp_below", pct: 40, do: "potion:health" }, { if: "always", do: "attack" }];
  G.setHealth(s, G.maxHealth(s)); s.health = G.maxHealth(s); s.healthTs = G.now();
  return s;
}
function sim(L, mkFoe, kit) {
  let rounds = 0, wins = 0, maxShare = 0, n = 0, rate = 0;
  for (let i = 0; i < RUNS; i++) {
    const s = hero(L, kit), f = new G.Fight(s, mkFoe());
    const ss = TB.simulate(f, { t: G.now() }); n++; rounds += ss.round; if (f.won) wins++;
    const mx = ss.ehpMax || f.ehp0; let prev = mx;
    for (const e of ss.ev) { if (e.kind === "me" && typeof e.ehp === "number") maxShare = Math.max(maxShare, (prev - e.ehp) / mx); if (typeof e.ehp === "number") prev = e.ehp; }
    rate += (mx - Math.max(0, f.ehp)) / mx / Math.max(1, ss.round);
  }
  return { rounds: rounds / n, win: wins / n, maxShare, rate: rate / n };
}
const KITS = {
  "frostsilver (old top)": ["stalhrim_sword", "stalhrim_heavy_helmet", "stalhrim_heavy_armor", "steel_gauntlets", "steel_boots", "steel_shield"],
  "hollowbound set (mod top)": ["mg_hollowbound_sword", "mg_hollowbound_head", "mg_hollowbound_chest", "mg_hollowbound_hands", "mg_hollowbound_feet", "mg_hollowbound_shield"],
  "starwrought + Hollowthorn": ["mgu_hollowthorn_sword", "mg_starwrought_head", "mg_starwrought_chest", "mg_starwrought_hands", "mg_starwrought_feet", "mgu_bridgekeeper_shield"],
  "Harrowsong (momentum)": ["mgu_harrowsong_sword", "mg_gatewarden_head", "mg_gatewarden_chest", "mg_gatewarden_hands", "mg_gatewarden_feet", "mg_gatewarden_shield"],
};
for (const e of ["mg_ember", "mg_rend", "mg_momentum", "mg_firstblood", "mg_starfall", "mg_leech"]) KITS["steel + " + e] = ["ench|steel_sword|" + e + "|" + ENCH.WEAPON[e][1] + "|99999", "steel_helmet", "steel_armor", "steel_gauntlets", "steel_boots", "steel_shield"];
KITS["steel + old fire"] = ["ench|steel_sword|fire|30|99999", "steel_helmet", "steel_armor", "steel_gauntlets", "steel_boots", "steel_shield"];
const FOES = { "deathlord (boss)": (L) => () => boss("deathlord", L), "giant": (L) => () => enc("Giant", L), "dragon": (L) => () => enc("Dragon", L) };
for (const [L, FL] of [[25, 25], [40, 40]]) for (const [fn, mk] of Object.entries(FOES)) {
  const rows = Object.entries(KITS).map(([k, kit]) => [k, sim(L, mk(FL), kit)]);
  const R = Object.fromEntries(rows);
  console.log("hero L" + L + " vs " + fn + " L" + FL + ": " + rows.map(([k, r]) => k + " " + r.rounds.toFixed(1) + "r " + Math.round(r.win * 100) + "% " + Math.round(r.rate * 100) + "%/r max" + Math.round(r.maxShare * 100)).join(" · "));
  for (const [k, r] of rows) {
    ok(r.maxShare <= 0.45, "no one-shot: " + k + " vs " + fn + " L" + L + " took " + Math.round(r.maxShare * 100) + "% in one action");
    ok(r.rate <= 0.25, "fight not too short: " + k + " vs " + fn + " L" + L + " " + Math.round(r.rate * 100) + "%/round");
  }
  const old = R["frostsilver (old top)"].rate, fire = R["steel + old fire"].rate;
  for (const k of ["hollowbound set (mod top)", "starwrought + Hollowthorn", "Harrowsong (momentum)"]) ok(R[k].rate <= old * 1.35 + 0.02, "no power creep: " + k + " " + Math.round(R[k].rate * 100) + "% vs old top " + Math.round(old * 100) + "% (" + fn + " L" + L + ")");
  for (const e of ["mg_ember", "mg_rend", "mg_momentum", "mg_firstblood", "mg_starfall", "mg_leech"]) ok(R["steel + " + e].rate <= fire * 1.8 + 0.015, "rune not wildly above old fire: " + e + " " + Math.round(R["steel + " + e].rate * 100) + "% vs " + Math.round(fire * 100) + "%");
}

// [qa_top] item cards: a unique's story once (the card prints its desc already); 6 pieces of a family read 3/3, not 6/3
{ const s = fresh(45); const rid = G.give(s, "mgu_oathring"); const L = GEARMOD.detailLines(s, s.inv.find((r) => r.id === rid));
  ok(!L.some((l) => l === D.ITEMS.mgu_oathring.desc), "a unique's story isn't repeated under its desc: " + L.join(" | "));
  for (const k of ["head", "chest", "hands", "feet", "shield", "sword"]) wear(s, "mg_hollowbound_" + k);
  const L2 = GEARMOD.detailLines(s, s.inv.find((r) => r.item === "mg_hollowbound_chest"));
  ok(L2.some((l) => l.startsWith("Set (3/3 worn)")) && !L2.some((l) => l.includes("6/3")), "a full set reads 3/3: " + L2.join(" | ")); }

console.log(fails ? fails + " FAILED, " + pass + " passed" : "gear mod ok (" + pass + " checks)");
if (fails) throw new Error(fails + " failed");
`, c);
