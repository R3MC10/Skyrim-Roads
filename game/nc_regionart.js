/* nc_regionart.js: the new campaign's regions drawn in code until the paintings arrive (hidden: CAMPAIGN2.on()). [OURS]
   - NCART.art("deepvault" | "farnorth"): a painter for map.js with base() (the kept map picture) and ambient() (motes, glints),
     exactly like SOLART does for Solstheim. A painting dropped in as map-deepvault / map-farnorth (ASSETS) replaces ours.
   - NCART.drawMap(g, P, s, v): on Skyrim's map, the Ashfold's grey (its border moves: NCREGIONS.ashBorder) and, once found,
     the green bowl of Vaalheim behind the Throat of the World.
   - NCART.biome(pos): which backdrop a place in a new region uses (existing biome pictures until our own land).
   All pictures here are placeholders tagged "to replace" (ARTTODO). */
const NCART = (() => {
  const R = typeof NCREGIONS !== "undefined" ? NCREGIONS : null;
  const ON = !!(R && R.ON);
  const LX = (x) => (typeof I18N_SWEEP !== "undefined" ? I18N_SWEEP.c(x) : x);
  const W = 1000, H = 700, S = 2;
  const FONT = (size, w = 600, style = "") => `${style} ${w} ${size}px "Cormorant Garamond", Georgia, serif`;
  const hash = (i, k) => { let h = (i * 374761393 + k * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  if (typeof ARTTODO !== "undefined") {
    const A = (key, size, what, where) => ARTTODO.add(key, { size, file: key + ".webp", what, where });
    A("map-deepvault", "2000×1400 (same grid as map-world)", "The Deepvault's map: a cavern bigger than a hold, glowing light rivers, stone pillars, a Falmer city on a giant mushroom, Dwemer roads", "nc_regionart.js (map layer, new campaign)");
    A("map-farnorth", "2000×1400", "The Far-North's map: ice islands and the Stilled Sea, waves frozen into glass mountains, ships stuck mid-sink", "nc_regionart.js (map layer, new campaign)");
    A("map-vaalheim", "2048×2048 inset", "Vaalheim, the lost valley: a green summer bowl inside the winter mountains behind the Throat of the World, a village of hearths", "nc_regionart.js (Skyrim map overlay)");
    A("map-ashfold", "1024×1024 tileable overlay", "The Ashfold: grey ash dunes, half-erased towns, doors with no houses (laid over Skyrim's map; its border moves)", "nc_regionart.js (Skyrim map overlay)");
    A("place-deepvault", "1600×900", "Deepvault backdrop for its places (glowing cavern)", "nc_regionart.js biome()");
    A("place-farnorth", "1600×900", "Far-North backdrop (frozen sea, glass waves)", "nc_regionart.js biome()");
    A("place-vaalheim", "1600×900", "Vaalheim backdrop (summer valley in winter, hearth smoke)", "nc_regionart.js biome()");
    A("place-ashfold", "1600×900", "Ashfold backdrop (ash dunes, a white line on the horizon)", "nc_regionart.js biome()");
  }

  const painted = (key) => { try { return typeof ASSETS !== "undefined" ? ASSETS.img(key) : null; } catch (e) { return null; } };
  const Pm = (p) => [p[0] * W, p[1] * H];
  function blob(g, pts) {
    g.beginPath(); g.moveTo(...Pm(pts[0]));
    for (let i = 1; i <= pts.length; i++) { const a = Pm(pts[i % pts.length]), b = Pm(pts[(i + 1) % pts.length]); g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
    g.closePath();
  }
  function line(g, pts) { g.beginPath(); g.moveTo(...Pm(pts[0])); for (let i = 1; i < pts.length; i++) g.lineTo(...Pm(pts[i])); }

  /* ---------------------------------------------------------------- layer painters */
  function paintDeep(L) {
    const c = document.createElement("canvas"); c.width = W * S; c.height = H * S;
    const g = c.getContext("2d"); g.scale(S, S);
    g.fillStyle = "#14161b"; g.fillRect(0, 0, W, H);   // solid rock
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(60,64,74,${0.2 + 0.3 * hash(i, 3)})`; g.fillRect(hash(i, 1) * W, hash(i, 2) * H, 2 + 3 * hash(i, 4), 2 + 3 * hash(i, 5)); }
    g.save(); blob(g, L.coast); g.clip();
    const fl = g.createRadialGradient(W * 0.5, H * 0.5, 50, W * 0.5, H * 0.5, W * 0.6); fl.addColorStop(0, "#2c3b44"); fl.addColorStop(1, "#1c2229");
    g.fillStyle = fl; g.fillRect(0, 0, W, H);
    for (const [cx, cy, rx, ry, kind] of L.regions) {   // mushroom forests, fungal marsh, scree, vents
      const col = { forest: "rgba(120,90,170,.32)", marsh: "rgba(70,140,120,.3)", rocky: "rgba(110,110,120,.28)", volcanic: "rgba(200,110,60,.22)" }[kind] || "rgba(90,90,90,.2)";
      g.fillStyle = col; g.beginPath(); g.ellipse(cx * W, cy * H, rx * W, ry * H, 0, 0, 7); g.fill();
      if (kind === "forest") for (let i = 0; i < 40; i++) { const x = (cx + (hash(i, 9) - 0.5) * rx * 1.6) * W, y = (cy + (hash(i, 8) - 0.5) * ry * 1.6) * H, r = 3 + 6 * hash(i, 7);
        g.fillStyle = "rgba(190,150,230,.5)"; g.beginPath(); g.ellipse(x, y, r * 1.6, r, 0, Math.PI, 0); g.fill(); g.fillStyle = "rgba(60,40,80,.6)"; g.fillRect(x - 0.8, y, 1.6, r * 1.4); }
    }
    for (const r of L.ranges) {   // the pillars holding up the roof
      for (const [x, y] of r.pts) { const px = x * W, py = y * H, rr = r.w * W * 0.7;
        const gr = g.createRadialGradient(px - rr * 0.3, py - rr * 0.3, 2, px, py, rr); gr.addColorStop(0, "#5a5e68"); gr.addColorStop(1, "#20232a");
        g.fillStyle = gr; g.beginPath(); g.arc(px, py, rr, 0, 7); g.fill(); g.strokeStyle = "rgba(10,10,14,.8)"; g.lineWidth = 1.5; g.stroke(); }
    }
    for (const [cx, cy, rx, ry] of L.lakes) { g.fillStyle = "rgba(70,170,200,.55)"; g.beginPath(); g.ellipse(cx * W, cy * H, rx * W, ry * H, 0, 0, 7); g.fill(); }
    for (const r of L.rivers) {   // rivers of light
      g.save(); g.shadowColor = "rgba(140,230,255,.9)"; g.shadowBlur = 14; g.strokeStyle = "rgba(150,235,255,.85)"; g.lineWidth = 3.2; g.lineJoin = "round"; line(g, r.pts); g.stroke(); g.restore();
      g.strokeStyle = "rgba(240,255,255,.9)"; g.lineWidth = 1; line(g, r.pts); g.stroke();
    }
    g.restore();
    g.strokeStyle = "#0b0c10"; g.lineWidth = 4; blob(g, L.coast); g.stroke();
    g.strokeStyle = "rgba(120,200,220,.25)"; g.lineWidth = 1; blob(g, L.coast); g.stroke();
    roads(g, L, "rgba(170,200,210,.45)");
    label(g, "THE DEEPVAULT", 0.16, 0.95, "rgba(170,230,245,.75)", 22);
    frame(g);
    return c;
  }
  function paintNorth(L) {
    const c = document.createElement("canvas"); c.width = W * S; c.height = H * S;
    const g = c.getContext("2d"); g.scale(S, S);
    const sea = g.createLinearGradient(0, 0, 0, H); sea.addColorStop(0, "#0d1824"); sea.addColorStop(1, "#1a2c3c");
    g.fillStyle = sea; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 160; i++) { const x = hash(i, 21) * W, y = hash(i, 22) * H; g.strokeStyle = "rgba(160,200,220,.12)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14, y); g.stroke(); }
    g.save(); blob(g, L.coast); g.clip();
    const ice = g.createLinearGradient(0, 0, W, H); ice.addColorStop(0, "#e8f1f5"); ice.addColorStop(1, "#bcd2dc");
    g.fillStyle = ice; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(120,160,180,${0.12 + 0.2 * hash(i, 31)})`; g.lineWidth = 0.8; const x = hash(i, 32) * W, y = hash(i, 33) * H; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + 20 * hash(i, 34), y + 6 * (hash(i, 35) - 0.5)); g.stroke(); }
    for (const r of L.ranges) {   // waves frozen into glass mountains
      for (let k = 0; k < r.pts.length; k++) { const [x, y] = r.pts[k], px = x * W, py = y * H, h = 26 + 40 * r.h;
        g.fillStyle = "rgba(170,225,240,.85)"; g.beginPath(); g.moveTo(px - 28, py + 8); g.quadraticCurveTo(px - 6, py - h, px + 18, py - h * 0.7); g.quadraticCurveTo(px + 8, py - h * 0.3, px + 30, py + 8); g.closePath(); g.fill();
        g.strokeStyle = "rgba(60,110,140,.8)"; g.lineWidth = 1.2; g.stroke();
        g.strokeStyle = "rgba(255,255,255,.9)"; g.beginPath(); g.moveTo(px - 10, py - h * 0.5); g.lineTo(px + 6, py - h * 0.8); g.stroke(); }
    }
    for (const [cx, cy, rx, ry] of L.lakes) { g.fillStyle = "#142534"; g.beginPath(); g.ellipse(cx * W, cy * H, rx * W, ry * H, 0, 0, 7); g.fill(); g.strokeStyle = "rgba(220,240,250,.7)"; g.lineWidth = 1.2; g.stroke(); }
    g.restore();
    g.strokeStyle = "#2a3c4a"; g.lineWidth = 2.6; blob(g, L.coast); g.stroke();
    for (let i = 0; i < 6; i++) {   // ships stuck mid-sink
      const x = (0.15 + 0.7 * hash(i, 41)) * W, y = (0.15 + 0.7 * hash(i, 42)) * H, a = -0.6 + 1.2 * hash(i, 43);
      g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = "rgba(60,44,30,.75)"; g.fillRect(-9, -2, 18, 4); g.fillRect(-1, -12, 1.6, 12); g.restore();
    }
    roads(g, L, "rgba(70,90,110,.55)");
    label(g, "THE STILLED SEA", 0.5, 0.97, "rgba(220,240,250,.8)", 20);
    label(g, "THE FAR-NORTH", 0.15, 0.04, "rgba(220,240,250,.7)", 18);
    frame(g);
    return c;
  }
  function roads(g, L, col) {
    for (const chain of L.roads) {
      const pts = chain.map((x) => (typeof x === "string" ? L.places[x] : x)).filter(Boolean);
      g.strokeStyle = col; g.lineWidth = 1.4; g.setLineDash([4, 5]); line(g, pts); g.stroke(); g.setLineDash([]);
    }
  }
  function label(g, txt, x, y, fill, size) {
    g.save(); g.textAlign = "center"; g.textBaseline = "middle"; g.font = FONT(size, 700); g.fillStyle = fill; if (g.letterSpacing !== undefined) g.letterSpacing = "6px";
    g.fillText(LX(txt), x * W, y * H); g.restore();
  }
  function frame(g) { g.strokeStyle = "#1f170f"; g.lineWidth = 6; g.strokeRect(3, 3, W - 6, H - 6); g.strokeStyle = "rgba(190,160,110,.6)"; g.lineWidth = 1.2; g.strokeRect(9, 9, W - 18, H - 18); }

  const cache = {};
  const PAINT = { deepvault: paintDeep, farnorth: paintNorth };
  function art(region) {
    if (!ON || !PAINT[region] || !R.LAYERS[region]) return null;
    if (cache[region]) return cache[region];
    let baseC = null;
    const L = R.LAYERS[region];
    return (cache[region] = {
      region,
      base: () => painted("map-" + region) || (baseC = baseC || PAINT[region](L)),
      ambient(g, v, s, W2, H2, view) {
        const t = v.reduceMotion ? 0 : v.t || 0, [vx0, vy0, vx1, vy1] = view || [0, 0, W2, H2];
        if (v.reduceMotion) return 0.25;
        const deep = region === "deepvault", n = deep ? 70 : 50;
        for (let i = 0; i < n; i++) {
          const x = (hash(i, 51) * W2 + Math.sin(t * 0.3 + i) * 12) % W2, y = deep ? ((hash(i, 52) * H2 - t * (4 + 6 * hash(i, 53))) % H2 + H2) % H2 : ((hash(i, 52) * H2 + t * (8 + 8 * hash(i, 53))) % H2);
          if (x < vx0 || x > vx1 || y < vy0 || y > vy1) continue;
          g.fillStyle = deep ? `rgba(160,235,255,${0.25 + 0.4 * ((Math.sin(t * 2 + i) + 1) / 2)})` : "rgba(250,252,255,.7)";
          g.fillRect(x, y, 1.8 * s, 1.8 * s);
        }
        return deep ? 0.35 : 0.1;
      },
      climateOf: () => (region === "farnorth" ? "snow" : "cave"),
    });
  }

  /* ---------------------------------------------------------------- overlays on Skyrim's map */
  function drawMap(g, P, s, v) {
    if (!ON || !v || !v.nc) return;
    const nc = v.nc, disc = new Set(v.discovered || []);
    const t = v.reduceMotion ? 0 : v.t || 0;
    const ashKnown = (nc.act | 0) >= 1 || Object.keys(R.ASH_PLACES).some((n) => disc.has(n));
    if (ashKnown && nc.border) {
      const pts = nc.border.map(P);
      g.save();
      g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath();
      const [cx, cy] = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);
      const rr = Math.max(...pts.map((p) => Math.hypot(p[0] - cx, p[1] - cy)));
      const gr = g.createRadialGradient(cx, cy, rr * 0.1, cx, cy, rr); gr.addColorStop(0, "rgba(210,206,200,.72)"); gr.addColorStop(0.75, "rgba(150,146,142,.5)"); gr.addColorStop(1, "rgba(120,116,112,.15)");
      g.fillStyle = gr; g.fill();
      g.clip();
      for (let i = 0; i < 50; i++) {   // drifting ash
        const x = cx - rr + ((hash(i, 61) * 2 * rr + t * (3 + 4 * hash(i, 62))) % (2 * rr)), y = cy - rr + hash(i, 63) * 2 * rr;
        g.fillStyle = "rgba(240,238,232,.55)"; g.fillRect(x, y, 1.6 * s, 1.6 * s);
      }
      g.restore();
      g.save(); g.strokeStyle = "rgba(245,244,240,.85)"; g.lineWidth = 1.4 * s; if (g.setLineDash) g.setLineDash([2 * s, 4 * s]);
      g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.stroke(); g.restore();
      if (v.zoom >= 1.4) { const at = typeof NCRLIFE !== "undefined" ? NCRLIFE.labelSpot(pts, P, s, v.discovered) : [cx, cy];   // [nc-regpol] a spot free of places and gathering marks
        g.save(); g.font = FONT(12 * s, 700, "italic"); g.textAlign = "center"; g.lineWidth = 3 * s; g.strokeStyle = "rgba(240,238,232,.75)"; g.strokeText(LX("The Ashfold"), at[0], at[1]); g.fillStyle = "rgba(70,66,62,.85)"; g.fillText(LX("The Ashfold"), at[0], at[1]); g.restore(); }
    }
    if (nc.open && nc.open.vaalheim) {
      const pts = R.VALLEY.map(P);
      g.save(); g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath();
      g.fillStyle = "rgba(118,160,82,.62)"; g.fill(); g.strokeStyle = "rgba(60,80,40,.8)"; g.lineWidth = 1.2 * s; g.stroke(); g.clip();
      for (let i = 0; i < 18; i++) { const [x, y] = P([0.62 + 0.04 * hash(i, 71), 0.665 + 0.045 * hash(i, 72)]); g.fillStyle = "rgba(255,190,90,.8)"; g.beginPath(); g.arc(x, y, 1.4 * s, 0, 7); g.fill(); }   // hearth lights
      g.restore();
    }
  }
  /* which backdrop a place in a new region uses (existing biome pictures until our own arrive) */
  function biome(pos) {
    if (!ON || !pos) return null;
    const l = WORLD.layerOf(pos);
    if (l === "deepvault") return "biome-falmercave";
    if (l === "farnorth") return "biome-snowfield";
    if (R.inValley(pos)) return "biome-pineforest";
    if (R.inAsh(pos)) return "biome-ashlands";
    return null;
  }
  return { ON, art, drawMap, biome };
})();
if (typeof module !== "undefined") module.exports = NCART;
