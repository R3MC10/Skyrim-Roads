/* The escape intro (intro.js): state only, no page.
   W=/path/to/game/ node test_intro.js — prints ALL OK.
   - begin: rags on, gear/spells/gold stashed, at Helgen, the quest "Unbound" in the Journal, nothing tracked yet
   - rooms in order: loot rooms wait for the gear to be worn, "Wear it for me", the Journal waits for Track
   - the puzzle (wrong order hurts, right order opens), the tome (Flames), the two fights (won by a fresh hero, Torvar beside you)
   - finish: everything back (origin gear keeps its ids), spells back, gold back, opening quest from "On to Whiterun", event
   - skip: all gear worn as before; save round-trip (JSON) mid-intro resumes the same room; older heroes are not in the intro */
const fs = require("fs"), vm = require("vm");
const W = process.env.W || require("path").join(__dirname, "../game/");
const store = {};
const c = { process: { env: process.env }, console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, structuredClone,
  localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = String(v)), removeItem: (k) => delete store[k] } };
vm.createContext(c);
for (const f of ["vrand.js", "arttodo.js", "data.js", "world.js", "terrain.js", "formulas.js", "perks.js", "perkfx.js", "shieldfx.js", "foegroups.js", "legendary.js", "levelup.js", "powers.js", "engine.js", "foecap.js", "stacks.js", "events.js", "dungeons.js", "towns.js", "wevents.js", "weatherfx.js", "enchanting.js", "quests.js", "first30.js", "chargen_origins.js", "introart.js", "intro.js", "horses.js", "tomes.js", "magic.js", "spellbook.js", "mp.js", "combatai.js", "initiative.js", "foefield.js", "foeroles.js", "tbfight.js", "foekit.js", "fightread.js", "foeintent.js"])
  if (fs.existsSync(W + f)) vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^(?:const|let) (\w+) =/m, "var $1 ="), c);
