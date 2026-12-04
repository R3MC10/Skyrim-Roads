/* Mini-game rework part 4 (activities): gathering, mining, hunting, fishing, the bard, tavern moves. node test_mg_acts.js
   Pure parts only (no page): every game is solvable (a perfect hand scores Perfect), scores fall with sloppier hands,
   the model average player (skill 0.5) lands near the old games' spread / averages (calibration), and the perks that
   now drive these games have real effects. The dungeon puzzles have their own test (test_dungeongames.js). */
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const c = vm.createContext({ console, Math, Date, JSON, Object, Array, Set, Map, Number, String, RegExp });
for (const f of ["mgcore.js", "mg_fight.js", "mg_gather.js", "mg_wild.js", "mg_bard.js", "mg_tavern.js"]) vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c);
const { MGCORE: C, MGGATHER: GA, MGWILD: WI, MGBARD: BA, MGTAVERN: TV, MGFIGHT: F } = c;
let fails = 0, n = 0;
const ok = (v, m) => { n++; if (!v) { fails++; console.log("FAIL", m); } };
const near = (a, b, d) => Math.abs(a - b) <= d;

// ---- 1. harvesting: seven kinds, each solvable, each calibrated
for (const kind of Object.keys(GA.K)) {
  const best = C.calibrate(GA.harvest, { kind }, 200, 1, 3, 1), avg = C.calibrate(GA.harvest, { kind }, 600, 0.5, 7, 1), low = C.calibrate(GA.harvest, { kind }, 300, 0.1, 5, 1);
  console.log(`  harvest ${kind}: best P${(best.perfect * 100).toFixed(0)} · average P${(avg.perfect * 100).toFixed(0)} G${(avg.good * 100).toFixed(0)} R${(avg.poor * 100).toFixed(0)} · clumsy R${(low.poor * 100).toFixed(0)}`);
  ok(best.perfect >= 0.4 && best.poor <= 0.06, `${kind}: a sure hand picks well (P ${best.perfect.toFixed(2)})`);
  ok(near(avg.perfect, C.TARGET.perfect, 0.07) && near(avg.poor, C.TARGET.poor, 0.07), `${kind}: the average hand lands near the old spread (${avg.perfect.toFixed(2)} / ${avg.poor.toFixed(2)})`);
  ok(low.poor > avg.poor + 0.15, `${kind}: a clumsy hand bruises more (${low.poor.toFixed(2)})`);
  const sure = C.calibrate(GA.harvest, { kind }, 600, 0.5, 7, 1.3);
  ok(sure.perfect > avg.perfect + 0.03 && sure.poor <= avg.poor, `${kind}: Sure Hands (×1.3) really helps (${avg.perfect.toFixed(2)} → ${sure.perfect.toFixed(2)})`);
}
// answers that are plainly wrong score badly
{ const r = C.rng(4), pz = GA.harvest.setup({ g: { kind: "flower" }, w: 1, rnd: r });
  ok(GA.harvest.score(pz, { line: [[5, 5], [10, 5]] }, { w: 1 }).score < 0.2, "flower: missing the stem is no cut");
  const leafy = pz.leaves[0], e = GA.K.flower.err(pz, { line: [[pz.cut[0] - 14, pz.cut[1]], [pz.cut[0] + 14, pz.cut[1]]] }), e2 = GA.K.flower.err(pz, { line: [[leafy.x - 2, leafy.y - 14], [leafy.x + 18, leafy.y + 14]] });
  ok(e2.bruise >= 1 || e2.e > e.e, "flower: slicing through a leaf costs"); }
{ const r = C.rng(5), pz = GA.harvest.setup({ g: { kind: "berry" }, w: 1, rnd: r });
  const good = pz.berries.map((b, i) => [i, (b.stalk + 180) % 360]).filter((x) => pz.berries[x[0]].ripe), greedy = pz.berries.map((b, i) => [i, (b.stalk + 180) % 360]);
  ok(GA.harvest.score(pz, { picks: good }, { w: 1 }).score > 0.9 && GA.harvest.score(pz, { picks: greedy }, { w: 1 }).score < GA.harvest.score(pz, { picks: good }, { w: 1 }).score - 0.2, "berries: picking the green ones too costs"); }
{ const r = C.rng(6), pz = GA.harvest.setup({ g: { kind: "root" }, w: 1, rnd: r });
  const tight = Array.from({ length: 30 }, (_, i) => [pz.c[0] + Math.cos(i / 29 * 6.283) * 6, pz.c[1] + 8 + Math.sin(i / 29 * 6.283) * 6]);
  ok(GA.harvest.score(pz, { ring: tight }, { w: 1 }).score < 0.35, "root: a ring through the roots cuts them"); }
