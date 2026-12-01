// Follower backpacks and errands (followerrand.js): the backpack (put/take single, stack, many, junk, weight limit,
// quest items refused), the last town, sell/buy/store/job math, merchants' purse, stolen goods, real-time duration,
// recall, offline catch-up, the follower away (no fights, no hiring), Journal task, Trusted Agent perk, save round-trip,
// old saves, Polish patterns.
//   W=/path/to/game/ node test_followerrand.js   -> "followerrand ok (N checks)"
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, process };
c.localStorage = { getItem: () => null, setItem() {} };
vm.createContext(c);
for (const f of fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)))
  if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: f }); } catch (e) { /* page-only module */ } }
vm.runInContext(`
let n = 0; const OK = (x, m) => { if (!x) throw new Error("FAIL " + m); n++; };
const FE = FERRAND;
const at = (s, p) => { s.location = p; [s.x, s.y] = WORLD.places[p]; s.trip = null; s.dungeon = null; };
const hero = (fol = "lydia") => { const s = G.newSave("fe", "Tester", "nord"); s.id = "fe1"; s.level = 20; s.gold = 5000; at(s, "Whiterun"); if (fol) s.follower = { id: fol, hp: 500, ts: G.now() }; FOL2.st(s); return s; };
const row = (s, item) => s.inv.filter((r) => r.item === item);
const T0 = G.now();

// 1. the backpack
{
  const s = hero(), f = FE.fdata(s, "lydia");
  OK(Array.isArray(f.bag) && f.bag.length === 0, "a follower starts with an empty backpack");
  OK(FE.bagCap(f) === 60 + 4 * f.lvl, "capacity grows with level");
  G.give(s, "potion_health", 6); const pr = row(s, "potion_health")[0];
  OK(/goes in/.test(FE.put(s, pr.id, 2)), "put two potions");
  OK(row(s, "potion_health")[0].qty === 4 && f.bag[0].qty === 2, "two moved, four left");
  OK(/goes in/.test(FE.put(s, pr.id)), "put the rest (whole stack)");
  OK(f.bag.length === 1 && f.bag[0].qty === 6 && !row(s, "potion_health").length, "stacks merge in the backpack");
  OK(/You take/.test(FE.takeOut(s, f.bag[0].id, 1)), "take one back");
  OK(row(s, "potion_health")[0].qty === 1 && f.bag[0].qty === 5, "one back in your pack");
  G.give(s, "steel_sword", 2); const sw = row(s, "steel_sword");
  OK(/2 things go/.test(FE.putMany(s, sw.map((r) => r.id))), "put many at once");
  OK(f.bag.filter((r) => r.item === "steel_sword").length === 2, "swords don't stack");
  const sid = G.give(s, "iron_dagger", 1), st = G.invRow(s, sid); st.stolen = true;
  if (st) { OK(/goes in/.test(FE.put(s, st.id)), "stolen things can go in"); OK(f.bag.find((r) => r.item === "iron_dagger").stolen, "...and stay stolen"); }
  const q = Object.keys(D.ITEMS).find((k) => D.ITEMS[k].quest);
  if (q) { const id = G.give(s, q, 1); OK(/quest/.test(FE.put(s, id)), "quest items stay with you"); }
  const heavy = Object.keys(D.ITEMS).find((k) => (D.ITEMS[k].weight || 0) >= 30 && !D.ITEMS[k].quest && !D.ITEMS[k].noTrade);
  for (let i = 0; i < 20; i++) G.give(s, heavy, 1);
  let full = ""; for (const r of row(s, heavy)) { const m = FE.put(s, r.id); if (/full/.test(m)) { full = m; break; } }
  OK(full && FE.bagW(f) <= FE.bagCap(f), "the weight limit holds");
  const n0 = f.bag.length; OK(/You take \\d+ things/.test(FE.takeMany(s, f.bag.map((r) => r.id))) && !f.bag.length && n0 > 0, "take all");
  const before = s.inv.reduce((a, r) => a + r.qty, 0);
  FE.putJunk(s); const moved = f.bag.reduce((a, r) => a + r.qty, 0);
  OK(s.inv.reduce((a, r) => a + r.qty, 0) + moved === before, "junk moves without losing anything");
}

// 2. last town, duration
{
  const s = hero(); s.ferr = null;
  OK(FE.lastTown(s) === "Whiterun", "standing in a town makes it the last town");
  at(s, "Riverwood"); s.location = null; [s.x, s.y] = WORLD.places.Riften;
  OK(FE.lastTown(s) === "Whiterun", "out in the wild, the last town stays");
  const d = FE.duration(s, "Whiterun", "sell"); OK(d >= 180 && d <= 1500, "duration within 3-25 min: " + d);
  at(s, "Whiterun"); OK(FE.duration(s, "Whiterun", "sell") === 180, "in town: the 3-minute minimum");
  OK(FE.duration(s, "Whiterun", "job") === 180 + FE.JOB_S, "a job adds work time");
  s.location = null; [s.x, s.y] = WORLD.places.Riften; const far = FE.duration(s, "Whiterun", "sell");
  s.horse = { name: "Frost" }; OK(FE.duration(s, "Whiterun", "sell") < far, "a horse is quicker");
  s.perks = s.perks || {}; s.perks.trusted_agent = 1; OK(FE.duration(s, "Whiterun", "sell") < far * 0.8, "Trusted Agent is quicker still");
}

// 3. selling
{
  const s = hero(), f = FE.fdata(s, "lydia");
  for (let i = 0; i < 3; i++) G.give(s, "steel_sword", 1); G.give(s, "potion_health", 4);
  for (const r of [...s.inv]) if (["steel_sword", "potion_health"].includes(r.item)) FE.put(s, r.id);
  const q = FE.sellQuote(s, f, "Whiterun");
  const mine = q.rows.reduce((a, o) => a + G.sellPrice(s, { ...o.r, qty: 1 }, "Whiterun") * o.r.qty, 0);
  OK(q.gold > 0 && q.gold <= mine, "the follower never gets more than you would");
  OK(q.gold >= Math.floor(mine * 0.8), "but at least ~85%");
  s.perks = s.perks || {}; s.perks.trusted_agent = 1; OK(FE.agentMult(s, f) > 0.85 + 0.05, "Trusted Agent: better prices"); delete s.perks.trusted_agent;
  const t = T0, g0 = s.gold, r = FE.send(s, "sell", {}, t);
  OK(r.ok && !s.follower, "sent: the follower leaves you");
  OK(FE.away(s) && FE.away(s).t1 - t === 180, "back in 3 minutes from town");
  OK(FE.settle(s, t + 100) === null && !s.follower, "not back early");
  const fake = FOL2.ally ? FOL2.ally(s, 100) : null; OK(!fake || !s.follower, "no follower for fights while away");
  OK(/away on your errand|on an errand for you/.test(TOWNS.hire(s, "jenassa")), "can't hire someone else meanwhile");
  OK(NPCTASKS.list(s).some((e) => e.src === "errand" && e.due === FE.away(s).t1), "a Journal task with time left");
  const sum = FE.settle(s, t + 181);
  OK(sum && s.follower?.id === "lydia", "back after the time");
  OK(s.gold - g0 === q.gold && sum.gold === q.gold, "gold to you: " + (s.gold - g0) + " vs " + q.gold);
  OK(!f.bag.length, "everything sold");
  OK(/Sold \\d+ things in Whiterun/.test(sum.text) && !/undefined|NaN/.test(sum.text), "summary text");
  OK(FE.ferr(s).log[0] === sum && sum.unread, "summary kept for the Follower tab");
  OK(!NPCTASKS.list(s).some((e) => e.src === "errand"), "Journal task gone");
}

// 4. the purse and stolen goods
{
  const s = hero(), f = FE.fdata(s, "lydia");
  const rich = Object.keys(D.ITEMS).filter((k) => D.ITEMS[k].value >= 800 && !D.ITEMS[k].quest && !D.ITEMS[k].noTrade && (D.ITEMS[k].weight || 0) <= 3).slice(0, 1)[0];
  if (rich) { for (let i = 0; i < 12; i++) f.bag.push({ id: f.next++, item: rich, qty: 1, charge: null }); const q = FE.sellQuote(s, f, "Riverwood");
    OK(q.gold <= q.purse && q.rows.some((o) => o.why === "purse"), "merchants run out of gold"); f.bag = []; }
  f.bag.push({ id: f.next++, item: "steel_sword", qty: 1, charge: null, stolen: true });
  let q = FE.sellQuote(s, f, "Whiterun"); OK(q.rows[0].why === "stolen" && !q.gold, "stolen: no fence, no sale");
  OK(FE.send(s, "sell", {}, T0).err, "won't go when nothing sells");
  OK(FE.sellQuote(s, f, "Riften").gold > 0, "Riften has the Ragged Flagon");
  f.arch = "thief"; OK(FE.sellQuote(s, f, "Whiterun").gold > 0, "a thief follower knows a fence");
}

// 5. shopping
{
  const s = hero(), f = FE.fdata(s, "lydia");
  const cat = FE.catalog(s, "Whiterun");
  OK(cat.length && cat.every((x) => FE.BUY_SLOTS.includes(x.it.slot)), "catalog: only consumables and materials");
  const pot = cat.find((x) => x.it.slot === "potion"), am = cat.find((x) => x.it.slot === "ammo");
  const list = { [pot.id]: 3, [am.id]: 20 }, q = FE.buyQuote(s, f, "Whiterun", list);
  const g0 = s.gold, r = FE.send(s, "buy", { list }, T0);
  OK(r.ok && g0 - s.gold === q.gold, "gold set aside up front: " + q.gold);
  FE.settle(s, T0 + 1000);
  OK(f.bag.find((x) => x.item === pot.id)?.qty === 3 && f.bag.find((x) => x.item === am.id)?.qty === 20, "the shopping is in the backpack");
  OK(s.follower?.id === "lydia", "back");
  s.gold = 1; OK(/costs/.test(FE.send(s, "buy", { list }, T0 + 2000).err), "can't buy without the gold");
  s.gold = 5000;
  const r2 = FE.send(s, "buy", { list }, T0 + 3000), g1 = s.gold;
  OK(/turns back/.test(FE.recall(s, T0 + 3010)), "recalled before the town");
  const sum = FE.settle(s, T0 + 3100); OK(sum && s.gold - g1 === q.gold, "recall before the town: gold back");
  OK(FE.send(s, "buy", { list: { [pot.id]: 1 } }, T0 + 4000).ok && FE.settle(s, T0 + 4000 + 5000), "a closed game catches up (one late check)");
}

// 6. storing at your house
{
  const s = hero(), f = FE.fdata(s, "lydia");
  f.bag.push({ id: f.next++, item: "potion_health", qty: 3, charge: null }, { id: f.next++, item: "steel_sword", qty: 1, charge: null });
  OK(/don't own a house/.test(FE.send(s, "store", {}, T0).err), "needs a house in that town");
  s.homes = { Whiterun: { chest: [{ item: "potion_health", qty: 2, charge: null }], garden: 0 } };
  OK(FE.send(s, "store", {}, T0).ok, "sent to the house");
  FE.settle(s, T0 + 999);
  const ch = s.homes.Whiterun.chest;
  OK(ch.find((x) => x.item === "potion_health").qty === 5 && ch.some((x) => x.item === "steel_sword") && !f.bag.length, "things in the chest, stacks merged");
}

// 7. jobs
{
  let ok = 0, bad = 0, gold = 0;
  for (let i = 0; i < 60; i++) {
    const s = hero(), f = FE.fdata(s, "lydia"), g0 = s.gold;
    const r = FE.send(s, "job", {}, T0 + i * 13.7); OK(r.ok, "job sent");
    const sum = FE.settle(s, FE.away(s).t1);
    OK(s.follower && s.follower.hp > 0, "they always come back (knocked down at worst)");
    if (/went wrong/.test(sum.text)) { bad++; OK(s.follower.hp <= 0.1 * TOWNS.followerMax(s, "lydia") + 1, "knocked down after a bad job"); } else ok++;
    gold += s.gold - g0;
  }
  OK(ok > bad && bad > 0, "most jobs go well, some don't: " + ok + "/" + bad);
  OK(gold > 0, "jobs pay");
  const s = hero(); s.perks = s.perks || {};
  const c0 = FE.jobQuote(s, FE.fdata(s, "lydia")).chance; s.perks.leadership = 2;
  OK(FE.jobQuote(s, FE.fdata(s, "lydia")).chance > c0, "Leadership raises the odds");
  FE.send(s, "job", {}, T0); const a = FE.away(s);
  OK(/halfway/.test(FE.recall(s, a.mid + FE.JOB_S / 2)), "recalled mid-job");
  const g0 = s.gold, sum = FE.settle(s, FE.away(s).t1); OK(sum && s.gold > g0 && /Left the job early/.test(sum.text), "paid for part of it");
}

// 8. rules: no errands from a dungeon, a fight, a hurt follower, a pet; nobody to send
{
  const s = hero(); s.dungeon = { id: "x" }; OK(/dungeon/.test(FE.send(s, "job", {}, T0).err), "not from a dungeon");
  const s2 = hero(null); OK(/No one/.test(FE.send(s2, "job", {}, T0).err), "no follower, no errand");
  const s3 = hero(); s3.follower.hp = 1; s3.follower.ts = G.now(); OK(/too hurt/.test(FE.send(s3, "job", {}, G.now()).err), "too hurt to go");
  const s4 = G.newSave("fe", "T", "nord"); s4.location = null; s4.x = 0.5; s4.y = 0.5; s4.follower = { id: "lydia", hp: 500, ts: G.now() }; s4.trip = { status: "travel" };
  OK(/Visit a town/.test(FE.send(s4, "job", {}, T0).err), "needs a last town");
}

// 9. a follower already back with you; save round-trip; old save
{
  const s = hero(); FE.send(s, "job", {}, T0);
  s.follower = { id: "jenassa", hp: 300, ts: G.now() };   // e.g. fetched from the homestead
  const sum = FE.settle(s, FE.away(s).t1); OK(s.follower.id === "jenassa" && /heads home/.test(sum.text), "someone else with you: they head home");
  const s2 = hero(); G.give(s2, "potion_health", 2); FE.put(s2, row(s2, "potion_health")[0].id); FE.send(s2, "sell", {}, T0);
  const back = JSON.parse(JSON.stringify(s2));
  OK(FE.away(back) && back.folData.lydia.bag.length === 1, "save keeps the errand and the backpack");
  OK(FE.settle(back, T0 + 999) && back.follower.id === "lydia", "a reloaded save brings them back");
  const old = hero(); delete old.ferr; delete old.folData.lydia.bag;
  OK(FE.fdata(old, "lydia").bag.length === 0 && FE.check(old, T0) === null, "old saves: empty backpack, nothing away");
}

// 10. screens and words
{
  const s = hero(); G.give(s, "potion_health", 2);
  for (const v of ["bag", "errand"]) for (const k of Object.keys(FE.KINDS)) { FE.ui.kind = k; const h = FE.tab(s, v); OK(h.length > 50 && !/undefined|NaN/.test(h), "tab " + v + "/" + k); }
  FE.ui.side = "yours"; OK(/Put in/.test(FE.tab(s, "bag")), "your-pack side has Put in");
  const html = FOL2.panel(s, (x) => String(x)); OK(/data-id="bag"/.test(html) && /data-id="errand"/.test(html), "follower panel has Backpack and Errands tabs");
  FE.send(s, "job", {}, G.now());
  const ap = FOLTAB.panel(s, (x) => String(x)); OK(/away/.test(ap) && /ferecall/.test(ap) && !/NaN|undefined/.test(ap), "away panel with Recall");
  OK(/away/.test(FOLTAB.summary(s, (x) => String(x))), "Character page line while away");
  OK(/Recall|turns back/.test(FOL2.act(s, { op: "ferecall" })), "Recall through the follower panel");
  OK(PERKS.BY_ID.trusted_agent && PERKS.BY_ID.trusted_agent.desc, "Trusted Agent perk exists");
  OK(REMIND.KINDS.follower, "phone reminder kind");
  const ws = I18N_EXTRA.words; OK(ws.Backpack === "Plecak" && ws.Errands === "Sprawunki", "Polish tab names");
  const tr = (t) => { for (const [re, fn] of I18N_EXTRA.pat) { const m = t.match(re); if (m) { const o = fn(m); if (o != null && o !== t) return o; } } return null; };
  OK(/rusza do/.test(tr("Lydia sets off for Whiterun to sell the backpack. Back in about 3 min.") || ""), "Polish: sets off");
  OK(/wraca\\. Sprzedano 3 rzeczy/.test(tr("Lydia is back. Sold 3 things in Whiterun for 40 gold.") || ""), "Polish: back + sold");
}
console.log("followerrand ok (" + n + " checks)");
`, c);
