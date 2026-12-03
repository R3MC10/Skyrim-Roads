/* nc_endgame.js: NCEND, the NEW CAMPAIGN's endgame. [OURS] HIDDEN: nothing shows unless CAMPAIGN2.on(S), and nothing opens
   before the story's ending (S.nc2f.ending, .epilogue or .endgame). CAMPAIGN2.md §12.4–12.6, §4.2–4.3. Data: nc_endgame_data.js.

   1) REALM RUNS (§12.5): each Prince's realm is a hard, replayable dungeon after the story. Its rift opens at a fixed wild place
      in the Prince's hold; stand there and step in. Five tiers (Threshold → Abyss), each unlocked by beating the one before
      in that realm. 10–14 rooms of the realm's Hollowborn (dungeons.js with the gate themes from nc_gates.js), two weekly
      modifiers per realm (the same on every phone: MODS — Hush rooms, Debt rooms, Frozen turn order…), and at the end the
      Prince's AVATAR with four boss phases (NCBOSS "ncb_avatar_<prince>"). Party: the avatar gets +55% health per extra player,
      +6% damage (no one-shots). Rewards: gold and shards by tier, a missing piece of the Prince's realm set (NCGEAR.realmDrop),
      and the Prince's artifacts (the ones the story doesn't give, NCENDDATA.ARTIFACTS; the first clear of tier 2+ always
      gives one you don't have). Weekly best tier per realm feeds the leaderboard.
   2) ANCIENT DRAGONS (§12.6): server-wide hunts like dragon migrations (worldevents.js), bigger. One wakes every 72 hours
      for 36 hours at a dragon lair; everyone's wins add up (the "wevents" collection, record nch-<block>-<uid>, each phone
      writes only its own). Each dragon has its own boss phases on top of dragons.js (air/ground). Rewards by share: gold,
      Dragon Bone, Dragon Scales, the dragon's trophy (a trinket) and the leaderboard count.
   3) SEASONAL VILLAINS: SEASONS in the data file (real calendar windows). While a season runs, its villain shows up as a
      weekly world-boss hunt in a different hold each week (record ncs-<week>-<id>-<uid>). NCEND.addSeason(def) adds more.
   4) LEADERBOARDS: MP.ladder gets realm (best tiers this week), gatesClosed and dhunt; ui.js adds the tabs (NCEND.ladderCats).
   Hooks: ui.js → NCEND.mount(api) + Journal panel + ladder tabs; dungeons.js enterRoom/act wrapped here (like nc_gates.js).
   Tests: tests/test_ncendgame.js. */
