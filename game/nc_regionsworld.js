/* nc_regionsworld.js: the four new regions of the NEW CAMPAIGN (CAMPAIGN2.md §9.2), their ground and places. [OURS]
   Hidden: nothing here runs unless the new campaign is on (campaign2.js, CAMPAIGN2.on()). With it off the world is untouched.
     - The Deepvault: a huge underground world under the north, its own map layer (y 4..5, WORLD.LAYERS.deepvault),
       reached by the Vigil's Stair under the Rift (later lifts from Markarth and Alftand).
     - The Far-North: ice islands and the Stilled Sea, its own map layer (y 6..7), reached by ship from Dawnstar or Winterhold.
     - Vaalheim, the Lost Valley: a hidden valley in the Throat of the World's shadow, cut into Skyrim's own map. Its places
       only join the world once a player has found the hidden pass (story or the Lantern Road): NCREGIONS.unlock(S, "vaalheim").
     - The Ashfold: a growing grey wasteland laid over Skyrim's map south-east of Whiterun. Its border is a pure function of the
       world day and the hero's act (NCREGIONS.ashBorder), so every phone draws the same border.
   Like Solstheim (solworld.js), each layer has its own 0..1 map and its own terrain grid (makeTerrain); places are stored in
   WORLD.places OY map-heights down. Gameplay (ships, stairs, lifts, free roam, unlocks) is in nc_regions.js; art in nc_regionart.js. */
