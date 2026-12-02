/* gates.js: demon gates, a server-wide world event of the NEW campaign. [OURS] Hidden: nothing shows unless CAMPAIGN2.on().
   Remigiusz's survey (v2-28/36/37/62/63): demon gates open on the map for everyone; corruption spreads around them;
   inside is a short realm dungeon ending with a gate boss; a gate nobody closes grows into a fortress, then a citadel.

   - Timetable from the real clock, like worldevents.js: one gate opens in every 14-hour block (a random hour in the first
     4), at a wild place (farm, fort, camp, stone, shrine, landmark) in a random hold, from a random realm (gatedata.js).
     Every phone works out the same gates without a server.
   - Growth: Gate (0–8 h) → Fortress (8–20 h) → Citadel (20–36 h); a citadel nobody closed burns out after 36 h.
     Each step: more rooms, a tougher boss, more points to close it, a wider ring of corruption, bigger rewards.
   - Corruption: a tinted ring around the gate on the map that widens over time (and shrinks for an hour once closed).
     Road fights inside it are often demon-touched beasts and people of the local kind ("Ash-touched wolf"): a bit
     tougher, and they drop the realm's shard. Standing inside it tints the map red (body.nc2-corrupt).
   - Closing: every won fight inside counts (2, elites 4), the boss counts big (12/20/30). Points of everyone add up
     ("wevents" world-sync collection, record id dg-<block>-<uid>, each player writes only their own, like worldevents.js).
     Need = tier need + more per extra player. The one whose points close it marks it closed (c, ct = tier, ca = time).
   - Rewards (claim once it's closed or burnt out): gold by tier and your share, the realm's shards, a Gate Heart for a
     fortress/citadel boss, titles Gatewarden / Fortress-breaker / Citadel-breaker.
   - Party: the boss gets more health for every party member (no one-shots: damage grows only a little).
   Hooks: engine.js rollEncounter → GATES.roadFoe, rollLoot → GATES.loot; map.js → GATES.drawMap; ui.js → GATES.mount;
   dungeons.js (enterRoom/act are wrapped here, like gather.js and dwemer.js do). Data: gatedata.js. Polish: i18n_gates.js. */
