// New campaign (hidden): the endgame (nc_endgame.js, nc_endgame_data.js). Realm runs (tiers, weekly modifiers, avatar phases,
// rewards, party scaling), ancient dragon hunts and seasonal villains (shared timetable, contribution, claims, trophies),
// leaderboard fields, the switch / story gate, Polish, and balance sims (no one-shots, not too quick, hard but winnable).
// node test_ncendgame.js [--quick]
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const c = vm.createContext({ process: { env: process.env }, console, Math: require("./seedmath")(+(process.env.SEED || 20261202)), Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, WeakMap, Proxy, Number, String, RegExp, RUNS: 10, NC2_FORCE: true, I18N_EXTRA: { words: {}, pat: [] } });
const TBT = fs.readFileSync(path.join(__dirname, "test_tbfight.js"), "utf8");
const FILES = JSON.parse(TBT.match(/for \(const f of (\[[^\]]+\])\)/)[1]).filter((f) => f !== "tbfight.js" && f !== "foeintent.js")
  .concat(["campaign2.js", "arttodo.js", "dragons.js", "priests.js", "daedric.js", "foekit.js", "fightread.js", "foeintent.js", "initiative.js", "tbfight.js", "bossfight.js",
    "worldevents.js", "nc_gatedata.js", "nc_gates.js", "nc_hush.js", "nc_hollow.js", "nc_bossphases.js", "trinkets.js", "nc_gear_data.js", "nc_gear.js", "nc_endgame_data.js", "nc_endgame.js"]);
for (const f of [...new Set(FILES)]) if (fs.existsSync(W + f)) vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 =").replace(/^var I18N_EXTRA/m, "var I18N_EXTRA"), c);
vm.runInContext(TBT.slice(TBT.indexOf("const LEVELS"), TBT.indexOf("{ const TUNE")) + "; this.make = make;", c);
let fails = 0, n = 0;
const ok = (v, m) => { n++; if (!v) { fails++; console.log("FAIL", m); } };
const { G, TB, D, NCEND: E, NCENDDATA: DT, DUNGEONS, WORLD, NCBOSS, BOSSFIGHT, TRINKETS, MP, CAMPAIGN2 } = c;
const quick = process.argv.includes("--quick");
const H = 3600, DAY = 86400, T0 = Date.UTC(2026, 11, 7, 12) / 1000;   // a Monday
E.install();
const hero = (build, L, loc) => { const s = c.make(build, L); s.health = G.maxHealth(s); s.healthTs = G.now(); s.id = s.id || "P" + build + L; s.name = s.name || "Hero"; if (loc) { s.location = loc; [s.x, s.y] = WORLD.places[loc]; } return s; };
const done = (s) => { s.nc2 = s.nc2 || {}; s.nc2f = { ...(s.nc2f || {}), ending: 1 }; return s; };

// ---- 0. the gates: switch + story
{
  const s = hero("warrior", 30, "Whiterun");
  ok(E.unlocked(s) === true ? !!(s.nc2f && s.nc2f.ending) : true, "only open after the ending");
  ok(!E.unlocked(s), "story not finished: sealed");
  ok(E.canEnter(s, "vaskareth", 0) === "The realms are still sealed. Finish the story first.", "sealed message");
  ok(E.cardHTML(s) === "", "no card before the ending");
  ok(E.ladderCats(s).length === 3, "leaderboard tabs show with the switch on");
  done(s); ok(E.unlocked(s), "open after the ending");
  c.NC2_FORCE = false; CAMPAIGN2.set && CAMPAIGN2.set(false);
  ok(!E.unlocked(s) && E.cardHTML(s) === "" && E.ladderCats(s).length === 0, "switch off: nothing at all");
  c.NC2_FORCE = true; CAMPAIGN2.set && CAMPAIGN2.set(true);
}