const NCREGIONS = (() => {
  const ON = typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on();
  /* ---------------------------------------------------------------- the two new map layers (own 0..1 maps) */
  const LAYERS = {
    deepvault: {
      OY: 4, label: "The Deepvault", hold: "Deepvault",
      // the cavern's edge, clockwise (outside it is solid rock)
      coast: [[0.08, 0.3], [0.12, 0.18], [0.22, 0.12], [0.34, 0.15], [0.43, 0.08], [0.55, 0.1], [0.64, 0.06], [0.76, 0.1], [0.86, 0.16], [0.93, 0.28],
        [0.9, 0.4], [0.95, 0.52], [0.92, 0.66], [0.94, 0.8], [0.86, 0.9], [0.74, 0.93], [0.62, 0.88], [0.5, 0.94], [0.38, 0.9], [0.27, 0.93],
        [0.16, 0.86], [0.09, 0.74], [0.12, 0.62], [0.06, 0.5], [0.1, 0.4]],
      ranges: [
        { pts: [[0.3, 0.3], [0.38, 0.42], [0.36, 0.55]], w: 0.03, h: 0.6 },      // stone pillars holding the roof
        { pts: [[0.62, 0.3], [0.7, 0.4], [0.66, 0.52]], w: 0.028, h: 0.58 },
        { pts: [[0.48, 0.66], [0.56, 0.74]], w: 0.022, h: 0.5 },
      ],
      rivers: [   // rivers of light (memories running down from the surface)
        { name: "Light River", pts: [[0.5, 0.12], [0.5, 0.28], [0.46, 0.44], [0.5, 0.6], [0.48, 0.8], [0.5, 0.92]] },
        { name: "Glimmer Run", pts: [[0.84, 0.2], [0.76, 0.34], [0.62, 0.6], [0.5, 0.6]] },
      ],
      lakes: [[0.24, 0.5, 0.05, 0.035], [0.78, 0.74, 0.04, 0.03]],
      regions: [[0.22, 0.7, 0.12, 0.12, "forest"], [0.72, 0.62, 0.1, 0.1, "marsh"], [0.58, 0.2, 0.12, 0.08, "rocky"], [0.18, 0.28, 0.1, 0.1, "volcanic"]],
      snowLine: -1,
      places: {
        "Vigil's Landing": [0.82, 0.82, "town"], "Markarth Lift": [0.14, 0.42, "town"], "Alftand Lift": [0.62, 0.12, "town"],
        "The Mushroom Throne": [0.26, 0.68, "city"], "Lift Operator's Post": [0.44, 0.22, "landmark"],
        "First Sight": [0.79, 0.76, "landmark"], "The Light Rivers": [0.49, 0.47, "landmark"], "Chaurus Pastures": [0.72, 0.58, "landmark"],
        "Echo Hall": [0.2, 0.22, "dungeon"], "The Painted Hollow": [0.34, 0.82, "dungeon"], "The Under-Moon": [0.6, 0.38, "landmark"],
        "Glowsteel Seam": [0.86, 0.38, "dungeon"], "The Hearth Under the World": [0.52, 0.86, "dungeon"],
      },
      roads: [
        ["Vigil's Landing", "First Sight", [0.74, 0.66], "Chaurus Pastures", [0.6, 0.55], "The Light Rivers", [0.42, 0.6], "The Mushroom Throne"],
        ["The Mushroom Throne", [0.18, 0.55], "Markarth Lift"], ["The Light Rivers", "Lift Operator's Post", [0.56, 0.16], "Alftand Lift"],
        ["The Light Rivers", "The Under-Moon"], ["Chaurus Pastures", [0.8, 0.5], "Glowsteel Seam"], ["The Light Rivers", [0.5, 0.72], "The Hearth Under the World"],
      ],
      themes: { "Echo Hall": ["dwemer", 2], "The Painted Hollow": ["cave", 2], "Glowsteel Seam": ["dwemer", 3], "The Hearth Under the World": ["barrow", 3] },
    },
    farnorth: {
      OY: 6, label: "The Far-North", hold: "Far-North",
      // the edge of the walkable ice: the frozen Stilled Sea and its islands (outside it: open black water)
      coast: [[0.05, 0.35], [0.1, 0.2], [0.24, 0.1], [0.4, 0.06], [0.58, 0.05], [0.74, 0.08], [0.9, 0.16], [0.96, 0.32], [0.93, 0.5],
        [0.96, 0.66], [0.9, 0.82], [0.76, 0.9], [0.6, 0.86], [0.46, 0.92], [0.3, 0.88], [0.16, 0.82], [0.07, 0.66], [0.1, 0.5]],
      ranges: [   // waves frozen into glass mountains
        { pts: [[0.2, 0.3], [0.32, 0.26], [0.46, 0.3], [0.58, 0.24]], w: 0.03, h: 0.62 },
        { pts: [[0.64, 0.5], [0.76, 0.44], [0.86, 0.5]], w: 0.03, h: 0.7 },
        { pts: [[0.3, 0.6], [0.4, 0.66]], w: 0.022, h: 0.5 },
      ],
      rivers: [],
      lakes: [[0.5, 0.5, 0.05, 0.03], [0.22, 0.6, 0.035, 0.025], [0.7, 0.7, 0.04, 0.025]],   // open leads in the ice
      regions: [[0.5, 0.82, 0.16, 0.08, "tundra"], [0.82, 0.24, 0.08, 0.06, "rocky"]],
      snowLine: 2,
      places: {
        "Rimehaven": [0.52, 0.8, "town"], "Rime Landing": [0.8, 0.84, "town"], "Seal-Folk Village": [0.86, 0.26, "town"],
        "The Glass Wave": [0.46, 0.28, "landmark"], "The Whale Graveyard": [0.14, 0.44, "dungeon"], "The Ice Library": [0.62, 0.14, "dungeon"],
        "The Icebreaker": [0.34, 0.74, "landmark"], "Captain's Vigil": [0.24, 0.2, "landmark"], "Mirror Floes": [0.78, 0.58, "dungeon"],
        "Candle Isle": [0.4, 0.44, "landmark"],
      },
      roads: [
        ["Rimehaven", "The Icebreaker"], ["Rimehaven", [0.62, 0.74], "Rime Landing"], ["Rimehaven", [0.48, 0.6], "Candle Isle", "The Glass Wave"],
        ["Rime Landing", [0.86, 0.68], "Mirror Floes", [0.9, 0.4], "Seal-Folk Village"],
      ],
      themes: { "The Whale Graveyard": ["cave", 3], "The Ice Library": ["temple", 3], "Mirror Floes": ["cave", 3] },
    },
  };
  /* ---------------------------------------------------------------- on Skyrim's own map */
  // Vaalheim: a bowl in the mountains behind the Throat of the World (x 0..1, y 0..1 of Skyrim's map)
  const VALLEY = [[0.618, 0.678], [0.628, 0.664], [0.644, 0.662], [0.658, 0.67], [0.664, 0.686], [0.66, 0.703], [0.646, 0.714], [0.628, 0.712], [0.617, 0.698]];
  const VAAL_PLACES = {
    Vaalheim: [0.64, 0.69, "town"], "The Hidden Pass": [0.628, 0.672, "landmark"], "Sigrún's Hearth": [0.648, 0.683, "landmark"],
    "The Golden Fold": [0.655, 0.699, "farm"], "Hearth Grove": [0.632, 0.704, "landmark"],
  };
  // the Ashfold: where it began, and where it crawls (Whiterun) once it starts to move (Act V on)
  const ASH_O = [0.652, 0.588], ASH_TO = [0.5357, 0.5441];
  const ASH_PLACES = {
    "Ashfold Rim Camp": [0.612, 0.566, "town"], "The Door Without a House": [0.652, 0.578, "landmark"], "The Last Signpost": [0.636, 0.6, "landmark"],
    "Chalk Fields": [0.668, 0.606, "landmark"], "The Town With No Name": [0.684, 0.598, "town"], "The White Horizon": [0.7, 0.62, "landmark"],
  };
  const STAIR = { "The Vigil's Stair": [0.862, 0.836, "landmark"] };

  /* ---------------------------------------------------------------- the Ashfold's border (deterministic) */
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const smooth = (t) => t * t * (3 - 2 * t);
  const noise1 = (x, k) => { const i = Math.floor(x), f = smooth(x - i); return hash(i, k) * (1 - f) + hash(i + 1, k) * f; };
  // the act → how far the wasteland reaches before it starts to crawl ([OURS]; act 0 = the new campaign hasn't reached you yet)
  const ASH_R = [0.024, 0.03, 0.036, 0.042, 0.05, 0.06, 0.075];
  const ASH_MAX = 0.11, ASH_GROW = 0.0025, ASH_DRIFT = 0.006;   // per day after Act V: reach, and how far the centre moves toward Whiterun
  /* polygon (Skyrim map coords) for a world day and the hero's act; since = the day the border started moving (Act V) */
  function ashBorder(day = 0, act = 0, since = null) {
    act = Math.max(0, Math.min(6, act | 0));
    const moving = act >= 5 && since != null && day > since ? day - since : 0;
    const R = Math.min(ASH_MAX, ASH_R[act] + ASH_GROW * moving);
    const k = Math.min(0.6, moving * ASH_DRIFT / Math.hypot(ASH_TO[0] - ASH_O[0], ASH_TO[1] - ASH_O[1]));   // crawls most of the way, never all of it
    const c = [ASH_O[0] + (ASH_TO[0] - ASH_O[0]) * k, ASH_O[1] + (ASH_TO[1] - ASH_O[1]) * k];
    // the city itself is never swallowed: the border bends around Whiterun (measured with y squashed back, 10:7 × 1.3)
    const wx = ASH_TO[0] - c[0], wy = (ASH_TO[1] - c[1]) / 1.3, wd = Math.hypot(wx, wy), wa = Math.atan2(wy, wx);
    const N = 28, out = [], wob = (day | 0) * 0.11;
    for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2;
      let r = R * (0.72 + 0.42 * noise1(i * 0.9 + wob, 7) + 0.12 * noise1(i * 2.3 - wob * 0.5, 11));
      let da = Math.abs(a - wa) % (Math.PI * 2); if (da > Math.PI) da = Math.PI * 2 - da;
      if (da < 0.75) r = Math.min(r, Math.max(0.004, (wd - 0.018) / Math.max(0.35, Math.cos(da))));
      out.push([+(c[0] + Math.cos(a) * r).toFixed(5), +(c[1] + Math.sin(a) * r * 1.3).toFixed(5)]);   // 10:7 map: a round blob on screen
    }
    return out;
  }
  function inPoly(p, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  /* the hero's campaign state for regions: S.nc2.reg = { act, since, open: { deepvault, farnorth, vaalheim, lifts } } */
  const st = (S) => (S && S.nc2 && S.nc2.reg) || null;
  const dayNow = () => { try { return G.clock().day; } catch (e) { return 0; } };
  // the last hero seen by sync(): the map and the Terrain wraps read it (one save per phone)
  let cur = { act: 0, since: null, open: {}, day: 0, border: null, key: "" };
  function view(S, day = dayNow()) {
    const r = st(S) || {};
    const ended = !!(S && S.nc2f && S.nc2f.ending);   // [nc-act6] after the ending the Ashfold falls back to its first size and stops crawling
    const act = ended ? Math.min(4, r.act | 0) : r.act | 0, since = ended ? null : r.since ?? null, key = `${day}|${act}|${since}`;
    if (key !== cur.key) cur = { act, since, open: { ...(r.open || {}) }, day, border: ashBorder(day, act, since), key };
    else cur.open = { ...(r.open || {}) };
    return cur;
  }
  const inAsh = (p) => !!(ON && p && WORLD.layerOf(p) === "skyrim" && cur.border && inPoly(p, cur.border));
  const inValley = (p) => !!(p && WORLD.layerOf(p) === "skyrim" && inPoly(p, VALLEY));
  /* which special zone a point is in (encounters, ground): "Deepvault" / "Far-North" / "Ashfold" / null */
  function zoneAt(p, S) {
    if (!ON || !p) return null;
    const l = WORLD.layerOf(p);
    if (LAYERS[l]) return LAYERS[l].hold;
    if (S) view(S);
    if (inAsh(p)) return "Ashfold";
    return null;
  }

  const api = { ON, LAYERS, VALLEY, VAAL_PLACES, ASH_PLACES, STAIR, ASH_O, ASH_TO, ashBorder, inPoly, view, inAsh, inValley, zoneAt, st, dayNow,
    get cur() { return cur; } };
  if (!ON || typeof WORLD === "undefined") return api;

  /* ---------------------------------------------------------------- join the world (switch on only) */
  WORLD.OWN_FOES = [...new Set([...(WORLD.OWN_FOES || ["Solstheim"]), "Deepvault", "Far-North", "Ashfold"])];
  for (const [id, L] of Object.entries(LAYERS)) {
    WORLD.LAYERS[id] = L.OY;
    for (const [n, [x, y, k]] of Object.entries(L.places)) { WORLD.places[n] = [x, y + L.OY, k]; WORLD.hidden.add(n); }
    Object.assign(WORLD.placeThemes, L.themes || {});
  }
  for (const [n, p] of Object.entries({ ...ASH_PLACES, ...STAIR })) { WORLD.places[n] = [...p]; WORLD.hidden.add(n); }
  Object.assign(WORLD.placeThemes, { "The Town With No Name": ["cave", 2] });
  // the layers' hold names (Solstheim answers "Solstheim" through engine.js's own check)
  const holdAt0 = WORLD.holdAt;
  WORLD.holdAt = (pos) => { const l = pos ? WORLD.layerOf(pos) : "skyrim"; return LAYERS[l] ? LAYERS[l].hold : holdAt0(pos); };

  /* ---------------------------------------------------------------- the ground: each layer's own grid */
  if (typeof makeTerrain === "function" && typeof Terrain !== "undefined") {
    const TT = {};
    for (const [id, L] of Object.entries(LAYERS)) TT[id] = typeof lazyTerrain === "function" ? lazyTerrain(() => makeTerrain(L, { island: true, snowNoise: 0.1 })) : makeTerrain(L, { island: true, snowNoise: 0.1 });   // [perf] built on first use
    const mine = (p) => (p ? TT[WORLD.layerOf(p)] : null);
    const oyOf = (p) => WORLD.LAYERS[WORLD.layerOf(p)] || 0;
    const toL = (p, oy) => [p[0], p[1] - oy], toG = (p, oy) => [p[0], p[1] + oy];
    const SK = { typeAtPos: Terrain.typeAtPos, speedAt: Terrain.speedAt, route: Terrain.route, moveAlong: Terrain.moveAlong, secondsLeft: Terrain.secondsLeft, heightAtPos: Terrain.heightAtPos };
    const T = Terrain.T || TT.deepvault.T;
    // Vaalheim (once found) is a green bowl, the Ashfold is ash: the grid stays as it is, these two read on top of it
    const skyType = (pos) => {
      if (cur.open.vaalheim && inValley(pos)) return T.GRASS;
      if (inAsh(pos)) { const t = SK.typeAtPos(pos); return t === T.SEA || t === T.LAKE || t === T.BEYOND || t === T.ROAD || t === T.BRIDGE ? t : T.ASH; }
      return SK.typeAtPos(pos);
    };
    Terrain.typeAtPos = (pos) => { const M = mine(pos); return M ? M.typeAtPos(toL(pos, oyOf(pos))) : skyType(pos); };
    Terrain.speedAt = (pos) => {
      const M = mine(pos); if (M) return M.speedAt(toL(pos, oyOf(pos)));
      if (cur.open.vaalheim && inValley(pos)) return 1;
      if (inAsh(pos)) return Math.min(SK.speedAt(pos), (Terrain.SPEED || TT.deepvault.SPEED)[T.ASH]);
      return SK.speedAt(pos);
    };
    if (SK.heightAtPos) Terrain.heightAtPos = (pos) => { const M = mine(pos); return M ? M.heightAt([pos[0] * 1000, (pos[1] - oyOf(pos)) * 700]) : SK.heightAtPos(pos); };
    Terrain.route = (a, b) => {
      const la = WORLD.layerOf(a), lb = WORLD.layerOf(b);
      if (!TT[la] && !TT[lb]) return SK.route(a, b);
      if (la !== lb) return [a, b];   // never walk between maps: stairs, lifts and ships do that
      const oy = WORLD.LAYERS[la], r = TT[la].route(toL(a, oy), toL(b, oy)).map((p) => toG(p, oy)); r[0] = a; r[r.length - 1] = b; return r;
    };
    Terrain.moveAlong = (path, idx, pos, seconds, base) => {
      const M = mine(pos); if (!M) return SK.moveAlong(path, idx, pos, seconds, base);
      const oy = oyOf(pos), m = M.moveAlong(path.map((p) => toL(p, oy)), idx, toL(pos, oy), seconds, base);
      return { pos: m.done ? [...path[path.length - 1]] : toG(m.pos, oy), idx: m.idx, done: m.done };
    };
    Terrain.secondsLeft = (path, idx, pos, base) => { const M = mine(pos); return M ? M.secondsLeft(path.map((p) => toL(p, oyOf(pos))), idx, toL(pos, oyOf(pos)), base) : SK.secondsLeft(path, idx, pos, base); };
    Terrain.NC = TT; Terrain.ncL = (p) => toL(p, oyOf(p)); Terrain.ncG = (p, layer) => toG(p, WORLD.LAYERS[layer] || 0);
  }

  /* ---------------------------------------------------------------- road foes ([OURS] numbers on Skyrim's scale) */
  if (typeof D !== "undefined" && D.ENCOUNTERS) {
    const E = (zone, name, danger, level, tags, health, damage, gold, text, extra = {}) => ({ name, danger, level, tags, health, damage, gold, holds: [zone], text, nc2: true, ...extra });
    const DV = "Deepvault", FN = "Far-North", AF = "Ashfold";
    D.ENCOUNTERS.push(
      // the Deepvault
      E(DV, "Glow-moths", "low", 4, ["beast"], 22, 4, [0, 0], "A cloud of glowing moths swirls off the light river and stings at your eyes."),
      E(DV, "Chaurus hatchlings", "low", 6, ["beast"], 34, 6, [0, 2], "Chaurus hatchlings click out of a crack in the cavern floor."),
      { name: "Dwemer coin-cache", danger: "low", kind: "event", gold: [20, 60], holds: [DV], nc2: true, text: "A Dwemer lockbox lies open by the road, still half full of coins nobody came back for." },
      E(DV, "Falmer scouts", "medium", 14, ["humanoid"], 80, 14, [5, 30], "Falmer scouts melt out of the glow, bows already drawn. They sniff the air, not the ground."),
      E(DV, "Dwarven spiders", "medium", 15, ["dwemer"], 90, 13, [0, 10], "Dwarven spiders skitter down a pillar, sparks dripping from their legs."),
      E(DV, "Chaurus reaper", "high", 22, ["beast", "elite"], 190, 22, [0, 0], "A chaurus reaper rises over the mushroom stalks, mandibles wide."),
      E(DV, "Falmer gloomlurker", "high", 26, ["humanoid", "elite"], 210, 24, [10, 60], "A gloomlurker steps out of the dark with a blade made of chaurus shell."),
      // the Far-North
      E(FN, "Horker pod", "low", 5, ["beast"], 40, 5, [0, 0], "A pod of horkers barks at you from a floe and decides you're in their spot."),
      { name: "Frozen moment", danger: "low", kind: "event", gold: [5, 25], holds: [FN], nc2: true, text: "In the ice under your boots, a sailor stands frozen mid-laugh. His purse floated up and froze into the surface." },
      E(FN, "Ice wraiths", "medium", 14, ["undead"], 70, 15, [0, 5], "Ice wraiths unwind from the glass waves and come at you in long, singing loops."),
      E(FN, "Rime wolves", "medium", 12, ["beast"], 85, 13, [0, 0], "White wolves with frost in their fur cross the ice toward you, not hurrying."),
      E(FN, "Frost troll", "high", 22, ["big", "elite"], 220, 24, [0, 0], "A frost troll climbs out of an open lead, steaming, and roars."),
      // the Ashfold
      E(AF, "Ash-grey wolves", "low", 6, ["beast"], 36, 6, [0, 0], "Wolves the colour of ash circle you without a sound. Not a single howl."),
      { name: "Erased campsite", danger: "low", kind: "event", gold: [5, 30], holds: [AF], nc2: true, text: "A campfire still burns for nobody. Two bedrolls, one name scratched off a mug. Whatever they left is yours." },
      E(AF, "Faded bandits", "medium", 12, ["humanoid"], 80, 13, [10, 40], "Bandits block the road, but their faces keep sliding out of focus. \"We had names,\" one says. \"Hand over yours.\""),
      E(AF, "Ash wraith", "medium", 15, ["undead"], 85, 15, [0, 10], "Ash rises in the shape of a person and reaches for you with a hand that isn't there."),
      E(AF, "Blank", "high", 22, ["humanoid", "elite"], 200, 22, [0, 20], "A figure with no face stands in the road. It writes something in the ash with one finger, then rubs it out, then comes for you."),
    );
  }
  return api;
})();
if (typeof module !== "undefined") module.exports = NCREGIONS;
