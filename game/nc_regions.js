/* nc_regions.js: getting into and around the new campaign's four regions (hidden: CAMPAIGN2.on()). [OURS]
   The ground and places are in nc_regionsworld.js (NCREGIONS); the art in nc_regionart.js. This file adds:
     - the ways between maps: the Vigil's Stair (Rift → Deepvault), the Dwemer lifts (Markarth, Alftand <-> Deepvault), the
       ships to the Far-North (Dawnstar → Rimehaven, Winterhold → Rime Landing). They ride on Solstheim's docks
       (solstheim.js: "docks" section, the sail action, sailOn in engine.js), so the trip, the timer and saving are shared.
     - free roam on the new layers, and Vaalheim's cliffs (no way in until the hidden pass is found);
     - the story hooks: NCREG.unlock(S, "deepvault" | "lifts" | "farnorth" | "vaalheim") and NCREG.setAct(S, 0..6).
       unlock() returns { reveal } and fires a window event "nc:reveal" (detail { id, place }) for the map cinematics.
   Hero state: S.nc2.reg = { act, since, open: { … }, seen: { region: true } }. */
const NCREG = (() => {
  const R = typeof NCREGIONS !== "undefined" ? NCREGIONS : null;
  const ON = !!(R && R.ON && typeof SOL !== "undefined" && typeof WORLD !== "undefined");
  const reg = (S) => { S.nc2 = S.nc2 || {}; return (S.nc2.reg = S.nc2.reg || { act: 0, since: null, open: {}, seen: {} }); };
  const isOpen = (S, id) => !!(R && R.ON && S && S.nc2 && S.nc2.reg && S.nc2.reg.open && S.nc2.reg.open[id]);
  const fmtMins = (m) => (m >= 60 ? `${Math.floor(m / 60)} h ${Math.round(m % 60)} min` : `${Math.max(1, Math.round(m))} min`);
  const speed = () => (typeof G !== "undefined" && G.GAME_SPEED) || 12;

  /* ---------------------------------------------------------------- the ways between maps ([OURS] fares and times) */
  const DOCKS = {
    "The Vigil's Stair": { to: "Vigil's Landing", how: "stair", ship: "the Vigil's stair", captain: "an old Vigil warden", fare: 0, hours: 3, need: "deepvault",
      text: "A stair cut into the rock spirals down into the dark. Cold air breathes up from below, smelling of stone and something like candle smoke." },
    "Vigil's Landing": { to: "The Vigil's Stair", how: "stair", ship: "the Vigil's stair", captain: "an old Vigil warden", fare: 0, hours: 3, need: "deepvault",
      text: "The stair climbs back toward the surface, into the Rift." },
    Markarth: { to: "Markarth Lift", how: "lift", ship: "the Dwemer lift", captain: "the lift operator", fare: 40, hours: 1, need: "lifts",
      text: "Behind a Dwemer door under the city, a brass cage hangs over a shaft with no bottom you can see." },
    "Markarth Lift": { to: "Markarth", how: "lift", ship: "the Dwemer lift", captain: "the lift operator", fare: 40, hours: 1, need: "lifts", text: "The brass cage creaks, waiting to haul you up to Markarth." },
    Alftand: { to: "Alftand Lift", how: "lift", ship: "the Dwemer lift", captain: "the lift operator", fare: 40, hours: 1, need: "lifts",
      text: "Deep in Alftand's ice, a Dwemer lift still works, humming like it never stopped." },
    "Alftand Lift": { to: "Alftand", how: "lift", ship: "the Dwemer lift", captain: "the lift operator", fare: 40, hours: 1, need: "lifts", text: "The lift hums, ready to carry you up into Alftand's ice." },
    Dawnstar: { to: "Rimehaven", how: "ship", ship: "the Ice Hawk", captain: "Skipper Brann Ice-Eye", fare: 300, hours: 14, need: "farnorth",
      text: "The Ice Hawk sits low in the water, its hull plated against the ice. Brann only sails north for people with a reason." },
    Winterhold: { to: "Rime Landing", how: "ship", ship: "the Grey Gull", captain: "Old Hjorda", fare: 300, hours: 12, need: "farnorth",
      text: "A battered whaler is tied below the broken cliffs. Old Hjorda says the ice up north 'stopped moving on purpose'." },
    Rimehaven: { to: "Dawnstar", how: "ship", ship: "the Ice Hawk", captain: "Skipper Brann Ice-Eye", fare: 300, hours: 14, need: "farnorth", text: "The Ice Hawk waits by the frozen pier for the run back to Dawnstar." },
    "Rime Landing": { to: "Winterhold", how: "ship", ship: "the Grey Gull", captain: "Old Hjorda", fare: 300, hours: 12, need: "farnorth", text: "The Grey Gull is ready to take you back to Winterhold." },
  };
  const VERB = { stair: ["Go down", "Climb up"], lift: ["Ride the lift", "Ride the lift"], ship: ["Sail", "Sail"] };
  const down = (d) => WORLD.layerOf(WORLD.places[d.to] || [0, 0]) !== "skyrim";
  const seconds = (d) => d.hours * 3600 / speed();
  const dockAt = (S, l) => { const d = ON && l ? DOCKS[l] : null; return d && isOpen(S, d.need) && WORLD.places[d.to] ? d : null; };
  // the docks section: sections() has no hero, so it reads the last hero the map synced (one save per phone)
  const openNow = (id) => !!(R && R.cur && R.cur.open && R.cur.open[id]);

  function canGo(S, d) {
    if (!d) return null;
    if (S.trip) return "Finish your trip first.";
    if (S.dungeon && !["Alftand", "Alftand Lift"].includes(S.location)) return "Leave the dungeon first.";
    if ((S.gold || 0) < d.fare) return `It costs ${d.fare} gold.`;
    return null;
  }
  function go(S, d, t = G.now()) {
    const why = canGo(S, d); if (why) return why;
    const dest = WORLD.places[d.to].slice(0, 2), here = [S.x, S.y], secs = seconds(d);
    S.gold -= d.fare;
    S.trip = { destName: d.to, dest, origin: S.location, start: here, path: [here, here], idx: 0, trail: [here], lastTick: t, status: "travel",
      encounter: null, log: [], boat: true, sail: secs, total: secs / 60, ship: d.ship, ncway: d.how };
    S.location = null;
    G.note(S, d.fare ? ` You pay ${d.captain} ${d.fare} gold and take ${d.ship} to ${d.to}.` : ` You take ${d.ship} to ${d.to}.`);
    return null;
  }
  function docksHTML(S, esc, opts = {}) {
    const d = dockAt(S, S.location); if (!d) return null;
    const ok = (S.gold || 0) >= d.fare && !opts.wanted, verb = VERB[d.how][down(d) ? 0 : 1];
    const pic = typeof NPCART !== "undefined" && d.how === "ship" ? NPCART.portrait({ name: d.captain, race: "nord", sex: /Hjorda/.test(d.captain) ? "f" : "m", role: "driver", title: d.ship }, 36) : "";
    return {
      note: `${d.text} It takes about ${fmtMins(seconds(d) / 60)} and nothing attacks you on the way.`,
      body: `<div class="item">${pic}<div class="t"> ${esc(verb)}: ${esc(d.to)}<span>${esc(d.captain)} · ${esc(d.ship)} · about ${fmtMins(seconds(d) / 60)}</span></div>${d.fare ? `<span class="num gold">${d.fare}</span>` : ""}<button class="btn sm pri" data-act="sail" ${ok ? "" : "disabled"}>${esc(verb)}</button></div>`,
    };
  }

  /* ---------------------------------------------------------------- arriving: look around, first visits */
  function lookAround(S, name, out = {}) {
    const p = WORLD.places[name]; if (!p) return out;
    const L = WORLD.layerOf(p); if (!R.LAYERS[L]) return out;
    S.discovered = S.discovered || [];
    for (const [n, q] of Object.entries(WORLD.places)) {
      if (WORLD.layerOf(q) !== L || S.discovered.includes(n)) continue;
      if (G.pxDist(p, q) <= Math.max(70, G.discoverRadius(q[2]))) S.discovered.push(n);
    }
    const r = reg(S); r.seen = r.seen || {};
    if (!r.seen[L]) { r.seen[L] = true; out.ncFirst = L; fire("nc:arrive", { id: L, place: name }); }
    return out;
  }
  const fire = (type, detail) => { try { if (typeof window !== "undefined" && window.dispatchEvent && typeof CustomEvent !== "undefined") window.dispatchEvent(new CustomEvent(type, { detail })); } catch (e) { /* no page */ } };

  /* ---------------------------------------------------------------- story hooks */
  const FIRST = { deepvault: "The Vigil's Stair", lifts: "Markarth Lift", farnorth: "Rimehaven", vaalheim: "The Hidden Pass" };
  function addValley() {
    for (const [n, p] of Object.entries(R.VAAL_PLACES)) if (!WORLD.places[n]) { WORLD.places[n] = [...p]; WORLD.hidden.add(n); }
  }
  function unlock(S, id) {
    if (!ON || !S || !FIRST[id]) return { reveal: null };
    const r = reg(S); r.open = r.open || {};
    const was = !!r.open[id]; r.open[id] = true;
    if (id === "vaalheim") addValley();
    S.discovered = S.discovered || [];
    const show = id === "vaalheim" ? ["The Hidden Pass", "Vaalheim"] : id === "lifts" ? ["Markarth Lift", "Alftand Lift"] : id === "deepvault" ? ["The Vigil's Stair", "Vigil's Landing"] : ["Rimehaven", "Rime Landing"];
    for (const n of show) if (WORLD.places[n] && !S.discovered.includes(n)) S.discovered.push(n);
    R.view(S);
    if (!was) fire("nc:reveal", { id, place: FIRST[id] });
    return { reveal: was ? null : id, place: FIRST[id] };
  }
  function setAct(S, act) {
    if (!S) return null;
    const r = reg(S); r.act = Math.max(0, Math.min(6, act | 0));
    /* the Ashfold starts to crawl at Act V's end twist (CAMPAIGN2.md §6.4): reaching Act V in the story (Act IV done,
       Act V not yet) only moves the act; nc_act5.js calls setAct again once nc_act5_done is set */
    const f = S.nc2f || {}, inActV = !!(f.nc_act4_done && !f.nc_act5_done);
    if ((r.act >= 6 || (r.act >= 5 && !inActV)) && r.since == null) r.since = R.dayNow();
    R.view(S);
    return r.act;
  }
  /* call when a hero is loaded or changes (ui.js does it for the map); cheap */
  function sync(S) {
    if (!ON || !S) return R ? R.cur : null;
    if (isOpen(S, "vaalheim")) addValley();
    return R.view(S);
  }
  /* a line under a new place's picture */
  const LINES = {
    "The Vigil's Stair": "A stair the Ash Vigil cut into the Rift's rock, spiralling down into the dark.",
    "Vigil's Landing": "The foot of the Vigil's stair. Below, a cavern bigger than a hold, lit by rivers of light.",
    "First Sight": "From this ledge the whole Deepvault opens up: glowing rivers, stone pillars, a city on a mushroom.",
    "The Mushroom Throne": "A Falmer kingdom built on a single giant mushroom. The king is a child.",
    "The Light Rivers": "Rivers of light that run down from the surface. Some say they're memories.",
    "The Hearth Under the World": "A cold stone hearth the size of a city square, at the very bottom of everything.",
    Rimehaven: "A harbour town on the ice, built from wrecks. Everyone here came north for a reason.",
    "The Glass Wave": "A wave frozen mid-break, tall as a mountain. Something big is caught inside near the top.",
    Vaalheim: "A green summer valley in the middle of winter, and a village where every house keeps a fire lit.",
    "The Hidden Pass": "A crack in the mountain behind the Throat of the World. Warm air comes through it.",
    "Ashfold Rim Camp": "Tents at the edge of the grey. Refugees from towns nobody can quite remember.",
    "The Door Without a House": "A door, standing alone in the ash. Somebody still knocks on it from the other side.",
    "The Town With No Name": "A town whose name has worn off. Its people still live here, but the signs are blank.",
    "The White Horizon": "On clear days a white line shows far off in the ash, like the edge of a page.",
  };
  const placeLine = (S, l) => (ON && LINES[l] ? LINES[l] : "");
  /* the message when you try to walk from one map to another */
  function crossMsg(S, dest) {
    if (!ON) return null;
    const to = WORLD.layerOf(dest), from = WORLD.layerOf([S.x, S.y]);
    if (to === "deepvault") return "The Deepvault is far below. Take the Vigil's Stair in the Rift (or a Dwemer lift).";
    if (to === "farnorth") return "The Far-North is across the frozen sea. Take a ship from Dawnstar or Winterhold.";
    if (from === "deepvault") return "You're deep underground. Climb the Vigil's Stair or ride a lift back up first.";
    if (from === "farnorth") return "You're on the ice up north. Take a ship back from Rimehaven or Rime Landing first.";
    return null;
  }

  const api = { ON, DOCKS, isOpen, unlock, setAct, sync, crossMsg, placeLine, docksHTML, go, canGo, lookAround, dockAt, seconds };
  if (!ON) return api;

  /* ---------------------------------------------------------------- ride on Solstheim's docks */
  const sections0 = SOL.sections, docks0 = SOL.docksHTML, can0 = SOL.canSail, sail0 = SOL.sail, arrived0 = SOL.arrived, line0 = SOL.placeLine;
  SOL.sections = (l) => { const base = sections0(l); const d = DOCKS[l]; return d && openNow(d.need) && !base.includes("docks") ? [...base, "docks"] : base; };
  SOL.docksHTML = (s, esc, opts = {}) => docksHTML(s, esc, opts) || docks0(s, esc, opts);
  SOL.canSail = (s, ...a) => (dockAt(s, s.location) ? canGo(s, dockAt(s, s.location)) : can0(s, ...a));
  SOL.sail = (s, t) => (dockAt(s, s.location) ? go(s, dockAt(s, s.location), t) : sail0(s, t));
  SOL.arrived = (s, name, out = {}) => { arrived0(s, name, out); return lookAround(s, name, out); };
  const sailOn0 = SOL.sailOn;   // solstheim.js calls its own arrived() after a crossing: look around after ours too
  SOL.sailOn = (s, t, out) => { const r = sailOn0(s, t, out); if (r && r.arrived && r.boat) lookAround(s, r.arrived, r); return r; };
  SOL.placeLine = (s, l) => placeLine(s, l) || line0(s, l);

  /* ---------------------------------------------------------------- free roam on the new maps, Vaalheim's cliffs */
  if (typeof ROAM !== "undefined") {
    const plan0 = ROAM.plan;
    ROAM.plan = (s, p) => {
      const lp = WORLD.layerOf(p), mine = WORLD.layerOf([s.x, s.y]);
      if (!R.LAYERS[lp] && !R.LAYERS[mine]) {
        if (R.inValley(p) && !isOpen(s, "vaalheim")) return { err: "Sheer cliffs. There's no way in from here." };
        return plan0(s, p);
      }
      if (lp !== mine) return { err: crossMsg(s, p) || "That's on another map." };
      const M = Terrain.NC && Terrain.NC[lp]; if (!M) return plan0(s, p);
      const L = Terrain.ncL(p);
      if (L[0] < 0 || L[1] < 0 || L[0] > 1 || L[1] > 1) return { err: "That's off the edge of the map." };
      let q = M.SPEED[M.typeAtPos(L)] > 0 ? L : null;
      if (!q) {
        const cx = Math.floor(L[0] * M.GW), cy = Math.floor(L[1] * M.GH);
        for (let r = 1; r <= 14 && !q; r++) {
          let bd = Infinity;
          for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
            const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= M.GW || y >= M.GH || !(M.SPEED[M.grid[y * M.GW + x]] > 0)) continue;
            const c = [(x + 0.5) / M.GW, (y + 0.5) / M.GH], dd = Math.hypot((c[0] - L[0]) * 1000, (c[1] - L[1]) * 700);
            if (dd < bd) { bd = dd; q = c; }
          }
        }
      }
      if (!q) return { err: lp === "deepvault" ? "That's solid rock. Pick a spot in the cavern." : "That's open water. Pick a spot on the ice." };
      const g = Terrain.ncG(q, lp);
      if (G.pxDist([s.x, s.y], g) < 4) return { err: "You're already there." };
      return { pos: [+g[0].toFixed(4), +g[1].toFixed(4)], name: ROAM.nameFor(s, g), snapped: q !== L, ground: Terrain.NAMES[Terrain.typeAtPos(g)] };
    };
  }
  return api;
})();
if (typeof module !== "undefined") module.exports = NCREG;
