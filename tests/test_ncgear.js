// New campaign gear (nc_gear.js + nc_gear_data.js, hidden behind CAMPAIGN2): named uniques, sets, masterwork, deeper enchanting.
// Checks: 100+ uniques, each with a story (EN + PL), a real effect, a way to get it (and that way really gives it);
// set bonuses at 2/4/5 (realm 2/3); masterwork rules and chances; combine / upgrade / re-roll rules;
// balance ranges; and with the switch off, nothing new exists and the forge works as before.
//   W=/path/to/game/ node test_ncgear.js   -> "ncgear ok (N checks)"
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const scripts = fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1));
function load(force) {
  const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, RegExp, process };
  c.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  if (force) c.NC2_FORCE = true;
  vm.createContext(c);
  for (const f of scripts) if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: f }); } catch (e) { /* page-only module */ } }
  return c;
}
let n = 0;
const OK = (x, m) => { if (!x) { console.error("FAIL " + m); process.exit(1); } n++; };

// ------------------------------------------------------------------ switch OFF: nothing new, forge as before
{
  const c = load(false);
  vm.runInContext(`globalThis.__off = {
    installed: NCGEAR.installed, ncu: Object.keys(D.ITEMS).filter((k) => /^(ncu_|ncs_|ncr_|ncrec_)/.test(k)).length,
    ncnew: Object.values(SMITH.RECIPES).filter((r) => r.group === "ncnew").length, q: TOWNS.QUALITY.length,
    perks: !!PERKS.BY_ID.masterwork_hands || !!PERKS.BY_ID.twin_runes, sources: TRINKETS.addSource ? 1 : 0 };
    const s = G.newSave("off", "Off", "nord"); s.skills.Smithing.lvl = 100; s.location = "Whiterun";
    const id = G.give(s, "steel_sword", 1), r = G.invRow(s, id); r.tq = 6; r.temper = 6;
    globalThis.__off.ti = TOWNS.temperInfo(s, r); globalThis.__off.arr = NCGEAR.arrive(s, "Pinewatch");`, c);
  const o = c.__off;
  OK(!o.installed && o.ncu === 0 && o.ncnew === 0, "switch off: no uniques, pages or new recipes");
  OK(o.q === 7 && !o.perks, "switch off: forge levels stop at +6, no new perks");
  OK(o.ti && !o.ti.mw && /can't improve it past/.test(o.ti.block), "switch off: +6 is the end, plain forge message: " + (o.ti && o.ti.block));
  OK(o.arr === null, "switch off: arriving finds nothing");
}

// ------------------------------------------------------------------ switch ON
const c = load(true);
c.OK = OK; c.fs = fs; c.W = W;
vm.runInContext(`
NC2_FORCE = undefined; CAMPAIGN2.set(true); NCGEAR.install();
let clock = 1e6; G.now = () => clock;
const at = (s, p) => { s.location = p; [s.x, s.y] = WORLD.places[p]; s.trip = null; s.dungeon = null; };
const hero = () => { const s = G.newSave("g" + Math.random(), "Tester", "nord"); s.level = 40; s.gold = 9000; at(s, "Whiterun"); for (const k of Object.keys(s.skills)) s.skills[k].lvl = 100; return s; };
NCREG.unlock(hero(), "vaalheim");
const REG = NCGEAR.REG, ids = Object.keys(REG);
OK(NCGEAR.installed, "installed with the switch on");
OK(ids.length >= 100, "100+ named uniques in the registry: " + ids.length);
const own = ids.filter((id) => !REG[id].adopted), adopted = ids.filter((id) => REG[id].adopted);
OK(own.length >= 70 && adopted.length >= 40, "new ones and adopted ones: " + own.length + " / " + adopted.length);
// ---- data: names, stories, effects, Polish
const KEYS = new Set(["out", "in", "dodge", "crit", "regensp", "regenmp", "travel", "hide", "gold", "price", "enctalk", "gyield", "statusshort", "tbinit", "block", "carry", "allies"]);
const hasFx = (fx) => fx && ((fx.p && fx.p.length) || (fx.on && fx.on.length));
for (const id of own) {
  const u = REG[id], it = D.ITEMS[id];
  OK(it && it.unique && it.name === u.name.en, id + " is an item");
  OK(u.name.pl && u.name.pl !== u.name.en && u.story.en && u.story.pl && u.story.pl !== u.story.en, id + " has a name and a story in English and Polish");
  OK(hasFx(u.fx) || u.set, id + " has a unique effect (or belongs to a set)");
  for (const [k] of (u.fx.p || [])) OK(KEYS.has(k), id + " uses a working effect key: " + k);
}
for (const id of adopted) { OK(D.ITEMS[id], id + " (adopted) exists"); OK(hasFx(REG[id].fx) || D.ITEMS[id].enchant || D.ITEMS[id].aenchant, id + " (adopted) has an effect"); }
for (const st of Object.values(NCGEAR.SETS)) for (const b of Object.values(st.b)) for (const [k] of (b.p || [])) OK(KEYS.has(k), "set bonus uses a working key: " + k);
// ---- balance ranges (no single piece breaks fights; adopted ones are balanced by their own quests)
for (const id of own) {
  const it = D.ITEMS[id], u = REG[id];
  if (it.slot === "weapon") OK(it.damage <= (it.hands === 2 ? 22 : 14), id + " damage in range: " + it.damage);
  if (it.slot === "chest") OK((it.armor || 0) <= 40, id + " armour in range");
  for (const [k, v] of (u.fx.p || [])) {
    if (k === "out") OK(v <= 0.15, id + " out <= 15%"); if (k === "in") OK(v >= -0.12, id + " in >= -12%");
    if (k === "crit") OK(v <= 0.07, id + " crit <= 7%"); if (k === "dodge") OK(v <= 0.06, id + " dodge <= 6%");
  }
}
// ---- every unique can be obtained
const placed = own.filter((id) => !["realm"].includes(REG[id].src.k));
for (const id of placed) {
  const sr = REG[id].src;
  OK(WORLD.places[sr.at], id + " place exists: " + sr.at);
  if (sr.k === "dungeon") OK(["dungeon"].includes(WORLD.places[sr.at][2]), id + " sits at the end of a real dungeon: " + sr.at);
}
for (const id of Object.keys(NCGEAR.PAGES)) OK(WORLD.places[NCGEAR.PAGES[id].at] && D.ITEMS[id], id + " page exists at " + NCGEAR.PAGES[id].at);
{
  const s = hero(), places = new Set();
  for (const id of placed) places.add(REG[id].src.at);
  for (const p of Object.values(NCGEAR.PAGES)) places.add(p.at);
  for (const p of places) { at(s, p); NCGEAR.arrive(s, p); NCGEAR.cleared(s, p); }
  const has = (id) => s.inv.some((r) => r.item === id);
  for (const id of placed) {
    const sr = REG[id].src;
    if (sr.k === "recipe") {
      const page = Object.keys(NCGEAR.PAGES).find((k) => NCGEAR.PAGES[k].unique === id);
      OK(has(page) && NCGEAR.st(s).rec.includes(page), id + ": its recipe page was found and learned");
      at(s, "Whiterun"); for (const [m, q] of sr.mats) G.give(s, m, q);
      const msg = SMITH.make(s, id);
      OK(has(id), id + " can be forged once the page is known: " + msg);
    } else OK(has(id), id + " found by going to " + sr.at + " (" + sr.k + ")");
  }
  for (const id of Object.keys(NCGEAR.PAGES)) if (NCGEAR.PAGES[id].kind === "mw") OK(has(id), id + " masterwork page found");
  // a second visit gives nothing twice
  const before = s.inv.length; for (const p of places) { NCGEAR.arrive(s, p); NCGEAR.cleared(s, p); } OK(s.inv.length === before, "nothing is found twice");
  // page-gated recipe is blocked without the page
  const s2 = hero(); at(s2, "Whiterun"); const rid = own.find((id) => REG[id].src.k === "recipe"); for (const [m, q] of REG[rid].src.mats) G.give(s2, m, q);
  OK(/recipe page/.test(SMITH.info(s2, rid).block || ""), "a recipe unique is blocked without its page");
  // skill-gated secret
  const s3 = hero(); s3.skills["Two-Handed"].lvl = 5; at(s3, "The Door Without a House"); const ar = NCGEAR.arrive(s3, "The Door Without a House");
  OK(ar && /hidden here/.test(ar.msg) && !s3.inv.some((r) => r.item === "ncu_doorknocker"), "a secret that needs a skill tells you, and waits");
}
// realm pieces from gate heralds
{
  const s = hero(); let rolls = 0;
  for (const sid of Object.keys(NCGEAR.SETS).filter((k) => NCGEAR.SETS[k].realm)) {
    const pr = NCGEAR.SETS[sid].realm;
    for (let i = 0; i < 20; i++) { rolls++; NCGEAR.realmDrop(s, { boss: true, nc: pr }, () => 0.01); }
    for (const id of NCGEAR.SETS[sid].pieces) OK(s.inv.some((r) => r.item === id), id + " drops from a " + pr + " gate herald");
  }
  OK(NCGEAR.realmDrop(s, { boss: false, nc: "ourgrim" }, () => 0) === null, "only heralds (bosses) drop realm pieces");
  const s2 = hero(); OK(NCGEAR.realmDrop(s2, { boss: true, nc: "ourgrim" }, () => 0.9) === null, "35% chance: a high roll drops nothing");
}
// adopted uniques: their own quest/saga/boss names them somewhere besides where they're defined
{
  const files = fs.readdirSync(W).filter((f) => f.endsWith(".js") && !/^nc_gear/.test(f)).map((f) => fs.readFileSync(W + f, "utf8"));
  for (const id of adopted) { const hits = files.reduce((a, src) => a + (src.split(id).length - 1) + (/(gear|item): \{ id: "/.test(src) && src.includes('id: "' + id + '"') ? 1 : 0), 0); OK(hits >= 2, id + " is handed out by its quest/boss/saga (" + hits + " mentions)"); }
}
// ---- effects reach the game
{
  const s = hero(); at(s, "Whiterun");
  const wear = (id) => { const rid = G.give(s, id, 1); return G.equip(s, rid); };
  wear("ncu_ledger_gloves");
  OK(TRINKETS.pfx(s).some(([k, v]) => k === "price" && Math.abs(v - 0.08) < 1e-9), "a worn unique's always-on effect reaches PFX (no Trinket Lore boost)");
  OK(PFX.num(s, "gold") >= 0.1, "PFX reads it: gold " + PFX.num(s, "gold"));
  // fight event
  wear("ncu_morning_after");
  const f = { s, hp: 100, ehp: 100, mp: 50, sp: 50 };
  const t = TRINKETS.fire(f, "hit", { a: "attack", dealt: 10 }, () => 0);
  OK(f.stagger === true && /they see two of you/.test(t), "a worn unique's fight event fires: " + t);
  // sets
  const s2 = hero(); at(s2, "Whiterun");
  const P = NCGEAR.SETS.warden.pieces, wear2 = (id) => G.equip(s2, G.give(s2, id, 1));
  wear2(P[0]); OK(!TRINKETS.allItems(s2).some((x) => /Warden's Watch/.test(x.name)), "one piece: no set bonus");
  wear2(P[1]); OK(TRINKETS.allItems(s2).some((x) => /Warden's Watch \\(2\\)/.test(x.name)), "two pieces: the 2-piece bonus");
  wear2(P[2]); wear2(P[3]); OK(TRINKETS.allItems(s2).some((x) => /\\(4\\)/.test(x.name)) && !TRINKETS.allItems(s2).some((x) => /\\(5\\)/.test(x.name)), "four pieces: 4 but not 5");
  wear2(P[4]); OK(TRINKETS.allItems(s2).filter((x) => /Warden's Watch/.test(x.name)).length === 3, "five pieces: all three bonuses");
  OK(NCGEAR.setCount(s2, "warden") === 5, "set count reads the worn pieces");
  OK(NCGEAR.detailLines(s2, s2.inv.find((r) => r.item === P[0])).some((l) => /Set: Warden's Watch \\(5\\/5 worn\\)/.test(l)), "item card shows the set and how many are worn");
  const s3 = hero(); at(s3, "Whiterun"); const RS = NCGEAR.SETS.larder.pieces; for (const id of RS) G.equip(s3, G.give(s3, id, 1));
  OK(TRINKETS.allItems(s3).some((x) => /Larder \\(3\\)/.test(x.name)), "realm set: the 3-piece bonus");
}
// ---- smithing: new-material recipes, special ingots, masterwork
{
  const s = hero(); at(s, "Whiterun");
  G.give(s, "mat_glowsteel", 2); G.give(s, "mat_leather", 1);
  OK(!SMITH.info(s, "glowsteel_sword").block, "new-material recipe needs only its materials");
  SMITH.make(s, "glowsteel_sword"); OK(s.inv.some((r) => r.item === "glowsteel_sword"), "glowsteel sword forged");
  OK(TOWNS.ingotFor("glowsteel_sword") === "mat_glowsteel" && TOWNS.ingotFor("ncs_rime_plate") === "mat_rimeiron" && TOWNS.ingotFor("ncr_larder_hook") === "mat_hollowsteel", "uniques and new gear improve with their own material");
  OK(TOWNS.ingotFor("steel_sword") === "mat_steel", "old gear keeps its ingot");
  const rid = G.give(s, "steel_sword", 1), r = G.invRow(s, rid); r.tq = 6; r.temper = 6;
  s.skills.Smithing.lvl = 85; let ti = TOWNS.temperInfo(s, r); OK(ti.mw && /Smithing 90/.test(ti.block), "masterwork needs Smithing 90");
  s.skills.Smithing.lvl = 90; ti = TOWNS.temperInfo(s, r); OK(/masterwork page/.test(ti.block), "masterwork needs a page");
  NCGEAR.give(s, "ncrec_mw_weapons", "page"); ti = TOWNS.temperInfo(s, r); OK(/rare material/.test(ti.block), "masterwork needs a rare material");
  G.give(s, "mat_ashglass", 2); ti = TOWNS.temperInfo(s, r); OK(!ti.block && ti.mw && Math.abs(ti.chance - 0.4) < 1e-9, "Smithing 90: 40% chance: " + ti.chance);
  s.skills.Smithing.lvl = 100; OK(Math.abs(NCGEAR.mwChance(s) - 0.6) < 1e-9, "Smithing 100: 60%");
  s.perks = s.perks || {}; s.perks.masterwork_hands = 1; OK(Math.abs(NCGEAR.mwChance(s) - 0.8) < 1e-9, "Masterwork Hands: +20%");
  s.skills.Smithing.lvl = 80; OK(!/Smithing/.test(TOWNS.temperInfo(s, r).block || ""), "with Masterwork Hands, Smithing 80 is enough");
  ti = TOWNS.temperInfo(s, r);
  const fail = NCGEAR.masterwork(s, r, ti, () => 0.99); OK(r.tq === 6 && /ruined/.test(fail), "a failed attempt keeps the item at +6");
  OK(s.inv.filter((x) => x.item === "mat_ashglass").reduce((a, x) => a + (x.qty || 1), 0) === 1, "a failed attempt eats the material");
  OK(NCGEAR.st(s).rec.includes("ncrec_mw_weapons"), "the page is kept after a failure");
  ti = TOWNS.temperInfo(s, r); const win = NCGEAR.masterwork(s, r, ti, () => 0);
  OK(r.tq === 7 && r.temper === 8 && /Masterwork/.test(win), "success: Masterwork (+2 more damage): " + win);
  OK(NAMES.improved("Steel Sword", r).includes("Masterwork"), "the name shows Masterwork");
  const tr = NCGEAR.traitFor("steel_sword"); OK(tr && NCGEAR.traitFor("steel_sword").id === tr.id, "the trait is picked by the item (stable)");
  OK(/already a masterwork/.test(TOWNS.temperInfo(s, r).block), "nothing past Masterwork");
  G.equip(s, rid); OK(TRINKETS.allItems(s).some((x) => x.name === tr.n.en), "the masterwork trait works while worn");
  const ar = G.invRow(s, G.give(s, "steel_armor", 1)); ar.tq = 6; ar.temper = 12; NCGEAR.st(s).rec = NCGEAR.st(s).rec.filter((p) => p !== "ncrec_mw_snowhammer");
  OK(/masterwork page/.test(TOWNS.temperInfo(s, ar).block), "a weapons page doesn't work for armour");
}
// ---- enchanting: combine, upgrade, re-roll
{
  const s = hero(); at(s, "Winterhold"); s.enchants = ["health", "magicka", "stamina", "carry", "regen_health", "barter"];
  const base = "ench|gold_ring|health|30|0", rid = G.give(s, base, 1);
  const g1 = G.give(s, "soul_gem_greater", 1);
  OK(/Twin Runes/.test(NCGEAR.combine(s, rid, "magicka", g1)), "combining needs Twin Runes");
  s.perks = s.perks || {}; s.perks.twin_runes = 1;
  OK(/already has/.test(NCGEAR.combine(s, rid, "health", g1)), "same effect twice is refused");
  const wid = G.give(s, "ench|steel_sword|fire|20|1000", 1);
  OK(/Weapons hold one/.test(NCGEAR.combine(s, wid, "health", g1)), "weapons take only one");
  const cg = G.give(s, "soul_gem_common", 1); OK(/Greater or Hollow/.test(NCGEAR.combine(s, rid, "magicka", cg)), "a common gem isn't enough");
  const m = NCGEAR.combine(s, rid, "magicka", g1);
  const row = s.inv.find((r) => NCGEAR.isCombined(r.item));
  OK(row, "combined: " + m);
  const it = D.ITEMS[row.item];
  OK(it.aenchant && it.aenchant.more && it.aenchant.more[0].eff === "magicka" && / and /.test(it.name), "the item carries both effects: " + it.name);
  G.equip(s, row.id); const wl = ENCH.wornList(s);
  OK(wl.some((e) => e.key === "max:health") && wl.some((e) => e.key === "max:magicka"), "both effects work while worn");
  const pv = ENCH.preview(s, G.give(s, "gold_ring", 1), "magicka", G.give(s, "soul_gem_greater", 1));
  OK(it.aenchant.more[0].mag === Math.max(1, Math.round(pv.mag * 0.75)), "the second effect is at 75%: " + it.aenchant.more[0].mag + " vs " + pv.mag);
  G.loadout(s).equipment = {};
  // re-roll
  OK(/gate shard/.test(NCGEAR.reroll(s, row.id, () => 0)), "re-roll needs a shard, or ash + gold");
  G.give(s, "mat_hollow_ash", 3); const g0 = s.gold, before = row.item;
  const rr = NCGEAR.reroll(s, row.id, () => 0); const row2 = s.inv.find((r) => NCGEAR.isCombined(r.item));
  OK(row2 && row2.item !== before && row2.item.split("|")[2] === "health" && row2.item.split("|")[5].split(":")[0] !== "magicka" && s.gold === g0 - 150, "re-roll keeps the first effect, changes the second: " + rr);
  // upgrade
  const low = G.give(s, "ench|silver_ring|carry|5|0", 1);
  OK(/Hollow Ash/.test(NCGEAR.upgrade(s, low, G.give(s, "soul_gem_greater", 1))), "upgrade needs Hollow Ash");
  G.give(s, "mat_hollow_ash", 2); const um = NCGEAR.upgrade(s, low, s.inv.find((r) => r.item === "soul_gem_greater").id);
  const up = s.inv.find((r) => r.item.startsWith("ench|silver_ring|carry|"));
  OK(up && +up.item.split("|")[3] > 5, "upgrade raises the magnitude: " + up.item + " " + um);
  // trinkets keep their one enchantment (trinkets.js)
  OK(ENCH.JEWEL_SLOTS.includes("trinket"), "trinkets take an enchantment");
}
// ---- perks exist only with the switch on
OK(PERKS.BY_ID.masterwork_hands && PERKS.BY_ID.twin_runes && PERKS.BY_ID.arcane_blacksmith, "Masterwork Hands and Twin Runes added; old ids kept");
`, c);
console.log(`ncgear ok (${n} checks)`);
