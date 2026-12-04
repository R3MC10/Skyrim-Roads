/* Stacked balance sim: every system that landed in one day, together (survival, the spells mod with combos and rites,
   the perk overhaul, the gear mod with sets, runes and uniques, the combat mod's dodge and smarter foes, dynamic dungeon
   masters, hunting, careers, homes, districts). Each was balanced alone; this checks them stacked.
   Long: named like the other long sims, skip it in quick runs.
     W=/path/to/game/ node test_bal_stack.js [runs]      (RUNS=24 by default; SEED=n for another set of dice)
   1) Fights (turn-based, Auto/Smart AI, the way a player's Auto plays them): heroes at level 5/10/20/30/40 in five
      kits (warrior heavy+shield, rogue light+dodge, mage with combos and rites, archer+hunter, a party of three)
      with the gear, set, runes and perks a player would really have by then, against regular foes, elites, dungeon
      masters (with a random dynamic-dungeon variant, sometimes in a cursed dungeon) and a dragon.
      Prints win %, rounds, % of the foe's health a round, the biggest hit on a strong foe and on the hero, and e = what the
      foe's health was sized for (tbfight.js estimate) over what the hero really dealt a round (1 = spot on).
   2) Gold an hour by activity at level 10/20/30: dungeon runs (real runs with real fights and loot, sold), hunting,
      careers (bard, merchant, caravan contracts), district tasks, home rents.
   Fails on errors/NaN, a one-shot of a strong foe (> 45% in one action), a hit on the hero over the 45% cap, strong
   fights that end too fast, wins that collapse, and anything paying more than dungeons. */
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const RUNS = +(process.env.RUNS || process.argv[2] || 24);   // 24 fights a cell (seeded): 12 left win rates at about ±15%
const SEED = +(process.env.SEED || 7);
let seed = SEED >>> 0;
const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const M = Object.create(Math); M.random = rnd;
const T_FIX = +(process.env.T0 || 1800000000) * 1000;   // a fixed clock too (night, weather, timers): the same fights every run
class FixedDate extends Date { constructor(...a) { super(...(a.length ? a : [T_FIX])); } static now() { return T_FIX; } }
const c = { console, Math: M, Date: FixedDate, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, WeakMap, Proxy, Number, String, RegExp, process, structuredClone, RUNS, rnd };
c.__lang = "en"; c.localStorage = { getItem: () => JSON.stringify({ lang: "en" }), setItem() {}, removeItem() {} };
vm.createContext(c);
for (const f of fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)))
  if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: f }); } catch (er) { /* page-only module */ } }
const TBT = fs.readFileSync(path.join(__dirname, "test_tbfight.js"), "utf8");
vm.runInContext(TBT.slice(TBT.indexOf("const LEVELS"), TBT.indexOf("{ const TUNE")) + "; this.make = make;", c);

