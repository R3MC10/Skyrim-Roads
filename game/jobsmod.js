/* jobsmod.js: the jobs mod: become a bard, a merchant or a hunter. [OURS design, after Skyrim's bards and traders and
   the usual "jobs" mods; kept simple like Skyrim: a few taps, no menu maze, phone first (360×640)]
   Owner (mod-style request): "become a bard / merchant / hunter ... side jobs that feel unique and don't repeat often".
   Three careers, each with a 5-rank ladder, its own unique jobs (Journal, trackable) and perks with real effects:
   1. BARD (Area → Bard's stage, in every town with an inn). Join the Hall of Voices in Solitude (a small fee, a hand
      drum and your first song). Learn songs from song sheets (loot from people on the road, job rewards, the Hall sells
      the easy ones) and play them on an instrument good enough for them (drum → lute → bone flute → fiddle). A show is
      a short rhythm game (jobsmod_game.js: 3 lanes by thumb on a phone, 4 lanes with keys on PC, same timing). Tips
      and fame grow with how well you play, the song's difficulty and the venue; the same song twice in a row at one
      inn earns less. Your voice needs a rest between shows, and each inn wants a break from you too. Fame opens city
      inns, the Hall's own stage and the weekly Festival of Voices, and brings small town-wide perks (cheaper rooms,
      better prices, rumours after a great show). Party members in the room play along: bigger tips for everyone.
   2. MERCHANT (Area → Trading post, in the 14 trading towns). Crates of 12 trade goods. Each town makes a few goods
      (cheap there) and wants others (dear there); prices also wobble day to day, move with world events (festivals:
      mead, wine and honey; a dragon raid: tools and timber; winter: furs) and with your own trading (every crate you
      buy pushes that price up there, every crate you sell pushes it down; it fades by half each in-game day), so one
      good dumped in one town stops paying. A cart path (backpack frame 3 crates → merchant's wagon 16), a trade
      ledger, caravan contracts (rank 2: escort a guild wagon to another town before the deadline; bandits may ambush
      it on the road, and running away loses a third of the pay; risky contracts at rank 3) and, at the top, a share in
      a trading house that pays a little every in-game day.
   3. HUNTER (on top of huntmod.js's lodge, not a copy): a rank ladder at the hunters' lodge from renown you already
      earn (lodge bounties, skinning, legendary beasts from leghunt.js) plus lodge jobs; ranks give real bonuses through
      the keys huntmod.js already reads (tracks, pelt prices, bounty pay, wall space) and harder hits on beasts.
   CAREER JOBS: giver × task × twist from jobsmod_data.js (10 × 6-7 × 8 per career), never the same combination again
   within 20 in-game days (memory of the last 40), two offers per town per day; they register with NPCTASKS (Journal,
   ☆ Track, "Quest added") and are handed in at any town.
   Balance: tests/test_jobs_mod.js sims gold an hour of each career against adventuring (600 + 20/level an hour):
   every career pays like a job, less than dungeon work.
   State per hero: s.jmod = { bard, mer, hunt, jobs, mem, rk }. Hooks: ui.js (Area sections, clicks, party card),
   engine.js (loot, caravan ambush, fleeing), perkfx.js (perks, rank bonuses), huntmod.js (bounty count, lodge card).
   Everything a player reads comes in English and Polish (W(en, pl), data {en, pl}; names in i18n_jobsmod.js). */