// ---- 1. rifts, weekly modifiers, tiers
{
  const sites = Object.keys(DT.REALMS).map((p) => E.riftSite(p));
  ok(sites.every((x) => x && WORLD.places[x]), "every realm has a rift at a real place: " + sites.join(", "));
  ok(Object.keys(DT.REALMS).every((p) => G.holdAt(WORLD.places[E.riftSite(p)]) === DT.REALMS[p].hold), "each rift is in its Prince's hold");
  ok(new Set(sites).size === sites.length, "six different rifts");
  const w = E.weekOf(T0);
  ok(E.weekOf(T0 + 6 * DAY + 11 * H) === w && E.weekOf(T0 + 7 * DAY) === w + 1, "weeks turn over on Monday");
  for (const p of Object.keys(DT.REALMS)) {
    const m = E.modsFor(p, w); ok(m.length === 2 && m[0] !== m[1] && m.every((x) => DT.MODS[x]), "two real modifiers " + p + ": " + m);
    ok(JSON.stringify(E.modsFor(p, w)) === JSON.stringify(m), "same on every phone " + p);
  }
  const rot = new Set(); for (let k = 0; k < 12; k++) rot.add(E.modsFor("ourgrim", w + k).join("+")); ok(rot.size >= 4, "modifiers rotate week to week (" + rot.size + ")");
  ok(DT.TIERS.length === 5 && DT.TIERS.every((t, i) => i === 0 || (t.hp > DT.TIERS[i - 1].hp && t.gold > DT.TIERS[i - 1].gold)), "five tiers, each harder and richer");
  for (const tier of [0, 4]) { const L2 = E.layout(tier, ["lean", "veiled"], "x" + tier), rooms = L2.length - 1;
    ok(rooms >= 9 && rooms <= 13 && L2[L2.length - 1][0].type === "boss", "10–14 rooms then the avatar (tier " + tier + ": " + rooms + " rows)");
    ok(!L2.flat().some((r) => r.type === "rest"), "lean halls: no rest rooms"); ok(L2.flat().some((r) => r.type === "puzzle"), "a puzzle in every run"); }
}

// ---- 2. a realm run end to end (simulated: every fight auto-won), tier unlocks, rewards, party scaling
{
  const p = "morrowane", site = E.riftSite(p), s = done(hero("warrior", 40, site)); s.inv = s.inv || []; const g0 = s.gold || 0;
  ok(E.canEnter(s, p, 1) === "Win the tier before it first.", "tier 2 locked at first");
  const far = done(hero("warrior", 40, "Whiterun")); ok(E.canEnter(far, p, 0) === "Travel there first.", "you must stand at the rift");
  ok(E.enter(s, p, 0, T0) === null && s.dungeon && s.dungeon.realmRun && s.dungeon.boss === "realm_avatar_" + p, "step into the realm");
  ok(DUNGEONS.ENEMY["realm_avatar_" + p] && NCBOSS && BOSSFIGHT.PROF["ncb_avatar_" + p], "the avatar and its phases exist");
  let guard = 0, last = null, sawBoss = null;
  const realMods = s.dungeon.realmRun.mods;
  while (s.dungeon && !s.dungeon.done && guard++ < 80) {
    const d = s.dungeon;
    if (!d.room) { const ch = DUNGEONS.nextChoices(s); if (!ch.length) break; const err = DUNGEONS.enterRoom(s, ch[0]); if (err) { ok(false, "enterRoom " + err); break; } if (d.room?.type === "boss") sawBoss = d.room.enemy; continue; }
    const r = d.room;
    if (r.enemy) { r.enemy.health = 1; r.enemy.hp = 1; r.enemy.damage = 0.1; }
    const choices = DUNGEONS.roomChoices(s); const pick = (choices.find((x) => x[0] === "fight") || choices.find((x) => /order|pillar|solve|open|search|leave|rest|pick|go|take/i.test(x[0])) || choices[0]);
    if (!pick) break; last = DUNGEONS.act(s, pick[0], T0);
    if (r.type === "puzzle" && s.dungeon && s.dungeon.room === r) { const opt = (r.options || []).find((o) => o === r.order); if (opt) last = DUNGEONS.act(s, "solve:" + opt, T0); }
    if (s.dungeon && s.dungeon.room === r && !r.enemy) { last = DUNGEONS.act(s, choices[choices.length - 1][0], T0); }
    if (s.dungeon && s.dungeon.room === r && guard > 70) break;
  }
  ok(sawBoss && sawBoss.boss && sawBoss.bossProf === "ncb_avatar_" + p && sawBoss.nc === p, "the last room holds the Prince's avatar");
  ok(last && last.realmCleared && last.realmCleared.tier === 0, "clearing the avatar finishes the run: " + (last && last.text || "").slice(-140));
  ok(E.st(s).best[p] === 0 && E.st(s).top[p] === 0, "the week's best and your top tier are kept");
  ok(s.gold > g0 && s.inv.some((r) => r.item === GATEDATA_MAT(p)), "gold and the Prince's shards");
  ok(E.tierOpen(s, p, 1) && !E.tierOpen(s, p, 2), "tier 2 opens, tier 3 doesn't yet");
  ok(Array.isArray(realMods) && realMods.length === 2, "the run carried this week's modifiers");
  // a first clear of tier 2+ always gives a missing artifact
  const rw = E.reward(s, { p, tier: 1, wk: E.weekOf(T0), mods: [], rooms: 0 }, () => 0.99);
  ok(rw.first && E.artifactsOf(p).some((id) => s.inv.some((r) => r.item === id)), "first clear of tier 2 gives one of Morrowane's artifacts: " + rw.parts.join(" | "));
  // party scaling on the avatar: more health per player, damage barely moves
  E._setParty(() => 1); const solo = avatarAt(p, 1); E._setParty(() => 4); const four = avatarAt(p, 1); E._setParty(() => 1);
  ok(four.health > solo.health * 2.3 && four.damage <= solo.damage * 1.2, `party of 4: health ${solo.health}→${four.health}, damage ${solo.damage}→${four.damage}`);
}
function GATEDATA_MAT(p) { return c.GATEDATA.KINDS[p].mat; }
function avatarAt(p, tier, L = 40) {
  const s = done(hero("warrior", L, E.riftSite(p))); E.st(s).top[p] = 4; const err = E.enter(s, p, tier, T0); if (err) throw new Error("enter: " + err);
  s.dungeon.row = s.dungeon.rows.length - 2; s.dungeon.col = 0; s.dungeon.rows[s.dungeon.row][0].links = [0];
  DUNGEONS.enterRoom(s, 0); const e = s.dungeon.room.enemy; s.dungeon = null; return e;
}

