/* roadtales.js: the dungeons mod, part 2: road tales, a big pool of chance meetings on the road. [OURS design]
   Builds on events.js (ROAD_EVENTS: roll / choices / choose) and engine.js (G.eventChoice: fights, keep, delay, skip, shop)
   the same way encounters.js, leghunt.js and bargains.js do: we wrap ROAD_EVENTS and take a share of the rolls.
   - The tales live in roadtales_data.js (ROADTALES_DATA): most have more than one step, choices with a skill check
     show the skill and the chance on the button, and a choice can echo later: a traveller you helped (or crossed)
     comes back days later, a smuggled parcel gets you stopped by guards, a meteorite you kept brings a mage asking.
   - Weighted by region, ground, time of day, weather and your level; each tale has a cooldown in game days, the last
     dozen never come back right away, and arcs happen once. An echo that's due comes first.
   - Legendary beasts tie into the hunting mod (huntmod.js: pale tracks, white beasts and their pelts); faction
     skirmishes use the new campaign's League and Accord (nc_factions.js reputation) or the old war's two sides.
   - Party: the leader's screen is the party's (partyplay.js). On the road the LEADER decides (CLAUDE.md standing rule):
     members' taps are only a hint. The old majority vote is kept behind ROAD_VOTES (off) in case the owners want it back;
     dungeon choices are still voted by everyone (partyvote.js).
     Gold found on the road is split evenly as before (ui.js).
   Perk: Wayfarer (Speechcraft): checks 5/10% easier, travellers you helped give 15/30% more when they come back.
   Everything a player reads comes in English and Polish ([en, pl] pairs in the data, W() here). */