ok(Object.keys(GA.K).length === 7 && Object.keys(GA.K).every((k) => GA.K[k].tip && GA.K[k].demo), "every plant has its rule line and a ghost lesson");

// ---- 2. mining: blows by the crack; the economy stays where it was
{ const plan = () => ({ cells: Array.from({ length: 16 }, (_, j) => ({ kind: j < 4 ? "ore" : j === 4 ? "gem" : "stone", item: j === 4 ? "gem_ruby" : "ore_iron", hp: j < 4 ? 3 : j === 4 ? 4 : 1, glint: j < 3, broken: false })), swings: 15, swings0: 15, got: {} });
  const pz = GA.mine.setup({ g: { plan: plan() }, w: 1, rnd: C.rng(2) }), s = GA.seamOf(pz, 0, 0);
  ok(GA.blowScore(pz, 0, 0, s.mouth, s.ang, 1) === 1, "a blow on the crack's mouth, along it: Perfect");
  ok(GA.powerOf(GA.blowScore(pz, 0, 0, s.mouth, s.ang + 90, 1)) < 3, "across the crack: not Perfect (angle matters)");
  ok(GA.powerOf(GA.blowScore(pz, 0, 0, [s.mouth[0] + 9, s.mouth[1] + 9], s.ang, 1)) === 1, "off the mouth: a glancing blow");
  const s2 = GA.seamOf(pz, 0, 1); ok(s2.mouth[0] !== s.mouth[0] || s2.ang !== s.ang, "each blow opens the next crack");
  // the blow spread of the average miner ~ the old meter's (25 / 55 / 20)
  const t = { 3: 0, 2: 0, 1: 0 }; let m = 0;
  for (let k = 0; k < 300; k++) { const p = plan(), z = GA.mine.setup({ g: { plan: p }, w: 1, rnd: C.rng(100 + k) }), a = GA.mine.sim(z, 0.5, C.rng(k), { w: 1 }); const hit = {}; for (const [i, x, y, ang] of a.blows) { const kk = hit[i] = (hit[i] || 0); hit[i]++; if (p.cells[i].kind === "stone") continue; t[GA.powerOf(GA.blowScore(z, i, kk, [x, y], ang, 1))]++; m++; } }
  console.log(`  mining blows (average miner): Perfect ${(t[3] / m * 100).toFixed(0)}% Good ${(t[2] / m * 100).toFixed(0)}% glancing ${(t[1] / m * 100).toFixed(0)}%`);
  ok(near(t[3] / m, 0.25, 0.07) && near(t[1] / m, 0.2, 0.07), "mining: the average blow spread matches the old meter");
  const pro = GA.mine.setup({ g: { plan: plan(), spot: true }, w: 1, rnd: C.rng(2) }); ok(pro.spot, "Prospector: every vein and its crack shows"); }