// ---- 3. artifacts and trophies are real trinkets
{
  for (const a of DT.ARTIFACTS) ok(D.ITEMS[a.id] && TRINKETS.DEFS[a.id] && TRINKETS.DEFS[a.id].cat === "artifact" && TRINKETS.DEFS[a.id].owner === a.owner, "artifact defined " + a.id);
  const by = {}; for (const a of DT.ARTIFACTS) by[a.owner] = (by[a.owner] || 0) + 1;
  const STORY = { vaskareth: 1, ourgrim: 2, kaelhurn: 1 };   // given by the acts (Mask of the Second Smile, Gnawing Ring, Ever-Plate, Heart of Want), not loaded here
  ok(Object.keys(DT.REALMS).every((p) => E.artifactsOf(p).length + (STORY[p] || 0) >= 2) && DT.ARTIFACTS.length >= 11, "every realm drops artifacts (the story adds more, e.g. Heart of Want): " + JSON.stringify(by));
  for (const d of Object.values(DT.DRAGONS)) ok(TRINKETS.DEFS[d.trophy.id] && TRINKETS.DEFS[d.trophy.id].cat === "trophy", "dragon trophy " + d.trophy.id);
  for (const s2 of Object.values(DT.SEASONS)) ok(TRINKETS.DEFS[s2.trophy.id], "season trophy " + s2.trophy.id);
  // every effect key the artifacts use is known to the trinket framework
  for (const a of DT.ARTIFACTS) for (const o of a.on || []) ok(TRINKETS.EVENTS.includes(o.ev), "known event " + a.id + " " + o.ev);
}