vm.runInContext(`
let fails = 0, pass = 0; const ok = (v, m) => { if (v) pass++; else { fails++; console.log("FAIL " + m); } };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// ------------------------------------------------------------------ heroes
MAIN.rogue = [["One-Handed", 1], ["Light Armor", 1], ["Sneak", 0.9], ["Acrobatics", 0.8], ["Smithing", 0.5]];
ATTR.rogue = [0.6, 0, 0.4];
GEAR.rogue = GEAR.spellsword;
MAIN.archer = [["Archery", 1], ["Light Armor", 0.9], ["Sneak", 0.6], ["Smithing", 0.7], ["Acrobatics", 0.3]];
const TIER = (L) => GEARMOD_DATA.TIER_LVL.filter((l) => L >= l).length;      // the best gear-mod tier that drops by then
// the family each kit wears at each gear tier (1..5): sets a player would chase
const FAM = {
  warrior: ["wheatguard", "stonehold", "barrowborn", "gatewarden", "hollowbound"],
  rogue: ["roadreaver", "amberleaf", "gloamshell", "nightcourt", "starwrought"],
  archer: ["fenwalker", "harbourwatch", "monsterhide", "tuskbone", "starwrought"],
  mage: ["roadreaver", "rimeweave", "rimeweave", "rimeweave", "rimeweave"],
};
const WPN = { warrior: "sword", rogue: "dagger", archer: "bow" };
const RUNE = { warrior: "mg_ember", rogue: "mg_rend", archer: "mg_ember" };
const UNIQUE = { warrior: "mgu_hollowthorn_sword", rogue: "mgu_saltfang_dagger", archer: "mgu_widows_wake_bow" };
const BASE = { warrior: "warrior", rogue: "rogue", archer: "archer", mage: "mage" };
const encId = (base, eff, mag) => "ench|" + base + "|" + eff + "|" + mag + "|99999";
function hero(kit, L) {
  const s = make(BASE[kit], L);
  const t = TIER(L), fam = FAM[kit][t - 1], q = Math.min(6, 1 + Math.floor(G.skill(s, "Smithing") / 20)) - (t === 1 ? 1 : 0);
  const frac = clamp(0.35 + L / 60, 0.4, 1);                    // how strong the runes they can make are (Enchanting grows with play)
  const eqp = (id, temper) => { const rid = G.give(s, id); const r = G.invRow(s, rid); if (temper && q > 0) { r.tq = q; r.temper = temper; } G.equip(s, rid); return r; };
  const ench = (base, eff, table) => { const max = (table === "w" ? ENCH.WEAPON : ENCH.ARMOR)[eff]; return L >= 10 && max ? encId(base, eff, Math.max(1, Math.round((table === "w" ? max[1] : max[2]) * frac))) : base; };
  if (kit === "mage") {
    // robes stay; the north's light hood, gloves and boots for the set; runes on them
    const pieces = ["head", "hands", "feet"].map((p) => "mg_" + fam + "_" + p);
    eqp(ench(pieces[0], "destruction"), 0); eqp(ench(pieces[1], "mg_spellthrift"), 0); eqp(pieces[2], 0);
    for (const id of Object.keys(D.SPELLS)) { if (s.spells.includes(id)) continue; const sp = D.SPELLS[id]; if (!["Destruction", "Restoration", "Conjuration", "Alteration"].includes(sp.school)) continue; try { if (typeof MAGIC === "undefined" || MAGIC.failChance(s, id) === 0) s.spells.push(id); } catch (e) {} }
    for (const [it, n] of [["fire_salts", 3], ["frost_salts", 3], ["void_salts", 2], ["bone_meal", 4], ["soul_gem_petty", 2]]) if (D.ITEMS[it]) G.give(s, it, n);
  } else {
    const arm = ["head", "chest", "hands", "feet"].concat(kit === "warrior" ? ["shield"] : []);
    const wpn = L >= 30 && UNIQUE[kit] && D.ITEMS[UNIQUE[kit]] ? UNIQUE[kit] : ench("mg_" + fam + "_" + WPN[kit], RUNE[kit], "w");
    eqp(wpn, D.ITEMS[wpn.replace(/^ench\\|([^|]+).*/, "$1")]?.unique ? 0 : q * 2);
    const AE = { warrior: { chest: "health", hands: "onehanded", shield: "mg_bulwark" }, rogue: { hands: "onehanded", feet: "evasion", chest: "health" }, archer: { head: "archery", hands: "archery", chest: "health" } }[kit];
    for (const p of arm) eqp(AE[p] ? ench("mg_" + fam + "_" + p, AE[p]) : "mg_" + fam + "_" + p, q * 2);
  }
  if (kit === "archer") { G.give(s, "arrow_steel", 60); for (const id of ["hm_trail_reader", "hm_furrier"]) if (PERKS.BY_ID[id]) s.perks[id] = 1; }
  if (kit === "rogue") for (const id of ["cm_tuck_roll", "cm_counter_roll", "cm_ready_feet"]) if (PERKS.BY_ID[id] && L >= 10) s.perks[id] = 1;
  if (kit === "warrior" && L >= 10 && PERKS.BY_ID.cm_thick_skinned) s.perks.cm_thick_skinned = 1;
  if (L >= 20 && PERKS.BY_ID.mg_kinforge) s.perks.mg_kinforge = 1;
  if (L >= 30 && PERKS.BY_ID.mg_setwright) s.perks.mg_setwright = 1;
  G.give(s, L >= 20 ? "potion_health" : "potion_health_minor", 2);
  G.setHealth(s, G.maxHealth(s)); s.health = G.maxHealth(s); s.healthTs = G.now();
  return s;
}
// ------------------------------------------------------------------ foes
const enc = D.ENCOUNTERS.filter((e) => e.kind !== "event" && e.health);
const regular = enc.filter((e) => e.danger !== "high" && !(e.tags || []).includes("dragon"));
const elites = enc.filter((e) => e.danger === "high" && !(e.tags || []).includes("dragon"));
const dragon = enc.find((e) => (e.tags || []).includes("dragon"));
const BOSSES = [["wight", "chief", "hagraven", "sphere"], ["scourge", "chief", "necroMaster", "elder", "sphereMaster", "briarheart"], ["deathlord", "lich", "centurion", "master"]];
const pick = (a) => a[Math.floor(rnd() * a.length)];
const AFFS = Object.keys(DYNDUN.AFF);
function master(L) {
  const e = G.scaleEnemy({ ...DUNGEONS.ENEMY[pick(BOSSES[L < 12 ? 0 : L < 25 ? 1 : 2])] }, L);
  e.health = Math.round(e.health * 0.8); e.hp = e.health; e.damage = Math.round(e.damage * 0.8 * 10) / 10; e.boss = true;
  const a = DYNDUN.AFF[pick(AFFS)]; let hp = a.hp; if (rnd() < 0.25) hp *= DYNDUN.TW.cursed.foeHp;
  e.health = Math.round(e.health * hp); e.hp = e.health; e.damage = Math.round(e.damage * a.dmg * 10) / 10;
  return e;
}
const FOES = { regular: (L) => G.scaleEnemy({ ...pick(regular) }, L), elite: (L) => G.scaleEnemy({ ...pick(elites) }, L), master, dragon: (L) => G.scaleEnemy({ ...dragon }, L) };
/* two teammates (a mage and an archer at the same level). In a real party each plays a full turn on their own phone;
   here they act as the AI ally with what their own kit deals in a round (TB.dprOf: the same number the leader's phone
   sizes the foes by), so the party table compares like with like. */
function party(s, L, foe) {
  const out = [], k3 = foe === "regular" ? 0 : foe === "elite" ? 1 : 2;
  for (const [k, nm] of [["mage", "Mira"], ["archer", "Arn"]]) { const m = hero(k, L); m.name = nm; const a = COOP.allyFromCard({ id: null, name: nm, coop: { prof: COOP.profile(m) } }); a.pid = null; if (a.dpr) a.dmg = a.dpr[k3]; out.push(a); }
  return out;
}
function fight(kit, L, foe) {
  const s = hero(kit === "party" ? "warrior" : kit, L), e = FOES[foe](L), f = new G.Fight(s, e);
  if (kit === "party") f.allies = party(s, L, foe); else f.allies = [];
  const mh = G.maxHealth(s), ss = TB.simulate(f, { t: G.now(), trySneak: kit === "rogue" || kit === "archer" });
  // a finishing blow counts only what the foe had left (overkill is not a one-shot); the same for blows on you
  const mx = ss.ehpMax || f.ehp0 || 1; let out = 0, inn = 0, pe = mx, ph = mh;
  for (const ev of ss.ev) {
    if ((ev.who === "me" || ev.kind === "me") && ev.dmg > 0) out = Math.max(out, Math.min(ev.dmg, pe) / mx);
    if (ev.kind === "foe" && ev.dmg > 0 && Math.min(ev.dmg, ph) / mh > inn) { inn = Math.min(ev.dmg, ph) / mh; if (process.env.VERBOSE && inn > 0.41) console.log("  big hit", kit, L, foe, Math.round(inn * 100) + "%", "hp " + ph + "→" + ev.hp + "/" + mh, String(ev.text).slice(0, 220)); }
    if (typeof ev.ehp === "number") pe = ev.ehp > 0 ? ev.ehp : mx;   // the next foe of a group comes in fresh
    if (typeof ev.hp === "number") ph = ev.hp;
  }
  const won = !!(f.won && !f.escaped);
  if (!isFinite(f.hp) || !isFinite(f.ehp)) throw new Error("NaN in fight " + kit + " L" + L + " " + foe);
  const dealt = (mx * (ss.waves || 1) - Math.max(0, f.ehp)) / Math.max(1, ss.round), est = mx / (TB.T.rounds[ss.kind] || 6);   // what the foe's health was sized for vs what the hero really dealt a round
  return { won, rounds: ss.round, out, inn, rate: (mx * (ss.waves || 1) - Math.max(0, f.ehp)) / (mx * (ss.waves || 1)) / Math.max(1, ss.round), est: est / Math.max(1, dealt) };
}
const KITS = (process.env.KITS || "warrior,rogue,mage,archer,party").split(","), LV = (process.env.LV || "5,10,20,30,40").split(",").map(Number);
const FOE_KINDS = (process.env.FOES || "regular,elite,master,dragon").split(",");
const table = []; let errs = 0;
if (!process.env.GOLDONLY) {
console.log("kit      L  | " + FOE_KINDS.map((k) => (k + ": win rnds %/r out in est/dealt").padEnd(36)).join(""));
for (const kit of KITS) for (const L of LV) {
  const row = { kit, L };
  for (const foe of FOE_KINDS) {
    let w = 0, r = 0, o = 0, i = 0, rate = 0, n = 0, est = 0;
    for (let k = 0; k < RUNS; k++) { try { const x = fight(kit, L, foe); n++; w += x.won; r += x.rounds; rate += x.rate; est += x.est; o = Math.max(o, x.out); i = Math.max(i, x.inn); } catch (e) { errs++; if (errs < 4) console.log("ERR", kit, L, foe, e.stack.split("\\n").slice(0, 4).join(" | ")); } }
    row[foe] = { win: w / Math.max(1, n), rounds: r / Math.max(1, n), rate: rate / Math.max(1, n), out: o, inn: i, est: est / Math.max(1, n) };
  }
  table.push(row);
  console.log(kit.padEnd(8) + String(L).padStart(3) + "  | " + FOE_KINDS.map((k) => { const x = row[k]; return (Math.round(x.win * 100) + "% " + x.rounds.toFixed(1) + " " + Math.round(x.rate * 100) + "% " + Math.round(x.out * 100) + "% " + Math.round(x.inn * 100) + "% e" + x.est.toFixed(2)).padEnd(36); }).join(""));
}
ok(errs === 0, "no errors in the fight sims (" + errs + ")");
for (const row of table) {
  for (const foe of FOE_KINDS) {
    const x = row[foe], tag = row.kit + " L" + row.L + " vs " + foe;
    ok(x.inn <= 0.45 + 1e-9, tag + ": no hit on the hero above 45% of max health (" + Math.round(x.inn * 100) + "%)");
    if (foe !== "regular") ok(x.out <= 0.45 + 1e-9, tag + ": no one-shot of a strong foe (" + Math.round(x.out * 100) + "% in one action)");
    // [bal2] fixed (were warnings): foe health is sized from a steady round (no "first strike" perks counted in every
    // round) and with a mage's dual casts, so level-20 mages no longer end a master in ~4 rounds and level-30 archers
    // beat masters most of the time. A mage's master fight lasts 6+ rounds.
    if (foe === "master" && row.L >= 10) ok(x.rounds >= (row.kit === "mage" ? 6 : 5), tag + ": a dungeon master lasts (" + x.rounds.toFixed(1) + " rounds)");
    // [bal3] archers aim at 65-75% too now that their foes are sized for what a bow really looses (24 fights swing
    // ±10-15%, so the floor is 55%; it was 50%); everyone else 60%
    if (foe === "master" && row.L >= 10) ok(x.win >= (row.kit === "archer" ? 0.55 : 0.6), tag + ": a geared hero beats the master most of the time (" + Math.round(x.win * 100) + "%)");
    // [bal3] low-level rogues (aim 65-75%; were ~50%: runes like Rending counted as flat damage sized their elites for
    // ~1.6x what they deal) and everyone from level 10 win elites more often than not
    if (foe === "elite" && row.L >= 10 && row.kit !== "party") ok(x.win >= (row.kit === "rogue" ? 0.6 : 0.55), tag + ": a geared hero wins most elite fights (" + Math.round(x.win * 100) + "%)");
    // [bal3] foe health is sized for what the hero really deals: e (sized for / dealt) stays near 1 for blades and bows
    // from level 20 (was 1.6-2.0 for level 30-40 warriors vs masters: 12-15 rounds)
    if ((foe === "master" || foe === "elite") && row.L >= 20 && /^(warrior|rogue|archer)$/.test(row.kit)) ok(x.est <= 1.5, tag + ": foe health sized near what the hero deals (e " + x.est.toFixed(2) + ")");
    if (foe === "elite" && row.L >= 10) ok(x.rounds >= 3, tag + ": an elite is not over in a blink (" + x.rounds.toFixed(1) + " rounds)");
    if (foe === "regular" && row.L >= 10) ok(x.win >= 0.85, tag + ": regular foes are beaten (" + Math.round(x.win * 100) + "%)");
  }
}
globalThis.__table = table;
}
// ------------------------------------------------------------------ gold an hour
if (!process.env.FIGHTONLY) {
const at = (s, town) => { s.location = town; [s.x, s.y] = WORLD.places[town] || [s.x, s.y]; s.trip = null; return s; };
const sellAll = (s, keep) => { let g = 0; for (const r of [...s.inv]) { if (keep.has(r.id) || !D.ITEMS[r.item] || r.qty <= 0) continue; try { g += G.sellPrice(s, r, "Whiterun") * r.qty; } catch (e) { g += Math.round((D.ITEMS[r.item].value || 0) * 0.3) * r.qty; } } return g; };
// dungeon runs: a real run (rooms, traps, puzzles, chests, fights with real loot), loot sold in town afterwards.
// time: a room you just walk through ~45 s, a fight 30 s + 20 s a round (three moves to pick), a chest/puzzle/mystery ~75 s,
// getting there and back + selling 10 min. Loot is sold at the trader's real price (no shop gold limit: generous).
function dungeonGold(L, runs) {
  const places = Object.keys(WORLD.places).filter((p) => WORLD.places[p] && DUNGEONS.enterable(p) && !(DYNDUN.isStory && DYNDUN.isStory(null, p)));
  let gold = 0, secs = 0, done = 0, lost = 0, coin = 0;
  for (let k = 0; k < runs; k++) {
    const s = hero(pick(["warrior", "rogue", "archer", "mage"]), L); const place = pick(places); at(s, place); s.location = place;
    const keep = new Set(s.inv.map((r) => r.id)); const g0 = s.gold; let t = 600;
    const fr0 = G.Fight.prototype.run;
    G.Fight.prototype.run = function () { const ss = TB.simulate(this, { t: G.now() }); t += 30 + 20 * ss.round; return this.won; };
    try {
      const en = DUNGEONS.enter(s); if (en !== null) { if (process.env.DEBUG) console.log("enter", place, en); continue; }
      for (let n = 0; n < 300 && s.dungeon && !s.dungeon.done; n++) {
        if (s.health < G.maxHealth(s) * 0.5) G.setHealth(s, G.maxHealth(s));   // rests between rooms (a camp, a potion)
        if (s.dungeon.room) {
          const ch = DUNGEONS.roomChoices(s).map((x) => x[0]).filter((x) => !x.startsWith("game:") && x !== "potion" && x !== "flee" && !x.startsWith("leave"));
          const ty = s.dungeon.room.type; t += ty === "fight" || s.dungeon.room.enemy ? 0 : ty === "empty" ? 45 : 75;
          let c0 = ch.find((x) => /^(fight|attack|open|search|loot|take|solve|set:)/.test(x)) || ch[0];
          if (!c0 && s.dungeon.room.order) c0 = "set:" + s.dungeon.room.order;
          if (!c0) break;
          DUNGEONS.act(s, c0); continue;
        }
        const nx = DUNGEONS.nextChoices(s); if (!nx.length) break;
        DUNGEONS.enterRoom(s, nx[Math.floor(rnd() * nx.length)]); t += 15;
      }
    } catch (e) { errs++; if (errs < 6) console.log("ERR dungeon", place, e.stack.split("\\n").slice(0, 3).join(" | ")); }
    finally { G.Fight.prototype.run = fr0; }
    if (s.dungeon && s.dungeon.done) done++; else lost++;
    const sold = sellAll(s, keep); gold += (s.gold - g0) + sold; secs += t; coin += s.gold - g0;
    if (process.env.DEBUG) { const top = s.inv.filter((r) => !keep.has(r.id)).map((r) => { let v = 0; try { v = G.sellPrice(s, r, "Whiterun") * r.qty; } catch (e) {} return [r.item, r.qty, v]; }).sort((a, b) => b[2] - a[2]).slice(0, 6); console.log("run", place, "coin", s.gold - g0, "sold", sold, JSON.stringify(top)); }
  }
  return { gph: Math.round(gold / Math.max(1, secs) * 3600), coin: Math.round(coin / Math.max(1, secs) * 3600), done, lost, perRun: Math.round(gold / Math.max(1, runs)), mins: Math.round(secs / Math.max(1, runs) / 60) };
}
// hunting: the same loop as tests/test_hunt_mod.js (tracks, stalk, skin, sell; two bounties a game day), with the hunter's perks
function huntGold(L) {
  const H = HUNTMOD, s = at(hero("archer", L), "Whiterun"); G.give(s, "skin_knife"); s.inv = s.inv.filter((r) => r.item === "skin_knife"); s.gold = 0;
  const HOURS = 4, CYCLE = 60 + H.GAP / 2 + 50 + 60, hunts = Math.floor(HOURS * 3600 / CYCLE);
  for (let k = 0; k < hunts; k++) {
    const w = G.newSave("w" + k, "W", "nord"); w.level = L; at(w, "Whiterun"); const id = H.pickAnimal(w, [w.x, w.y], rnd);
    if (H.CARCASS[id].pred) { if (rnd() < 0.9) G.rollLoot(s, G.scaleEnemy(JSON.parse(JSON.stringify(D.ENCOUNTERS.find((e) => e.name === H.CARCASS[id].pred))), L)); }
    else { const q = rnd() < 0.45 ? "clean" : rnd() < 0.6 ? "rough" : null; if (q) for (const [i, n] of Object.entries(HUNTGAME.skin(s, id, q, rnd))) G.give(s, i, n); }
  }
  const o = H.offers(s, "Whiterun"); const bounty = ((o[0]?.reward || 0) + (o[1]?.reward || 0)) * HOURS / 2;
  const sell = (H.sellAll(s, "pelts").gold || 0) + (H.sellAll(s, "parts").gold || 0);
  const rest = s.inv.filter((r) => /^(food_|trophy_|ing_)/.test(r.item)).reduce((a, r) => a + r.qty * Math.round((D.ITEMS[r.item]?.value || 0) * 0.4), 0);
  return Math.round((sell + rest + bounty + s.gold) / HOURS);
}
// careers: bard (a master skald touring three inns), merchant (a merchant's wagon, best runs), caravan contracts
const J = JOBSMOD, DT = JOBSDATA, T0 = G.now();
function bardGold(L) {
  const s = at(hero("rogue", L), "Solitude"); s.gold = 5000; J.join(s); s.gold = 0; J.st(s).bard.fame = 700; J.st(s).bard.songs = Object.keys(DT.SONGS); G.give(s, "jm_fiddle", 1); J.checkRanks(s);
  let t = T0, gold = 0, i = 0; const hours = 4, end = t + hours * 3600, inns = ["Solitude", "Whiterun", "Markarth"];
  while (t < end) {
    const town = inns[i++ % inns.length]; at(s, town);
    const songs = J.st(s).bard.songs.filter((k) => !J.cantPlay(s, town, "inn", k, t)).sort((a, b) => DT.SONGS[b].tier - DT.SONGS[a].tier);
    let best = null; for (const v of J.venues(town)) for (const k of songs.slice(0, 4)) if (!J.cantPlay(s, town, v.id, k, t)) { if (!best || v.tier > best.v.tier) best = { v, k }; }
    if (best) { const r = J.perform(s, town, best.v.id, best.k, 0.9, 0, t, rnd); if (process.env.DEBUG) console.log("gig", town, best.v.id, JSON.stringify(r).slice(0, 150)); gold += r.tips || 0; } else if (process.env.DEBUG) console.log("no gig", town, songs.length, J.cantPlay(s, town, "inn", J.st(s).bard.songs[0], t));
    t += J.GIG_REST + 60;
  }
  const job = J.offers(s, "bard", "Whiterun", T0).reduce((a, o) => a + o.pay, 0) / 2;
  return Math.round(gold / hours + job);
}
function merchGold(L) {
  const MC = {}; const mins = (s, a, b) => { const k = a + ">" + b; if (MC[k] == null) { [s.x, s.y] = WORLD.places[a]; MC[k] = G.minutesTo(s, WORLD.places[b]); } return MC[k]; };
  const s = hero("rogue", L); s.gold = 1e6; J.st(s).mer.cart = 4; J.st(s).mer.pts = 260;
  let town = "Whiterun", t = T0; const hours = 3, end = t + hours * 3600, g0 = s.gold; at(s, town);
  const pool = ["Whiterun", "Solitude", "Riften", "Markarth", "Windhelm", "Falkreath", "Morthal", "Dawnstar", "Riverwood", "Rorikstead"];
  while (t < end) {
    for (const g of Object.keys(J.st(s).mer.cargo)) J.sell(s, g, 99, t);
    let best = null;
    for (const g of J.forSale(town, t)) for (const to of pool) if (to !== town) {
      const m = mins(s, town, to), n = J.cap(s); let bu = 0, se = 0;
      for (let k = 0; k < n; k++) { bu += J.buyAt(s, town, g, k, t); se += J.sellAt(s, to, g, k, t); }
      const v = (se - bu) / (m + 2); if (!best || v > best.v) best = { v, g, to, m };
    }
    if (!best) break;
    J.buy(s, best.g, 99, t); t += best.m * 60 + 120; town = best.to; at(s, town);
  }
  for (const g of Object.keys(J.st(s).mer.cargo)) J.sell(s, g, 99, t);
  const MCc = {}; const cs = hero("rogue", L); J.st(cs).mer.pts = 260; let cg = 0, cm = 0;
  for (const town2 of ["Whiterun", "Riften", "Markarth", "Solitude"]) { at(cs, town2); for (const o of J.conOffers(cs)) { cg += o.pay; cm += mins(cs, town2, o.to) + 2; } }
  return { wagon: Math.round((s.gold - g0) / hours), contracts: Math.round(cg / Math.max(1, cm) * 60) };
}
// districts: every district task in a big town (Town Regular: +25% pay, 5 at once), each again after half a game day
// (one real hour); visit tasks cost the walk there and back, bring tasks the price of the goods.
function districtGold(L) {
  const best = [];
  for (const town of ["Whiterun", "Solitude", "Riften", "Windhelm", "Markarth"]) {
    const s = at(hero("rogue", L), town); s.perks.td_regular = 1; for (const id of Object.keys(PERKS.BY_ID)) if (/regular/i.test(id)) s.perks[id] = 1;
    let gold = 0, mins = 0;
    for (const d of TDIST.of(town)) {
      const o = TDIST.offer(s, d.id); if (!o) continue;
      if (o.type === "bring") { let cost = 0; try { cost = G.buyPrice(s, o.item, town) * o.n; } catch (e) { cost = (D.ITEMS[o.item]?.value || 5) * o.n; } gold += o.gold - cost; mins += 3; }
      else { const m = G.minutesTo(s, WORLD.places[o.to]); gold += o.gold; mins += 2 * m + 3; }
    }
    best.push([town, Math.round(gold / Math.max(1, Math.max(60, mins)) * 60)]);
  }
  best.sort((a, b) => b[1] - a[1]); return best[0];
}
function homeGold() { const R = HOMESMOD.RENT; return Math.round((R.guest + R.stable) * 1.25 * 12 / 24); }   // a fully rented cabin with Landlord, per real hour (12 game days a real day)
const GL = (process.env.GLV || "10,20,30").split(",").map(Number), RUNS_D = +(process.env.DRUNS || 10);
const rows = [];
for (const L of GL) {
  const d = dungeonGold(L, RUNS_D), h = huntGold(L), b = bardGold(L), m = merchGold(L), ds = districtGold(L), hm = homeGold();
  rows.push({ L, dungeon: d.gph, hunt: h, bard: b, wagon: m.wagon, contracts: m.contracts, district: ds[1], home: hm, d });
  console.log("gold/h L" + L + ": dungeons " + d.gph + " (coin " + d.coin + "/h, " + d.perRun + " a run, ~" + d.mins + " min, " + d.done + "/" + (d.done + d.lost) + " finished) · hunting " + h + " · bard " + b + " · merchant's wagon " + m.wagon + " · caravan contracts " + m.contracts + " · districts " + ds[1] + " (" + ds[0] + ") · home rents " + hm);
}
for (const r of rows) {
  for (const k of ["hunt", "bard", "wagon", "contracts", "district", "home"]) ok(r[k] < r.dungeon, "L" + r.L + ": " + k + " pays less than dungeons (" + r[k] + " vs " + r.dungeon + ")");
  ok(r.dungeon < 5000, "L" + r.L + ": dungeons don't print money either (" + r.dungeon + "/h)");
}
globalThis.__gold = rows;
}
ok(errs === 0, "no errors (" + errs + ")");
console.log(fails ? fails + " FAILED, " + pass + " passed" : "bal stack ok (" + pass + " checks)");
globalThis.__fails = fails;
`, c);
process.exit(c.__fails ? 1 : 0);
