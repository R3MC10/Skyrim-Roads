// Dungeon mini-games (dungeongames.js): deterministic replay from a seed + input events, bots that play well pass,
// doing nothing fails, perks ease the games, and the quality string drives the room's outcome. node test_dungeongames.js
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, URLSearchParams };
vm.createContext(c);
for (const f of ["data.js", "world.js", "terrain.js", "formulas.js", "perks.js", "powers.js", "engine.js", "perkfx.js", "events.js", "dungeons.js", "towns.js", "wevents.js", "enchanting.js", "quests.js", "dungeongames.js"])
  if (fs.existsSync(W + f)) vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c);
let fails = 0, n = 0;
const ok = (v, m) => { n++; if (!v) { fails++; console.log("FAIL", m); } };
const { DGAMES: DG, DUNGEONS, G } = c;
const TICK = DG.TICK;
const snap = (st) => JSON.stringify(st, (k, v) => (k === "ev" || k === "_ei" ? undefined : v));

// ---- a tiny seeded random for the test's own "players"
function prng(seed) { let a = seed >>> 0; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }

/* play a puzzle the way the live screen does: each move is one tick */
function playLive(kind, seed, o, brain) {
  const st = DG.make(kind, seed, o);
  let guard = 0;
  while (!st.over && guard++ < 400) { const evs = brain(st) || []; if (!evs.length) break; for (const ev of evs) DG.input(st, [st.tick, ...ev]); DG.step(st); }
  return st;
}
const randomBrain = (kind, r) => (st) => {
  if (kind === "dash") return [[r() < 0.5 ? "s" : "w"]];
  if (kind === "sneak") return [["rudw"[Math.floor(r() * 4)]]];
  if (kind === "trigger") return [["tap", Math.floor(r() * 20)]];
  if (kind === "smash") return [["hit", Math.floor(r() * 1600), Math.floor(r() * 1000), Math.floor(r() * 360)]];
  if (kind === "flee") { const p = ["p"]; for (let i = 0; i < 8; i++) p.push(Math.floor(r() * 1600), Math.floor(r() * 1000)); return [p]; }
  return [["m", Math.floor(r() * 6), Math.floor(r() * 4)]];
};

// 1. replay: same seed + same moves = the same puzzle, also when fed in chunks like a watcher
for (const kind of DG.KINDS) {
  let same = 0, chunked = 0, total = 0;
  for (let k = 0; k < 25; k++) {
    const seed = 1000 + k * 7919, o = { d: (k % 5) / 5, ease: (k % 3) * 0.15, hl: 0 };
    const live = playLive(kind, seed, o, randomBrain(kind, prng(seed)));
    const ev = live.ev.map((e) => e.slice());
    const re = DG.replay(kind, seed, o, ev);
    total++;
    if (re.q === live.q && re.fl === live.fl && snap(re) === snap(live)) same++;
    const w = DG.make(kind, seed, o), r = prng(seed + 1);
    let known = 0; const last = ev.length ? ev[ev.length - 1][0] + 1 : 0;
    while (known < last) { known = Math.min(last, known + 1 + Math.floor(r() * 3)); DG.advance(w, ev.filter((e) => e[0] < known), known); }
    if (w.q === live.q && w.over === live.over && snap(w) === snap(live)) chunked++;
  }
  ok(same === total, `${kind}: replay matches live play ${same}/${total}`);
  ok(chunked === total, `${kind}: chunked (watcher) replay matches ${chunked}/${total}`);
}
ok(snap(DG.make("trigger", 1, { d: 0.5 })) !== snap(DG.make("trigger", 2, { d: 0.5 })), "seeds differ");

