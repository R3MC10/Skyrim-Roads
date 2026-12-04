/* The shared mini-game core (mgcore.js). W=/path/to/game/ node test_mgcore.js — prints ALL OK.
   Pure parts only (no page): scoring tiers, shape recognition on sample strokes (clean, wobbly, wrong, backwards, half
   done, a sigil in any order), typed glyphs, swipes and angles, keyboard sequences, steadiness, headless play
   (scoreOf / simulate / calibrate) and the quick mode. Parts 2-4 of the mini-game rework build on exactly this. */
const path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const M = require(path.join(W, "mgcore.js"));
let fails = 0;
const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };

// 1. scoring
ok(M.fromError(0, 1) === 1 && M.tierOf(M.fromError(1, 1)) === "perfect" && M.tierOf(M.fromError(2, 1)) === "good" && M.tierOf(M.fromError(3, 1)) === "poor", "fromError: inside tol Perfect, out to 2.6 tol Good, beyond poor");
ok(M.tierOf(M.fromError(5, 1, 5.5)) === "good", "a longer Good stretch for angle games (goodAt)");
ok(M.fromError(100, 1) === 0, "a wild miss scores 0");
ok(Math.abs(M.TARGET.perfect + M.TARGET.good + M.TARGET.poor - 1) < 1e-9, "the target spread adds up");
ok(M.blend([[1, 1], [0, 1]]) < 0.5 && M.blend([[1, 1], [1, 1]]) === 1, "blend: one very bad part pulls the whole down");

// 2. shapes
const tri = { id: "tri", strokes: [[[50, 15], [85, 80], [15, 80], [50, 15]]] };
const zig = { id: "zig", strokes: [[[20, 20], [50, 40], [30, 60], [80, 80]]] };
const sq = { id: "sq", strokes: [[[22, 22], [78, 22], [78, 78], [22, 78], [22, 22]]] };
const circle = { id: "o", strokes: [Array.from({ length: 25 }, (_, i) => [50 + 34 * Math.cos(i / 24 * 2 * Math.PI), 50 + 34 * Math.sin(i / 24 * 2 * Math.PI)])] };
const sigil = { id: "sig", strokes: [[[20, 20], [80, 20]], [[50, 20], [50, 85]], [[25, 60], [75, 60]]] };
const all = [tri, zig, sq, circle, sigil];
const r = M.rng(9);
for (const t of all) {
  ok(M.compare(t.strokes, t).err < 0.01, `${t.id}: the exact shape matches (${M.compare(t.strokes, t).err.toFixed(3)})`);
  let cl = 0, wb = 0; for (let i = 0; i < 30; i++) { cl += M.compare(M.noisy(t, 1.5, r), t).err; wb += M.compare(M.noisy(t, 5, r), t).err; }
  ok(cl / 30 < 0.035 && wb / 30 > cl / 30 * 1.6, `${t.id}: a careful trace scores far better than a wobbly one (${(cl / 30).toFixed(3)} vs ${(wb / 30).toFixed(3)})`);
}
let right = 0, n = 0;
for (const t of all) for (let i = 0; i < 20; i++) { n++; if (M.recognize(M.noisy(t, 3, r), all)[0].id === t.id) right++; }
ok(right / n >= 0.95, `recognize picks the drawn shape out of five (${right}/${n})`);
ok(M.compare(zig.strokes, tri).err > 0.3, "a different shape is far off");
ok(M.compare([tri.strokes[0].slice().reverse()], tri).err > 0.1, "a one-stroke rune traced backwards counts against you");
ok(M.compare([[[20, 20], [50, 40]]], zig).err > 0.25, "half a rune is not a rune");
ok(M.compare([zig.strokes[0].map(([x, y]) => [x * 1.3 + 5, y * 1.3 - 4])], zig).err < 0.05, "a rune a little bigger and shifted is still the rune");
const shuffled = [sigil.strokes[2].slice().reverse(), sigil.strokes[0], sigil.strokes[1].slice().reverse()];
ok(M.compare(shuffled, sigil).err < 0.02, "a sigil drawn in any order and direction matches");
ok(M.compare([sigil.strokes[0], sigil.strokes[1]], sigil).err > 0.05, "a sigil missing a stroke doesn't");
ok(JSON.stringify(M.glyphOf(tri)) === JSON.stringify(["DR", "L", "UR"]) && M.glyphOf(sigil).filter((x) => x === "|").length === 2, "glyphOf: the 8-way key path, | where the pen lifts");
ok(M.seqErr(["U", "R"], ["U", "R"]) === 0 && Math.abs(M.seqErr(["U"], ["U", "R"]) - 0.5) < 1e-9 && M.seqErr(["L", "R"], ["U", "R"]) === 0.5, "seqErr: edit distance as a share");

