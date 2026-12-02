// scenes.js: the story-scene runner's pure parts (timing, camera, effects, actors, party follow, the switch).
const path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
global.window = global;
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log("FAIL " + m); } };
require(W + "arttodo.js");
global.CAMPAIGN2 = require(W + "campaign2.js");
const SC = require(W + "scenes.js");
global.SCENES = SC; require(W + "testsamples.js");   // the demo scene is a test-only sample (players never load it)
ok(!require("fs").readFileSync(W + "index.html", "utf8").includes("testsamples.js"), "players never load the test samples");

// ---- the demo scene is registered, hidden behind the new-campaign switch
const demo = SC.get("nc_demo");
ok(demo && demo.nc2 && demo.shots.length === 5, "demo scene registered (5 shots, nc2)");
ok(new Set(demo.shots.map((s) => s.kind)).size === 5, "demo covers still, rig, talk, map, card");
ok(SC.play("nc_demo", { S: {} }) === null, "switch off: the demo doesn't play");
ok(ARTTODO.list().some((a) => a.key === "sc-demo-hearth" && a.tag === "to replace"), "missing still goes on the art-to-replace list");

// ---- timeline: deterministic, captions decide length, cards and cameras have minimums
const A = SC.timeline(demo, "en"), B = SC.timeline(demo, "en");
ok(JSON.stringify(A) === JSON.stringify(B), "timeline is the same every time (party phones agree)");
ok(A.every((t, i) => i === 0 || t.start === A[i - 1].start + A[i - 1].dur), "shots follow each other with no gaps");
ok(A[4].dur >= 4200, "a title card stays at least 4.2 s");
ok(A[3].dur >= 5200 + 600, "a map shot lasts until its camera lands");
ok(A[1].dur >= 2800 + 900 + 600, "a rig shot lasts until its actors finish");
const PL = SC.timeline(demo, "pl");
ok(PL[0].words.map((w) => w.w).join(" ").startsWith("Tej zimy"), "Polish captions come from the pl field");
ok(A[0].words.map((w) => w.w).join(" ").startsWith("The hearths"), "English captions from the en field");
const w = SC.words(["One two", "three"], "en");
ok(w.words.map((x) => x.w).join(" ") === "One two ¶ three", "two lines get a line break between them");
ok(w.words.every((x, i) => i === 0 || x.at > w.words[i - 1].at), "words come one after another");
ok(w.words[0].at === 400 && w.words[1].at === 400 + 140 + 3 * 22, "voice-like rhythm: longer words take longer");

// ---- camera
const cam = [{ at: 0, x: 0.2, y: 0.2, z: 1 }, { at: 1000, x: 0.8, y: 0.6, z: 3 }];
ok(JSON.stringify(SC.camAt(cam, -5)) === JSON.stringify({ x: 0.2, y: 0.2, z: 1 }), "camera holds before the first key");
const mid = SC.camAt(cam, 500);
ok(Math.abs(mid.x - 0.5) < 1e-9 && Math.abs(mid.z - 2) < 1e-9, "camera eases to the middle at half time");
ok(SC.camAt(cam, 5000).x === 0.8, "camera holds after the last key");
ok(SC.camAt([{ at: 0, x: 0.5, y: 0.5, z: 0.2 }], 0).z === 1, "never zooms out past the whole map");
ok(SC.camAt(cam, 250).x < 0.35, "eased start (slow in)");

// ---- effects
ok(SC.fxAt({ type: "tint", a: [0, 0.4], t0: 0, t1: 1000 }, 1000).alpha === 0.4, "tint reaches its strength");
ok(SC.fxAt({ type: "patches", r: [0, 0.05], t0: 500, t1: 1500 }, 200).r === 0, "patches wait for their start");
ok(Math.abs(SC.fxAt({ type: "glow", r: [0, 0.2], t0: 0, t1: 1000 }, 500).r - 0.1) < 1e-9, "glow spreads over time");
const bd = SC.fxAt({ type: "border", from: [[0, 0], [1, 0], [1, 1]], to: [[0, 1], [1, 1], [1, 2]], t0: 0, t1: 100 }, 100);
ok(bd.pts[0][1] === 1 && bd.pts[2][1] === 2, "a border moves to its new line");
ok(SC.fxAt({ type: "pin", t0: 300 }, 200).on === false && SC.fxAt({ type: "pin", t0: 300 }, 400).on === true, "pins appear on time");

// ---- actors
const act = { x: 0.2, moves: [{ at: 0, dur: 1000, to: 0.6, pose: "walk" }, { at: 1500, dur: 500, pose: "cast" }] };
ok(SC.actorAt(act, 500).pose === "walk" && Math.abs(SC.actorAt(act, 500).x - 0.4) < 1e-9, "walks across while moving");
ok(SC.actorAt(act, 1200).pose === "idle" && SC.actorAt(act, 1200).x === 0.6, "stands still after walking");
ok(SC.actorAt(act, 1700).pose === "cast", "gestures on cue");
ok(SC.actorAt({ x: 0.8, moves: [{ at: 0, dur: 100, to: 0.3, pose: "walk" }] }, 50).flip === true, "turns to face where it walks");
ok(SC.actorAt({ x: 0.5, flip: true }, 0).flip === true, "faces the other actor when told");

// ---- party: members follow the leader's record
ok(SC.follow(null, { id: "nc_demo", i: 2, seq: 3 }).act === "start", "a member starts watching the leader's scene");
ok(SC.follow({ id: "nc_demo", seq: 3 }, { id: "nc_demo", i: 3, seq: 4 }).act === "goto", "a member jumps to the leader's shot");
ok(SC.follow({ id: "nc_demo", seq: 4 }, { id: "nc_demo", i: 3, seq: 4 }).act === "none", "old records are ignored");
ok(SC.follow({ id: "nc_demo", seq: 4 }, { id: "nc_demo", i: 3, seq: 5, end: true }).act === "end", "the leader ending it ends it for members");
ok(SC.follow(null, { id: "nc_demo", seq: 5, end: true }).act === "none", "an ended scene isn't started late");

// ---- party sync rides on the leader's player card (PARTY.cardBits), members read it from the cards
global.PARTY = { cardBits: () => ({ hp: 1 }) };
const lead = { id: "L" }, mem = { id: "M" }, P = { id: "p1", leader: "L", members: [{ id: "L" }, { id: "M" }] };
let me = lead; const cards = [];
SC.mount({ S: () => me, party: () => P, others: () => cards });
ok(!PARTY.cardBits(lead, P).scn, "no scene on the card while nothing plays");
SC._send({ id: "nc_demo", i: 2 });
const card = { id: "L", ...PARTY.cardBits(lead, P) };
ok(card.scn && card.scn.id === "nc_demo" && card.scn.i === 2 && card.hp === 1, "the leader's card carries the shot (and keeps its other bits)");
ok(!PARTY.cardBits(mem, P).scn, "a member's card never carries one");
cards.push(card); me = mem;
ok(SC._leaderScn(mem, P).i === 2, "a member reads the leader's shot from the cards");

// ---- define checks
let threw = false; try { SC.define({ id: "x" }); } catch { threw = true; }
ok(threw, "a scene needs shots");

// ---- with the switch on (node: no page → it ends at once and calls onDone)
global.NC2_FORCE = true;
let done = false; SC.play("nc_demo", { S: {}, onDone: () => { done = true; } });
ok(done, "switch on: plays (no page in node → ends at once)");
delete global.NC2_FORCE;

console.log(fails ? `${fails} FAILED of ${n}` : `scenes ok (${n} checks)`);
process.exit(fails ? 1 : 0);
