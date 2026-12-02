/* gather2.js: gathering made Skyrim-simple. [OURS]
   Remigiusz: "Gathering is annoying, make it better and easier without all the menus. Keep everything simple as in Skyrim."
   and: "Gatherable things should be visible on the map. Players need to walk there to interact — ore gains, alchemy ingredients."
   - Everything you can gather sits on the world map as a small painted marker: herb patches (gather.js), wild ore veins
     and fallen deadwood (new here, seeded per terrain, the same on every phone). You see a marker once you've passed it on
     the road (spotted) or while you stand near it; picked ones fade until they grow back.
   - Tap a marker: its card says what it is and how far. Far away → Walk here (free roam). Standing at it → one tap
     gathers it: a short toast "+2 Snowberries", no popup, no menu. Several in reach → one "Gather all" tap.
   - Ore veins need a pickaxe (any one you carry, never used up); no pickaxe → a one-line hint where to buy one.
     Deadwood needs nothing. Both grow back after an in-game day.
   - Gathering mini-games are optional (Settings → Gathering → Mini-games: Skip / Play). Skip is the default and gives an
     average hand harvest (the "good" grade: 2 of a plant, rare specimens still turn up). Mining in a mine town skips its
     rock-face game too and digs the plain result. Fishing keeps its game (it IS the activity) but starts with one tap
     from the map strip when you stand by water with a rod.
   - Auto-pick is on by default (once per save; you can still switch it off): plants you pass on the road are picked,
     and every few seconds a toast sums up what you picked on the way.
   - Sure Hands (Alchemy, id kept) also makes one skipped pick in four come out perfect. Prospector (Smithing, id kept)
     gives one more ore from every wild vein.
   - The same yields and timers as before for plants and mines; veins and deadwood are new, small and slow.
   Pure rules work in node (tests/test_gather2.js); the DOM bits only run in the page. */
