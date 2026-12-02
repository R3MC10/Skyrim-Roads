/* fakeplay.js: AI travellers who play the game like people do. [OURS] [fakeplay]
   Remigiusz (Dec 2026): "put fake players in the game" — the world shouldn't feel empty while only a few friends play.
   They look exactly like players (name, race, level, gear, clan tag, map token, Travellers list, leaderboard, world
   chat) and just play: log on in the evening, walk from town to town at a player's pace, idle at the inn, run a dungeon,
   level up over the days, chase a goal for the week, chat, help, brag, trade, and the outlaw ones rob people on the road
   (they never kill: a beaten player is knocked down and robbed, and can hunt them down to win it back).

   HOW IT STAYS THE SAME ON EVERY PHONE (no server): the roster is fixed (fakebrain.js) and everything they do is worked
   out from hashes of (who, day, session, step) and the clock. Two phones asking "where is Astrid at 21:14?" get the same
   answer, so friends standing in Whiterun see the same travellers there. What they remember about YOU lives in your
   own save (fakememory.js), like the rest of your private game.

   TEMPORARY BY DESIGN: a population controller keeps (real players online + travellers) around TARGET (12). Each real
   player who comes online sends one traveller home (they log off like anyone would); with TARGET real players there are
   none. localStorage "rotn_fp_target" overrides it (0 = off).

   FAKEPLAY.merge(realCards, S, t) → real cards + travellers on now (what ui.js puts in `others`)
   FAKEPLAY.online(t, realCount) → [{ f, card }]  ·  card(f, t) → a player card or null (logged off)
   FAKEPLAY.isFake(id) · acts(S, card, near) · act(S, a, id, ctx) · allies(S, me, t) · ladder(t) · tick(S, ctx)
   Uses FAKEBRAIN, FAKEMEM, FAKECHAT; never Math.random or the fight's dice (only the fights you start with them roll). */