const ROADTALES = (() => {
  const PL = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl"; } catch { return false; } };
  const PAIRS = [];
  const W = (en, pl) => { if (PAIRS.length < 300 && !PAIRS.some((p) => p[0] === en)) PAIRS.push([en, pl]); return PL() ? FIN(pl) : en; };
  const FIN = (s) => { try { return typeof I18N !== "undefined" && I18N.fin ? I18N.fin(s) : s; } catch (e) { return s; } };   // [qatext4] woman-hero forms ({g:…|…}, -łeś → -łaś)
  const tr = (p) => (Array.isArray(p) ? (PL() ? FIN(p[1]) : p[0]) : p == null ? "" : String(p));
  const now = () => (typeof G !== "undefined" && G.now ? G.now() : Date.now() / 1000);
  const DAY = 24 * 3600 / ((typeof G !== "undefined" && G.GAME_SPEED) || 12);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const pfx = (s, k) => (typeof PFX !== "undefined" ? +PFX.num(s, k) || 0 : 0);
  const SHARE = 0.45;        // how many road rolls are ours (the rest: encounters.js, leghunt, bargains, events.js...)
  const ECHO_SHARE = 0.85;   // a due echo comes first this often
  const RECENT = 12, CD_DAYS = 5;
  const DATA = typeof ROADTALES_DATA !== "undefined" ? ROADTALES_DATA : [];
  const BY = Object.fromEntries(DATA.map((d) => [d.id, d]));

  function st(s) {
    if (!s.rtales || typeof s.rtales !== "object") s.rtales = {};
    const r = s.rtales;
    r.seen = r.seen || {}; r.recent = r.recent || []; r.flags = r.flags || {}; r.echo = r.echo || []; r.npc = r.npc || {}; r.n = r.n || 0;
    return r;
  }
  function ctx(s) {
    let c = null;
    try { if (typeof ENC !== "undefined" && ENC.ctx) c = ENC.ctx(s); } catch { c = null; }
    if (!c) { let night = false; try { night = G.isNight(now()); } catch { night = false; } c = { ground: "Tundra", sol: false, hold: "", wx: "clear", night, coast: false, cold: false }; }
    c.lv = s.level || 1;
    c.forest = /forest/i.test(c.ground); c.marsh = /Marsh/.test(c.ground); c.hills = /Mountains|Rocky|peaks|Snow/.test(c.ground);
    c.wet = /rain|storm/.test(c.wx); c.snowy = /snow|blizzard/.test(c.wx); c.foggy = c.wx === "fog"; c.clear = c.wx === "clear";
    return c;
  }

  // ---------------------------------------------------------------- checks
  const SK = { talk: "Speechcraft", sneak: "Sneak", ath: "Athletics", acro: "Acrobatics", lock: "Lockpicking", heal: "Restoration", magic: "Destruction",
    alter: "Alteration", arch: "Archery", smith: "Smithing", alch: "Alchemy", etiq: "Etiquette", block: "Blocking", pick: "Pickpocket", conj: "Conjuration", ill: "Illusion" };
  const SK_PL = { Speechcraft: "Retoryka", Sneak: "Skradanie", Athletics: "Atletyka", Acrobatics: "Akrobatyka", Lockpicking: "Otwieranie zamków", Restoration: "Przywracanie",
    Destruction: "Zniszczenie", Alteration: "Przemiana", Archery: "Łucznictwo", Smithing: "Kowalstwo", Alchemy: "Alchemia", Etiquette: "Etykieta", Blocking: "Blokowanie",
    Pickpocket: "Kradzież kieszonkowa", Conjuration: "Przywołanie", Illusion: "Iluzja", "One-Handed": "Broń jednoręczna", "Two-Handed": "Broń dwuręczna", Luck: "Szczęście" };
  const skName = (k) => (PL() ? SK_PL[k] || k : k);
  function skillOf(s, ck) {
    if (ck === "luck") return { name: "Luck", lvl: null };
    if (ck === "blade") { let a = 15, b = 15; try { a = G.skill(s, "One-Handed"); b = G.skill(s, "Two-Handed"); } catch { /* fine */ } return a >= b ? { name: "One-Handed", lvl: a } : { name: "Two-Handed", lvl: b }; }
    const name = SK[ck] || ck; let lvl = 15; try { lvl = G.skill(s, name); } catch { lvl = s.skills?.[name]?.lvl || 15; }
    return { name, lvl };
  }
  function chance(s, ck, d = 0) {
    const k = skillOf(s, ck), bonus = Math.min(0.2, pfx(s, "rtluck"));
    if (k.lvl == null) return clamp(0.5 - d + bonus, 0.08, 0.92);
    return clamp(0.3 + k.lvl / 150 - d + bonus, 0.08, 0.95);
  }
  const sc = (s, n) => Math.round(n * (1 + 0.06 * ((s.level || 1) - 1)));

  // ---------------------------------------------------------------- text
  function nearTown(s) {
    try {
      const here = [s.x, s.y];
      const t = Object.entries(WORLD.places).filter(([, p]) => ["city", "town"].includes(p[2]) && (!WORLD.same || WORLD.same(p, here))).map(([n, p]) => [n, G.pxDist(here, p)]).sort((a, b) => a[1] - b[1])[0];
      return t ? t[0] : W("the next town", "najbliższe miasto");
    } catch { return W("the next town", "najbliższe miasto"); }
  }
  const fill = (txt, v) => String(txt || "").replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? (Array.isArray(v[k]) ? tr(v[k]) : String(v[k])) : m));
  const nameOf = (id) => { const it = typeof D !== "undefined" && D.ITEMS[id]; if (!it) return id; try { if (PL() && typeof I18N !== "undefined") return (I18N.name ? I18N.name("item", id, it.name) : I18N.tr(it.name)) || it.name; } catch { /* fine */ } return it.name; };
  const anyOf = (ids) => { const ok = (ids || []).filter((i) => typeof D !== "undefined" && D.ITEMS[i]); return ok.length ? pick(ok) : null; };

  // ---------------------------------------------------------------- the factions on the road
  function sides(s) {
    try {
      if (typeof NCFAC !== "undefined" && typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on(s) && NCFAC.F.league) {
        const other = Object.keys(NCFAC.F).find((k) => k !== "league" && NCFAC.F[k].kind === "side") || null;
        if (other) return { nc: true, a: "league", b: other, an: [NCFAC.F.league.name.en, NCFAC.F.league.name.pl], bn: [NCFAC.F[other].name.en, NCFAC.F[other].name.pl] };
      }
    } catch { /* fine */ }
    return { nc: false, a: "imperial", b: "stormcloak", an: ["Imperial soldiers", "Żołnierze Cesarstwa"], bn: ["Stormcloak rebels", "Buntownicy Gromowładnych"] };
  }
  function rep(s, side) {
    const sd = sides(s);
    const key = side === "a" ? sd.a : sd.b, r = st(s);
    r.flags["rep_" + key] = (r.flags["rep_" + key] || 0) + 1;
    if (sd.nc && r.flags["rep_" + key] <= 2) { try { s.nc2f = s.nc2f || {}; s.nc2f[`ncrep:${key}:roadtale${r.flags["rep_" + key]}`] = true; } catch { /* fine */ } }
    return tr(side === "a" ? sd.an : sd.bn);
  }

  // ---------------------------------------------------------------- pacing (owner: content arrives gradually)
  /* how involved a tale is: 0 simple (one step, no fight, no echo) · 1 a fight or more steps · 2 an arc (echoes later, once, or a faction side) */
  const kindOf = (d) => {
    if (d._k != null) return d._k;
    const outs = []; for (const step of Object.values(d.s)) for (const o of step.o) { const sp = o[2] || {}; outs.push(sp, sp.ok, sp.no, sp.win, sp.ok?.win, sp.no?.win); }
    const echo = outs.some((o) => o && typeof o === "object" && o.echo), fight = outs.some((o) => o && typeof o === "object" && o.foe);
    return (d._k = echo || d.once || d.side ? 2 : fight || Object.keys(d.s).length > 1 ? 1 : 0);
  };
  /* new heroes (FEATLOCK-gated): level 1-2 simple tales only; 3-5 fights and two-step tales join (half as often);
     6+ arcs, returning travellers and faction skirmishes (a bit rarer until 8). Old saves and "Show all features": everything. */
  function pace(s) {
    try { if (!s || !s.flk || typeof s.flk !== "object" || (typeof FEATLOCK !== "undefined" && FEATLOCK.showAll())) return 9; } catch { return 9; }
    return s.level || 1;
  }
  function paceMult(s, d) {
    const lv = pace(s), k = kindOf(d);
    if (k === 0) return 1;
    if (k === 1) return lv < 3 ? 0 : lv < 6 ? 0.5 : 1;
    return lv < 6 ? 0 : lv < 8 ? 0.6 : 1;
  }
  /* one "New:" card the first time a traveller comes back (a gated hero, never twice) */
  function newCard(s) {
    try {
      if (!s?.flk || (typeof FEATLOCK !== "undefined" && FEATLOCK.showAll())) return false;
      s.flk.seen = s.flk.seen || {}; if (s.flk.seen.rtecho) return false; s.flk.seen.rtecho = 1;
      const c = { kind: "unlock", key: "fl:rtecho", kicker: W("New", "Nowość"), title: W("The road remembers", "Droga pamięta"),
        line: W("What you choose on the road can come back: people you helped (or crossed) may turn up again days later.", "To, co wybierasz na drodze, może wrócić: ludzie, którym pomogłeś (albo podpadłeś), mogą pojawić się znowu po kilku dniach.") };
      if (typeof FEATLOCK !== "undefined" && FEATLOCK.card) FEATLOCK.card(s, c); else if (typeof REWARDS !== "undefined" && REWARDS.push) REWARDS.push(c);   // [qa4] one card at a time
      return true;
    } catch { return false; }
  }

  // ---------------------------------------------------------------- the pool
  function eligible(s, t = now(), c = ctx(s)) {
    const r = st(s), recent = new Set(r.recent);
    return DATA.filter((d) => !d.echo && paceMult(s, d) > 0 && (c.lv >= (d.lv || 1)) && !(d.once && r.flags["once_" + d.id]) && !recent.has(d.id)
      && (r.seen[d.id] == null || t - r.seen[d.id] >= (d.cd ?? CD_DAYS) * DAY) && (!d.when || safe(() => d.when(c, s), false)));
  }
  const safe = (f, dflt) => { try { return f(); } catch { return dflt; } };
  const weightOf = (d, c, s) => Math.max(0, (d.w || 2) * (d.bias ? safe(() => d.bias(c, s), 1) : 1) * paceMult(s, d));
  function dueEcho(s, t = now()) {
    const r = st(s);
    r.echo = r.echo.filter((e) => BY[e.id] && e.at < t + 30 * DAY);   // forget stale ones
    const due = r.echo.filter((e) => e.at <= t).sort((a, b) => a.at - b.at)[0];
    return due || null;
  }
  function make(s, d, data, t, c) {
    const r = st(s);
    r.seen[d.id] = t; r.recent.push(d.id); while (r.recent.length > RECENT) r.recent.shift(); r.n += 1;
    if (d.once) r.flags["once_" + d.id] = 1;
    const v = { town: nearTown(s), ...(data || {}) };
    if (d.make) Object.assign(v, safe(() => d.make(s, c, v), {}) || {});
    if (d.side) { const sd = sides(s); v.a = sd.an; v.b = sd.bn; }
    const first = d.s.a;
    return { id: "rt_" + d.id, rt: d.id, enc: true, title: tr(d.t), step: "a", v, text: fill(tr(first.x), v) };
  }
  /* a tale for where you are, or null (leaves the roll to the others) */
  function roll(s, t = now(), force = false) {
    if (!s) return null;
    const c = ctx(s), r = st(s);
    const e = dueEcho(s, t);
    if (e && (force || Math.random() < ECHO_SHARE)) {
      r.echo.splice(r.echo.indexOf(e), 1);
      newCard(s);
      return make(s, BY[e.id], e.data, t, c);
    }
    if (!force && Math.random() >= SHARE) return null;
    const ok = eligible(s, t, c);
    if (!ok.length) return null;
    let x = Math.random() * ok.reduce((a, d) => a + weightOf(d, c, s), 0);
    const d = ok.find((dd) => (x -= weightOf(dd, c, s)) < 0) || ok[0];
    return make(s, d, null, t, c);
  }
  const isOurs = (e) => !!(e && e.rt && BY[e.rt]);
  function stepOf(e) { const d = BY[e.rt]; return d ? d.s[e.step || "a"] || d.s.a : null; }
  function label(s, o) {
    const sp = o[2] || {};
    let l = fill(tr(o[1]), null);
    if (sp.cost) l += ` (${sc(s, sp.cost)} ${W("gold", "złota")})`;
    if (sp.ck) { const k = skillOf(s, sp.ck); l += ` (${skName(k.name)} · ${Math.round(chance(s, sp.ck, sp.d || 0) * 100)}%)`; }
    return l;
  }
  function choices(e, s) {
    const step = stepOf(e);
    if (!step) return [["leave", W("Walk on", "Idź dalej")]];
    return step.o.filter((o) => !(o[2] && o[2].need) || safe(() => o[2].need(s, e), false)).map((o) => [o[0], label(s, o)]);
  }

  // ---------------------------------------------------------------- outcomes
  function foeOf(s, spec) {
    if (!spec) return null;
    if (typeof spec === "string") { const e = D.ENCOUNTERS.find((x) => x.name === spec); return e ? { ...e } : null; }
    if (spec.hunt) {   // a white beast from the hunting mod
      try {
        if (typeof HUNTMOD !== "undefined") {
          const h = HUNTMOD.st(s), id = spec.hunt;
          h.trail = { id, white: true, x: s.x, y: s.y, tx: s.x, ty: s.y, ang: 0, t: now(), until: now() + DAY };
          const e = HUNTMOD.found(s); if (e) return e;
        }
      } catch { /* the plain beast */ }
      return foeOf(s, spec.alt || "Lone wolf");
    }
    const name = spec.n[0];
    const lv = s.level || 1;
    return { name, danger: spec.danger || "medium", level: spec.lv || Math.max(4, lv), tags: spec.tags || ["humanoid"], health: spec.hp, damage: spec.dmg, gold: spec.gold || [5, 30], holds: null, text: fill(tr(spec.x || ""), null) };
  }
  function addFx(s, f, t) {
    s.fx = (s.fx || []).filter((x) => x.src !== "rt-" + f.id);
    s.fx.push({ key: f.key, mag: f.mag, until: t + (f.h || 12) * 3600 / 12, name: tr(f.name), src: "rt-" + f.id });
  }
  function revealNear(s, kinds) {
    try {
      const known = new Set(s.discovered || []), here = [s.x, s.y];
      const c = Object.entries(WORLD.places).filter(([n, p]) => !known.has(n) && (!kinds || kinds.includes(p[2])) && (!WORLD.same || WORLD.same(p, here)))
        .map(([n, p]) => [n, G.pxDist(here, p)]).sort((a, b) => a[1] - b[1])[0];
      if (!c) return null;
      (s.discovered = s.discovered || []).push(c[0]); (s.explored = s.explored || []).push([WORLD.places[c[0]][0], WORLD.places[c[0]][1]]);
      return c[0];
    } catch { return null; }
  }
  /* apply one outcome to the hero -> { text, skills?, keep?, foe?, ... } for engine.js */
  function apply(s, e, o, t, skills = []) {
    if (typeof o === "function") o = safe(() => o(s, e), {}) || {};
    o = o || {};
    const r = st(s), v = e.v || (e.v = {}), parts = [];
    if (o.npc) r.npc[o.npc[0]] = (r.npc[o.npc[0]] || 0) + o.npc[1];
    if (o.flag) r.flags[o.flag] = (r.flags[o.flag] || 0) + 1;
    if (o.set) Object.assign(v, o.set);
    if (o.g) { const g = Math.max(0, Math.round(sc(s, o.g) * (o.gift ? 1 + Math.min(0.4, pfx(s, "rtgift")) : 1) * (0.85 + Math.random() * 0.3))); s.gold += g; v.g = g; }
    if (o.lose) { const l = Math.min(s.gold, sc(s, o.lose)); s.gold -= l; v.l = l; }
    if (o.it) { const id = anyOf(o.it); if (id) { G.give(s, id, o.itn || 1); v.item = (o.itn > 1 ? o.itn + "× " : "") + nameOf(id); } else v.item = W("a few coins", "kilka monet"); }
    if (o.hp) {
      const mx = G.maxHealth(s), h = G.curHealth(s);
      if (o.hp > 0) G.setHealth(s, Math.min(mx, h + mx * o.hp));
      else { const x = Math.min(Math.round(mx * -o.hp), Math.max(0, Math.floor(h - 1))); G.setHealth(s, h - x); v.hurt = x; }
    }
    if (o.xp) { try { skills.push(...G.useSkill(s, o.xp[0], o.xp[1])); } catch { /* fine */ } }
    if (o.fx) addFx(s, o.fx, t);
    if (o.reveal) { const n = revealNear(s, o.reveal === true ? null : o.reveal); v.place = n || W("nothing new", "nic nowego"); if (n) parts.push(W(`${n} is marked on your map.`, `${n}: zaznaczone na mapie.`)); }
    if (o.rep) v.side = rep(s, o.rep);
    if (o.echo) { const [id, days, data] = o.echo; if (BY[id]) r.echo.push({ id, at: t + days * DAY, data: { ...v, ...(data || {}), from: e.rt } }); }
    const text = [fill(tr(o.x), v), ...parts].filter(Boolean).join(" ");
    const out = { text, skills };
    if (o.shop) { out.shop = o.shop.filter((i) => typeof D !== "undefined" && D.ITEMS[i]); out.keep = true; }
    if (o.delay) out.delay = o.delay;
    if (o.skip) out.skip = o.skip;
    if (o.foe) {
      const f = foeOf(s, o.foe);
      if (f) {
        out.foe = f; out.enemyFirst = !!o.ef; out.hidden = !!o.hide;
        if (o.win) out.afterFn = (ss) => apply(ss, e, o.win, now(), []).text;
      }
    }
    if (o.go && BY[e.rt]?.s[o.go] && !out.foe) {
      e.step = o.go; e.text = fill(tr(BY[e.rt].s[o.go].x), v);
      out.keep = true;
    }
    return out;
  }
  function choose(s, e, key) {
    const step = stepOf(e), t = now();
    const o = step?.o.find((x) => x[0] === key);
    if (!o) return { text: W("You carry on down the road.", "Idziesz dalej drogą.") };
    const sp = o[2] || {};
    if (sp.need && !safe(() => sp.need(s, e), false)) return { text: W("You can't do that now.", "Nie możesz teraz tego zrobić."), keep: true };
    if (sp.cost) { const c = sc(s, sp.cost); if (s.gold < c) return { text: W(`You don't have ${c} gold.`, `Nie masz ${c} złota.`), keep: true }; s.gold -= c; e.v.paid = c; }
    if (sp.take) { const row = (s.inv || []).find((x) => sp.take.includes(x.item)); if (!row) return { text: W("You don't have it.", "Nie masz tego."), keep: true }; G.take(s, row.id, 1); }
    const skills = [];
    let out = sp.ok || sp;
    if (sp.ck) {
      const k = skillOf(s, sp.ck), win = Math.random() < chance(s, sp.ck, sp.d || 0);
      if (k.lvl != null) { try { skills.push(...G.useSkill(s, k.name, win ? 12 + k.lvl / 4 : 4)); } catch { /* fine */ } }
      out = win ? sp.ok : sp.no;
      e.v.won = win;
    }
    return apply(s, e, out, t, skills);
  }

  // ---------------------------------------------------------------- party vote
  /* majority of the votes cast (the leader's tap counts as a vote); a tie goes to the leader's pick */
  function voteWinner(votes, leaderId, leaderKey, keys) {
    const tally = {};
    for (const [uid, k] of Object.entries(votes || {})) if (uid !== leaderId && keys.includes(k)) tally[k] = (tally[k] || 0) + 1;
    if (keys.includes(leaderKey)) tally[leaderKey] = (tally[leaderKey] || 0) + 1;
    const top = Math.max(0, ...Object.values(tally));
    const best = keys.filter((k) => tally[k] === top);
    if (!best.length) return leaderKey;
    return best.includes(leaderKey) ? leaderKey : best[0];
  }
  const ROAD_VOTES = false;   // [qa4] CLAUDE.md: "on the road the leader decides" — flip to true for majority votes on road tales
  function voted(s, party, key) {
    if (!ROAD_VOTES) return key;
    const e = s?.trip?.event;
    if (!isOurs(e) || !party?.halt || party.leader !== s.id || party.halt.picked) return key;
    const keys = choices(e, s).map((o) => o[0]);
    return voteWinner(party.halt.votes, s.id, key, keys);
  }

  // ---------------------------------------------------------------- wrap ROAD_EVENTS (outermost)
  function wrap() {
    if (typeof ROAD_EVENTS === "undefined" || ROAD_EVENTS.__rt) return;
    const base = { roll: ROAD_EVENTS.roll, choices: ROAD_EVENTS.choices, choose: ROAD_EVENTS.choose };
    ROAD_EVENTS.roll = (s) => { let e = null; try { e = roll(s); } catch (err) { e = null; } return e || base.roll(s); };
    ROAD_EVENTS.choices = (e, s) => (isOurs(e) ? choices(e, s) : base.choices(e, s));
    ROAD_EVENTS.choose = (s, e, c) => (isOurs(e) ? choose(s, e, c) : base.choose(s, e, c));
    ROAD_EVENTS.__rt = true;
  }
  wrap();
  // every tale borrows a road painting we already have (eventart.js)
  if (typeof EVENTART !== "undefined" && EVENTART.alias) for (const d of DATA) EVENTART.alias("rt_" + d.id, d.art || "stranger");
  // our foes' names in Polish
  try { if (typeof I18N !== "undefined" && I18N.add) { const pl = {}; for (const d of DATA) for (const step of Object.values(d.s)) for (const o of step.o) for (const sp of [o[2], o[2]?.ok, o[2]?.no]) if (sp && sp.foe && sp.foe.n) pl[sp.foe.n[0]] = sp.foe.n[1]; I18N.add(null, pl); } } catch { /* fine */ }

  return { kindOf, pace, paceMult, newCard, DATA, BY, PAIRS, W, tr, SHARE, ECHO_SHARE, RECENT, CD_DAYS, DAY, st, ctx, chance, skillOf, eligible, weightOf, dueEcho, roll, make, isOurs, choices, choose, apply, voteWinner, voted, sides, fill };
})();