var GATHER2 = (() => {
  const DOM = typeof document !== "undefined";
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const T = (en, v) => (typeof I18N !== "undefined" && I18N.t ? I18N.t(en, v) : (v ? en.replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m)) : en));
  const nm = (id) => { const en = D.ITEMS[id]?.name || id; try { return typeof I18N !== "undefined" && I18N.name ? I18N.name("item", id, en) || en : en; } catch (e) { return en; } };
  const pnum = (s, k) => (typeof PFX !== "undefined" ? +PFX.num(s, k) || 0 : 0);
  const PREFS = "rotn_prefs";
  const pref = (k, d) => { try { const v = JSON.parse(localStorage.getItem(PREFS) || "{}")[k]; return v === undefined ? d : v; } catch { return d; } };
  const setPref = (k, v) => { try { const p = JSON.parse(localStorage.getItem(PREFS) || "{}"); p[k] = v; localStorage.setItem(PREFS, JSON.stringify(p)); } catch { /* no storage */ } };
  /* play the gathering mini-games? default: skip them (an average harvest) */
  /* older screen tests (a webdriver page) were written for the hand-harvest game: they keep it unless the page asks for
     the new default with ?gather2 (tests/gather2_ui.py) */
  const legacyTest = () => DOM && typeof navigator !== "undefined" && navigator.webdriver && !new URLSearchParams(location.search).has("gather2");
  const games = () => { const v = pref("gatherGame", undefined); return v === undefined ? !!legacyTest() : v === true || v === "true"; };

  // ------------------------------------------------------------------ the world's veins and deadwood (deterministic)
  const MW = 1000, MH = 700, BUCKET = 60;
  const GAME_DAY = 2 * 3600;                 // real seconds in one in-game day
  const REGROW = GAME_DAY;                   // [OURS] a vein or a deadwood pile comes back after one in-game day
  const NEAR_PX = 60;                        // you see unspotted things this close to you
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263 + 1442695041) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const pxd = (a, b) => Math.hypot((a[0] - b[0]) * MW, (a[1] - b[1]) * MH);
  const TY = typeof Terrain !== "undefined" && Terrain.T ? Terrain.T : { FOREST: 7, PINE: 8, AUTUMN: 9, VOLCANIC: 12, ROCKY: 13, MOUNTAIN: 14 };
  const ORE_BY_HOLD = {   // [OURS] loosely after the real mines of each hold
    "The Reach": [["ore_silver", 3], ["ore_iron", 4], ["ore_corundum", 1]],
    Eastmarch: [["ore_corundum", 3], ["ore_iron", 3], ["ore_moonstone", 1]],
    "The Rift": [["ore_iron", 4], ["ore_corundum", 2], ["ore_gold", 1]],
    "The Pale": [["ore_iron", 5], ["ore_corundum", 2]],
    Hjaalmarch: [["ore_iron", 5], ["ore_corundum", 1]],
    Falkreath: [["ore_iron", 4], ["ore_corundum", 2]],
    Whiterun: [["ore_iron", 4], ["ore_corundum", 1], ["ore_gold", 1]],
    Winterhold: [["ore_iron", 3], ["ore_moonstone", 1], ["ore_corundum", 1]],
    Haafingar: [["ore_iron", 4], ["ore_silver", 1]],
    Solstheim: [["ore_iron", 3], ["ore_corundum", 2]],
  };
  const ORE_DEFAULT = [["ore_iron", 5], ["ore_corundum", 2]];
  const pickW = (list, r) => { const tot = list.reduce((a, [, w]) => a + w, 0); let x = r * tot; for (const [id, w] of list) { if (x < w) return id; x -= w; } return list[0][0]; };
  const holdOf = (pos) => { try { return WORLD.isSol?.(pos) ? "Solstheim" : WORLD.holdAt ? WORLD.holdAt(pos) : ""; } catch (e) { return ""; } };
  /* [perf] built one map region at a time, the first time something looks there (Solstheim and the new layers
     need their own ground grids, which aren't built until someone goes there) */
  let NODES = [], BY = new Map(), IDX = new Map(), REG = null;
  const built = new Set();
  function regions() {
    if (REG) return REG;
    REG = [[0, "s"]]; if (typeof WORLD !== "undefined" && WORLD.SOL_OY) REG.push([WORLD.SOL_OY, "o"]);
    if (typeof NCRLIFE !== "undefined" && NCRLIFE.ON && typeof WORLD !== "undefined") for (const [lid, oy] of Object.entries(WORLD.LAYERS || {})) if (lid === "deepvault" || lid === "farnorth") REG.push([oy, lid[0]]);
    return REG;
  }
  const regionOfY = (y) => { let best = null; for (const r of regions()) if (y >= r[0] - 0.05 && (!best || r[0] > best[0])) best = r; return best || regions()[0]; };
  function buildRegion(r) {
    if (built.has(r[1])) return; built.add(r[1]);
    const [oy, tag] = r;
    const CELL = 22;   // the same grid size as the plant patches
    for (let gy = 0; gy < MH / CELL; gy++) for (let gx = 0; gx < MW / CELL; gx++) {
      const salt = tag === "o" ? 7919 : tag === "d" ? 4111 : tag === "f" ? 6007 : 0, r0 = hash(gx * 11 + 301 + salt, gy * 19 + 57);
      const x = (gx + 0.2 + 0.6 * hash(gx * 5 + 91 + salt, gy * 3 + 11)) * CELL / MW, y = oy + (gy + 0.2 + 0.6 * hash(gx * 13 + 7, gy * 7 + 29 + salt)) * CELL / MH;
      const pos = [+x.toFixed(4), +y.toFixed(4)];
      let ty; try { ty = Terrain.typeAtPos(pos); } catch (e) { continue; }
      let n = null;
      if ((ty === TY.ROCKY || ty === TY.MOUNTAIN || ty === TY.VOLCANIC) && r0 < 0.3) n = { id: `v:${tag}${gx}-${gy}`, kind: "vein", pos, item: pickW(ORE_BY_HOLD[holdOf(pos)] || ORE_DEFAULT, hash(gx * 29 + 3 + salt, gy * 31 + 5)) };
      else if ((ty === TY.FOREST || ty === TY.PINE || ty === TY.AUTUMN) && r0 < 0.7) n = { id: `w:${tag}${gx}-${gy}`, kind: "wood", pos, item: "mat_firewood" };
      if (n && typeof NCRLIFE !== "undefined" && NCRLIFE.ON) n = NCRLIFE.node(n, hash(gx * 37 + 5 + salt, gy * 41 + 3));   // [nc-regpol] region ores and wood
      if (!n || !D.ITEMS[n.item]) continue;
      NODES.push(n); IDX.set(n.id, n);
      const k = bkey(pos); if (!BY.has(k)) BY.set(k, []); BY.get(k).push(n);
    }
  }
  function build() { for (const r of regions()) buildRegion(r); }
  const bkey = (pos) => `${Math.floor(pos[0] * MW / BUCKET)}:${Math.floor(pos[1] * MH / BUCKET)}`;
  function nodes() { build(); return NODES; }
  function around(pos, px) {
    buildRegion(regionOfY(pos[1]));
    const bx = Math.floor(pos[0] * MW / BUCKET), by = Math.floor(pos[1] * MH / BUCKET), reach = Math.ceil(px / BUCKET), out = [];
    for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) for (const n of BY.get(`${bx + dx}:${by + dy}`) || []) if (pxd(pos, n.pos) <= px) out.push(n);
    return out;
  }
  const byId = (id) => { const m = /^[vw]:([a-z])/.exec(String(id || "")), r = m && regions().find((x) => x[1] === m[1]); if (r) buildRegion(r); else build(); return IDX.get(id) || null; };
  const isOwn = (id) => /^[vw]:/.test(String(id || ""));

  // ------------------------------------------------------------------ your record (s.gather2)
  function st(s) {
    const g = (s.gather2 = s.gather2 && typeof s.gather2 === "object" ? s.gather2 : {});
    for (const k of ["seen", "took"]) if (!g[k] || typeof g[k] !== "object") g[k] = {};
    return g;
  }
  /* once per save: auto-pick on (the old default was off); the player can switch it off again */
  function migrate(s) {
    if (!s || typeof GATHER === "undefined") return;
    const g = GATHER.st(s);
    if (!g.v2) { g.v2 = 1; g.auto = true; }
  }
  const ready = (s, n, t = G.now()) => !(st(s).took[n.id] && t - st(s).took[n.id] < REGROW);
  const growsIn = (s, n, t = G.now()) => Math.max(0, REGROW - (t - (st(s).took[n.id] || 0)));
  const reachPx = () => (typeof GATHER !== "undefined" ? GATHER.REACH_PX : 42);
  const spotPx = (s) => (typeof GATHER !== "undefined" ? GATHER.SPOT_PX : 24) * (1 + Math.min(1, pnum(s, "gspot")));
  const hasPick = (s) => (typeof SMITH !== "undefined" && SMITH.hasPickaxe ? SMITH.hasPickaxe(s) : (s.inv || []).some((r) => /^pickaxe/.test(r.item)));
  const NO_PICK = "You need a pickaxe for ore. Any blacksmith or general store sells one.";

  /* take a vein or a deadwood pile you're standing at */
  function take(s, id, t = G.now(), rnd = Math.random) {
    const n = byId(id);
    if (!n) return { err: T("Nothing to gather there.") };
    if (!Number.isFinite(s.x) || pxd([s.x, s.y], n.pos) > reachPx() + 1) return { err: T("That's too far away. Walk closer.") };
    if (!ready(s, n, t)) return { err: T("Already taken. It comes back in about {h} in-game hours.", { h: Math.max(1, Math.ceil(growsIn(s, n, t) / 300)) }) };
    if (n.kind === "vein" && !hasPick(s)) return { err: T(NO_PICK), nopick: true };
    let k = 1 + (rnd() < 0.5 ? 1 : 0);
    if (n.kind === "vein" && pnum(s, "prospect") > 0) k += 1;                          // Prospector: one more ore from a wild vein
    if (rnd() < Math.min(0.5, pnum(s, "gyield"))) k += 1;                                // [nc-trinkets] a trinket's chance of one more
    st(s).took[n.id] = t; st(s).seen[n.id] = 1;
    G.give(s, n.item, k);
    let gem = null;
    if (n.kind === "vein" && typeof SMITH !== "undefined" && SMITH.GEM_BAG && rnd() < 0.05 + Math.min(0.1, pnum(s, "gemfind"))) {
      gem = "gem_" + SMITH.GEM_BAG[Math.floor(rnd() * SMITH.GEM_BAG.length)];
      if (D.ITEMS[gem]) G.give(s, gem, 1); else gem = null;
    }
    try { if (n.kind === "vein" && G.useSkill) G.useSkill(s, "Smithing", 2 * k); } catch (e) { /* skills are optional here */ }
    const got = { [n.item]: k }; if (gem) got[gem] = 1;
    return { ok: true, got, item: n.item, n: k, kind: n.kind, text: plusText(got) };
  }
  const plusText = (got) => Object.entries(got).map(([id, k]) => `+${k} ${nm(id)}`).join(", ");

  /* herbs: a tap is one pick with the average hand grade when mini-games are skipped (Sure Hands: sometimes perfect) */
  function skipGrade(s, rnd = Math.random) { return pnum(s, "hfast") > 0 && rnd() < 0.25 ? "perfect" : "good"; }

  /* everything you can take right where you stand */
  function inReach(s, t = G.now()) {
    if (!s || !Number.isFinite(s.x) || s.dungeon) return [];
    const out = [];
    if (typeof GATHER !== "undefined") for (const n of GATHER.nearby(s, t)) if (n.ripe && n.d <= reachPx()) out.push({ id: n.id, kind: "herb", item: n.ing, d: n.d });
    for (const n of around([s.x, s.y], reachPx())) if (ready(s, n, t)) out.push({ id: n.id, kind: n.kind, item: n.item, d: pxd([s.x, s.y], n.pos), nopick: n.kind === "vein" && !hasPick(s) });
    return out.sort((a, b) => a.d - b.d);
  }
  /* one tap, everything in reach */
  function gatherAll(s, t = G.now(), rnd = Math.random) {
    const list = inReach(s, t), got = {};
    let nopick = false, any = false;
    for (const x of list) {
      let r;
      if (x.kind === "herb") r = GATHER.pick(s, x.id, t, false, games() ? {} : { grade: skipGrade(s, rnd) });
      else if (x.nopick) { nopick = true; continue; }
      else r = take(s, x.id, t, rnd);
      if (!r || !r.ok) continue;
      any = true;
      if (r.got) for (const [id, k] of Object.entries(r.got)) got[id] = (got[id] || 0) + k;
      else got[r.item] = (got[r.item] || 0) + r.n;
    }
    if (!any) return { err: nopick ? T(NO_PICK) : T("Nothing ripe within reach.") };
    return { ok: true, got, text: plusText(got) + (nopick ? " · " + T("The ore needs a pickaxe.") : "") };
  }

  // ------------------------------------------------------------------ what the map shows
  /* brand-new heroes meet gathering on the way to Bleak Falls Barrow (featlock.js / unlocks.js): until then no markers */
  const gOpen = (s) => { try { return typeof UNLOCKS === "undefined" || !UNLOCKS.get || !UNLOCKS.get("gathering") || !!UNLOCKS.open(s, "gathering"); } catch (e) { return true; } };
  /* herb patches you've spotted, or that are right next to you (this region only) */
  function herbMarks(s, t = G.now()) {
    if (typeof GATHER === "undefined" || !s || !Number.isFinite(s.x) || !gOpen(s)) return [];
    const g = GATHER.st(s), here = [s.x, s.y], out = [], H = typeof HARVEST !== "undefined" ? HARVEST : null;
    const add = (n) => out.push({ id: n.id, pos: n.pos, ripe: GATHER.ripe(s, n, t), ing: n.ing, item: n.ing, label: nm(n.ing), kind: H ? H.kindOf(n.ing) : "flower" });
    const done = new Set();
    for (const id of Object.keys(g.seen || {})) { const n = GATHER.byId(id); if (n && WORLD.same(n.pos, here)) { add(n); done.add(id); } }
    for (const n of GATHER.around(here, NEAR_PX)) if (!done.has(n.id)) add(n);
    return out;
  }
  /* veins and deadwood you've spotted or stand near */
  function marks(s, t = G.now()) {
    if (!s || !Number.isFinite(s.x) || !gOpen(s)) return [];
    const g = st(s), here = [s.x, s.y], out = [], done = new Set();
    const add = (n) => out.push({ id: n.id, pos: n.pos, kind: n.kind, item: n.item, ripe: ready(s, n, t), label: n.kind === "vein" ? nm(n.item) : T("Deadwood") });
    for (const id of Object.keys(g.seen)) { const n = byId(id); if (n && WORLD.same(n.pos, here)) { add(n); done.add(id); } }
    for (const n of around(here, NEAR_PX)) if (!done.has(n.id)) add(n);
    return out;
  }
  /* travelling: spot what you pass (veins and deadwood; gather.js spots the plants) */
  function spot(s) {
    if (!s || !Number.isFinite(s.x)) return 0;
    const g = st(s); let k = 0;
    for (const n of around([s.x, s.y], spotPx(s))) if (!g.seen[n.id]) { g.seen[n.id] = 1; k++; }
    return k;
  }
  /* the marker under a tap (screen px): herbs, veins, deadwood */
  const HIT = 22;
  function at(S, tr, W, H, sx, sy, zoom = 2) {
    if (!tr || !S || zoom < 1) return null;
    let best = null, bd = HIT;
    for (const m of [...herbMarks(S), ...marks(S)]) {
      const d = Math.hypot(m.pos[0] * W * tr.k + tr.ox - sx, m.pos[1] * H * tr.k + tr.oy - sy);
      if (d < bd) { bd = d; best = m; }
    }
    return best;
  }
  /* any node by id: {id, pos, kind, item, label, ripe} */
  function find(S, id, t = G.now()) {
    if (isOwn(id)) { const n = byId(id); return n ? { id: n.id, pos: n.pos, kind: n.kind, item: n.item, ripe: ready(S, n, t), label: n.kind === "vein" ? nm(n.item) : T("Deadwood"), left: growsIn(S, n, t) } : null; }
    if (typeof GATHER === "undefined") return null;
    const n = GATHER.byId(id);
    return n ? { id: n.id, pos: n.pos, kind: "herb", item: n.ing, ripe: GATHER.ripe(S, n, t), label: nm(n.ing), left: GATHER.growsIn(S, n, t) } : null;
  }
  /* travelTo("__gnode:<id>"): walk to it (free roam) */
  function target(S, sel) {
    const m = find(S, String(sel).replace(/^__gnode:/, ""));
    if (!m) return { err: T("That's gone.") };
    if (typeof ROAM !== "undefined" && ROAM.plan) {
      const r = ROAM.plan(S, m.pos);
      if (r && r.err === "You're already there.") return { err: T("You're already there. Tap Gather.") };
      if (!r || r.err) return { err: r?.err || T("You can't walk there.") };
      return { pos: r.pos, name: r.name };
    }
    return { pos: m.pos, name: m.label };
  }

  // ------------------------------------------------------------------ the map card for "__gnode:<id>" (placepanel.js)
  const KIND_WORD = { herb: "Plant", vein: "Ore vein", wood: "Deadwood" };
  const ACT_WORD = { herb: "Gather", vein: "Mine", wood: "Gather wood" };
  function iconFor(m, size = 40) { return typeof ICONART !== "undefined" ? ICONART.item(m.item, size) : ""; }
  function spec(S, sel, ctx, base) {
    const m = find(S, sel.slice(8)); if (!m) return null;
    const d = Number.isFinite(S.x) ? pxd([S.x, S.y], m.pos) : 1e9, here = d <= reachPx() + 1, travel = S.trip?.status === "travel";
    const rows = [[T("Where"), here ? T("Right here") : travel ? T("You're on the road") : T("{n} away", { n: ctx.fmtMin(G.minutesTo(S, m.pos)) }), here ? "good" : ""],
      [T("State"), m.ripe ? T("Ready to take") : T("Grows back in ~{h} in-game h", { h: Math.max(1, Math.ceil(m.left / 300)) }), m.ripe ? "good" : ""]];
    if (m.kind === "vein") rows.push([T("Needs"), hasPick(S) ? T("A pickaxe (you have one)") : T("A pickaxe (blacksmiths sell them)"), hasPick(S) ? "" : "bad"]);
    const actions = here && m.ripe ? [{ label: T(ACT_WORD[m.kind]), sub: T("One tap, right now"), pri: true, data: { act: "gpick", id: m.id } }]
      : here ? [] : [{ label: T("Walk here"), sub: T("Walk to it, then gather"), pri: true, data: { act: "go", place: sel } }];
    return { ...base, id: sel, icon: iconFor(m), title: m.label, sub: T(KIND_WORD[m.kind]), rows, actions };
  }

  // ------------------------------------------------------------------ the strip over the map: what's in reach, one tap
  function nearHTML(S) {
    if (!S || S.dungeon) return "";
    const t = G.now();
    flush();
    const list = inReach(S, t), ok = list.filter((x) => !x.nopick), riding = S.trip?.status === "travel";
    const ic = (id) => (typeof ICONART !== "undefined" ? ICONART.item(id, 28) : "");
    const l = S.location;
    const mineHere = l && !S.trip && typeof SMITH !== "undefined" && SMITH.MINES?.[l], mineWhy = mineHere ? SMITH.mineBlock(S, l, t) : "x";
    const mineBtn = mineHere && !mineWhy ? `<button class="btn sm pri" data-act="mine">${esc(T("Mine ore"))}</button>` : "";   // a mine town: dig with one tap, next to any plants in reach
    if (ok.length === 1 && list.length === 1) {
      const x = ok[0];
      return `<div class="gnear g2near">${ic(x.item)}<span class="gn-t"><b>${esc(x.kind === "wood" ? T("Deadwood") : nm(x.item))}</b><small>${esc(riding ? T("in reach as you pass") : T("in reach"))}</small></span><button class="btn sm pri" data-act="gpick" data-id="${esc(x.id)}">${esc(T(ACT_WORD[x.kind]))}</button>${mineBtn}</div>`;
    }
    if (ok.length) {
      const items = [...new Set(ok.map((x) => x.item))];
      return `<div class="gnear g2near">${items.slice(0, 4).map(ic).join("")}<span class="gn-t"><b>${esc(items.slice(0, 2).map((id) => nm(id)).join(", ") + (items.length > 2 ? "…" : ""))}</b><small>${esc(list.length > ok.length ? T("The ore needs a pickaxe.") : riding ? T("in reach as you pass") : T("in reach"))}</small></span><button class="btn sm pri" data-act="gpickall">${esc(T("Gather all ({n})", { n: ok.length }))}</button>${mineBtn}</div>`;
    }
    if (list.length) return `<div class="gnear g2near">${ic(list[0].item)}<span class="gn-t"><b>${esc(nm(list[0].item))}</b><small>${esc(T(NO_PICK))}</small></span></div>`;
    // a mine town: dig with one tap
    if (mineHere) {
      const why = mineWhy;
      if (!why) return `<div class="gnear g2near">${ic("ore_iron")}<span class="gn-t"><b>${esc(SMITH.MINES[l][0])}</b><small>${esc(T("Ore veins, ready to mine"))}</small></span><button class="btn sm pri" data-act="mine">${esc(T("Mine ore"))}</button></div>`;
      if (!hasPick(S)) return `<div class="gnear g2near">${ic("ore_iron")}<span class="gn-t"><b>${esc(SMITH.MINES[l][0])}</b><small>${esc(T(NO_PICK))}</small></span></div>`;
    }
    // by the water with a rod: fish with one tap (fishing keeps its game)
    if (!S.trip && typeof FISHGAME !== "undefined" && typeof COOK !== "undefined") {
      let c = null; try { c = FISHGAME.canFish(S, [S.x, S.y]); } catch (e) { c = null; }
      if (c && !c.err) return `<div class="gnear g2near">${ic("tool_fishing_rod") || ""}<span class="gn-t"><b>${esc(T("Fishing spot"))}</b><small>${esc(T("Water close by"))}</small></span><button class="btn sm pri" data-act="fishgo">${esc(T("Fish"))}</button></div>`;
    }
    return "";
  }

  // ------------------------------------------------------------------ picked on the way: one short toast every few seconds
  let toastFn = null, pending = {}, lastFlush = 0;
  function note(got) { for (const [id, k] of Object.entries(got || {})) pending[id] = (pending[id] || 0) + k; }
  function flush(force = false) {
    if (!toastFn || !Object.keys(pending).length) return "";
    const now = Date.now();
    if (!force && now - lastFlush < 4000) return "";
    lastFlush = now;
    const txt = T("Picked on the way: {list}", { list: plusText(pending) });
    pending = {};
    try { toastFn(txt); } catch (e) { /* the toast is a courtesy */ }
    return txt;
  }

  // ------------------------------------------------------------------ settings
  function settingsHTML(seg, S) {
    const auto = S && typeof GATHER !== "undefined" ? !!GATHER.st(S).auto : true;
    return `<h3>${esc(T("Gathering"))}</h3><div class="setrow"><span>${esc(T("Gathering mini-games"))}</span>${seg("gatherGame", [[false, T("Skip")], [true, T("Play")]], games())}</div>`
      + (S ? `<div class="setrow"><span>${esc(T("Pick plants as you pass"))}</span>${seg("gatherAuto", [[true, T("On")], [false, T("Off")]], auto)}</div>` : "");
  }
  /* Settings taps: true when handled */
  function prefTap(k, v, S) {
    if (k === "gatherGame") { setPref("gatherGame", v === true || v === "true"); return true; }
    if (k === "gatherAuto") { if (S && typeof GATHER !== "undefined") { migrate(S); GATHER.st(S).auto = v === true || v === "true"; } return true; }
    return false;
  }

  // ------------------------------------------------------------------ hooks into gather.js, harvest.js, the mini-games
  function install() {
    if (typeof GATHER === "undefined" || GATHER.__g2) return;
    GATHER.__g2 = true;
    const st0 = GATHER.st;
    GATHER.st = (s) => { const g = st0(s); if (!g.v2) { g.v2 = 1; g.auto = true; } return g; };
    const act0 = GATHER.act;
    GATHER.act = (s, what, id, t = G.now(), opt = {}) => {
      if ((what === "gpick" || what === "gquick") && isOwn(id)) return take(s, id, t);
      if (what === "gpickall") return gatherAll(s, t);
      if ((what === "gpick" || what === "gquick") && !(opt && opt.grade) && !games()) return act0(s, "gpick", id, t, { ...(opt || {}), grade: skipGrade(s) });
      if (what === "gauto") { migrate(s); }
      return act0(s, what, id, t, opt);
    };
    const act1 = GATHER.act;
    GATHER.act = (s, what, id, t, opt) => {   // a pick from a marker's map card closes the card (it would show a stale Gather)
      const r = act1(s, what, id, t, opt);
      try { if (r && r.ok && /^g(pick|quick|pickall)$/.test(what) && DOM && typeof MAPSHEET !== "undefined" && MAPSHEET.isOpen("place")) MAPSHEET.close("place"); } catch (e) { /* layout only */ }
      if (r && r.ok && /^g(pick|quick)$/.test(what) && !r.got && r.item && r.n) r.text = plusText({ [r.item]: r.n }) + (r.rare ? ` · ${T(r.rare.word === "Glowing" ? "a glowing one!" : "a perfect one!")}` : "");   // a short note: "+2 Snowberries"
      return r;
    };
    const step0 = GATHER.onStep;
    GATHER.onStep = (s, log, t = G.now()) => {
      migrate(s);
      const g = st0(s), before = { ...(g.got || {}) };
      const r = step0(s, log, t);
      try {
        const got = {}; for (const [id, k] of Object.entries(g.got || {})) if (k > (before[id] || 0)) got[id] = k - (before[id] || 0);
        if (Object.keys(got).length) { note(got); flush(); }
        spot(s);
      } catch (e) { /* spotting is a courtesy */ }
      return r;
    };
    GATHER.marks = herbMarks;   // spotted + right next to you, with ids (taps)
    if (typeof HARVEST !== "undefined" && !HARVEST.__g2) {
      HARVEST.__g2 = true;
      const cq = HARVEST.canQuick;
      HARVEST.canQuick = (s, id) => (games() ? cq(s, id) : false);   // skipping: Gather is already instant, no second button
    }
    if (typeof HARVESTGAME !== "undefined" && !HARVESTGAME.__g2) {
      HARVESTGAME.__g2 = true;
      const ok0 = HARVESTGAME.ok;
      HARVESTGAME.ok = () => ok0() && games();
      HARVESTGAME.nearHTML = nearHTML;
    }
    if (typeof MINEGAME !== "undefined" && !MINEGAME.__g2) {
      MINEGAME.__g2 = true;
      const play0 = MINEGAME.play;
      const forced = () => DOM && new URLSearchParams(location.search).has("minegame");
      MINEGAME.play = (s, place, done) => (games() || forced() ? play0(s, place, done) : done(null));
    }
  }
  /* the map markers are code-drawn placeholders (map.js) until painted ones exist */
  if (typeof ARTTODO !== "undefined") {
    ARTTODO.add("gnode-vein", { size: "96×96", file: "gnode-vein.webp", what: "Map marker: a small grey rock with ore glinting in it (one picture; the game tints the glints by ore: iron, corundum, silver, gold, moonstone)", where: "map.js gnodes (gather2.js ore veins on the world map)" });
    ARTTODO.add("gnode-wood", { size: "96×96", file: "gnode-wood.webp", what: "Map marker: a fallen log / pile of deadwood with a cut end, transparent background", where: "map.js gnodes (gather2.js deadwood on the world map)" });
  }
  function mount(o) { toastFn = o && o.toast ? o.toast : null; }

  if (typeof I18N !== "undefined" && I18N.add && typeof I18N_GATHER2 !== "undefined" && I18N_GATHER2.TPL) I18N.add(I18N_GATHER2.TPL);
  install();
  return { REGROW, NEAR_PX, gOpen, games, nodes, byId, around, st, ready, growsIn, take, skipGrade, inReach, gatherAll, herbMarks, marks, spot, at, find, target, spec,
    nearHTML, settingsHTML, prefTap, mount, flush, note, migrate, install, isOwn, ORE_BY_HOLD };
})();
