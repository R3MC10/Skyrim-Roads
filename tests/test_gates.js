const __GAME = process.env.W || require("path").join(__dirname, "../game/");
/* Demon gates (gates.js, gatedata.js; new campaign, hidden behind CAMPAIGN2): the shared timetable, growth tiers,
   corruption, demon-touched road foes, the realm dungeon, closing, rewards, party scaling and a balance sim.
   W=/path/to/game/ node test_gates.js — prints "gates ok". QUICK=1 skips most of the sim. */
const fs = require("fs"), vm = require("vm");
const W = process.env.W || __GAME + "";
const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, RegExp };
vm.createContext(c);
for (const f of ["data.js", "world.js", "terrain.js", "formulas.js", "perks.js", "perkfx.js", "powers.js", "engine.js", "events.js", "dungeons.js", "towns.js", "wevents.js", "enchanting.js", "quests.js", "horses.js", "smithing.js", "ammo.js", "tomes.js", "magic.js", "worldevents.js", "arttodo.js", "campaign2.js", "nc_gatedata.js", "nc_gates.js"])
  if (fs.existsSync(W + f)) vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 =").replace(/^var I18N_EXTRA/m, "var I18N_EXTRA"), c);
vm.runInContext(`
let fails = 0, n = 0; const ok = (cnd, m) => { n++; if (!cnd) { fails++; console.log("FAIL", m); } };
const H = 3600, DAY = 86400, QUICK = ${!!process.env.QUICK};
const mk = (id, lvl, loc) => { const s = G.newSave(id, "P" + id, "nord"); s.level = lvl; s.hpBonus = lvl * 5; s.location = loc; [s.x, s.y] = WORLD.places[loc]; s.gold = 0;
  for (const k of Object.keys(s.skills)) s.skills[k].lvl = Math.min(100, Math.max(s.skills[k].lvl, 15 + lvl * 2));
  for (const it of lvl >= 25 ? ["dwarven_sword", "dwarven_armor", "dwarven_helmet", "steel_boots", "steel_gauntlets", "steel_shield"] : ["steel_sword", "steel_armor", "steel_helmet", "steel_boots", "steel_gauntlets", "steel_shield"]) { const id2 = G.give(s, it); G.equip(s, id2); }
  const r = (n) => Math.max(1, Math.min(n, Math.floor(lvl / 10) + 1));
  s.perks = { armsman: r(5), juggernaut: r(5), shield_wall: r(5), ...(lvl >= 20 ? { fighting_stance: 1, well_fitted: 1, bladesman: r(3) } : {}), ...(lvl >= 30 ? { savage_strike: 1, elemental_protection: 1, conditioning: 1 } : {}) };
  for (let i = 0; i < 6; i++) G.give(s, "potion_health");
  G.setHealth(s, G.maxHealth(s)); return s; };

// ---- 0. hidden by default
ok(CAMPAIGN2.on() === false, "the new campaign is OFF by default");
const T0 = Date.UTC(2026, 11, 2, 12) / 1000;
{ const s = mk("off", 20, "Whiterun"); const g = GATES.gateIn(GATES.active(T0 + 30 * H)[0]?.b ?? 0); s.location = g.site; [s.x, s.y] = WORLD.places[g.site];
  ok(GATES.enter(s, g.start + 60) === "Nothing here.", "switch off: you can't step through");
  ok(GATES.cardHTML(s, g.start + 60) === "", "switch off: no card"); const e = { name: "Lone wolf", health: 50, damage: 8, tags: ["beast"] }; GATES.roadFoe(s, e, g.start + 60); ok(e.name === "Lone wolf", "switch off: road foes untouched"); }
CAMPAIGN2.set(true); ok(CAMPAIGN2.on() === true, "switch on");

// ---- 1. the timetable: same on every phone, about 1.7 gates a day, real wild places, every realm takes turns
ok(JSON.stringify(GATES.active(T0)) === JSON.stringify(GATES.active(T0)), "same answer twice");
ok(JSON.stringify(GATES.gateIn(4321)) === JSON.stringify(GATES.gateIn(4321)), "a block's gate is deterministic");
const ids = new Set(), realms = new Set(), holds = new Set(); let maxAt = 0;
for (let t = T0; t < T0 + 56 * DAY; t += 1800) { const a = GATES.active(t); maxAt = Math.max(maxAt, a.length); for (const g of a) { ok(t >= g.start && t < g.end, "active inside its window " + g.id); ids.add(g.id); realms.add(g.realm); holds.add(g.hold); } }
console.log("gates in 8 weeks:", ids.size, "· realms", realms.size, "· holds", holds.size, "· most open at once", maxAt);
ok(ids.size >= 27 && ids.size <= 30, "one gate every 48 hours (" + ids.size + ")");
ok(realms.size === Object.keys(GATEDATA.KINDS).length - 1 && !realms.has("nhal"), "every Prince but Nhal shows up (Nhal waits for the story)");
ok(holds.size >= 6, "gates move around the holds");
ok(maxAt >= 2 && maxAt <= 3, "one to three gates open at once (" + maxAt + ")");
for (let b = 9000; b < 9060; b++) { const g = GATES.gateIn(b); const p = WORLD.places[g.site];
  ok(p && ["farm", "fort", "camp", "stone", "shrine", "landmark"].includes(p[2]), "a wild place " + g.site);
  ok(G.holdAt(p) === g.hold, "inside its hold " + g.id); ok(g.end - g.start === GATEDATA.LIFE * H, "5 days long");
  ok(GATES.byId(g.id).site === g.site, "byId rebuilds it"); }
const up = GATES.upcoming(T0); ok(up && up.start > T0, "the next gate is ahead");

// ---- 2. growth: gate → fortress → citadel by the clock
const g0 = GATES.gateIn(GATES.active(T0 + 200 * H)[0].b);
ok(GATES.timeTier(g0, g0.start + 10) === 0 && GATES.timeTier(g0, g0.start + 23.9 * H) === 0, "a gate for the first day");
ok(GATES.timeTier(g0, g0.start + 24 * H) === 1 && GATES.timeTier(g0, g0.start + 71.9 * H) === 1, "an outpost from 24 h");
ok(GATES.timeTier(g0, g0.start + 72 * H) === 2 && GATES.timeTier(g0, g0.start + 119 * H) === 2, "a fortress from 72 h");
ok(GATES.nameOf(g0, 0) !== GATES.nameOf(g0, 1) && /Outpost/.test(GATES.nameOf(g0, 1)) && /Fortress/.test(GATES.nameOf(g0, 2)), "names grow too");

// ---- 3. shared state: need grows with people, records capped, the close sticks at its tier
GATES.setDocs([]);
const A = mk("A", 30, g0.site), B = mk("B", 30, g0.site);
let st = GATES.state(g0, A, g0.start + H); ok(st.tier === 0 && st.need === GATEDATA.STAGES[0].need && !st.closed, "solo need " + st.need);
GATES.setDocs([{ ev: g0.id, uid: "B", name: "PB", p: 6 }, { ev: g0.id, uid: "X", name: "cheat", p: 1e9 }, { ev: "dg-1", uid: "Q", name: "elsewhere", p: 50 }, { ev: "inv-3", uid: "Z", g: [9, 9, 9] }]);
st = GATES.state(g0, A, g0.start + H); ok(st.people === 2 && st.need === GATEDATA.STAGES[0].need + GATEDATA.STAGES[0].per, "two people raise the bar: " + st.need);
ok(st.total === 406, "huge records are capped, other gates ignored (" + st.total + ")");
GATES.setDocs([{ ev: g0.id, uid: "B", name: "PB", p: 20, c: 1, ct: 0, ca: g0.start + 2 * H }]);
st = GATES.state(g0, A, g0.start + 90 * H); ok(st.closed && st.tier === 0, "closed at the gate stage stays a closed gate, even later");

// ---- 4. corruption: grows, grows faster with the tier, fades an hour after the close
GATES.setDocs([]);
const r1 = GATES.radius(g0, GATES.state(g0, A, g0.start + H), g0.start + H), r2 = GATES.radius(g0, GATES.state(g0, A, g0.start + 20 * H), g0.start + 20 * H);
const r3 = GATES.radius(g0, GATES.state(g0, A, g0.start + 40 * H), g0.start + 40 * H), r4 = GATES.radius(g0, GATES.state(g0, A, g0.start + 90 * H), g0.start + 90 * H);
ok(r1 > 0 && r2 > r1 && r3 > r2 && r4 > r3, "corruption keeps spreading: " + [r1, r2, r3, r4].map((x) => x.toFixed(3)).join(" < "));
ok(GATES.radius(g0, GATES.state(g0, A, g0.end + 10), g0.end + 10) === 0, "a burnt-out gate leaves no corruption");
GATES.setDocs([{ ev: g0.id, uid: "B", name: "PB", p: 20, c: 1, ct: 0, ca: g0.start + 2 * H }]);
const rc1 = GATES.radius(g0, GATES.state(g0, A, g0.start + 2.5 * H), g0.start + 2.5 * H), rc2 = GATES.radius(g0, GATES.state(g0, A, g0.start + 3.5 * H), g0.start + 3.5 * H);
ok(rc1 > 0 && rc1 < GATEDATA.STAGES[0].radius[1] && rc2 === 0, "after the close it pulls back within an hour");
GATES.setDocs([]);

// ---- 5. demon-touched road foes inside the corruption (and their shards)
const tR = g0.start + 20 * H, inside = mk("R", 20, g0.site);
let touched = 0, plain = 0, shards = 0;
for (let i = 0; i < 300; i++) { const e = G.rollEncounter(inside, tR); if (e.gateMat) { touched++; if (!/^(Masked|Gnawed|Indebted|Kiln-scorched|Stilled|Faceless) /.test(e.name)) ok(false, "touched name " + e.name); if (!e.tags.includes("demontouched")) ok(false, "tag"); shards += G.rollLoot(inside, e).filter((x) => /Lacquer|Tallow|Debt Coin|Kiln Gold|Stillwater|Blank Page/.test(x)).length; } else plain++; }
console.log("inside the corruption:", touched, "touched of 300 · shards", shards);
ok(touched > 60 && touched < 200, "a good part of road foes near a gate are demon-touched (" + touched + ")");
ok(shards > 10, "they drop the realm's shard (" + shards + ")");
const far = mk("F", 20, "Riften"); let farT = 0; const gp = WORLD.places[g0.site];
if (Math.hypot(gp[0] - far.x, gp[1] - far.y) > 0.2) { for (let i = 0; i < 200; i++) if (G.rollEncounter(far, tR).gateMat) farT++; ok(farT === 0, "far away: no touched foes"); }
{ const base = { name: "Lone wolf", health: 50, damage: 8, tags: ["beast"], text: "A wolf." }; let e2 = null; for (let i = 0; i < 50 && !(e2 && e2.gateMat); i++) { e2 = { ...base, tags: [...base.tags] }; GATES.roadFoe(inside, e2, tR); }
  ok(e2.gateMat && e2.health > 50 && e2.damage > 8 && e2.damage < 10, "touched: a bit tougher, not much (" + e2.health + "/" + e2.damage + ")"); }

// ---- 6. inside: a short realm dungeon with a puzzle, ending with the gate's keeper
DUNGEONS.ENEMY; GATES.registerThemes(); GATES.wrapDungeons();
for (const R of Object.values(GATEDATA.KINDS)) { const T = DUNGEONS.THEMES["gate_" + R.id]; ok(T && T.foes.every(([k]) => DUNGEONS.ENEMY[k]) && T.boss.every((k) => DUNGEONS.ENEMY[k]), "realm theme registered " + R.id); }
for (const tier of [0, 1, 2]) { const L = GATES.layout(tier, "x" + tier); ok(L.length === GATEDATA.STAGES[tier].rows + 1 && L[L.length - 1][0].type === "boss", "tier " + tier + " rooms: " + L.length);
  ok(L.some((r) => r.some((x) => x.type === "puzzle")), "a puzzle in every gate"); ok(L.every((r, i) => i === L.length - 1 || r.every((x) => x.links.length)), "every room leads on"); ok(L.length - 1 >= 3 && L.length - 1 <= 6, "3 to 6 rooms before the boss"); }
function walk(s, t, maxSteps = 60) {   // play a run: always the first way on; heal between rooms like a player would
  let cleared = false, closed = null, texts = [];
  for (let i = 0; i < maxSteps && s.dungeon && !s.dungeon.done; i++) {
    const d = s.dungeon;
    if (!d.room) { const ch = DUNGEONS.nextChoices(s); if (!ch.length) break; const err = DUNGEONS.enterRoom(s, ch[0]); if (err) { ok(false, "enterRoom: " + err); break; } continue; }
    const r = d.room;
    G.setHealth(s, G.maxHealth(s), t);
    const choice = r.enemy ? "fight" : r.type === "puzzle" ? "set:" + r.order : r.type === "trap" ? "walk" : r.type === "rest" ? "rest" : "skip";
    const res = DUNGEONS.act(s, choice, t); texts.push(res.text || "");
    if (res.cleared) cleared = true; if (res.gateClosed) closed = res.gateClosed;
    if (res.died) G.setHealth(s, G.maxHealth(s), t);
  }
  return { cleared, closed, texts };
}
const tIn = g0.start + 1 * H;
GATES.setDocs([]);
const P1 = mk("P1", 30, g0.site);
ok(GATES.enter(mk("Z9", 30, "Whiterun" === g0.site ? "Riften" : "Whiterun"), tIn) === "There's no open gate here.", "only at the gate's place");
ok(GATES.enter(P1, tIn) === null && P1.dungeon && P1.dungeon.gate && P1.dungeon.theme === "gate_" + g0.realm, "stepping through starts a realm run");
ok(P1.dungeon.boss === GATEDATA.KINDS[g0.realm].boss[0], "the gate's keeper waits at the end");
const run = walk(P1, tIn);
ok(run.cleared, "the keeper falls (solo, level 30)");
ok(run.closed && run.closed.id === g0.id, "one good solo run closes a fresh gate");
ok((P1.ncg[g0.id].p || 0) >= GATEDATA.STAGES[0].need, "points for the fights and the keeper: " + P1.ncg[g0.id].p);
ok(!P1.cleared || !P1.cleared[P1.dungeon?.place || "x"], "no stray 'cleared place' left for the gate");
ok(run.texts.some((x) => /gate weakens/.test(x)), "fights inside weaken the gate");
ok(GATES.state(g0, P1, tIn + 60).closed, "the gate counts as closed for this player");
// another phone sees it closed through the shared record
GATES.setDocs([GATES.record(P1, g0)]); ok(GATES.state(g0, mk("O", 20, g0.site), tIn + 60).closed, "everyone sees it closed");
DUNGEONS.leave(P1, tIn);

// ---- 7. rewards
ok(GATES.claimable(P1, g0, tIn + 60), "claimable once closed");
const gold0 = P1.gold, msg = GATES.claim(P1, g0.id, tIn + 60);
ok(msg && P1.gold > gold0 && /Your share/.test(msg), "claim pays: " + msg);
ok(P1.inv.some((x) => x.item === GATEDATA.KINDS[g0.realm].mat), "realm shards in the pack");
ok((P1.titles || []).includes("Gatewarden"), "title Gatewarden");
ok(GATES.claim(P1, g0.id, tIn + 60) === null, "only once");
{ const g9 = GATES.gateIn(7777), s9 = mk("S9", 20, g9.site); s9.ncg = { [g9.id]: { p: 4, b: 0, end: g9.end } }; GATES.setDocs([]);
  ok(!GATES.claimable(s9, g9, g9.start + H), "still open: nothing to claim yet");
  const m9 = GATES.claim(s9, g9.id, g9.end + 60); ok(m9 && /collapsed/.test(m9) && s9.gold === 50, "a burnt-out gate gives a little for trying"); }

// ---- 8. party: the keeper grows with the party, its blows barely do
function bossFor(nParty, tier) { const g = GATES.gateIn(5000 + tier), s = mk("pb" + nParty + tier, 30, g.site); GATES.setDocs([]); GATES._setParty(() => nParty);
  const t = g.start + GATEDATA.STAGES[tier].from * H + 60; if (GATES.enter(s, t)) return null; const d = s.dungeon; d.row = d.rows.length - 2; d.col = 0; d.rows[d.row][0].links = [0];
  DUNGEONS.enterRoom(s, 0); const e = s.dungeon.room.enemy; GATES._setParty(() => 1); return e; }
const b1 = bossFor(1, 0), b4 = bossFor(4, 0), b8 = bossFor(8, 0);
ok(b1 && b4 && b8 && b4.health > b1.health * 2 && b8.health > b4.health, "keeper health grows with the party: " + [b1.health, b4.health, b8.health].join(" / "));
ok(b8.damage < b1.damage * 1.5, "keeper damage barely grows (no one-shots): " + [b1.damage, b8.damage].join(" → "));
const bt = [0, 1, 2].map((tier) => bossFor(1, tier)); ok(bt[0].health < bt[1].health && bt[1].health < bt[2].health, "outpost and fortress heralds are tougher: " + bt.map((e) => e.health).join(" < "));
ok(bt.every((e) => e.boss && e.epithet), "keepers are bosses with titles (bossfight.js phases)");

// ---- 9. balance sim: the keeper, solo, at levels 10 / 20 / 30, each tier ([OURS] targets: winnable, not trivial, never a one-shot)
const TRIES = QUICK ? 6 : 24, out = [];
for (const lvl of [10, 20, 30]) for (const tier of [0, 1, 2]) {
  let won = 0, turns = 0, oneShot = 0;
  for (let i = 0; i < TRIES; i++) {
    const realm = Object.keys(GATEDATA.KINDS)[i % 5], g = Object.assign({}, GATES.gateIn(6000 + i), { realm });
    const s = mk("bs" + lvl + tier + i, lvl, g.site);
    const key = GATEDATA.KINDS[realm].boss[tier], def = DUNGEONS.ENEMY[key];
    const e = G.scaleEnemy({ ...def, tags: [...def.tags] }, G.fightLevel(s)); const m = 0.8 * GATEDATA.STAGES[tier].foe; e.health = Math.round(e.health * m); e.hp = e.health; e.damage = Math.round(e.damage * m * 10) / 10; e.boss = true;
    if (e.damage * 2.2 >= G.maxHealth(s)) oneShot++;
    const f = new G.Fight(s, e, null, T0); f.run({ t: T0, maxTurns: 60 }); if (f.won) won++; turns += f.turn || 0;
  }
  out.push({ lvl, tier, win: Math.round(100 * won / TRIES), turns: Math.round(turns / TRIES), oneShot });
  ok(oneShot === 0, "no one-shot possible at level " + lvl + " tier " + tier);
}
console.log("keeper sim (win% / avg turns):", out.map((o) => "L" + o.lvl + "t" + o.tier + " " + o.win + "%/" + o.turns).join(" · "));
for (const o of out) { if (o.tier === 0 && o.lvl >= 20) ok(o.win >= 50, "a level " + o.lvl + " hero beats a gate keeper usually (" + o.win + "%)"); ok(o.turns >= 3, "keeper fights aren't over too quickly (" + o.turns + " turns)"); }
const c30 = out.find((o) => o.lvl === 30 && o.tier === 2), g30 = out.find((o) => o.lvl === 30 && o.tier === 0); ok(c30.win <= g30.win, "a fortress siege horror is harder than a gate herald");

// ---- 10. the bible's API (CAMPAIGN2.md §15.3) and hold corruption
GATES.setDocs([]);
{ const t = g0.start + 30 * H, L2 = GATES.list(t, mk("L", 20, "Whiterun")), r = L2.find((x) => x.id === g0.id);
  ok(r && r.prince === g0.realm && r.place === g0.site && r.stage === "outpost" && r.anchor && r.hp > 0, "GATES.list gives the bible's record: " + JSON.stringify(r));
  const cr = GATES.corruption(g0.hold, null, t); ok(cr >= 2 && cr <= 5, "an outpost makes its hold corrupt (" + cr + ")");
  ok(GATES.corruption(g0.hold, null, g0.end + 2 * H) === 0 || GATES.active(g0.end + 2 * H).some((x) => x.hold === g0.hold), "corruption goes when the gate does");
  const s3 = mk("CL", 20, g0.site); ok(GATES.close(g0.id, s3, t) && GATES.state(g0, s3, t).closed, "GATES.close marks it closed");
  GATES.kind("nhal", { late: false }); let sawNhal = false; for (let b = 100; b < 400; b++) if (GATES.gateIn(b).realm === "nhal") sawNhal = true; ok(sawNhal, "the story can let Nhal's gates out");
  GATES.kind("nhal", { late: true }); let still = false; for (let b = 100; b < 400; b++) if (GATES.gateIn(b).realm === "nhal") still = true; ok(!still, "…and keep them in");
  for (const K of Object.values(GATEDATA.KINDS)) ok(K.anchors.length >= 2 && K.anchors.every((a) => a.en && a.pl) && K.gate.pl && K.realm.pl && K.style.pl, "anchors and Polish for " + K.id); }
GATES.setDocs([]);

// ---- 10. art list and words
ok(ARTTODO.list().some((a) => a.key === "gate-vaskareth") && ARTTODO.list().some((a) => a.key === "gate-ithrael-fortress"), "gate paintings on the to-replace list");
console.log(fails ? fails + " FAILED of " + n : "gates ok (" + n + " checks)");
if (fails) process.exitCode = 1;
`, c);
