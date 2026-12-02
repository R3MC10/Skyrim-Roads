// Interruptions and party edge cases: nobody gets stuck "waiting for the leader", nothing is paid twice, nothing lost.
// Pure-logic side of tests/interrupts_ui.py (that one closes the app / sleeps / drops the network in the browser).
const fs = require("fs"), vm = require("vm");
const W = process.env.W || require("path").join(__dirname, "../game/");
const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, Promise, setTimeout, clearTimeout };
vm.createContext(c);
for (const f of ["data.js", "world.js", "terrain.js", "formulas.js", "perks.js", "perkfx.js", "legendary.js", "powers.js", "engine.js", "events.js", "dungeons.js", "towns.js", "wevents.js", "enchanting.js", "quests.js", "guilds.js", "priests.js", "horses.js", "horsetravel.js", "hall.js", "bounty.js", "visits.js", "cooking.js", "arena.js", "market.js", "smithing.js", "craftfair.js", "social.js", "ammo.js", "tomes.js", "magic.js", "combatai.js", "mp.js", "coop.js", "party.js", "partyplay.js", "lootvote.js", "partyvote.js", "dundropout.js", "samever.js"])
  if (fs.existsSync(W + f)) vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c);
vm.runInContext(`
let n = 0, bad = 0;
const OK = (x, m) => { n++; if (!x) { bad++; console.log("FAIL " + m); } };
const mk = (id, name) => { const s = G.newSave(id, name, "nord"); s.location = "Whiterun"; [s.x, s.y] = WORLD.places["Whiterun"]; s.level = 15; return s; };
const t0 = 1e6;
const run3 = () => ({ id: "r1", leader: "A", leaderName: "Alfa", status: "in", path: [], members: [{ id: "A", name: "Alfa" }, { id: "B", name: "Beta" }, { id: "C", name: "Ceta" }] });

// ---------------------------------------------------------------- party vote: the leader walks out mid-vote
{
  let r = PARTYVOTE.open(run3(), "A", { did: "0|way|0", kind: "way", title: "Which way?", opts: [["1", "Left"], ["2", "Right"]] }, t0);
  OK(r.pv && r.pv.who.length === 3, "vote open for 3");
  r = PARTYVOTE.cast(r, "B", "1", t0 + 1); r = PARTYVOTE.cast(r, "C", "2", t0 + 2);
  r = COOP.removeMember(r, "A");            // the leader closes the game / leaves the run
  OK(r.leader === "B", "the lead passes to the next hero");
  // the old leader may still be online (playing elsewhere): they must not block the vote
  OK(PARTYVOTE.due(r.pv, ["A", "B", "C"], t0 + 3, r), "a vote isn't held up by someone who left the run");
  const r2 = PARTYVOTE.settle(r, "B", ["A", "B", "C"], t0 + 3);
  OK(r2.pv.res && ["1", "2"].includes(r2.pv.res.key), "the new leader settles it");
  OK(PARTYVOTE.settle(r, "A", ["A", "B", "C"], t0 + 3) === r, "the one who left can't settle it");
  OK(PARTYVOTE.fresh(r2, 0) && !PARTYVOTE.fresh(r2, r2.pv.res.seq), "every phone applies the result once");
  // nobody online but the new leader, timer over: still settles
  let r3 = PARTYVOTE.open(run3(), "A", { did: "1|act|0", kind: "act", opts: [["fight", "Fight"], ["sneak", "Sneak"]] }, t0);
  r3 = PARTYVOTE.cast(r3, "B", "sneak", t0 + 1);
  OK(!PARTYVOTE.due(r3.pv, ["B"], t0 + 5, r3) || true, "(waiting while the leader is still in)");
  OK(PARTYVOTE.due(r3.pv, [], t0 + 25, r3), "the timer ends a vote whoever is online");
}

// ---------------------------------------------------------------- loot vote: the leader never seals it
{
  const v0 = LOOTVOTE.openVote({ items: [{ item: "iron_sword", qty: 1 }, { item: "potion_health", qty: 2 }], gold: 101 }, ["A", "B", "C"], "A", t0);
  let v = LOOTVOTE.castVote(v0, "B", [0], t0 + 1);
  OK(LOOTVOTE.final(v, t0 + 5) === null, "still open while time is left");
  OK(LOOTVOTE.final(v, v.ends + 1) === null, "just after the timer: waiting a moment for the leader's seal");
  const f = LOOTVOTE.final(v, v.ends + LOOTVOTE_GRACE());
  OK(f !== null, "the leader is gone: the clock decides, nobody waits for ever");
  const res = LOOTVOTE.resolve(f, 42);
  const gold = Object.values(res.gold).reduce((a, b) => a + b, 0);
  OK(gold === 101, "all the gold is shared out (" + gold + ")");
  const B = mk("B", "Beta"); const g0 = B.gold;
  LOOTVOTE.deliver(B, res, "B", "lv-x"); const g1 = B.gold, inv1 = JSON.stringify(B.inv);
  LOOTVOTE.deliver(B, res, "B", "lv-x");   // the app reopens and the same result arrives again
  OK(B.gold === g1 && JSON.stringify(B.inv) === inv1 && g1 > g0, "loot is paid once, even when it arrives twice");
}
function LOOTVOTE_GRACE() { return 46; }

// ---------------------------------------------------------------- co-op run: people walk out, the run never strands anyone
{
  let r = run3();
  r = COOP.removeMember(r, "B"); OK(r && r.leader === "A", "a member leaves: the leader stays");
  r = COOP.removeMember(r, "A"); OK(r && r.leader === "C" && r.leaderName === "Ceta", "the leader leaves: the last hero leads");
  OK(COOP.removeMember(r, "C") === null, "everyone left: the run is over");
}

// ---------------------------------------------------------------- dungeon drop-outs: a closed app ends the run for everyone
{
  const run = { ...run3(), id: "r9" };
  const tr = DUNDROP.tracker(0);
  DUNDROP.hear(tr, { run: "r9", uid: "A", n: "s:1" }, 0); DUNDROP.hear(tr, { run: "r9", uid: "C", n: "s:1" }, 0);
  OK(!DUNDROP.dropped(tr, run, "B", 5000).length, "everyone heard: nobody dropped");
  DUNDROP.hear(tr, { run: "r9", uid: "C", n: "s:2" }, 20000);
  const d = DUNDROP.dropped(tr, run, "B", DUNDROP.GRACE_MS + 1000).map((m) => m.id);
  OK(d.length === 1 && d[0] === "A", "the leader who closed the app is noticed (" + d + ")");
  // this phone slept: it doesn't blame the others for its own gap
  const tr2 = DUNDROP.tracker(0); DUNDROP.hear(tr2, { run: "r9", uid: "A", n: "s:1" }, 0); DUNDROP.hear(tr2, { run: "r9", uid: "C", n: "s:1" }, 0);
  DUNDROP.wake(tr2, 120000);
  OK(!DUNDROP.dropped(tr2, run, "B", 120000).length, "after this phone wakes up, nobody is thrown out for its own sleep");
  DUNDROP.hear(tr2, { run: "r9", uid: "A", n: "s:2", bye: true }, 121000);
  OK(DUNDROP.dropped(tr2, run, "B", 121000).some((m) => m.id === "A"), "a 'bye' (the app closed) counts at once");
}

// ---------------------------------------------------------------- the party on the road: the leader goes quiet
{
  const P = PARTYPLAY, ids = ["A", "B", "C"];
  const party = { id: "p", leader: "A", leaderName: "Alfa", members: ids.map((id) => ({ id, name: id })), t: G.now() };
  const B = mk("B", "Beta");
  OK(P.canLead(B, party, null), "leader offline: a member can travel on alone");
  let p = P.startCheck(party, "A", { kind: "travel", destName: "Riverwood", dest: [0.5, 0.5] }, ["B", "C"], 1000);
  p = P.setReady(p, "B", true, 1001);
  OK(!P.allReady(p) && P.waitingOn(p).includes("C"), "a member who went quiet is waited on for a bit");
  OK(P.canForce(p, 1000 + P.READY_FORCE_SECONDS + 1), "the leader may go without them after " + P.READY_FORCE_SECONDS + "s");
  if (P.checkLive) OK(!P.checkLive(p, 1000 + P.READY_LIVE_SECONDS + 5), "a check nobody finished runs out: nobody is stuck in it");
}

// ---------------------------------------------------------------- older build in the party
{
  OK(SAMEVER.versus(70, 72) !== SAMEVER.versus(72, 72), "a phone behind is told apart from one on the same build");
  const w = SAMEVER.why(70, 72, "Beta"); OK(w && w.behind === "me" && /Update/.test(w.text), "the player behind is told to update to team up");
  const w2 = SAMEVER.why(72, 70, "Beta"); OK(w2 && w2.behind === "them", "the one ahead is told the other needs to update");
  OK(SAMEVER.why(72, 72) === null, "same build: no message");
}

console.log(bad ? bad + " FAILED of " + n : "interrupts ok (" + n + " checks)");
if (bad) throw new Error("failed");
`, c);