vm.runInContext(`
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log("FAIL", m); } };
const I = INTRO;
const fresh = (race = "nord") => { const s = G.newSave("t" + Math.random(), "Tess", race); return s; };
const eq = (s) => s.loadouts[s.loadout].equipment;

// ---------------------------------------------------------------- begin
const s = fresh();
const kit = s.inv.map((r) => r.id), oldEq = { ...eq(s) }, oldSpells = s.spells.slice(), oldGold = s.gold;
ok(I.begin(s), "a new hero wakes in the cell");
ok(!I.begin(s), "only once");
ok(I.active(s) && !I.done(s) && I.beatOf(s).id === "wake", "first room: waking up");
ok(s.inv.length === 1 && s.inv[0].item === "prisoner_rags" && G.equipment(s).chest.item === "prisoner_rags", "only rags, worn");
ok(!s.spells.length && s.gold === 0, "no spells, no gold");
ok(s.location === "Helgen", "under Helgen");
ok(s.quests.escape && QUESTS.L.escape && QUESTS.L.escape.name === "Unbound", "the quest is in the Journal");
ok(s.trackQ === "", "not tracked yet (the Journal room teaches it)");
ok(I.done(fresh()), "an older / other hero is not in the intro");

// ---------------------------------------------------------------- rooms
ok(!I.advance(s), "the wake room needs its button");
I.mark(s, "wake"); ok(I.advance(s) && I.beatOf(s).id === "rack", "on to the rack");
const got = I.loot(s, "weapons");
ok(got.length >= 1, "the rack has your weapon: " + got.join(", "));
ok(I.loot(s, "weapons").length === 0, "looted once");
ok(!I.ready(s), "the rack waits until the weapon is in hand");
ok(I.wearOld(s, "weapons") >= 1 && I.ready(s), "Wear it for me puts it in hand");
ok(eq(s).weapon === oldEq.weapon, "the same weapon (same id) as before the cell");
ok(I.advance(s) && I.beatOf(s).id === "jailer", "on to the jailer");

// the jailer, Torvar beside you: a fresh hero mostly wins
const winRate = (def, runs = 40) => { let w = 0; for (let i = 0; i < runs; i++) { const h = fresh(); const t = G.now(); const f = new G.Fight(h, { ...def }, null, t); f.allies.push({ name: "Torvar", dmg: 4 }); f.run({ t }); if (f.won) w++; } return w / runs; };
const jail = I.BEATS.find((b) => b.id === "jailer").foe, loot2 = I.BEATS.find((b) => b.id === "hall").foe;
const wj = winRate(jail), wl = winRate(loot2);
console.log("win rates (auto, fresh nord + Torvar): jailer", wj, "looters", wl);
ok(wj >= 0.75, "the jailer is an easy first fight");
ok(wl >= 0.6, "the looters are beatable");
I.mark(s, "jailer"); ok(I.advance(s) && I.beatOf(s).id === "chest", "on to the chest");
I.loot(s, "armor"); ok(!I.ready(s), "the chest waits until the armour is on");
I.wearOld(s, "armor"); ok(I.ready(s) && G.equipment(s).chest.item !== "prisoner_rags", "armour on");
ok(I.advance(s) && I.beatOf(s).id === "sneak", "on to the sleeping guard");
I.mark(s, "sneak"); I.advance(s); ok(I.beatOf(s).id === "gate", "on to the gate");
I.mark(s, "gate"); I.advance(s); ok(I.beatOf(s).id === "puzzle", "on to the puzzle");

// puzzle
const sol = I.solution(s);
ok(sol.length === 3 && new Set(sol).size === 3 && JSON.stringify(sol) === JSON.stringify(I.solution(s)), "three different animals, stable");
const hp0 = G.curHealth(s); s.intro.pil = [0, 0, 0];
if (sol.every((k, i) => k === I.PILLARS[0])) s.intro.pil = [1, 1, 1];
const wrong = I.pull(s); ok(!wrong.ok && G.curHealth(s) < hp0, "wrong order: darts");
for (let i = 0; i < 3; i++) while (I.PILLARS[s.intro.pil[i]] !== sol[i]) I.turnPillar(s, i);
ok(I.pull(s).ok && I.advance(s) && I.beatOf(s).id === "magic", "right order opens the door");

// tome
I.readTome(s); ok(s.spells.includes("flames"), "the tome teaches Flames");
ok(I.advance(s) && I.beatOf(s).id === "hall", "on to the hall");
I.mark(s, "hall"); I.advance(s); ok(I.beatOf(s).id === "journal", "on to the Journal");
ok(!I.advance(s), "the Journal waits for Track");
s.trackQ = "escape"; ok(I.advance(s) && I.beatOf(s).id === "exit", "tracked: on to the exit");

// save round-trip mid-intro
const copy = JSON.parse(JSON.stringify(s));
ok(I.active(copy) && I.beatOf(copy).id === "exit", "a saved game resumes the same room");

// finish
QUESTS.check(s);
ok(I.finish(s) && I.done(s) && !I.active(s), "out of the keep");
ok(!I.finish(s), "only once");
for (const id of kit) ok(s.inv.some((r) => r.id === id) || G.STACKABLE, "kit row back: " + id);
ok(oldSpells.every((sp) => s.spells.includes(sp)), "spells back");
ok(s.gold === oldGold, "gold back");
ok(s.quests.escape.done, "Unbound is done");
ok(!s.intro.stash, "the stash is gone");
if (typeof FIRST30 !== "undefined") ok(FIRST30.active(s) && s.quests.opening.stage === 2 && s.trackQ === "opening", "the opening goes on from On to Whiterun");

// ---------------------------------------------------------------- skip
const srt = (o) => JSON.stringify(Object.keys(o).sort().map((x) => [x, o[x]]));
const k = fresh("khajiit"), kEq = srt(eq(k)), kSp = k.spells.slice();
I.begin(k); I.mark(k, "wake"); I.advance(k); I.loot(k, "weapons");
ok(I.skip(k) && I.done(k), "skip ends it");
ok(srt(eq(k)) === kEq, "skip: everything worn exactly as before");
ok(kSp.every((sp) => k.spells.includes(sp)), "skip: spells back");
ok(k.intro.skipped, "remembered as skipped");

// ---------------------------------------------------------------- a hero with no weapon finds a dagger
const m = fresh(); m.inv = m.inv.filter((r) => D.ITEMS[r.item].slot !== "weapon"); delete eq(m).weapon;
I.begin(m); I.mark(m, "wake"); I.advance(m); I.loot(m, "weapons");
ok(m.inv.some((r) => r.item === "iron_dagger"), "no weapon in the kit: an iron dagger on the rack");

// ---------------------------------------------------------------- after character creation: prison (chargen_origins.js) then the cell
if (typeof CGORIGIN !== "undefined" && CGORIGIN.prison) {
  const p = fresh("redguard");
  try { CGORIGIN.apply(p, { origin: "legion", calling: "warrior" }); } catch (e) { /* older shape */ }
  const kitItems = p.inv.filter((r) => r.item !== "prisoner_rags").map((r) => r.item).sort(), g0 = p.gold;
  CGORIGIN.prison(p);
  ok(p.startKit && G.equipment(p).chest.item === "prisoner_rags", "prison: rags, kit packed");
  I.begin(p);
  ok(!p.startKit && p.inv.filter((r) => r.item === "prisoner_rags").length === 1, "the cell takes the packed kit (one set of rags)");
  ok(p.intro.done === false, "S.intro.done is false while the escape runs (campaign menus)");
  I.mark(p, "wake"); I.advance(p); I.loot(p, "weapons"); I.wearOld(p, "weapons");
  ok(!!p.loadouts[p.loadout].equipment.weapon, "the origin's weapon comes back from the rack, in hand");
  I.finish(p);
  const back = p.inv.filter((r) => r.item !== "prisoner_rags" && r.item !== "tome_flames" && r.item !== "iron_dagger").map((r) => r.item).sort();
  ok(kitItems.every((it) => back.includes(it)), "every kit item is back: " + kitItems.join(","));
  ok(p.gold === g0, "kit gold back");
  ok(G.equipment(p).chest && G.equipment(p).chest.item !== "prisoner_rags" || !kitItems.some((it) => D.ITEMS[it].slot === "chest"), "armour worn at the end");
}

// ---------------------------------------------------------------- quest stages follow the rooms
const q = fresh(); I.begin(q); I.mark(q, "wake"); I.advance(q); QUESTS.check(q);
ok(q.quests.escape.stage >= 1, "the Journal's quest follows the rooms");
ok(I.BEATS.length === 11 && I.QLINE.stages.length === 11, "11 rooms, 11 quest steps");
console.log(fails ? fails + " FAILED of " + n : "ALL OK (" + n + " checks)");
if (fails) process.exitCode = 1;
`, c);
