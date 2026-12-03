/* followerrand.js: your follower's backpack and errands to the last town you were in. [OURS]
   Remigiusz: "Players should be able to send followers on an errand to last city entered to sell backpack items
   (yes an additional inventory)". He picked: sell the backpack, buy a shopping list, drop things at your house there,
   do a job for gold; errands take real time and the follower can't fight meanwhile.
   - BACKPACK: an extra inventory per follower (s.folData[id].bag), separate from the gear they wear and use
     (followers2.js "Their pack"). Its own weight limit grows with their level. Move single items, whole stacks, a
     selection, or all your junk (invqol.js). Quest items and things bound to you never go in.
   - LAST TOWN: the last town with shops you were in (s.ferr.last), set on arrival and while you stand in one.
   - ERRANDS (Follower tab → Errands, and a Journal task with time left via npctasks.js):
       sell  - the backpack at that town's merchants. Prices are your own (Mercantile, Haggling, the town's market)
               times their haggling (85-95% of what you'd get, by their Speech). Merchants have only so much gold;
               what they can't pay for comes back. Stolen things sell only through a fence: a thief follower, your
               Fence perk, the Thieves Guild, or Riften's Ragged Flagon; otherwise they come back.
       buy   - a shopping list from what that town's shops sell (potions, arrows and bolts, food, ingredients,
               ingots and leather, scrolls, soul gems). The gold is set aside when they leave; it all fits the backpack.
       store - backpack things go in your house chest there (you need a house in that town).
       job   - odd jobs and bounties: gold and a little experience by their level; Leadership raises the odds. A job
               gone wrong brings them back knocked down (never dead), paid a quarter.
     Time: there and back by distance from where you are now (3-25 min of real time); a horse makes it 20% quicker,
     the Trusted Agent perk 25% quicker. While they're away they're not with you: no fights, no carrying, nobody to hire
     in their place (they come back to you). Recall brings them back early: before they reach the town nothing is done;
     during a job, they're paid for the part they did. Times are plain timestamps, so a closed game catches up.
   - PERK: Mercantile "Trusted Agent" (perkfx.js: errand 25% faster, errand prices +10%).
   Gold always goes to you, even in a party (your follower is yours alone). */
