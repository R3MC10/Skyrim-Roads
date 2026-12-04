/* Balance: the Warbeat (time bars) against the old turn-based fights, the same heroes and foes, seeded dice.
   Long: named like the other balance sims, skip it in quick runs.   RUNS=12 node test_bal_sim_warbeat.js   (CI skips bal_sim files)
   Heroes from test_bal_stack.js (warrior, rogue, mage, archer at level 5 / 20 / 40, the gear, perks and runes a player
   would have) against regular foes, elites and dungeon masters; plus a warrior with two AI teammates, and parties of
   real players (coop4: you + 3, coop8: you + 7; their turns played by the AI in both systems, as in test_bal_stack).
   With strain on (every hero here is an old save: roles, banners and strain all open).
   Prints win %, fight length in old rounds (6 s of fight time = one round) and the biggest single hit on a strong foe.
   Fails when the bar is off the old fights by more than BAL.win points of win rate on average (or BAL.cell in one cell),
   fights get more than BAL.len shorter or longer on average, strong fights end in under 2 rounds, or a one-shot. */
const vm = require("vm");
const RUNS = +(process.env.RUNS || process.argv[2] || 12);
const c = require("./wbsim.js")({ seed: +(process.env.SEED || 7), runs: RUNS });
c.BAL = { win: 0.08, cell: 0.4, len: 0.25 };
vm.runInContext(`
let fails = 0; const ok = (v, m) => { if (!v) { fails++; console.log("FAIL " + m); } };
const KITS = (process.env.KITS || "warrior,rogue,mage,archer,party,coop4,coop8").split(","), LV = [5, 20, 40], FK = ["regular", "elite", "master"];
const BUILDS = ["warrior", "mage", "archer", "twohand", "spellsword"];
function mates(L, n) { const out = []; for (let i = 0; i < n; i++) { const sx = make(BUILDS[(i + 1) % BUILDS.length], L); sx.id = "m" + i; sx.name = "Mate" + i; const al = COOP.allyFromCard({ id: sx.id, name: sx.name, cur: G.maxHealth(sx), coop: { prof: COOP.profile(sx) } }); al.pid = sx.id; out.push(al); } return out; }
function one(kit, L, foe, wb) {
  const co = /^coop([0-9])$/.exec(kit), s = hero(kit === "party" || co ? "warrior" : kit, L), e = FOES[foe](L), f = new G.Fight(s, e);
  f.allies = kit === "party" ? party(s, L, foe) : co ? mates(L, +co[1] - 1) : [];
  const ss = (wb ? WARBEAT : TB).simulate(f, { t: G.now(), trySneak: kit === "rogue" || kit === "archer" });
  if (wb && ss.wb) { stats.cracks += ss.wb.cracks || 0; stats.fights++; }
  const mx = ss.ehpMax; let pe = mx, out = 0;
  for (const ev of ss.ev) { if ((ev.kind === "me" || ev.kind === "ally") && ev.dmg > 0) out = Math.max(out, Math.min(ev.dmg, pe) / mx); if (typeof ev.ehp === "number") pe = ev.ehp > 0 ? ev.ehp : mx; }
  if (!isFinite(f.hp) || !isFinite(f.ehp)) throw new Error("NaN " + kit + L + foe);
  return { won: f.won && !f.escaped ? 1 : 0, rounds: ss.round, out };
}
const pad = (v, n) => String(v).padStart(n);
const stats = { cracks: 0, fights: 0 };
console.log("kit        L  foe      | old win  rounds | bar win  rounds | big hit");
let dw = 0, dl = 0, cells = 0, errs = 0;
for (const kit of KITS) for (const L of LV) for (const foe of FK) {
  const a = { w: 0, r: 0, n: 0 }, b = { w: 0, r: 0, n: 0, o: 0 };
  for (let k = 0; k < RUNS; k++) {
    try { const x = one(kit, L, foe, false); a.w += x.won; a.r += x.rounds; a.n++; } catch (er) { errs++; if (errs < 4) console.log(er.stack); }
    try { const y = one(kit, L, foe, true); b.w += y.won; b.r += y.rounds; b.n++; b.o = Math.max(b.o, y.out); } catch (er) { errs++; if (errs < 4) console.log(er.stack); }
  }
  const aw = a.w / Math.max(1, a.n), bw = b.w / Math.max(1, b.n), ar = a.r / Math.max(1, a.n), br = b.r / Math.max(1, b.n);
  console.log(kit.padEnd(10), pad(L, 2), foe.padEnd(8), "|", pad(Math.round(aw * 100) + "%", 6), pad(ar.toFixed(1), 7), "|", pad(Math.round(bw * 100) + "%", 6), pad(br.toFixed(1), 7), "|", pad(Math.round(b.o * 100) + "%", 5));
  dw += bw - aw; dl += (br - ar) / Math.max(1, ar); cells++;
  ok(Math.abs(bw - aw) <= BAL.cell, kit + " L" + L + " " + foe + ": win rate " + Math.round(aw * 100) + "% → " + Math.round(bw * 100) + "%");
  if (foe !== "regular") ok(br >= 2, kit + " L" + L + " " + foe + ": strong fights last 2+ rounds (" + br.toFixed(1) + ")");
  if (foe !== "regular" && kit !== "party" && !/^coop/.test(kit)) ok(b.o <= 0.45, kit + " L" + L + " " + foe + ": no one-shot (" + Math.round(b.o * 100) + "%)");
}
console.log("cracks: " + (stats.cracks / Math.max(1, stats.fights)).toFixed(2) + " a fight on the bar");
console.log("average: win " + (dw / cells * 100 >= 0 ? "+" : "") + (dw / cells * 100).toFixed(1) + " points, length " + (dl / cells * 100 >= 0 ? "+" : "") + (dl / cells * 100).toFixed(1) + "%");
ok(errs === 0, errs + " errors");
ok(Math.abs(dw / cells) <= BAL.win, "average win rate within " + BAL.win * 100 + " points");
ok(Math.abs(dl / cells) <= BAL.len, "average fight length within " + BAL.len * 100 + "%");
console.log(fails ? fails + " FAILED" : "ALL OK");
if (fails) process.exit(1);
`, c);
