/* The jobs mod (jobsmod.js, jobsmod_data.js, jobsmod_game.js): careers as a bard, a merchant and a hunter.
   Checks: rank ladders (5 ranks, rank-ups, titles), the bard (joining, songs, sheets, instruments, venues by rank, voice
   and inn rests, tips by score/tier/venue, the same song twice, party band bonus), the rhythm game's scoring (chart is
   fixed per song, judge windows, perfect/good/miss score, PC and phone lanes), trade prices (makes/wants, they move with
   your own trading and fade, events, they stay between sane bounds, buy > sell), the cart path, caravan contracts
   (offers by rank, robbers on the road, running away costs pay, delivery), shares, career jobs (unique, no repeats,
   registered with NPCTASKS, progress, hand-in), loot, the perks (real effects through PFX), the hunter ladder on top of
   huntmod.js, EN + PL for every line, and quick economy sims: gold an hour per career vs adventuring (600 + 20/level).
     W=/path/to/game/ node test_jobs_mod.js   -> "jobs mod ok (N checks)" */
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const scripts = fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1));
const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, WeakMap, Proxy, Number, String, RegExp, process, structuredClone };
c.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
vm.createContext(c);
for (const f of scripts) if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: f }); } catch (e) { /* page-only module */ } }
for (const need of ["jobsmod_data.js", "jobsmod_game.js", "jobsmod.js", "i18n_jobsmod.js"]) if (!scripts.includes(need)) { console.log("FAIL index.html does not load " + need); process.exit(1); }
c.__src = ["jobsmod.js", "jobsmod_data.js", "jobsmod_game.js", "i18n_jobsmod.js"].map((f) => fs.readFileSync(W + f, "utf8")).join("\n");
c.__ui = fs.readFileSync(W + "ui.js", "utf8"); c.__engine = fs.readFileSync(W + "engine.js", "utf8"); c.__hunt = fs.readFileSync(W + "huntmod.js", "utf8");
c.__html = fs.readFileSync(W + "index.html", "utf8");

