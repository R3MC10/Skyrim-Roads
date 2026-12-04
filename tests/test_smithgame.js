const __GAME = process.env.W || require("path").join(__dirname, "../game/");
/* What forging gives back (smithgame.js): the material-saving roll stays small and only for great forging, and the
   Forge Sense perk really changes the forge games. The game itself: tests/test_mg_craft.js. Prints "smithgame ok". */
const fs = require("fs"), vm = require("vm");
const W = process.env.W || __GAME + "";
const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String };
vm.createContext(c);
for (const f of ["data.js", "world.js", "terrain.js", "formulas.js", "perks.js", "perkfx.js", "powers.js", "engine.js", "events.js", "dungeons.js", "towns.js", "wevents.js", "enchanting.js", "quests.js", "horses.js", "hall.js", "bounty.js", "visits.js", "cooking.js", "arena.js", "market.js", "smithing.js", "mp.js", "craftgames.js", "smithgame.js"])
  vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c);
vm.runInContext(`
let fails = 0, n = 0; const ok = (cnd, m) => { n++; if (!cnd) { fails++; console.log("FAIL", m); } };
const SG = SMITHGAME;
const seeded = (seed) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const fresh = () => { const s = G.newSave("A", "Smith", "nord"); s.location = "Whiterun"; [s.x, s.y] = WORLD.places.Whiterun; s.inv = []; s.gold = 0; return s; };

// 1-2. the forging game itself is mg_craft.js "forge" now (tests/test_mg_craft.js); this file keeps what forging gives back
ok(typeof SMITHGAME.play === "undefined" && typeof SMITHGAME.saveRoll === "function", "the old bar game is gone, the save roll stays");
ok(CG.pick("hammer", { id: "iron_sword" }) === "forge" && CG.pick("hammer", { id: "leather_armor" }) === "tan", "the forge plays the new forge game (leather is cut)");

// 3. the material-saving chance stays small
{ ok(SG.saveChance(0.69) === 0 && SG.saveChance(0.5) === 0, "no saving below great work");
  ok(SG.saveChance(1) > 0.1 && SG.saveChance(1) <= 0.2, "perfect: about 12% " + SG.saveChance(1));
  ok(SG.saveChance(1, 1, 0.5) === 0.2, "capped at 20%");
  ok(SG.saveChance(1, 0.25) < SG.saveChance(1), "fades with the day's bonus crafts"); }

// 8. Forge Sense: a real effect (the forge games are more forgiving, the metal cools slower per blow, more saving)
{ const s = fresh(); s.perks = s.perks || {};
  const w0 = CG.widen(s, "forge", 30); s.perks.forge_sense = 2;
  ok(PFX.num(s, "forgeheat") === 0.5 && PFX.num(s, "forgecool") === 0.4 && Math.abs(PFX.num(s, "forgesave") - 0.06) < 1e-9, "perk ranks add up");
  ok(CG.widen(s, "forge", 30) > w0 * 1.4, "Forge Sense widens the forge game");
  ok(SG.saveChance(0.9, 1, PFX.num(s, "forgesave")) > SG.saveChance(0.9), "Forge Sense saves material more often");
  ok(PERKS.BY_ID.forge_sense && PERKS.BY_ID.forge_sense.skill === "Smithing", "Forge Sense is a Smithing perk");
  for (const id of ["steel_smithing", "arcane_blacksmith", "elven_smithing", "dwarven_smithing", "advanced_armors", "prospector", "whetstone"]) ok(PERKS.BY_ID[id], "old perk id kept: " + id); }

// 9. crafting: great forging may save one material; the forge still uses up the rest
{ const need = SMITH.RECIPES.iron_sword.mats;
  const mk = () => { const s = fresh(); G.give(s, "mat_iron", 10); G.give(s, "mat_strips", 6); return s; };
  let s = mk(); SG._pend({ id: "iron_sword", grade: "perfect", q: 1 }); let m = CG.smithMake(s, "iron_sword", "perfect", () => 0);
  ok(/save 1 Iron Ingot/.test(m), "lucky roll saves one ingot: " + m);
  ok(SMITH.count(s, "mat_iron") === 10 - need[0][1] + 1 && SMITH.count(s, "mat_strips") === 6 - need[1][1], "only one piece comes back, strips used up");
  ok(s.inv.find((r) => r.item === "iron_sword").temper === 2, "still the usual perfect temper");
  s = mk(); SG._pend({ id: "iron_sword", grade: "perfect", q: 1 }); m = CG.smithMake(s, "iron_sword", "perfect", () => 0.99);
  ok(!/save/.test(m) && SMITH.count(s, "mat_iron") === 10 - need[0][1], "unlucky roll: all used");
  s = mk(); SG._pend({ id: "iron_dagger", grade: "perfect", q: 1 }); m = CG.smithMake(s, "iron_sword", "perfect", () => 0);
  ok(!/save/.test(m), "a result for another item doesn't count");
  s = mk(); SG._pend({ id: "iron_sword", grade: "good", q: 0.5 }); m = CG.smithMake(s, "iron_sword", "good", () => 0);
  ok(!/save/.test(m), "good work never saves");
  s = mk(); m = CG.smithMake(s, "iron_sword", CG.QUICK, () => 0);
  ok(!/save/.test(m) && SMITH.count(s, "mat_iron") === 10 - need[0][1], "quick craft = plain crafting");
  s = mk(); SG._pend({ id: "iron_sword", grade: "botched", q: 0.05 }); m = CG.smithMake(s, "iron_sword", "botched", () => 0);
  ok(/^Botched/.test(m) && !/scrap/.test(m), "botched is the old botch");
  // over many crafts the saving stays rare
  let saved = 0; s = fresh(); G.give(s, "mat_iron", 2000); G.give(s, "mat_strips", 2000); const r = seeded(9);
  for (let i = 0; i < 400; i++) { SG._pend({ id: "iron_dagger", grade: "perfect", q: 1 }); if (/save 1/.test(CG.smithMake(s, "iron_dagger", "perfect", r))) saved++; }
  ok(saved < 400 * 0.12, "saving stays rare over a long session: " + saved + "/400"); }

console.log(fails ? fails + " of " + n + " checks failed" : "smithgame ok · " + n + " checks");
if (fails) throw new Error("smithgame failed");
`, c);