// ---- 3. hunting: the stalk is a fair puzzle; perks and the wind matter
{ const g = { skittish: 1, sneak: 20, kind: "arrow" };
  const rate = (gg, sk, N = 250) => { const r = C.rng(9); let bolt = 0, steps = 0; for (let i = 0; i < N; i++) { const pz = WI.stalk.setup({ g: gg, rnd: r, w: 1 }), a = WI.stalk.sim(pz, sk, r), x = WI.replay(pz, a); if (x.bolted || !x.ready) bolt++; steps += x.n; } return { bolt: bolt / N, steps: steps / N }; };
  const avg = rate(g, 0.5), good = rate(g, 0.95), bad = rate(g, 0.05), stalker = rate({ ...g, stalk: 0.5 }, 0.5);
  console.log(`  stalk: average bolts ${(avg.bolt * 100).toFixed(0)}% in ${avg.steps.toFixed(1)} steps · sharp ${(good.bolt * 100).toFixed(0)}% · careless ${(bad.bolt * 100).toFixed(0)}% · Stalker ${(stalker.bolt * 100).toFixed(0)}%`);
  ok(avg.bolt > 0.04 && avg.bolt < 0.22, "the average hunter gets a shot most of the time");
  ok(good.bolt < avg.bolt && bad.bolt > avg.bolt, "reading the looks and the wind pays");
  ok(stalker.bolt < avg.bolt, "Stalker: animals take fright less");
  ok(avg.steps > 6 && avg.steps < 20, "a stalk is a handful of moves, not a slog");
  const pz = WI.stalk.setup({ g, rnd: C.rng(3), w: 1 });
  const down = [pz.A[0] - Math.cos(pz.wind.ang * Math.PI / 180) * 30, pz.A[1] - Math.sin(pz.wind.ang * Math.PI / 180) * 30];
  ok(pz.wind.str === 0 || WI.scentOn(pz, down) > 0.9 * pz.wind.str / 3, "standing upwind of it, your scent reaches it");
  const pzW = WI.stalk.setup({ g: { ...g, windK: 0.5 }, rnd: C.rng(3), w: 1 }); ok(pz.wind.str === 0 || WI.scentOn(pzW, down) < WI.scentOn(pz, down), "Wind Reader: half the scent");
  ok(WI.stepAlarm(pz, pz.Y, [pz.Y[0] + 10, pz.Y[1]], pz.sched.indexOf(1)) > WI.stepAlarm(pz, pz.Y, [pz.Y[0] + 10, pz.Y[1]], pz.sched.indexOf(0)), "moving while it looks up alarms it more");
  // the shot: the closer, the smaller the drop
  const near0 = WI.shotOf(pz, { moves: [] }), sh = { ...near0 }; ok(sh.d >= 0.2 && sh.d <= 0.75, "the stalk sets the bow's range");
  // heart shots: Clean Kill and Archery widen the bow's tolerance for the hunt
  const bowAt = (w, d) => C.calibrate(F.bow, { id: "bow", d, wind: 1 }, 400, 0.5, 3, w);
  const plain = bowAt(1.5, 0.6), ck = bowAt(1.5 * 1.5, 0.6);
  console.log(`  hunting shot (d 0.6): heart ${(plain.perfect * 100).toFixed(0)}% wound ${(plain.good * 100).toFixed(0)}% miss ${(plain.poor * 100).toFixed(0)}% · Clean Kill heart ${(ck.perfect * 100).toFixed(0)}%`);
  ok(plain.perfect > 0.3 && plain.poor < 0.2, "the average hunter's shot: a heart shot a third of the time, few misses");
  ok(ck.perfect > plain.perfect + 0.08, "Clean Kill: more heart shots");
  ok(bowAt(1.5, 0.35).perfect > plain.perfect, "stalking closer: an easier shot"); }

// ---- 4. fishing: casts read the water; the line by tension; Angler and Line Sense
{ const pz = WI.fish.setup({ g: { water: "river" }, rnd: C.rng(2), w: 1 }), lie = pz.lies[0], t = WI.targetOf(pz, lie);
  const aim = [t[0] - pz.wind * C.dist(pz.tip, t) * 0.045, t[1]];
  ok(WI.castErr(pz, aim).e < 0.2, "a cast that leads the current and leans into the wind lands on the lie");
  ok(WI.castErr(pz, lie.p).e > WI.castErr(pz, aim).e, "in a river, landing right on the fish is worse than upstream of it");
  const fishOf = (str, band = 0) => { const hw = Math.max(0.08, (0.17 - str * 0.012) * (1 + band)); return { str, line: 1, band: [0.56 - hw, 0.56 + hw], tire: 1, slackR: 1 }; };
  const land = (f, sk, N = 300) => { const r = C.rng(4); let L = 0; for (let i = 0; i < N; i++) { const p = WI.fish.setup({ g: { water: "lake" }, rnd: r, w: 1 }), a = WI.fish.sim(p, sk, r, { g: { f } }); if (WI.fight(f, p.runs, a.rounds).over === "landed") L++; } return L / N; };
  const avg = (land(fishOf(2), 0.5) + land(fishOf(3), 0.5) + land(fishOf(4), 0.5)) / 3, weak = land(fishOf(1), 0.5), strong = land(fishOf(5), 0.5);
  console.log(`  fishing: average angler lands ${(avg * 100).toFixed(0)}% (weak fish ${(weak * 100).toFixed(0)}%, strong ${(strong * 100).toFixed(0)}%) · sharp ${(land(fishOf(3), 0.95) * 100).toFixed(0)}% · careless ${(land(fishOf(3), 0.05) * 100).toFixed(0)}%`);
  ok(avg > 0.7 && avg < 0.9, "the average angler lands most fish");
  ok(weak > strong + 0.15, "strong fish take skill");
  ok(land(fishOf(3), 0.95) > land(fishOf(3), 0.05) + 0.2, "reading the runs pays");
  ok(land(fishOf(4, 0.4), 0.5) > land(fishOf(4), 0.5), "Angler: a wider band lands more");
  const f = fishOf(3); ok(WI.fight(f, pz.runs, Array.from({ length: 12 }, () => [0, 3])).over === "snap", "cranking flat out snaps the line");
  ok(WI.fight(f, pz.runs, Array.from({ length: 12 }, () => [0, 0])).over === "slip", "never taking line lets it go");
  const f2 = { ...f, slackR: 2 }; ok(WI.round(f2, { T: 0.1, dist: 1, stam: 1, slack: 1 }, { dir: "rest", pow: 0 }, 0, 0).over !== "slip" && WI.round(f, { T: 0.1, dist: 1, stam: 1, slack: 1 }, { dir: "rest", pow: 0 }, 0, 0).over === "slip", "Line Sense: a slack line holds one round longer");
  const r1 = WI.round(f, { T: 0.4, dist: 1, stam: 1, slack: 0 }, { dir: "L", pow: 1 }, 55, 1), r2 = WI.round(f, { T: 0.4, dist: 1, stam: 1, slack: 0 }, { dir: "L", pow: 1 }, -55, 1);
  ok(r1.T < r2.T, "the rod against the run eases the line"); }