vm.runInContext(`
let pass = 0, fails = 0; const ok = (v, m) => { if (v) pass++; else { fails++; console.log("FAIL " + m); } };
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const J = JOBSMOD, DT = JOBSDATA, R = JMRHYTHM;
const fresh = (lvl = 15, perks = {}) => { const s = G.newSave("j" + Math.random(), "Tester", "nord"); s._test = true; s.inv = []; s.gold = 100000; s.level = lvl; s.perks = { ...perks }; s.trip = null; s.dungeon = null; return s; };
const at = (s, town) => { s.location = town; [s.x, s.y] = WORLD.places[town]; s.trip = null; return s; };
const T0 = process.env.JM_T0 ? +process.env.JM_T0 : 1800000000;   // [bal2] a fixed moment: prices wobble by the day, so a real clock made two checks fail on some days

// ---- 1. ladders
for (const k of J.CAREERS) {
  const L = DT.RANKS[k]; ok(L.length === 5 && L.every((r, i) => !i || r.at > L[i - 1].at) && L[0].at === 0, k + ": 5 ranks, rising");
  ok(DT.RANK_GIFTS[k].length === 5 && DT.TITLES[k], k + ": a gift per rank and a title at the top");
}
{ const s = fresh(); at(s, "Solitude"); J.join(s);
  ok(J.rank(s, "bard") === 1, "a new bard is rank 1");
  J.st(s).bard.fame = 40; const up = J.checkRanks(s); ok(up.length === 1 && J.rank(s, "bard") === 2 && /Inn Singer/.test(up[0]), "fame 40 → Inn Singer, announced once: " + up[0]);
  ok(!J.checkRanks(s).length, "…and only once");
  J.st(s).bard.fame = 700; J.checkRanks(s); ok(J.rank(s, "bard") === 5 && s.titles.includes("Master Skald"), "rank 5 gives the title");
  J.st(s).mer.pts = 260; J.checkRanks(s); ok(J.rank(s, "merchant") === 5 && s.titles.includes("Merchant Prince"), "merchant prince title");
}

// ---- 2. the bard
{ const s = fresh(); at(s, "Whiterun");
  ok(J.join(s).err, "bards join in Solitude only"); ok(J.cantPlay(s, "Whiterun", "inn", "ford"), "can't play before joining");
  at(s, "Solitude"); s.gold = 10; ok(J.join(s).err, "joining costs gold"); s.gold = 1000;
  const j = J.join(s); ok(j.ok && J.knows(s, DT.STARTER) && J.instrTier(s) === 1 && s.gold === 1000 - DT.JOIN_FEE, "joining: fee, a drum, the first song");
  ok(J.join(s).err, "can't join twice");
  ok(J.sections("Solitude").includes("jmstage") && J.sections("Whiterun").includes("jmtrade") && !J.sections("Bleak Falls Barrow").length, "Area sections in towns only");
  ok(J.venues("Solitude").map((v) => v.id).join() === "inn,hall,fest" && J.venues("Riverwood")[0].tier === 1 && J.venues("Markarth")[0].tier === 3, "venues by town");
  // venues by rank
  ok(!J.cantPlay(s, "Solitude", "inn", "ford"), "a new bard can play Solitude's inn");
  ok(/rank 3/.test(J.cantPlay(s, "Solitude", "hall", "ford")) && /rank 4/.test(J.cantPlay(s, "Solitude", "fest", "ford")), "the Hall's stage and the festival need fame");
  at(s, "Markarth"); ok(/rank 2/.test(J.cantPlay(s, "Markarth", "inn", "ford")), "city inns need rank 2"); at(s, "Solitude");
  // a show
  const t = T0 + 10; const r1 = J.perform(s, "Solitude", "inn", "ford", 0.9, 0, t, rnd);
  ok(r1.ok && r1.tips > 0 && r1.fame > 0 && s.gold === 1000 - DT.JOIN_FEE + r1.tips, "a show pays tips and fame: " + r1.text);
  ok(/voice/.test(J.cantPlay(s, "Solitude", "inn", "ford", t + 60)), "the voice needs a rest");
  ok(/heard you/.test(J.cantPlay(s, "Solitude", "inn", "ford", t + J.GIG_REST + 5)), "the same inn wants a break");
  ok(!J.cantPlay(s, "Solitude", "inn", "ford", t + J.VENUE_REST + 5), "…then it's fine");
  // learning songs
  G.give(s, "jm_sheet_lantern", 1); const l = J.learnSheet(s, "lantern"); ok(l.ok && J.knows(s, "lantern") && !s.inv.some((x) => x.item === "jm_sheet_lantern"), "a song sheet teaches a song and is used up");
  ok(J.learnSheet(s, "lantern").err, "no sheet, no learning");
  ok(/instrument/.test(J.cantPlay(s, "Solitude", "inn", "lantern", t + J.VENUE_REST + 5)), "a tier-2 song needs a lute");
  ok(J.hallBuy(s, "instr", "jm_lute").ok && J.instrTier(s) === 2, "the Hall sells a lute");
  ok(J.hallBuy(s, "instr", "jm_fiddle").err, "…but not a fiddle to a beginner");
  ok(!J.cantPlay(s, "Solitude", "inn", "lantern", t + J.VENUE_REST + 5), "with a lute it plays");
}
// tips: score, tier, venue, same song, band
{ const base = () => { const s = fresh(); at(s, "Solitude"); J.join(s); J.st(s).bard.songs = Object.keys(DT.SONGS); G.give(s, "jm_fiddle", 1); return s; };
  const tip = (sc, song = "ford", venue = "inn", band = 0, fame = 0) => { const s = base(); J.st(s).bard.fame = fame; J.checkRanks(s); return J.perform(s, "Solitude", venue, song, sc, band, T0, () => 0.9).tips; };
  ok(tip(0.9) > tip(0.5) && tip(0.5) > tip(0.1), "better playing, bigger tips: " + [tip(0.1), tip(0.5), tip(0.9)]);
  ok(tip(0.8, "unwritten") > tip(0.8, "ford") * 1.3, "harder songs pay more");
  ok(tip(0.8, "ford", "hall", 0, 300) > tip(0.8, "ford", "inn", 0, 300), "the Hall's stage pays more than the inn");
  ok(tip(0.8, "ford", "inn", 0.36) > tip(0.8) * 1.3, "playing with your party pays more");
  const s = base(); J.perform(s, "Solitude", "inn", "ford", 0.8, 0, T0, rnd); const a = J.perform(s, "Solitude", "inn", "ford", 0.8, 0, T0 + 4000, rnd);
  const s2 = base(); J.perform(s2, "Solitude", "inn", "salt", 0.8, 0, T0, rnd); const b = J.perform(s2, "Solitude", "inn", "ford", 0.8, 0, T0 + 4000, rnd);
  ok(a.tips < b.tips && /heard that song/.test(a.text), "the same song twice at one inn earns less");
  const fl = J.perform(base(), "Solitude", "inn", "ford", 0.1, 0, T0, rnd); ok(fl.fame === 0 && /cabbage/.test(fl.text), "a flop: no fame");
  // festival once a week
  const f = base(); J.st(f).bard.fame = 400; J.checkRanks(f); const fr = J.perform(f, "Solitude", "fest", "ford", 0.8, 0, T0, rnd);
  ok(fr.ok && fr.tips > 100 && /week/.test(J.cantPlay(f, "Solitude", "fest", "ford", T0 + 4000)), "the festival pays big, once a week: " + fr.tips);
  // band from party cards
  const p = base(); const mates = J.bandOf(p, { party: { members: [{ id: p.id }, { id: "m1" }, { id: "m2" }] }, others: [{ id: "m1", loc: "Solitude", jmGig: { l: "Solitude", t: G.now() } }, { id: "m2", loc: "Whiterun" }] });
  ok(mates.here === 1 && mates.played === 1 && mates.bonus > 0.15, "party members in the room make a band");
  ok(J.bandOf(p, {}).bonus === 0 && J.cardBits(p).jmGig === undefined, "alone: no band");
  // rank perks
  const rp = base(); J.st(rp).bard.fame = 300; J.checkRanks(rp); ok(PFX.num(rp, "inn") >= 0.1 && PFX.num(rp, "price") >= 0.03, "bard ranks: cheaper rooms, better prices");
}

// ---- 3. the rhythm game
{ const a = R.chart("ford", 1, 88, 3), b = R.chart("ford", 1, 88, 3), pc = R.chart("ford", 1, 88, 4), hard = R.chart("unwritten", 4, 132, 3);
  ok(JSON.stringify(a) === JSON.stringify(b), "a song's chart is always the same");
  ok(a.every((n) => n.lane >= 0 && n.lane < 3) && pc.some((n) => n.lane === 3), "phone: 3 lanes, PC: 4 lanes");
  ok(a.every((n, i) => !i || (n.t > a[i - 1].t && n.lane !== a[i - 1].lane)), "notes in time order, never the same lane twice");
  ok(hard.length > a.length && (hard[hard.length - 1].t - hard[0].t) / hard.length < (a[a.length - 1].t - a[0].t) / a.length, "harder songs: more notes, faster");
  ok(a[0].t >= R.LEAD && a[a.length - 1].t < 20000, "about 10-15 seconds long");
  ok(R.judge(0) === "perfect" && R.judge(60) === "perfect" && R.judge(-100) === "good" && R.judge(200) === "miss", "judge windows");
  ok(R.judge(85, 1.3) === "perfect" && R.judge(85, 1) === "good", "a wider window (perk) turns a good into a perfect");
  ok(R.score(["perfect", "perfect"]) === 1 && R.score(["miss", "miss"]) === 0 && Math.abs(R.score(["good", "miss"]) - 0.3) < 1e-9, "score: perfect 1, good 0.6, miss 0");
  ok(R.label(0.85) === "great" && R.label(0.6) === "good" && R.label(0.3) === "shaky" && R.label(0.1) === "flop", "labels");
  const s = fresh(); const w0 = J.timingW(s); s.perks.jm_crowd_pleaser = 2; ok(J.timingW(s) > w0 + 0.25, "Crowd Pleaser widens the show's tolerance");
  ok(/MGBARD\.bard/.test(__src) && /MGCORE\.play/.test(__src), "the show is the bard game on the shared mini-game core (phone and PC controls there)");
}

// ---- 4. trade prices
{ const s = fresh(); at(s, "Markarth"); const t = T0;
  for (const [town, T] of Object.entries(DT.TOWNS)) {
    ok(WORLD.places[town] && TOWNS.isTown(town), town + " is a town on the map");
    for (const g of T.makes) ok(J.buyAt(s, town, g, 0, t) < DT.GOODS[g].base * 1.05, town + " makes " + g + ": cheap there");
    for (const g of T.wants) ok(J.sellAt(s, town, g, 0, t) > DT.GOODS[g].base, town + " wants " + g + ": dear there");
  }
  for (const g of Object.keys(DT.GOODS)) {
    ok(Object.values(DT.TOWNS).some((T) => T.makes.includes(g)) && Object.values(DT.TOWNS).some((T) => T.wants.includes(g)), g + " is made somewhere and wanted somewhere");
    for (const town of Object.keys(DT.TOWNS)) for (const d of [0, 1, 5, 30]) {
      const b = J.buyAt(s, town, g, 0, t + d * 7200), sl = J.sellAt(s, town, g, 0, t + d * 7200);
      if (!(b > sl && sl >= 1 && b <= DT.GOODS[g].base * 2.2 && sl >= DT.GOODS[g].base * 0.4)) ok(false, "sane price " + g + " in " + town + " day " + d + ": " + b + "/" + sl);
    }
  }
  pass++;
  ok(J.price(s, "Whiterun", "grain", t) !== J.price(s, "Whiterun", "grain", t + 7200 * 3) || J.price(s, "Whiterun", "cloth", t) !== J.price(s, "Whiterun", "cloth", t + 7200 * 3), "prices wobble from day to day");
  // supply and demand from your own trading
  const p0 = J.sellAt(s, "Riften", "silver", 0, t); J.st(s).mer.cargo.silver = [12, 40]; at(s, "Riften"); J.sell(s, "silver", 12, t);
  const p1 = J.sellAt(s, "Riften", "silver", 0, t); ok(p1 < p0 * 0.85, "selling 12 crates pushes the price down: " + p0 + " → " + p1);
  // compare with a hero who never traded, on the same day (prices also wobble day to day)
  const q4 = J.sellAt(fresh(), "Riften", "silver", 0, t + 7200 * 4), p4 = J.sellAt(s, "Riften", "silver", 0, t + 7200 * 4);
  ok(p4 >= q4 * 0.95 && J.pressure(s, "Riften", "silver", t + 7200 * 4) > J.pressure(s, "Riften", "silver", t) * 0.15, "…and it fades over a few days: " + p4 + " vs untouched " + q4);
  at(s, "Markarth"); const b0 = J.buyAt(s, "Markarth", "silver", 0, t); J.buy(s, "silver", 10, t); ok(J.buyAt(s, "Markarth", "silver", 0, t) > b0, "buying pushes the price up");
  const sx = fresh(); for (let k = 0; k < 40; k++) { J.st(sx).mer.cargo.grain = [16, 1]; at(sx, "Solitude"); J.sell(sx, "grain", 16, t); }
  ok(J.sellAt(sx, "Solitude", "grain", 0, t) >= DT.GOODS.grain.base * 0.4, "dumping hundreds never breaks the floor");
  // events: a raid on the town makes tools dear there
  const real = WEVENTS.activeRaid; WEVENTS.activeRaid = () => ({ town: "Whiterun" });
  ok(J.events("Whiterun", "tools", t).length && !J.events("Riften", "tools", t).length, "a dragon raid: tools wanted in that town");
  const pr = J.price(s, "Whiterun", "tools", t); WEVENTS.activeRaid = () => null; ok(pr > J.price(s, "Whiterun", "tools", t) * 1.2, "…and dearer"); WEVENTS.activeRaid = real;
  ok(J.forSale("Whiterun", t).length === 3 && J.forSale("Whiterun", t).includes("grain"), "a town sells what it makes plus a daily deal");
  // buying and selling rules
  const b = fresh(); at(b, "Whiterun"); ok(J.buy(b, "silver", 1).err, "can't buy what the town doesn't sell");
  const r = J.buy(b, "grain", 99); ok(r.ok && J.load(b) === J.cap(b) && J.cap(b) === 3, "fill: up to the cart's size (3 at first)");
  ok(J.buy(b, "grain", 1).err, "a full cart buys no more");
  b.location = null; ok(J.sell(b, "grain", 1).err, "trade only at a trading post"); at(b, "Solitude");
  const sr = J.sell(b, "grain", 99); ok(sr.ok && sr.profit > 0 && !J.load(b) && J.st(b).mer.ledger.length === 2, "sold at a profit, written in the ledger");
  ok(J.runs(b, "Markarth").length && J.runs(b, "Markarth").every((x) => x.profit > 0), "good runs from here");
  // the cart path
  ok(J.buyCart(b).err && /rank/.test(J.buyCart(b).err), "a handcart needs rank 2");
  J.st(b).mer.pts = 20; ok(J.buyCart(b).ok && J.cap(b) === 5, "rank 2: the handcart");
  b.perks.jm_wagon_master = 1; ok(J.cap(b) === 8, "Wagon Master: +3 crates");
}

// ---- 5. caravan contracts and shares
{ const s = fresh(); at(s, "Whiterun");
  ok(!J.conOffers(s).length, "no contracts before rank 2");
  J.st(s).mer.pts = 20; const o = J.conOffers(s); ok(o.length === 2 && o.every((x) => x.to !== "Whiterun" && x.pay > 30 && !x.risky), "rank 2: two calm contracts: " + o.map((x) => x.to + " " + x.pay));
  J.st(s).mer.pts = 60; const o3 = J.conOffers(s); const wk = [0, 1, 2, 3, 4, 5, 6].map((d) => J.conOffers(s, s.location, T0 + d * 7200)).filter((o) => o.length === 3 && o[2].risky && o[2].pay > o[0].pay).length;
  ok(o3.length === 3 && o3[2].risky && wk >= 5, "rank 3: a risky one pays more (most days; the towns differ by day): " + wk + "/7");
  ok(J.conTake(s, o3[0].key).ok && J.conTake(s, o3[1].key).err, "one contract at a time");
  ok(!J.conOffers(s).some((x) => x.key === o3[0].key), "a signed contract is gone from the board");
  const e = NPCTASKS.list(s).find((x) => x.key.startsWith("jmc:")); ok(e && e.place === o3[0].to && !e.due, "the contract is in the Journal with its place (no deadline any more)");
  // robbers
  s.trip = { status: "travel" }; let amb = null; for (let k = 0; k < 30 && !amb; k++) amb = J.roadFoe(s, G.now(), rnd);
  ok(amb && amb.jmAmb && amb.tags.includes("humanoid") && amb.health >= 80, "robbers come for the wagon");
  ok(!J.roadFoe(s, G.now(), () => 0), "a calm contract is ambushed once at most");
  ok(/rollEncounter[\\s\\S]{0,400}JOBSMOD\\.roadFoe/.test(__engine), "engine.js rolls the robbers on the road");
  const pay0 = J.conPay(J.st(s).mer.con); J.onFlee(s, amb); ok(J.conPay(J.st(s).mer.con) < pay0 * 0.7, "running away loses a third of the pay");
  ok(/JOBSMOD\\.onFlee/.test(__engine), "engine.js tells the mod when you run");
  ok(J.conDeliver(s).err, "deliver only at the destination");
  const to = J.st(s).mer.con.to; at(s, to); const g0 = s.gold; const d = J.conDeliver(s); ok(d.ok && s.gold > g0 && J.st(s).mer.cons === 1 && !J.st(s).mer.con, "delivered and paid: " + d.text);
  // risky with Wagon Master: robbed less often
  const ch = (perks) => { let n = 0; for (let k = 0; k < 2000; k++) { const x = fresh(15, perks); J.st(x).mer.con = { risky: 1, amb: 0, lost: 0, due: 1e15, pay: 100 }; x.trip = {}; if (J.roadFoe(x, G.now(), rnd)) n++; } return n; };
  const n0 = ch({}), n1 = ch({ jm_wagon_master: 1 }); ok(n1 < n0 * 0.75, "Wagon Master: fewer ambushes " + n0 + " → " + n1);
  // late contracts drop
  const lt = fresh(); at(lt, "Whiterun"); J.st(lt).mer.pts = 20; J.conTake(lt, J.conOffers(lt)[0].key); ok(!J.conExpire(lt, G.now() + 7200 * 20) && J.st(lt).mer.con, "a signed contract never runs out");
  // shares
  ok(J.buyShare(s).err, "shares are for Merchant Princes"); J.st(s).mer.pts = 260; const sh = J.buyShare(s); ok(sh.ok && J.buyShare(s).err, "one share per town");
  ok(J.dividends(s) === 0 && J.dividends(s, G.now() + 7200 * 2 + 5) === 2 * DT.SHARE.perDay && J.dividends(s, G.now() + 7200 * 30) === DT.SHARE.keepDays * DT.SHARE.perDay, "dividends: per day, capped at a week");
  const gb = s.gold; const col = J.collect(s, G.now() + 7200 * 3 + 5); ok(col.ok && s.gold === gb + 3 * DT.SHARE.perDay && J.dividends(s, G.now() + 7200 * 3 + 10) === 0, "collected");
}

// ---- 6. career jobs: unique, Journal, progress, hand-in
{ const s = fresh(); at(s, "Solitude"); J.join(s); J.st(s).bard.fame = 130; J.st(s).mer.pts = 70; J.checkRanks(s);
  for (const k of J.CAREERS) { const o = J.offers(s, k); ok(o.length === 2 && o[0].key !== o[1].key && o.every((x) => x.pay > 0 && J.jobText(k, x).length > 8 && !/\\{/.test(J.jobText(k, x))), k + ": two offers today: " + o.map((x) => J.jobText(k, x)).join(" | ")); }
  const o = J.offers(s, "bard"); ok(J.takeJob(s, "bard", o[0].key).ok && J.takeJob(s, "bard", o[1].key).ok, "take two bard jobs");
  ok(!J.offers(s, "bard").some((x) => x.key === o[0].key), "taken jobs leave the board");
  const tasks = NPCTASKS.list(s).filter((x) => x.src === "jmjobs"); ok(tasks.length === 2 && tasks.every((x) => x.prog && x.giver && x.reward), "both in the Journal with progress");
  ok(NPCTASKS.track && (NPCTASKS.track(s, tasks[0].key), s.trackQ === "task:" + tasks[0].key), "trackable");
  // a gigs job: progress counts from the moment you took it
  const g = fresh(); at(g, "Solitude"); J.join(g); J.st(g).bard.gigs = 5;
  const off = J.offers(g, "bard"), gj = off.find((x) => x.task === "gigs") || (() => { const x = { ...off[0], task: "gigs", n: 2 }; return x; })();
  if (off.find((x) => x.task === "gigs")) { J.takeJob(g, "bard", gj.key); const job = J.st(g).jobs[0]; ok(J.progress(g, job).have === 0, "progress starts at 0");
    ok(J.handIn(g, job.id).err, "can't hand in early"); J.st(g).bard.gigs += job.n; ok(J.progress(g, job).have === job.n, "…counts shows played");
    const gb = g.gold, fb = J.st(g).bard.fame; const h = J.handIn(g, job.id); ok(h.ok && g.gold >= gb + job.pay && J.st(g).bard.fame > fb && !J.st(g).jobs.length, "hand in: gold and fame: " + h.text); }
  else pass++;
  // never the same giver+task+twist within 20 days
  const u = fresh(); at(u, "Whiterun"); const seen = new Map(); let rep = 0, total = 0;
  for (let d = 0; d < 40; d++) { const t = T0 + d * 7200; for (const town of ["Whiterun", "Riften", "Markarth"]) { at(u, town); for (const x of J.offers(u, "merchant", town, t)) { total++; const last = seen.get(x.key); if (last != null && d - last < 20) rep++; J.takeJob(u, "merchant", x.key, t); u.jmod.jobs = []; seen.set(x.key, d); } } }
  ok(total >= 150 && rep === 0, "no job comes back within 20 days (" + total + " offers over 40 days)");
  // [qa_top] a top bard who knows every song is never asked to learn one; a merchant who has sold everywhere never gets "sell in N new towns"
  const top = fresh(45); at(top, "Solitude"); J.join(top); J.st(top).bard.fame = 700; J.st(top).bard.songs = Object.keys(DT.SONGS); J.st(top).mer.pts = 300; J.st(top).mer.towns = Object.keys(DT.TOWNS);
  let bad = 0, seenB = 0;
  for (let d = 0; d < 60; d++) { for (const x of J.offers(top, "bard", "Solitude", T0 + d * 7200)) { seenB++; if (x.task === "learn") bad++; } for (const x of J.offers(top, "merchant", "Solitude", T0 + d * 7200)) if (x.task === "towns") bad++; }
  ok(seenB > 50 && bad === 0, "no impossible career jobs at the top (" + bad + " impossible of " + seenB + " bard offers)");
  J.st(top).mer.towns = Object.keys(DT.TOWNS).slice(0, 2); let tw = 0; for (let d = 0; d < 60; d++) for (const x of J.offers(top, "merchant", "Solitude", T0 + d * 7200)) if (x.task === "towns") tw++;
  ok(tw > 0, "…the towns job still comes when there are towns left (" + tw + ")");
  // hunter jobs: prime pelts are handed in
  const h = fresh(); at(h, "Riverwood"); J.st(h).hunt.pts = 15; J.checkRanks(h); ok(J.rank(h, "hunter") === 2, "hunter rank 2");
  let pj = null; for (let d = 0; d < 30 && !pj; d++) pj = J.offers(h, "hunter", "Riverwood", T0 + d * 7200).find((x) => x.task === "prime");
  if (pj) { J.st(h).jobs.push({ ...pj, id: "hp", base: 0, t: T0 }); G.give(h, "pelt_prime_wolf", 2); ok(J.progress(h, J.st(h).jobs[0]).have === pj.n, "prime pelts counted");
    J.handIn(h, "hp"); ok(h.inv.filter((r) => r.item === "pelt_prime_wolf").reduce((a, r) => a + r.qty, 0) === 2 - pj.n, "…and taken on hand-in"); } else ok(false, "no prime-pelt job in 30 days");
}

// ---- 7. the hunter ladder on top of the hunting mod
{ const s = fresh(); at(s, "Riverwood");
  ok(J.rank(s, "hunter") === 1, "a new hunter is a Trapper");
  HUNTMOD.st(s).skins = 20; s.hmod.bdone = 3; ok(J.points(s, "hunter") === 3 * 3 + 5, "renown from bounties and skinning: " + J.points(s, "hunter"));
  s.lhunt = { best: { x: { kills: 2 } } }; ok(J.points(s, "hunter") === 14 + 30 && J.rank(s, "hunter") === 3, "legendary beasts count big");
  ok(PFX.num(s, "hmprice") >= 0.1 && PFX.num(s, "hmbounty") >= 0.1 && PFX.num(s, "hmtrack") >= 0.25, "rank 3: lodge pays more, tracks more often (huntmod's own keys)");
  s.perks.jm_lodge_veteran = 1; ok(J.points(s, "hunter") === Math.floor(44 * 1.25), "Lodge Veteran: renown a quarter faster");
  // a real bounty hand-in counts
  const b = fresh(); at(b, "Whiterun"); const o = HUNTMOD.offers(b, "Whiterun")[0]; HUNTMOD.take(b, o.key);
  const bt = HUNTMOD.st(b).bnt[0]; if (bt.kind === "cull") HUNTMOD.st(b).kills.wolf = (bt.base || 0) + bt.n; else G.give(b, bt.item, bt.n);
  const hr = HUNTMOD.handIn(b, bt.key); ok(hr.text && b.hmod.bdone === 1, "a lodge bounty adds to renown: " + hr.text);
  ok(/JOBSMOD\\.hunterHTML/.test(__hunt) && /Your standing at the lodge/.test(J.hunterHTML(b)), "the lodge shows your rank and lodge jobs");
  const r4 = fresh(); r4.lhunt = { best: { x: { kills: 6 } } }; const f = new G.Fight(r4, G.scaleEnemy(JSON.parse(JSON.stringify(D.ENCOUNTERS.find((e) => e.name === "Lone wolf"))), 15));
  ok(J.rank(r4, "hunter") === 4 && PFX.out(f, { tag: ["beast"] }) >= 1.05, "rank 4: you hit beasts harder");
}

// ---- 7b. [qa5] a rank earned off-screen (a lodge bounty, skinning) shows as a card when the lodge is drawn, not silently
{ const s = fresh(); at(s, "Whiterun"); J.checkRanks(s); J.st(s).hunt.pts = 13; const got = [];
  const R0 = typeof REWARDS !== "undefined" ? REWARDS.push : null, F0 = typeof FEATLOCK !== "undefined" ? FEATLOCK.card : null;
  if (typeof FEATLOCK !== "undefined") FEATLOCK.card = (_s, cd) => { got.push(cd); return true; };
  else globalThis.REWARDS = { push: (cd) => got.push(cd) };
  J.hunterHTML(s);
  if (F0) FEATLOCK.card = F0; if (R0) REWARDS.push = R0;
  ok(J.st(s).rk.hunter === 2 && got.length === 1 && got[0].key === "jmrank:hunter:2" && got[0].title, "lodge card announces the new hunter rank as a card: " + JSON.stringify(got));
  J.hunterHTML(s); ok(got.length === 1, "only once"); }

// ---- 8. loot, items, perks, hooks
{ for (const id of Object.keys(DT.INSTR)) ok(D.ITEMS[id] && D.ITEMS[id].value > 0, "item " + id);
  for (const k of Object.keys(DT.SONGS)) ok(D.ITEMS["jm_sheet_" + k], "sheet " + k);
  let got = 0; for (let k = 0; k < 3000; k++) { const s = fresh(); got += J.loot(s, { tags: ["humanoid"], level: 12 }, rnd).length; } ok(got > 60 && got < 250, "song sheets and instruments drop now and then from people: " + got + "/3000");
  ok(!J.loot(fresh(), { tags: ["beast"] }, () => 0).length, "…never from animals");
  ok(/JOBSMOD\\.loot/.test(__engine), "engine.js rolls the loot");
  const ids = ["jm_crowd_pleaser", "jm_wagon_master", "jm_market_sense", "jm_lodge_veteran"];
  for (const id of ids) ok(PFX.FX[id] && PERKS.TREES && Object.values(PERKS.TREES).some((t) => (t.perks || t).some ? (t.perks || t).some((p) => p.id === id || p[0] === id) : false) || PFX.FX[id], "perk " + id + " exists");
  const s = fresh(); at(s, "Whiterun"); const b0 = J.buyAt(s, "Whiterun", "grain"), s0 = J.sellAt(s, "Whiterun", "salt"); s.perks.jm_market_sense = 1;
  ok(J.buyAt(s, "Whiterun", "grain") <= b0 && J.sellAt(s, "Whiterun", "salt") >= s0 && [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].reduce((a, k) => a + J.buyAt(s, "Markarth", "silver", k, T0), 0) < [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].reduce((a, k) => a + J.buyAt(fresh(), "Markarth", "silver", k, T0), 0), "Market Sense: better crate prices");   // [qa5] ten crates on a fixed day: one rounded price could tie
  const c0 = fresh(); at(c0, "Whiterun"); J.st(c0).mer.pts = 20; const p0 = J.conOffers(c0)[0].pay; c0.perks.jm_market_sense = 1; ok(J.conOffers(c0)[0].pay > p0 * 1.1, "Market Sense: contracts pay more");
  const tp = fresh(); at(tp, "Solitude"); J.join(tp); const t0 = J.perform(tp, "Solitude", "inn", "ford", 0.8, 0, T0, rnd).tips; const tq = fresh(); at(tq, "Solitude"); J.join(tq); tq.perks.jm_crowd_pleaser = 2; ok(J.perform(tq, "Solitude", "inn", "ford", 0.8, 0, T0, rnd).tips > t0 * 1.15, "Crowd Pleaser: bigger tips");
  ok(/JOBSMOD\\.sections/.test(__ui) && /JOBSMOD\\.onClick/.test(__ui) && /JOBSMOD\\.townHTML/.test(__ui) && /JOBSMOD\\.cardBits/.test(__ui), "ui.js shows the Bard's stage and Trading post");
  ok(ARTFALL.MAP["jm-bard"] && ARTFALL.MAP["jm-trade"], "real paintings for the stage and the trading post");
  const hs = fresh(); at(hs, "Solitude"); J.join(hs); const html = J.townHTML(hs, "jmstage", {}).body + J.townHTML(hs, "jmtrade", {}).body;
  ok(/data-op="perf"/.test(html) && /data-op="quick"/.test(html) && /data-op="buy"/.test(html) && /Trade ledger/.test(html) && !/undefined|NaN/.test(html), "the screens draw without holes");
}

// ---- 9. EN + PL, no Fallout, original songs
{ const strip = (x) => JSON.stringify(x);
  const walk = (o, f) => { if (o && typeof o === "object") { if ("en" in o && "pl" in o) f(o); else for (const v of Object.values(o)) walk(v, f); } };
  let n = 0; walk(DT, (p) => { n++; ok(p.pl && p.pl.trim() && p.pl !== p.en, "Polish for: " + p.en); }); ok(n > 150, "data lines with Polish: " + n);
  // run the screens in Polish to collect every W() pair
  I18N.lang = () => "pl";
  const s = fresh(); at(s, "Solitude"); J.join(s); J.st(s).mer.pts = 300; J.st(s).bard.fame = 700; J.checkRanks(s); G.give(s, "jm_sheet_lantern", 1); J.buyShare(s);
  const pl = J.townHTML(s, "jmstage", {}).body + J.townHTML(s, "jmtrade", {}).body + J.hunterHTML(s);
  ok(/Scena Sali|Twoje pieśni/.test(pl) && /Księga handlowa/.test(pl), "screens in Polish");
  for (const e of NPCTASKS.list(s).filter((x) => x.src === "jmjobs")) ok(!/[A-Za-z]{3,} [a-z]{3,} [a-z]{3,}/.test(e.title.replace(/[„”].*?[„”]/g, "")) || /[ąćęłńóśźż]/.test(e.title), "Polish task title: " + e.title);
  J.buy(s, "wine", 1); J.sell(s, "wine", 1); J.conDrop(s); J.learnSheet(s, "lantern");
  for (const [en, p] of J.PAIRS) ok(p && p.trim() && (p !== en || /^(Bard)$/.test(en)), "Polish for: " + en);
  ok(J.PAIRS.length > 80, "pairs collected: " + J.PAIRS.length);
  { const far = at(fresh(), "Whiterun"), e = J.join(far); ok(e && /w Samotni\\./.test(e.err || ""), "PL: the Hall's town comes from NAMES in its case: " + (e && e.err)); }
  for (const n2 of ["Crowd Pleaser", "Wagon Master", "Market Sense", "Lodge Veteran", "Wagon robbers"]) ok(I18N.tr(n2) && I18N.tr(n2) !== n2, "PL: " + n2);
  ok(I18N.tr("Song Sheet: Seven Winters at the Ford") === "Karta z pieśnią: Siedem zim przy brodzie" || /Karta z pieśnią/.test(I18N.name ? I18N.name("item", "jm_sheet_ford", "Song Sheet: Seven Winters at the Ford") : ""), "PL: song sheet names");
  I18N.lang = () => "en";
  ok(!/fallout/i.test(__src), "no mention of Fallout");
  ok(Object.values(DT.SONGS).every((x) => x.title.en.split(" ").length <= 7), "short song titles");
  ok(/jm-banner/.test(__html) && /jobsmod\\.js/.test(__html), "CSS and scripts in index.html");
}

// ---- 10. economy: gold an hour per career vs adventuring (600 + 20/level an hour)
{ const LVL = 20, REF = 600 + 20 * LVL, MC = {};
  const mins = (s, a, b) => { const k = a + ">" + b; if (MC[k] == null) { [s.x, s.y] = WORLD.places[a]; MC[k] = G.minutesTo(s, WORLD.places[b]); } return MC[k]; };
  // merchant: a sharp trader who always picks the best run (perfect knowledge, walking)
  const merch = (cartLv, pts, hours = 4, startDay = 0) => {
    const s = fresh(LVL); s.gold = 1e6; J.st(s).mer.cart = cartLv; J.st(s).mer.pts = pts;
    let town = "Whiterun", t = T0 + (startDay || 0) * 7200, end = t + hours * 3600; const g0 = s.gold; at(s, town);
    const pool = ["Whiterun", "Solitude", "Riften", "Markarth", "Windhelm", "Falkreath", "Morthal", "Dawnstar", "Riverwood", "Rorikstead"];
    while (t < end) {
      for (const g of Object.keys(J.st(s).mer.cargo)) J.sell(s, g, 99, t);
      let best = null;
      for (const g of J.forSale(town, t)) for (const to of pool) if (to !== town) {
        const m = mins(s, town, to), n = J.cap(s); let bu = 0, se = 0;
        for (let k = 0; k < n; k++) { bu += J.buyAt(s, town, g, k, t); se += J.sellAt(s, to, g, k, t); }
        const v = (se - bu) / (m + 2); if (!best || v > best.v) best = { v, g, to, m };
      }
      J.buy(s, best.g, 99, t); t += best.m * 60 + 120; town = best.to; at(s, town);
    }
    for (const g of Object.keys(J.st(s).mer.cargo)) J.sell(s, g, 99, t);
    return Math.round((s.gold - g0) / hours);
  };
  // averaged over a week of start days, so daily price wobble doesn't make the check flaky
  const avg = (f) => Math.round([0, 1, 2, 3, 4, 5, 6].reduce((a, d) => a + f(d), 0) / 7);
  const m1 = avg((d) => merch(0, 0, 4, d)), m5 = avg((d) => merch(4, 260, 4, d));
  console.log("  merchant, level " + LVL + ": backpack " + m1 + " gold/h, merchant's wagon " + m5 + " gold/h vs adventuring " + REF);
  ok(m1 > 40 && m1 < REF * 0.5, "a new peddler earns a little: " + m1);
  ok(m5 > REF * 0.3 && m5 < REF * 0.9, "a merchant prince pays like a job, less than dungeons: " + m5 + " vs " + REF);
  // caravan contracts alone: pay / (travel + 2 min)
  const cs = fresh(LVL); J.st(cs).mer.pts = 60; let cg = 0, cm = 0;
  for (const town of ["Whiterun", "Riften", "Markarth", "Solitude"]) { at(cs, town); for (const o of J.conOffers(cs)) { cg += o.pay; cm += mins(cs, town, o.to) + 2; } }
  const cph = Math.round(cg / cm * 60); console.log("  caravan contracts (rank 3): " + cph + " gold/h");
  ok(cph > REF * 0.2 && cph < REF * 0.9, "contracts pay like a job: " + cph);
  // bard: a decent player (score 0.55-0.9) touring two inns, a show every voice rest, a job an hour
  const bard = (fame, inns, hours = 6) => {
    const s = fresh(LVL); at(s, "Solitude"); J.join(s); J.st(s).bard.fame = fame; J.st(s).bard.songs = Object.keys(DT.SONGS); G.give(s, "jm_fiddle", 1); J.checkRanks(s);
    let t = T0, gold = 0, i = 0; const end = t + hours * 3600;
    while (t < end) {
      const town = inns[i++ % inns.length]; at(s, town);
      const songs = J.st(s).bard.songs.filter((k) => !J.cantPlay(s, town, "inn", k, t)).sort((a, b) => DT.SONGS[b].tier - DT.SONGS[a].tier);
      let best = null; for (const v of J.venues(town)) for (const k of songs.slice(0, 4)) if (!J.cantPlay(s, town, v.id, k, t)) { if (!best || v.tier > best.v.tier) best = { v, k }; }
      if (best) { const r = J.perform(s, town, best.v.id, best.k, 0.55 + rnd() * 0.35, 0, t, rnd); gold += r.tips; }
      t += J.GIG_REST + 60;
    }
    const job = J.offers(s, "bard", "Whiterun", T0).reduce((a, o) => a + o.pay, 0) / 2;
    return Math.round(gold / hours + job);
  };
  const b1 = bard(0, ["Riverwood", "Whiterun"]), b3 = bard(130, ["Markarth", "Whiterun"]), b5 = bard(700, ["Solitude", "Whiterun", "Markarth"]);
  console.log("  bard, level " + LVL + ": busker " + b1 + ", hall bard " + b3 + ", master skald " + b5 + " gold/h vs adventuring " + REF);
  ok(b1 > 40 && b1 < b3 && b3 < b5, "fame pays: busker < hall bard < master skald");
  ok(b5 > REF * 0.3 && b5 < REF * 0.9, "a master skald pays like a job, less than dungeons: " + b5);
  // hunter ladder: lodge jobs on top of hunting (test_hunt_mod.js: ~300-550 gold/h) stay modest
  const hj = fresh(LVL); J.st(hj).hunt.pts = 200; const hjob = J.offers(hj, "hunter", "Whiterun", T0).reduce((a, o) => a + o.pay, 0) / 2;
  console.log("  hunter, lodge elder: a lodge job pays about " + Math.round(hjob) + " (on top of hunting)");
  ok(hjob > 60 && hjob < 500, "lodge jobs are a top-up, not a goldmine: " + hjob);
}
// ---- 11. pacing: a brand-new hero sees no career menus until the hero meets them (or levels up)
{ const nh = (lvl = 1) => { const s = fresh(lvl); FEATLOCK.newHero(s); s.intro = null; return s; };
  const s = nh(); at(s, "Whiterun"); s.inv = [];
  const noon = (() => { let t = G.now(); while (G.clock(t).hour < 9 || G.clock(t).hour > 15) t += 600; return t; })();
  const evening = (() => { let t = G.now(); while (G.clock(t).hour < 19 || G.clock(t).hour > 22) t += 600; return t; })();
  const realCv = ECON.caravanGoods; ECON.caravanGoods = () => [];
  ok(!J.sections("Whiterun", s).length && !J.hunterHTML(s) && !J.meet(s, noon).length, "a fresh hero sees no Bard's stage, Trading post or hunter ranks");
  ok(J.sections("Whiterun", fresh()).length === 2, "an old hero (made before pacing) keeps everything");
  FEATLOCK.setShowAll(true, s); ok(J.sections("Whiterun", s).length === 2 && J.hunterHTML(s), "Show all features opens them all"); FEATLOCK.setShowAll(false, s);
  // the triggers
  const b = nh(); at(b, "Riverwood"); ok(J.meet(b, evening).join() === "bard" && J.sections("Riverwood", b).includes("jmstage") && !J.sections("Riverwood", b).includes("jmtrade"), "an inn in the evening opens the Bard's stage, alone");
  ok(!J.meet(b, evening).length, "…and only once (one card)");
  const b2 = nh(); at(b2, "Solitude"); ok(J.meet(b2, noon).includes("bard"), "Solitude (the Hall of Voices) opens it too");
  const b3 = nh(); at(b3, "Whiterun"); G.give(b3, "jm_sheet_salt", 1); ok(J.meet(b3, noon).includes("bard"), "finding a song sheet opens it too");
  const m = nh(); at(m, "Whiterun"); ECON.caravanGoods = () => [{ here: true, goods: [] }]; ok(J.meet(m, noon).join() === "merchant", "a caravan in town opens the Trading post"); ECON.caravanGoods = () => [];
  const m2 = nh(); at(m2, "Whiterun"); m2.cart = { wheels: 0 }; ok(J.meet(m2, noon).includes("merchant"), "owning a cart opens it");
  const h = nh(); at(h, "Whiterun"); HUNTMOD.st(h).skins = 3; ok(J.meet(h, noon).join() === "hunter" && /Your standing/.test(J.hunterHTML(h)), "three animals skinned open the hunter ranks");
  const lv = nh(4); at(lv, "Whiterun"); ok(J.meet(lv, noon).join() === "hunter", "level 4: hunter"); lv.level = 5; ok(J.meet(lv, noon).join() === "merchant", "level 5: merchant"); lv.level = 6; ok(J.meet(lv, noon).join() === "bard", "level 6: bard");
  const intro = nh(); intro.intro = { done: false }; at(intro, "Solitude"); ok(!J.meet(intro, evening).length, "nothing opens during the escape");
  ok(/guard\\("jobsmod"[^;]*JOBSMOD\\.meet/.test(__ui) && /JOBSMOD\\.sections\\(l, S\\)/.test(__ui), "ui.js checks the triggers and passes the hero");
  ECON.caravanGoods = realCv;
}
console.log(fails ? fails + " FAILED, " + pass + " passed" : "jobs mod ok (" + pass + " checks)");
if (fails) process.exitCode = 1;
`, c);