const FERRAND = (() => {
  const E = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const F2 = () => (typeof FOL2 !== "undefined" ? FOL2 : null);
  const nowS = () => (typeof G !== "undefined" && G.now ? G.now() : Date.now() / 1000);
  const itemOf = (r) => (r && typeof D !== "undefined" ? D.ITEMS[r.item] : null);
  const P = (s, id) => (typeof PERKS !== "undefined" ? PERKS.rank(s, id) : 0);
  const pfx = (s, k) => (typeof PFX !== "undefined" && PFX.num ? PFX.num(s, k) || 0 : 0);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fmtW = (n) => (Math.round(n * 10) / 10).toString();
  const nameOf = (id) => (F2() ? F2().nameOf(id) : id);
  const iname = (r) => { const it = itemOf(r); if (!it) return r?.item || "?"; return typeof NAMES !== "undefined" && NAMES.improved ? NAMES.improved(it.name, r) : it.name; };
  const BUY_SLOTS = ["potion", "ammo", "food", "ingredient", "material", "scroll", "soulgem"];
  const KINDS = { sell: "Sell", buy: "Buy", store: "Store", job: "Job" };
  const JOB_S = 180;                 // a job takes three minutes once they're there
  const MIN_S = 180, MAX_S = 1500;   // there and back: 3 to 25 minutes

  // ------------------------------------------------------------ state
  const ferr = (s) => (s.ferr = s.ferr || { last: null, away: null, log: [] });
  const isPet = (id) => typeof PETS !== "undefined" && PETS.isPet && PETS.isPet(id);
  const realFollower = (s) => !!(s.follower && typeof TOWNS !== "undefined" && TOWNS.FOLLOWERS[s.follower.id] && !isPet(s.follower.id));
  const away = (s) => (s && s.ferr && s.ferr.away) || null;
  function fdata(s, id) {
    capOwner = s || capOwner;
    const F = F2(); if (!F || !id) return null;
    let f = s.folData && s.folData[id];
    if (!f) { if (s.follower?.id !== id) return null; f = F.st(s, id); }
    if (!f) return null;
    if (!Array.isArray(f.bag)) f.bag = [];
    if (!f.next) f.next = 1;
    return f;
  }
  const curId = (s) => (away(s) ? away(s).fid : realFollower(s) ? s.follower.id : null);
  const bagW = (f) => (f?.bag || []).reduce((a, r) => a + (itemOf(r)?.weight || 0) * r.qty, 0);
  let capOwner = null;   // whose follower (the Strapwright perk works on what they wear too)
  const bagCap = (f) => 60 + 4 * (f?.lvl || 1) + (typeof POUCHES !== "undefined" ? POUCHES.bagBonus(f?.bag, capOwner) : 0);   // [qolmod] a pouch / bandolier in the backpack is worn by them (pouches.js)
  const isShopTown = (n) => !!n && typeof G !== "undefined" && G.shopTypes(n).length > 0 && (typeof TOWNS === "undefined" || !TOWNS.isTown || TOWNS.isTown(n));
  function noteTown(s) { if (s && !s.trip?.status && isShopTown(s.location)) ferr(s).last = s.location; return ferr(s).last; }
  const lastTown = (s) => noteTown(s);

  // ------------------------------------------------------------ moving things in and out
  const stackable = (item) => (G.STACKABLE ? G.STACKABLE.has(D.ITEMS[item]?.slot) : false);
  const plainKeys = (r) => Object.keys(r).filter((k) => !["id", "qty", "charge"].includes(k) && r[k] != null && r[k] !== false).sort().join(",");
  const alike = (a, b) => a.item === b.item && !!a.stolen === !!b.stolen && plainKeys(a) === plainKeys(b);
  /* can this go in a backpack at all? */
  function canBag(r) {
    const it = itemOf(r); if (!it) return "That isn't anything.";
    if (it.quest || (typeof INVQOL !== "undefined" && INVQOL.isQuest && INVQOL.isQuest(r))) return "That's for a quest. You keep it.";
    if (it.noTrade) return `The ${it.name} is bound to you.`;
    return "";
  }
  function addToBag(f, row) {
    const copy = { ...row }; delete copy.id; delete copy.shown;
    const same = stackable(copy.item) && f.bag.find((x) => alike(x, copy));
    if (same) same.qty += copy.qty; else { copy.id = f.next++; f.bag.push(copy); }
  }
  function addToPack(s, row) {
    const copy = { ...row }; delete copy.id; delete copy.shown;
    const same = stackable(copy.item) && s.inv.find((x) => alike(x, copy));
    if (same) { same.qty += copy.qty; return same.id; }
    if (stackable(copy.item) || copy.qty <= 1) { copy.id = s.nextInv++; s.inv.push(copy); return copy.id; }
    let last = null; for (let i = 0; i < copy.qty; i++) { const one = { ...copy, qty: 1, id: s.nextInv++ }; s.inv.push(one); last = one.id; }
    return last;
  }
  /* your pack → their backpack */
  function put(s, rowId, qty) {
    if (away(s)) return `${nameOf(away(s).fid)} is away on an errand.`;
    if (!realFollower(s)) return "No one is following you.";
    const f = fdata(s, s.follower.id), r = G.invRow(s, +rowId);
    if (!r) return "You don't have that.";
    const why = canBag(r); if (why) return why;
    const free = G.freeQty ? G.freeQty(s, r.id) : r.qty;
    if (free <= 0) return "You're wearing that. Take it off first.";
    const n = clamp(Math.floor(qty == null ? free : +qty) || 1, 1, free), w = (itemOf(r).weight || 0) * n;
    if (bagW(f) + w > bagCap(f) + 1e-6) return `${nameOf(s.follower.id)}'s backpack is full (${fmtW(bagW(f))}/${bagCap(f)}).`;
    const copy = { ...r, qty: n };
    if (!G.take(s, r.id, n)) return "You don't have that many.";
    addToBag(f, copy);
    return `${iname(copy)}${n > 1 ? ` ×${n}` : ""} goes in ${nameOf(s.follower.id)}'s backpack.`;
  }
  /* their backpack → your pack */
  function takeOut(s, bagId, qty) {
    if (away(s)) return `${nameOf(away(s).fid)} is away on an errand.`;
    if (!realFollower(s)) return "No one is following you.";
    const f = fdata(s, s.follower.id), i = f.bag.findIndex((x) => x.id === +bagId);
    if (i < 0) return "It's not in the backpack.";
    const r = f.bag[i], n = clamp(Math.floor(qty == null ? r.qty : +qty) || 1, 1, r.qty);
    addToPack(s, { ...r, qty: n });
    r.qty -= n; if (r.qty <= 0) f.bag.splice(i, 1);
    return `You take ${iname(r)}${n > 1 ? ` ×${n}` : ""} out of the backpack.`;
  }
  /* many at once: ids of your rows or their rows */
  function putMany(s, ids) {
    let n = 0, last = "";
    for (const id of ids) { const r = G.invRow(s, +id); if (!r) continue; const m = put(s, id); if (/goes in/.test(m)) n++; else last = m; }
    return n ? `${n} thing${n > 1 ? "s" : ""} go${n > 1 ? "" : "es"} in the backpack.${last ? " " + last : ""}` : last || "Nothing moved.";
  }
  function takeMany(s, ids) {
    let n = 0;
    for (const id of ids) { if (/You take/.test(takeOut(s, id))) n++; }
    return n ? `You take ${n} thing${n > 1 ? "s" : ""} out of the backpack.` : "Nothing moved.";
  }
  /* your junk (invqol.js) into the backpack, as much as fits */
  function junkRows(s) { return typeof INVQOL !== "undefined" && INVQOL.junk ? INVQOL.junk(s, true).map((x) => x.r).filter((r) => !canBag(r)) : []; }
  const putJunk = (s) => (junkRows(s).length ? putMany(s, junkRows(s).map((r) => r.id)) : "No junk in your pack.");

  // ------------------------------------------------------------ how long, how much
  function dist(s, town) {
    const p = typeof WORLD !== "undefined" ? WORLD.places[town] : null; if (!p) return 0.3;
    return Math.hypot((s.x ?? p[0]) - p[0], (s.y ?? p[1]) - p[1]);
  }
  function duration(s, town, kind) {
    let t = 2 * (45 + dist(s, town) * 700);
    if (s.horse) t *= 0.8;
    t *= 1 - Math.min(0.5, pfx(s, "errand"));
    t = clamp(t, MIN_S, MAX_S);
    return Math.round(t + (kind === "job" ? JOB_S : 0));
  }
  const speechOf = (f) => f?.skills?.Speechcraft?.lvl ?? 15;
  /* their cut: 85% of what you'd get, up to 95% with good Speech; Trusted Agent +10%; never better than you */
  const agentMult = (s, f) => Math.min(1, 0.85 + 0.1 * clamp((speechOf(f) - 15) / 85, 0, 1) + Math.min(0.2, pfx(s, "errandprice")));
  const purse = (town) => { const n = G.shopTypes(town).length, big = typeof WORLD !== "undefined" && WORLD.places[town]?.[2] === "city"; return Math.round((400 + 300 * n) * (big ? 1.5 : 1)); };
  const thief = (s, f, town) => f?.arch === "thief" || P(s, "fence") > 0 || !!s.guildThief || town === "Riften";
  /* what selling the backpack would bring, row by row, the merchants' purse taken into account */
  function sellQuote(s, f, town, rows = f.bag) {
    const m = agentMult(s, f), fence = thief(s, f, town);
    const units = [];
    const out = rows.map((r) => {
      const it = itemOf(r);
      if (!it) return { r, n: 0, gold: 0, why: "gone" };
      if (it.noTrade || it.quest) return { r, n: 0, gold: 0, why: "bound" };
      if (r.stolen && !fence) return { r, n: 0, gold: 0, why: "stolen" };
      const unit = Math.max(1, Math.round(G.sellPrice(s, { ...r, qty: 1 }, town) * m));
      for (let k = 0; k < r.qty; k++) units.push({ r, unit });
      return { r, n: 0, gold: 0, unit, why: "" };
    });
    units.sort((a, b) => b.unit - a.unit);
    let left = purse(town);
    for (const u of units) { if (u.unit > left) continue; left -= u.unit; const o = out.find((x) => x.r === u.r); o.n++; o.gold += u.unit; }
    for (const o of out) if (!o.why && o.n < o.r.qty) o.why = o.n ? "purse" : "purse";
    for (const o of out) if (o.why === "purse" && o.n === o.r.qty) o.why = "";
    return { rows: out, gold: out.reduce((a, o) => a + o.gold, 0), purse: purse(town), fence };
  }
  /* what that town's shops sell for a shopping list */
  function catalog(s, town) {
    if (!town) return [];
    return G.shopStock(town).filter((id) => { const it = D.ITEMS[id]; return it && BUY_SLOTS.includes(it.slot) && !it.quest; })
      .map((id) => ({ id, it: D.ITEMS[id], price: G.buyPrice(s, id, town) })).sort((a, b) => BUY_SLOTS.indexOf(a.it.slot) - BUY_SLOTS.indexOf(b.it.slot) || a.price - b.price);
  }
  function buyQuote(s, f, town, list) {
    const cat = new Map(catalog(s, town).map((c) => [c.id, c]));
    let gold = 0, w = 0; const rows = [];
    for (const [id, q] of Object.entries(list || {})) {
      const n = Math.floor(+q); if (!(n > 0) || !cat.has(id)) continue;
      const g = G.lotPrice(s, id, n, "buy", null, town);
      gold += g; w += (D.ITEMS[id].weight || 0) * n; rows.push({ id, n, gold: g });
    }
    return { rows, gold, w, fits: bagW(f) + w <= bagCap(f) + 1e-6 };
  }
  function jobQuote(s, f) {
    const lv = f?.lvl || 1;
    const lo = Math.round((30 + 8 * lv) * 0.8 * (1 + pfx(s, "job"))), hi = Math.round((30 + 8 * lv) * 1.25 * (1 + pfx(s, "job")));
    const chance = Math.min(0.95, 0.6 + 0.008 * lv + 0.08 * P(s, "leadership"));
    return { lo, hi, chance };
  }
  const homeAt = (s, town) => (s.homes || {})[town] || null;

  // ------------------------------------------------------------ sending, recalling, coming back
  let rngSeed = 0;
  const rnd = (seed) => { let x = (Math.floor(seed) ^ 0x9e3779b9) >>> 0; x = Math.imul(x ^ (x >>> 16), 0x45d9f3b) >>> 0; x = Math.imul(x ^ (x >>> 16), 0x45d9f3b) >>> 0; return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
  function why(s, kind) {
    if (away(s)) return `${nameOf(away(s).fid)} is already away.`;
    if (!realFollower(s)) return "No one is following you.";
    if (!KINDS[kind]) return "Pick an errand.";
    if (typeof TB !== "undefined" && TB.open) return "Not in the middle of a fight.";
    if (s.dungeon) return "Not while you're in a dungeon.";
    if (s.trip?.status === "encounter") return "Not now: there's trouble on the road.";
    const town = lastTown(s); if (!town) return "Visit a town with shops first. Your follower runs errands to the last one you were in.";
    if (typeof TOWNS !== "undefined" && TOWNS.followerHp && TOWNS.followerMax && TOWNS.followerHp(s) < 0.25 * TOWNS.followerMax(s, s.follower.id)) return `${nameOf(s.follower.id)} is too hurt. Let them rest first.`;
    return "";
  }
  /* o: { rows: [bag ids] (sell/store; default all), list: {item: qty} (buy) } */
  function send(s, kind, o = {}, t = nowS()) {
    const no = why(s, kind); if (no) return { err: no };
    const id = s.follower.id, f = fdata(s, id), town = lastTown(s);
    const plan = { kind, town, rows: null, list: null, gold: 0, roll: rnd(t * 1000 + (++rngSeed)) };
    if (kind === "sell" || kind === "store") {
      const keepW = typeof POUCHES !== "undefined" ? POUCHES.wornRows(f.bag) : new Set();   // [qolmod] "all" leaves the pouch and bandolier they wear on them
      const ids = (o.rows && o.rows.length ? o.rows.map(Number) : f.bag.filter((r) => !keepW.has(r.id)).map((r) => r.id)).filter((x) => f.bag.some((r) => r.id === x));
      if (!ids.length) return { err: "The backpack is empty. Put the things to " + (kind === "sell" ? "sell" : "store") + " in it first." };
      if (kind === "store" && !homeAt(s, town)) return { err: `You don't own a house in ${town}.` };
      if (kind === "sell") { const q = sellQuote(s, f, town, f.bag.filter((r) => ids.includes(r.id))); if (!q.rows.some((x) => x.n > 0)) return { err: q.rows.some((x) => x.why === "stolen") ? `No one in ${town} buys stolen things from ${nameOf(id)}.` : `The merchants in ${town} won't buy any of that.` }; }
      plan.rows = ids;
    } else if (kind === "buy") {
      const q = buyQuote(s, f, town, o.list);
      if (!q.rows.length) return { err: "Pick something to buy first." };
      if (q.gold > (s.gold || 0)) return { err: `That costs ${q.gold} gold. You have ${s.gold || 0}.` };
      if (!q.fits) return { err: `That won't fit in the backpack (${fmtW(bagW(f) + q.w)}/${bagCap(f)}).` };
      s.gold -= q.gold; plan.list = q.rows; plan.gold = q.gold;
    }
    const total = duration(s, town, kind), there = (total - (kind === "job" ? JOB_S : 0)) / 2;
    ferr(s).away = { fid: id, fol: { ...s.follower }, plan, t0: t, mid: t + there, work: kind === "job" ? JOB_S : 0, t1: t + total };
    s.follower = null;
    const what = { sell: "to sell the backpack", buy: "with your shopping list", store: "to drop things at your house", job: "to look for work" }[kind];
    return { ok: true, text: `${nameOf(id)} sets off for ${town} ${what}. Back in about ${Math.max(1, Math.round(total / 60))} min.` };
  }
  function recall(s, t = nowS()) {
    const a = away(s); if (!a) return "No one is away.";
    if (a.recalled) return `${nameOf(a.fid)} is already on the way back.`;
    a.recalled = t;
    if (t < a.mid) { a.done = 0; a.t1 = t + (t - a.t0); return `${nameOf(a.fid)} turns back before reaching ${a.plan.town}. Back in about ${Math.max(1, Math.round((a.t1 - t) / 60))} min.`; }
    if (a.work && t < a.mid + a.work) { a.done = (t - a.mid) / a.work; a.t1 = t + (a.mid - a.t0); return `${nameOf(a.fid)} drops the job halfway and heads back.`; }
    return `${nameOf(a.fid)} is already on the way back.`;
  }
  const doneFrac = (a) => (a.done != null ? a.done : 1);
  const left = (s, t = nowS()) => { const a = away(s); return a ? Math.max(0, a.t1 - t) : 0; };
  /* time's up: apply what they did and bring them back. Returns the summary, or null. */
  function settle(s, t = nowS()) {
    const a = away(s); if (!a || t < a.t1) return null;
    const f = fdata(s, a.fid) || (s.folData = s.folData || {}, s.folData[a.fid] = s.folData[a.fid] || { inv: [], eq: {}, lvl: 1, xp: 0, perks: {}, bag: [], next: 1 });
    if (!Array.isArray(f.bag)) f.bag = [];
    const p = a.plan, town = p.town, frac = doneFrac(a), arrived = !(a.recalled && a.recalled < a.mid);
    const nm = nameOf(a.fid), lines = [];
    let gold = 0, knocked = false;
    if (p.kind === "sell") {
      if (arrived) {
        const rows = f.bag.filter((r) => p.rows.includes(r.id)), q = sellQuote(s, f, town, rows);
        let n = 0;
        for (const o of q.rows) if (o.n > 0) { n += o.n; o.r.qty -= o.n; }
        f.bag = f.bag.filter((r) => r.qty > 0);
        gold = q.gold;
        lines.push(n ? `Sold ${n} thing${n > 1 ? "s" : ""} in ${town} for ${gold} gold.` : `Sold nothing in ${town}.`);
        const back = q.rows.filter((o) => o.n < o.r.qty);
        if (back.some((o) => o.why === "stolen")) lines.push("Stolen things came back: no fence would take them.");
        if (back.some((o) => o.why === "purse")) lines.push("The merchants ran out of gold; the rest came back.");
        if (gold && typeof G.useSkill === "function") { try { G.useSkill(s, "Mercantile", gold / 4); } catch (e) { /* practice is a bonus */ } }
      } else lines.push(`Turned back before ${town}. Nothing sold.`);
    } else if (p.kind === "buy") {
      if (arrived) {
        for (const x of p.list) if (D.ITEMS[x.id]) addToBag(f, { item: x.id, qty: x.n, charge: null });
        lines.push(`Bought ${p.list.map((x) => `${D.ITEMS[x.id]?.name || x.id}${x.n > 1 ? ` ×${x.n}` : ""}`).join(", ")} in ${town} for ${p.gold} gold. It's in the backpack.`);
      } else { gold = p.gold; lines.push(`Turned back before ${town}. Your ${p.gold} gold comes back.`); }
    } else if (p.kind === "store") {
      const h = homeAt(s, town);
      if (arrived && h) {
        let n = 0;
        for (const id of p.rows) {
          const i = f.bag.findIndex((r) => r.id === id); if (i < 0) continue;
          const r = f.bag[i], copy = { ...r }; delete copy.id;
          const same = stackable(copy.item) && (h.chest || []).find((x) => alike(x, copy));
          h.chest = h.chest || [];
          if (same) same.qty += copy.qty; else h.chest.push(copy);
          f.bag.splice(i, 1); n += r.qty;
        }
        lines.push(`Put ${n} thing${n !== 1 ? "s" : ""} in your chest in ${town}.`);
      } else lines.push(arrived ? `Your house in ${town} is gone. The things stay in the backpack.` : `Turned back before ${town}. Everything is still in the backpack.`);
    } else if (p.kind === "job") {
      const q = jobQuote(s, f), pay = Math.round(q.lo + (q.hi - q.lo) * ((p.roll * 7.31) % 1));
      if (!arrived) lines.push(`Turned back before ${town}. No work done.`);
      else if (frac < 1) { gold = Math.round(pay * frac * 0.5); lines.push(`Left the job early: paid ${gold} gold for part of it.`); }
      else if (p.roll < q.chance) {
        gold = pay;
        const xp = 15 + (f.lvl || 1);
        if (f.skills) f.cxp = (f.cxp || 0) + xp; else f.xp = (f.xp || 0) + 2 * xp;
        lines.push(`Did a job in ${town}: ${pay} gold.`);
      } else { gold = Math.round(pay / 4); knocked = true; lines.push(`The job in ${town} went wrong. Paid ${gold} gold, came back knocked about.`); }
    }
    if (gold) s.gold = (s.gold || 0) + gold;
    const fol = { ...a.fol, ts: t };
    if (knocked && typeof TOWNS !== "undefined") fol.hp = Math.max(1, Math.round(0.1 * TOWNS.followerMax(s, a.fid)));
    else if (typeof TOWNS !== "undefined" && TOWNS.followerMax) fol.hp = TOWNS.followerMax(s, a.fid);   // they rested on the way
    ferr(s).away = null;
    let back = `${nm} is back.`;
    if (!s.follower) s.follower = fol;
    else {
      const home = typeof TOWNS !== "undefined" ? TOWNS.FOLLOWERS[a.fid]?.[1] : "";
      back = `${nm} is back, but ${nameOf(s.follower.id)} walks with you now, so ${nm} heads home${home ? ` to ${home}` : ""}. The backpack goes with them.`;
    }
    const sum = { t, fid: a.fid, kind: p.kind, town, gold, text: `${back} ${lines.join(" ")}`.trim(), unread: true };
    const L = ferr(s).log; L.unshift(sum); if (L.length > 8) L.length = 8;
    return sum;
  }
  /* the tick: remember the town, bring a follower back when it's time */
  function check(s, t = nowS()) { if (!s) return null; noteTown(s); return settle(s, t); }

  // ------------------------------------------------------------ the screens
  const ui = { view: "bag", side: "theirs", sel: new Set(), kind: "sell", list: {}, buyCat: "potion" };
  const fmtLeft = (sec) => (sec >= 90 ? `${Math.ceil(sec / 60)} min` : `${Math.max(1, Math.round(sec))} s`);
  const ico = (item, r) => (typeof ICONART !== "undefined" ? ICONART.item(item, 24, r) : "");
  function rowHTML(r, sel, op, esc, extra = "") {
    const it = itemOf(r), w = (it?.weight || 0) * r.qty;
    return `<div class="fe-row ${sel ? "sel" : ""}"><button class="sky-row fe-pick" data-act="fol2" data-op="${op}" data-id="${r.id}" aria-pressed="${sel}"><span class="nm">${sel ? "\uE120 " : "☐ "}${ico(r.item, r)}${esc(iname(r))}${r.qty > 1 ? ` <i>(${r.qty})</i>` : ""}${r.stolen ? ' <i class="stolen">stolen</i>' : ""}<small>${fmtW(w)} wt · ${it?.value || 0} gold each${extra}</small></span></button>${r.qty > 1 ? `<button class="btn sm fe-one" data-act="fol2" data-op="${op === "fesel" ? "feone" : "feone"}" data-side="${ui.side}" data-id="${r.id}">1</button>` : ""}</div>`;
  }
  function bagView(s, f, esc) {
    const mine = ui.side === "yours";
    const src = mine ? (G.handable ? G.handable(s) : s.inv).filter((r) => itemOf(r) && !canBag(r)) : f.bag;
    for (const id of [...ui.sel]) if (!src.some((r) => r.id === id)) ui.sel.delete(id);
    const n = ui.sel.size, w = src.filter((r) => ui.sel.has(r.id)).reduce((a, r) => a + (itemOf(r)?.weight || 0) * r.qty, 0);
    const list = src.map((r) => rowHTML(r, ui.sel.has(r.id), "fesel", esc)).join("") || `<p class="sub sky-empty">${mine ? "Nothing in your pack can go in the backpack." : "The backpack is empty. Switch to Your pack to fill it."}</p>`;
    const acts = mine
      ? `<button class="btn sm pri" data-act="fol2" data-op="feput" ${n ? "" : "disabled"}>Put in (${n}${n ? ` · ${fmtW(w)} wt` : ""})</button><button class="btn sm" data-act="fol2" data-op="fejunk">Put junk in</button>`
      : `<button class="btn sm pri" data-act="fol2" data-op="fetake" ${n ? "" : "disabled"}>Take out (${n})</button><button class="btn sm" data-act="fol2" data-op="feall" ${f.bag.length ? "" : "disabled"}>Take all</button>`;
    return `<div class="fe-bag"><p class="sub num fe-load">Backpack: ${fmtW(bagW(f))}/${bagCap(f)} weight · send it to sell from Errands</p>
      <div class="seg fe-side" role="tablist" aria-label="Whose things">${[["theirs", "Backpack"], ["yours", "Your pack"]].map(([k, l]) => `<button class="${ui.side === k ? "on" : ""}" role="tab" aria-selected="${ui.side === k}" data-act="fol2" data-op="feside" data-id="${k}">${l}</button>`).join("")}</div>
      <div class="sky-list fe-list">${list}</div><div class="sky-acts fe-acts">${acts}${n ? `<button class="btn sm" data-act="fol2" data-op="feclear">Clear</button>` : ""}</div></div>`;
  }
  const WHY = { stolen: "stolen: needs a fence", bound: "bound to you", purse: "merchants out of gold", gone: "" };
  function errandView(s, f, esc) {
    const town = lastTown(s), id = s.follower.id;
    if (!town) return `<p class="sub fe-none">Visit a town with shops first. ${esc(nameOf(id))} runs errands to the last one you were in.</p>`;
    const head = `<p class="fe-town"><b>${esc(town)}</b> <span class="sub">last town you were in · ${esc(nameOf(id))} is back in about ${fmtLeft(duration(s, town, ui.kind))}, and can't fight meanwhile</span></p>`;
    const tabs = `<div class="chips m2-row fe-kinds">${Object.entries(KINDS).map(([k, l]) => `<button class="chip ${ui.kind === k ? "on" : ""}" data-act="fol2" data-op="fekind" data-id="${k}">${l}</button>`).join("")}</div>`;
    let body = "";
    if (ui.kind === "sell") {
      const q = sellQuote(s, f, town);
      body = f.bag.length ? `<p class="sub">Their haggling gets ${Math.round(agentMult(s, f) * 100)}% of your prices. The merchants in ${esc(town)} have about ${q.purse} gold between them.${q.fence ? "" : " Stolen things need a fence."}</p>
        <div class="list fe-quote">${q.rows.map((o) => `<div class="item"><div class="t">${esc(iname(o.r))}${o.r.qty > 1 ? ` <span class="num">×${o.r.qty}</span>` : ""}<span>${o.n ? `${o.n < o.r.qty ? `${o.n} of ${o.r.qty} · ` : ""}≈${o.gold} gold` : "won't sell"}${o.why && WHY[o.why] ? ` · ${WHY[o.why]}` : ""}</span></div></div>`).join("")}</div>
        <button class="btn pri fe-go" data-act="fol2" data-op="fesend" data-id="sell" ${q.gold ? "" : "disabled"}>Send to sell (≈${q.gold} gold)</button>`
        : `<p class="sub">The backpack is empty. Fill it on the Backpack tab, then send ${esc(nameOf(id))} to sell it.</p>`;
    } else if (ui.kind === "buy") {
      const cat = catalog(s, town), groups = [...new Set(cat.map((c) => c.it.slot))];
      if (!groups.includes(ui.buyCat)) ui.buyCat = groups[0];
      const q = buyQuote(s, f, town, ui.list);
      const LBL = { potion: "Potions", ammo: "Arrows", food: "Food", ingredient: "Ingredients", material: "Materials", scroll: "Scrolls", soulgem: "Soul gems" };
      body = cat.length ? `<div class="chips m2-row fe-cats">${groups.map((g) => `<button class="chip ${g === ui.buyCat ? "on" : ""}" data-act="fol2" data-op="febuycat" data-id="${g}">${LBL[g] || g}</button>`).join("")}</div>
        <div class="list fe-shop">${cat.filter((c) => c.it.slot === ui.buyCat).map((c) => { const n = +ui.list[c.id] || 0; return `<div class="item ${n ? "on" : ""}">${ico(c.id)}<div class="t">${esc(c.it.name)} <span class="num">${c.price} gold</span><span>${fmtW(c.it.weight || 0)} wt</span></div>
          <button class="btn sm" data-act="fol2" data-op="feqty" data-id="${esc(c.id)}" data-q="-1" ${n ? "" : "disabled"} aria-label="One less">−</button><b class="num fe-n">${n}</b><button class="btn sm" data-act="fol2" data-op="feqty" data-id="${esc(c.id)}" data-q="1" aria-label="One more">+</button></div>`; }).join("")}</div>
        <p class="sub num">List: ${q.rows.length ? q.rows.map((x) => `${esc(D.ITEMS[x.id].name)} ×${x.n}`).join(", ") : "nothing yet"} · ${q.gold} gold of your ${s.gold || 0} · backpack ${fmtW(bagW(f) + q.w)}/${bagCap(f)}</p>
        <button class="btn pri fe-go" data-act="fol2" data-op="fesend" data-id="buy" ${q.rows.length && q.fits && q.gold <= (s.gold || 0) ? "" : "disabled"}>Send to buy (${q.gold} gold)</button>`
        : `<p class="sub">The shops in ${esc(town)} have nothing for a shopping list.</p>`;
    } else if (ui.kind === "store") {
      const h = homeAt(s, town), n = f.bag.reduce((a, r) => a + r.qty, 0);
      body = !h ? `<p class="sub">You don't own a house in ${esc(town)}. Buy one there to have things dropped off.</p>`
        : n ? `<p class="sub">Everything in the backpack (${n} thing${n > 1 ? "s" : ""}, ${fmtW(bagW(f))} wt) goes in your chest in ${esc(town)}.</p><button class="btn pri fe-go" data-act="fol2" data-op="fesend" data-id="store">Send to your house</button>`
        : `<p class="sub">The backpack is empty. Fill it first.</p>`;
    } else {
      const q = jobQuote(s, f);
      body = `<p class="sub">${esc(nameOf(id))} looks for odd jobs and bounties in ${esc(town)}: ${q.lo}-${q.hi} gold and a little experience. About ${Math.round(q.chance * 100)}% of jobs go well${P(s, "leadership") ? " (Leadership helps)" : ""}; a bad one brings them back knocked about with a quarter of the pay. They never die.</p>
        <button class="btn pri fe-go" data-act="fol2" data-op="fesend" data-id="job">Send on a job</button>`;
    }
    return `<div class="fe-errand">${head}${tabs}${body}${logHTML(s, esc)}</div>`;
  }
  function logHTML(s, esc) {
    const L = ferr(s).log || []; if (!L.length) return "";
    return `<h3>Last errands</h3><div class="list fe-log">${L.slice(0, 4).map((x) => `<div class="item"><div class="t">${esc(KINDS[x.kind] || "")} · ${esc(x.town)}${x.gold ? ` <span class="num">+${x.gold} gold</span>` : ""}<span>${esc(x.text)}</span></div></div>`).join("")}</div>`;
  }
  /* the follower panel's own tabs (followers2.js asks for "bag" and "errand") */
  function tab(s, view, esc = E) {
    if (!realFollower(s)) return "";
    const f = fdata(s, s.follower.id);
    const news = (ferr(s).log || []).find((x) => x.unread);
    const card = news ? `<div class="item fe-news"><div class="t">Back from ${esc(news.town)}<span>${esc(news.text)}</span></div><button class="btn sm" data-act="fol2" data-op="feseen">OK</button></div>` : "";
    return card + (view === "bag" ? bagView(s, f, esc) : errandView(s, f, esc));
  }
  /* the Follower tab while they're away */
  function awayPanel(s, esc = E, t = nowS()) {
    const a = away(s); if (!a) return "";
    const p = a.plan, nm = nameOf(a.fid), tot = Math.max(1, a.t1 - a.t0), pct = clamp(Math.round(100 * (t - a.t0) / tot), 0, 100);
    const what = p.kind === "sell" ? `selling ${p.rows.length} thing${p.rows.length > 1 ? "s" : ""}` : p.kind === "buy" ? `shopping (${p.gold} gold)` : p.kind === "store" ? "taking things to your house" : "doing a job";
    const where = a.recalled ? "on the way back" : t < a.mid ? `on the way to ${p.town}` : a.work && t < a.mid + a.work ? `working in ${p.town}` : `coming back from ${p.town}`;
    const pic = typeof NPCART !== "undefined" ? NPCART.follower(a.fid, 44) : "";
    return `<div class="panel fol2 fe-away"><h2>Follower</h2><div class="item fol2head">${pic}<div class="t">${esc(nm)} <span class="num">away</span><span>${esc(KINDS[p.kind])} errand · ${esc(what)} · ${esc(where)}</span>
      <div class="bar fe-bar"><i style="width:${pct}%"></i></div><span class="sub">Back in about ${fmtLeft(Math.max(0, a.t1 - t))}. Not with you meanwhile: no fights, no carrying.</span></div>
      ${a.recalled ? "" : `<button class="btn sm" data-act="fol2" data-op="ferecall">Recall</button>`}</div>${logHTML(s, esc)}</div>`;
  }
  function summaryLine(s, esc = E, t = nowS()) {
    const a = away(s); if (!a) return "";
    return `<button class="item ft-line" data-act="tabgo" data-id="follower">${typeof NPCART !== "undefined" ? NPCART.follower(a.fid, 28) : ""}<div class="t">${esc(nameOf(a.fid))} <span class="num">away</span><span>${esc(KINDS[a.plan.kind])} errand in ${esc(a.plan.town)} · back in ${fmtLeft(Math.max(0, a.t1 - t))} · Follower tab ›</span></div></button>`;
  }
  function act(s, d) {
    const op = d.op, id = d.id;
    switch (op) {
      case "feside": ui.side = id; ui.sel.clear(); return "";
      case "fesel": { const k = +id; if (ui.sel.has(k)) ui.sel.delete(k); else ui.sel.add(k); return ""; }
      case "feclear": ui.sel.clear(); return "";
      case "feput": { const m = putMany(s, [...ui.sel]); ui.sel.clear(); return m; }
      case "fetake": { const m = takeMany(s, [...ui.sel]); ui.sel.clear(); return m; }
      case "feall": return takeMany(s, fdata(s, s.follower?.id)?.bag.map((r) => r.id) || []);
      case "fejunk": return putJunk(s);
      case "feone": return d.side === "yours" ? put(s, +id, 1) : takeOut(s, +id, 1);
      case "fekind": ui.kind = KINDS[id] ? id : "sell"; return "";
      case "febuycat": ui.buyCat = id; return "";
      case "feqty": { const n = Math.max(0, (+ui.list[id] || 0) + (+d.q || 0)); if (n) ui.list[id] = Math.min(99, n); else delete ui.list[id]; return ""; }
      case "fesend": {
        const r = send(s, id, id === "buy" ? { list: ui.list } : {});
        if (r.err) return r.err;
        ui.list = {}; ui.sel.clear();
        return r.text;
      }
      case "ferecall": return recall(s);
      case "feseen": for (const x of ferr(s).log || []) x.unread = false; return "";
    }
    return null;
  }

  // ------------------------------------------------------------ hooks
  let installed = false;
  function install() {
    if (installed || typeof G === "undefined") return;
    installed = true;
    const adv0 = G.advance;
    G.advance = function (s, t, ...rest) {
      const out = adv0.call(this, s, t, ...rest);
      try { if (out?.arrived && isShopTown(out.arrived)) ferr(s).last = out.arrived; } catch (e) { /* never break travel */ }
      return out;
    };
    if (typeof TOWNS !== "undefined" && TOWNS.hire) {
      const hire0 = TOWNS.hire;
      TOWNS.hire = function (s, id, ...rest) {
        const a = away(s);
        if (a) return a.fid === id ? `${nameOf(id)} is away on your errand.` : `${nameOf(a.fid)} is on an errand for you and comes back to you. Recall them or wait.`;
        return hire0.call(this, s, id, ...rest);
      };
    }
    if (typeof FOLTAB !== "undefined") {
      const panel0 = FOLTAB.panel, sum0 = FOLTAB.summary;
      FOLTAB.panel = function (s, esc, iconFn) { const a = away(s); if (a && !s.follower) { if (iconFn) panel0.call(this, s, esc, iconFn); return awayPanel(s, esc) + (typeof PETS !== "undefined" ? PETS.panel(s, esc) : ""); } return panel0.call(this, s, esc, iconFn); };
      FOLTAB.summary = function (s, esc) { return away(s) && !s.follower ? summaryLine(s, esc) + (typeof PETS !== "undefined" ? PETS.summary(s, esc) : "") : sum0.call(this, s, esc); };
    } else if (F2()) {
      const p0 = FOL2.panel;
      FOL2.panel = function (s, esc) { return away(s) && !s.follower ? awayPanel(s, esc) : p0.call(this, s, esc); };
    }
    if (typeof NPCTASKS !== "undefined") {
      NPCTASKS.register("errand", (S) => {
        const a = away(S); if (!a) return [];
        const p = a.plan, nm = nameOf(a.fid);
        const obj = { sell: `${nm} sells your backpack in ${p.town}.`, buy: `${nm} buys your shopping list in ${p.town}.`, store: `${nm} takes your things to your house in ${p.town}.`, job: `${nm} looks for work in ${p.town}.` }[p.kind];
        return [{ key: `errand:${a.fid}:${Math.round(a.t0)}`, title: `${nm}'s errand`, giver: nm, giverPic: (sz) => (typeof NPCART !== "undefined" ? NPCART.follower(a.fid, sz) : ""), from: p.town,
          objective: obj, text: "They come back to you by themselves. Recall them from the Follower tab.", due: a.t1, reward: p.kind === "buy" ? "Your shopping" : p.kind === "store" ? "Things in your chest" : "Gold",
          place: null, tab: "misc", cat: "Follower", abandon: (s) => recall(s) }];
      });
      const tick0 = NPCTASKS.tick;
      NPCTASKS.tick = function (ctx) {
        try {
          const r = ctx && ctx.S ? check(ctx.S) : null;
          if (r) { ctx.persist && ctx.persist(); ctx.toast && ctx.toast(r.text); if (typeof SOUND !== "undefined" && r.gold) try { SOUND.fx("coin"); } catch (e) { /* sound is optional */ } ctx.render && ctx.render(); }
        } catch (e) { /* never break the tick */ }
        return tick0.call(this, ctx);
      };
    }
    if (typeof REMIND !== "undefined" && REMIND.list && REMIND.KINDS) {
      REMIND.KINDS.follower = ["Follower back from an errand", true];
      const list0 = REMIND.list;
      REMIND.list = function (S, ctx, t = nowS()) {
        const out = list0.call(this, S, ctx, t);
        try { const a = away(S); if (a) out.push({ key: "errand", nk: `errand:${Math.round(a.t1)}`, kind: "follower", icon: "", title: `${nameOf(a.fid)} is on an errand`, sub: `Back from ${a.plan.town} in about ${fmtLeft(Math.max(0, a.t1 - t))}`, state: "soon", at: a.t1, place: null, tab: "follower", go: { tab: "follower" } }); } catch (e) { /* reminders are optional */ }
        return out;
      };
    }
  }
  install();
  return { BUY_SLOTS, KINDS, JOB_S, ui, ferr, away, fdata, curId, bagW, bagCap, lastTown, noteTown, isShopTown, canBag, put, takeOut, putMany, takeMany, putJunk, junkRows,
    duration, agentMult, purse, sellQuote, catalog, buyQuote, jobQuote, send, recall, settle, check, left, tab, awayPanel, summaryLine, act, install };
})();
if (typeof module !== "undefined") module.exports = FERRAND;