var FAKEPLAY = (() => {
  const B = () => FAKEBRAIN, M = () => FAKEMEM;
  const now = () => (typeof G !== "undefined" ? G.now() : Date.now() / 1000);
  const DAY = 86400;
  const DEFAULT_TARGET = 12;
  function target() {
    try { const v = typeof localStorage !== "undefined" ? localStorage.getItem("rotn_fp_target") : null; if (v != null && v !== "" && !isNaN(+v)) return Math.max(0, Math.min(30, +v)); } catch (e) { /* no storage */ }
    return DEFAULT_TARGET;
  }
  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const T = (s) => (typeof I18N !== "undefined" && I18N.t ? I18N.t(s) : s);
  const lang = () => (typeof I18N !== "undefined" && I18N.lang ? I18N.lang() : "en");

  // ------------------------------------------------------------ places they walk between
  let PL = null;
  function places() {
    if (PL) return PL;
    const all = Object.entries(WORLD.places).filter(([, p]) => p[0] >= 0 && p[0] <= 1 && p[1] >= 0 && p[1] <= 1)
      .map(([name, p]) => ({ name, pos: [p[0], p[1]], kind: p[2], town: p[2] === "city" || p[2] === "town" }))
      .filter((p) => !/^(Helgen|Sovngarde)$/.test(p.name));
    for (const p of all) p.near = all.filter((q) => q !== p)
      .map((q) => ({ q, d: G.pxDist(p.pos, q.pos) })).filter((x) => x.d >= 30 && x.d <= 175).sort((a, b) => a.d - b.d).slice(0, 10).map((x) => x.q);
    PL = Object.fromEntries(all.map((p) => [p.name, p]));
    return PL;
  }
  const routes = new Map();
  function route(a, b) {
    const k = a.name + ">" + b.name;
    if (!routes.has(k)) { if (routes.size > 400) routes.clear(); routes.set(k, typeof Terrain !== "undefined" ? Terrain.route(a.pos, b.pos) : [a.pos, b.pos]); }
    return routes.get(k);
  }
  const legSecs = (path, v) => (typeof Terrain !== "undefined" ? Terrain.secondsLeft(path, 0, path[0], v / 60) : 600);

  // ------------------------------------------------------------ one play session = a list of legs
  const tlCache = new Map();
  function sessionAt(f, t) {
    const day = Math.floor(t / DAY);
    if (day < f.join) return null;
    for (const d of [day, day - 1]) for (const s of B().sessions(f, d)) if (t >= s.a && t < s.b) return { ...s, day: d };
    return null;
  }
  function riding(f, t) { return B().level(f, t) >= 12 && B().U(f.id, "horse") < 0.6; }
  function walkSpeed(f, t) {   // px per real minute, like G.speed: base walk, a bit faster with levels, a horse if they have one
    const base = (typeof G !== "undefined" && G.BASE_WALK ? G.BASE_WALK : 17.2) * (1 + Math.min(0.25, B().level(f, t) * 0.006));
    return base * (riding(f, t) ? 1.7 : 1);
  }
  function timeline(f, sess) {
    const key = f.id + ":" + sess.a;
    if (tlCache.has(key)) return tlCache.get(key);
    const P = places(), legs = [];
    let at = P[f.home] || P.Whiterun;
    if (sess.i > 0 || B().U(f.id, "start", sess.a) < 0.3) {                    // later sessions start where a walk might have ended
      const opts = [at, ...at.near.filter((q) => q.town)];
      at = opts[Math.floor(B().U(f.id, "startp", sess.a) * opts.length)] || at;
    }
    let cur = sess.a, k = 0, back = null;
    const v = walkSpeed(f, sess.a);
    while (cur < sess.b && k < 30) {
      const step = B().nextStep(f, String(sess.a), k, { ...at, dungeon: at.inDungeon, back }, at.near);
      if (step.kind === "idle") { legs.push({ k: "idle", a: cur, b: cur + step.secs, at: at.name }); cur += step.secs; }
      else {
        const to = P[step.to] || P[f.home];
        const path = route(at, to), secs = Math.max(60, legSecs(path, v));
        legs.push({ k: "travel", a: cur, b: cur + secs, from: at.name, to: to.name, path, v });
        cur += secs;
        if (step.then === "dungeon") {
          const ds = B().dungeonSecs(f, String(sess.a), k);
          legs.push({ k: "dungeon", a: cur, b: cur + ds, at: to.name });
          cur += ds;
          back = at.name;
          at = { ...to, inDungeon: true };
        } else { at = to; back = null; }
      }
      k++;
    }
    const tl = { legs, sess };
    if (tlCache.size > 300) tlCache.clear();
    tlCache.set(key, tl);
    return tl;
  }

  // ------------------------------------------------------------ what they wear and what they can do
  const TIERS = [
    [1, { weapon: "iron_sword", chest: "hide_armor", feet: "hide_boots" }],
    [6, { weapon: "iron_war_axe", chest: "leather_armor", head: "leather_helmet", feet: "leather_boots", hands: "leather_bracers" }],
    [12, { weapon: "steel_sword", chest: "iron_armor", head: "iron_helmet", feet: "iron_boots", hands: "iron_gauntlets", shield: "iron_shield" }],
    [20, { weapon: "steel_battleaxe", chest: "steel_armor", head: "steel_helmet", feet: "steel_boots", hands: "steel_gauntlets" }],
    [28, { weapon: "dwarven_sword", chest: "dwarven_armor", head: "dwarven_helmet", feet: "dwarven_boots", hands: "dwarven_gauntlets", shield: "dwarven_shield" }],
    [36, { weapon: "elven_sword", chest: "ancient_nord_armor", head: "ancient_nord_helmet", feet: "ancient_nord_boots", hands: "ancient_nord_gauntlets" }],
    [45, { weapon: "stalhrim_sword", chest: "stalhrim_armor", head: "stalhrim_helmet", feet: "stalhrim_boots", hands: "stalhrim_gauntlets" }],
  ];
  function gear(f, lvl) {
    let eq = {};
    for (const [l, g] of TIERS) if (lvl >= l) eq = { ...g };
    if (f.mage) { eq.chest = lvl >= 30 ? "archmage_robes" : "mage_robes"; delete eq.head; delete eq.shield; eq.weapon = lvl >= 18 ? "staff_fireballs" : "staff_flames"; }
    else if (f.archer) { eq.weapon = lvl >= 28 ? "dwarven_bow" : lvl >= 14 ? "long_bow" : "hunting_bow"; delete eq.shield; }
    if (typeof D !== "undefined") for (const k of Object.keys(eq)) if (!D.ITEMS[eq[k]]) delete eq[k];
    return eq;
  }
  function stats(f, lvl) {
    const hp = Math.round(60 + lvl * 9 + (f.mage ? -10 : 10)), dmg = Math.round((6 + lvl * 1.05 + (f.arch === "griefer" ? 2 : 0)) * 10) / 10;
    return { hp, cur: hp, heal: Math.min(150, 30 + lvl * 3), dmg, red: Math.min(0.55, 0.08 + lvl * 0.011), sneak: Math.min(100, 15 + lvl * (f.arch === "griefer" ? 2 : 1)),
      gold: Math.round(80 + lvl * 120 * (f.arch === "trader" ? 2.2 : 1) * (0.5 + B().U(f.id, "gold", Math.floor(now() / DAY)))) };
  }
  const COATS = ["grey", "black", "chestnut", "bay"];

  function card(f, t = now()) {
    const sess = sessionAt(f, t);
    if (!sess) return null;
    const { legs } = timeline(f, sess);
    const leg = legs.find((l) => t >= l.a && t < l.b) || legs[legs.length - 1];
    if (!leg) return null;
    const lvl = B().level(f, t), P = places();
    const st = stats(f, lvl);
    const c = { id: f.id, name: f.name, race: f.race, level: lvl, sex: f.sx, clan: f.clan, fp: 1, updated: Math.round(t * 1000), safeUntil: 0,
      look: { r: f.race, id: f.id, eq: gear(f, lvl), gl: {}, ...(f.sx === "f" ? { sx: "f" } : {}) },
      ride: riding(f, t) ? B().pick(COATS, f.id, "coat") : null, ...st, bounty: f.arch === "griefer" ? 40 + lvl * 15 : 0, loc: null, dungeon: null, moving: false, path: null, t0: t, speed: 0 };
    if (leg.k === "travel") {
      const at = t >= leg.b ? P[leg.to] : null;
      if (at) Object.assign(c, { x: at.pos[0], y: at.pos[1], loc: at.town ? at.name : null });
      else Object.assign(c, { x: leg.path[0][0], y: leg.path[0][1], moving: true, path: leg.path, t0: leg.a, speed: leg.v, dest: leg.to, near: leg.from });
    } else {
      const p = P[leg.at] || P[f.home];
      Object.assign(c, { x: p.pos[0], y: p.pos[1], loc: p.name, dungeon: leg.k === "dungeon" ? p.name : null });
    }
    c.region = typeof WORLD !== "undefined" && WORLD.regionOf ? WORLD.regionOf([c.x, c.y]) : "skyrim";
    c.doing = leg.k;
    return c;
  }
  const posOf = (c, t = now()) => (!c.moving || !c.path ? [c.x, c.y] : Terrain.moveAlong(c.path, 0, c.path[0], Math.max(0, t - c.t0), (c.speed || 17) / 60).pos);

  // ------------------------------------------------------------ who is on right now
  const isReal = (o) => o && !o.fp && !(typeof o.id === "string" && B().isFake(o.id));
  const realOnline = (cards, t) => (cards || []).filter((o) => isReal(o) && (!o.updated || t * 1000 - o.updated < 20 * 60e3)).length;
  function online(t = now(), realCount = 0, keep = null) {
    const day = Math.floor(t / DAY), n = Math.max(0, target() - realCount);
    if (!n) return [];
    const on = B().roster().filter((f) => sessionAt(f, t)).sort((a, b) => B().U(a.id, "prio", day) - B().U(b.id, "prio", day));
    const chosen = on.slice(0, n);
    if (keep) { const k = on.find((f) => f.id === keep); if (k && !chosen.includes(k)) chosen.push(k); }   // the one riding with you stays
    return chosen.map((f) => ({ f, card: card(f, t) })).filter((x) => x.card);
  }

  // ------------------------------------------------------------ your companion / the outlaw in your face
  const comp = (S, t = now()) => (S && S.fpc && S.fpc.until > t ? S.fpc : null);
  function merge(realCards, S, t = now()) {
    const real = (realCards || []).filter((o) => !o.fp);
    const c = comp(S, t), list = online(t, realOnline(real, t), c?.id);
    const me = S ? (S.trip && S.trip.status === "travel" && typeof G !== "undefined" && G.posAfter ? G.posAfter(S, Math.max(0, t - S.trip.lastTick)) : [S.x, S.y]) : null;
    const cards = list.map(({ f, card: cd }) => {
      if (S && c && c.id === f.id) return { ...cd, x: me[0], y: me[1], moving: false, path: null, loc: S.location || null, dungeon: S.dungeon?.place || null, doing: "party", withYou: 1 };
      if (S && S.fpAmb && S.fpAmb.id === f.id && t - S.fpAmb.t < 600) return { ...cd, x: me[0], y: me[1], moving: false, path: null, loc: S.location || null };
      return cd;
    });
    return [...real, ...cards];
  }
  function allies(S, me, t = now()) {
    const c = comp(S, t); if (!c) return [];
    const f = B().byId(c.id), cd = f && card(f, t);
    if (!cd) return [];
    return [{ name: cd.name, dmg: Math.max(2, cd.dmg * 0.7), player: true, look: cd.look }];
  }
  function ladder(t = now()) {
    return B().roster().filter((f) => Math.floor(t / DAY) >= f.join).map((f) => {
      const lvl = B().level(f, t), days = Math.max(1, Math.floor(t / DAY) - f.join);
      return { id: f.id, name: f.name, race: f.race, level: lvl, fp: 1, gold: stats(f, lvl).gold * 3, dragons: Math.floor(lvl / 9 * B().U(f.id, "dr")), cleared: Math.floor(days * (f.arch === "speedrunner" ? 3 : 1.2) * B().U(f.id, "cl") + lvl / 3),
        kills: Math.floor(lvl * 14 * (0.5 + B().U(f.id, "k"))), arenaRating: 1000 + Math.round((B().U(f.id, "ar") - 0.4) * lvl * 12) };
    });
  }

  // ------------------------------------------------------------ talking, helping, trading, fighting
  const cardOf = (id, t = now()) => { const f = B().byId(id); return f ? card(f, t) : null; };
  const fname = (id) => B().byId(id)?.name || "?";
  function acts(S, o, near) {
    const f = B().byId(o.id); if (!f) return [];
    const t = now(), out = [], c = comp(S, t), m = M().get(S, o.id), owe = M().owed(S, o.id), arc = B().arc(f, t);
    if (c?.id === o.id) out.push({ label: T("Part ways"), sub: T("They go back to their own business"), data: { act: "fpleave", id: o.id } });
    else out.push({ label: T("Invite to travel with you"), sub: near ? T("They'll answer right away") : T("Get to the same place first"), off: !near || !!c, data: { act: "invite", id: o.id } });
    out.push({ label: T("Talk"), sub: T("Say hello"), off: !near, data: { act: "fptalk", id: o.id } });
    out.push({ label: T("Trade"), sub: near ? T("See what they buy and sell") : T("Get to the same place to trade"), off: !near, data: { act: "ltrade", id: o.id } });
    if (arc && near && !(m.c && m.c["arc:" + arc.id])) out.push({ label: arcLabel(arc.k), sub: T("They asked for help in chat"), data: { act: "fparc", id: o.id } });
    if (owe) out.push({ label: T("Demand your things back"), sub: near ? T("They won't give them up without a fight") : T("Find them first"), off: !near, data: { act: "fpreclaim", id: o.id } });
    if (typeof SOCIAL !== "undefined" && !SOCIAL.isFriend(S, o.id)) out.push({ label: T("Add as a friend"), sub: T("See where they are and send messages"), data: { act: "fadd", id: o.id } });
    return out;
  }
  const arcLabel = (k) => T({ troll: "Help with the troll", ring: "Help find the ring", escort: "Walk with them", wolves: "Help with the wolves", duel: "Accept the duel" }[k]);
  const HANDLES = new Set(["invite", "fadd", "ltrade", "pick", "attack", "fptalk", "fpleave", "fparc", "fpreclaim", "fpbuy", "fpsell", "fppay", "fpfight", "fptalkdown"]);
  const handles = (a) => HANDLES.has(a);
  const near = (S, cd, ctx) => !!cd && (cd.withYou || (cd.loc && cd.loc === S.location) || G.pxDist(ctx.me ? ctx.me() : [S.x, S.y], posOf(cd)) <= (typeof MP !== "undefined" ? MP.NEAR_PX : 26));

  function enemyOf(cd, k = 1) {
    const life = Math.round(Math.max(1, cd.cur || cd.hp) * k + (cd.heal || 0) * 0.5);
    return { name: cd.name, health: life, hp: life, damage: cd.dmg, tags: ["humanoid"], red: cd.red, level: cd.level, danger: "high", gold: [0, 0], text: "", look: cd.look || null, player: true };
  }
  /* a fight you start with them: real dice (it's your fight), but nobody dies; a loss knocks you down at a quarter health */
  const fightCall = (fn, done) => (typeof NOAUTO !== "undefined" ? NOAUTO.call(fn, done) : done(fn()));
  function brawl(S, e, allies, t = now()) {
    const f = new G.Fight(S, e, null, t);
    f.allies = allies || [];
    f.nonlethal = true; f.friendly = true;
    f.run({ t });
    const skills = f.apply(t);
    if (!f.won && typeof G.setHealth === "function") G.setHealth(S, Math.max(G.curHealth(S, t), G.maxHealth(S) * 0.25), t);
    return { f, skills };
  }
  function show(ctx, title, text, f, skills) {
    if (f && ctx.result) return ctx.result({ text: `${title}. ${text}`, fight: f, skills: skills || {} });
    if (ctx.message) ctx.message(title, text, !!(f && !f.won));
    else if (ctx.toast) ctx.toast(text);
  }
  function stealFrom(S, f, t) {   // what an outlaw takes: some gold, maybe one thing you carry but don't wear (never quest items)
    const gold = Math.min(S.gold || 0, Math.max(10, Math.round((S.gold || 0) * 0.2)), 300);
    S.gold = (S.gold || 0) - gold;
    const worn = new Set(Object.values(G.loadout(S).equipment || {}));
    const rows = (S.inv || []).filter((r) => !worn.has(r.id) && D.ITEMS[r.item] && !D.ITEMS[r.item].quest && (D.ITEMS[r.item].value || 0) >= 20 && !["tome", "map"].includes(D.ITEMS[r.item].slot))
      .sort((a, b) => (D.ITEMS[b.item].value || 0) - (D.ITEMS[a.item].value || 0));
    const items = [];
    if (rows.length && B().U(f.id, "takeitem", Math.floor(t / 600)) < 0.6) { const r = rows[0], q = r.qty > 1 ? Math.ceil(r.qty / 2) : 1; G.take(S, r.id, q); items.push({ item: r.item, qty: q }); }
    const text = `${gold} ${T("gold")}${items.length ? ", " + items.map((x) => `${D.ITEMS[x.item].name}${x.qty > 1 ? " ×" + x.qty : ""}`).join(", ") : ""}`;
    M().rob(S, f.id, { gold, items, text, t });
    return text;
  }

  /* their little shop: what they sell today and what they'd buy from you */
  const SELLS = { trader: ["mat_iron", "mat_steel", "mat_leather", "potion_health", "potion_stamina", "arrow_steel", "ing_blue_flower", "food_venison"], helper: ["potion_health", "potion_magicka", "arrow_iron", "food_cabbage"], roleplayer: ["food_venison", "ing_lavender", "potion_health"], default: ["potion_health", "arrow_iron", "mat_firewood"] };
  function offers(f, t) {
    const day = Math.floor(t / DAY), list = (SELLS[f.arch] || SELLS.default).filter((x) => typeof D !== "undefined" && D.ITEMS[x]);
    const mk = f.arch === "trader" ? 1.05 : f.arch === "griefer" ? 1.5 : 1.2;
    return list.filter((_, i) => B().U(f.id, "sell", day, i) < 0.75).slice(0, 5).map((item, i) => ({ i, item, qty: 1 + Math.floor(B().U(f.id, "sq", day, i) * 5), price: Math.max(1, Math.round((D.ITEMS[item].value || 1) * mk)) }));
  }
  const BUY_SLOTS = new Set(["material", "ingredient", "valuable", "trophy", "misc", "food", "ammo"]);
  function buyable(S) {
    const worn = new Set(Object.values(G.loadout(S).equipment || {}));
    return (S.inv || []).filter((r) => !worn.has(r.id) && D.ITEMS[r.item] && !D.ITEMS[r.item].quest && BUY_SLOTS.has(D.ITEMS[r.item].slot) && (D.ITEMS[r.item].value || 0) > 0).slice(0, 8);
  }
  const PURSE = 400;                     // what one traveller spends buying from you a day (keeps the economy sane)
  function purse(S, id, t) { const m = M().get(S, id), day = Math.floor(t / DAY); if (m.pd !== day) { m.pd = day; m.ps = 0; } return Math.max(0, PURSE - (m.ps || 0)); }
  function tradeHtml(S, f, t) {
    const off = offers(f, t), buy = buyable(S), left = purse(S, f.id, t), bought = (M().get(S, f.id).bt || {})[Math.floor(t / DAY)] || [];
    const nm = (x) => esc(D.ITEMS[x].name);
    return `<h2>${esc(T("Trade"))} · ${esc(f.name)}</h2>
      <h3>${esc(T("They sell"))}</h3><div class="list">${off.length ? off.map((o) => `<div class="item">${typeof ICONART !== "undefined" ? ICONART.item(o.item, 28) : ""}<div class="t">${nm(o.item)} ×${o.qty}<span>${o.price} ${esc(T("gold each"))}</span></div><button class="btn sm" data-act="fpbuy" data-id="${esc(f.id)}" data-k="${o.i}" ${bought.includes(o.i) || (S.gold || 0) < o.price * o.qty ? "disabled" : ""}>${esc(T("Buy all"))} (${o.price * o.qty})</button></div>`).join("") : `<p class="sub">${esc(T("Nothing for sale today."))}</p>`}</div>
      <h3 style="margin-top:10px">${esc(T("They'd buy"))} <span class="sub">(${left} ${esc(T("gold left today"))})</span></h3><div class="list">${buy.length ? buy.map((r) => { const p = Math.max(1, Math.floor((D.ITEMS[r.item].value || 1) * 0.85)); return `<div class="item">${typeof ICONART !== "undefined" ? ICONART.item(r.item, 28, r) : ""}<div class="t">${nm(r.item)}${r.qty > 1 ? " ×" + r.qty : ""}<span>${p} ${esc(T("gold each"))}</span></div><button class="btn sm" data-act="fpsell" data-id="${esc(f.id)}" data-k="${r.id}" ${p > left ? "disabled" : ""}>${esc(T("Sell one"))}</button></div>`; }).join("") : `<p class="sub">${esc(T("Nothing they want."))}</p>`}</div>
      <button class="btn" data-act="close" style="width:100%;margin-top:10px">${esc(T("Done"))}</button>`;
  }

  function say(f, kind, v = {}) {
    const L = (FAKECHAT.LINES[lang()] || FAKECHAT.LINES.en)[kind] || ["…"];
    const s = B().pick(L, f.id, kind, Math.floor(now() / 60));
    return s.replace(/\{(\w+)\}/g, (_, k) => v[k] || "");
  }

  function act(S, a, id, ctx = {}) {
    const f = B().byId(id); if (!f) return false;
    const t = now(), cd = card(f, t) || (comp(S, t)?.id === id ? { ...cardOf(id), withYou: 1 } : null);
    if (!cd && a !== "fadd") { ctx.toast && ctx.toast(T("They're gone.")); return true; }
    const isNear = near(S, cd, ctx), rel = M().rel(S, id), done = () => { ctx.persist && ctx.persist(); ctx.render && ctx.render(); };
    M().note(S, id, "met", { t });
    switch (a) {
      case "fptalk": {
        M().note(S, id, "chat", { t });
        const g = B().goal(f, t), lbl = M().label(S, id);
        const lineK = lbl === "friend" ? "hi" : lbl === "rival" || lbl === "grudge" ? "named" : "hi";
        const goalLine = fill1((FAKECHAT.LINES[lang()] || FAKECHAT.LINES.en).goal[g.k], { where: g.where, have: g.have, need: g.need });
        show(ctx, f.name, `“${say(f, lineK, { who: (S.name || "").split(" ")[0] })}” ${lbl === "grudge" ? T("They grin and pat the pouch on their belt.") : `“${goalLine}”`}`);
        done(); return true;
      }
      case "invite": {
        if (!isNear) { ctx.toast && ctx.toast(T("Get to the same place first.")); return true; }
        const yes = B().decide("invite", f, rel, { t, key: S.id, busy: cd.dungeon && cd.dungeon !== S.dungeon?.place, myLevel: S.level, theirLevel: cd.level });
        if (!yes) { show(ctx, f.name, `“${lang() === "pl" ? "może później, teraz nie mogę" : "maybe later, busy rn"}” ${T("They're busy with their own plans.")}`); done(); return true; }
        const mins = 30 + Math.floor(B().U(f.id, "stay", S.id, Math.floor(t / 600)) * 60);
        S.fpc = { id, since: t, until: t + mins * 60 };
        M().note(S, id, "partied", { t });
        show(ctx, f.name, `“${say(f, "yes", { place: S.location || cd.loc || f.home })}” ${f.name} ${T("travels with you for a while and fights beside you.")}`);
        done(); return true;
      }
      case "fpleave": { delete S.fpc; ctx.toast && ctx.toast(`${f.name}: “${say(f, "thanks")}”`); done(); return true; }
      case "fadd": {
        if (typeof SOCIAL !== "undefined" && SOCIAL.add) { const m = SOCIAL.add(S, { id, name: f.name }); ctx.toast && ctx.toast(m); }
        M().note(S, id, "friend", { t }); done(); return true;
      }
      case "ltrade": {
        if (!isNear) { ctx.toast && ctx.toast(T("Get to the same place to trade.")); return true; }
        if (!B().decide("trade", f, rel, { t, key: S.id })) { show(ctx, f.name, T("They don't want to trade with you right now.")); return true; }
        ctx.modal && ctx.modal(tradeHtml(S, f, t)); return true;
      }
      case "fpbuy": {
        const o = offers(f, t).find((x) => String(x.i) === String(ctx.k)); if (!o) return true;
        const cost = o.price * o.qty; if ((S.gold || 0) < cost) { ctx.toast && ctx.toast(T("Not enough gold.")); return true; }
        const m = M().get(S, id), day = Math.floor(t / DAY); m.bt = { [day]: [...((m.bt || {})[day] || []), o.i] };
        S.gold -= cost; G.give(S, o.item, o.qty); M().note(S, id, "traded", { t });
        ctx.toast && ctx.toast(`${T("Bought")} ${D.ITEMS[o.item].name} ×${o.qty} (−${cost})`); done(); ctx.modal && ctx.modal(tradeHtml(S, f, t)); return true;
      }
      case "fpsell": {
        const r = G.invRow(S, +ctx.k); if (!r) return true;
        const p = Math.max(1, Math.floor((D.ITEMS[r.item].value || 1) * 0.85));
        if (p > purse(S, id, t)) { ctx.toast && ctx.toast(T("They can't afford more today.")); return true; }
        const m = M().get(S, id); m.ps = (m.ps || 0) + p; G.take(S, r.id, 1); S.gold = (S.gold || 0) + p; M().note(S, id, "traded", { t });
        ctx.toast && ctx.toast(`${T("Sold")} ${D.ITEMS[r.item].name} (+${p})`); done(); ctx.modal && ctx.modal(tradeHtml(S, f, t)); return true;
      }
      case "pick": {
        if (!isNear) return true;
        const mine = G.skill ? G.skill(S, "Pickpocket") : 20, odds = Math.max(0.1, Math.min(0.85, 0.35 + (mine - cd.sneak) / 150));
        const roll = B().U(f.id, "pick", S.id, Math.floor(t / 300));
        if (roll < odds) { const g = Math.max(5, Math.round(cd.gold * 0.05)); S.gold = (S.gold || 0) + g; M().note(S, id, "pickpocket", { t }); show(ctx, T("Got it"), `${T("You lift")} ${g} ${T("gold from")} ${f.name}. ${T("They didn't notice… yet.")}`); }
        else { M().note(S, id, "caught", { t }); show(ctx, T("Caught!"), `${f.name}: “${lang() === "pl" ? "ej! łapy precz!" : "hey! hands off!"}”`, null); }
        done(); return true;
      }
      case "attack": case "fpreclaim": case "fpfight": {
        if (!isNear && a !== "fpfight") { ctx.toast && ctx.toast(T("Get to the same place first.")); return true; }
        fightCall(() => brawl(S, enemyOf(cd), ctx.allies ? ctx.allies() : [], t), ({ f: fi, skills }) => {   // [nc-final] the turn-by-turn screen, your moves (noautoplay.js)
          const owe = M().owed(S, id);
          if (fi.won) {
            let text;
            if (owe) { const o = M().settle(S, id); S.gold = (S.gold || 0) + (o.gold || 0); for (const x of o.items || []) G.give(S, x.item, x.qty); text = `${f.name} ${T("gives up and hands back what they took")}: ${o.gold || 0} ${T("gold")}${(o.items || []).length ? ", " + o.items.map((x) => D.ITEMS[x.item]?.name).join(", ") : ""}.`; }
            else { const g = Math.min(cd.gold, 50 + cd.level * 6); S.gold = (S.gold || 0) + g; M().note(S, id, a === "fpfight" ? "youBeat" : "youRobbed", { t }); text = `${f.name} ${T("is knocked down and drops")} ${g} ${T("gold")}.`;
              if (a === "attack" && typeof TOWNS !== "undefined" && S.location && TOWNS.isTown(S.location)) { TOWNS.addBounty(S, G.holdAt([S.x, S.y]), "assault"); text += ` ${T("The guards saw it.")}`; } }
            show(ctx, T("You win"), text, fi, skills);
          } else {
            M().note(S, id, "beatYou", { t });
            const took = f.arch === "griefer" || a === "attack" ? stealFrom(S, f, t) : null;
            show(ctx, T("Knocked down"), `${f.name} ${T("knocks you flat")}${took ? `${T(" and takes")} ${took}. ${T("You can win it back: find them on the map.")}` : `. “${say(f, "generic")}”`}`, fi, skills);
          }
          delete S.fpAmb;
          done();
        });
        return true;
      }
      case "fppay": {
        const toll = Math.min(S.gold || 0, Math.max(5, Math.round((S.gold || 0) * 0.08)), 150);
        S.gold -= toll; M().note(S, id, "spared", { t }); delete S.fpAmb; ctx.close && ctx.close();
        show(ctx, f.name, `${T("You pay")} ${toll} ${T("gold")}. “${lang() === "pl" ? "mądry wybór. miłej drogi" : "smart. have a nice trip"}”`); done(); return true;
      }
      case "fptalkdown": {
        const ok = B().decide("talkdown", f, rel, { t, key: S.id, speech: G.skill ? G.skill(S, "Speech") : 20 });
        if (ok) { M().note(S, id, "spared", { t }); delete S.fpAmb; ctx.close && ctx.close(); show(ctx, f.name, lang() === "pl" ? "“dobra, dobra. dziś masz szczęście”. Odchodzi." : "“fine, fine. lucky day for you.” They walk off."); done(); return true; }
        ctx.close && ctx.close(); return act(S, "fpfight", id, ctx);
      }
      case "fparc": {
        const arc = B().arc(f, t); if (!arc) return true;
        const m = M().get(S, id); m.c["arc:" + arc.id] = 1;
        const lvl = Math.max(S.level || 1, cd.level);
        const foe = { troll: ["Troll", 1.1], wolves: ["Wolf pack", 0.8], escort: ["Bandit", 0.9], ring: ["Skeever nest", 0.5], duel: [null, 1] }[arc.k];
        if (arc.k === "duel") return act(S, "fpfight", id, ctx);
        const life = Math.round((60 + lvl * 9) * foe[1]), e = { name: foe[0], health: life, hp: life, damage: (5 + lvl * 0.9) * foe[1], tags: arc.k === "wolves" ? ["animal"] : ["humanoid"], level: lvl, danger: "medium", gold: [0, 0], text: "" };
        fightCall(() => brawl(S, e, [{ name: f.name, dmg: Math.max(2, cd.dmg * 0.7), player: true, look: cd.look }], t), ({ f: fi, skills }) => {   // [nc-final] the turn-by-turn screen, your moves (noautoplay.js)
          if (fi.won && arc.betray) { const took = stealFrom(S, f, t); M().note(S, id, "betrayed", { t }); show(ctx, T("Betrayed"), `${f.name} ${T("waits until you're catching your breath, then grabs")} ${took} ${T("and runs. You can win it back: find them on the map.")}`, fi, skills); }
          else if (fi.won) { const g = 40 + lvl * 5; S.gold = (S.gold || 0) + g; G.give(S, "potion_health", 1); M().note(S, id, "helped", { t }); show(ctx, T("Thanks!"), `${f.name}: “${say(f, "thanks")}” ${T("They give you")} ${g} ${T("gold and a Potion of Healing.")}`, fi, skills); }
          else { M().note(S, id, "helped", { t }); show(ctx, T("Not this time"), `${T("You both get knocked about.")} ${f.name}: “${say(f, "generic")}”`, fi, skills); }
          done();
        });
        return true;
      }
    }
    return false;
  }
  const fill1 = (tpl, v) => String(tpl || "").replace(/\{(\w+)\}/g, (_, k) => (k === "where" && lang() === "pl" && typeof I18N !== "undefined" && I18N.name ? I18N.name("place", v[k], v[k]) : v[k] != null ? String(v[k]) : ""));

  /* every ~20 s from ui.js: the companion leaving, and outlaws on the road */
  const AMB_SLOT = 480;
  function ambushCheck(S, t = now()) {
    if (!S || !S.trip || S.trip.status !== "travel" || S.trip.boat || S.trip.carriage || S.dungeon || (S.level || 1) < 4 || comp(S, t)) return null;
    if (typeof INTRO !== "undefined" && INTRO.active && INTRO.active(S)) return null;
    const slot = Math.floor(t / AMB_SLOT);
    if ((S.fpAmbSlot || 0) >= slot) return null;
    S.fpAmbSlot = slot;
    if (B().U(S.id || S.name, "amb", slot) > 0.05) return null;
    const outlaws = online(t, 0).filter((x) => x.f.arch === "griefer" && x.card.level >= (S.level || 1) - 6);
    if (!outlaws.length) return null;
    const pick = outlaws[Math.floor(B().U(S.id, "ambwho", slot) * outlaws.length)];
    if (M().rel(S, pick.f.id) >= 30 && B().decide("mercy", pick.f, M().rel(S, pick.f.id), { t, key: S.id })) return null;
    S.fpAmb = { id: pick.f.id, t };
    return pick;
  }
  function ambushHtml(S, x) {
    const pl = lang() === "pl", f = x.f, cd = x.card;
    const toll = Math.min(S.gold || 0, Math.max(5, Math.round((S.gold || 0) * 0.08)), 150);
    return `<p class="sub danger-high" style="margin:0">${esc(T("On the road"))}</p>${typeof AVATAR !== "undefined" ? AVATAR.portrait(cd, 64) : typeof HEROART !== "undefined" ? HEROART.portrait(cd, 56) : ""}
      <h2>${esc(f.name)}${f.clan ? ` [${esc(f.clan)}]` : ""}</h2><p>${pl ? "Poziom" : "Level"} ${cd.level}. ${pl ? "Wychodzi zza drzew z bronią w ręku: „złoto albo lanie, wybieraj”." : "Steps out from the trees, weapon out: “your gold or a beating, your call.”"}</p>
      <div class="list"><button class="btn" data-act="fppay" data-id="${esc(f.id)}">${pl ? `Zapłać ${toll} złota` : `Pay ${toll} gold`}</button>
      <button class="btn" data-act="fptalkdown" data-id="${esc(f.id)}">${esc(T("Talk your way out"))}</button>
      <button class="btn danger" data-act="fpfight" data-id="${esc(f.id)}">${esc(T("Fight"))}</button></div>
      <p class="sub" style="margin-top:8px">${esc(T("Nobody dies here. Lose and they take some gold or a thing you carry; you can win it back later."))}</p>`;
  }
  function tick(S, ctx = {}) {
    const t = now();
    if (S && S.fpc && S.fpc.until <= t) {
      const f = B().byId(S.fpc.id); delete S.fpc;
      if (f && ctx.toast) ctx.toast(`${f.name} ${T("heads off on their own way.")} “${say(f, "thanks")}”`);
      ctx.persist && ctx.persist();
    }
    const amb = ambushCheck(S, t);
    if (amb && ctx.modal) { ctx.persist && ctx.persist(); ctx.modal(ambushHtml(S, amb), "enc"); }
  }

  /* Journal: things an outlaw took from you, to win back */
  if (typeof NPCTASKS !== "undefined" && NPCTASKS.register) NPCTASKS.register("fpowed", (S) => (typeof FAKEMEM === "undefined" ? [] : FAKEMEM.all(S).filter(([, m]) => m.owe).map(([id, m]) => {
    const f = B().byId(id); if (!f) return null;
    const cd = card(f), where = cd ? (cd.loc || cd.dest || cd.near) : null;
    return { key: "fpowed:" + id, title: T("Win back what was taken"), giver: f.name, from: where || f.home,
      objective: `${T("Find")} ${f.name} ${T("and make them give back")} ${m.owe.gold || 0} ${T("gold")}${(m.owe.items || []).length ? " + " + m.owe.items.map((x) => D.ITEMS[x.item]?.name).join(", ") : ""}.`,
      text: cd ? T("They're online now. Tap them on the map.") : T("They're not around right now. They usually show up in the evening."),
      prog: null, due: null, reward: T("Your things"), place: where && WORLD.places[where] ? where : null, tab: "misc", cat: T("Travellers"), abandon: (s) => { delete FAKEMEM.get(s, id).owe; return T("You let it go."); } };
  }).filter(Boolean)));

  const isFake = (id) => B().isFake(id);
  return { merge, online, card, posOf, cardOf, isFake, acts, act, handles, allies, ladder, tick, ambushCheck, ambushHtml, offers, purse, buyable, stealFrom, timeline, sessionAt, realOnline, target, places, comp, DEFAULT_TARGET };
})();
if (typeof module !== "undefined") module.exports = FAKEPLAY;
