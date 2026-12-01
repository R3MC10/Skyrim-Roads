/* treasurex.js: the red X of a treasure map (explore.js) is tappable on the world map. [OURS]
   Tap the X (both the Classic and the GPU map: the tap is tested on the 2D overlay's screen coords, like pins) →
   a map panel (placepanel.js → mapsheet.js) with the map's name, its hint and the travel time, and
     Dig       when you stand on the X (EXPLORE.digHere) → the usual "Buried treasure" reward (ui.js exploreAct "xdig")
     Go there  otherwise → ui.js travelTo("__tmap:<id>"), which keeps the party-leader rules (ppUI.beforeTravel)
     Show map  the map's hint in a window
   A trip that ends on the X pops a "Dig here?" window once (tick).
   The Journal's Misc "Show on map" focuses the X itself (ui.js "qmapx"). Polish is in i18n_treasurex.js. */
const TREASUREX = (() => {
  const T = (en, v) => (typeof I18N !== "undefined" && I18N.t ? I18N.t(en, v) : v ? en.replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m)) : en);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const HIT = 30;   // finger radius in screen px (a 60 px target; the drawn X is ~14 px)
  const def = (id) => EXPLORE.MAPS.find((m) => m[0] === id) || null;

  /* an open map's X: { id, pos, label, hint, near } or null when dug up / unknown */
  function mark(S, id) {
    if (typeof EXPLORE === "undefined" || !id) return null;
    const m = EXPLORE.marks(S).find((x) => x.id === id), d = def(id);
    return m && d ? { ...m, hint: d[4], near: d[1] } : null;
  }
  /* the X under a tap (screen px), nearest first */
  function at(S, tr, W, H, sx, sy) {
    if (!tr || typeof EXPLORE === "undefined") return null;
    let best = null, bd = HIT;
    for (const m of EXPLORE.marks(S)) {
      const d = Math.hypot(m.pos[0] * W * tr.k + tr.ox - sx, m.pos[1] * H * tr.k + tr.oy - sy);
      if (d < bd) { bd = d; best = m; }
    }
    return best;
  }
  /* the panel's marker: the same red X with a dark edge the map draws (map.js), not a ✕ that reads like a close button */
  const ICON = `<svg class="tx-icon" width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><path d="M11 11L29 29M29 11L11 29" stroke="#1b1408" stroke-width="9" stroke-linecap="round"/><path d="M11 11L29 29M29 11L11 29" stroke="#c9392b" stroke-width="5" stroke-linecap="round"/></svg>`;
  const here = (S, id) => typeof EXPLORE !== "undefined" && EXPLORE.digHere(S) === id;

  /* the map panel for "__tmap:<id>" (placepanel.js spec) */
  function spec(S, sel, ctx, base, glyph) {
    const m = mark(S, sel.slice(7)); if (!m) return null;
    const on = here(S, m.id), travel = S.trip?.status === "travel";
    const hold = typeof G !== "undefined" && G.holdAt ? G.holdAt(m.pos) : "";
    const rows = [[T("Where"), on ? T("You're on the spot") : travel ? T("You're on the road") : T("{n} away", { n: ctx.fmtMin(G.minutesTo(S, m.pos)) }), on ? "good" : ""],
      [T("Near"), m.near]];
    const actions = [on ? { label: T("Dig"), sub: T("Dig where the X says"), pri: true, data: { act: "xdig", id: m.id } }
      : { label: T("Go there"), sub: T("Walk to the X"), pri: true, data: { act: "go", place: sel } },
      { label: T("Show map"), sub: T("Read the map again"), data: { act: "xmapshow", id: m.id } }];
    return { ...base, id: sel, icon: ICON, title: m.label, sub: hold ? `${T("Treasure map")} · ${hold}` : T("Treasure map"),
      rows, actions, pre: `<p class="wg-note tx-hint">${esc(m.hint)}</p>` };
  }

  /* "Show map": the map's hint, and Dig or Go there */
  function mapHTML(S, id) {
    const m = mark(S, id); if (!m) return "";
    const on = here(S, id);
    return `<div class="txmap"><h2>${esc(m.label)}</h2><p class="sub">${esc(T("Treasure map"))}</p><p>${esc(m.hint)}</p><p>${esc(T("The X is near {place}.", { place: m.near }))}</p>
      ${on ? `<button class="btn pri" data-act="xdig" data-id="${esc(id)}" style="width:100%;margin-bottom:6px">${esc(T("Dig"))}</button>`
        : `<button class="btn pri" data-act="go" data-place="__tmap:${esc(id)}" style="width:100%;margin-bottom:6px">${esc(T("Go there"))}</button>`}
      <button class="btn" data-act="close" style="width:100%">${esc(T("Close"))}</button></div>`;
  }
  /* arriving at the X */
  function promptHTML(S, id) {
    const m = mark(S, id); if (!m) return "";
    return `<div class="txdig"><h2>${esc(m.label)}</h2><p>${esc(T("This is the spot on your treasure map. Dig here?"))}</p>
      <button class="btn pri" data-act="xdig" data-id="${esc(id)}" style="width:100%;margin-bottom:6px">${esc(T("Dig"))}</button>
      <button class="btn" data-act="close" style="width:100%">${esc(T("Not now"))}</button></div>`;
  }

  /* once a second from ui.js tick: a trip (Go there, a roam, a pin) that ends on an X asks once whether to dig.
     Only an arrival asks: standing on an X when the game starts, or after a fight or a dungeon, doesn't pop up
     (the Travel card and the X's panel offer Dig there). A window already open → ask when it closes. */
  let wasTravel = false, pending = false;
  function tick(S, io) {
    if (typeof EXPLORE === "undefined" || !S) return false;
    const travel = S.trip?.status === "travel" || S.trip?.status === "encounter";
    if (travel) { wasTravel = true; pending = false; return false; }
    if (wasTravel) { wasTravel = false; pending = true; }
    if (!pending) return false;
    const id = EXPLORE.digHere(S);
    if (!id) { pending = false; return false; }
    if (io.open(promptHTML(S, id))) { pending = false; return true; }
    return false;
  }
  const reset = () => { wasTravel = false; pending = false; };
  return { HIT, mark, at, spec, mapHTML, promptHTML, tick, reset };
})();
if (typeof module !== "undefined") module.exports = TREASUREX;