// ---- 4. ancient dragon hunts + seasons: timetable, shared state, claims
{
  const seen = new Set(), who = new Set(); let maxAt = 0;
  for (let t = T0; t < T0 + 60 * DAY; t += 2 * H) { const hs = E.huntsAt(t).filter((x) => x.kind === "dragon"); maxAt = Math.max(maxAt, hs.length); for (const ev of hs) { seen.add(ev.id); who.add(ev.who); ok(t >= ev.start && t < ev.end, "inside its window"); } }
  ok(seen.size >= 19 && seen.size <= 21, "one dragon every 72 hours (" + seen.size + " in 60 days)");
  ok(who.size >= 5, "different dragons take turns (" + who.size + ")"); ok(maxAt === 1, "one at a time");
  ok(JSON.stringify(E.dragonIn(777)) === JSON.stringify(E.dragonIn(777)) && E.huntById("nch-777").site === E.dragonIn(777).site, "deterministic, rebuilt by id");
  const ev = E.dragonIn(E.huntsAt(T0 + 30 * DAY).find((x) => x.kind === "dragon")?.b ?? Math.floor((T0 + 30 * DAY) / E.HBLOCK));
  ok(ev && WORLD.places[ev.site], "a dragon wakes at a real place: " + (ev && ev.site));
  // seasons
  const winter = Date.UTC(2026, 11, 20, 12) / 1000, summer = Date.UTC(2027, 5, 20, 12) / 1000, spring = Date.UTC(2027, 3, 1, 12) / 1000;
  ok(E.seasonsAt(winter).includes("frostcrown") && E.seasonsAt(Date.UTC(2027, 0, 15) / 1000).includes("frostcrown"), "the winter villain wraps the new year");
  ok(E.seasonsAt(summer).includes("emberjester") && !E.seasonsAt(spring).length, "summer villain in summer, nobody in spring");
  const sv = E.huntsAt(winter).find((x) => x.kind === "season"); ok(sv && sv.who === "frostcrown" && WORLD.places[sv.site], "a seasonal hunt is up in winter");
  E.addSeason("testvillain", { n: "Test Villain", pl: "Testowy złoczyńca", from: [4, 1], to: [4, 3], el: "shock", base: { health: 200, damage: 20, tags: ["humanoid", "elite"] },
    lore: { en: "x", pl: "x" }, news: { en: "x", pl: "x" }, tele: [["slam"], ["slam"]], ph: [null, { fx: ["enrage"] }], trophy: { id: "tk_nc_season_test", cat: "trophy", value: 10, weight: 0.1, name: { en: "Test trophy", pl: "T" }, desc: { en: "x", pl: "x" }, pfx: [["out", 0.01]] }, title: { en: "Tester", pl: "T" } });
  ok(E.seasonsAt(Date.UTC(2027, 3, 2, 12) / 1000).includes("testvillain") && TRINKETS.DEFS.tk_nc_season_test && BOSSFIGHT.PROF.ncb_season_testvillain, "a new season plugs in with data only");
  // shared state + claim
  const A = done(hero("warrior", 40, ev.site)), B = done(hero("warrior", 40, ev.site)); A.id = "A"; B.id = "B";
  E.setDocs([]); let hs = E.huntState(ev, A); ok(hs.need === E.NEED && hs.total === 0, "solo need " + hs.need);
  E.setDocs([{ ev: ev.id, uid: "B", name: "PB", p: 20 }, { ev: ev.id, uid: "X", name: "cheat", p: 1e9 }, { ev: "dg-4", uid: "Y", p: 9 }]);
  hs = E.huntState(ev, A); ok(hs.people === 2 && hs.need === E.NEED + E.PER && hs.total === 80, "others add up, records capped (" + hs.total + "/" + hs.need + ")");
  ok(E.hunt(A, ev.id, ev.start + H).text, "can't fight it at the start when it's already done? (total >= need)");
  E.setDocs([]);
  const far = done(hero("warrior", 40, "Whiterun")); ok(E.hunt(far, ev.id, ev.start + H).text === "Get to its lair first." || far.location === ev.site, "must be at the lair");
  const out = E.hunt(A, ev.id, ev.start + H); ok(out.fight && out.ev && out.ev.id === ev.id, "a hunt starts a real fight");
  ok(E.hunt(A, ev.id, ev.start + H + 60).text === "It's out of reach for now. Try again soon.", "cooldown between attempts");
  const m = E.st(A).h[ev.id]; ok(m && m.p > 0, "your attempt counts (" + (m && m.p) + ")");
  m.p = 60; m.n = 2; E.setDocs([]);
  ok(E.huntClaimable(A, ev, ev.start + 2 * H), "claimable once the north has enough points");
  const msg = E.huntClaim(A, ev.id, ev.start + 2 * H);
  ok(/Dragon Bone/.test(msg) && /Scales/i.test(msg) && /Wyrmbane/.test(msg) && A.inv.some((r) => r.item === DT.DRAGONS[ev.who].trophy.id), "dragon rewards: " + msg);
  ok(E.huntClaim(A, ev.id, ev.start + 2 * H) === null, "claim only once");
  ok(E.ladderFields(A).dhunt === 1, "leaderboard counts the hunt");
}

// ---- 5. leaderboard fields ride on MP.ladder
{
  const s = done(hero("warrior", 30, "Whiterun")); E.st(s).best = { vaskareth: 2, ithrael: 0 }; s.ncgStats = { closed: 4 };
  const l = MP.ladder(s); ok(l.realm === 4 && l.gatesClosed === 4 && l.dhunt === 0 && l.name, "MP.ladder carries realm/gates/dragon fields: " + JSON.stringify({ r: l.realm, g: l.gatesClosed }));
  c.NC2_FORCE = false; CAMPAIGN2.set && CAMPAIGN2.set(false); const l2 = MP.ladder(s); ok(l2.realm === undefined, "switch off: plain ladder"); c.NC2_FORCE = true; CAMPAIGN2.set && CAMPAIGN2.set(true);
  E.st(s).wk = -1; E.st(s); ok(Object.keys(E.st(s).best).length === 0, "the week's best resets on a new week");
}

