/* nc_fac_extra.js: NCFAC2, helpers for the longer faction questlines + the two tokens that "show" things. [OURS, HIDDEN]
   Loaded after nc_factions.js and before nc_fac_guilds2.js / nc_fac_orders2.js. Only with CAMPAIGN2.on(S).
   - insertBefore(fac, finaleId, ids): NCFAC.quest appends new quests at the END of a line; this moves them to just
     before the given quest (usually the line's finale), re-chains every quest's `after` to the one before it, and keeps the finale's
     level above the new quests'. The finale still makes you the faction's leader (rank 5 = every quest done).
   - Closing scenes: a faction quest may carry `scene: { paint, pan, lines: [{en,pl}] }`; when it ends NCFAC2 plays it
     once through SCENES (scenes.js) and flags S.nc2f["fscn:<quest id>"].
   - Cartographer's Loupe (Lantern Road token, tk_fac_loupe): while worn, undiscovered places near you show on the map as
     faint "?" marks (radius LOUPE_R) and on the compass, so the Lantern Road's "secret places show on the map" is real.
   - Warden's Brand (Gate Wardens token, tk_fac_brand): while worn, every open demon gate (GATES.list) shows on the
     compass with its own mark, and on the map with a ring. */
const NCFAC2 = (() => {
  const on = (S) => typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on(S);
  const lang = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl" ? "pl" : "en"; } catch (e) { return "en"; } };
  const L = (x) => (x == null ? "" : typeof x === "string" ? x : lang() === "pl" ? FINPL(x.pl ?? x.en ?? "") : x.en ?? "");   // [nc-pl] heroine forms
  const FINPL = ((s) => { try { return typeof I18N !== "undefined" && I18N.fin ? I18N.fin(s) : s; } catch (e) { return s; } });
  let api = null;
  const me = () => (api && api.S ? api.S() : null);
  function mount(a) { api = a || null; }

  // ---------------------------------------------------------------- line surgery
  function insertBefore(fac, finaleId, ids) {
    if (typeof NCFAC === "undefined" || typeof NCSIDE === "undefined") return null;
    const line = NCFAC.LINES[fac]; if (!line || !NCSIDE.Q[finaleId]) return null;
    const base = line.filter((q) => !ids.includes(q)), k = base.indexOf(finaleId);
    const order = [...base.slice(0, k), ...ids.filter((q) => NCSIDE.Q[q]), ...base.slice(k)];
    line.length = 0; line.push(...order);
    order.forEach((q, i) => {
      const d = NCSIDE.Q[q]; if (!d || i === 0) return;
      d.after = { q: order[i - 1], wait: (d.after && d.after.wait) ?? 1800 };
    });
    const fin = NCSIDE.Q[finaleId], top = Math.max(0, ...ids.map((q) => (NCSIDE.Q[q] && NCSIDE.Q[q].level) || 0));
    if (fin && (fin.level || 0) <= top) fin.level = top + 2;
    return order;
  }

  // ---------------------------------------------------------------- closing scenes
  const sceneId = (qid) => "ncf_" + qid.replace(/[^a-z0-9]+/gi, "_");
  function sceneDef(qid) {
    const q = typeof NCSIDE !== "undefined" && NCSIDE.Q[qid]; if (!q || !q.scene) return null;
    const s = q.scene;
    return { id: sceneId(qid), nc2: true, title: q.name, mood: s.mood || "calm",
      shots: [{ kind: "still", art: s.art || null, what: s.what || ("Closing scene of " + (q.name && q.name.en)), paint: s.paint || "hall", pan: s.pan || "in", lines: s.lines || [] }] };
  }
  /* quests that just ended and still owe their scene; marks them so each plays once */
  function pendingScenes(S) {
    if (!S || !on(S) || typeof NCSIDE === "undefined") return [];
    const out = [];
    for (const [id, x] of Object.entries(S.ncsq || {})) {
      const q = NCSIDE.Q[id]; if (!q || !q.fac || !q.scene || x.done == null) continue;
      const f = (S.nc2f = S.nc2f || {}); if (f["fscn:" + id]) continue;
      f["fscn:" + id] = 1; out.push(id);
    }
    return out;
  }
  function tick(S) {
    const ids = pendingScenes(S);
    if (!ids.length || typeof SCENES === "undefined" || typeof document === "undefined") return ids;
    try {
      const d = sceneDef(ids[0]);
      if (d) { if (!SCENES.get(d.id)) SCENES.define(d); if (!SCENES.playing) SCENES.play(d.id, { S }); }
    } catch (e) { /* the note in the log is enough */ }
    return ids;
  }

  // ---------------------------------------------------------------- tokens that show things
  const LOUPE_R = 230, BRAND_R = 900;
  function wears(S, id) {
    if (!S || !on(S) || typeof TRINKETS === "undefined" || typeof D === "undefined") return false;
    try { const it = D.ITEMS[id]; return !!it && TRINKETS.wornItems(S).some((x) => x === it || (x && x.id === id)); } catch (e) { return false; }
  }
  const posOf = (S) => (S && S.x != null ? [S.x, S.y] : (S && S.location && typeof WORLD !== "undefined" && WORLD.places[S.location]) || null);
  const dist = (a, b) => (typeof G !== "undefined" && G.pxDist ? G.pxDist(a, b) : Math.hypot(a[0] - b[0], a[1] - b[1]));
  /* undiscovered places near you (the Loupe's "secret places") */
  function secrets(S, pos = posOf(S), r = LOUPE_R) {
    if (!pos || !wears(S, "tk_fac_loupe") || typeof WORLD === "undefined") return [];
    const known = new Set(S.discovered || []);
    const out = [];
    for (const [n, p] of Object.entries(WORLD.places)) {
      if (known.has(n) || n === S.location || !p || p[0] == null) continue;
      if (["city", "town"].includes(p[2])) continue;
      const d = dist(pos, p); if (d <= r) out.push({ name: n, pos: [p[0], p[1]], d });
    }
    return out.sort((a, b) => a.d - b.d).slice(0, 8);
  }
  /* open demon gates (the Brand) */
  function gates(S, pos = posOf(S)) {
    if (!pos || !wears(S, "tk_fac_brand") || typeof GATES === "undefined" || typeof WORLD === "undefined") return [];
    let list = []; try { list = GATES.list(undefined, S) || []; } catch (e) { return []; }
    return list.filter((g) => !g.closed && WORLD.places[g.place]).map((g) => ({ id: g.id, place: g.place, stage: g.stage, pos: [WORLD.places[g.place][0], WORLD.places[g.place][1]], d: dist(pos, WORLD.places[g.place]) }))
      .filter((g) => g.d <= BRAND_R).sort((a, b) => a.d - b.d).slice(0, 4);
  }
  const GATE_SVG = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 21V9a7 7 0 0 1 14 0v12M5 21h14M12 21v-6"/></svg>';
  /* extra compass marks: [{ pos, cls, svg, title, place }] (hud.js draws them) */
  function compassExtra(S, pos) {
    const out = [];
    if (!S || !on(S)) return out;
    for (const g of gates(S, pos)) out.push({ pos: g.pos, cls: "ncgate", svg: GATE_SVG, title: (lang() === "pl" ? "Wyrwa: " : "Gate: ") + g.place, place: g.place });
    for (const x of secrets(S, pos).slice(0, 3)) out.push({ pos: x.pos, cls: "nclou", svg: "<em>?</em>", title: lang() === "pl" ? "Coś ukrytego" : "Something hidden" });
    return out;
  }
  function drawMap(g, P, sc, t, rm) {
    const S = me(); if (!S || !on(S) || !g || !P) return;
    for (const x of secrets(S)) {
      const [cx, cy] = P(x.pos), a = rm ? 0.75 : 0.55 + 0.2 * Math.sin((t || 0) * 1.3 + x.d);
      g.save(); g.globalAlpha = a; g.strokeStyle = "rgba(240,220,160,1)"; g.lineWidth = 1.3 * sc;
      g.beginPath(); g.arc(cx, cy, 7 * sc, 0, 7); g.stroke();
      g.fillStyle = "rgba(240,220,160,1)"; g.font = `${Math.round(10 * sc)}px serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("?", cx, cy + 0.5);
      g.restore();
    }
    for (const x of gates(S)) {
      const [cx, cy] = P(x.pos);
      g.save(); g.strokeStyle = "rgba(200,60,60,.9)"; g.lineWidth = 2 * sc; g.setLineDash([4 * sc, 3 * sc]);
      g.beginPath(); g.arc(cx, cy, 13 * sc, 0, 7); g.stroke(); g.restore();
    }
  }
  function words(m) { try { if (typeof I18N !== "undefined" && I18N.add) I18N.add(null, m); } catch (e) { /* English only */ } }
  function install() {
    if (typeof IMM !== "undefined" && IMM.tick && !IMM.tick._ncfac2) {
      const tick0 = IMM.tick;
      IMM.tick = function (s, ...rest) { const r = tick0.call(this, s, ...rest); try { tick(s); } catch (e) { /* idle */ } return r; };
      IMM.tick._ncfac2 = true;
    }
    words({ "Something hidden": "Coś ukrytego" });
  }
  install();
  return { insertBefore, sceneDef, sceneId, pendingScenes, tick, wears, secrets, gates, compassExtra, drawMap, mount, LOUPE_R, BRAND_R };
})();
if (typeof module !== "undefined") module.exports = NCFAC2;