// 3. gestures, angles, aim
const sw = M.swipe([[10, 50], [30, 51], [60, 50]]);
ok(sw.dir === "R" && Math.abs(sw.len - 50) < 0.1 && sw.straight > 0.99, "a swipe: direction, length, straightness");
ok(M.swipe([[50, 50], [50, 20]]).dir === "U" && M.swipe([[50, 50], [30, 70]]).dir === "DL", "screen directions (y down)");
ok(M.angDiff(350, 10) === 20 && M.angDiff(90, 270) === 180 && M.angOf(0, 1) === 90, "angles wrap around");
const st = M.steady({ start: 1, floor: 0.2, settle: 500 });
for (let i = 0; i < 100; i++) M.steadyStep(st, 0, 16);
const still = st.amp; for (let i = 0; i < 10; i++) M.steadyStep(st, 8, 16);
ok(still < 0.25 && st.amp > still + 0.3, "steadiness: holding still settles the sway, moving stirs it up");
const arc = M.ballistic({ x0: 0, y0: 0, ang: -45, v: 50, g: 60, wind: 10, steps: 40 });
ok(arc.length === 40 && arc[39][1] > arc[10][1] && arc[39][0] > arc[10][0], "ballistic: the arc comes back down");

// 4. keys
ok(M.keyName({ code: "KeyW" }) === "W" && M.keyName({ code: "ArrowLeft" }) === "Left" && M.keyName({ code: "Numpad7" }) === "Num7" && M.keyName({ key: " " }) === "Space", "keyName by code (any keyboard layout)");
ok(M.DIR_KEYS.W === "U" && M.DIR_KEYS.Left === "L" && M.DIR_KEYS.C === "DR" && M.DIR_KEYS.Num9 === "UR", "8 directions on WASD + QEZC, arrows and the number pad");
const seq = M.parseSeq("W d Shift+S ctrl+Space");
ok(seq.length === 4 && seq[1].k === "D" && seq[2].mods[0] === "Shift" && seq[3].mods[0] === "Ctrl" && seq[3].k === "Space", "parseSeq reads key combos");
ok(M.matchSeq(M.parseSeq("W D"), M.parseSeq("W D")).ok && !M.matchSeq(M.parseSeq("W A"), M.parseSeq("W D")).ok && M.matchSeq(M.parseSeq("W A"), M.parseSeq("W D")).n === 1, "matchSeq: exact, and how far in order");

// 5. headless play: a game defined once works in node
const coin = M.define({
  id: "test-coin", setup: (ctx) => ({ want: ctx.quick ? 0 : Math.floor(ctx.rnd() * 360), w: ctx.w }),
  score: (pz, a) => ({ score: M.fromError(M.angDiff(a.ang, pz.want), 10 * pz.w) }),
  sim: (pz, skill, rnd) => ({ ang: pz.want + M.gauss(rnd) * (30 - 25 * skill) }),
});
ok(M.DEFS["test-coin"] === coin, "define registers the game");
const sc = M.scoreOf(coin, {}, { ang: 0 }, { quick: true });
ok(sc.score === 1 && sc.tier === "perfect", "scoreOf: score a known answer without a screen (quick puzzle)");
const lo = M.calibrate(coin, {}, 600, 0.1, 3), hi = M.calibrate(coin, {}, 600, 0.9, 3);
ok(hi.perfect > lo.perfect + 0.2 && hi.poor < lo.poor, `calibrate: a better player gets more Perfects (${(lo.perfect * 100).toFixed(0)}% → ${(hi.perfect * 100).toFixed(0)}%)`);
ok(M.calibrate(coin, {}, 400, 0.5, 3, 1.5).perfect > M.calibrate(coin, {}, 400, 0.5, 3, 1).perfect, "wider tolerance (skill, perks, Easy timing) helps");
ok(["perfect", "good", "poor"].includes(M.simulate(coin, {}, 0.5).tier), "simulate: a model player's result");
ok(M.auto(coin).tier === "good" && M.auto(coin).score === 0.5, "Auto is the average result (Good)");
ok(typeof M.play(coin, null, {}).then === "function", "play without a screen resolves (to Auto)");
ok(M.PAL.good !== M.PAL.bad && Object.keys(M.HAPTIC).includes("perfect"), "colour-blind-safe palette and haptic patterns are there");

console.log(fails ? fails + " FAILED" : "ALL OK");
process.exit(fails ? 1 : 0);