// 2. puzzles: nothing happens by itself (not timed), every puzzle is solvable, a careful player passes, doing nothing never does
for (const kind of DG.KINDS) {
  const st = DG.make(kind, 9, { d: 0.5 }); for (let i = 0; i < 900; i++) DG.step(st);
  ok(!st.over, `${kind}: waits for you (no clock): still open after 30 s of ticks`);
  let solved = 0, pass = 0, idle = 0; const N = 60;
  for (let k = 0; k < N; k++) {
    const o = { d: 0.5, ease: 0, hl: 0 };
    if (DG.simPlay(kind, 50 + k, o, 1, prng(k)).q >= 0.5) solved++;
    if (DG.simPlay(kind, 50 + k, o, 0.9, prng(k + 99)).q >= 0.5) pass++;
    if (playLive(kind, 50 + k, o, () => []).q >= 0.5) idle++;
  }
  console.log(`  ${kind}: best play ${solved}/${N}, careful ${pass}/${N}, idle ${idle}/${N}`);
  ok(solved >= N * (kind === "search" ? 0.6 : 0.85), `${kind}: solvable (${solved}/${N})`);
  ok(pass >= N * (kind === "search" ? 0.55 : 0.75), `${kind}: a careful player passes at middling odds (${pass}/${N})`);
  ok(idle === 0, `${kind}: doing nothing never passes (${idle}/${N})`);
}
// the shortest ways the puzzles know are real
{ const st = DG.make("dash", 4, { d: 0.5 }); ok(st.opt >= st.N && st.budget > st.opt, `dash: ${st.opt} beats at best, ${st.budget} allowed`); }
{ const st = DG.make("sneak", 4, { d: 0.5 }); ok(st.opt >= st.C - 1 && st.budget > st.opt, `sneak: ${st.opt} beats at best, ${st.budget} allowed`); }
{ const st = DG.make("flee", 4, { d: 0.5 }), r = DG.R.flee.route(st); ok(r.length >= 2 && st.opt >= 120 && st.opt < 260, `flee: a clear way of ${st.opt}`); }
// balance: the model average player passes about as often as the old dice odds said
for (const kind of DG.KINDS) {
  const row = [0.2, 0.5, 0.8].map((d) => { let p = 0; const r = prng(7); for (let i = 0; i < 120; i++) if (DG.simPlay(kind, 100 + i * 31, { d }, 0.5, r).q >= 0.5) p++; return p / 120; });
  console.log(`  ${kind}: average player passes ${row.map((v) => v.toFixed(2)).join(" / ")} at odds 0.8 / 0.5 / 0.2`);
  ok(row[0] > row[2] + 0.25 && row[0] >= 0.6 && row[0] <= 0.95 && row[2] <= 0.5, `${kind}: harder odds, fewer passes (${row.map((v) => v.toFixed(2))})`);
  ok(Math.abs(row[1] - 0.55) < 0.17, `${kind}: middling odds pass about half the time (${row[1].toFixed(2)})`);
}

// 3. harder odds make harder puzzles; perks ease them
{ const a = DG.make("dash", 3, { d: 0.2 }), b = DG.make("dash", 3, { d: 0.8 }), e = DG.make("dash", 3, { d: 0.8, ease: 0.3 });
  ok(a.budget - a.opt > b.budget - b.opt && e.budget - e.opt > b.budget - b.opt && e.ahead > b.ahead, `dash: spare beats ${a.budget - a.opt} > ${b.budget - b.opt}; Blade Dancer ${e.budget - e.opt} and sees further`); }
{ const a = DG.make("smash", 3, { d: 0.2 }), b = DG.make("smash", 3, { d: 0.8 }), e = DG.make("smash", 3, { d: 0.8, ease: 0.3 });
  ok(a.tol > b.tol && e.tol > b.tol, `smash: seam tolerance ${a.tol.toFixed(3)} > ${b.tol.toFixed(3)}, Lid Breaker ${e.tol.toFixed(3)}`); }
{ const b = DG.make("search", 3, { d: 0.2 }), e = DG.make("search", 3, { d: 0.2, ease: 0.3 }); ok(e.rad > b.rad && e.digs > b.digs, "Keen Searcher: more digs"); }
{ const b = DG.make("trigger", 3, { d: 0.6 }), e = DG.make("trigger", 3, { d: 0.6, ease: 0.3 }); ok(e.maxWrong > b.maxWrong, "Trap Sense: one more probe"); }
{ const b = DG.make("sneak", 3, { d: 0.75 }), e = DG.make("sneak", 3, { d: 0.75, ease: 0.3 }); ok(e.maxDet > b.maxDet && e.ahead > b.ahead, "Patient Shadow: noticed later, sees its sweeps further ahead"); }
{ const b = DG.make("flee", 3, { d: 0.5 }), e = DG.make("flee", 3, { d: 0.5, ease: 0.25 }); ok(e.slack > b.slack, "Sprinter: a looser line still gets away"); }
{ const b = DG.make("dash", 3, { d: 0.5 }), t = DG.make("dash", 3, { d: 0.5, tm: 1.5 }); ok(t.budget > b.budget, "Easy timing (Accessibility): more room in each puzzle"); }
{ const s = G.newSave("P", "P", "nord"); s.perks = s.perks || {};
  const o0 = DG.optsFor(s, "dash"); s.perks.blade_dancer = 1; const o1 = DG.optsFor(s, "dash");
  ok(o0.ease === 0 && o1.ease === 0.3, `Blade Dancer gives the dash game its ease (${o0.ease} -> ${o1.ease})`);
  for (const id of ["trap_sense", "patient_shadow", "lid_breaker", "sprinter", "keen_searcher", "blade_dancer"]) ok(c.PERKS.BY_ID[id], "perk in a tree: " + id);
  s.skills.Acrobatics.lvl = 90; ok(DG.optsFor(s, "dash").d < o0.d, "more Acrobatics, easier dash");
  s.perks.light_foot = 1; ok(DG.optsFor(s, "trigger").hl === 1, "Light Foot shows the plate"); }