// ---- 6. balance sims: avatars and world bosses (hard but fair, no one-shots, never quick)
{
  const BUILDS = ["warrior", "twohand", "archer", "mage", "spellsword"], N = quick ? 2 : 6;
  const bad = (x) => /undefined|NaN|\[object/.test(String(x || ""));
  const run = (build, L, e) => {
    const s = hero(build, L); const f = new G.Fight(s, e); f.allies = []; const mh = G.maxHealth(s), ss = TB.simulate(f, { trySneak: false });
    let big = 0, prev = mh; for (const ev of ss.ev) if (typeof ev.hp === "number") { big = Math.max(big, prev - ev.hp); prev = ev.hp; }
    return { won: f.ehp <= 0 && f.hp > 0, rounds: ss.round, big: big / mh, bad: ss.ev.some((x) => bad(x.text)) };
  };
  const sim = (label, mk, L, minWin, maxWin) => {
    let w = 0, r = 0, k = 0, q = 0, one = 0, b2 = 0;
    for (let i = 0; i < N; i++) for (const build of BUILDS) { const z = run(build, L, mk(i)); k++; w += z.won; r += z.rounds; if (z.won && z.rounds <= 3) q++; if (z.big > 0.6) one++; if (z.bad) b2++; }
    const row = `${label} at ${L}: win ${(100 * w / k).toFixed(0)}%, rounds ${(r / k).toFixed(1)}, quick ${q}, one-shots ${one}`;
    console.log(row);
    ok(one === 0, "no one-shots: " + row); ok(b2 === 0, "log reads fine: " + row); ok(q === 0, "never over in 3 rounds: " + row); ok(r / k >= 6, "they last: " + row);
    ok(w / k >= minWin && w / k <= maxWin, `win rate in [${minWin}, ${maxWin}]: ` + row);
  };
  sim("avatar vaskareth T5 (lvl 50)", () => avatarAt("vaskareth", 4, 50), 50, 0, 1);   // no one-shots up there either
  if (process.env.ONLY) { for (const p of process.env.ONLY.split(",")) { sim("only " + p + " T1", () => avatarAt(p, 0, 40), 40, 0.55, 1); sim("only " + p + " T5", () => avatarAt(p, 4, 40), 40, 0.15, 0.85); } }
  if (process.env.PROBE) { for (const tier of [0, 2, 4]) for (const L of [40, 50]) sim(`probe vaskareth T${tier + 1}`, () => avatarAt("vaskareth", tier, L), L, 0, 1); }
  for (const p of quick ? ["vaskareth", "ithrael"] : Object.keys(DT.REALMS)) {
    sim("avatar " + p + " T1", () => avatarAt(p, 0, 40), 40, 0.55, 1);
    sim("avatar " + p + " T5", () => avatarAt(p, 4, 40), 40, 0.15, 0.85);
  }
  const dragonEv = (who) => ({ kind: "dragon", id: "nch-1", who, site: "Whiterun" });
  for (const who of quick ? ["skorvahl", "kahvrosk"] : Object.keys(DT.DRAGONS)) sim("dragon " + who, () => E.huntFoe(hero("warrior", 40), dragonEv(who), 40), 40, 0.25, quick ? 1 : 0.95);
  for (const who of Object.keys(DT.SEASONS).filter((x) => x !== "testvillain")) sim("season " + who, () => E.huntFoe(hero("warrior", 35), { kind: "season", id: "ncs-1-" + who, who, site: "Whiterun" }, 35), 35, 0.4, 1);
}

// ---- 7. Polish
{
  const X = c.I18N_EXTRA;
  for (const [en, pl] of Object.entries(DT.WORDS)) ok(X.words[en] === pl, "Polish word " + en);
  for (const p of Object.keys(DT.REALMS)) { const R = DT.REALMS[p]; ok(R.avatar.pl && R.text.pl && R.rift.pl && X.words[R.avatar.en] === R.avatar.pl, "Polish realm " + p); }
  for (const m of Object.values(DT.MODS)) ok(m.n.pl && m.d.pl, "Polish modifier " + m.n.en);
  for (const a of DT.ARTIFACTS) ok(a.name.pl && a.desc.pl && X.words[a.name.en] === a.name.pl, "Polish artifact " + a.id);
  for (const d of Object.values(DT.DRAGONS)) ok(d.pl && d.lore.pl && d.mech.pl && X.words[d.n] === d.pl, "Polish dragon " + d.n);
}

console.log(fails ? `${fails} FAILED of ${n}` : `ncendgame ok (${n} checks)`);
process.exit(fails ? 1 : 0);
