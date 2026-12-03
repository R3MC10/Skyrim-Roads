// A party member whose phone goes away in the middle of a party fight (sharedfight.js / tbfight.js): their phone had
// already picked up the turn ("ack"), then the app closed. The fight used to wait for them until the leader tapped
// Skip; now, once their card says offline and nothing came from them for 90 s, they guard and the fight goes on.
// A slow player who is still online is never dropped (the leader can still Skip them).   node tests/test_partydrop.js
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
let n = 0, fails = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log("FAIL " + m); } };
const c = { console: { log() {}, warn() {}, error() {} }, Math, Date, JSON, Object, Array, Set, Map, WeakMap, Number, String, RegExp, Promise, Error, structuredClone, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {} };
c.window = c; c.G = { Fight: function () {} }; c.G.Fight.prototype.run = function () {}; vm.createContext(c);
for (const f of ["initiative.js", "tbfight.js"]) vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: f });
const dropped = c.TB.Session.prototype.dropped, LOST = c.INIT.CFG.lostAfter * 1000;
const t0 = 1e12, sess = (on) => ({ remote: { online: () => on } });
const w = (o) => ({ pid: "p1", t0, seen: t0, al: { heardAt: t0 }, ...o });
// never picked up the turn
ok(!dropped.call(sess(false), w({}), t0 + LOST - 1000), "not dropped before lostAfter");
ok(dropped.call(sess(false), w({ al: {} }), t0 + LOST + 1000), "no answer and offline: dropped after lostAfter");
ok(!dropped.call(sess(true), w({ al: {} }), t0 + LOST + 1000), "no answer but online: not dropped");
// picked up the turn, then went away
ok(!dropped.call(sess(false), w({ ack: true }), t0 + 60000), "picked up the turn, offline for 60 s: still waited for");
ok(dropped.call(sess(false), w({ ack: true }), t0 + 95000), "picked up the turn, offline and silent for 95 s: guards, the fight goes on");
ok(!dropped.call(sess(true), w({ ack: true }), t0 + 600000), "picked up the turn, still online (thinking): never dropped");
ok(!dropped.call(sess(null), w({ ack: true }), t0 + 600000), "can't tell if they're online: not dropped (the leader can Skip)");
ok(!dropped.call(sess(false), w({ ack: true, al: { heardAt: t0 + 80000 } }), t0 + 95000), "heard from them 15 s ago: still waited for");
console.log(fails ? `FAILED ${fails} of ${n}` : `partydrop ok (${n} checks)`);
process.exit(fails ? 1 : 0);
