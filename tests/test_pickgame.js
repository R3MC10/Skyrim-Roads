// Pickpocket mini-game (pickgame.js → mg_thief.js): an average hand lifts as many purses as the old dice roll did.
const __GAME = process.env.W || require("path").join(__dirname, "../game/");
global.MGCORE = require(__GAME + "mgcore.js");
global.MGTHIEF = require(__GAME + "mg_thief.js");
const P = require(__GAME + "pickgame.js");
let bad = 0;
for (const c of [0.1, 0.3, 0.5, 0.7, 0.9]) {
  const o = P.avgOdds(c), ok = Math.abs(o - c) < 0.08;
  if (!ok) bad++;
  console.log(`chance ${c} -> average player lifts ${(o * 100).toFixed(1)}% ${ok ? "ok" : "BAD"}`);
}
const lo = P.cfgFor({ chance: 0.2, s: null }), hi = P.cfgFor({ chance: 0.8, s: null });
if (!(hi.w > lo.w)) { bad++; console.log("easier marks should be quieter BAD"); }
if (lo.clink !== true || lo.turn !== 1) { bad++; console.log("no perks: coins clink, heads turn fully BAD"); }
if (P.wants()) { bad++; console.log("no mini-game outside a browser BAD"); }
if (bad) { console.log("FAILED", bad); process.exit(1); }
console.log("pickgame ok");