const GATES = (() => {
  const GD = GATEDATA;
  const HOUR = 3600, DAY = 86400, BLOCK = 14 * HOUR, OPEN_SPREAD = 4 * HOUR, LIFE = GD.LIFE * HOUR;
  const nowS = () => (typeof G !== "undefined" ? G.now() : Date.now() / 1000);
  const on = (S) => typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on(S);
  const hash = (str) => { let x = 2166136261; for (const c of String(str)) x = Math.imul(x ^ c.charCodeAt(0), 16777619) >>> 0; x ^= x >>> 16; x = Math.imul(x, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const T = (x) => { try { if (typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl") { const r = I18N.tr(String(x)); if (r != null) return r; } } catch (e) { /* English */ } return x; };
  const capN = (v, max) => (Number.isFinite(+v) ? Math.max(0, Math.min(max, +v)) : 0);
  const REALM_IDS = Object.keys(GD.REALMS);
  const HOLDS = ["Haafingar", "Hjaalmarch", "The Pale", "Winterhold", "Eastmarch", "Whiterun", "The Reach", "Falkreath", "The Rift"];
  const SITE_KINDS = ["farm", "fort", "camp", "stone", "shrine", "landmark"];

  // items (shards, the gate heart) exist for everyone so saves stay valid either way
  if (typeof D !== "undefined" && D.ITEMS) for (const [k, v] of Object.entries(GD.ITEMS)) if (!D.ITEMS[k]) D.ITEMS[k] = v;

  // ---------------------------------------------------------------- the timetable
  const siteCache = {};
  function sitesIn(hold) {
    if (siteCache[hold]) return siteCache[hold];
    const out = Object.keys(WORLD.places).filter((n) => { const p = WORLD.places[n]; return SITE_KINDS.includes(p[2]) && !(WORLD.isSol && WORLD.isSol(p)) && G.holdAt(p) === hold; }).sort();
    return (siteCache[hold] = out);
  }
  /* the gate of block b (always exists; it may not be open at a given time) */
  function gateIn(b) {
    const start = b * BLOCK + Math.floor(hash("ncg-t:" + b) * OPEN_SPREAD);
    const realm = REALM_IDS[Math.floor(hash("ncg-r:" + b) * REALM_IDS.length)];
    let hold = HOLDS[Math.floor(hash("ncg-h:" + b) * HOLDS.length)], sites = sitesIn(hold);
    for (let k = 1; !sites.length && k < HOLDS.length; k++) { hold = HOLDS[(HOLDS.indexOf(hold) + 1) % HOLDS.length]; sites = sitesIn(hold); }
    const site = sites[Math.floor(hash("ncg-s:" + b) * sites.length)];
    return { id: "dg-" + b, b, realm, hold, site, start, end: start + LIFE };
  }
  const blockAt = (t) => Math.floor(t / BLOCK);
  const MAXBACK = Math.ceil(LIFE / BLOCK) + 1;
  /* every gate that has opened and not burnt out at time t (newest first) */
  function active(t = nowS()) {
    const out = [], b = blockAt(t);
    for (let x = b; x >= b - MAXBACK; x--) { const g = gateIn(x); if (t >= g.start && t < g.end) out.push(g); }
    return out;
  }
  function upcoming(t = nowS()) { const b = blockAt(t); for (let x = b; x <= b + 2; x++) { const g = gateIn(x); if (g.start > t) return g; } return null; }
  function recent(t = nowS()) { const out = [], b = blockAt(t); for (let x = b - MAXBACK - 3; x <= b; x++) { const g = gateIn(x); if (g.end <= t && g.end > t - 2 * DAY) out.push(g); } return out; }
  function byId(id) { const m = /^dg-(-?\d+)$/.exec(String(id || "")); return m ? gateIn(+m[1]) : null; }
  /* which step of growth the clock says (0 gate, 1 fortress, 2 citadel) */
  function timeTier(g, t) { const h = (t - g.start) / HOUR; let k = 0; for (const T2 of GD.TIERS) if (h >= T2.from) k = T2.id; return k; }

  // ---------------------------------------------------------------- shared records ("wevents", ev = dg-<block>)
  let docs = [], ver = 0;
  function setDocs(list) { docs = (list || []).filter((d) => d && typeof d.ev === "string" && d.ev.startsWith("dg-") && typeof d.uid === "string"); ver++; }
  function mine(s, g) { s.ncg = s.ncg || {}; if (!s.ncg[g.id]) s.ncg[g.id] = { p: 0, b: 0, end: g.end }; return s.ncg[g.id]; }
  function record(s, g) { const m = mine(s, g); const d = { ev: g.id, uid: s.id, name: s.name, t: nowS(), p: Math.round(m.p || 0), b: m.b || 0 }; if (m.c) { d.c = 1; d.ct = m.ct; d.ca = m.ca; } return d; }
  function rows(g, s) {
    const out = docs.filter((d) => d.ev === g.id && (!s || d.uid !== s.id));
    if (s && s.ncg && s.ncg[g.id]) out.push({ ...record(s, g), me: true });
    return out;
  }
  /* where a gate stands right now: tier, points, need, closed?, everyone's names */
  function state(g, s, t = nowS()) {
    const rs = rows(g, s);
    const closer = rs.filter((d) => d.c && Number.isFinite(+d.ca)).sort((a, b) => a.ca - b.ca)[0];
    const people = rs.filter((d) => +d.p > 0).length;
    const tier = closer ? clamp(+closer.ct || 0, 0, 2) : timeTier(g, t);
    const T2 = GD.TIERS[tier];
    const total = Math.round(rs.reduce((a, d) => a + capN(d.p, 400), 0));
    const need = T2.need + T2.per * Math.max(0, people - 1);
    return { tier, total, need, people, closed: !!closer, closedAt: closer ? +closer.ca : null, burnt: !closer && t >= g.end, names: rs.filter((d) => !d.me && +d.p > 0).map((d) => d.name) };
  }
  const realmOf = (g) => GD.REALMS[g.realm];
  const nameOf = (g, tier) => { const R = realmOf(g); return tier >= 2 ? R.citadel : tier === 1 ? R.fort : R.name; };

  // ---------------------------------------------------------------- corruption
  /* radius (map units) of the corruption around a gate at time t; 0 once it has faded */
  function radius(g, st, t = nowS()) {
    if (t < g.start) return 0;
    const T2 = GD.TIERS[st.tier], next = GD.TIERS[st.tier + 1];
    if (st.closed) {   // it pulls back over an hour once the gate is shut
      const at = st.closedAt || t, from = T2.radius[1];
      return Math.max(0, from * (1 - (t - at) / HOUR));
    }
    if (t >= g.end) return 0;
    const h0 = T2.from * HOUR, h1 = (next ? next.from : GD.LIFE) * HOUR;
    const k = clamp((t - g.start - h0) / Math.max(1, h1 - h0), 0, 1);
    return T2.radius[0] + (T2.radius[1] - T2.radius[0]) * k;
  }
  let stCache = { k: "", v: [] };
  /* the open gates with their state and corruption (cached for a few seconds: the map asks every frame) */
  function live(s, t = nowS()) {
    const k = Math.floor(t / 5) + ":" + ver + ":" + (s ? JSON.stringify(s.ncg || {}).length : 0);
    if (stCache.k === k) return stCache.v;
    const out = [];
    for (const g of active(t).concat(recent(t).filter((x) => t - x.end < HOUR))) {
      const st = state(g, s, t), r = radius(g, st, t);
      if (!st.closed && t >= g.end) continue;
      out.push({ g, st, r, pos: WORLD.places[g.site] });
    }
    stCache = { k, v: out };
    return out;
  }
  /* the corruption you're standing in (the strongest), or null */
  function corruptAt(pos, s, t = nowS()) {
    let best = null;
    for (const L of live(s, t)) { if (L.st.closed || !L.pos) continue; const d = Math.hypot(pos[0] - L.pos[0], pos[1] - L.pos[1]); if (d < L.r && (!best || L.st.tier > best.st.tier)) best = L; }
    return best;
  }

  // ---------------------------------------------------------------- road fights in the corruption (engine.js rollEncounter)
  /* turns a picked road foe into its demon-touched kind when you're inside a gate's corruption. Changes e in place. */
  function roadFoe(s, e, t = nowS()) {
    if (!e || !on(s) || e.player || e.bountyHold || e.gateMat) return e;
    const L = corruptAt([s.x, s.y], s, t); if (!L) return e;
    if (Math.random() >= 0.35 + 0.1 * L.st.tier) return e;   // [OURS] more of them the bigger the gate
    const R = realmOf(L.g);
    e.name = `${R.touched} ${String(e.name || "").charAt(0).toLowerCase()}${String(e.name || "").slice(1)}`;
    const k = 1.12 + 0.04 * L.st.tier;
    e.health = Math.round((e.health || 50) * k); if (e.hp != null) e.hp = e.health;
    e.damage = Math.round((e.damage || 8) * (1.06 + 0.02 * L.st.tier) * 10) / 10;
    e.tags = [...new Set([...(e.tags || []), "demontouched"])];
    e.gateMat = R.mat; e.gateId = L.g.id;
    e.text = `${e.text || ""} ${R.touched.split("-")[0]} drifts off it; its eyes burn with the gate's light.`.trim();
    return e;
  }
  /* engine.js rollLoot: a demon-touched foe (or a creature from inside a gate) may drop the realm's shard */
  function loot(s, e) {
    if (!e || !e.gateMat || !D.ITEMS[e.gateMat]) return [];
    if (Math.random() >= (e.demon ? 0.3 : 0.55)) return [];
    G.give(s, e.gateMat); return [D.ITEMS[e.gateMat].name];
  }

  // ---------------------------------------------------------------- inside: a short realm dungeon (dungeons.js)
  const themeKey = (realm) => "gate_" + realm;
  function registerThemes() {
    if (typeof DUNGEONS === "undefined" || registerThemes.done) return;
    registerThemes.done = true;
    for (const [k, v] of Object.entries(GD.CREATURES)) if (!DUNGEONS.ENEMY[k]) DUNGEONS.ENEMY[k] = { ...v };
    for (const R of Object.values(GD.REALMS)) {
      const c = R.creatures;
      DUNGEONS.THEMES[themeKey(R.id)] = { name: R.realm, foes: [[c.soldier, 4], [c.hound, 3], [c.trickster, 2]], elite: [c.knight, c.trickster], boss: R.boss.slice(), loot: [R.mat], puzzle: true, traps: R.traps.slice(), gate: R.id };
    }
    if (typeof DUNART !== "undefined" && DUNART.TH) {   // the parchment chart in the realm's colours
      const col = { ash: ["#1f1410", "#3a2218", "#5a3220", "#8a4a2a", "#ff9a4a"], frost: ["#141c24", "#22303c", "#34485a", "#7a9ab2", "#cfe9ff"], rot: ["#161a10", "#273018", "#3a4622", "#6a7a3a", "#b7d36a"],
        mirror: ["#1c1822", "#2e2838", "#463c54", "#9a8ab2", "#efe2ff"], storm: ["#15132a", "#25213e", "#383060", "#7a6ab2", "#c7b8ff"] };
      for (const [id, [bg, rock, corr, node, acc]] of Object.entries(col)) DUNART.TH[themeKey(id)] = { bg, rock, corr, node, edge: rock, acc };
    }
    if (typeof DUNFX !== "undefined" && DUNFX.KIND) Object.assign(DUNFX.KIND, { gate_ash: "embers", gate_frost: "dust", gate_rot: "drips", gate_mirror: "dust", gate_storm: "embers" });
  }
  /* rooms: row 0 a fight, one puzzle, one elite, a breather before the boss; 1–2 rooms per row (short and readable) */
  function layout(tier, seed) {
    const n = GD.TIERS[tier].rows, rows = [];
    let k = 0; const r = () => hash(seed + ":" + k++);
    const puzzleRow = 1 + Math.floor(r() * Math.max(1, n - 2)), eliteRow = n >= 4 ? (puzzleRow === n - 2 ? 1 : n - 2) : -1;
    for (let i = 0; i < n; i++) {
      const w = i === 0 || i === puzzleRow ? 1 : 1 + (r() < 0.6 ? 1 : 0), row = [];
      for (let c = 0; c < w; c++) {
        let type;
        if (i === 0) type = "fight";
        else if (i === puzzleRow) type = "puzzle";
        else if (i === eliteRow && c === 0) type = "elite";
        else if (i === n - 1) type = c === 0 ? "rest" : "treasure";
        else { const x = r(); type = x < 0.5 ? "fight" : x < 0.7 ? "trap" : x < 0.85 ? "treasure" : "elite"; }
        row.push({ type, links: [] });
      }
      rows.push(row);
    }
    rows.push([{ type: "boss", links: [] }]);
    for (let i = 0; i < rows.length - 1; i++) for (const node of rows[i]) node.links = rows[i + 1].map((_, j) => j);   // every room leads to every room of the next row
    return rows;
  }
  /* where you can go in: the gate at the place you stand, if it's open. Returns the gate or null. */
  function here(s, t = nowS()) {
    if (!s || !on(s)) return null;
    for (const L of live(s, t)) if (!L.st.closed && t < L.g.end && L.g.site === s.location) return L;
    return null;
  }
  /* step through the gate. Returns null (you're in: s.dungeon is set) or a reason you can't. */
  function enter(s, t = nowS()) {
    if (!on(s)) return "Nothing here.";
    const L = here(s, t);
    if (!L) return "There's no open gate here.";
    if (s.trip?.status) return "Finish your trip first.";
    if (s.dungeon) return "You're already inside somewhere.";
    registerThemes();
    const tier = L.st.tier, T2 = GD.TIERS[tier], R = realmOf(L.g);
    s.dungeon = { place: nameOf(L.g, tier), theme: themeKey(R.id), tier: T2.dtier, rows: layout(tier, L.g.id + ":" + s.id + ":" + Math.floor(t / 600)), row: -1, col: 0, room: null, found: [], gold: 0, t,
      boss: R.boss[tier], gate: { id: L.g.id, tier, realm: R.id } };
    if (typeof DUNEVENTS !== "undefined") DUNEVENTS.clear(s);
    G.setHealth(s, G.curHealth(s, t), t);
    G.note(s, ` Stepped through the ${nameOf(L.g, tier)} into ${R.realm}`);
    return null;
  }
  let partySize = () => 1;
  /* a fresh room inside a gate: the realm's toughness on top, the boss grows with the party (dungeons.js enterRoom) */
  function dressRoom(s) {
    const d = s.dungeon, r = d?.room, gt = d?.gate; if (!gt || !r) return;
    const R = GD.REALMS[gt.realm], T2 = GD.TIERS[gt.tier];
    if (r.type === "trap" && !r.gateText) { r.gateText = true; }
    if (r.type === "puzzle" && !r.gateText) { r.gateText = true; r.text = `Three pillars of ${R.id === "mirror" ? "glass" : "black stone"} bar the way, each carved with a beast. ${r.text.replace(/^Three rotating pillars stand before a sealed gate\. /, "")}`; }
    const e = r.enemy; if (!e || e.gateDressed) return;
    e.gateDressed = true; e.demon = true; e.gateMat = R.mat;
    const k = T2.foe * (r.type === "boss" ? 1 + 0.55 * Math.max(0, partySize() - 1) : 1);   // [OURS] more health for every extra player
    const kd = T2.foe * (r.type === "boss" ? 1 + 0.06 * Math.max(0, partySize() - 1) : 1);   // damage barely moves: never one-shots
    e.health = Math.round(e.health * k); e.hp = e.health; e.damage = Math.round(e.damage * kd * 10) / 10;
    if (r.type === "boss") { e.boss = true; r.text = `${e.text} ${GD.TIERS[gt.tier].key === "gate" ? "It guards the way home." : "The whole place shakes with its anger."}`; }
  }
  /* after a choice inside: points for the gate, the boss closes it (dungeons.js act) */
  function afterAct(s, before, res, t = nowS()) {
    const gt = before; if (!gt || !res) return res;
    const g = byId(gt.id); if (!g) return res;
    const m = mine(s, g);
    let pts = 0;
    if (res.fight && res.fight.won) pts += res.cleared ? GD.PTS.boss[gt.tier] : (res.fight.e?.tags || []).includes("elite") ? GD.PTS.elite : GD.PTS.fight;
    if (res.cleared) { m.b = (m.b || 0) + 1; if (s.cleared) delete s.cleared[s.dungeon?.place || ""]; }
    if (!pts) return res;
    const before0 = state(g, s, t);
    m.p = (m.p || 0) + pts;
    const after = state(g, s, t);
    let extra = ` The gate weakens (+${pts}).`;
    if (!before0.closed && after.total >= after.need) {
      m.c = 1; m.ct = before0.tier; m.ca = t;
      extra = ` With a sound like the sky tearing, the ${nameOf(g, before0.tier)} collapses. You're thrown back out into the North.`;
      res.gateClosed = { id: g.id, name: nameOf(g, before0.tier), site: g.site };
      if (s.dungeon) s.dungeon.done = true;
    } else if (res.cleared) extra = ` The keeper falls, but the gate still holds (${after.total}/${after.need}). Others' fights count too.`;
    res.text = (res.text || "") + extra;
    publish(s, g);
    return res;
  }
  function wrapDungeons() {
    if (typeof DUNGEONS === "undefined" || wrapDungeons.done) return;
    wrapDungeons.done = true;
    const enter0 = DUNGEONS.enterRoom, act0 = DUNGEONS.act;
    DUNGEONS.enterRoom = function (s, ...rest) { const err = enter0.call(this, s, ...rest); if (!err && s?.dungeon?.gate) dressRoom(s); return err; };
    DUNGEONS.act = function (s, ...rest) {
      const gt = s?.dungeon?.gate ? { ...s.dungeon.gate } : null;
      const res = act0.call(this, s, ...rest);
      if (gt) { try { afterAct(s, gt, res); } catch (e) { console.warn("gates: act", e); } if (res?.gateClosed && api?.postNews) api.postNews(` ${s.name} closed the ${res.gateClosed.name} near ${res.gateClosed.site}!`); }
      return res;
    };
  }

  // ---------------------------------------------------------------- rewards
  function addTitle(s, t) { s.titles = s.titles || []; if (s.titles.includes(t)) return false; s.titles.push(t); return true; }
  function claimable(s, g, t = nowS()) {
    const m = s.ncg?.[g.id]; if (!m || m.claimed || !(m.p > 0)) return false;
    const st = state(g, s, t); return st.closed || t >= g.end;
  }
  function claim(s, id, t = nowS()) {
    const g = byId(id); if (!g || !claimable(s, g, t)) return null;
    const m = mine(s, g), st = state(g, s, t), T2 = GD.TIERS[st.tier], R = realmOf(g);
    m.claimed = true;
    const parts = [];
    if (!st.closed) {   // it burnt out on its own: something for trying
      const gold = 50; s.gold += gold; G.give(s, R.mat); parts.push(`${gold} gold`, D.ITEMS[R.mat].name);
      return ` The ${nameOf(g, st.tier)} burnt out before anyone could close it. For your trouble: ${parts.join(", ")}.`;
    }
    const share = Math.min(1, m.p / Math.max(1, st.need / Math.max(1, st.people)));
    const gold = Math.round(T2.gold * (0.5 + 0.5 * share)); s.gold += gold; parts.push(`${gold} gold`);
    const sh = Math.max(1, Math.round(T2.shards * (0.5 + 0.5 * share))); G.give(s, R.mat, sh); parts.push(`${D.ITEMS[R.mat].name} ×${sh}`);
    if (T2.heart && (m.b || 0) > 0) { G.give(s, "mat_gate_heart", T2.heart); parts.push(`${D.ITEMS.mat_gate_heart.name}${T2.heart > 1 ? " ×" + T2.heart : ""}`); }
    const title = ["Gatewarden", "Fortress-breaker", "Citadel-breaker"][st.tier];
    if (addTitle(s, title)) parts.push(`the title ${title}`);
    s.ncgStats = s.ncgStats || { closed: 0 }; s.ncgStats.closed++;
    return ` The ${nameOf(g, st.tier)} is gone and ${R.realm} lets go of the land. Your share: ${parts.join(", ")}.`;
  }
  function prune(s, t = nowS()) { if (s.ncg) for (const [k, v] of Object.entries(s.ncg)) if (!v || !(v.end > t - 3 * DAY)) delete s.ncg[k]; }

  // ---------------------------------------------------------------- map (map.js calls this every frame)
  const spriteCache = {};
  function sprite(key, w, h, draw) { if (!spriteCache[key]) spriteCache[key] = typeof ART !== "undefined" ? ART.canvas(w, h, draw) : null; return spriteCache[key]; }
  /* placeholder gate marker (to replace: gate-<realm> painting): a jagged black arch with the realm's light inside */
  function gateSprite(realm, tier, closed) {
    const R = GD.REALMS[realm];
    return sprite(`ncg-${realm}-${tier}-${closed ? 0 : 1}`, 48, 48, (g) => {
      if (!closed) { const gl = g.createRadialGradient(24, 28, 2, 24, 28, 22); gl.addColorStop(0, R.glow); gl.addColorStop(0.55, `rgba(${R.tint},.85)`); gl.addColorStop(1, `rgba(${R.tint},0)`); g.fillStyle = gl; g.beginPath(); g.ellipse(24, 28, 12, 17, 0, 0, 7); g.fill(); }
      g.fillStyle = closed ? "#5e5a56" : "#1a1210"; g.strokeStyle = "#0b0705"; g.lineWidth = 1.3;
      const spikes = 3 + tier * 2;
      for (const sg of [-1, 1]) { g.beginPath(); g.moveTo(24 + sg * 13, 46); g.quadraticCurveTo(24 + sg * 22, 24, 24 + sg * 4, 3); g.lineTo(24 + sg * 2, 8); g.quadraticCurveTo(24 + sg * 15, 24, 24 + sg * 6, 46); g.closePath(); g.fill(); g.stroke();
        for (let i = 0; i < spikes; i++) { const y = 10 + i * (32 / spikes), x = 24 + sg * (10 + 9 * Math.sin((y / 46) * Math.PI)); g.beginPath(); g.moveTo(x, y); g.lineTo(x + sg * 5, y - 3); g.lineTo(x + sg * 1, y + 3); g.fill(); } }
      if (tier >= 1) { g.fillStyle = closed ? "#6a6560" : "#2a1c16"; g.fillRect(4, 36, 8, 10); g.fillRect(36, 36, 8, 10); }
      if (tier >= 2) { g.fillRect(1, 26, 6, 20); g.fillRect(41, 26, 6, 20); }
      if (closed) { g.fillStyle = "#857a70"; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(12 + i * 6, 44, 3, 0, 7); g.fill(); } }
    });
  }
  function drawMap(g, P, sc, t, rm) {
    const S = me(); if (!S || !on(S) || typeof WORLD === "undefined") return;
    let L; try { L = live(S, nowS()); } catch (e) { return; }
    const tt = rm ? 0 : t || 0;
    for (const x of L) {
      if (!x.pos) continue;
      const R = realmOf(x.g), [cx, cy] = P(x.pos), [ex] = P([x.pos[0] + x.r, x.pos[1]]), pr = Math.abs(ex - cx);
      if (pr > 2) {   // the corruption: a soft ring of the realm's colour, breathing slowly
        const pu = rm ? 0.5 : (Math.sin(tt * 0.9 + x.g.b) + 1) / 2, a = x.st.closed ? 0.12 : 0.2 + 0.08 * pu;
        const gl = g.createRadialGradient(cx, cy, pr * 0.15, cx, cy, pr);
        gl.addColorStop(0, `rgba(${R.tint},${a})`); gl.addColorStop(0.75, `rgba(${R.tint},${a * 0.6})`); gl.addColorStop(1, `rgba(${R.tint},0)`);
        g.fillStyle = gl; g.beginPath(); g.arc(cx, cy, pr, 0, 7); g.fill();
      }
      const sp = gateSprite(x.g.realm, x.st.tier, x.st.closed), sz = (26 + 6 * x.st.tier) * sc;
      if (sp) g.drawImage(sp, cx - sz / 2, cy - sz * 1.1, sz, sz);
      if (!x.st.closed) { const bw = 30 * sc, by = cy - sz * 1.2; g.fillStyle = "rgba(14,8,6,.8)"; g.fillRect(cx - bw / 2 - sc, by - sc, bw + 2 * sc, 6 * sc); g.fillStyle = R.glow; g.fillRect(cx - bw / 2, by, bw * Math.min(1, x.st.total / x.st.need), 4 * sc); }
    }
  }

  // ---------------------------------------------------------------- the card under the map, the sheet, the Journal
  /* placeholder picture of a gate (to replace: gate-<realm>[-fortress|-citadel] 1600×900 paintings) */
  function pic(g, tier, w, h) {
    if (typeof ART === "undefined") return "";
    const key = `gate-${g.realm}${tier ? "-" + GD.TIERS[tier].key : ""}`;
    const image = typeof ASSETS === "undefined" ? null : ASSETS.img(key);
    const R = realmOf(g);
    const draw = image ? (c) => ASSETS.cover(c, image, w, h) : (c) => {
      const sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, "#120c0a"); sky.addColorStop(1, `rgb(${R.tint})`); c.fillStyle = sky; c.fillRect(0, 0, w, h);
      c.fillStyle = "rgba(10,6,4,.85)"; c.beginPath(); c.moveTo(0, h); for (let i = 0; i <= 12; i++) c.lineTo((i / 12) * w, h * (0.72 + 0.12 * Math.sin(i * 1.7 + g.b))); c.lineTo(w, h); c.fill();
      const sp = gateSprite(g.realm, tier, false); if (sp) { const s2 = h * 0.8; c.drawImage(sp, w / 2 - s2 / 2, h - s2 * 1.02, s2, s2); }
    };
    return ART.html(w, h, draw, { key: image ? key + "-painted" : `ncgpic-${g.realm}-${tier}-${w}`, cls: "ncg-pic", alt: "", painted: !!image });
  }
  const leftOf = (g, t) => { const s = Math.max(0, g.end - t), h = Math.floor(s / HOUR), mi = Math.floor((s % HOUR) / 60); return h ? `${h} h ${mi} min` : `${mi} min`; };
  const growIn = (g, st, t) => { const nx = GD.TIERS[st.tier + 1]; if (!nx || st.closed) return ""; const s = Math.max(0, g.start + nx.from * HOUR - t), h = Math.floor(s / HOUR), mi = Math.floor((s % HOUR) / 60); return h ? `${h} h ${mi} min` : `${mi} min`; };
  function lineOf(L) { const { g, st } = L; return st.closed ? "Closed" : `${nameOf(g, st.tier)} · ${st.total}/${st.need} to close`; }
  function button(S, L, t) {
    if (claimable(S, L.g, t)) return `<button class="btn sm pri" data-ncg="claim" data-id="${L.g.id}">Claim</button>`;
    if (L.st.closed) return "";
    if (S.location === L.g.site && !S.trip?.status) return `<button class="btn sm danger" data-ncg="enter" data-id="${L.g.id}">Step through</button>`;
    return `<button class="btn sm" data-act="go" data-place="${esc(L.g.site)}">Go</button>`;
  }
  function cardHTML(S, t = nowS()) {
    if (!on(S)) return "";
    const L = live(S, t).filter((x) => !x.st.closed || claimable(S, x.g, t));
    if (!L.length) return "";
    return `<div class="ncg-card">${L.map((x) => `<div class="ncg-strip ncg-${x.g.realm}" data-ncg="open" data-id="${x.g.id}">${pic(x.g, x.st.tier, 56, 40)}
      <div class="ncg-t"><b>${esc(nameOf(x.g, x.st.tier))}</b><span class="sub">${esc(x.g.site)} · ${esc(lineOf(x))}</span><div class="bar ncg-bar"><i style="width:${Math.round(100 * Math.min(1, x.st.total / x.st.need))}%"></i></div></div>${button(S, x, t)}</div>`).join("")}</div>`;
  }
  function detailHTML(g, S, t = nowS()) {
    const st = state(g, S, t), R = realmOf(g), m = S.ncg?.[g.id] || {}, gi = growIn(g, st, t);
    const btn = claimable(S, g, t) ? `<button class="btn pri ncg-wide" data-ncg="claim" data-id="${g.id}">Claim your reward</button>`
      : st.closed ? "" : S.location === g.site && !S.trip?.status ? `<button class="btn danger ncg-wide" data-ncg="enter" data-id="${g.id}">Step through the gate</button>`
      : `<button class="btn ncg-wide" data-act="go" data-place="${esc(g.site)}">Travel to ${esc(g.site)}</button>`;
    return `<div class="ncg-sheet">${pic(g, st.tier, 320, 120)}<h2>${esc(nameOf(g, st.tier))}</h2>
      <p class="sub">${esc(g.site)}, ${esc(g.hold)} · ${st.closed ? "Closed" : `${leftOf(g, t)} until it burns out`}</p>
      <p>${esc(R.enter)}</p>
      <p class="sub">${st.total}/${st.need} to close${m.p ? ` · you: ${m.p}` : ""}${st.names.length ? ` · with you: ${st.names.slice(0, 6).map(esc).join(", ")}` : ""}</p>
      <div class="bar ncg-bar"><i style="width:${Math.round(100 * Math.min(1, st.total / st.need))}%"></i></div>
      ${gi ? `<p class="sub ncg-grow">If nobody closes it, it grows into the ${esc(nameOf(g, st.tier + 1))} in ${gi}.</p>` : ""}
      ${btn}
      <details class="ncg-rules"><summary class="sub">How it works</summary><p class="sub">Step through, fight your way across ${esc(R.realm)} and bring down its keeper. Every fight anyone wins inside weakens the gate; when enough of you have, it collapses. Left alone it grows: a fortress after 8 hours, a citadel after 20, with tougher keepers and bigger rewards. Around it the land turns, and beasts on the roads there come out demon-touched.</p></details>
      <button class="btn ncg-wide" data-act="close">Close</button></div>`;
  }
  function journal() {
    const S = me(); if (!S || !on(S)) return "";
    const t = nowS(), L = live(S, t), nx = upcoming(t), rc = recent(t).filter((g) => claimable(S, g, t));
    if (!L.length && !rc.length) return "";
    return `<div class="panel ncg-j"><h2>Demon gates</h2><div class="list">${L.map((x) => `<div class="item"><div class="t">${esc(nameOf(x.g, x.st.tier))}<span>${esc(x.g.site)} · ${esc(lineOf(x))}</span></div><button class="btn sm ${claimable(S, x.g, t) ? "pri" : ""}" data-ncg="open" data-id="${x.g.id}">${claimable(S, x.g, t) ? "Claim" : "Open"}</button></div>`).join("")}
      ${rc.map((g) => `<div class="item on"><div class="t">${esc(nameOf(g, state(g, S, t).tier))}<span>Over, your reward is waiting</span></div><button class="btn sm pri" data-ncg="claim" data-id="${g.id}">Claim</button></div>`).join("")}</div>
      ${nx ? `<p class="sub">The air feels thin somewhere. Another gate will open soon.</p>` : ""}</div>`;
  }

  // ---------------------------------------------------------------- live: announcements, the card, the map tint
  let api = null, loopT = null, lastSig = "";
  const me = () => (api ? api.S() : null);
  function publish(S, g) { if (typeof Store !== "undefined" && Store.put) Store.put("wevents", `${g.id}-${S.id}`, record(S, g)); }
  function announce(S, t) {
    S.ncgSeen = S.ncgSeen || {};
    let changed = false;
    for (const x of live(S, t)) {
      const seen = S.ncgSeen[x.g.id], key = x.st.closed ? 9 : x.st.tier;
      if (seen === key) continue;
      if (seen != null && key !== 9 && key <= seen) continue;
      S.ncgSeen[x.g.id] = key; changed = true;
      const line = x.st.closed ? `The ${nameOf(x.g, x.st.tier)} near ${x.g.site} has been closed.`
        : x.st.tier === 0 ? `A demon gate has torn open near ${x.g.site}, in ${x.g.hold}.`
        : `Nobody closed it: the gate near ${x.g.site} has grown into the ${nameOf(x.g, x.st.tier)}.`;
      G.note(S, " " + line);
      if (seen === undefined && x.st.closed) continue;   // closed before you ever saw it: just the note
      if (typeof POLISH !== "undefined" && !x.st.closed) POLISH.banner("quest", "Demon gate", nameOf(x.g, x.st.tier), "");
      api.toast(line);
    }
    for (const [k, v] of Object.entries(S.ncgSeen)) { const g = byId(k); if (!g || g.end < t - 2 * DAY) { delete S.ncgSeen[k]; changed = true; } }
    if (changed) { prune(S, t); api.persist(); }
  }
  function tint(S, t) {
    if (typeof document === "undefined") return;
    const L = on(S) && S && !S.dungeon ? corruptAt([S.x, S.y], S, t) : null;
    document.body.classList.toggle("nc2-corrupt", !!L);
    if (L) document.body.style.setProperty("--ncg-tint", `rgba(${realmOf(L.g).tint},.22)`);
  }
  function render(force) {
    const S = me(), el = typeof document !== "undefined" ? document.getElementById("ncgates") : null; if (!S || !el) return;
    const t = nowS(), html = cardHTML(S, t);
    if (!force && html === lastSig) return;
    lastSig = html; el.innerHTML = html;
  }
  function loop() {
    const S = me(); if (!S) return;
    if (!on(S)) { const el = document.getElementById("ncgates"); if (el && el.innerHTML) el.innerHTML = ""; document.body.classList.remove("nc2-corrupt"); return; }
    if (!document.getElementById("ncgates")) { const after = document.getElementById("wev") || document.getElementById("raid"); if (!after) return; const el = document.createElement("div"); el.id = "ncgates"; after.after(el); el.addEventListener("click", (e) => { if (e.target.closest("[data-act]") && api.click) api.click(e); }); lastSig = ""; }
    try { const t = nowS(); announce(S, t); render(false); tint(S, t); } catch (e) { console.warn("gates", e); }
  }
  function onClick(e) {
    if (!api) return;
    if (e.target.closest('.ncgsheet [data-act="go"]')) { if (document.querySelector(".ncgsheet")) api.closeModal(); return; }
    const b = e.target.closest("[data-ncg]"); if (!b || b.disabled) return;
    const S = me(); if (!S || !on(S)) return;
    if (e.target.closest("button[data-act]") && !e.target.closest("button[data-ncg]")) return;
    const act = b.dataset.ncg, t = nowS(), g = byId(b.dataset.id);
    if (typeof SOUND !== "undefined") try { SOUND.fx("click"); } catch (er) { /* ignore */ }
    if (act === "open" && g) { api.closeModal(); return void api.openModal(detailHTML(g, S, t), "ncgsheet"); }
    if (act === "claim") { const msg = claim(S, b.dataset.id, t); if (!msg) return api.toast("Nothing to claim yet."); api.closeModal(); api.persist(true); render(true); return api.showMessage("Demon gate", msg); }
    if (act === "enter") { const err = enter(S, t); if (err) return api.toast(err); api.closeModal(); if (g) publish(S, g); api.enterDungeon(); }
  }
  /* ui.js, once the main screen is up: { S, persist, toast, showMessage, openModal, closeModal, postNews, click, enterDungeon, party } */
  function mount(a) {
    api = a;
    if (a.party) partySize = () => { try { const p = a.party(); return p && Array.isArray(p.members) ? Math.max(1, Math.min(8, p.members.length)) : 1; } catch (e) { return 1; } };
    registerThemes(); wrapDungeons();
    if (typeof Store !== "undefined" && Store.watch) Store.watch("wevents", (list) => { setDocs(list); render(true); });
    if (!mount.bound) { document.addEventListener("click", onClick); mount.bound = true; }
    clearInterval(loopT); loopT = setInterval(loop, 1000); loop();
  }

  // placeholder art the painters should replace (gate + realm art is top priority)
  if (typeof ARTTODO !== "undefined") {
    for (const R of Object.values(GD.REALMS)) {
      ARTTODO.add(`gate-${R.id}`, { size: "1600×900", file: `gate-${R.id}.webp`, what: `The ${R.name}: a jagged demon gate standing in the wild, ${R.realm} glowing inside (new campaign)`, where: "gates.js (gate card, sheet)" });
      ARTTODO.add(`gate-${R.id}-fortress`, { size: "1600×900", file: `gate-${R.id}-fortress.webp`, what: `The ${R.fort}: the gate grown into a walled demon fortress`, where: "gates.js" });
      ARTTODO.add(`gate-${R.id}-citadel`, { size: "1600×900", file: `gate-${R.id}-citadel.webp`, what: `The ${R.citadel}: a towering demon citadel over a corrupted land`, where: "gates.js" });
      ARTTODO.add(`room-x-gate_${R.id}`, { size: "1600×900", file: `room-<fight|elite|trap|treasure|puzzle|rest|boss>-gate_${R.id}.webp`, what: `Rooms inside ${R.realm} (one painting per room type; borrows temple rooms until then)`, where: "dunrooms.js via gates.js" });
    }
  }

  return { on, gateIn, active, upcoming, recent, byId, timeTier, setDocs, record, rows, state, radius, live, corruptAt, roadFoe, loot, layout, here, enter, dressRoom, afterAct,
    claimable, claim, prune, drawMap, cardHTML, detailHTML, journal, mount, registerThemes, wrapDungeons, nameOf, BLOCK, LIFE, _setParty: (f) => { partySize = f; } };
})();
if (typeof module !== "undefined") module.exports = GATES;
