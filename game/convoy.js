/* convoy.js: trade runs together, every hero with a job on the wagons (survey round 5, wish 5). [OURS]
   In a town the party leader picks one of today's three trade routes (Social → Together → Trade runs): goods that are
   cheap here and wanted there. Everyone in the party standing in town takes a role and loads crates with their own gold:
     Driver   (Athletics, Light Armor)  fewer bad stretches on the road, and with a good driver everyone loads 3 more
     Scout    (Sneak, Archery)          sees ambushes coming and leads the wagons around them
     Guard    (weapons, Blocking)       raiders who still come are weaker, and lose you half as much if they win
     Trader   (Speechcraft, Mercantile) sells the whole cargo dearer at the other end (the best trader counts)
   The leader rolls out; the road is worked out from the run's seed (the same on every phone) once the wagons leave:
   quiet stretches, ambushes avoided, or raiders. Travel to the other town together. There the leader unloads: if raiders
   came, the party fights them first (a normal fight; members nearby fight beside the leader). Win and nothing is lost;
   fall back and part of the cargo is gone. Then everyone sells their own crates (their own gold, their own key).
   It's trade, not a gift: profits come from the price difference (longer routes pay more), and a lost fight loses
   crates. Two runs a day pay a full profit; more runs still work but the towns' prices are worn down (half the margin).
   Records: collection "together", kind "convoy". Perk: Caravan Master (Mercantile: your crates sell 10% dearer and you
   load 4 more). */