// ---- 5. the bard: compose + dynamics; the average show pays what the rhythm game paid
{ const show = (sk, w = 1.05) => { const r = C.rng(2); let m = 0, k = 0; for (const song of Object.keys(BA.SONG_MOOD)) for (let i = 0; i < 30; i++) { const ctx = { g: { song, tier: 1 + (i % 4) }, w, rnd: r }, pz = BA.bard.setup(ctx); m += BA.bard.score(pz, BA.bard.sim(pz, sk, r), ctx).score; k++; } return m / k; };
  const avg = show(0.5), good = show(0.95), bad = show(0.05), cp = show(0.5, 1.35);
  console.log(`  bard: average show ${avg.toFixed(2)} (the rhythm game's average was ~0.58) · great bard ${good.toFixed(2)} · beginner ${bad.toFixed(2)} · Crowd Pleaser ${cp.toFixed(2)}`);
  ok(near(avg, 0.58, 0.05), "the average show scores what it used to (tips unchanged)");
  ok(good > avg + 0.15 && bad < avg - 0.1, "skill shows");
  ok(cp > avg + 0.03, "Crowd Pleaser / Speechcraft really help");
  const pz = BA.bard.setup({ g: { song: "frostbride", tier: 2 }, w: 1, rnd: C.rng(3) });
  ok(pz.mood === "sad" && pz.best > 0, "songs have moods; the best arrangement is known");
  const ids = BA.CHORDS.map((x) => x.id); let top = null, tv = -99; const cur = [];
  const go = (i) => { if (i === pz.n) { const p = BA.points(pz, cur); if (p > tv) { tv = p; top = cur.slice(); } return; } for (const id of ids) { cur[i] = id; go(i + 1); } }; go(0);
  const perfect = BA.bard.score(pz, { chords: top, lv: pz.dyn.slice() }, { w: 1 });
  ok(perfect.score > 0.99, "the best chords and the marked loudness: a perfect show");
  ok(BA.bard.score(pz, { chords: top.map(() => "storm"), lv: pz.dyn.slice() }, { w: 1 }).score < perfect.score - 0.3, "one chord all through drags");
  ok(BA.bard.score(pz, { chords: top, lv: pz.dyn.map(() => 3) }, { w: 1 }).parts.dyn < 0.8, "a flat loudness line misses the song");
  ok(BA.levels(pz, [[10, BA.levelY(1)], [150, BA.levelY(5)]]).every((v, i, a) => !i || v >= a[i - 1]), "the drawn line reads as loudness per bar"); }

// ---- 6. tavern moves: the grip gesture IS the stance; nothing else changes the rules
{ ok(TV.stanceOf([[50, 80], [50, 20]]) === "push" && TV.stanceOf([[50, 20], [50, 80]]) === "brace" && TV.stanceOf(TV.STANCE[2].strokes[0]) === "twist", "Iron Grip: up = Push, down = Brace, a curl = Twist");
  ok(TV.stanceOf([[50, 50], [52, 51]]) === null, "a twitch is no move");
  for (const d of [TV.dice, TV.card, TV.grip, TV.horn, TV.dish]) ok(d.id && d.view && d.demo && d.score({}, {}).score === 1, d.id + ": a core game with a lesson"); }

// ---- 7. nothing here counts down
for (const f of ["mg_gather.js", "mg_wild.js", "mg_bard.js", "mg_tavern.js"]) { const s = fs.readFileSync(W + f, "utf8"); ok(!/limit\s*:/.test(s) && !/timedOut/.test(s), f + ": no time limit"); }

console.log(fails ? `${fails}/${n} FAILED` : `mg_acts ok (${n} checks)`);
process.exit(fails ? 1 : 0);
