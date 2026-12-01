/* The fight holds still under a fight minigame (fighthold.js). W=/path/to/game/ node test_fighthold.js — ALL OK. */
const path = require("path"), fs = require("fs");
const W = process.env.W || path.join(__dirname, "..", "game") + "/";
let bad = 0;
const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) bad++; };
// a tiny page: one running animation under the fight, one inside the minigame
const anim = (inMg) => ({ playState: "running", playbackRate: 1, effect: { target: { closest: (s) => (inMg && s === ".tbtime" ? {} : null) } } });
const under = anim(false), own = anim(true), done = { playState: "finished", playbackRate: 1, effect: { target: { closest: () => null } } };
global.document = { getAnimations: () => [under, own, done] };
const H = (0, eval)(fs.readFileSync(W + "fighthold.js", "utf8") + "\nFIGHTHOLD");
const el = { isConnected: true, _fin: false };
ok(!H.held(), "nothing held at first");
let woke = 0; H.onRelease(() => woke++);
H.hold(el);
ok(H.held(), "a minigame on screen holds the fight");
ok(under.playbackRate === 0, "an animation under it stands still (speed 0)");
ok(own.playbackRate === 1, "the minigame's own animation keeps running");
ok(done.playbackRate === 1, "a finished one is left alone");
H.onRelease(() => woke++);
el._fin = true;
ok(!H.held(), "a resolved minigame (its grade showing) lets go");
ok(woke === 2 && under.playbackRate === 1, "letting go wakes the loops once and the animation picks up at its own speed");
ok(!H.held() && woke === 2, "nothing fires twice");
const el2 = { isConnected: true }; H.hold(el2); el2.isConnected = false;
ok(!H.held(), "an overlay removed by someone else lets go too");
const el3 = { isConnected: true }; H.hold(el3); H.drop(el3);
ok(!H.held(), "drop() lets go at once");
console.log(bad ? `${bad} FAILED` : "ALL OK"); process.exit(bad ? 1 : 0);
