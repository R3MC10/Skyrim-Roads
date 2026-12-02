/* treasurex.js: the red X of a treasure map (explore.js) is tappable on the world map. [OURS]
   Tap the X (both the Classic and the GPU map: the tap is tested on the 2D overlay's screen coords, like pins) →
   a map panel (placepanel.js → mapsheet.js) with the map's name, its hint and the travel time, and
     Dig       when you stand on the X (EXPLORE.digHere) → the usual "Buried treasure" reward (ui.js exploreAct "xdig")
     Go there  otherwise → ui.js travelTo("__tmap:<id>"), which keeps the party-leader rules (ppUI.beforeTravel)
     Show map  the map's hint in a window
   A trip that ends on the X pops a "Dig here?" window once (tick).
   The Journal's Misc "Show on map" focuses the X itself (ui.js "qmapx"). Polish is in i18n_treasurex.js.
   Digging uncovers a locked chest (explore.js dig/chest/pickChest): its window (chestHTML) offers Pick the lock, which
   runs the lockpicking mini-game (lockgame.js via IMM.open) or, with Settings → "Quick pick", one roll per tap (open).
   Lock level by map: I–II Novice, III–IV Apprentice, V Adept, VI–VII Expert, VIII Master. 3 picks a try; all snapped
   → the chest stays dug up at the X (the X and the map stay) and the picks come back after EXPLORE.RETRY seconds. */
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
    const dug = on && EXPLORE.chest && EXPLORE.chest(S, m.id);
    const actions = [dug ? { label: T("Open the chest"), sub: T("Pick its lock"), pri: true, data: { act: "xopen", id: m.id } }
      : on ? { label: T("Dig"), sub: T("Dig where the X says"), pri: true, data: { act: "xdig", id: m.id } }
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
      ${on && EXPLORE.chest?.(S, id) ? `<button class="btn pri" data-act="xopen" data-id="${esc(id)}" style="width:100%;margin-bottom:6px">${esc(T("Open the chest"))}</button>`
        : on ? `<button class="btn pri" data-act="xdig" data-id="${esc(id)}" style="width:100%;margin-bottom:6px">${esc(T("Dig"))}</button>`
        : `<button class="btn pri" data-act="go" data-place="__tmap:${esc(id)}" style="width:100%;margin-bottom:6px">${esc(T("Go there"))}</button>`}
      <button class="btn" data-act="close" style="width:100%">${esc(T("Close"))}</button></div>`;
  }
  /* arriving at the X */
  function promptHTML(S, id) {
    const m = mark(S, id); if (!m) return "";
    if (EXPLORE.chest?.(S, id)) return chestHTML(S, id, "Your dug-up chest is still here, locked.");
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

  // ------------------------------------------------------------------ the buried chest and its lock
  const LOCKS = ["Novice", "Apprentice", "Adept", "Expert", "Master"];
  const CHEST = `<svg class="tx-chest" width="96" height="72" viewBox="0 0 96 72" aria-hidden="true"><path d="M6 64Q48 54 90 64L90 70L6 70Z" fill="#3a2a17"/><path d="M14 30h68v32H14z" fill="#6b4524" stroke="#1b1408" stroke-width="3"/><path d="M14 30Q48 6 82 30z" fill="#7d5230" stroke="#1b1408" stroke-width="3"/><path d="M24 22v40M72 22v40" stroke="#4a4f55" stroke-width="5"/><path d="M14 34h68" stroke="#1b1408" stroke-width="3"/><rect x="40" y="34" width="16" height="18" rx="2" fill="#8d8f8a" stroke="#1b1408" stroke-width="2.5"/><circle cx="48" cy="41" r="2.6" fill="#1b1408"/><path d="M48 42v6" stroke="#1b1408" stroke-width="2.6"/></svg>`;
  /* placeholder art (code-drawn SVG) until the painting arrives: then chestArt() shows tx-chest-dug.webp */
  if (typeof ARTTODO !== "undefined") ARTTODO.add("tx-chest-dug", { size: "480×360", file: "tx-chest-dug.webp",
    what: "Painted: an iron-bound wooden chest half dug out of earth/snow at night, shovel beside it, padlock facing us (hand-drawn style, transparent or dark edges)",
    where: "treasurex.js (treasure map → Dig → the locked chest window)" });
  const chestArt = () => {
    if (typeof ARTTODO !== "undefined" && !ARTTODO.has("tx-chest-dug")) return `<img class="tx-chestimg" src="tx-chest-dug.webp" alt="" width="240" height="180">`;
    const u = typeof ARTFALL !== "undefined" ? ARTFALL.url("tx-chest-dug") : "";   // [artkeep] the painted chest from the lockpicking screen
    return u ? `<img class="tx-chestimg" src="${u}" alt="" width="240" height="180" style="object-fit:cover">` : CHEST;
  };
  /* the window after digging (and when you come back to a dug-up chest) */
  function chestHTML(S, id, text) {
    const m = mark(S, id), c = EXPLORE.chest?.(S, id); if (!m || !c) return "";
    const lock = T(`${LOCKS[c.tier] || "Novice"} lock`);
    const picks = c.out ? T("Out of picks. Come back later.") : G.P(S, "unbreakable") ? T("Unbreakable pick") : T(`${c.tries} ${c.tries === 1 ? "pick" : "picks"}`);
    return `<div class="txchest"><h2>${esc(T("Buried treasure"))}</h2><div class="tx-chestart">${chestArt()}</div>
      ${text ? `<p>${esc(T(text))}</p>` : ""}<p class="sub">${esc(m.label)} · ${esc(lock)} · ${esc(picks)}</p>
      <button class="btn pri" data-act="xopen" data-id="${esc(id)}" style="width:100%;margin-bottom:6px" ${c.out ? "disabled" : ""}>${esc(T("Pick the lock"))}</button>
      <button class="btn" data-act="close" style="width:100%">${esc(T("Leave it"))}</button></div>`;
  }
  /* Pick the lock. io: { run(what, id) → EXPLORE.act result (and saves), done(result) } */
  function open(S, id, io) {
    const c = EXPLORE.chest?.(S, id);
    if (!c || c.out || !(typeof IMM !== "undefined" && IMM.open && IMM.wantsGame && IMM.wantsGame())) return io.done(io.run("xpick", id));
    const tier = c.tier;
    IMM.open({ tier, picks: c.tries, chance: G.lockChance(S, tier), unbreakable: G.P(S, "unbreakable"), skill: G.skill(S, "Lockpicking"),
      title: T("The buried chest"), plate: "chest", face: tier >= 4 ? "noble" : tier >= 2 ? "steel" : "iron", s: S }, (res) => {
      let last = null;
      for (let i = 0; i < (res.broken || 0); i++) { S._lockForce = false; last = io.run("xpick", id); if (!last || last.err || !last.stay) break; }
      if (res.opened) { S._lockForce = true; last = io.run("xpick", id); }
      else if (res.auto && (!last || last.stay)) last = io.run("xpick", id);
      io.done(last || { left: true });
    });
  }
  return { HIT, mark, at, spec, mapHTML, promptHTML, tick, reset, chestHTML, open, LOCKS };
})();
if (typeof module !== "undefined") module.exports = TREASUREX;