// the party's safety net (partytraps.js) is generous: puzzles take thought, not reflexes
for (const kind of DG.KINDS) ok(DG.LIMIT[kind] >= 40, `${kind}: party safety net ${DG.LIMIT[kind]} s`);

// 4. the quality rides on the choice and decides the room
{ ok(JSON.stringify(DUNGEONS.parseChoice("dash@0.820")) === JSON.stringify({ c: "dash", q: 0.82, fl: "" }), "parse dash@0.820");
  ok(DUNGEONS.parseChoice("search@0.333n").fl === "n" && DUNGEONS.parseChoice("fight").q === null, "flags; plain choices roll");
  const st = DG.make("smash", 1, {}); st.q = 0.5; st.fl = ""; ok(DG.choiceOf(st) === "smash@0.500", "choice string");
  const room = (type, extra = {}) => { const s = G.newSave("R", "R", "nord"); s.level = 10; s.hpBonus = 500; G.setHealth(s, G.maxHealth(s)); s.dungeon = { place: "Embershard Mine", theme: "cave", tier: 1, rows: [[{ type, links: [] }]], row: 0, col: 0, room: { type, ...extra }, found: [], gold: 0 }; return s; };
  let s = room("trap", { trap: "a swinging blade" }); let hp = G.curHealth(s); let r = DUNGEONS.act(s, "dash@0.950");
  ok(G.curHealth(s) === hp && /dive past/.test(r.text) && !s.dungeon.room, "dash pass: no damage");
  s = room("trap", { trap: "a swinging blade" }); hp = G.curHealth(s); r = DUNGEONS.act(s, "dash@0.100");
  ok(G.curHealth(s) < hp && /Too slow/.test(r.text), "dash fail: hurt");
  s = room("trap", { trap: "darts" }); r = DUNGEONS.act(s, "trigger@0.700"); ok(/spot the trigger/.test(r.text), "trigger pass");
  s = room("treasure", { tier: 1, tries: 3 }); const g0 = s.gold; r = DUNGEONS.act(s, "smash@0.950"); ok(/Clean blows/.test(r.text) && s.gold > g0, "smash clean");
  s = room("treasure", { tier: 1, tries: 3 }); r = DUNGEONS.act(s, "smash@0.200"); ok(/chest wins/.test(r.text), "smash fail");
  s = room("rest"); r = DUNGEONS.act(s, "search@1.000"); ok(/You find \d+ gold and a /.test(r.text), "search: everything found, potion too");
  s = room("rest"); r = DUNGEONS.act(s, "search@0.200n"); ok(r.fight || r.died, "search: the nest woke, a skeever");
  const fs2 = room("fight"); fs2.dungeon.room = { type: "fight", enemy: { name: "Bandit", hp: 50, health: 50, damage: 5, tags: [], gold: [1, 2] } };
  ok(DUNGEONS.roomChoices(fs2).some(([k]) => k === "flee"), "fight rooms offer Run for it");
  r = DUNGEONS.act(fs2, "flee@0.800"); ok(/turn and run/.test(r.text) && !fs2.dungeon.room, "flee pass: past the foe");
  for (const k of DG.KINDS) { const o = DUNGEONS.odds(fs2, k); ok(o > 0 && o <= 1, `odds ${k} ${o}`); } }

console.log(fails ? `${fails}/${n} FAILED` : `dungeon games ok (${n} checks)`);
process.exit(fails ? 1 : 0);