const CONVOY = (() => {
  const TG = () => TOGETHER;
  const DAY = 86400, LIVE = 4 * 3600, BASE_CRATES = 8, RUNS_DAY = 2, LEG = 220;
  const nowS = () => (typeof G !== "undefined" && G.now ? G.now() : Date.now() / 1000);
  const T = (en, v) => (typeof I18N !== "undefined" && I18N.t ? I18N.t(en, v) : v ? en.replace(/\{(\w+)(:lc)?\}/g, (m, k, lc) => (k in v ? (lc ? String(v[k]).toLowerCase() : String(v[k] ?? "")) : m)) : en);
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ic = (n) => (typeof GI !== "undefined" && GI.ch ? GI.ch(n) : "");
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const pfx = (s, k) => { try { return typeof PFX !== "undefined" && s && s.perks ? PFX.num(s, k) || 0 : 0; } catch { return 0; } };
  function hash(str) { let h = 2166136261; str = String(str); for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = (typeof seed === "number" ? seed : hash(seed)) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const dayOf = (t) => Math.floor(t / DAY);

  const ROLES = {
    driver: { name: "Driver", icon: "horse", skills: ["Athletics", "Light Armor"], text: "Fewer bad stretches; a good driver lets everyone load 3 more crates." },
    scout: { name: "Scout", icon: "eye", skills: ["Sneak", "Archery"], text: "Sees ambushes coming and leads the wagons around them." },
    guard: { name: "Guard", icon: "shield", skills: ["One-Handed", "Two-Handed", "Blocking", "Spear"], text: "Raiders are weaker and take half as much if they win." },
    trader: { name: "Trader", icon: "scales", skills: ["Speechcraft", "Mercantile"], text: "Sells the whole cargo dearer at the other end." },
  };
  const ROLE_IDS = Object.keys(ROLES);
  function fitness(s, role) {
    const R = ROLES[role]; if (!R || !s || !s.skills) return 0.3;
    const best = Math.max(0, ...R.skills.map((k) => (s.skills[k] ? s.skills[k].lvl : 0)));
    return Math.round(clamp(0.3 + 0.7 * (best - 15) / 85, 0.3, 1) * 100) / 100;
  }
  const GOODS = [
    { id: "saltfish", name: "Salted fish", buy: 18 }, { id: "mead", name: "Casks of mead", buy: 30 }, { id: "iron", name: "Iron bars", buy: 26 },
    { id: "furs", name: "Bundled furs", buy: 40 }, { id: "grain", name: "Sacks of grain", buy: 14 }, { id: "herbs", name: "Dried herbs", buy: 22 },
    { id: "silver", name: "Silverwork", buy: 60 }, { id: "salt", name: "Rock salt", buy: 16 },
  ];
  const towns = () => { try { return Object.keys(WORLD.places).filter((n) => ["city", "town"].includes(WORLD.places[n][2]) && !(WORLD.isSol && WORLD.isSol(WORLD.places[n]))); } catch { return []; } };   // no island towns: wagons don't sail
  const dist = (a, b) => { try { return G.pxDist(WORLD.places[a], WORLD.places[b]); } catch { return 300; } };
  const margin = (d) => 1.12 + 0.5 * clamp(d / 800, 0, 1);
  /* today's three routes out of a town (the same on every phone) */
  function routes(from, t = nowS()) {
    const r = rng(`cv|${from}|${dayOf(t)}`), list = towns().filter((n) => n !== from && dist(from, n) >= 150), out = [];
    const used = new Set();
    for (let i = 0; i < 12 && out.length < 3 && list.length; i++) {
      const to = list[Math.floor(r() * list.length)]; if (used.has(to)) continue; used.add(to);
      const g = GOODS[Math.floor(r() * GOODS.length)], d = dist(from, to);
      out.push({ key: `${g.id}>${to}`, from, to, goods: g.id, buy: g.buy, sell: Math.round(g.buy * margin(d)), d: Math.round(d), legs: Math.max(1, Math.ceil(d / LEG)) });
    }
    return out;
  }
  const goodsName = (id) => (GOODS.find((g) => g.id === id) || { name: id }).name;

  // ---------------------------------------------------------------- the run (pure)
  const live = (d, t = nowS()) => !!d && d.kind === "convoy" && t - (d.t || 0) < LIVE + DAY;
  const isMember = (d, uid) => !!d && (d.members || []).some((m) => m.id === uid);
  const best = (d, role) => Math.max(0, ...Object.values(d.roles || {}).filter((v) => v && v.r === role).map((v) => +v.f || 0));
  const capFor = (d, s) => BASE_CRATES + (best(d, "driver") >= 0.6 ? 3 : 0) + (pfx(s, "cvx") ? 4 : 0);
  const crates = (d) => Object.values(d.by || {}).reduce((a, v) => a + (+v || 0), 0);
  function start(S, party, route, t = nowS(), list = TG().all("convoy")) {
    const mem = (party && party.members) || [];
    if (mem.length < 2) return { err: T("A trade run needs a party of 2 or more.") };
    if (party.leader && party.leader !== S.id) return { err: T("{name} leads your party: they pick the route.", { name: party.leaderName || T("Your leader") }) };
    if (!route || S.location !== route.from) return { err: T("Trade runs leave from the town you're in.") };
    if (mem.some((m) => list.some((d) => live(d, t) && ["loading", "rolling", "arrived"].includes(d.state) && isMember(d, m.id)))) return { err: T("Your party already has a trade run going.") };
    const id = `cv-${String(S.id).slice(-6)}-${Math.floor(t)}`;
    return { id, doc: { kind: "convoy", ...route, leader: S.id, leaderName: S.name, members: mem.slice(0, 8).map((m) => ({ id: m.id, name: m.name })), lvl: S.level || 1,
      state: "loading", t: Math.floor(t), roles: { [S.id]: { r: "guard", f: fitness(S, "guard") } }, by: {}, claims: {} } };
  }
  /* the road, from the run's seed: one roll per stretch */
  function road(d) {
    const r = rng(`${d.id}|road`), drv = best(d, "driver"), sc = best(d, "scout"), out = [];
    for (let i = 0; i < (d.legs || 1); i++) {
      const bad = r() < 0.38 * (1 - 0.45 * drv);
      if (!bad) { out.push("quiet"); continue; }
      out.push(r() < 0.55 * sc ? "avoided" : "ambush");
    }
    return out;
  }
  const rollDoc = (d, S) => (d && d.state === "loading" && d.leader === S.id && crates(d) > 0 ? { ...d, state: "rolling", road: road(d), left: Math.floor(nowS()) } : null);
  /* raiders for the ambushes left: one fight, tougher with more of them, more cargo and more heroes */
  function raiders(d, n) {
    const amb = (d.road || []).filter((x) => x === "ambush").length; if (!amb) return null;
    const g = best(d, "guard"), lvl = d.lvl || 10, heroes = Math.max(1, n);
    const base = { name: T("Wagon raiders"), level: lvl, health: Math.round((120 + 50 * (amb - 1) + 2 * crates(d)) * (1 - 0.3 * g)), damage: Math.round((11 + 2 * (amb - 1)) * (1 - 0.15 * g) * 10) / 10, tags: ["humanoid", "bandit"], danger: "medium", gold: [0, 0], text: "" };
    const e = typeof G !== "undefined" && G.scaleEnemy ? G.scaleEnemy(base, lvl) : { ...base, hp: base.health };
    e.health = e.hp = Math.round(e.health * (1 + 0.5 * (heroes - 1))); e.convoy = d.id; e.noGroup = true;
    return e;
  }
  /* the cargo lost: none if the raiders were beaten (or never came) */
  const lossOf = (d, won) => ((d.road || []).includes("ambush") && !won ? Math.round(40 * (1 - 0.5 * best(d, "guard"))) / 100 : 0);
  const sellDoc = (d, won) => (d && d.state === "rolling" ? { ...d, state: "sold", won: !!won, loss: lossOf(d, won), end: Math.floor(nowS()) } : null);
  /* my sale */
  function sale(d, uid, s) {
    const n = +(d.by || {})[uid] || 0; if (!n) return { gold: 0, n: 0 };
    const tr = best(d, "trader"), kept = Math.round(n * (1 - (d.loss || 0)));
    const price = d.sell * (1 + 0.25 * tr) * (1 + (s && pfx(s, "cvx") ? 0.1 : 0));
    return { gold: Math.round(kept * price), n, kept };
  }
  function sv(s, t) { const w = s.convoy = s.convoy || {}; if (w.d !== dayOf(t)) { w.d = dayOf(t); w.n = 0; } w.got = w.got || {}; return w; }
  function give(S, d, t = nowS()) {
    const w = sv(S, t); if (w.got[d.id]) return null;
    w.got[d.id] = Math.floor(t); for (const k of Object.keys(w.got)) if (t - w.got[k] > 2 * DAY) delete w.got[k];
    const n = +(d.by || {})[S.id] || 0, paid = n * d.buy;
    if (d.state === "off") { S.gold = (S.gold || 0) + paid; return { text: T("The run was called off: you sell your {n} crates back for {g} gold.", { n, g: paid }), gold: paid }; }
    let { gold, kept } = sale(d, S.id, S);
    const worn = w.n >= RUNS_DAY; if (!worn) w.n++;
    if (worn) gold = Math.round(paid + (gold - paid) / 2);   // the third run of the day: prices are worn down
    S.gold = (S.gold || 0) + gold;
    const role = (d.roles || {})[S.id], skill = role ? ROLES[role.r].skills[0] : "Speechcraft", ups = typeof G !== "undefined" && G.useSkill ? G.useSkill(S, skill, 30) || [] : [];
    S.stats = { ...(S.stats || {}), convoys: ((S.stats || {}).convoys || 0) + 1 };
    return { text: T("{to}: you sell {k} of your {n} crates for {g} gold (you paid {p}).", { to: d.to, k: kept, n, g: gold, p: paid }) + (worn ? " " + T("(Your third run today: the towns' prices are worn down.)") : ""), gold, ups };
  }

  // ---------------------------------------------------------------- journal
  if (typeof NPCTASKS !== "undefined") NPCTASKS.register("convoy", (S) => {
    const d = TG().all("convoy").filter((x) => live(x) && isMember(x, S.id) && ["loading", "rolling"].includes(x.state)).sort((a, b) => b.t - a.t)[0];
    if (!d) return [];
    return [{ key: `cv:${d.id}`, title: T("Trade run: {goods} to {to}", { goods: T(goodsName(d.goods)), to: d.to }), giver: d.leaderName, from: d.from,
      objective: d.state === "loading" ? T("Take a role and load your crates in {from}.", { from: d.from }) : T("Travel with the wagons to {to}, then {name} unloads.", { to: d.to, name: d.leaderName }),
      text: T("Bought cheap in {from}, wanted in {to}.", { from: d.from, to: d.to }), prog: { have: d.state === "rolling" ? 1 : 0, need: 2 }, reward: T("{n} gold a crate in {to}", { n: d.sell, to: d.to }),
      place: d.state === "loading" ? d.from : d.to, tab: "active", cat: "Jobs", kind: "jobs" }];
  });

  // ---------------------------------------------------------------- screens
  const ROAD = { quiet: "A quiet stretch.", avoided: "Raiders ahead: the scout leads you around them.", ambush: "Raiders on the road!" };
  function runHTML(S, d) {
    const lead = d.leader === S.id, me = (d.roles || {})[S.id], mine = +(d.by || {})[S.id] || 0, cap = capFor(d, S), t = nowS();
    let h = `<div class="wb-card"><div class="wb-pic"><img src="exp-caravan.webp" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><div class="wb-cap"><b>${ic("caravan")} ${esc(T(goodsName(d.goods)))}</b><span>${esc(d.from)} → ${esc(d.to)} · ${T("{n} stretches of road", { n: d.legs })}</span></div></div><div class="tv-in">`;
    h += `<p class="sub">${T("Buy at {b} gold a crate, sell at {s} in {to} (a good trader sells dearer). {n} crates on the wagons.", { b: d.buy, s: d.sell, to: esc(d.to), n: crates(d) })}</p>`;
    h += `<div class="wb-here">${(d.members || []).map((m) => { const v = (d.roles || {})[m.id]; return `<span class="wb-who${m.id === S.id ? " me" : ""}">${esc(m.name)}${v ? ` · ${ic(ROLES[v.r].icon)} ${esc(T(ROLES[v.r].name))}` : ""} · ${+(d.by || {})[m.id] || 0}</span>`; }).join("")}</div>`;
    if (d.state === "loading") {
      h += `<h4>${T("Your job on the wagons")}</h4><div class="wb-roles">${ROLE_IDS.map((r) => `<button class="wb-role${me && me.r === r ? " on" : ""}" data-tg="cvrole" data-id="${r}">${ic(ROLES[r].icon)}<b>${esc(T(ROLES[r].name))}</b><span>${Math.round(fitness(S, r) * 100)}%</span></button>`).join("")}</div>`;
      h += me ? `<p class="sub">${esc(T(ROLES[me.r].text))}</p>` : "";
      h += `<div class="tv-btns"><button class="btn" data-tg="cvload" data-n="1"${mine < cap && S.location === d.from && (S.gold || 0) >= d.buy ? "" : " disabled"}>${T("Load a crate ({g} gold)", { g: d.buy })}</button><button class="btn" data-tg="cvload" data-n="${cap - mine}"${mine < cap && S.location === d.from && (S.gold || 0) >= d.buy * (cap - mine) ? "" : " disabled"}>${T("Fill up ({n})", { n: cap - mine })}</button></div><p class="sub">${T("Your crates: {n} of {m}.", { n: mine, m: cap })}</p>`;
      if (lead) h += `<button class="btn pri wb-go" data-tg="cvroll"${crates(d) ? "" : " disabled"}>${ic("caravan")} ${T("Roll out!")}</button><button class="btn sm danger" data-tg="cvoff">${T("Call it off")}</button>`;
    } else if (d.state === "rolling") {
      h += `<div class="cv-road">${(d.road || []).map((x) => `<div class="cv-leg ${x}">${x === "ambush" ? ic("swords") : x === "avoided" ? ic("eye") : ic("road")} ${esc(T(ROAD[x]))}</div>`).join("")}</div>`;
      h += lead ? (S.location === d.to ? `<button class="btn pri wb-go" data-tg="cvsell">${(d.road || []).includes("ambush") ? ic("swords") + " " + T("Drive off the raiders, then unload") : T("Unload and sell")}</button>` : `<p class="sub">${T("Travel to {to} with the wagons. Your party follows you.", { to: esc(d.to) })}</p>`)
        : `<p class="sub">${T("Stay with {name}: the wagons are bound for {to}.", { name: esc(d.leaderName), to: esc(d.to) })}</p>`;
    } else if (d.state === "sold" || d.state === "off") {
      h += d.state === "sold" ? `<p>${d.loss ? T("The raiders got away with {n}% of the cargo.", { n: Math.round(d.loss * 100) }) : T("Every crate arrived.")}</p>` : `<p>${T("The run was called off.")}</p>`;
      if (mine && !(d.claims || {})[S.id]) h += `<button class="btn pri" data-tg="cvclaim">${ic("gold")} ${d.state === "sold" ? T("Sell my crates ({n})", { n: sale(d, S.id, S).gold }) : T("Sell my crates back")}</button>`;
      else if (mine) h += `<p class="sub">${T("You sold your crates.")}</p>`;
    }
    return h + `</div></div>`;
  }
  function mine(S, t = nowS()) { return TG().all("convoy").filter((d) => live(d, t) && isMember(d, S.id) && (d.state !== "sold" && d.state !== "off" || ((d.by || {})[S.id] && !(d.claims || {})[S.id]))).sort((a, b) => b.t - a.t)[0] || null; }
  function html(S) {
    const d = mine(S); if (d) return runHTML(S, d);
    const p = TG().party(), lead = TG().isLeader(S, p), inP = TG().inParty(p), town = S.location && towns().includes(S.location) ? S.location : null;
    let h = `<h3>${ic("caravan")} ${T("Trade runs")}</h3><p class="sub">${T("Buy goods cheap here, haul them together, sell them dear. Everyone takes a job: Driver, Scout, Guard or Trader.")}</p>`;
    if (!town) return h + `<p class="sub">${T("Trade runs leave from towns.")}</p>`;
    h += routes(town).map((r) => `<div class="wb-offer"><img src="road-roadside-caravan.webp" alt="" loading="lazy"><div class="t"><b>${esc(T(goodsName(r.goods)))} → ${esc(r.to)}</b><span>${T("buy {b}, sell {s} a crate", { b: r.buy, s: r.sell })} · ${T("{n} stretches of road", { n: r.legs })}</span></div>${inP && lead ? `<button class="btn sm pri" data-tg="cvstart" data-id="${esc(r.key)}">${T("Lead it")}</button>` : ""}</div>`).join("");
    if (!inP) h += `<p class="sub">${T("Form a party in Social → Party to run the wagons.")}</p>`;
    else if (!lead) h += `<p class="sub">${T("Your party leader picks the route.")}</p>`;
    return h;
  }
  async function click(a, el, S) {
    const t = nowS(), p = TG().party();
    if (a === "cvstart") { const r0 = routes(S.location).find((r) => r.key === el.dataset.id); const r = start(S, p, r0, t); if (r.err) return r.err; await TG().put(r.id, r.doc); return T("The wagons are yours. Everyone: take a job and load your crates."); }
    const d = mine(S); if (!d) return "";
    if (a === "cvrole") { const role = el.dataset.id; if (!ROLES[role]) return ""; return TG().change(d.id, (x) => (x.state === "loading" ? { ...x, roles: { ...(x.roles || {}), [S.id]: { r: role, f: fitness(S, role) } } } : x)); }
    if (a === "cvload") {
      const cap = capFor(d, S), have = +(d.by || {})[S.id] || 0, n = clamp(Math.floor(+el.dataset.n || 1), 1, cap - have);
      if (d.state !== "loading" || n <= 0) return ""; if (S.location !== d.from) return T("The wagons are in {place}.", { place: d.from });
      if ((S.gold || 0) < n * d.buy) return T("You need {g} gold for that.", { g: n * d.buy });
      const err = await TG().change(d.id, (x) => (x.state === "loading" ? { ...x, by: { ...(x.by || {}), [S.id]: have + n } } : T("The wagons have left.")));
      if (err) return err; S.gold -= n * d.buy; return T("{n} crates loaded.", { n });
    }
    if (a === "cvroll") { const err = await TG().change(d.id, (x) => rollDoc(x, S) || T("Load some crates first.")); if (err) return err; const r = TG().get(d.id).road || []; return T("The wagons roll out: {n} stretches of road ahead. Travel to {to} together.", { n: r.length, to: d.to }); }
    if (a === "cvoff") { if (d.leader !== S.id) return ""; return TG().change(d.id, (x) => (x.state === "loading" ? { ...x, state: "off", end: Math.floor(t) } : x)); }
    if (a === "cvsell") {
      if (d.leader !== S.id || S.location !== d.to) return T("Get to {to} first.", { to: d.to });
      const pres = TG().here(S), e = raiders(d, pres.length), api = TG().api;
      if (!e) { await TG().change(d.id, (x) => sellDoc(x, true) || x); return T("The wagons reach {to} untouched.", { to: d.to }); }
      const run = () => { const f = new G.Fight(S, raiders(d, pres.length), null, nowS()); f.canFlee = true; f.run({ t: nowS(), trySneak: false }); const skills = f.apply(nowS()); const won = !!(f.won && f.hp > 0); return { fight: f, skills, gold: 0, loot: [], title: T("Wagon raiders"), text: won ? T("The raiders scatter. The wagons roll into {to}.", { to: d.to }) : T("The raiders get away with part of the cargo."), cv: { won } }; };
      const done = async (r) => { const won = !!(r && r.cv && r.cv.won); await TG().change(d.id, (x) => sellDoc(x, won) || x); if (api && api.showFightResult && r && (r.fight || r.text)) api.showFightResult(r); api && api.persist && api.persist(true); api && api.render && api.render(); };
      if (api && api.tbCall) api.tbCall(run, done); else await done(run());
      return "";
    }
    if (a === "cvclaim") {
      const err = await TG().change(d.id, (x) => ((x.claims || {})[S.id] ? T("You sold your crates already.") : { ...x, claims: { ...(x.claims || {}), [S.id]: Math.floor(t) } })); if (err) return err;
      const got = give(S, TG().get(d.id) || d, t); return got ? got.text : "";
    }
    return "";
  }
  const heard = {};
  function tick(S) {
    const d = mine(S); if (!d || d.leader === S.id) return;
    const k = d.state; if (heard[d.id] === k) return; const first = !heard[d.id]; heard[d.id] = k;
    const api = TG().api; if (!api || !api.toast) return;
    if (first && d.state === "loading") api.toast(T("{name} leads a trade run to {to}. Take a job and load crates in Social → Together.", { name: d.leaderName, to: d.to }));
    else if (!first && d.state === "rolling") api.toast(T("The wagons roll out for {to}. Stay with {name}.", { to: d.to, name: d.leaderName }));
    else if (!first && d.state === "sold") api.toast(T("The wagons are in {to}: sell your crates in Social → Together.", { to: d.to }));
  }
  const badge = (S) => { const d = mine(S); return d && (d.state === "sold" || d.state === "off") && (d.by || {})[S.id] && !(d.claims || {})[S.id] ? 1 : 0; };
  if (typeof TOGETHER !== "undefined") TOGETHER.section({ id: "convoy", order: 40, name: "Trade runs", icon: ic("caravan"), gate: "co_convoy", level: 7, html, click, tick, badge, owns: (a) => /^cv/.test(a) });

  return { ROLES, ROLE_IDS, GOODS, BASE_CRATES, RUNS_DAY, fitness, routes, margin, start, road, rollDoc, raiders, lossOf, sellDoc, sale, give, capFor, crates, best, live, mine, html, click, tick, badge };
})();
if (typeof module !== "undefined") module.exports = CONVOY;
