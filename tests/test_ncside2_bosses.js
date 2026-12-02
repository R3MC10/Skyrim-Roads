// New-campaign side quests, batch 2: the NAMED BOSSES of the region quests and monster-family arcs.
// Each one is built the way the game builds it (NCSIDE.makeBoss: a DUNGEONS.ENEMY foe or a Hollow creature, × health,
// its own NCBOSS phases) and fought by 5 builds at its quest's level and a bit above. Checks: phases attach, no one-shots
// (no single hit over 60% of max health), not over in ≤2 rounds, winnable alone a fair share of the time, no NaN text.
//   node test_ncside2_bosses.js [--quick]
const fs = require("fs"), vm = require("vm"), path = require("path");
const quick = process.argv.includes("--quick");
const W = process.env.W || path.join(__dirname, "../game/");
const c = vm.createContext({ process: { env: process.env }, console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, WeakMap, Proxy, Number, String, RUNS: 10, NC2_FORCE: true });
const TBT = fs.readFileSync(path.join(__dirname, "test_tbfight.js"), "utf8");
const FILES = JSON.parse(TBT.match(/for \(const f of (\[[^\]]+\])\)/)[1]).filter((f) => f !== "tbfight.js" && f !== "foeintent.js")
  .concat(["campaign2.js", "arttodo.js", "dragons.js", "priests.js", "daedric.js", "foekit.js", "fightread.js", "foeintent.js", "initiative.js", "tbfight.js", "bossfight.js",
    "nc_gatedata.js", "nc_hush.js", "nc_hollow.js", "nc_bossphases.js", "dungeons.js", "dwemer.js", "nc_side.js",
    "nc_side_deepvault.js", "nc_side_vaalheim.js", "nc_side_farnorth.js", "nc_side_ashfold.js", "nc_side_arcs.js", "nc_side_arcs2.js"]);
for (const f of [...new Set(FILES)]) if (fs.existsSync(W + f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: f }); } catch (e) { if (/^nc_side/.test(f)) throw e; } }
vm.runInContext(TBT.slice(TBT.indexOf("const LEVELS"), TBT.indexOf("{ const TUNE")) + "; this.make = make;", c);
let fails = 0, n = 0;
const ok = (x, m) => { n++; if (!x) { fails++; console.log("FAIL " + m); } };
c.ok = ok;
vm.runInContext(`
const bad = (t) => /NaN|undefined|\\[object/.test(String(t));
const fightOf = (build, L, e) => { const s = make(build, L); s.health = G.maxHealth(s); s.healthTs = G.now(); const f = new G.Fight(s, e); f.allies = []; return f; };
const BUILDS = ["warrior", "twohand", "archer", "mage", "spellsword"];
const N = ${quick ? 4 : 10};
const list = [];
for (const id of NCSIDE.ORDER) { const q = NCSIDE.Q[id]; for (const g of q.stages) if (g.boss) list.push([id, q, g.boss]); }
ok(list.length >= 10, "named bosses found: " + list.length);
const rows = [];
let totalW = 0, totalK = 0;
for (const [id, q, b] of list) {
  for (const L of [q.level + 2, q.level + 8]) {
    let w = 0, r = 0, quick2 = 0, oneShot = 0, badText = 0, prof = 0;
    for (let i = 0; i < N; i++) {
      const s0 = make(BUILDS[i % BUILDS.length], L);
      const e = NCSIDE.makeBoss(s0, b, null);
      ok(e && e.boss && e.name === b.name.en, id + " builds its boss: " + (e && e.name));
      if (b.prof) ok(e.bossProf === b.prof, id + " boss keeps its phases");
      const f = fightOf(BUILDS[i % BUILDS.length], L, e), mh = G.maxHealth(f.s);
      const ss = TB.simulate(f, { trySneak: false });
      if (b.prof && f.bf && f.bf.prof === b.prof) prof++;
      let big = 0, prev = mh;
      for (const ev of ss.ev) { if (typeof ev.hp === "number") { big = Math.max(big, prev - ev.hp); prev = ev.hp; } }
      const won = f.ehp <= 0 && f.hp > 0;
      w += won; r += ss.round; if (won && ss.round <= 2) quick2++; if (big / mh > 0.6) oneShot++; if (ss.ev.some((x) => bad(x.text))) badText++;
    }
    totalW += w; totalK += N;
    rows.push(id.padEnd(32) + " L" + String(L).padEnd(3) + " win " + String(Math.round(100 * w / N)).padStart(3) + "%  rounds " + (r / N).toFixed(1));
    if (b.prof) ok(prof === N, id + " L" + L + ": its own phases attach in the fight (" + prof + "/" + N + ")");
    ok(oneShot === 0, id + " L" + L + ": no one-shots");
    ok(quick2 === 0, id + " L" + L + ": never over in 2 rounds");
    ok(badText === 0, id + " L" + L + ": fight text reads fine");
    if (L === q.level + 8) ok(w / N >= 0.4, id + " L" + L + ": winnable alone a fair share of the time (" + w + "/" + N + ")");
  }
}
console.log(rows.join("\\n"));
ok(totalW / totalK >= 0.55 && totalW / totalK <= 0.97, "overall: tough but fair (" + Math.round(100 * totalW / totalK) + "% wins)");
`, c);
console.log(fails ? fails + " FAILED (" + n + " checks)" : "ncside2 bosses ok (" + n + " checks)");
process.exit(fails ? 1 : 0);