const JOBSMOD = (() => {
  const DT = typeof JOBSDATA !== "undefined" ? JOBSDATA : null;
  const DOM = typeof document !== "undefined";
  const PL = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl"; } catch (e) { return false; } };
  const PAIRS = [];   // every EN/PL pair this file shows (tests check none is missing)
  const W = (en, pl) => { if (PAIRS.length < 600 && !PAIRS.some((p) => p[0] === en)) PAIRS.push([en, pl]); return PL() ? FIN(pl) : en; };
  const FIN = (s) => { try { return typeof I18N !== "undefined" && I18N.fin ? I18N.fin(s) : s; } catch (e) { return s; } };   // [qatext4] woman-hero forms ({g:…|…}, -łeś → -łaś)
  const L = (p) => (p == null ? "" : typeof p === "string" ? p : PL() ? FIN(p.pl || p.en) : p.en);
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m));
  /* the Hall's town by NAMES (reskins, Polish case): "{hall}" in a W() pair → "Solitude" / "w Samotni" (locative) */
  const hallName = () => { const id = (DT && DT.HALL_TOWN) || ""; try { return typeof NAMES !== "undefined" ? NAMES.get(id, { type: "town", lang: PL() ? "pl" : "en", case: PL() ? "loc" : undefined }) : id; } catch (e) { return id; } };
  const WH = (en, pl) => W(en, pl).replace(/\{hall\}/g, hallName);
  const esc0 = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const now = () => (typeof G !== "undefined" ? G.now() : Date.now() / 1000);
  const DAY = 7200;   // an in-game day in real seconds
  const dayOf = (t = now()) => { try { return G.clock(t).day; } catch (e) { return Math.floor(t / DAY); } };
  const hash = (str) => [...String(str)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
  const rng = (seed) => { let a = (seed >>> 0) || 1; return () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; }; };
  const pf = (s, k) => { try { return typeof PFX !== "undefined" ? +PFX.num(s, k) || 0 : 0; } catch (e) { return 0; } };
  const PN = (n) => { try { return typeof NAMES !== "undefined" && NAMES.place ? NAMES.place(n) : n; } catch (e) { return n; } };
  const isTown = (n) => { try { return typeof TOWNS !== "undefined" && TOWNS.isTown(n); } catch (e) { return false; } };
  const inTown = (s) => !!(s.location && isTown(s.location) && !(s.trip && s.trip.status) && !s.dungeon);
  const count = (s, id) => (s.inv || []).filter((r) => r.item === id && !r.stolen).reduce((a, r) => a + r.qty, 0);
  function takeN(s, id, n) {
    let left = n;
    for (const r of (s.inv || []).filter((x) => x.item === id && !x.stolen)) { if (left <= 0) break; const k = Math.min(left, r.qty); G.take(s, r.id, k); left -= k; }
    return n - left;
  }
  const itemName = (id) => { const it = typeof D !== "undefined" && D.ITEMS[id]; if (!it) return id; try { if (PL() && typeof I18N !== "undefined" && I18N.tr) { const p = I18N.tr(it.name); if (p) return p; } } catch (e) { /* fine */ } return it.name; };
  const skill = (s, k) => { try { return G.skill(s, k) || 0; } catch (e) { return 0; } };
  const CAREERS = ["bard", "merchant", "hunter"];

  // ====================================================================== state
  function st(s) {
    if (!s.jmod || typeof s.jmod !== "object") s.jmod = {};
    const j = s.jmod;
    j.bard = j.bard || {}; const b = j.bard;
    b.fame = b.fame || 0; b.songs = Array.isArray(b.songs) ? b.songs : []; b.last = b.last || {}; b.venues = b.venues || {};
    for (const k of ["gigs", "greats", "learned", "tips", "band", "hard", "rest", "festT"]) b[k] = b[k] || 0;
    j.mer = j.mer || {}; const m = j.mer;
    m.pts = m.pts || 0; m.cart = m.cart || 0; m.cargo = m.cargo || {}; m.pr = m.pr || {}; m.sold = m.sold || {}; m.soldAt = m.soldAt || {};
    m.towns = Array.isArray(m.towns) ? m.towns : []; m.ledger = Array.isArray(m.ledger) ? m.ledger : []; m.shares = m.shares || {};
    for (const k of ["profit", "cons", "risky", "moved", "best"]) m[k] = m[k] || 0; if (m.con === undefined) m.con = null;
    j.hunt = j.hunt || {}; j.hunt.pts = j.hunt.pts || 0;
    j.jobs = Array.isArray(j.jobs) ? j.jobs : []; j.mem = Array.isArray(j.mem) ? j.mem : []; j.rk = j.rk || {}; j.done = j.done || 0;
    return j;
  }

  // ====================================================================== ranks
  const legendKills = (s) => Object.values((s.lhunt && s.lhunt.best) || {}).reduce((a, b) => a + ((b && b.kills) || 0), 0);
  const hmod = (s) => s.hmod || {};
  /* the Lodge Veteran perk, read straight from its row (PFX.num here would ask pfx() again) */
  const vetBoost = (s) => ((s.perks || {}).jm_lodge_veteran && typeof PFX !== "undefined" && PFX.FX && PFX.FX.jm_lodge_veteran ? ((PFX.FX.jm_lodge_veteran.find((r) => r[0] === "jmhunt") || [0, 0])[1]) : 0);
  function points(s, c) {
    const j = st(s);
    if (c === "bard") return Math.floor(j.bard.fame);
    if (c === "merchant") return Math.floor(j.mer.pts);
    const h = hmod(s);
    return Math.floor((j.hunt.pts + 3 * (h.bdone || 0) + 15 * legendKills(s) + Math.floor((h.skins || 0) / 4)) * (1 + vetBoost(s)));
  }
  function rank(s, c) { const p = points(s, c), R = DT.RANKS[c]; let r = 1; for (let i = 0; i < R.length; i++) if (p >= R[i].at) r = i + 1; return r; }
  const rankName = (c, r) => L(DT.RANKS[c][r - 1].name);
  /* rank-ups since we last looked -> lines; rank 5 adds the title */
  /* card: true when a screen is only being drawn (the lodge, the stage, the trading post): renown from bounties, skinning or
     legendary beasts raised the rank since, and nobody would see the line, so it goes out as a card (FEATLOCK queue) */
  function checkRanks(s, card) {
    const j = st(s), out = [];
    for (const c of CAREERS) {
      if (c === "bard" && !j.bard.joined) continue;
      const r = rank(s, c), was = j.rk[c] || 1;
      if (r > was) {
        j.rk[c] = r;
        out.push(`${W("New rank", "Nowa ranga")}: ${rankName(c, r)}. ${L(DT.RANK_GIFTS[c][r - 1])}`);
        if (card) {
          const cd = { key: `jmrank:${c}:${r}`, kicker: W("New rank", "Nowa ranga"), title: rankName(c, r), line: L(DT.RANK_GIFTS[c][r - 1]) };
          try { if (typeof FEATLOCK !== "undefined" && FEATLOCK.card) FEATLOCK.card(s, cd); else if (typeof REWARDS !== "undefined" && REWARDS.push) REWARDS.push({ kind: "unlock", ...cd }); } catch (e) { /* cards are optional */ }
        }
        if (r >= 5) { const t = DT.TITLES[c]; if (!(s.titles || []).includes(t)) s.titles = [...(s.titles || []), t]; }
      } else if (!j.rk[c]) j.rk[c] = r;
    }
    return out;
  }

  // ====================================================================== items (song sheets, instruments)
  function addItems() {
    if (typeof D === "undefined" || !DT) return;
    for (const [id, x] of Object.entries(DT.INSTR)) D.ITEMS[id] = D.ITEMS[id] || { name: x.name.en, slot: "misc", weight: x.tier >= 3 ? 1 : 2, value: x.cost, desc: x.desc.en + " Play it on the Bard's stage at any inn." };
    for (const [id, x] of Object.entries(DT.SONGS)) D.ITEMS["jm_sheet_" + id] = D.ITEMS["jm_sheet_" + id] || { name: "Song Sheet: " + x.title.en, slot: "misc", weight: 0.1, value: 15 * x.tier, desc: `The words and tune of "${x.title.en}". Learn it on the Bard's stage at any inn.` };
  }
  const instrTier = (s) => Object.entries(DT.INSTR).reduce((a, [id, x]) => (count(s, id) > 0 ? Math.max(a, x.tier) : a), 0);

  // ====================================================================== the bard
  const GIG_REST = 900, VENUE_REST = 3600;   // your voice rests 15 real minutes; an inn wants an hour's break from you
  /* Solitude's inn is where the Hall's new bards practise, so it takes beginners (town-inn tier) */
  const venueTier = (town) => (town === DT.HALL_TOWN ? 2 : DT.CITIES.includes(town) ? 3 : DT.VILLAGES.includes(town) ? 1 : 2);
  /* the stages in a town: [{id, tier}] */
  function venues(town) {
    const out = [];
    if (typeof TOWNS !== "undefined" && TOWNS.INNS && TOWNS.INNS[town]) out.push({ id: "inn", tier: venueTier(town) });
    if (town === DT.HALL_TOWN) out.push({ id: "hall", tier: 4 }, { id: "fest", tier: 5 });
    return out;
  }
  function join(s) {
    const b = st(s).bard;
    if (b.joined) return { err: W("You're already one of the Hall's bards.", "Już jesteś bardem Sali.") };
    if (s.location !== DT.HALL_TOWN || !inTown(s)) return { err: WH("Bards join the Hall of Voices in {hall}.", "Bardowie wstępują do Sali Głosów w {hall}.") };
    if ((s.gold || 0) < DT.JOIN_FEE) return { err: W(`Joining costs ${DT.JOIN_FEE} gold.`, `Wpisowe kosztuje ${DT.JOIN_FEE} złota.`) };
    s.gold -= DT.JOIN_FEE; b.joined = now();
    if (!b.songs.includes(DT.STARTER)) b.songs.push(DT.STARTER);
    if (!instrTier(s)) G.give(s, "jm_drum", 1);
    st(s).rk.bard = 1;
    return { ok: 1, text: W(`You sign the Hall's book. They hand you a hand drum and teach you "${L(DT.SONGS[DT.STARTER].title)}". Now go and play.`,
      `Wpisujesz się do księgi Sali. Dostajesz bębenek i uczą cię pieśni „${L(DT.SONGS[DT.STARTER].title)}”. A teraz idź grać.`) };
  }
  const knows = (s, song) => st(s).bard.songs.includes(song);
  function learnSheet(s, song) {
    const b = st(s).bard, id = "jm_sheet_" + song;
    if (!DT.SONGS[song]) return { err: W("There's no such song.", "Nie ma takiej pieśni.") };
    if (!b.joined) return { err: W("Join the Hall of Voices first.", "Najpierw wstąp do Sali Głosów.") };
    if (knows(s, song)) return { err: W("You know that one already.", "Tę już znasz.") };
    if (!takeN(s, id, 1)) return { err: W("You don't have that song sheet.", "Nie masz tej karty z pieśnią.") };
    b.songs.push(song); b.learned++;
    return { ok: 1, text: W(`You hum it over and over until it sticks: "${L(DT.SONGS[song].title)}".`, `Nucisz ją w kółko, aż zapada w pamięć: „${L(DT.SONGS[song].title)}”.`) };
  }
  /* the Hall sells instruments (up to your rank) and the easy song sheets */
  function hallStock(s) {
    const r = rank(s, "bard");
    return { instr: Object.keys(DT.INSTR).filter((id) => DT.INSTR[id].tier <= Math.max(2, r)), sheets: Object.keys(DT.SONGS).filter((k) => DT.SONGS[k].tier <= Math.min(2, r) && !knows(s, k)) };
  }
  const sheetPrice = (song) => 40 * DT.SONGS[song].tier;
  function hallBuy(s, what, id) {
    if (s.location !== DT.HALL_TOWN || !inTown(s)) return { err: WH("The Hall of Voices is in {hall}.", "Sala Głosów jest w {hall}.") };
    if (!st(s).bard.joined) return { err: W("The Hall only sells to its bards.", "Sala sprzedaje tylko swoim bardom.") };
    const stock = hallStock(s);
    if (what === "instr") {
      if (!stock.instr.includes(id)) return { err: W("They won't sell you that yet.", "Jeszcze ci tego nie sprzedadzą.") };
      if (count(s, id)) return { err: W("You have one already.", "Już masz taki.") };
      const p = DT.INSTR[id].cost; if ((s.gold || 0) < p) return { err: W(`It costs ${p} gold.`, `Kosztuje ${p} złota.`) };
      s.gold -= p; G.give(s, id, 1); return { ok: 1, text: `${W("You buy", "Kupujesz")}: ${L(DT.INSTR[id].name)} (−${p}).` };
    }
    if (!stock.sheets.includes(id)) return { err: W("They won't sell you that yet.", "Jeszcze ci tego nie sprzedadzą.") };
    const p = sheetPrice(id); if ((s.gold || 0) < p) return { err: W(`It costs ${p} gold.`, `Kosztuje ${p} złota.`) };
    s.gold -= p; G.give(s, "jm_sheet_" + id, 1); return { ok: 1, text: `${W("You buy the song sheet", "Kupujesz kartę z pieśnią")}: „${L(DT.SONGS[id].title)}” (−${p}).` };
  }
  /* can you play this song on this stage now? -> null | error text */
  function cantPlay(s, town, venue, song, t = now()) {
    const b = st(s).bard, sg = DT.SONGS[song], v = venues(town).find((x) => x.id === venue);
    if (!b.joined) return WH("Join the Hall of Voices in {hall} first.", "Najpierw wstąp do Sali Głosów w {hall}.");
    if (!v) return W("There's no stage like that here.", "Nie ma tu takiej sceny.");
    if (!inTown(s) || s.location !== town) return W("You need to be in town.", "Musisz być w mieście.");
    if (!sg || !knows(s, song)) return W("You don't know that song.", "Nie znasz tej pieśni.");
    if (instrTier(s) < sg.tier) return W("Your instrument isn't good enough for that song.", "Twój instrument nie wystarczy na tę pieśń.");
    const need = DT.VENUE[v.tier].rank;
    if (rank(s, "bard") < need) return `${W("They want a bard of rank", "Chcą barda z rangą")} ${need} (${rankName("bard", need)}).`;
    if (v.tier === 5 && b.festT && t - b.festT < 7 * DAY) return W("You've played the festival this week. Come back next week.", "W tym tygodniu już grałeś na festiwalu. Wróć w przyszłym.");
    if (b.rest > t) return `${W("Your voice needs a rest:", "Twój głos potrzebuje odpoczynku:")} ${Math.ceil((b.rest - t) / 60)} min.`;
    const last = b.last[town + "|" + venue];
    if (v.tier < 5 && last && last.t + VENUE_REST > t) return `${W("They heard you not long ago. Try another inn, or wait", "Słyszeli cię niedawno. Spróbuj innej karczmy albo poczekaj")} ${Math.ceil((last.t + VENUE_REST - t) / 60)} min.`;
    return null;
  }
  const timingW = (s) => 1 + Math.min(0.3, skill(s, "Speechcraft") / 400) + pf(s, "jmwin");
  /* party members standing in the room (and those who played here lately) -> bonus share */
  function bandOf(s, ctx) {
    const p = ctx && ctx.party, others = (ctx && ctx.others) || [];
    if (!p || !Array.isArray(p.members)) return { here: 0, played: 0, bonus: 0 };
    const mates = others.filter((o) => o && o.id !== s.id && p.members.some((m) => m.id === o.id) && o.loc === s.location);
    const t = now(), played = mates.filter((o) => o.jmGig && o.jmGig.l === s.location && t - (o.jmGig.t || 0) < 1800).length;
    const here = Math.min(3, mates.length);
    return { here: mates.length, played, bonus: 0.12 * here + 0.08 * Math.min(3, played) };
  }
  /* a finished show -> { text, tips, fame } */
  function perform(s, town, venue, song, sc, band = 0, t = now(), rnd = Math.random) {
    const no = cantPlay(s, town, venue, song, t); if (no) return { err: no };
    const b = st(s).bard, sg = DT.SONGS[song], v = venues(town).find((x) => x.id === venue), V = DT.VENUE[v.tier], r = rank(s, "bard");
    sc = Math.max(0, Math.min(1, +sc || 0));
    const key = town + "|" + venue, last = b.last[key], fresh = last && last.song === song ? 0.6 : 1;
    const tips = Math.round(V.tips * (0.35 + sc) * (1 + 0.15 * (sg.tier - 1)) * fresh * (1 + band) * (1 + pf(s, "jmtips") + (r >= 5 ? 0.2 : 0)) * (1 + 0.04 * (r - 1)));
    const fame = sc < 0.25 ? 0 : Math.round(V.fame * (0.3 + sc) * (1 + 0.1 * (sg.tier - 1)) * fresh * (1 + band / 2));
    s.gold = (s.gold || 0) + tips; b.fame += fame; b.tips += tips; b.gigs++;
    if (sc >= 0.8) b.greats++;
    if (sg.tier >= 3) b.hard++;
    if (band > 0) b.band++;
    b.venues[town] = (b.venues[town] || 0) + 1;
    b.last[key] = { t, song }; b.rest = t + GIG_REST * (1 - Math.min(0.5, pf(s, "jmrest"))); b.lastGig = { l: town, t };
    if (v.tier === 5) b.festT = t;
    try { G.useSkill(s, "Speechcraft", 6 + 10 * sc); } catch (e) { /* fine */ }
    const how = JMRHYTHM.label(sc);
    const crowd = { great: W("The room roars and stamps for more.", "Sala ryczy i tupie, żeby grać dalej."), good: W("Heads nod, mugs go up.", "Głowy kiwają, kufle idą w górę."),
      shaky: W("A few people clap. Politely.", "Kilka osób klaszcze. Grzecznie."), flop: W("Someone throws a cabbage.", "Ktoś rzuca kapustą.") }[how];
    let text = `${crowd} +${tips} ${W("gold in tips", "złota z napiwków")}${fame ? `, +${fame} ${W("fame", "sławy")}` : ""}.`;
    if (fresh < 1) text += " " + W("(They heard that song here last time.)", "(Tę pieśń słyszeli tu ostatnio.)");
    if (band > 0) text += " " + W("Your party played along.", "Twoja drużyna grała z tobą.");
    if (r >= 4 && sc >= 0.8 && typeof RUMOURS !== "undefined" && RUMOURS.roadLead && rnd() < 0.5) {
      try { const ld = RUMOURS.roadLead(s, town); if (ld && ld.lead) text += ` ${W("A fan leans in after the show:", "Po występie nachyla się fan:")} “${ld.say}”`; } catch (e) { /* no lead */ }
    }
    return { ok: 1, text, tips, fame, sc };
  }

  // ====================================================================== the merchant
  const tradeTown = (town) => (DT.TOWNS[town] ? town : null);
  const depth = (g) => 6 + Math.round(60 / DT.GOODS[g].base);
  const fade = (dt) => Math.pow(0.5, Math.max(0, dt) / DAY);
  function pressure(s, town, g, t = now()) { const e = st(s).mer.pr[town + "|" + g]; return e ? e[0] * fade(t - e[1]) : 0; }
  function push(s, town, g, q, t = now()) {
    const m = st(s).mer, k = town + "|" + g, cap = depth(g) * 3, v = Math.max(-cap, Math.min(cap, pressure(s, town, g, t) + q));
    if (Math.abs(v) < 0.05) delete m.pr[k]; else m.pr[k] = [Math.round(v * 100) / 100, Math.round(t)];
  }
  function local(town, g) { const T = DT.TOWNS[town]; if (!T) return 1; return T.makes.includes(g) ? 0.72 : T.wants.includes(g) ? 1.38 : 1; }
  function wobble(town, g, t) { const r = rng(hash(town + "|" + g + "|" + dayOf(t))); r(); return 0.9 + 0.2 * r(); }
  /* world events: [mult, why EN, why PL] */
  function events(town, g, t) {
    const out = [];
    try { if (typeof FEST !== "undefined" && FEST.active && FEST.active(t * 1000) && ["mead", "wine", "honey"].includes(g)) out.push([1.2, "a festival", "święto"]); } catch (e) { /* fine */ }
    try { const r = typeof WEVENTS !== "undefined" && WEVENTS.activeRaid ? WEVENTS.activeRaid(t) : null; if (r && r.town === town && ["tools", "timber"].includes(g)) out.push([1.3, "rebuilding after a dragon", "odbudowa po smoku"]); } catch (e) { /* fine */ }
    try { if (typeof WEVENTS !== "undefined" && WEVENTS.season && WEVENTS.season(t) === "winter" && g === "furs") out.push([1.15, "winter", "zima"]); } catch (e) { /* fine */ }
    return out;
  }
  const MINP = 0.45, MAXP = 2.0, PUSHK = 0.3;
  function price(s, town, g, t = now(), extra = 0) {
    const base = DT.GOODS[g].base, ev = events(town, g, t).reduce((a, x) => a * x[0], 1);
    const p = pressure(s, town, g, t) + extra, pm = 1 + PUSHK * Math.tanh(p / depth(g));
    return base * Math.max(MINP, Math.min(MAXP, local(town, g) * wobble(town, g, t) * ev * pm));
  }
  const spread = (s) => Math.min(0.1, pf(s, "jmspread") + (rank(s, "merchant") >= 4 ? 0.03 : 0));
  const buyAt = (s, town, g, k = 0, t = now()) => Math.max(1, Math.round(price(s, town, g, t, k) * 1.05 * (1 - spread(s))));
  /* [qa5] selling stays below buying only where the town sells that good (no buy-and-sell-back loop): elsewhere the cap made
     Market Sense sell cheap goods for less (salt 15 → 14), because the perk's lower buy price pulled the cap down */
  const sellAt = (s, town, g, k = 0, t = now()) => { const v = Math.max(1, Math.round(price(s, town, g, t, -k) * 0.95 * (1 + spread(s))));
    return forSale(town, t).includes(g) ? Math.min(buyAt(s, town, g, -k, t) - 1, v) : Math.min(Math.max(1, Math.round(price(s, town, g, t, -k) * 1.05)) - 1, v); };
  /* what this town sells: what it makes, plus one other good as today's deal */
  function forSale(town, t = now()) {
    const T = DT.TOWNS[town]; if (!T) return [];
    const others = Object.keys(DT.GOODS).filter((g) => !T.makes.includes(g) && !T.wants.includes(g));
    const deal = others[hash(town + "|deal|" + dayOf(t)) % others.length];
    return [...T.makes, deal];
  }
  const cap = (s) => DT.CARTS[st(s).mer.cart].cap + Math.round(pf(s, "jmcap"));
  const load = (s) => Object.values(st(s).mer.cargo).reduce((a, c) => a + (c[0] || 0), 0);
  function ledger(s, e) { const m = st(s).mer; m.ledger.unshift({ t: Math.round(now()), ...e }); m.ledger = m.ledger.slice(0, 20); }
  function buy(s, g, n = 1, t = now()) {
    const town = s.location;
    if (!inTown(s) || !tradeTown(town)) return { err: W("Trade goods are bought at a trading post in town.", "Towary kupuje się w faktorii w mieście.") };
    if (!DT.GOODS[g] || !forSale(town, t).includes(g)) return { err: W("They don't sell that here.", "Tu tego nie sprzedają.") };
    n = Math.max(1, Math.min(Math.floor(n) || 1, cap(s) - load(s)));
    if (load(s) >= cap(s)) return { err: W("Your cart is full.", "Twój wóz jest pełny.") };
    let cost = 0, k = 0;
    for (; k < n; k++) { const p = buyAt(s, town, g, k, t); if ((s.gold || 0) < cost + p) break; cost += p; }
    if (!k) return { err: `${W("A crate costs", "Skrzynia kosztuje")} ${buyAt(s, town, g, 0, t)} ${W("gold", "złota")}.` };
    s.gold -= cost; push(s, town, g, k, t);
    const m = st(s).mer, c = m.cargo[g] || [0, 0]; m.cargo[g] = [c[0] + k, Math.round((c[1] * c[0] + cost) / (c[0] + k) * 100) / 100];
    ledger(s, { k: "buy", g, n: k, gold: -cost, town });
    return { ok: 1, text: `${W("Bought", "Kupione")}: ${k} × ${L(DT.GOODS[g].name)} (−${cost} ${W("gold", "złota")}).`, n: k, cost };
  }
  function sell(s, g, n = 1, t = now()) {
    const town = s.location, m = st(s).mer, c = m.cargo[g];
    if (!inTown(s) || !tradeTown(town)) return { err: W("Crates are sold at a trading post in town.", "Skrzynie sprzedaje się w faktorii w mieście.") };
    if (!c || !c[0]) return { err: W("You have no crates of that.", "Nie masz takich skrzyń.") };
    n = Math.max(1, Math.min(Math.floor(n) || 1, c[0]));
    let got = 0; for (let k = 0; k < n; k++) got += sellAt(s, town, g, k, t);
    const profit = Math.round(got - c[1] * n);
    s.gold = (s.gold || 0) + got; push(s, town, g, -n, t);
    c[0] -= n; if (c[0] <= 0) delete m.cargo[g];
    m.sold[g] = (m.sold[g] || 0) + n; m.soldAt[town + "|" + g] = (m.soldAt[town + "|" + g] || 0) + n; m.moved += n;
    if (!m.towns.includes(town)) m.towns.push(town);
    if (profit > 0) { m.profit += profit; m.pts += profit / 40; m.best = Math.max(m.best, profit); }
    ledger(s, { k: "sell", g, n, gold: got, town, p: profit });
    try { G.useSkill(s, "Mercantile", 3 + n); } catch (e) { /* fine */ }
    return { ok: 1, text: `${W("Sold", "Sprzedane")}: ${n} × ${L(DT.GOODS[g].name)} (+${got} ${W("gold", "złota")}, ${profit >= 0 ? W("profit", "zysk") : W("loss", "strata")} ${Math.abs(profit)}).`, got, profit };
  }
  function buyCart(s) {
    const m = st(s).mer, nx = DT.CARTS[m.cart + 1];
    if (!nx) return { err: W("You already have the best wagon there is.", "Masz już najlepszy wóz, jaki istnieje.") };
    if (!inTown(s) || !tradeTown(s.location)) return { err: W("Carts are sold at a trading post.", "Wozy sprzedaje się w faktorii.") };
    if (rank(s, "merchant") < nx.rank) return { err: `${W("Needs merchant rank", "Wymaga rangi kupieckiej")} ${nx.rank} (${rankName("merchant", nx.rank)}).` };
    if ((s.gold || 0) < nx.cost) return { err: `${W("It costs", "Kosztuje")} ${nx.cost} ${W("gold", "złota")}.` };
    s.gold -= nx.cost; m.cart++;
    ledger(s, { k: "cart", gold: -nx.cost, town: s.location });
    return { ok: 1, text: `${W("Your new ride", "Twój nowy wóz")}: ${L(nx.name)} (${nx.cap} ${W("crates", "skrzyń")}).` };
  }
  /* best runs from here: goods sold here and where they fetch most (fresh prices) */
  function runs(s, town = s.location, n = 3, t = now()) {
    if (!tradeTown(town)) return [];
    const out = [];
    for (const g of forSale(town, t)) {
      const b = buyAt(s, town, g, 0, t); let best = null;
      for (const to of Object.keys(DT.TOWNS)) if (to !== town) { const p = sellAt(s, to, g, 0, t); if (!best || p > best.p) best = { p, to }; }
      if (best && best.p > b) out.push({ g, buy: b, sell: best.p, to: best.to, profit: best.p - b });
    }
    return out.sort((a, b) => b.profit - a.profit).slice(0, n);
  }
  // ---- caravan contracts
  const CON_DUE = 1.5 * DAY;
  function conOffers(s, town = s.location, t = now()) {
    const r = rank(s, "merchant"); if (r < 2 || !tradeTown(town)) return [];
    const d = dayOf(t), R = rng(hash((s.id || "") + "|con|" + town + "|" + d)), m = st(s).mer, out = [];
    const dests = Object.keys(DT.TOWNS).filter((x) => x !== town && typeof WORLD !== "undefined" && WORLD.places[x] && G.pxDist(WORLD.places[town], WORLD.places[x]) > 150).sort();
    for (let i = 0; i < (r >= 3 ? 3 : 2) && dests.length; i++) {
      const to = dests[Math.floor(R() * dests.length)], gi = Math.floor(R() * DT.CON_GIVERS.length), risky = r >= 3 && i === 2;
      const goods = DT.TOWNS[town].makes, g = goods[Math.floor(R() * goods.length)];
      const key = `con|${town}|${to}|${gi}|${d}|${i}`;
      if (m.con && m.con.key === key) continue;
      if (st(s).mem.some((x) => x.k === key)) continue;
      const dist = G.pxDist(WORLD.places[town], WORLD.places[to]);
      const pay = Math.round((25 + dist / 5.5) * (1 + 0.15 * (r - 2)) * (risky ? 1.6 : 1) * (1 + pf(s, "jmcon")));
      out.push({ key, from: town, to, gi, g, n: 4 + Math.floor(R() * 5), pay, risky });
    }
    return out;
  }
  function conTake(s, key, t = now()) {
    const m = st(s).mer;
    if (m.con) return { err: W("Finish the contract you have first.", "Najpierw skończ kontrakt, który masz.") };
    const o = conOffers(s, s.location, t).find((x) => x.key === key); if (!o) return { err: W("That contract is gone.", "Tego kontraktu już nie ma.") };
    m.con = { ...o, t, amb: 0, lost: 0 };
    st(s).mem.push({ k: key, t }); st(s).mem = st(s).mem.filter((x) => t - x.t < MEM_DAYS * DAY).slice(-MEM_N);
    return { ok: 1, text: `${W("Contract signed: take the wagon to", "Kontrakt podpisany: zaprowadź wóz do")} ${PN(o.to)}. ${W("It's in your Journal.", "Masz go w Dzienniku.")}` };
  }
  const conPay = (c) => Math.round(c.pay * Math.max(0, 1 - c.lost / 3));
  function conDeliver(s, t = now()) {
    const m = st(s).mer, c = m.con;
    if (!c) return { err: W("You have no contract.", "Nie masz kontraktu.") };
    if (s.location !== c.to || !inTown(s)) return { err: `${W("The wagon goes to", "Wóz jedzie do")} ${PN(c.to)}.` };
    const pay = conPay(c);
    s.gold = (s.gold || 0) + pay; m.con = null; m.cons++; if (c.risky) m.risky++;
    m.pts += (c.risky ? 7 : 4) * (pay / Math.max(1, c.pay));
    ledger(s, { k: "con", g: c.g, n: c.n, gold: pay, town: c.to });
    return { ok: 1, text: `${W("The wagon rolls in. The factor counts the crates and pays you", "Wóz wtacza się do miasta. Faktor liczy skrzynie i płaci ci")} ${pay} ${W("gold", "złota")}.${c.lost ? " " + W("(Some crates were stolen on the way.)", "(Część skrzyń skradziono po drodze.)") : ""}` };
  }
  function conDrop(s) { const m = st(s).mer; if (!m.con) return { err: W("You have no contract.", "Nie masz kontraktu.") }; m.con = null; return { ok: 1, text: W("You hand the wagon to someone else. The guild won't be pleased.", "Oddajesz wóz komuś innemu. Cech nie będzie zadowolony.") }; }
  function conExpire() { return false; }   // [journal] a signed contract never runs out (owner: no expiry on taken jobs)
  /* engine.js rollEncounter: bandits after the contract's wagon -> an encounter or null */
  function roadFoe(s, t = now(), rnd = Math.random) {
    const c = s.jmod && s.jmod.mer && s.jmod.mer.con; if (!c || !s.trip) return null;
    const max = c.risky ? 2 : 1; if (c.amb >= max) return null;
    if (rnd() > (c.risky ? 0.6 : 0.35) * (1 - Math.min(0.8, pf(s, "jmrisk")))) return null;
    c.amb++;
    const txt = DT.AMBUSH[Math.floor(rnd() * DT.AMBUSH.length)];
    return { name: "Wagon robbers", danger: c.risky ? "high" : "medium", level: Math.max(5, s.level || 1), tags: ["humanoid"], health: c.risky ? 110 : 80, damage: c.risky ? 17 : 13,
      gold: [20, 70], jmAmb: 1, text: L(txt) };
  }
  /* engine.js: you ran from the robbers -> they take a third of the crates */
  function onFlee(s, e) { const c = s.jmod && s.jmod.mer && s.jmod.mer.con; if (!e || !e.jmAmb || !c) return ""; c.lost = Math.min(3, c.lost + 1); return W("The robbers grab some of the crates.", "Rabusie porywają część skrzyń."); }
  // ---- a share in a trading house (rank 5)
  function buyShare(s, t = now()) {
    const m = st(s).mer, town = s.location;
    if (rank(s, "merchant") < 5) return { err: W("Only a Merchant Prince is offered a share.", "Udział proponuje się tylko Księciu kupców.") };
    if (!inTown(s) || !tradeTown(town)) return { err: W("Shares are bought at a trading post.", "Udziały kupuje się w faktorii.") };
    if (m.shares[town]) return { err: W("You already own a share here.", "Masz już tu udział.") };
    if (Object.keys(m.shares).length >= DT.SHARE.max) return { err: W(`You can hold ${DT.SHARE.max} shares at most.`, `Możesz mieć najwyżej ${DT.SHARE.max} udziały.`) };
    if ((s.gold || 0) < DT.SHARE.cost) return { err: `${W("A share costs", "Udział kosztuje")} ${DT.SHARE.cost} ${W("gold", "złota")}.` };
    s.gold -= DT.SHARE.cost; m.shares[town] = { t, paid: t };
    ledger(s, { k: "share", gold: -DT.SHARE.cost, town });
    return { ok: 1, text: `${W("You now own a share of the trading house in", "Masz teraz udział w domu handlowym:")} ${PN(town)}. ${W("It pays you every day.", "Płaci ci codziennie.")}` };
  }
  function dividends(s, t = now()) {
    let g = 0;
    for (const sh of Object.values(st(s).mer.shares)) g += Math.floor(Math.min(DT.SHARE.keepDays, (t - sh.paid) / DAY)) * DT.SHARE.perDay;
    return g;
  }
  function collect(s, t = now()) {
    const g = dividends(s, t); if (!g) return { err: W("Nothing to collect yet. It pays once a day.", "Na razie nic do odebrania. Płaci raz dziennie.") };
    if (!inTown(s) || !tradeTown(s.location)) return { err: W("Collect it at a trading post.", "Odbierz to w faktorii.") };
    for (const sh of Object.values(st(s).mer.shares)) { const d = Math.floor((t - sh.paid) / DAY); sh.paid = d > DT.SHARE.keepDays ? t : sh.paid + d * DAY; }
    s.gold = (s.gold || 0) + g; ledger(s, { k: "div", gold: g, town: s.location });
    return { ok: 1, text: `${W("Your share of the profits:", "Twój udział w zyskach:")} +${g} ${W("gold", "złota")}.` };
  }

  // ====================================================================== career jobs
  const MAX_JOBS = Infinity, MEM_DAYS = 20, MEM_N = 160;   // [journal] no cap on career jobs (owner: jobs unlimited)
  function counter(s, c, k) {
    const j = st(s);
    if (c === "bard") return j.bard[k] || 0;
    if (c === "merchant") return k === "towns" ? j.mer.towns.length : (j.mer[k] || 0);
    const h = hmod(s);
    if (k === "skins") return h.skins || 0;
    if (k === "bounties") return h.bdone || 0;
    if (k === "legend") return legendKills(s);
    if (k === "wall") return (h.wall || []).length;
    return 0;
  }
  function measure(s, c, task, p) {
    const kind = task.kind, j = st(s);
    if (kind.startsWith("c:")) return counter(s, c, kind.slice(2));
    if (kind.startsWith("x:")) return counter(s, c, kind.slice(2));
    if (kind === "town:venue") return j.bard.venues[p.t] || 0;
    if (kind === "good:sold") return j.mer.sold[p.g] || 0;
    if (kind === "goodtown:sold") return j.mer.soldAt[p.t + "|" + p.g] || 0;
    if (kind === "hand:prime") return (s.inv || []).filter((r) => /^pelt_prime_/.test(r.item) && !r.stolen).reduce((a, r) => a + r.qty, 0);
    if (kind === "hand:white") return count(s, "pelt_white");
    return 0;
  }
  const absolute = (task) => /^(hand:|x:wall)/.test(task.kind);
  const taskOf = (c, id) => DT.JOBS[c].tasks.find((x) => x.id === id);
  function progress(s, job) {
    const task = taskOf(job.c, job.task); if (!task) return { have: 0, need: 1 };
    const v = measure(s, job.c, task, job.p), have = absolute(task) ? v : v - (job.base || 0);
    return { have: Math.max(0, Math.min(job.n, have)), need: job.n };
  }
  /* taken within the last 20 days (before today: today's board doesn't reshuffle when you take a job) */
  function remembered(s, key, t, d0 = Infinity) { return st(s).mem.some((x) => x.k === key && x.t < d0 && t - x.t < MEM_DAYS * DAY); }
  const dayStart = (t) => { try { return t - (G.clock(t).hour / 24) * DAY; } catch (e) { return Math.floor(t / DAY) * DAY; } };
  /* the town this job is about (tour / bring), seeded */
  function paramsFor(c, task, town, R) {
    const p = {};
    if (task.kind === "town:venue") {
      const inns = Object.keys((typeof TOWNS !== "undefined" && TOWNS.INNS) || {}).filter((x) => x !== town && typeof WORLD !== "undefined" && WORLD.places[x]).sort();
      p.t = inns[Math.floor(R() * inns.length)] || "Whiterun";
    }
    if (task.kind === "good:sold") { const gs = Object.keys(DT.GOODS); p.g = gs[Math.floor(R() * gs.length)]; }
    if (task.kind === "goodtown:sold") {
      const ts = Object.keys(DT.TOWNS).filter((x) => x !== town).sort(); p.t = ts[Math.floor(R() * ts.length)];
      const w = DT.TOWNS[p.t].wants; p.g = w[Math.floor(R() * w.length)];
    }
    return p;
  }
  function jobText(c, job) {
    const task = taskOf(c, job.task);
    return fill(L(task.text), { n: job.n, t: job.p.t ? PN(job.p.t) : "", g: job.p.g ? L(DT.GOODS[job.p.g].name).toLowerCase() : "" });
  }
  function offers(s, c, town = s.location, t = now()) {
    if (!DT || !DT.JOBS[c] || !town) return [];
    if (c === "bard" && !st(s).bard.joined) return [];
    const d0 = dayStart(t);
    const r = rank(s, c), J = DT.JOBS[c], d = dayOf(t), R = rng(hash((s.id || "") + "|" + c + "|" + town + "|" + d)), out = [], j = st(s);
    /* [qa_top] never offer a job this hero can't finish: "learn a new song" once every song is known, "sell in N
       different towns" with fewer than N trading towns left where you've never sold */
    const ni0 = Math.min(2, Math.floor((r - 1) / 2));
    const doable = (x) => (x.kind === "c:learned" ? Object.keys(DT.SONGS).some((k) => !knows(s, k))
      : x.kind === "c:towns" ? Object.keys(DT.TOWNS).filter((tw) => !j.mer.towns.includes(tw)).length >= x.n[ni0] : true);
    const tasks = J.tasks.filter((x) => x.rank <= r && doable(x));
    if (!tasks.length) return [];
    for (let tries = 0; tries < 30 && out.length < 2; tries++) {
      const gi = Math.floor(R() * J.givers.length), task = tasks[Math.floor(R() * tasks.length)], ti = Math.floor(R() * J.twists.length);
      const key = `${c}|${gi}|${task.id}|${ti}`;
      if (out.some((o) => o.key === key || o.task === task.id) || remembered(s, key, t, d0)) continue;
      const ni = Math.min(2, Math.floor((r - 1) / 2)), tw = J.twists[ti];
      const pay = Math.round(task.pay * (1 + 0.25 * (r - 1)) * tw.pay * (1 + 0.3 * ni) * (1 + (c === "hunter" ? pf(s, "jmhjob") : 0)) * (1 + pf(s, "job") * 0.5));
      out.push({ key, c, gi, task: task.id, ti, n: task.n[ni], pay, pts: Math.max(1, task.pts + tw.pts), p: paramsFor(c, task, town, R), from: town });
    }
    /* the board is the same all day: what you took today just leaves it */
    return out.filter((o) => !j.jobs.some((x) => x.key === o.key) && !j.mem.some((x) => x.k === o.key && x.t >= d0));
  }
  function takeJob(s, c, key, t = now()) {
    const j = st(s);
    if (!inTown(s)) return { err: W("Jobs are taken in town.", "Roboty bierze się w mieście.") };
    const o = offers(s, c, s.location, t).find((x) => x.key === key); if (!o) return { err: W("That job is gone.", "Tej roboty już nie ma.") };
    const task = taskOf(c, o.task);
    const job = { ...o, id: `${c}-${Math.floor(t)}-${hash(key) % 997}`, t, base: absolute(task) ? 0 : measure(s, c, task, o.p) };
    j.jobs.push(job); j.mem.push({ k: key, t }); j.mem = j.mem.filter((x) => t - x.t < MEM_DAYS * DAY).slice(-MEM_N);
    return { ok: 1, text: `${W("Job taken", "Robota przyjęta")}: ${jobText(c, job)} ${W("It's in your Journal.", "Masz ją w Dzienniku.")}` };
  }
  function handIn(s, id) {
    const j = st(s), job = j.jobs.find((x) => x.id === id);
    if (!job) return { err: W("That job is over.", "Ta robota już się skończyła.") };
    if (!atGiver(s, job)) return { err: `${W("Hand it in to", "Oddaj ją:")} ${giverOf(job)} (${PN(job.from)}).` };   // [journal] the one who gave you the job pays
    const p = progress(s, job); if (p.have < p.need) return { err: `${W("Not yet:", "Jeszcze nie:")} ${p.have}/${p.need}.` };
    const task = taskOf(job.c, job.task), tw = DT.JOBS[job.c].twists[job.ti];
    if (task.kind === "hand:white") takeN(s, "pelt_white", job.n);
    if (task.kind === "hand:prime") { let left = job.n; for (const r of (s.inv || []).filter((x) => /^pelt_prime_/.test(x.item) && !x.stolen)) { if (left <= 0) break; const k = Math.min(left, r.qty); G.take(s, r.id, k); left -= k; } }
    s.gold = (s.gold || 0) + job.pay + (tw.gold || 0);
    if (job.c === "bard") j.bard.fame += job.pts; else if (job.c === "merchant") j.mer.pts += job.pts; else j.hunt.pts += job.pts;
    let extra = "";
    if (tw.item === "sheet") { const k = sheetLoot(s, 3); if (k) { G.give(s, "jm_sheet_" + k, 1); extra = ` +${itemName("jm_sheet_" + k)}.`; } }
    else if (tw.item && typeof D !== "undefined" && D.ITEMS[tw.item]) { G.give(s, tw.item, 1); extra = ` +${itemName(tw.item)}.`; }
    j.jobs = j.jobs.filter((x) => x !== job); j.done++;
    return { ok: 1, text: `${W("Job done", "Robota wykonana")}: ${jobText(job.c, job)} +${job.pay + (tw.gold || 0)} ${W("gold", "złota")}, +${job.pts} ${W(job.c === "bard" ? "fame" : job.c === "merchant" ? "standing" : "renown", job.c === "bard" ? "sławy" : job.c === "merchant" ? "uznania" : "renomy")}.${extra}` };
  }
  function dropJob(s, id) { const j = st(s), n = j.jobs.length; j.jobs = j.jobs.filter((x) => x.id !== id); return j.jobs.length < n ? { ok: 1, text: W("You let that job go.", "Odpuszczasz tę robotę.") } : { err: W("That job is over.", "Ta robota już się skończyła.") }; }
  const giverOf = (job) => L(DT.JOBS[job.c].givers[job.gi]);
  const atGiver = (s, job) => inTown(s) && (!job.from || s.location === job.from);
  const twistOf = (job) => L(DT.JOBS[job.c].twists[job.ti].text);
  const CAREER_NAME = { bard: ["Bard", "Bard"], merchant: ["Merchant", "Kupiec"], hunter: ["Hunter", "Myśliwy"] };

  // ====================================================================== loot: song sheets and instruments from people on the road
  function sheetLoot(s, maxTier, rnd = Math.random) {
    const pool = Object.keys(DT.SONGS).filter((k) => DT.SONGS[k].tier <= maxTier);
    const fresh = pool.filter((k) => !knows(s, k) && !count(s, "jm_sheet_" + k));
    const from = fresh.length ? fresh : pool;
    return from[Math.floor(rnd() * from.length)] || null;
  }
  function loot(s, e, rnd = Math.random) {
    if (!e || !DT || !(e.tags || []).includes("humanoid")) return [];
    const lv = e.level || s.level || 1, maxT = lv < 10 ? 2 : lv < 25 ? 3 : 4, out = [];
    if (rnd() < 0.04) { const k = sheetLoot(s, maxT, rnd); if (k) { G.give(s, "jm_sheet_" + k, 1); out.push(D.ITEMS["jm_sheet_" + k].name); } }
    if (rnd() < 0.01) { const ids = Object.keys(DT.INSTR).filter((id) => DT.INSTR[id].tier <= maxT); const id = ids[Math.floor(rnd() * ids.length)]; if (id) { G.give(s, id, 1); out.push(D.ITEMS[id].name); } }
    return out;
  }

  // ====================================================================== perks from ranks (perkfx.js asks)
  let pfxKey = "", pfxVal = [];
  function pfx(s) {
    if (!s || !s.jmod) return [];
    const r = { b: s.jmod.bard && s.jmod.bard.joined ? rank(s, "bard") : 0, m: rank(s, "merchant"), h: rank(s, "hunter") }, key = `${r.b}${r.m}${r.h}`;
    if (key === pfxKey) return pfxVal;
    const out = [];
    if (r.b >= 2) out.push(["inn", 0.1, {}]);
    if (r.b >= 3) out.push(["price", 0.03, {}]);
    if (r.b >= 5) out.push(["price", 0.03, {}]);
    if (r.h >= 2) out.push(["hmtrack", 0.25, {}]);
    if (r.h >= 3) out.push(["hmprice", 0.1, {}], ["hmbounty", 0.1, {}]);
    if (r.h >= 4) out.push(["out", 0.05, { tag: ["beast"] }]);
    if (r.h >= 5) out.push(["hmwall", 1, {}]);
    pfxKey = key; pfxVal = out;
    return out;
  }
  /* huntmod.js handIn: one more bounty done */
  function onBounty(s) { const h = s.hmod; if (h) h.bdone = (h.bdone || 0) + 1; }
  const cardBits = (s) => (s.jmod && s.jmod.bard && s.jmod.bard.lastGig ? { jmGig: s.jmod.bard.lastGig } : {});

  // ====================================================================== the Journal (npctasks.js)
  function hookTasks() {
    if (typeof NPCTASKS === "undefined") return;
    NPCTASKS.register("jmjobs", (S) => {
      if (!S.jmod) return [];
      const j = st(S), out = [], here = inTown(S);
      for (const job of j.jobs) {
        const p = progress(S, job), task = taskOf(job.c, job.task);
        out.push({ key: `jm:${job.id}`, title: `${W(...CAREER_NAME[job.c])}: ${jobText(job.c, job)}`, giver: giverOf(job), giverPic: () => "", from: job.from,
          objective: jobText(job.c, job), text: twistOf(job), prog: { have: p.have, need: p.need }, reward: `${job.pay} ${W("gold", "złota")}`,
          place: job.p.t && task && /town/.test(task.kind) ? job.p.t : null, tab: "active", cat: W("Jobs", "Roboty"),
          abandon: (s) => { const r = dropJob(s, job.id); return r.err ? { err: r.err } : r.text; },
          ready: p.have >= p.need, giverAt: job.from, act: atGiver(S, job) && p.have >= p.need ? { label: W("Hand it in", "Oddaj"), run: (s) => { const r = handIn(s, job.id); return r.err ? { err: r.err } : r.text; } } : null });
      }
      const c = j.mer.con;
      if (c) out.push({ key: `jmc:${c.key}`, title: `${W("Caravan contract", "Kontrakt karawanowy")}: ${PN(c.from)} → ${PN(c.to)}`, giver: L(DT.CON_GIVERS[c.gi]), giverPic: () => "", from: c.from,
        objective: `${W("Take the wagon to", "Zaprowadź wóz do")} ${PN(c.to)} (${c.n} × ${L(DT.GOODS[c.g].name).toLowerCase()}).${c.risky ? " " + W("Risky road.", "Ryzykowna droga.") : ""}`,
        text: c.lost ? W("Robbers took some crates. You'll be paid less.", "Rabusie zabrali część skrzyń. Dostaniesz mniej.") : "", prog: null, due: null, reward: `${conPay(c)} ${W("gold", "złota")}`,
        place: c.to, tab: "active", cat: W("Contracts", "Kontrakty"), abandon: (s) => conDrop(s).text,
        act: S.location === c.to && here ? { label: W("Deliver", "Dostarcz"), run: (s) => { const r = conDeliver(s); return r.err ? { err: r.err } : r.text; } } : null });
      return out;
    });
  }

  // ====================================================================== pacing: careers open as you go (owner: "content should arrive gradually")
  /* A hero made after the progression build (S.flk, featlock.js) starts with no career menus. Each career opens at a level,
     or earlier the first time the hero meets it; then one short "New: …" card (rewards.js queues them, never stacked).
     Old heroes (no S.flk) and Settings → Guidance → "Show all features" see everything. Ranks open with play as before.
       bard      level 6, or: in Solitude (the Hall of Voices), in an inn town in the evening, or carrying a song sheet / instrument
       merchant  level 5, or: in a town while a caravan stands there, after guarding a caravan, or owning a cart
       hunter    level 4, or: 3 animals skinned, or a lodge bounty taken or done */
  const OPEN_LV = { bard: 6, merchant: 5, hunter: 4 };
  const gated = (S) => !!(S && S.flk && typeof S.flk === "object") && !(typeof FEATLOCK !== "undefined" && FEATLOCK.showAll && FEATLOCK.showAll());
  const hourOf = (t) => { try { return G.clock(t).hour; } catch (e) { return 12; } };
  function met(S, c, t = now()) {
    if ((S.level || 1) >= OPEN_LV[c]) return true;
    if (typeof FEATLOCK !== "undefined" && FEATLOCK.inIntro && FEATLOCK.inIntro(S)) return false;
    const town = inTown(S) ? S.location : null, h = S.hmod || {};
    if (c === "bard") return town === DT.HALL_TOWN || (!!town && !!(typeof TOWNS !== "undefined" && TOWNS.INNS && TOWNS.INNS[town]) && hourOf(t) >= 18)
      || (S.inv || []).some((r) => /^jm_(sheet_|drum|lute|flute|fiddle)/.test(r.item));
    if (c === "merchant") { let cv = false; try { cv = !!town && typeof ECON !== "undefined" && ECON.caravanGoods(town, t).some((x) => x.here); } catch (e) { /* fine */ } return cv || !!(S.cvDone || S.caravanDone || S.cart); }
    return (h.skins || 0) >= 3 || (h.bdone || 0) > 0 || (Array.isArray(h.bnt) && h.bnt.length > 0);
  }
  function careerOpen(S, c) {
    if (!gated(S)) return true;
    const o = S.jmod && S.jmod.open; return !!(o && o[c]);
  }
  const NEW = {
    bard: [["Bard's stage", "Scena barda"], ["Play at inns for tips and fame. Join the Hall of Voices in {hall} first.", "Graj w karczmach za napiwki i dla sławy. Najpierw wstąp do Sali Głosów w {hall}."]],
    merchant: [["Trading post", "Faktoria"], ["Buy crates where they're made, sell them where they're wanted. Area tab → Trading post, in trading towns.", "Kupuj skrzynie tam, gdzie się je robi, sprzedawaj tam, gdzie ich chcą. Zakładka Okolica → Faktoria, w miastach handlowych."]],
    hunter: [["Hunter ranks", "Rangi myśliwego"], ["The hunters' lodge now keeps your renown: ranks with real bonuses, and lodge jobs.", "Chata myśliwych liczy teraz twoją renomę: rangi z prawdziwymi bonusami i roboty dla chaty."]],
  };
  /* ui tick: open what the hero has met -> the careers opened now */
  function meet(S, t = now()) {
    if (!S || !DT || !gated(S)) return [];
    const j = st(S), o = (j.open = j.open || {}), out = [];
    for (const c of CAREERS) if (!o[c] && met(S, c, t)) {
      o[c] = Math.round(t); out.push(c);
      try { const [n, l] = NEW[c], cd = { kind: "unlock", key: "jm:" + c, kicker: W("New", "Nowe"), title: W(...n), line: WH(...l), text: WH(...l) };   // [qa4] waits in the pacing queue
        if (typeof FEATLOCK !== "undefined" && FEATLOCK.card) FEATLOCK.card(S, cd); else if (typeof REWARDS !== "undefined" && REWARDS.push) REWARDS.push(cd); } catch (e) { /* cards are optional */ }
    }
    return out;
  }

  // ====================================================================== screens
  const bar = (have, need) => `<div class="jm-bar"><i style="width:${Math.round(Math.max(0, Math.min(1, need ? have / need : 1)) * 100)}%"></i></div>`;
  function careerCard(s, c, esc) {
    const r = rank(s, c), p = points(s, c), R = DT.RANKS[c], nx = R[r];
    const unit = c === "bard" ? W("fame", "sławy") : c === "merchant" ? W("standing", "uznania") : W("renown", "renomy");
    return `<div class="jm-card"><div class="jm-rank"><b>${esc(rankName(c, r))}</b><span>${esc(W("Rank", "Ranga"))} ${r}/5 · ${p} ${esc(unit)}</span></div>
      ${nx ? `${bar(p - R[r - 1].at, nx.at - R[r - 1].at)}<p class="sub">${esc(W("Next", "Dalej"))}: ${esc(L(nx.name))} (${nx.at}) — ${esc(L(DT.RANK_GIFTS[c][r]))}</p>` : `<p class="sub">${esc(W("The top of the ladder.", "Szczyt drabiny."))}</p>`}
      <p class="sub">${esc(L(DT.RANK_GIFTS[c][r - 1]))}</p></div>`;
  }
  function jobsHTML(s, c, esc) {
    const j = st(s), mine = j.jobs.filter((x) => x.c === c), offer = offers(s, c);
    const row = (job, own) => { const p = own ? progress(s, job) : null;
      return `<div class="item jm-job"><div class="t">${esc(jobText(c, job))}<span>${esc(giverOf(job))} · ${esc(twistOf(job))}</span>${own ? `<span>${p.have}/${p.need}</span>${bar(p.have, p.need)}` : ""}</div>
        ${own ? (p.have >= p.need && atGiver(s, job) ? `<button class="btn sm pri" data-act="jobsmod" data-op="jhand" data-id="${esc(job.id)}">${esc(W("Hand in", "Oddaj"))} +${job.pay}</button>` : p.have >= p.need ? `<span class="jr-ready">${esc(W("Ready: go back to", "Gotowe: wróć do"))} ${esc(PN(job.from))}</span>` : `<button class="btn sm" data-act="jobsmod" data-op="jdrop" data-id="${esc(job.id)}">${esc(W("Drop", "Porzuć"))}</button>`)
          : `<button class="btn sm" data-act="jobsmod" data-op="jtake" data-c="${c}" data-id="${esc(job.key)}">${esc(W("Take", "Weź"))} · ${job.pay}</button>`}</div>`; };
    return `<h3>${esc(W("Jobs", "Roboty"))}</h3>${mine.map((x) => row(x, true)).join("")}${offer.map((x) => row(x, false)).join("") || (mine.length ? "" : `<p class="sub">${esc(W("Nothing new today.", "Dziś nic nowego."))}</p>`)}`;
  }
  const banner = (key, file, esc) => { const u = (typeof ARTFALL !== "undefined" && ARTFALL.url(key)) || file; return `<div class="jm-banner"><img src="${esc(u)}" alt=""></div>`; };
  let pick = null;   // the song picked on the stage
  function stageHTML(s, ctx, esc) {
    const b = st(s).bard, town = s.location, t = now();
    let body = banner("jm-bard", "road-bard.webp", esc);
    const note = W("Play for tips and fame. Better songs and bigger stages pay more; fame opens city inns, the Hall's stage and the festival.",
      "Graj za napiwki i dla sławy. Lepsze pieśni i większe sceny płacą więcej; sława otwiera karczmy w wielkich miastach, scenę Sali i festiwal.");
    if (!b.joined) {
      body += town === DT.HALL_TOWN ? `<div class="item"><div class="t">${esc(W("Join the Hall of Voices", "Wstąp do Sali Głosów"))}<span>${esc(W("A hand drum, your first song and a place on the Hall's book.", "Bębenek, pierwsza pieśń i miejsce w księdze Sali."))}</span></div><button class="btn sm pri" data-act="jobsmod" data-op="join">${DT.JOIN_FEE} ${esc(W("gold", "złota"))}</button></div>`
        : `<p class="sub">${esc(WH("To play here, join the Hall of Voices in {hall} first. Bards get tips, fame, and a few friends in every town.", "Żeby tu grać, najpierw wstąp do Sali Głosów w {hall}. Bardowie dostają napiwki, sławę i paru przyjaciół w każdym mieście."))}</p>`;
      return { note, body };
    }
    checkRanks(s, true);
    body += careerCard(s, "bard", esc);
    const songs = b.songs.filter((k) => DT.SONGS[k]), it = instrTier(s);
    if (!pick || !songs.includes(pick)) pick = songs.slice().sort((x, y) => DT.SONGS[y].tier - DT.SONGS[x].tier).find((k) => DT.SONGS[k].tier <= it) || songs[0];
    body += `<h3>${esc(W("Your songs", "Twoje pieśni"))}</h3><div class="jm-songs">${songs.map((k) => { const x = DT.SONGS[k], ok = x.tier <= it;
      return `<button class="jm-song${k === pick ? " on" : ""}${ok ? "" : " off"}" data-act="jobsmod" data-op="song" data-id="${k}" aria-pressed="${k === pick}"><b>${esc(L(x.title))}</b><span>${"♪".repeat(x.tier)}${ok ? "" : " · " + esc(W("needs a better instrument", "wymaga lepszego instrumentu"))}</span></button>`; }).join("")}</div>`;
    const band = bandOf(s, ctx);
    if (band.here) body += `<p class="sub">${esc(W("Your party is in the room", "Twoja drużyna jest na sali"))}: ${band.here} (+${Math.round(band.bonus * 100)}% ${esc(W("tips", "napiwków"))}).</p>`;
    body += `<h3>${esc(W("Stages here", "Sceny tutaj"))}</h3>`;
    for (const v of venues(town)) {
      const V = DT.VENUE[v.tier], no = cantPlay(s, town, v.id, pick, t);
      const nm = v.id === "inn" ? `${(typeof TOWNS !== "undefined" && TOWNS.INNS[town]) || ""} · ${L(V.name)}` : L(V.name);
      body += `<div class="item jm-venue"><div class="t">${esc(nm)}<span>${esc(no || W("Ready when you are.", "Zaczynamy, kiedy zechcesz."))}</span></div>
        <div class="jm-btns"><button class="btn sm pri" data-act="jobsmod" data-op="perf" data-id="${v.id}" ${no ? "disabled" : ""}>${esc(W("Perform", "Graj"))}</button><button class="btn sm" data-act="jobsmod" data-op="quick" data-id="${v.id}" ${no ? "disabled" : ""}>${esc(W("Quick show", "Szybki występ"))}</button></div></div>`;
    }
    const sheets = Object.keys(DT.SONGS).filter((k) => count(s, "jm_sheet_" + k));
    if (sheets.length) body += `<h3>${esc(W("Song sheets in your pack", "Karty z pieśniami w plecaku"))}</h3>${sheets.map((k) => `<div class="item"><div class="t">${esc(L(DT.SONGS[k].title))}<span>${"♪".repeat(DT.SONGS[k].tier)} · ${esc(L(DT.SONGS[k].about))}</span></div>${knows(s, k) ? `<span class="sub">${esc(W("Known", "Znana"))}</span>` : `<button class="btn sm" data-act="jobsmod" data-op="learn" data-id="${k}">${esc(W("Learn", "Naucz się"))}</button>`}</div>`).join("")}`;
    if (town === DT.HALL_TOWN) {
      const stock = hallStock(s);
      body += `<h3>${esc(W("The Hall's shop", "Sklep Sali"))}</h3>${stock.instr.map((id) => `<div class="item"><div class="t">${esc(L(DT.INSTR[id].name))}<span>${esc(L(DT.INSTR[id].desc))}</span></div>${count(s, id) ? `<span class="sub">${esc(W("Owned", "Masz"))}</span>` : `<button class="btn sm" data-act="jobsmod" data-op="buyi" data-id="${id}">${DT.INSTR[id].cost}</button>`}</div>`).join("")}
        ${stock.sheets.map((k) => `<div class="item"><div class="t">${esc(L(DT.SONGS[k].title))}<span>${esc(W("Song sheet", "Karta z pieśnią"))} · ${esc(L(DT.SONGS[k].about))}</span></div><button class="btn sm" data-act="jobsmod" data-op="buys" data-id="${k}">${sheetPrice(k)}</button></div>`).join("")}`;
    }
    body += jobsHTML(s, "bard", esc);
    return { note, body };
  }
  function tradeHTML(s, esc) {
    const m = st(s).mer, town = s.location, t = now();
    conExpire(s, t); checkRanks(s, true);
    const note = W("Buy crates where they're made, sell them where they're wanted. Every crate you sell pushes the price down a little, so mix your goods.",
      "Kupuj skrzynie tam, gdzie się je robi, sprzedawaj tam, gdzie ich chcą. Każda sprzedana skrzynia trochę zbija cenę, więc mieszaj towary.");
    const tradeContext = `<div class="jm-trade-atmosphere">${banner("jm-trade", "wev-fest-merchants.webp", esc)}${careerCard(s, "merchant", esc)}</div>`;
    let body = `<div class="jm-trade-flow"><div class="jm-trade-list">`;
    const ev = Object.keys(DT.GOODS).map((g) => [g, events(town, g, t)]).filter((x) => x[1].length);
    if (ev.length) body += `<p class="sub jm-ev">${ev.map(([g, e]) => `▲ ${esc(L(DT.GOODS[g].name))}: ${esc(e.map((x) => (PL() ? x[2] : x[1])).join(", "))}`).join(" · ")}</p>`;
    const T = DT.TOWNS[town];
    body += `<p class="sub">${esc(W("Made here", "Robi się tu"))}: ${esc(T.makes.map((g) => L(DT.GOODS[g].name)).join(", "))}. ${esc(W("Wanted here", "Potrzebne tu"))}: ${esc(T.wants.map((g) => L(DT.GOODS[g].name)).join(", "))}.</p>`;
    body += `<h3>${esc(W("Your cart", "Twój wóz"))}: ${esc(L(DT.CARTS[m.cart].name))} · ${load(s)}/${cap(s)}</h3>`;
    const cargo = Object.entries(m.cargo).filter((x) => x[1][0] > 0);
    body += cargo.length ? cargo.map(([g, c]) => { const p = sellAt(s, town, g, 0, t), d = p - c[1];
      return `<div class="item jm-good"><div class="t">${esc(L(DT.GOODS[g].name))} ×${c[0]}<span>${esc(W("paid", "kupione po"))} ${Math.round(c[1])} · ${esc(W("sells here for", "tu sprzedasz po"))} ${p} <b class="${d >= 0 ? "jm-up" : "jm-down"}">${d >= 0 ? "+" : ""}${Math.round(d)}</b></span></div>
        <div class="jm-btns"><button class="btn sm" data-act="jobsmod" data-op="sell" data-id="${g}" data-n="1">${esc(W("Sell 1", "Sprzedaj 1"))}</button><button class="btn sm pri" data-act="jobsmod" data-op="sell" data-id="${g}" data-n="99">${esc(W("All", "Wszystko"))}</button></div></div>`; }).join("")
      : `<p class="sub">${esc(W("Empty.", "Pusty."))}</p>`;
    const rr = runs(s, town);
    if (rr.length) body += `<p class="sub">${esc(W("Good runs from here", "Dobre trasy stąd"))}: ${rr.map((x) => `${esc(L(DT.GOODS[x.g].name))} → ${esc(PN(x.to))} <b class="jm-up">+${x.profit}</b>`).join(" · ")}</p>`;
    body += `<h3>${esc(W("For sale here", "Na sprzedaż tutaj"))}</h3>${forSale(town, t).map((g) => { const p = buyAt(s, town, g, 0, t), deal = !T.makes.includes(g);
      return `<div class="item jm-good"><div class="t">${esc(L(DT.GOODS[g].name))}<span>${p} ${esc(W("a crate", "za skrzynię"))}${deal ? " · " + esc(W("today's deal", "okazja dnia")) : ""}</span></div>
        <div class="jm-btns"><button class="btn sm" data-act="jobsmod" data-op="buy" data-id="${g}" data-n="1">${esc(W("Buy 1", "Kup 1"))}</button><button class="btn sm pri" data-act="jobsmod" data-op="buy" data-id="${g}" data-n="99">${esc(W("Fill", "Do pełna"))}</button></div></div>`; }).join("")}`;
    body += `</div>${tradeContext}</div>`;
    const nx = DT.CARTS[m.cart + 1];
    if (nx) body += `<div class="item"><div class="t">${esc(W("Upgrade", "Ulepsz"))}: ${esc(L(nx.name))}<span>${nx.cap} ${esc(W("crates", "skrzyń"))} · ${esc(W("rank", "ranga"))} ${nx.rank}</span></div><button class="btn sm" data-act="jobsmod" data-op="cart" ${rank(s, "merchant") >= nx.rank && (s.gold || 0) >= nx.cost ? "" : "disabled"}>${nx.cost}</button></div>`;
    // contracts
    const c = m.con;
    body += `<h3>${esc(W("Caravan contracts", "Kontrakty karawanowe"))}</h3>`;
    if (c) body += `<div class="item"><div class="t">${esc(PN(c.from))} → ${esc(PN(c.to))}<span>${c.n} × ${esc(L(DT.GOODS[c.g].name))} · ${conPay(c)} ${esc(W("gold", "złota"))}${c.risky ? " · " + esc(W("risky", "ryzykowny")) : ""}</span></div>${c.to === town ? `<button class="btn sm pri" data-act="jobsmod" data-op="cdeliver">${esc(W("Deliver", "Dostarcz"))}</button>` : `<button class="btn sm" data-act="jobsmod" data-op="cdrop">${esc(W("Drop", "Porzuć"))}</button>`}</div>`;
    else if (rank(s, "merchant") < 2) body += `<p class="sub">${esc(W("The guilds trust traders from rank 2 (Trader).", "Cechy ufają handlarzom od rangi 2 (Handlarz)."))}</p>`;
    else body += conOffers(s, town, t).map((o) => `<div class="item"><div class="t">${esc(W("To", "Do"))}: ${esc(PN(o.to))}<span>${esc(L(DT.CON_GIVERS[o.gi]))} · ${o.n} × ${esc(L(DT.GOODS[o.g].name))}${o.risky ? " · " + esc(W("risky road", "ryzykowna droga")) : ""}</span></div><button class="btn sm" data-act="jobsmod" data-op="ctake" data-id="${esc(o.key)}">${esc(W("Sign", "Podpisz"))} · ${o.pay}</button></div>`).join("") || `<p class="sub">${esc(W("Nothing today.", "Dziś nic."))}</p>`;
    // shares
    if (rank(s, "merchant") >= 5 || Object.keys(m.shares).length) {
      const dv = dividends(s, t);
      body += `<h3>${esc(W("Trading house shares", "Udziały w domach handlowych"))}</h3><p class="sub">${Object.keys(m.shares).map(PN).map(esc).join(", ") || esc(W("None yet.", "Jeszcze żadnych."))} · ${DT.SHARE.perDay} ${esc(W("gold a day each", "złota dziennie za każdy"))}</p>
        <div class="jm-btns">${m.shares[town] ? "" : `<button class="btn sm" data-act="jobsmod" data-op="share">${esc(W("Buy a share here", "Kup tu udział"))} · ${DT.SHARE.cost}</button>`}<button class="btn sm pri" data-act="jobsmod" data-op="collect" ${dv ? "" : "disabled"}>${esc(W("Collect", "Odbierz"))} ${dv}</button></div>`;
    }
    body += jobsHTML(s, "merchant", esc);
    // the ledger
    const kind = { buy: W("bought", "kupione"), sell: W("sold", "sprzedane"), con: W("contract", "kontrakt"), cart: W("new cart", "nowy wóz"), share: W("share", "udział"), div: W("dividend", "dywidenda"), late: W("contract lost (late)", "kontrakt przepadł (spóźnienie)") };
    body += `<details class="jm-ledger"><summary>${esc(W("Trade ledger", "Księga handlowa"))} · ${esc(W("profit", "zysk"))} ${Math.round(m.profit)} · ${m.moved} ${esc(W("crates sold", "sprzedanych skrzyń"))}</summary>
      ${m.ledger.map((e) => `<div class="jm-lrow"><span>${esc(kind[e.k] || e.k)}${e.g ? ` · ${e.n || ""}× ${esc(L(DT.GOODS[e.g].name))}` : ""} · ${esc(PN(e.town || ""))}</span><b class="${e.gold >= 0 ? "jm-up" : "jm-down"}">${e.gold >= 0 ? "+" : ""}${e.gold}</b></div>`).join("") || `<p class="sub">${esc(W("Nothing written yet.", "Na razie nic nie zapisano."))}</p>`}
      ${m.best ? `<p class="sub">${esc(W("Best single sale", "Najlepsza sprzedaż"))}: +${m.best}</p>` : ""}</details>`;
    return { note, body };
  }
  /* the hunters' lodge card (huntmod.js townHTML adds it): your rank and lodge jobs */
  function hunterHTML(s, esc = esc0) {
    if (!DT || !careerOpen(s, "hunter")) return "";
    checkRanks(s, true);
    return `<h3>${esc(W("Your standing at the lodge", "Twoja pozycja w chacie"))}</h3>${careerCard(s, "hunter", esc)}
      <p class="sub">${esc(W("Renown comes from lodge bounties, skinning, legendary beasts and lodge jobs.", "Renoma rośnie od zleceń chaty, skórowania, legendarnych bestii i robót dla chaty."))}</p>${jobsHTML(s, "hunter", esc)}`;
  }
  const owns = (id) => id === "jmstage" || id === "jmtrade";
  function sections(l, S) {
    if (!DT || !l || !isTown(l)) return [];
    return [...(typeof TOWNS !== "undefined" && TOWNS.INNS && TOWNS.INNS[l] && careerOpen(S, "bard") ? ["jmstage"] : []), ...(DT.TOWNS[l] && careerOpen(S, "merchant") ? ["jmtrade"] : [])];
  }
  const names = () => ({ jmstage: " " + W("Bard's stage", "Scena barda"), jmtrade: " " + W("Trading post", "Faktoria") });
  function townHTML(s, id, ctx, esc = esc0) { return id === "jmstage" ? stageHTML(s, ctx, esc) : tradeHTML(s, esc); }

  /* ui.js data-act="jobsmod" */
  function onClick(b, S, ui = {}) {
    const op = b.dataset.op, id = b.dataset.id, n = +b.dataset.n || 1;
    const done = (r) => {
      if (!r) return;
      const ups = r.err ? [] : checkRanks(S);
      if (ui.persist) ui.persist(true);
      if (ui.renderPanel) ui.renderPanel(true);
      if (ui.toast) ui.toast([r.err || r.text, ...ups].join(" "));
      if (!r.err && typeof SOUND !== "undefined" && SOUND.fx) { try { SOUND.fx(/^(sell|collect|cdeliver|jhand|perf|quick)$/.test(op) ? "coin" : "click"); } catch (e) { /* no sound */ } }
      if (!r.err && ui.publishCard) try { ui.publishCard(); } catch (e) { /* later */ }
    };
    if (op === "song") { pick = id; if (ui.renderPanel) ui.renderPanel(true); return; }
    if (op === "perf" || op === "quick") {
      const town = S.location, song = pick, no = cantPlay(S, town, id, song); if (no) return done({ err: no });
      const band = bandOf(S, ui).bonus, sg = DT.SONGS[song];
      if (op === "quick" || !DOM || typeof JMRHYTHM === "undefined") return done(perform(S, town, id, song, 0.45, band));
      JMRHYTHM.open({ song, title: L(sg.title), sub: `${"♪".repeat(sg.tier)} · ${L(sg.about)}`, tier: sg.tier, bpm: sg.bpm, w: timingW(S),
        words: { stop: W("Stop", "Przerwij"), hint: W("Tap the lane as each note crosses the gold line.", "Stuknij w tor, gdy nuta mija złotą linię."),
          hintPC: W("Keys D F J K (or the arrows) as each note crosses the gold line.", "Klawisze D F J K (albo strzałki), gdy nuta mija złotą linię.") } },
        (sc) => done(perform(S, town, id, song, sc, band)));
      return;
    }
    const r = op === "join" ? join(S) : op === "learn" ? learnSheet(S, id) : op === "buyi" ? hallBuy(S, "instr", id) : op === "buys" ? hallBuy(S, "sheet", id)
      : op === "buy" ? buy(S, id, n) : op === "sell" ? sell(S, id, n) : op === "cart" ? buyCart(S) : op === "ctake" ? conTake(S, id) : op === "cdeliver" ? conDeliver(S)
      : op === "cdrop" ? conDrop(S) : op === "share" ? buyShare(S) : op === "collect" ? collect(S)
      : op === "jtake" ? takeJob(S, b.dataset.c, id) : op === "jhand" ? handIn(S, id) : op === "jdrop" ? dropJob(S, id) : null;
    done(r);
  }

  function init() { addItems(); hookTasks(); }
  init();
  return { PAIRS, W, L, CAREERS, GIG_REST, VENUE_REST, st, points, rank, rankName, checkRanks, instrTier, venueTier, venues, join, knows, learnSheet, hallStock, hallBuy, cantPlay,
    timingW, bandOf, perform, local, events, price, buyAt, sellAt, forSale, cap, load, buy, sell, buyCart, runs, conOffers, conTake, conPay, conDeliver, conDrop, conExpire,
    roadFoe, onFlee, buyShare, dividends, collect, offers, takeJob, handIn, dropJob, progress, jobText, loot, sheetLoot, pfx, onBounty, cardBits, hunterHTML,
    owns, sections, names, townHTML, onClick, stageHTML, tradeHTML, pressure, depth, OPEN_LV, met, meet, careerOpen };
})();
if (typeof module !== "undefined") module.exports = JOBSMOD;
