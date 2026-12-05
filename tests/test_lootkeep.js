// The party leader walks out of a dungeon: the loot vote shares out the pile, and the others may go on with a new leader.
// What they find after that used to go into the same pile, which no second vote ever shared out (lost for good). Now finds
// stay with whoever found them once the pile was shared out; before that they still go to the pile.   node tests/test_lootkeep.js
// [party2] The leader walking out now takes everyone out (test_leaderleave.js); this still applies when the party goes on after
// the boss vote opened (a deep expedition's next level) or a store never took the "all leave".
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
let n = 0, fails = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log("FAIL " + m); } };
const c = { console, Math, Date, JSON, Object, Array, Set, Map, Number, String, RegExp, Promise, Error, setTimeout, clearTimeout };
c.window = c; c.D = { ITEMS: { steel_sword: { name: "Steel Sword", slot: "weapon" } } }; c.G = { now: () => 1e6 }; vm.createContext(c);
vm.runInContext(fs.readFileSync(W + "lootvote.js", "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: "lootvote.js" });
const L = c.LOOTVOTE;
async function main() {
  for (const { voted, leaseBusy } of [{}, { voted: true }, { leaseBusy: true }]) {
    const run = { id: "r1", leader: "b", members: [{ id: "a", left: true }, { id: "b" }, { id: "c" }], path: [[0, 0]], acts: {}, pool: { items: [], gold: 0 },
      ...(voted ? { vote: { t: 1, ends: 2, members: ["a", "b", "c"], leader: "a", votes: {}, sealed: { votes: {}, bonus: {}, t: 2 } } } : {}) };
    const s = { id: "b", gold: 10, inv: [], nextInv: 1, dungeon: { run: "r1", row: 0, col: 0, cstep: 1 } };
    const DB = { r1: run };
    let elapsed = 0, attempts = 0;
    c.setTimeout = (fn, delay) => { elapsed += delay; fn(); };
    const Store = { async change(col, id, fn) {
      attempts++;
      if (leaseBusy && elapsed < 5000) return null;
      const nx = fn(JSON.parse(JSON.stringify(DB[id]))); DB[id] = nx; return { after: nx };
    } };
    const ui = L.ui({ S: () => s, runs: () => [DB.r1], Store, toast() {}, esc: (x) => x, persist() {}, openModal() {}, closeModal() {}, modalOpen: () => false, renderDungeon() {}, dungeonAct() {} });
    const res = await ui.aroundAct("fight", () => { s.gold += 50; s.inv.push({ id: s.nextInv++, item: "steel_sword", qty: 1 }); return { text: "Won." }; });
    if (!voted) {
      ok(s.gold === 10 && !s.inv.length && DB.r1.pool.gold === 50 && DB.r1.pool.items.length === 1, "before the share-out: finds go to the party pile " + JSON.stringify(DB.r1.pool));
      if (leaseBusy) {
        ok(attempts === 7 && elapsed >= 5000, "room action retries after the five-second store lease: " + attempts + " at " + elapsed + "ms");
        ok(DB.r1.acts[0]?.join(",") === "fight" && DB.r1.actIds?.length === 1 && DB.r1.pool.items[0]?.qty === 1,
          "after the lease: the fight and loot are recorded exactly once");
      }
    } else {
      ok(s.gold === 60 && s.inv.length === 1, "after the share-out: the finder keeps the gold and the sword (" + s.gold + ", " + s.inv.length + ")");
      ok(DB.r1.pool.gold === 0 && !DB.r1.pool.items.length, "after the share-out: nothing goes into the old pile");
      ok(!/loot pile/.test(res.text), "no 'into the party's loot pile' line after the share-out: " + res.text);
      ok((DB.r1.acts[0] || []).includes("fight"), "the choice is still recorded for the others to follow");
    }
  }
  console.log(fails ? `FAILED ${fails} of ${n}` : `lootkeep ok (${n} checks)`);
  process.exit(fails ? 1 : 0);
}
main();