const NCEND = (() => {
  const DT = NCENDDATA;
  const HOUR = 3600, DAY = 86400, WEEK = 7 * DAY, HBLOCK = 72 * HOUR, HLIFE = 36 * HOUR;
  const pl = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl"; } catch (e) { return false; } };
  const L = (x) => (x && typeof x === "object" ? (pl() && x.pl) || x.en : x);
  const LL = (en, plText) => (pl() ? plText : en);   // [endgame QA] messages built here with names in them: said in the hero's language
  const realmOf = (p) => (KIND(p) ? L(KIND(p).realm) : LL("the realm", "królestwo"));
  const T = (x) => { try { if (pl()) { const r = I18N.tr(String(x)); if (r != null) return r; } } catch (e) { /* English */ } return x; };
  const nowS = () => (typeof G !== "undefined" && G.now ? G.now() : Date.now() / 1000);
  const on = (S) => typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on(S);
  /* [nc-act6] the epilogue "A Name Again" hands over at its thaw stage (S.nc2f.epilogue/endgame); a hero who has the
     ending flag but no epilogue running (old test saves, a skipped epilogue) opens at once */
  const epiRunning = (S) => !!(S.quests && S.quests.nc_epilogue && !S.quests.nc_epilogue.done);
  const unlocked = (S) => !!(S && on(S) && S.nc2f && (S.nc2f.epilogue || S.nc2f.endgame || (S.nc2f.ending && !epiRunning(S))));
  const hash = (str) => { let x = 2166136261; for (const c of String(str)) x = Math.imul(x ^ c.charCodeAt(0), 16777619) >>> 0; x ^= x >>> 16; x = Math.imul(x, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; };
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const capN = (v, max) => (Number.isFinite(+v) ? Math.max(0, Math.min(max, +v)) : 0);
  const PRINCES = Object.keys(DT.REALMS);
  const weekOf = (t) => Math.floor((t - 4 * DAY) / WEEK);   // weeks start on Monday 00:00 UTC (1970-01-01 was a Thursday)
  const KIND = (p) => (typeof GATEDATA !== "undefined" ? GATEDATA.KINDS[p] : null);

  // ---------------------------------------------------------------- save state
  function st(S) {
    S.nc2 = S.nc2 || {};
    const e = (S.nc2.end = S.nc2.end || { wk: 0, best: {}, top: {}, runs: 0, arts: {}, h: {}, dh: 0, sh: 0 });
    const wk = weekOf(nowS());
    if (e.wk !== wk) { e.wk = wk; e.best = {}; }
    e.h = e.h || {}; e.arts = e.arts || {}; e.top = e.top || {};
    return e;
  }

  // ---------------------------------------------------------------- the rifts: one wild place in each Prince's hold
  const riftCache = {};
  function riftSite(p) {
    if (riftCache[p]) return riftCache[p];
    const R = DT.REALMS[p]; if (!R || typeof WORLD === "undefined") return null;
    const kinds = ["landmark", "shrine", "stone", "camp", "fort", "farm"];
    const all = Object.entries(WORLD.places).filter(([n, v]) => Array.isArray(v) && kinds.includes(v[2]) && typeof G !== "undefined" && G.holdAt && G.holdAt(v) === R.hold).map(([n]) => n).sort();
    const pickFrom = all.filter((n) => WORLD.places[n][2] === "landmark").length ? all.filter((n) => WORLD.places[n][2] === "landmark") : all;
    riftCache[p] = pickFrom.length ? pickFrom[Math.floor(hash("ncend-rift:" + p) * pickFrom.length)] : null;
    return riftCache[p];
  }
  const riftName = (p) => L(DT.REALMS[p].rift);

  // ---------------------------------------------------------------- weekly modifiers
  function modsFor(p, wk = weekOf(nowS())) {
    const own = DT.REALMS[p].mods, a = own[Math.abs(wk) % own.length];
    const pool = DT.POOL.filter((m) => m !== a);
    const b = pool[Math.floor(hash(`ncend-mod:${p}:${wk}`) * pool.length)];
    return [a, b];
  }

  // ---------------------------------------------------------------- realm runs
  let partySize = () => 1;
  function registerAvatars() {
    if (typeof DUNGEONS === "undefined" || registerAvatars.done) return;
    if (typeof GATES !== "undefined" && GATES.registerThemes) GATES.registerThemes();
    for (const p of PRINCES) {
      const R = DT.REALMS[p];
      DUNGEONS.ENEMY["realm_avatar_" + p] = { name: R.avatar.en, pl: R.avatar.pl, health: 330, damage: 25, tags: ["demon", "elite", "big"], gold: [300, 600], text: R.text.en, textPl: R.text.pl, level: 30, danger: "high", demon: true };
    }
    registerAvatars.done = true;
  }
  /* the avatar's four phases: each Prince's signature (nc_bossphases.js effects) */
  function defineAvatars() {
    if (typeof NCBOSS === "undefined" || defineAvatars.done) return;
    defineAvatars.done = true;
    const D4 = (p, ep, tele, ph) => NCBOSS.def("ncb_avatar_" + p, { ep: [ep], th: [0.75, 0.5, 0.25], tele, ph: [null, ...ph] });
    D4("vaskareth", "Avatar of the Hollow Smile", [["slam"], ["curtain"], ["curtain", "sweep"], ["doom", "curtain"]], [
      { fx: ["adds"], say: "{0} opens its hundred mouths and the ballroom fills with masked guests", add: "Masked guests", adds: 3, party: ["enrageTimer"] },
      { fx: ["mirror"], say: "{0} takes your face. It fights the way you fight", party: ["hush"] },
      { fx: ["enrage", "arena"], say: "{0} shows what is under every mask: nothing", hz: "Falling chandeliers", el: "shock", arena: "masquerade" }]);
    D4("ourgrim", "Avatar of the Gnawing King", [["slam"], ["devour"], ["devour", "slam"], ["devour", "sweep"]], [
      { fx: ["adds"], say: "{0} calls its guests to the table", add: "Starving guests", adds: 2, party: ["enrageTimer"] },
      { fx: ["arena"], say: "{0} spills rot across the floor", hz: "Spreading rot", el: "frost", arena: "larder", party: ["adds"] },
      { fx: ["enrageTimer"], say: "{0} eats its own guests and grows", enrageAt: 5 }]);
    D4("morrowane", "Avatar of the Thousand Debts", [["slam"], ["collect"], ["collect", "storm"], ["collect", "doom"]], [
      { fx: ["adds"], say: "{0} sends its clerks to collect", add: "Eyeless clerks", adds: 3, party: ["hush"] },
      { fx: ["arena", "enrageTimer"], say: "{0} reads out your debts. Interest grows every round", hz: "Every debt, all at once", el: "shock", arena: "countinghouse", enrageAt: 4 },
      { fx: ["enrage", "hush"], say: "{0} has decided to collect you", turns: 2 }]);
    D4("kaelhurn", "Avatar of the Burning Want", [["kiln"], ["kiln", "slam"], ["kiln", "sweep"], ["kiln", "doom"]], [
      { fx: ["element", "arena"], say: "{0} melts the floor into gold", hz: "Molten gold", el: "fire", arena: "kiln", party: ["enrageTimer"] },
      { fx: ["adds"], say: "{0} pours out burning servants", add: "Cinder servants", adds: 2, party: ["adds"] },
      { fx: ["mirror"], say: "{0} wants your weapon, and makes a copy of it" }]);
    D4("ithrael", "Avatar of the Last Frost", [["stillfall"], ["stillfall", "slam"], ["stillfall", "sweep"], ["stillfall", "doom"]], [
      { fx: ["stillness"], say: "{0} stops the moment you're standing in", party: ["enrageTimer"] },
      { fx: ["arena"], say: "{0} freezes the battlefield", hz: "Glass-ice", el: "frost", arena: "stilledsea", party: ["hush"] },
      { fx: ["enrage", "adds", "stillness"], say: "{0} cracks open: frozen moments climb out", add: "Frozen moments", adds: 2 }]);
    D4("nhal", "Avatar of the Quiet That Eats", [["unwrite"], ["unwrite", "slam"], ["unwrite", "storm"], ["unwrite", "doom"]], [
      { fx: ["veil"], say: "{0} swallows every sound", party: ["enrageTimer"] },
      { fx: ["erase"], say: "{0} starts unwriting you", party: ["hush"] },
      { fx: ["enrage", "hush"], say: "{0} opens wide", turns: 2 }]);
  }
  /* rooms: like a gate, longer: 1–2 rooms per row (n rows), one puzzle, elites, a breather before the avatar unless "lean" */
  function layout(tier, mods, seed) {
    const n = DT.TIERS[tier].rows, rows = [], elite = mods.includes("elite_tide"), noRest = mods.some((m) => DT.MODS[m]?.noRest);
    let k = 0; const r = () => hash(seed + ":" + k++);
    const puzzleRow = 2 + Math.floor(r() * Math.max(1, n - 4));
    for (let i = 0; i < n; i++) {
      const w = i === 0 || i === puzzleRow ? 1 : 1 + (r() < 0.6 ? 1 : 0), row = [];
      for (let c = 0; c < w; c++) {
        let type;
        if (i === 0) type = "fight";
        else if (i === puzzleRow) type = "puzzle";
        else if (i === n - 1) type = noRest ? (c === 0 ? "elite" : "treasure") : c === 0 ? "rest" : "treasure";
        else { const x = r(); type = x < (elite ? 0.35 : 0.5) ? "fight" : x < (elite ? 0.7 : 0.66) ? "elite" : x < 0.82 ? "trap" : "treasure"; }
        row.push({ type, links: [] });
      }
      rows.push(row);
    }
    rows.push([{ type: "boss", links: [] }]);
    for (let i = 0; i < rows.length - 1; i++) for (const node of rows[i]) node.links = rows[i + 1].map((_, j) => j);
    return rows;
  }
  const here = (S, p) => S && riftSite(p) && S.location === riftSite(p);
  const tierOpen = (S, p, tier) => tier === 0 || (st(S).top[p] ?? -1) >= tier - 1;
  /* why you can't go in (or null) */
  function canEnter(S, p, tier) {
    if (!unlocked(S)) return "The realms are still sealed. Finish the story first.";
    if (!DT.REALMS[p] || !DT.TIERS[tier]) return "Nothing here.";
    if (!tierOpen(S, p, tier)) return "Win the tier before it first.";
    if (!here(S, p)) return "Travel there first.";
    if (S.trip?.status) return "Finish your trip first.";
    if (S.dungeon) return "You're already inside somewhere.";
    return null;
  }
  function enter(S, p, tier = 0, t = nowS()) {
    const err = canEnter(S, p, tier); if (err) return err;
    registerAvatars(); defineAvatars(); wrapDungeons();
    const wk = weekOf(t), mods = modsFor(p, wk), K = KIND(p);
    S.dungeon = { place: riftName(p), theme: K ? "gate_" + p : "barrow", tier: 3, rows: layout(tier, mods, `${p}:${tier}:${S.id}:${Math.floor(t / 600)}`), row: -1, col: 0, room: null, found: [], gold: 0, t,
      boss: "realm_avatar_" + p, realmRun: { p, tier, wk, mods, rooms: 0 } };
    if (typeof DUNEVENTS !== "undefined") DUNEVENTS.clear(S);
    if (typeof G !== "undefined" && G.setHealth) G.setHealth(S, G.curHealth(S, t), t);
    if (typeof G !== "undefined" && G.note) G.note(S, LL(` Stepped through the ${riftName(p)} into ${K ? L(K.realm) : "the Hollow"} (${L(DT.TIERS[tier].n)})`, ` Szczelina: ${riftName(p)}. Wchodzisz do krainy: ${K ? L(K.realm) : "Pustka"} (${L(DT.TIERS[tier].n)})`));
    return null;
  }
  /* a fresh room: the realm's toughness by tier, the week's modifiers, the avatar grows with the party */
  function dressRoom(S) {
    const d = S.dungeon, rr = d?.realmRun, r = d?.room; if (!rr || !r) return;
    const e = r.enemy; if (!e || e.realmDressed) return;
    e.realmDressed = true; e.demon = true;
    const K = KIND(rr.p), TI = DT.TIERS[rr.tier];
    if (K) e.gateMat = K.mat;
    if (typeof NCHOLLOW !== "undefined" && NCHOLLOW.adopt && r.type !== "boss") try { NCHOLLOW.adopt(e); } catch (x) { /* plain foe */ }
    let hp = TI.hp, dmg = TI.dmg; const kit = new Set(e.ncKit || []);
    for (const id of rr.mods) {
      const M = DT.MODS[id]; if (!M) continue;
      hp *= 1 + (M.hp || 0); dmg *= 1 + (M.dmg || 0) + (M.room || 0) * (rr.rooms || 0);
      for (const k of M.kit || []) if (typeof FOEKIT === "undefined" || FOEKIT.MOVES?.[k]) kit.add(k);
      if (M.el && !e.element) e.element = M.el;
    }
    if (r.type === "boss") {
      const n = Math.max(1, partySize());
      hp *= (1 + 0.55 * (n - 1)) * (DT.REALMS[rr.p].avHp || 1); dmg *= (1 + 0.06 * (n - 1)) * (DT.REALMS[rr.p].avDmg || 1);
      e.boss = true; e.bossProf = "ncb_avatar_" + rr.p; e.nc = rr.p; e.ncRole = "avatar"; e.element = DT.REALMS[rr.p].avatarEl;
      if (typeof NCHOLLOW !== "undefined" && NCHOLLOW.roleKit) for (const k of NCHOLLOW.roleKit(rr.p, "boss2")) kit.add(k);
      e.epithet = DT.REALMS[rr.p].avatar.en;
      r.text = `${L(DT.REALMS[rr.p].text)} (${L(TI.n)})`;
    }
    if (kit.size) e.ncKit = [...kit].slice(0, 5);
    e.health = Math.round(e.health * hp); e.hp = e.health; e.damage = Math.round(e.damage * dmg * 10) / 10;
  }
  const hasItem = (S, id) => !!(S && Array.isArray(S.inv) && S.inv.some((r) => r && r.item === id)) || !!(S && S.equip && Object.values(S.equip).some((v) => v === id || (v && v.item === id)));
  function ownedArt(S, id) { return !!(st(S).arts[id] || hasItem(S, id)); }
  function artifactsOf(p) {
    const ids = DT.ARTIFACTS.filter((a) => a.owner === p).map((a) => a.id);
    if (typeof TRINKETS !== "undefined" && TRINKETS.DEFS) for (const [id, d] of Object.entries(TRINKETS.DEFS)) if (d.owner === p && d.cat === "artifact" && !ids.includes(id)) ids.push(id);
    return ids;
  }
  function giveItem(S, id, n = 1) { if (typeof G !== "undefined" && G.give && typeof D !== "undefined" && D.ITEMS[id]) { G.give(S, id, n); return D.ITEMS[id].name; } return null; }
  /* the avatar is down: rewards, the week's best, the next tier */
  function reward(S, rr, rnd = Math.random) {
    const e = st(S), TI = DT.TIERS[rr.tier], K = KIND(rr.p), parts = [];
    const first = (e.top[rr.p] ?? -1) < rr.tier;
    e.best[rr.p] = Math.max(e.best[rr.p] ?? -1, rr.tier); e.top[rr.p] = Math.max(e.top[rr.p] ?? -1, rr.tier); e.runs = (e.runs || 0) + 1;
    const goldMul = 1 + rr.mods.reduce((a, m) => a + (DT.MODS[m]?.gold || 0), 0);
    const gold = Math.round(TI.gold * goldMul); S.gold = (S.gold || 0) + gold; parts.push(LL(`${gold} gold`, `${gold} złota`));
    if (K) { const n = giveItem(S, K.mat, TI.shards); if (n) parts.push(`${T(n)} ×${TI.shards}`); }
    if (typeof NCGEAR !== "undefined" && NCGEAR.realmDrop) {
      for (let i = 0; i <= rr.tier; i++) { const m = NCGEAR.realmDrop(S, { boss: true, nc: rr.p }, rnd); if (m) { parts.push(String(m).replace(/^You found |\.$/g, "")); break; } }
    }
    const missing = artifactsOf(rr.p).filter((id) => !ownedArt(S, id) && typeof D !== "undefined" && D.ITEMS[id]);
    if (missing.length && ((first && rr.tier >= 1) || rnd() < TI.art)) {
      const id = missing[Math.floor(rnd() * missing.length)]; e.arts[id] = 1; const n = giveItem(S, id); if (n) parts.push(T(n));
    }
    if (rr.tier === DT.TIERS.length - 1) { S.titles = S.titles || []; const ti = "Realmbreaker"; if (!S.titles.includes(ti)) { S.titles.push(ti); parts.push(LL(`the title ${ti}`, `tytuł ${T(ti)}`)); } }
    return { first, parts };
  }
  function afterAct(S, rr, res) {
    if (!rr || !res) return res;
    if (res.fight && res.fight.won && S.dungeon?.realmRun) S.dungeon.realmRun.rooms = (S.dungeon.realmRun.rooms || 0) + 1;
    if (res.cleared) {
      if (S.cleared) delete S.cleared[S.dungeon?.place || riftName(rr.p)];
      const rw = reward(S, rr);
      res.realmCleared = { p: rr.p, tier: rr.tier, first: rw.first };
      res.text = (res.text || "") + LL(` The avatar breaks apart, and ${realmOf(rr.p)} lets you go. Your spoils: ${rw.parts.join(", ")}.`, ` Awatar rozpada się na kawałki, a ${realmOf(rr.p)} cię wypuszcza. Twoje łupy: ${rw.parts.join(", ")}.`);
      if (S.dungeon) S.dungeon.done = true;
    }
    return res;
  }
  function wrapDungeons() {
    if (typeof DUNGEONS === "undefined" || wrapDungeons.done) return;
    wrapDungeons.done = true;
    const enter0 = DUNGEONS.enterRoom, act0 = DUNGEONS.act;
    DUNGEONS.enterRoom = function (s, ...rest) { const err = enter0.call(this, s, ...rest); if (!err && s?.dungeon?.realmRun) dressRoom(s); return err; };
    DUNGEONS.act = function (s, ...rest) {
      const rr = s?.dungeon?.realmRun ? { ...s.dungeon.realmRun } : null;
      const res = act0.call(this, s, ...rest);
      if (rr) { try { afterAct(s, rr, res); } catch (e) { console.warn("ncend: act", e); } if (res?.realmCleared && api?.postNews) api.postNews(` ${s.name} broke the ${L(DT.TIERS[rr.tier].n)} of ${KIND(rr.p) ? KIND(rr.p).realm.en : rr.p}!`); }
      return res;
    };
  }

  // ---------------------------------------------------------------- world-boss hunts: ancient dragons + seasonal villains
  let lairCache = null;
  function lairs() {
    if (lairCache) return lairCache;
    const all = typeof WORLD !== "undefined" ? Object.keys(WORLD.places) : [];
    let L2 = typeof DUNGEONS !== "undefined" && DUNGEONS.info ? all.filter((n) => { try { return DUNGEONS.info(n)?.theme === "lair"; } catch (e) { return false; } }) : [];
    if (!L2.length) L2 = all.filter((n) => /Peak|Mount|Lair|Watch|Rock/.test(n) && WORLD.places[n][2] !== "city" && WORLD.places[n][2] !== "town");
    lairCache = L2.sort();
    return lairCache;
  }
  const DIDS = Object.keys(DT.DRAGONS);
  function dragonIn(b) {
    const ls = lairs(); if (!ls.length) return null;
    const who = DIDS[Math.floor(hash("nch-who:" + b) * DIDS.length)], site = ls[Math.floor(hash("nch-site:" + b) * ls.length)];
    const start = b * HBLOCK + Math.floor(hash("nch-at:" + b) * 12) * HOUR;
    const hold = typeof G !== "undefined" && G.holdAt && WORLD.places[site] ? G.holdAt(WORLD.places[site]) : "";
    return { kind: "dragon", id: "nch-" + b, b, who, site, hold, start, end: start + HLIFE };
  }
  const HOLDS = ["Haafingar", "Hjaalmarch", "The Pale", "Winterhold", "Eastmarch", "Whiterun", "The Reach", "Falkreath", "The Rift"];
  function inWindow(d, from, to) {   // [month, day] windows on the real calendar, may wrap the new year
    const md = (d.getUTCMonth() + 1) * 100 + d.getUTCDate(), a = from[0] * 100 + from[1], b = to[0] * 100 + to[1];
    return a <= b ? md >= a && md <= b : md >= a || md <= b;
  }
  function seasonsAt(t) { const d = new Date(t * 1000); return Object.entries(DT.SEASONS).filter(([, s]) => inWindow(d, s.from, s.to)).map(([id]) => id); }
  function seasonEv(id, wk) {
    const s = DT.SEASONS[id]; if (!s) return null;
    const hold = HOLDS[Math.floor(hash(`ncs-hold:${id}:${wk}`) * HOLDS.length)];
    const sites = typeof WORLD !== "undefined" ? Object.keys(WORLD.places).filter((n) => ["landmark", "fort", "camp", "farm"].includes(WORLD.places[n][2]) && G.holdAt(WORLD.places[n]) === hold).sort() : [];
    const site = sites.length ? sites[Math.floor(hash(`ncs-site:${id}:${wk}`) * sites.length)] : null;
    const start = wk * WEEK + 4 * DAY;
    return site ? { kind: "season", id: `ncs-${wk}-${id}`, sid: id, who: id, site, hold, start, end: start + WEEK } : null;
  }
  function huntsAt(t = nowS()) {
    const out = [], b = Math.floor(t / HBLOCK);
    for (let x = b - 1; x <= b; x++) { const ev = dragonIn(x); if (ev && t >= ev.start && t < ev.end) out.push(ev); }
    const wk = weekOf(t);
    for (const id of seasonsAt(t)) { const ev = seasonEv(id, wk); if (ev && t >= ev.start && t < ev.end) out.push(ev); }
    return out;
  }
  function huntById(id) {
    let m = /^nch-(-?\d+)$/.exec(String(id || "")); if (m) return dragonIn(+m[1]);
    m = /^ncs-(-?\d+)-([a-z0-9_]+)$/.exec(String(id || "")); if (m) return seasonEv(m[2], +m[1]);
    return null;
  }
  function recentHunts(t = nowS()) {
    const out = [], b = Math.floor(t / HBLOCK);
    for (let x = b - 3; x <= b; x++) { const ev = dragonIn(x); if (ev && ev.end <= t && ev.end > t - 3 * DAY) out.push(ev); }
    const wk = weekOf(t);
    for (const id of Object.keys(DT.SEASONS)) { const ev = seasonEv(id, wk - 1); if (ev && ev.end <= t && ev.end > t - 3 * DAY) out.push(ev); }
    return out;
  }
  let docs = [];
  function setDocs(list) { docs = (list || []).filter((d) => d && typeof d.ev === "string" && /^nc[hs]-/.test(d.ev) && typeof d.uid === "string"); }
  function mineH(S, ev) { const e = st(S); if (!e.h[ev.id]) e.h[ev.id] = { p: 0, n: 0, last: 0, end: ev.end }; return e.h[ev.id]; }
  function recordH(S, ev) { const m = mineH(S, ev); return { ev: ev.id, uid: S.id, name: S.name, t: nowS(), p: Math.round(m.p || 0), n: m.n || 0 }; }
  const NEED = 30, PER = 15, PTS = { win: 10, loss: 2 }, MAXP = 60, COOLDOWN = 15 * 60;
  function huntState(ev, S) {
    const rs = docs.filter((d) => d.ev === ev.id && d.uid !== S?.id).map((d) => ({ ...d, p: capN(d.p, MAXP) }));
    if (S) rs.push({ ...recordH(S, ev), me: true });
    const people = Math.max(1, rs.filter((d) => d.p > 0).length), total = rs.reduce((a, d) => a + d.p, 0), need = NEED + PER * (people - 1);
    return { total, need, people, done: total >= need, names: rs.filter((d) => !d.me && d.p > 0).map((d) => d.name) };
  }
  const huntName = (ev) => (ev.kind === "dragon" ? L({ en: DT.DRAGONS[ev.who].n, pl: DT.DRAGONS[ev.who].pl }) : L({ en: DT.SEASONS[ev.who].n, pl: DT.SEASONS[ev.who].pl }));
  function defineHuntBosses() {
    if (typeof NCBOSS === "undefined" || defineHuntBosses.done) return;
    defineHuntBosses.done = true;
    for (const [id, d] of Object.entries(DT.DRAGONS)) NCBOSS.def("ncb_dragon_" + id, { ep: ["Ancient dragon"], th: d.th || [0.6, 0.3], tele: d.tele, ph: d.ph });
    for (const [id, d] of Object.entries(DT.SEASONS)) NCBOSS.def("ncb_season_" + id, { ep: ["Seasonal villain"], th: d.th || [0.6, 0.3], tele: d.tele, ph: d.ph });
  }
  /* the foe for a hunt (exported for the sims): a big, phased world boss at your level (never below 30) */
  function huntFoe(S, ev, lv) {
    defineHuntBosses();
    const n = Math.max(1, partySize()), lvl = Math.max(30, lv ?? (G.fightLevel ? G.fightLevel(S) : S.level));
    let e;
    if (ev.kind === "dragon") {
      const d = DT.DRAGONS[ev.who];
      e = G.scaleEnemy({ name: d.n, danger: "high", level: 40, health: Math.round(350 * d.hp), damage: Math.round(27 * d.dmg), tags: ["big", "dragon", "elite"], gold: [400, 900], text: L(d.lore) }, lvl);
      e.dKind = d.kind; e.element = d.el; e.bossProf = "ncb_dragon_" + ev.who;
    } else {
      const s = DT.SEASONS[ev.who];
      e = G.scaleEnemy({ name: s.n, danger: "high", level: 35, health: s.base.health, damage: s.base.damage, tags: s.base.tags.slice(), gold: [300, 700], text: L(s.lore) }, lvl);
      e.element = s.el; e.bossProf = "ncb_season_" + ev.who;
    }
    e.boss = true; e.wev = true; e.ncHunt = ev.id;
    e.health = Math.round(e.health * (1 + 0.55 * (n - 1))); e.hp = e.health; e.damage = Math.round(e.damage * (1 + 0.06 * (n - 1)) * 10) / 10;
    return e;
  }
  const hurt = (S, t) => { try { return G.curHealth(S, t) < G.maxHealth(S) * 0.35; } catch (e) { return false; } };
  /* fight the hunt's boss (standing at its site): { fight, ev, text, … } or { text } why not */
  function hunt(S, id, t = nowS()) {
    if (!unlocked(S)) return { text: "The realms are still sealed. Finish the story first." };
    const ev = huntsAt(t).find((x) => x.id === id) || huntsAt(t)[0];
    if (!ev) return { text: "No dragon is awake right now." };
    if (S.trip?.status) return { text: "Finish your trip first." };
    if (S.location !== ev.site) return { text: "Get to its lair first.", ev };
    const m = mineH(S, ev), hs = huntState(ev, S);
    if (hs.done) return { text: "It's done: there's nothing more to hunt.", ev };
    if (m.last && t - m.last < COOLDOWN) return { text: "It's out of reach for now. Try again soon.", ev };
    if (hurt(S, t)) return { text: "You're too badly hurt. Heal up first.", ev };
    m.last = t;
    const e = huntFoe(S, ev);
    const f = new G.Fight(S, e, null, t);
    f.run({ t, maxTurns: 60 });
    const skills = f.apply ? f.apply(t) : null;
    const out = { fight: f, skills, loot: [], gold: 0, ev };
    if (f.won) {
      m.n = (m.n || 0) + 1; m.p = Math.min(MAXP, (m.p || 0) + PTS.win);
      out.gold = Math.round(e.gold[0] + (e.gold[1] - e.gold[0]) * 0.5); S.gold += out.gold;
      if (ev.kind === "dragon") { const b = giveItem(S, "dragon_bone"); if (b) out.loot.push(T(b)); }
    } else m.p = Math.min(MAXP, (m.p || 0) + PTS.loss);
    if (f.hp <= 0 && G.die) { const d = G.die(S, ev.kind === "dragon" ? "dragon" : "foe", t); out.died = d && d.msg; }
    const nm = huntName(ev);
    out.text = f.won ? LL(`${nm} falls with a sound like a mountain breaking. Everyone hunting it will hear about this.`, `${nm} pada z hukiem, jakby pękała góra. Usłyszy o tym każdy, kto na to poluje.`)
      : out.died ? LL(`${nm} was too much this time.`, `${nm}: tym razem to było za dużo.`) : LL(`${nm} drives you off. Your blows still count.`, `${nm} cię odpędza. Twoje ciosy i tak się liczą.`);
    return out;
  }
  function huntClaimable(S, ev, t = nowS()) { const m = st(S).h[ev.id]; if (!m || m.claimed || !(m.p > 0)) return false; return huntState(ev, S).done || t >= ev.end; }
  function huntClaim(S, id, t = nowS()) {
    const ev = huntById(id); if (!ev || !huntClaimable(S, ev, t)) return null;
    const e = st(S), m = mineH(S, ev), hs = huntState(ev, S), parts = [];
    m.claimed = true;
    if (!hs.done) { const g = 100; S.gold += g; return LL(` ${huntName(ev)} got away before the north could bring it down. For trying: ${g} gold.`, ` ${huntName(ev)}: uciekło, zanim północ zdążyła to powalić. Za próbę: ${g} złota.`); }
    const share = Math.min(1, m.p / Math.max(1, hs.need / hs.people));
    const gold = Math.round((ev.kind === "dragon" ? 1500 : 1000) * (0.5 + 0.5 * share)); S.gold += gold; parts.push(LL(`${gold} gold`, `${gold} złota`));
    if (ev.kind === "dragon") {
      const nb = 2 + Math.round(2 * share), ns = 1 + Math.round(2 * share);
      const b = giveItem(S, "dragon_bone", nb); if (b) parts.push(`${T(b)} ×${nb}`);
      const sc = giveItem(S, "dragon_scales", ns); if (sc) parts.push(`${T(sc)} ×${ns}`);
      e.dh = (e.dh || 0) + 1;
    } else e.sh = (e.sh || 0) + 1;
    const spec = ev.kind === "dragon" ? DT.DRAGONS[ev.who].trophy : DT.SEASONS[ev.who].trophy;
    if (spec && (m.n || 0) > 0 && !hasItem(S, spec.id)) { const n = giveItem(S, spec.id); if (n) parts.push(T(n)); }
    if (ev.kind === "season") { const ti = DT.SEASONS[ev.who].title.en; S.titles = S.titles || []; if (!S.titles.includes(ti)) { S.titles.push(ti); parts.push(LL(`the title ${ti}`, `tytuł ${T(ti)}`)); } }
    else { S.titles = S.titles || []; if (!S.titles.includes("Wyrmbane")) { S.titles.push("Wyrmbane"); parts.push(LL("the title Wyrmbane", `tytuł ${T("Wyrmbane")}`)); } }
    return LL(` The north brought down ${huntName(ev)}. Your share: ${parts.join(", ")}.`, ` Północ powaliła: ${huntName(ev)}. Twoja część: ${parts.join(", ")}.`);
  }
  function prune(S, t = nowS()) { const e = st(S); for (const [k, v] of Object.entries(e.h)) if (!v || !(v.end > t - 4 * DAY)) delete e.h[k]; }

  // ---------------------------------------------------------------- seasons can be added by updates
  function addSeason(id, def) { DT.SEASONS[id] = def; defineHuntBosses.done = false; defineHuntBosses(); defineTrophies(); return DT.SEASONS[id]; }

  // ---------------------------------------------------------------- leaderboards (MP.ladder fields + the tabs)
  function ladderFields(S) {
    const e = st(S);
    return { realm: Object.values(e.best).reduce((a, v) => a + (v + 1), 0), realmWk: e.wk, gatesClosed: S.ncgStats?.closed || 0, dhunt: (e.dh || 0) + (e.sh || 0) };
  }
  function ladderCats(S) { return on(S) ? [["realm", T("Realm runs score")], ["gatesClosed", T("Gates closed")], ["dhunt", T("Dragon hunts")]] : []; }
  function wrapLadder() {
    if (typeof MP === "undefined" || !MP.ladder || MP.__ncend) return;
    const l0 = MP.ladder;
    MP.ladder = function (s) { const r = l0.apply(this, arguments); try { if (on(s)) Object.assign(r, ladderFields(s)); } catch (e) { /* plain ladder */ } return r; };
    MP.__ncend = true;
  }

  // ---------------------------------------------------------------- artifacts and trophies as trinkets
  function defineTrophies() {
    if (typeof TRINKETS === "undefined" || !TRINKETS.define) return;
    const addPl = (x) => { try { if (x && typeof x === "object" && x.en && x.pl && x.en !== x.pl && typeof I18N !== "undefined" && I18N.add) I18N.add({ [x.en]: x.pl }, { [x.en]: x.pl }); } catch (e) { /* English only */ } };
    const def = (spec) => { addPl(spec.name); addPl(spec.desc); if (TRINKETS.DEFS && TRINKETS.DEFS[spec.id]) return; TRINKETS.define({ ...spec, name: L(spec.name) === spec.name ? spec.name : spec.name.en, desc: spec.desc && spec.desc.en ? spec.desc.en : spec.desc }); };
    for (const a of DT.ARTIFACTS) def(a);
    for (const d of Object.values(DT.DRAGONS)) def(d.trophy);
    for (const s of Object.values(DT.SEASONS)) if (s.trophy) def(s.trophy);
  }

  // ---------------------------------------------------------------- screens: a card under the gates, sheets, the Journal
  const cap1 = (t) => { t = String(t || ""); return t.charAt(0).toUpperCase() + t.slice(1); };   // [nc-screens] realm names start a line ("the Masquerade of Ash")
  const tierLine = (S, p) => { const e = st(S), b = e.best[p], tp = e.top[p]; return `${T("Best this week")}: ${b != null ? L(DT.TIERS[b].n) : "—"}${tp != null ? ` · ${T("Tier")} ${tp + 1}/${DT.TIERS.length}` : ""}`; };
  function cardHTML(S, t = nowS()) {
    if (!unlocked(S)) return "";
    const hs = huntsAt(t), rc = recentHunts(t).filter((ev) => huntClaimable(S, ev, t));
    const rows = [`<div class="nce-strip" data-nce="realms"><b>${esc(T("Realm runs"))}</b><span class="sub">${esc(T("This week"))}: ${PRINCES.map((p) => esc(L(DT.MODS[modsFor(p)[0]].n))).slice(0, 3).join(", ")}…</span></div>`];
    for (const ev of hs) { const s2 = huntState(ev, S); rows.push(`<div class="nce-strip nce-${ev.kind}" data-nce="hunt" data-id="${ev.id}"><b>${esc(huntName(ev))}</b><span class="sub">${esc(ev.site)} · ${s2.total}/${s2.need}</span><div class="bar"><i style="width:${Math.round(100 * Math.min(1, s2.total / s2.need))}%"></i></div></div>`); }
    for (const ev of rc) rows.push(`<div class="nce-strip on" data-nce="claim" data-id="${ev.id}"><b>${esc(huntName(ev))}</b><span class="sub">${esc(T("Claim your reward"))}</span></div>`);
    return `<div class="nce-card">${rows.join("")}</div>`;
  }
  function realmsHTML(S, t = nowS()) {
    const wk = weekOf(t);
    return `<div class="nce-sheet"><h2>${esc(T("Realm runs"))}</h2><div class="list">${PRINCES.map((p) => {
      const K = KIND(p), site = riftSite(p), atIt = S.location === site && !S.trip?.status, mods = modsFor(p, wk);
      const tiers = DT.TIERS.map((ti, i) => tierOpen(S, p, i) ? `<button class="btn sm ${atIt ? "danger" : ""}" ${atIt ? "" : "disabled"} data-nce="enter" data-p="${p}" data-tier="${i}">${esc(L(ti.n))}</button>` : `<button class="btn sm" disabled>${esc(T("Locked"))}</button>`).join("");
      return `<div class="item nce-realm"><div class="t">${esc(cap1(K ? L(K.realm) : p))}<span>${esc(L(DT.REALMS[p].rift))} · ${esc(site || "?")} · ${esc(tierLine(S, p))}</span>
        <span class="sub">${mods.map((m) => `<b>${esc(L(DT.MODS[m].n))}</b>: ${esc(L(DT.MODS[m].d))}`).join(" · ")}</span><span class="nce-tiers">${tiers}</span></div>
        ${atIt ? "" : `<button class="btn sm" data-act="go" data-place="${esc(site || "")}">Go</button>`}</div>`; }).join("")}</div>
      <details><summary class="sub">${esc(T("How it works"))}</summary><p class="sub">${esc(T("Each Prince's realm opens at a rift in its hold. Fight through 10–14 rooms and break the Prince's avatar. Beat a tier to open the next one. Two modifiers change every Monday. Rewards: gold, shards, realm set pieces and the Prince's artifacts."))}</p></details>
      <button class="btn" data-act="close">${esc(T("Close"))}</button></div>`;
  }
  function huntHTML(S, ev, t = nowS()) {
    const s2 = huntState(ev, S), d = ev.kind === "dragon" ? DT.DRAGONS[ev.who] : DT.SEASONS[ev.who], m = st(S).h[ev.id] || {};
    const btn = huntClaimable(S, ev, t) ? `<button class="btn pri" data-nce="claim" data-id="${ev.id}">${esc(T("Claim your reward"))}</button>`
      : s2.done ? "" : S.location === ev.site && !S.trip?.status ? `<button class="btn danger" data-nce="fight" data-id="${ev.id}">${esc(T("Hunt it"))}</button>` : `<button class="btn" data-act="go" data-place="${esc(ev.site)}">Go</button>`;
    return `<div class="nce-sheet"><h2>${esc(huntName(ev))}</h2><p class="sub">${esc(T(ev.kind === "dragon" ? "Ancient dragon" : "Seasonal hunt"))} · ${esc(ev.site)}, ${esc(ev.hold)}</p>
      <p>${esc(L(d.lore))}</p>${d.mech ? `<p class="sub">${esc(L(d.mech))}</p>` : ""}
      <p class="sub">${s2.total}/${s2.need}${m.p ? ` · ${pl() ? "ty" : "you"}: ${m.p}` : ""}${s2.names.length ? ` · ${s2.names.slice(0, 6).map(esc).join(", ")}` : ""}</p>
      <div class="bar"><i style="width:${Math.round(100 * Math.min(1, s2.total / s2.need))}%"></i></div>${btn}<button class="btn" data-act="close">${esc(T("Close"))}</button></div>`;
  }
  function journal() {
    const S = me(); if (!S || !unlocked(S)) return "";
    const e = st(S), t = nowS();
    return `<div class="panel nce-j"><h2>${esc(T("Endgame"))}</h2><div class="list">${PRINCES.map((p) => `<div class="item"><div class="t">${esc(cap1(KIND(p) ? L(KIND(p).realm) : p))}<span>${esc(tierLine(S, p))}</span></div></div>`).join("")}
      ${huntsAt(t).map((ev) => `<div class="item"><div class="t">${esc(huntName(ev))}<span>${esc(ev.site)}</span></div><button class="btn sm" data-nce="hunt" data-id="${ev.id}">…</button></div>`).join("")}</div>
      <p class="sub">${esc(T("Dragon hunts"))}: ${e.dh || 0} · ${esc(T("Gates closed"))}: ${S.ncgStats?.closed || 0}</p></div>`;
  }

  // ---------------------------------------------------------------- live
  let api = null, loopT = null, lastSig = "";
  const me = () => (api ? api.S() : null);
  const fightCall = (fn, done) => (typeof NOAUTO !== "undefined" ? NOAUTO.call(fn, done) : done(fn()));
  function publish(S, ev) { if (typeof Store !== "undefined" && Store.put) Store.put("wevents", `${ev.id}-${S.id}`, recordH(S, ev)); }
  function announce(S, t) {
    const e = st(S); let changed = false;
    if (!e.seenOpen) { e.seenOpen = 1; changed = true; G.note(S, LL(" The realms of the Hollow lie open now. Their rifts wait in six holds.", " Królestwa Pustki stoją teraz otworem. Ich szczeliny czekają w sześciu ziemiach.")); api.toast(T("Realm runs")); }
    e.seen = e.seen || {};
    for (const ev of huntsAt(t)) {
      if (e.seen[ev.id]) continue;
      e.seen[ev.id] = ev.end; changed = true;
      const line = ev.kind === "dragon" ? LL(`${huntName(ev)} has woken near ${ev.site}. Hunt it together.`, `${huntName(ev)} budzi się. Miejsce: ${T(ev.site)}. Zapolujcie razem.`) : L(DT.SEASONS[ev.who].news);
      G.note(S, " " + line); api.toast(line);
      if (typeof POLISH !== "undefined") POLISH.banner("quest", T(ev.kind === "dragon" ? "Ancient dragon" : "Seasonal hunt"), huntName(ev), "");
    }
    for (const [k, end] of Object.entries(e.seen)) if (!(end > t - 4 * DAY)) { delete e.seen[k]; changed = true; }
    if (changed) { prune(S, t); api.persist(); }
  }
  function render(force) {
    const S = me(), el = typeof document !== "undefined" ? document.getElementById("ncend") : null; if (!S || !el) return;
    const html = cardHTML(S); if (!force && html === lastSig) return; lastSig = html; el.innerHTML = html;
  }
  function loop() {
    const S = me(); if (!S) return;
    if (!unlocked(S)) { const el = document.getElementById("ncend"); if (el && el.innerHTML) el.innerHTML = ""; return; }
    if (!document.getElementById("ncend")) { const after = document.getElementById("ncgates") || document.getElementById("wev") || document.getElementById("raid"); if (!after) return; const el = document.createElement("div"); el.id = "ncend"; after.after(el); }
    { const dk = document.documentElement.classList.contains("pcmap") && document.getElementById("topcards"), me_ = document.getElementById("ncend"); if (dk && me_ && me_.parentElement !== dk) dk.appendChild(me_); }   // [nc-screens] on a PC the strips join the left card dock, not the page under the side panel
    try { announce(S, nowS()); render(false); } catch (e) { console.warn("ncend", e); }
  }
  function onClick(ev0) {
    if (!api) return;
    if (ev0.target.closest('.ncesheet [data-act="go"]')) { if (document.querySelector(".ncesheet")) api.closeModal(); return; }
    const b = ev0.target.closest("[data-nce]"); if (!b || b.disabled) return;
    const S = me(); if (!S || !unlocked(S)) return;
    if (ev0.target.closest("button[data-act]") && !ev0.target.closest("button[data-nce]")) return;
    const act = b.dataset.nce, t = nowS();
    if (typeof SOUND !== "undefined") try { SOUND.fx("click"); } catch (er) { /* ignore */ }
    if (act === "realms") { api.closeModal(); return void api.openModal(realmsHTML(S, t), "ncesheet"); }
    if (act === "hunt") { const ev = huntById(b.dataset.id); if (!ev) return; api.closeModal(); return void api.openModal(huntHTML(S, ev, t), "ncesheet"); }
    if (act === "enter") { const err = enter(S, b.dataset.p, +b.dataset.tier || 0, t); if (err) return api.toast(T(err)); api.closeModal(); api.enterDungeon(); return; }
    if (act === "claim") { const msg = huntClaim(S, b.dataset.id, t); if (!msg) return api.toast(T("Nothing to claim yet.")); api.closeModal(); api.persist(true); render(true); return api.showMessage(T("Endgame"), msg); }
    if (act === "fight") return void fightCall(() => hunt(S, b.dataset.id, t), (out) => {
      if (!out.fight) return api.toast(T(out.text));
      publish(S, out.ev); api.closeModal(); api.persist(true); render(true);
      return api.showFightResult ? api.showFightResult({ ...out, text: out.text }) : api.showMessage(huntName(out.ev), out.text);
    });
  }
  /* ui.js, once the main screen is up: { S, persist, toast, showMessage, showFightResult, openModal, closeModal, postNews, enterDungeon, party } */
  function mount(a) {
    api = a;
    if (a.party) partySize = () => { try { const p = a.party(); return p && Array.isArray(p.members) ? Math.max(1, Math.min(8, p.members.length)) : 1; } catch (e) { return 1; } };
    install();
    if (typeof Store !== "undefined" && Store.watch) Store.watch("wevents", (list) => { setDocs(list); render(true); });
    if (!mount.bound && typeof document !== "undefined") { document.addEventListener("click", onClick); mount.bound = true; }
    clearInterval(loopT); loopT = setInterval(loop, 1000); loop();
  }
  function install() { registerAvatars(); defineAvatars(); defineHuntBosses(); wrapDungeons(); wrapLadder(); defineTrophies(); }

  // placeholder art (realm art is the painters' top priority)
  if (typeof ARTTODO !== "undefined") {
    for (const p of PRINCES) {
      ARTTODO.add(`realm-${p}`, { size: "1600×900", file: `realm-${p}.webp`, what: `${DT.REALMS[p].rift.en}: the endgame realm run of ${p} (its realm at its most dangerous, a rift in the ${DT.REALMS[p].hold})`, where: "nc_endgame.js (realm sheet, run rooms)" });
      ARTTODO.add(`foe-realm-avatar-${p}`, { size: "1254×1254", file: `foe-realm-avatar-${p}.webp`, what: `${DT.REALMS[p].avatar.en}: ${DT.REALMS[p].text.en}`, where: "nc_endgame.js (realm run boss)" });
    }
    for (const [id, d] of Object.entries(DT.DRAGONS)) ARTTODO.add(`foe-ancient-${id}`, { size: "1536×1024", file: `foe-ancient-${id}.webp`, what: `${d.n}: ${d.lore.en}`, where: "nc_endgame.js (ancient dragon hunt)" });
    for (const [id, s] of Object.entries(DT.SEASONS)) ARTTODO.add(`foe-season-${id}`, { size: "1254×1254", file: `foe-season-${id}.webp`, what: `${s.n}: ${s.lore.en}`, where: "nc_endgame.js (seasonal villain)" });
  }
  defineTrophies();
  try { if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, { Realmbreaker: "Łamacz Królestw", Wyrmbane: "Zguba Smoków", "the realm": "królestwo" }); } catch (e) { /* English only */ }

  return { unlocked, st, weekOf, riftSite, riftName, modsFor, layout, canEnter, enter, dressRoom, reward, afterAct, artifactsOf, tierOpen,
    dragonIn, seasonEv, seasonsAt, huntsAt, huntById, recentHunts, setDocs, recordH, huntState, huntFoe, hunt, huntClaimable, huntClaim, prune,
    addSeason, ladderFields, ladderCats, wrapLadder, cardHTML, realmsHTML, huntHTML, journal, mount, install, defineTrophies,
    PTS, NEED, PER, HBLOCK, HLIFE, _setParty: (f) => { partySize = f; } };
})();
if (typeof module !== "undefined") module.exports = NCEND;
