/* The world map. The painted base is drawn once (seeded, identical for everyone); fog, routes and markers each frame.
   A hand-painted picture (paintedmap.js, ASSETS "map-world") takes the procedural base's place when it is in the game folder. */
const WorldMap = (() => {
  const LX = (x) => (typeof I18N_SWEEP !== "undefined" ? I18N_SWEEP.c(x) : x);   // words drawn on canvas, in the player's language
  /* names of places, holds and lands come from the names table (names.js), by id; here=true: in the player's language, as LX did */
  const PN = (n) => (typeof NAMES !== "undefined" ? NAMES.place(n) : n);
  const HN = (n, here) => (typeof NAMES !== "undefined" ? (here ? NAMES.local(n, { type: "hold" }) : NAMES.hold(n)) : here ? LX(n) : n);
  const RN = (n, here) => (typeof NAMES !== "undefined" ? (here ? NAMES.local(n, { type: "region" }) : NAMES.get(n, { type: "region" })) : here ? LX(n) : n);
  const heading = { a: null, last: null };   // the way your marker last moved
  const W = 1000, H = 700, S0 = 2.4;         // painted at 2.4× so zooming in stays crisp
  const T = Terrain.T;
  const P = (p) => [p[0] * W, p[1] * H];
  function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const FONT = (size, w = 600, style = "") => `${style} ${w} ${size}px "Cormorant Garamond", Georgia, serif`;
  const COLORS = {   // painted ground colours by terrain
    [T.GRASS]: [190, 182, 132], [T.TUNDRA]: [203, 188, 138], [T.FOREST]: [128, 146, 96], [T.PINE]: [96, 122, 84],
    [T.AUTUMN]: [200, 150, 82], [T.MARSH]: [126, 140, 108], [T.SNOW]: [234, 236, 238], [T.VOLCANIC]: [150, 142, 122],
    [T.ROCKY]: [182, 152, 126], [T.MOUNTAIN]: [168, 156, 136], [T.PEAK]: [214, 216, 220],
  };
  let base = null;
  /* which hold (index into WORLD.holds) a 0..1 point is in */
  const HOLD_NAMES = Object.keys(WORLD.holds);
  const holdIndex = (x, y) => { const h = WORLD.holdAt ? WORLD.holdAt([x, y]) : null; if (h) return HOLD_NAMES.indexOf(h);
    let best = 0, bd = 1e12; HOLD_NAMES.forEach((n, k) => { const s = WORLD.holds[n][1], d = (s[0] - x) ** 2 * 100 + (s[1] - y) ** 2 * 49; if (d < bd) { bd = d; best = k; } }); return best; };

  function smoothPath(g, pts, close) {
    g.beginPath();
    g.moveTo(...P(pts[0]));
    for (let i = 1; i < pts.length - 1; i++) { const [ax, ay] = P(pts[i]), [bx, by] = P(pts[i + 1]); g.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2); }
    g.lineTo(...P(pts[pts.length - 1]));
    if (close) g.closePath();
  }

  /* roads and bridges, in map units (also drawn over a painted base: paintedmap.js), as hand-inked paths: a thin dark
     ink line with a slight wobble on a faint parchment edge for the main roads, a dotted trail for the side paths
     (roads that link no city, or end at a farm or a landmark). s = map units per CSS px (the line stays thin at any
     zoom, growing only a little as you zoom in); without s (the baked procedural map) it's drawn at map scale. */
  let bridges = null, inkRoads = null;   // bridges: [x, y] grid cells; inkRoads: wobbly points + minor flag, found once
  const ROAD_STYLE = "ink";
  function roadLines() {
    if (inkRoads) return inkRoads;
    const kinds = (n) => (typeof n === "string" && WORLD.places[n] ? WORLD.places[n][2] : null);
    inkRoads = Terrain.roads.map((chain, ci) => {
      const names = (WORLD.roads[ci] || []).filter((x) => typeof x === "string"), ends = [names[0], names[names.length - 1]].map(kinds);
      const minor = !names.some((n) => kinds(n) === "city") || ends.some((k) => k === "farm" || k === "landmark");
      const pts = [];   // a gentle hand wobble: the chain resampled every ~3 map units, nudged sideways by smooth noise
      for (let i = 1; i < chain.length; i++) {
        const [ax, ay] = chain[i - 1], [bx, by] = chain[i], d = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(d / 3)), nx = -(by - ay) / (d || 1), ny = (bx - ax) / (d || 1);
        for (let k = i === 1 ? 0 : 1; k <= n; k++) {
          const t = k / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, w = (Terrain.vnoise ? Terrain.vnoise(x / 9 + ci * 3.1, y / 9) - 0.5 : Math.sin(x * 0.37 + y * 0.21 + ci) * 0.5) * 1.3;
          const edge = (i === 1 && k === 0) || (i === chain.length - 1 && k === n) ? 0 : 1;   // the ends stay on the towns
          pts.push([x + nx * w * edge, y + ny * w * edge]);
        }
      }
      return { pts, minor };
    });
    return inkRoads;
  }
  function paintRoads(g, s) {
    if (!bridges) {
      const GW = Terrain.GW, GH = Terrain.GH, grid = Terrain.grid; bridges = [];
      for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (grid[y * GW + x] === T.BRIDGE) bridges.push([x, y]);
    }
    const px = s || 0.45, zoomIn = s ? Math.min(1.8, Math.max(1, Math.log2(0.5 / s + 1))) : 1;   // CSS px → map units; lines thicken a touch close up
    const line = (pts) => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1]; g.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2); } g.lineTo(...pts[pts.length - 1]); };
    g.save(); g.lineJoin = "round"; g.lineCap = "round";
    for (const r of roadLines()) {
      if (r.pts.length < 2) continue;
      /* [qolmod] main roads and paths told apart at a glance (the map key shows both): a road is a firm ink line on a
         clear parchment bed, a path a row of ink dots */
      if (r.minor) {   // a dotted foot trail
        g.strokeStyle = "rgba(38,26,16,.82)"; g.lineWidth = 1.5 * px * zoomIn; g.setLineDash([0.01, 3.4 * px * zoomIn]);
        line(r.pts); g.stroke(); g.setLineDash([]);
      } else {         // a main road: parchment bed, then the ink line
        g.strokeStyle = "rgba(238,224,190,.44)"; g.lineWidth = 4.2 * px * zoomIn; line(r.pts); g.stroke();
        g.strokeStyle = "rgba(34,22,12,.9)"; g.lineWidth = 1.65 * px * zoomIn; line(r.pts); g.stroke();
      }
    }
    // bridges: two short ink rails across the water
    g.strokeStyle = "rgba(34,22,12,.9)"; g.lineWidth = 1 * px * zoomIn; g.beginPath();
    for (const [x, y] of bridges) { const cx = x * 4 + 2, cy = y * 4 + 2, r = Math.max(2.2, 4 * px * zoomIn); g.moveTo(cx - r, cy - r * 0.45); g.lineTo(cx + r, cy - r * 0.45); g.moveTo(cx - r, cy + r * 0.45); g.lineTo(cx + r, cy + r * 0.45); }
    g.stroke(); g.restore();
  }
  /* the names of the holds, the provinces beyond and the sea, drawn live over a painted map: small letter-spaced
     capitals at a clamped screen size, faint, fading out as you zoom in close, and skipped (or nudged) where they'd
     cover a place, its name, or a hero. boxes: [x, y, w, h] in map units that must stay clear. */
  function paintRegionNames(g, s, P, boxes) {
    const fade = Math.max(0, Math.min(1, (6.5 - P) / 2.5));   // P: CSS px per map unit; gone by ~6.5
    if (fade <= 0.01) return 0;
    const hit = (b) => boxes.some(([X, Y, Wd, Hd]) => b[0] < X + Wd && b[0] + b[2] > X && b[1] < Y + Hd && b[1] + b[3] > Y);
    const sz = Math.max(10, Math.min(17, 6 + 2.6 * P)), sp = sz * 0.32;
    g.save(); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    let drawn = 0;
    for (const [name, v] of Object.entries(WORLD.holds)) {
      const text = HN(name, true).toUpperCase(), x = v[0][0] * W, y0 = v[0][1] * H;
      g.font = FONT(sz * s, 600); if (g.letterSpacing !== undefined) g.letterSpacing = `${sp * s}px`;
      const w = g.measureText(text).width + sp * s, h = sz * s * 1.1;
      const y = [0, -1.6, 1.6, -3.2, 3.2].map((d) => y0 + d * h).find((yy) => !hit([x - w / 2, yy - h / 2, w, h]));
      if (y === undefined) continue;
      boxes.push([x - w / 2, y - h / 2, w, h]);
      g.globalAlpha = 0.62 * fade; g.lineWidth = 2.6 * s; g.strokeStyle = "rgba(244,232,204,.55)"; g.strokeText(text, x, y);
      g.fillStyle = "rgba(70,44,26,1)"; g.fillText(text, x, y); drawn++;
    }
    for (const [name, x, y, rot] of WORLD.beyond || []) {
      g.save(); g.translate(x * W, y * H); g.rotate(rot * Math.PI / 180); g.font = FONT(sz * 1.1 * s, 600);
      if (g.letterSpacing !== undefined) g.letterSpacing = `${sp * 1.6 * s}px`;
      const text = RN(name, true).toUpperCase(), tw = g.measureText(text).width, th = sz * 1.2 * s, a = rot * Math.PI / 180;
      const bw = tw * Math.abs(Math.cos(a)) + th * Math.abs(Math.sin(a)), bh = tw * Math.abs(Math.sin(a)) + th * Math.abs(Math.cos(a));
      if (hit([x * W - bw / 2, y * H - bh / 2, bw, bh])) { g.restore(); continue; }   // e.g. under a card docked at the left
      g.globalAlpha = 0.5 * fade; g.fillStyle = "rgba(246,238,220,1)"; g.fillText(text, 0, 0); g.restore();
    }
    const sl = WORLD.seaLabel || [0.4, 0.05];
    g.font = FONT(sz * 1.15 * s, 600, "italic"); if (g.letterSpacing !== undefined) g.letterSpacing = `${sp * 0.6 * s}px`;
    { const t = RN("Sea of Ghosts", true), tw = g.measureText(t).width, th = sz * 1.3 * s;
      if (!hit([sl[0] * W - tw / 2, sl[1] * H - th / 2, tw, th])) { g.globalAlpha = 0.6 * fade; g.fillStyle = "rgba(200,222,230,1)"; g.fillText(t, sl[0] * W, sl[1] * H); } }
    if (g.letterSpacing !== undefined) g.letterSpacing = "0px";
    g.restore();
    return drawn;
  }
  /* the compass rose and the frame over a painted map, sized in screen px (s = map units per CSS px) */
  function paintChrome(g, s) {
    const cx = WORLD.border ? 64 : W - 52, cy = WORLD.border ? H - 64 : H - 70, R = 24 * s;
    g.save(); g.fillStyle = "rgba(240,232,210,.88)"; g.strokeStyle = "#2c2116"; g.lineWidth = 1 * s; g.lineJoin = "round";
    g.beginPath(); g.moveTo(cx, cy - R); g.lineTo(cx + R * 0.23, cy); g.lineTo(cx, cy + R); g.lineTo(cx - R * 0.23, cy); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(cx - R, cy); g.lineTo(cx, cy - R * 0.23); g.lineTo(cx + R, cy); g.lineTo(cx, cy + R * 0.23); g.closePath(); g.fill(); g.stroke();
    g.font = FONT(13 * s, 700); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#f2e8cf"; g.fillText("N", cx, cy - R - 9 * s);
    g.strokeStyle = "#1f170f"; g.lineWidth = 3 * s; g.strokeRect(1.5 * s, 1.5 * s, W - 3 * s, H - 3 * s);
    g.strokeStyle = "rgba(190,160,110,.75)"; g.lineWidth = 1 * s; g.strokeRect(6 * s, 6 * s, W - 12 * s, H - 12 * s);
    g.restore();
  }
  /* hold names, the province names beyond the border, the sea's name, the compass and the frame, in map units
     (baked into the procedural base; drawn each frame over a painted one: paintedmap.js) */
  function paintTop(g, opts = {}) {
    const ON = (k) => opts[k] !== false;
    if (ON("labels")) {   // ---- names
      g.textAlign = "center"; g.textBaseline = "middle";
      for (const [name, v] of Object.entries(WORLD.holds)) {
        g.font = FONT(17, 700, "italic"); g.fillStyle = "rgba(92,56,38,.78)";
        g.save(); g.translate(v[0][0] * W, v[0][1] * H); if (g.letterSpacing !== undefined) g.letterSpacing = "3px"; g.fillText(HN(name).toUpperCase(), 0, 0); g.restore();
      }
      for (const [name, x, y, rot] of WORLD.beyond) {
        g.save(); g.translate(x * W, y * H); g.rotate(rot * Math.PI / 180); g.font = FONT(15, 700); g.fillStyle = "rgba(245,240,230,.55)";
        if (g.letterSpacing !== undefined) g.letterSpacing = "6px"; g.fillText(RN(name), 0, 0); g.restore();
      }
      g.font = FONT(20, 600, "italic"); g.fillStyle = "rgba(190,214,222,.75)"; g.fillText(RN("Sea of Ghosts", true), (WORLD.seaLabel || [0.4])[0] * W, (WORLD.seaLabel || [0, 0.05])[1] * H);
    }
    if (ON("compass")) {   // compass
      const cx = WORLD.border ? 64 : W - 52, cy = WORLD.border ? H - 64 : H - 70;   // over Hammerfell, off the land
      g.fillStyle = "rgba(240,232,210,.9)"; g.strokeStyle = "#2c2116"; g.lineWidth = 1;
      g.beginPath(); g.moveTo(cx, cy - 30); g.lineTo(cx + 7, cy); g.lineTo(cx, cy + 30); g.lineTo(cx - 7, cy); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(cx - 30, cy); g.lineTo(cx, cy - 7); g.lineTo(cx + 30, cy); g.lineTo(cx, cy + 7); g.closePath(); g.fill(); g.stroke();
      g.font = FONT(15, 700); g.fillStyle = "#f2e8cf"; g.fillText("N", cx, cy - 40);
    }
    if (ON("frame")) {
      // frame
      g.strokeStyle = "#1f170f"; g.lineWidth = 6; g.strokeRect(3, 3, W - 6, H - 6);
      g.strokeStyle = "rgba(190,160,110,.75)"; g.lineWidth = 1.2; g.strokeRect(9, 9, W - 18, H - 18);
    }
  }

  /* the painted base. opts: {roads, labels, compass, frame, scale} (all on by default); the reference render for a
     hand-painted map (scripts/map_reference.py) turns labels, compass and frame off */
  function drawBase(opts = {}) {
    const ON = (k) => opts[k] !== false, S = opts.scale || S0;
    const c = document.createElement("canvas");
    c.width = Math.round(W * S); c.height = Math.round(H * S);
    const g = c.getContext("2d");
    g.scale(S, S);
    const r = rng(11), u = (a, b) => a + r() * (b - a);
    const GW = Terrain.GW, GH = Terrain.GH, grid = Terrain.grid;

    // ---- sea
    const sea = g.createLinearGradient(0, 0, 0, H * 0.3);
    sea.addColorStop(0, "#1e3440"); sea.addColorStop(1, "#30505e");
    g.fillStyle = sea; g.fillRect(0, 0, W, H);

    // ---- land colour field (soft, like watercolour)
    const holds = Object.values(WORLD.holds);
    const cf = document.createElement("canvas"); cf.width = GW; cf.height = GH;
    const cg = cf.getContext("2d"), img = cg.createImageData(GW, GH);
    const region = new Uint8Array(GW * GH);
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      const i = y * GW + x, mx = (x + 0.5) * 4, my = (y + 0.5) * 4;
      const best = holdIndex(mx / W, my / H);
      region[i] = best;
      let t = grid[i];
      if (t === T.SEA) { img.data[i * 4 + 3] = 0; continue; }
      if (t === T.BEYOND) {   // a neighbouring province: plain, faded parchment
        const n = Terrain.fbm(mx / 30, my / 30, 3) - 0.5;
        img.data[i * 4] = 168 + n * 30; img.data[i * 4 + 1] = 154 + n * 28; img.data[i * 4 + 2] = 124 + n * 24; img.data[i * 4 + 3] = 255; continue;
      }
      if (t <= T.BRIDGE) t = T.GRASS;
      const col = COLORS[t] || COLORS[T.GRASS], tint = holds[best][2], n = Terrain.fbm(mx / 30, my / 30, 3) - 0.5;
      for (let k = 0; k < 3; k++) img.data[i * 4 + k] = Math.max(0, Math.min(255, col[k] * 0.86 + tint[k] * 0.14 + n * 34));
      img.data[i * 4 + 3] = 255;
    }
    cg.putImageData(img, 0, 0);
    const landPath = new Path2D();
    WORLD.coast.forEach((p, i) => { const [x, y] = P(p); i ? landPath.lineTo(x, y) : landPath.moveTo(x, y); });
    landPath.lineTo(W, H); landPath.lineTo(0, H); landPath.closePath();
    g.save(); g.clip(landPath);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
    g.drawImage(cf, 0, 0, W, H);

    // ---- hill shading from the height field (light from the north-west)
    const HW = 500, HH = 350, hs = document.createElement("canvas"); hs.width = HW; hs.height = HH;
    const hg = hs.getContext("2d"), himg = hg.createImageData(HW, HH), hf = new Float32Array(HW * HH);
    for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) hf[y * HW + x] = Terrain.heightAt([(x + 0.5) * 2, (y + 0.5) * 2]);
    for (let y = 1; y < HH - 1; y++) for (let x = 1; x < HW - 1; x++) {
      const i = y * HW + x, dx = hf[i + 1] - hf[i - 1], dy = hf[i + HW] - hf[i - HW];
      const shade = Math.max(-1, Math.min(1, (dx + dy) * 9));           // + = facing away from light
      const a = Math.min(0.55, Math.abs(shade) * 0.6) * Math.min(1, Math.max(0, hf[i] - 0.18) * 2.4);
      const lightSide = shade < 0;
      himg.data[i * 4] = lightSide ? 255 : 40; himg.data[i * 4 + 1] = lightSide ? 250 : 30; himg.data[i * 4 + 2] = lightSide ? 236 : 22;
      himg.data[i * 4 + 3] = a * 255 * (lightSide ? 0.75 : 1);
    }
    hg.putImageData(himg, 0, 0);
    g.drawImage(hs, 0, 0, W, H);

    // ---- paper grain and gentle colour mottling
    for (let i = 0; i < 14000; i++) { g.fillStyle = r() < 0.6 ? "rgba(70,52,30,.06)" : "rgba(255,252,240,.08)"; g.fillRect(u(0, W), u(0, H), u(0.6, 1.6), u(0.6, 1.6)); }
    for (let i = 0; i < 60; i++) { const x = u(0, W), y = u(0, H), rad = u(20, 70), gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, r() < 0.5 ? "rgba(120,90,50,.07)" : "rgba(255,248,230,.07)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }

    // ---- hold borders (dotted)
    g.fillStyle = "rgba(120,62,50,.6)";
    for (let y = 1; y < GH; y++) for (let x = 1; x < GW; x++) {
      const v = region[y * GW + x];
      if ((v !== region[y * GW + x - 1] || v !== region[(y - 1) * GW + x]) && (x + y) % 3 === 0 && grid[y * GW + x] !== T.SEA && grid[y * GW + x] !== T.BEYOND && grid[(y - 1) * GW + x] !== T.BEYOND && grid[y * GW + x - 1] !== T.BEYOND)
        { g.beginPath(); g.arc(x * 4, y * 4, 1.1, 0, 7); g.fill(); }
    }

    // ---- the land beyond Skyrim's borders: dimmed, with the border drawn like the province map (dark line + red dashes)
    if (Terrain.border && Terrain.border.length) {
      const bp = new Path2D(); Terrain.border.forEach(([x, y], i) => (i ? bp.lineTo(x, y) : bp.moveTo(x, y))); bp.closePath();
      const outside = new Path2D(); outside.rect(0, 0, W, H); outside.addPath(bp);
      g.fillStyle = "rgba(52,40,28,.34)"; g.fill(outside, "evenodd");
      g.save(); g.strokeStyle = "rgba(40,28,18,.5)"; g.lineWidth = 7; g.stroke(bp); g.restore();
      g.strokeStyle = "#2c2116"; g.lineWidth = 2.2; g.lineJoin = "round"; g.stroke(bp);
      g.save(); g.setLineDash([4, 3]); g.strokeStyle = "rgba(150,48,36,.85)"; g.lineWidth = 1.2;
      const inner = new Path2D(); Terrain.border.forEach(([x, y], i) => { const cx = 0.5 * W, cy = 0.55 * H, k = 0.985; const px = cx + (x - cx) * k, py = cy + (y - cy) * k; i ? inner.lineTo(px, py) : inner.moveTo(px, py); }); inner.closePath();
      g.clip(bp); g.stroke(inner); g.restore();
    }
    // ---- lakes
    for (const poly of WORLD.lakePolys || []) {   // the real lake outlines
      g.fillStyle = "#5f8797"; smoothPath(g, poly, true); g.fill();
      g.save(); smoothPath(g, poly, true); g.clip(); g.strokeStyle = "rgba(220,235,240,.3)"; g.lineWidth = 1.2; smoothPath(g, poly.map(([a, b]) => [a + 0.002, b + 0.003]), true); g.stroke(); g.restore();
      g.strokeStyle = "#3b2c1e"; g.lineWidth = 1.4; smoothPath(g, poly, true); g.stroke();
    }
    for (const isle of WORLD.lakeIsles || []) {   // little islands in the lakes
      g.fillStyle = "#8f8a6e"; smoothPath(g, isle, true); g.fill(); g.strokeStyle = "#3b2c1e"; g.lineWidth = 1; smoothPath(g, isle, true); g.stroke();
    }
    for (const [lx, ly, rx, ry] of WORLD.lakePolys ? [] : WORLD.lakes) {
      const x = lx * W, y = ly * H, ex = rx * W, ey = ry * H;
      g.fillStyle = "#5f8797"; g.beginPath(); g.ellipse(x, y, ex, ey, 0, 0, 7); g.fill();
      g.strokeStyle = "rgba(220,235,240,.35)"; g.lineWidth = 1; g.beginPath(); g.ellipse(x - ex * 0.15, y - ey * 0.2, ex * 0.6, ey * 0.45, 0, 3.6, 5.6); g.stroke();
      g.strokeStyle = "#3b2c1e"; g.lineWidth = 1.4; g.beginPath(); g.ellipse(x, y, ex, ey, 0, 0, 7); g.stroke();
    }
    // ---- rivers (widening downstream)
    for (const rv of WORLD.rivers) {
      const pts = rv.pts;
      for (let i = 1; i < pts.length; i++) {
        const w = 1.4 + 2.6 * i / pts.length;
        g.strokeStyle = "#4f7f92"; g.lineWidth = w + 1.2; g.lineCap = "round";
        g.beginPath(); g.moveTo(...P(pts[i - 1])); g.lineTo(...P(pts[i])); g.stroke();
        g.strokeStyle = "#7fb0c0"; g.lineWidth = Math.max(0.6, w * 0.35);
        g.beginPath(); g.moveTo(...P(pts[i - 1])); g.lineTo(...P(pts[i])); g.stroke();
      }
    }

    // ---- painted glyphs (trees, peaks, reeds...), back to front
    const glyphs = [];
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      const t = grid[y * GW + x], px = x * 4 + u(0, 4), py = y * 4 + u(0, 4), h = Terrain.hgrid[y * GW + x];
      if ((t === T.PINE || t === T.FOREST) && r() < (t === T.PINE ? 0.42 : 0.34)) glyphs.push(["pine", px, py, u(3.2, 5.6), t === T.PINE]);
      else if (t === T.AUTUMN && r() < 0.3) glyphs.push(["round", px, py, u(2.6, 4.2)]);
      else if (t === T.SNOW && r() < 0.05) glyphs.push(["snowpine", px, py, u(3, 4.6)]);
      else if (t === T.MARSH && r() < 0.28) glyphs.push(["reed", px, py, u(2.5, 4)]);
      else if (t === T.VOLCANIC && r() < 0.06) glyphs.push(["steam", px, py, u(2, 4)]);
      else if ((t === T.TUNDRA || t === T.GRASS) && r() < 0.05) glyphs.push(["tuft", px, py, u(2, 3)]);
      else if (t === T.ROCKY && r() < 0.12) glyphs.push(["rock", px, py, u(1.6, 3)]);
      if ((t === T.MOUNTAIN || t === T.PEAK) && r() < 0.05 + h * 0.07) glyphs.push(["peak", px, py + 4, (9 + h * 15) * u(0.8, 1.2), h]);
    }
    glyphs.sort((a, b) => a[2] - b[2]);
    for (const [kind, x, y, s, extra] of glyphs) {
      if (kind === "pine") {
        g.fillStyle = "rgba(30,40,24,.28)"; g.beginPath(); g.ellipse(x + s * 0.4, y + s * 0.9, s * 0.8, s * 0.3, 0, 0, 7); g.fill();
        g.fillStyle = extra ? "#2f4f30" : "#3d5d36"; g.beginPath(); g.moveTo(x - s * 0.7, y + s * 0.8); g.lineTo(x, y - s * 1.4); g.lineTo(x + s * 0.7, y + s * 0.8); g.fill();
        g.fillStyle = extra ? "#45683f" : "#557a47"; g.beginPath(); g.moveTo(x - s * 0.7, y + s * 0.8); g.lineTo(x, y - s * 1.4); g.lineTo(x - s * 0.05, y + s * 0.8); g.fill();
      } else if (kind === "round") {
        g.fillStyle = "rgba(60,36,14,.25)"; g.beginPath(); g.ellipse(x + s * 0.4, y + s * 0.8, s, s * 0.35, 0, 0, 7); g.fill();
        g.fillStyle = ["#a8622e", "#c08a3c", "#97503a", "#c9a24c", "#6f7a3e"][Math.floor(r() * 5)]; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill();
        g.fillStyle = "rgba(255,230,160,.35)"; g.beginPath(); g.arc(x - s * 0.35, y - s * 0.35, s * 0.45, 0, 7); g.fill();
      } else if (kind === "snowpine") {
        g.fillStyle = "#4a5f50"; g.beginPath(); g.moveTo(x - s * 0.6, y + s * 0.8); g.lineTo(x, y - s * 1.3); g.lineTo(x + s * 0.6, y + s * 0.8); g.fill();
        g.fillStyle = "#f4f6f8"; g.beginPath(); g.moveTo(x - s * 0.3, y - s * 0.3); g.lineTo(x, y - s * 1.3); g.lineTo(x + s * 0.3, y - s * 0.3); g.fill();
      } else if (kind === "reed") {
        g.strokeStyle = "rgba(60,74,48,.75)"; g.lineWidth = 0.8;
        for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(x + k * 1.2, y + s); g.lineTo(x + k * 1.8, y - s * 0.6); g.stroke(); }
        if (r() < 0.3) { g.fillStyle = "rgba(80,115,125,.6)"; g.beginPath(); g.ellipse(x + 3, y + s, s * 0.9, s * 0.35, 0, 0, 7); g.fill(); }
      } else if (kind === "steam") {
        g.fillStyle = "rgba(60,50,44,.45)"; g.beginPath(); g.ellipse(x, y + s, s * 0.9, s * 0.4, 0, 0, 7); g.fill();
        g.fillStyle = "rgba(245,245,245,.5)"; g.beginPath(); g.arc(x, y - s * 0.2, s * 0.6, 0, 7); g.arc(x + s * 0.5, y - s * 0.9, s * 0.45, 0, 7); g.fill();
      } else if (kind === "tuft") {
        g.strokeStyle = "rgba(110,100,60,.55)"; g.lineWidth = 0.7;
        for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(x, y + s); g.lineTo(x + k * s * 0.7, y - s * 0.3); g.stroke(); }
      } else if (kind === "rock") {
        g.fillStyle = "#8f7a66"; g.beginPath(); g.moveTo(x - s, y + s * 0.6); g.lineTo(x - s * 0.4, y - s * 0.6); g.lineTo(x + s * 0.7, y - s * 0.3); g.lineTo(x + s, y + s * 0.6); g.fill();
        g.fillStyle = "#b5a28e"; g.beginPath(); g.moveTo(x - s, y + s * 0.6); g.lineTo(x - s * 0.4, y - s * 0.6); g.lineTo(x, y + s * 0.6); g.fill();
      } else if (kind === "peak") {
        const w = s * 1.15, tx = x + u(-1.5, 1.5), ty = y - s;
        g.fillStyle = "rgba(40,30,20,.22)"; g.beginPath(); g.moveTo(x, y); g.lineTo(tx, ty); g.lineTo(x + w * 0.9, y + 1); g.fill();
        g.fillStyle = "#b9a98d"; g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(tx, ty); g.lineTo(x + w * 0.05, y); g.fill();
        g.fillStyle = "#7d6c58"; g.beginPath(); g.moveTo(x + w * 0.05, y); g.lineTo(tx, ty); g.lineTo(x + w / 2, y); g.fill();
        if (extra > 0.62 || y < 0.36 * H) {
          const k = extra > 0.85 ? 0.55 : 0.36;
          g.fillStyle = "#f5f6f9"; g.beginPath(); g.moveTo(tx - w / 2 * k, ty + s * k); g.lineTo(tx, ty); g.lineTo(tx + w / 2 * k * 0.6, ty + s * k * 0.85); g.lineTo(tx, ty + s * k * 0.7); g.fill();
        }
        g.strokeStyle = "rgba(55,40,28,.75)"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(tx, ty); g.lineTo(x + w / 2, y); g.stroke();
      }
    }

    // ---- roads with bridges
    if (ON("roads")) paintRoads(g);
    g.restore();

    // ---- coastline, ice floes, sea strokes
    g.strokeStyle = "rgba(200,225,232,.18)"; g.lineWidth = 1;
    for (let k = 1; k <= 3; k++) { g.save(); g.translate(0, -k * 5); smoothPath(g, WORLD.coast); g.globalAlpha = 0.7 - k * 0.18; g.stroke(); g.restore(); }
    g.strokeStyle = "#2c2116"; g.lineWidth = 2.6; g.lineJoin = "round"; smoothPath(g, WORLD.coast); g.stroke();
    for (const [fx, fy, rx, ry] of WORLD.floes) {
      for (let k = 0; k < 5; k++) {
        const x = fx * W + u(-rx, rx) * W * 0.8, y = fy * H + u(-ry, ry) * H * 0.8, a = u(rx * 0.25, rx * 0.5) * W, b = a * u(0.3, 0.5);
        g.fillStyle = "#e8eef1"; g.strokeStyle = "#8aa4b0"; g.lineWidth = 0.8; g.beginPath(); g.ellipse(x, y, a, b, u(-0.4, 0.4), 0, 7); g.fill(); g.stroke();
      }
    }
    for (const [ix, iy, rx, ry, what] of WORLD.islets || []) {   // little islands: the College of Winterhold on its rock, reached by a stone bridge
      const cx = ix * W, cy = iy * H, a = rx * W, b = ry * H;
      if (what === "college" && WORLD.places.Winterhold) {   // the long broken bridge to the town
        const [tx, ty] = P(WORLD.places.Winterhold);
        g.strokeStyle = "#3a2c1e"; g.lineWidth = 3.2; g.beginPath(); g.moveTo(cx, cy + b * 0.7); g.lineTo(tx, ty - 6); g.stroke();
        g.strokeStyle = "#a89880"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx, cy + b * 0.7); g.lineTo(tx, ty - 6); g.stroke();
      }
      g.fillStyle = "#8d8274"; g.strokeStyle = "#2c2116"; g.lineWidth = 2.2;
      g.beginPath(); for (let k = 0; k <= 14; k++) { const t = k / 14 * Math.PI * 2, r = 1 + 0.16 * Math.sin(t * 3 + ix * 40); const x = cx + Math.cos(t) * a * r, y = cy + Math.sin(t) * b * r; k ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); g.fill(); g.stroke();
      g.fillStyle = "#eef2f3"; g.beginPath(); g.ellipse(cx - a * 0.15, cy - b * 0.25, a * 0.6, b * 0.4, 0, 0, 7); g.fill();
      if (what === "volkihar") {   // Castle Volkihar: a black keep with two spires (dawnguard.js)
        g.fillStyle = "#2a2226"; g.strokeStyle = "#120c0e"; g.lineWidth = 1;
        g.fillRect(cx - a * 0.5, cy - b * 0.9, a, b * 0.9); g.strokeRect(cx - a * 0.5, cy - b * 0.9, a, b * 0.9);
        for (const dx of [-0.5, 0.5]) { const x = cx + dx * a; g.beginPath(); g.moveTo(x - a * 0.16, cy - b * 0.9); g.lineTo(x, cy - b * 1.9); g.lineTo(x + a * 0.16, cy - b * 0.9); g.closePath(); g.fill(); g.stroke(); }
      }
      if (what === "college") {   // towers of the College
        g.fillStyle = "#4a4038"; g.strokeStyle = "#1e1812"; g.lineWidth = 1;
        for (const [dx, h, w] of [[-0.35, 1.3, 0.22], [0.05, 1.9, 0.3], [0.42, 1.1, 0.2]]) { const x = cx + dx * a, top = cy - h * b; g.fillRect(x - w * a / 2, top, w * a, h * b); g.strokeRect(x - w * a / 2, top, w * a, h * b); g.beginPath(); g.moveTo(x - w * a * 0.7, top); g.lineTo(x, top - b * 0.55); g.lineTo(x + w * a * 0.7, top); g.closePath(); g.fill(); }
      }
    }
    for (let i = 0; i < 260; i++) {
      const x = u(0, W), y = u(0, H * 0.2);
      if (Terrain.inPoly([x, y], Terrain.land)) continue;
      g.strokeStyle = "rgba(170,200,210,.22)"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 4, y - 2, x + 8, y); g.stroke();
    }

    paintTop(g, opts);
    return c;
  }

  // ---- fog: rebuilt only when what you've seen changes
  let fog = null, fogKey = "";
  const EXPLORED_CLEAR = 0.8;   // how much of the mist lifts over explored land (0.94 mist → about 19% left)
  /* the holds the seen points lie in (Skyrim only; Solstheim is one small island and keeps the plain rings) */
  function exploredHolds(pts, region = "") {
    if (region) return [];
    const out = new Set(); for (const p of pts) if (p && isFinite(p[0]) && isFinite(p[1])) out.add(HOLD_NAMES[holdIndex(p[0], p[1])]);
    return [...out].filter(Boolean);
  }
  /* a soft mask (white = explored) at half the map's units: the holds you know plus a wide ring round each seen point */
  let lmask = null;
  function exploredMask(pts, region) {
    if (typeof document === "undefined") return null;
    lmask = lmask || document.createElement("canvas"); lmask.width = W / 2; lmask.height = H / 2;
    const m = lmask.getContext("2d"); m.setTransform(0.5, 0, 0, 0.5, 0, 0); m.clearRect(0, 0, W, H);
    if ("filter" in m) m.filter = "blur(6px)";
    for (const h of exploredHolds(pts, region)) m.drawImage(tintFor(h, "#ffffff"), 0, 0, W, H);
    m.filter = "none";
    for (const p of pts) {
      const [x, y] = P(p), R = 130, grd = m.createRadialGradient(x, y, 40, x, y, R);
      grd.addColorStop(0, "rgba(255,255,255,1)"); grd.addColorStop(1, "rgba(255,255,255,0)");
      m.fillStyle = grd; m.fillRect(x - R, y - R, R * 2, R * 2);
    }
    return lmask;
  }
  function fogFor(pts, region = "") {
    const key = region + pts.length + ":" + (pts[pts.length - 1] || []).join(",");
    if (fog && key === fogKey) return fog;
    fogKey = key;
    fog = fog || document.createElement("canvas");
    fog.width = W * 1.8; fog.height = H * 1.8;   // finer than the map units: the mist's edge and its ink lines stay sharp
    const g = fog.getContext("2d");
    g.setTransform(1.8, 0, 0, 1.8, 0, 0);
    g.globalCompositeOperation = "source-over";
    // undiscovered land: dark sepia parchment mist, mottled, with faint ink hatching (not grey clouds)
    g.fillStyle = "rgba(30,24,17,.94)"; g.fillRect(0, 0, W, H);
    const r = rng(29);
    for (let i = 0; i < 70; i++) { const x = r() * W, y = r() * H, rad = 30 + r() * 80, gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, r() < 0.6 ? "rgba(96,78,54,.16)" : "rgba(12,9,6,.18)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
    g.strokeStyle = "rgba(150,124,86,.13)"; g.lineWidth = 0.5; g.beginPath();
    for (let d = -H; d < W; d += 4.5) { const w = Math.sin(d * 0.07) * 1.5; g.moveTo(d, H); g.lineTo(d + H * 0.6 + w, 0); }
    g.stroke();
    g.globalCompositeOperation = "destination-out";
    // [mapread] explored land: every hold you've set foot in (and a wide ring round your trail) sits under a light
    // veil (about a fifth of the mist), so the painting reads; land you've never been near stays dark
    const lm = exploredMask(pts, region);
    if (lm) { g.globalAlpha = EXPLORED_CLEAR; g.drawImage(lm, 0, 0, W, H); g.globalAlpha = 1; }
    for (const p of pts) {
      const [x, y] = P(p), grd = g.createRadialGradient(x, y, 22, x, y, 72);
      grd.addColorStop(0, "rgba(0,0,0,1)"); grd.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = grd; g.fillRect(x - 72, y - 72, 144, 144);
    }
    return fog;
  }

  const KIND_MIN_ZOOM = { city: 0, town: 1.5, farm: 2.6, fort: 2.2, dungeon: 2.2, camp: 2.4, lair: 2.2, stone: 2.4, shrine: 2.4, landmark: 1.8 };
  function icon(g, kind, x, y, s, selected) {
    const light = "#f5ebcd", dark = "#37261c";
    g.lineWidth = 1.6 * s;
    const R = 6 * s;
    if (kind === "city") { g.fillStyle = dark; g.strokeStyle = light; g.fillRect(x - R, y - R, 2 * R, 2 * R); g.strokeRect(x - R, y - R, 2 * R, 2 * R); g.fillStyle = light; g.fillRect(x - R * 0.35, y - R * 0.35, R * 0.7, R * 0.7); }
    else if (kind === "town" || kind === "farm") { g.fillStyle = dark; g.strokeStyle = light; g.beginPath(); g.arc(x, y, kind === "farm" ? R * 0.7 : R * 0.9, 0, 7); g.fill(); g.stroke(); }
    else if (kind === "fort") { g.fillStyle = "#6e645a"; g.strokeStyle = "#1e1914"; g.fillRect(x - R * 0.85, y - R * 0.85, R * 1.7, R * 1.7); g.strokeRect(x - R * 0.85, y - R * 0.85, R * 1.7, R * 1.7); g.fillStyle = "#1e1914"; g.fillRect(x - R * 0.85, y - R * 1.3, R * 0.5, R * 0.45); g.fillRect(x + R * 0.35, y - R * 1.3, R * 0.5, R * 0.45); }
    else if (kind === "stone") { g.fillStyle = "#7d8a96"; g.strokeStyle = light; g.beginPath(); g.moveTo(x - R * 0.45, y + R); g.lineTo(x - R * 0.3, y - R); g.lineTo(x + R * 0.3, y - R * 1.1); g.lineTo(x + R * 0.45, y + R); g.closePath(); g.fill(); g.stroke(); }
    else if (kind === "shrine") { g.fillStyle = "#d2af3c"; g.strokeStyle = "#281e0a"; g.beginPath(); g.moveTo(x, y - R); g.lineTo(x + R * 0.85, y); g.lineTo(x, y + R); g.lineTo(x - R * 0.85, y); g.closePath(); g.fill(); g.stroke(); }
    else if (kind === "lair") { g.fillStyle = "#4a1410"; g.strokeStyle = "#e8a080"; g.beginPath(); g.moveTo(x, y - R); g.lineTo(x + R, y + R * 0.7); g.lineTo(x, y + R * 0.2); g.lineTo(x - R, y + R * 0.7); g.closePath(); g.fill(); g.stroke(); }
    else if (kind === "camp") { g.fillStyle = "#8a5a2a"; g.strokeStyle = light; g.beginPath(); g.moveTo(x - R, y + R * 0.8); g.lineTo(x, y - R); g.lineTo(x + R, y + R * 0.8); g.closePath(); g.fill(); g.stroke(); }
    else if (kind === "landmark") { g.fillStyle = "#3a4a66"; g.strokeStyle = light; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? R * 0.45 : R; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); g.stroke(); }
    else { g.fillStyle = "#6e1914"; g.strokeStyle = light; g.beginPath(); g.moveTo(x, y - R); g.lineTo(x + R, y + R * 0.8); g.lineTo(x - R, y + R * 0.8); g.closePath(); g.fill(); g.stroke(); }
    if (selected) { g.strokeStyle = "#9fd0f0"; g.lineWidth = 2.6 * s; g.beginPath(); g.arc(x, y, R * 2.2, 0, 7); g.stroke(); }
  }
  /* a place's map marker as a picture (the map panel's header, mappanel.js): a data URL, cached per kind */
  const kindPics = {};
  function kindIcon(kind) {
    if (kindPics[kind] || typeof document === "undefined") return kindPics[kind] || "";
    try { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); icon(g, kind, 32, 34, 3.4, false); kindPics[kind] = c.toDataURL(); } catch (e) { kindPics[kind] = ""; }
    return kindPics[kind];
  }
  const LABEL_HALO = 2.3;   // the dark ring round map words, in CSS px (was 3.4)
  function label(g, text, x, y, s, size,color = "#fbf3dc", weight = 700, italic = false, align = "center") {
    g.font = FONT(size * s, weight, italic ? "italic" : ""); g.textAlign = align; g.textBaseline = "middle";
    g.lineJoin = "round"; g.lineWidth = LABEL_HALO * s; g.strokeStyle = "rgba(24,17,10,.78)"; g.fillStyle = color;   // [mapread] a thinner, softer halo
    g.strokeText(text, x, y); g.fillText(text, x, y);
  }

  /* v = {player, name, trail, route, dest:{pos,name}, discovered, explored, others, bags, me (your id), party {leader, ids} (the line on the road: partytrain.js), selected, t, zoom, center, reduceMotion} */
  /* a soft tint over one hold, in a ruling clan's colour (built once at low resolution, then cached) */
  const tintCache = {};
  let regionGrid = null;
  function tintFor(hold, color) {
    const key = hold + color; if (tintCache[key]) return tintCache[key];
    const GW = Terrain.GW, GH = Terrain.GH, holds = Object.keys(WORLD.holds), want = holds.indexOf(hold);
    if (!regionGrid) {
      regionGrid = new Uint8Array(GW * GH);
      for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
        const mx = (x + 0.5) * 4, my = (y + 0.5) * 4, best = holdIndex(mx / W, my / H), t = Terrain.grid[y * GW + x];
        regionGrid[y * GW + x] = t === Terrain.T.SEA || t === Terrain.T.BEYOND ? 255 : best;
      }
    }
    const c = document.createElement("canvas"); c.width = GW; c.height = GH;
    const g = c.getContext("2d"), img = g.createImageData(GW, GH);
    const r = parseInt(color.slice(1, 3), 16), gg = parseInt(color.slice(3, 5), 16), b = parseInt(color.slice(5, 7), 16);
    for (let i = 0; i < GW * GH; i++) if (regionGrid[i] === want) { img.data[i * 4] = r; img.data[i * 4 + 1] = gg; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0);
    return (tintCache[key] = c);
  }
  /* the season, painted softly over the ground: built once per season at terrain-grid size and scaled up ([OURS]) */
  const seasonCache = {};
  function seasonLayer(season) {
    if (!season || season === "summer") return null;
    if (seasonCache[season]) return seasonCache[season];
    const GW = Terrain.GW, GH = Terrain.GH, grid = Terrain.grid, T = Terrain.T;
    const c = document.createElement("canvas"); c.width = GW; c.height = GH;
    const g = c.getContext("2d"), img = g.createImageData(GW, GH), d = img.data;
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      const t = grid[y * GW + x], i = (y * GW + x) * 4, north = 1 - y / GH;   // 1 at the top of the map
      let col = null, a = 0;
      if (season === "winter") {   // snow creeps south over the open ground and the forests
        if ([T.GRASS, T.TUNDRA, T.FOREST, T.PINE, T.AUTUMN, T.MARSH, T.ROCKY, T.MOUNTAIN, T.ROAD].includes(t)) { col = [242, 245, 248]; a = (t === T.PINE || t === T.FOREST ? 0.1 : 0.14) + 0.3 * north * north + (t === T.MOUNTAIN || t === T.ROCKY ? 0.18 : 0); }
      } else if (season === "autumn") {
        if (t === T.AUTUMN) { col = [214, 112, 46]; a = 0.3; }
        else if (t === T.FOREST) { col = [205, 140, 60]; a = 0.26; }
        else if (t === T.GRASS || t === T.TUNDRA) { col = [214, 170, 92]; a = 0.14; }
      } else if (season === "spring") {
        if ([T.GRASS, T.TUNDRA, T.FOREST, T.MARSH].includes(t)) { col = [120, 170, 90]; a = t === T.TUNDRA ? 0.12 : 0.18; }
      }
      if (col) { d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = Math.round(Math.min(0.7, a) * 255); }
    }
    g.putImageData(img, 0, 0);
    return (seasonCache[season] = c);
  }
  /* how big the painting may be drawn, in screen px per painting px: sharp up to PAINT_FADE, gone by PAINT_MAX */
  const PAINT_MAX = 1.3, PAINT_FADE = 1.0;
  /* [mapsharp] the crisp detail over the tile pyramid: from DETAIL_FROM device px per top-level painting px it fades in,
     full (DETAIL_MAX) by DETAIL_FULL. ?nodetail (or WorldMap.detail(false)) turns it off for comparisons */
  const DETAIL_FROM = 0.55, DETAIL_FULL = 1.2, DETAIL_MAX = 1;
  let DETAIL_OFF = false;
  try { DETAIL_OFF = typeof location !== "undefined" && /[?&]nodetail\b/.test(location.search); } catch { /* node */ }
  const stats = {};   // what the last frame drew (tests read it: map.js → WorldMap.stats())
  /* beyond the map's edge (only when it's smaller than the window): dark sea-ink parchment, a soft shadow and an ink
     rule round the sheet, so the map reads as a chart laid on the table rather than a box floating in grey */
  let surroundTex = null;
  function surround(g, cw, ch, ox, oy, mw, mh, dpr) {
    if (!surroundTex) {
      surroundTex = document.createElement("canvas"); surroundTex.width = surroundTex.height = 256;
      const t = surroundTex.getContext("2d"), r = rng(7);
      t.fillStyle = "#1c2328"; t.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 900; i++) { t.fillStyle = r() < 0.5 ? "rgba(0,0,0,.12)" : "rgba(170,160,130,.05)"; t.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2); }
      t.strokeStyle = "rgba(150,170,175,.09)"; t.lineWidth = 1;
      for (let i = 0; i < 26; i++) { const x = r() * 256, y = r() * 256; t.beginPath(); t.moveTo(x, y); t.quadraticCurveTo(x + 6, y - 3, x + 12, y); t.stroke(); }
    }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = g.createPattern(surroundTex, "repeat"); g.fillRect(0, 0, cw, ch);
    const vg = g.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.3, cw / 2, ch / 2, Math.max(cw, ch) * 0.75);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.55)"); g.fillStyle = vg; g.fillRect(0, 0, cw, ch);
    g.shadowColor = "rgba(0,0,0,.6)"; g.shadowBlur = 18 * dpr; g.fillStyle = "#2a2219"; g.fillRect(ox, oy, mw, mh); g.shadowBlur = 0;
    g.strokeStyle = "rgba(214,182,110,.45)"; g.lineWidth = 1 * dpr; g.strokeRect(ox - 5 * dpr, oy - 5 * dpr, mw + 10 * dpr, mh + 10 * dpr);
    g.restore();
  }
  /* [mapread] cluster pins: below CLUSTER_ZOOM, hold patrols and passing wagons (not yours, not one close enough to
     hail) within CLUSTER_PX screen pixels of each other are drawn as one pin with a count; zoom in and they split up */
  const CLUSTER_ZOOM = 3, CLUSTER_PX = 72;
  function clusterMovers(v, P, s) {
    const out = { skip: new Set(), pins: [] };
    if (!(v.zoom < CLUSTER_ZOOM)) return out;
    const items = [];
    for (const c of v.caravans || []) if (c && c.visible && !c.near && !c.mine && c.pos) items.push({ o: c, kind: "wagon", pos: P(c.pos) });
    for (const q of v.guards || []) if (q && q.visible && q.pos) items.push({ o: q, kind: "guards", pos: P(q.pos) });
    const R = CLUSTER_PX * s, used = new Set();
    for (const a of items) {
      if (used.has(a)) continue;
      const grp = items.filter((b) => !used.has(b) && Math.hypot(b.pos[0] - a.pos[0], b.pos[1] - a.pos[1]) <= R);
      if (grp.length < 2) continue;
      for (const b of grp) { used.add(b); out.skip.add(b.o); }
      out.pins.push({ x: grp.reduce((t, b) => t + b.pos[0], 0) / grp.length, y: grp.reduce((t, b) => t + b.pos[1], 0) / grp.length, n: grp.length, items: grp });
    }
    return out;
  }
  function drawCluster(g, pin, s, boxes) {
    const { x, y, n, items } = pin;
    // up to two of its members, small and side by side, under a round count badge
    const show = items.slice(0, 2);
    show.forEach((it, i) => {
      const dx = (show.length === 1 ? 0 : i ? 7 : -7) * s;
      let sp = null;
      try { sp = it.kind === "wagon" ? (typeof CARAVANS !== "undefined" ? CARAVANS.sprite(it.o.khajiit, true) : null) : (typeof GUARDS !== "undefined" ? GUARDS.sprite(it.o.hold) : null); } catch { sp = null; }
      if (!sp) return;
      if (it.kind === "wagon") g.drawImage(sp, x + dx - 13 * s, y - 16 * s, 26 * s, 19 * s);
      else g.drawImage(sp, x + dx - 9 * s, y - 16 * s, 18 * s, 17 * s);
    });
    // the badge sits top-right unless a name or pin is already there, then top-left
    const r = 7.5 * s, by = y - 17 * s, hitAt = (cx) => (boxes || []).some(([X, Y, Wd, Hd]) => cx - r < X + Wd && cx + r > X && by - r < Y + Hd && by + r > Y);
    const bx = hitAt(x + 12 * s) && !hitAt(x - 12 * s) ? x - 12 * s : x + 12 * s;
    g.fillStyle = "rgba(20,14,8,.9)"; g.beginPath(); g.arc(bx, by, r, 0, 7); g.fill();
    g.strokeStyle = "#d8b46a"; g.lineWidth = 1.4 * s; g.beginPath(); g.arc(bx, by, r, 0, 7); g.stroke();
    g.fillStyle = "#fbf0d0"; g.font = `700 ${Math.round(9.5 * s)}px "Barlow Semi Condensed", system-ui, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(String(n), bx, by + 0.5 * s);
    if (boxes) boxes.push([x - 20 * s, y - 25 * s, 40 * s, 29 * s]);
  }
  /* [perf] finished layers of the map kept between frames (see draw): the ground and the fog, each the canvas's size */
  const GC = { key: "", last: "", vkey: "", vlast: "", ground: null, veil: null, ox: 0, oy: 0, vox: 0, voy: 0, gv: 0, vv: 0 };   // gv / vv: rebuild counters (the GPU re-uploads a kept picture only when it changes)
  const GM = 128;   // device px of ground kept beyond each edge of the screen
  const ids = new WeakMap(); let idN = 0;
  const idOf = (o) => (!o ? 0 : ids.get(o) || (ids.set(o, ++idN), idN));
  function fit(C, name, w, h) {
    let c = C[name];
    if (!c) c = C[name] = document.createElement("canvas");
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    return c.getContext("2d");
  }
  /* copy a kept layer 1:1 over the whole canvas (whatever the current transform) */
  function blit(g, c) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0); g.restore(); }
  /* the kept ground, shifted by whole pixels, onto a cleared canvas */
  function slide(g, c, x, y, w, h) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.imageSmoothingEnabled = false; g.drawImage(c, x, y); g.restore(); }
  /* [mapcheck] one sharp layer of the ground (the tile pyramid, the inked detail): an error leaves the painting showing */
  const layerFails = { tiles: 0, detail: 0 };
  function layer(name, gx, k, ox, oy, f) {
    gx.save();
    try { f(); } catch (e) {
      if (typeof DIAG !== "undefined") DIAG.fail("map " + name, e);
      if (++layerFails[name] === 1) console.error(`[map] ${name} layer failed, the painting shows without it:`, e);
      if (layerFails[name] >= 3) { if (name === "tiles" && typeof MAPTILES !== "undefined") MAPTILES.enable(false); if (name === "detail") DETAIL_OFF = true; }
    }
    gx.restore(); gx.setTransform(k, 0, 0, k, ox, oy);
  }
  /* [mapcheck] if a whole frame fails, the map is still a map: the painting (or the drawn one) fitted the usual way, never
     a black frame. Logged once in Diagnostics ("map draw"); the next frame tries the full map again. */
  let drawFails = 0;
  function plain(canvas, v) {
    const dpr = Math.min(3, window.devicePixelRatio || 1), cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) { canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr); }
    const g = canvas.getContext("2d"); if (!g) return;
    const k = Math.max(canvas.width / W, canvas.height / H) * (v.zoom || 1), c = v.center || [0.5, 0.5];
    let ox = canvas.width / 2 - c[0] * W * k, oy = canvas.height / 2 - c[1] * H * k;
    ox = W * k <= canvas.width ? (canvas.width - W * k) / 2 : Math.min(0, Math.max(canvas.width - W * k, ox));
    oy = H * k <= canvas.height ? (canvas.height - H * k) / 2 : Math.min(0, Math.max(canvas.height - H * k, oy));
    v.transform = { k: k / dpr, ox: ox / dpr, oy: oy / dpr };
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#1d3440"; g.fillRect(0, 0, canvas.width, canvas.height);
    g.setTransform(k, 0, 0, k, ox, oy); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
    const img = (typeof PAINTEDMAP !== "undefined" && PAINTEDMAP.image(1)) || (base = base || drawBase());
    g.drawImage(img, 0, 0, W, H);
    const me = Array.isArray(v.player) ? v.player : null;   // where you are: a plain gold dot
    if (me && me[0] != null) { g.fillStyle = "#e2bb64"; g.strokeStyle = "#000"; g.lineWidth = 2 / k * dpr; g.beginPath(); g.arc(me[0] * W, me[1] * H, 5 / k * dpr, 0, 7); g.fill(); g.stroke(); }
  }
  function safeDraw(canvas, v) {
    try { const r = draw(canvas, v); drawFails = 0; return r; } catch (e) {
      if (typeof DIAG !== "undefined") DIAG.fail("map draw", e);
      if (!drawFails++) console.error("[map] drawing the map failed, a plain map is shown:", e);
      try { plain(canvas, v); } catch (e2) { if (typeof DIAG !== "undefined") DIAG.fail("map plain", e2); }
      if (typeof GLMAP !== "undefined") try { GLMAP.hide(); } catch (e3) { /* nothing over it */ }
    }
  }
  function draw(canvas, v) {
    // Solstheim has its own painted map (solart.js); its places sit SOL_OY map-heights below Skyrim's
    // [nc-regions] the new campaign's map layers (the Deepvault, the Far-North) paint the same way (nc_regionart.js)
    const SV = v.region === "solstheim" && typeof SOLART !== "undefined" ? SOLART : v.region && v.region !== "skyrim" && typeof NCART !== "undefined" ? NCART.art(v.region) : null;
    const OY = SV ? (WORLD.LAYERS && WORLD.LAYERS[v.region]) || WORLD.SOL_OY : 0, OYH = OY * H, LAYER = SV ? v.region : "skyrim";
    // a hand-painted map (paintedmap.js, ASSETS "map-world") replaces the procedural ground; while it is still loading
    // the procedural one is not built at all (saves memory and start-up time on phones)
    const PM = !SV && typeof PAINTEDMAP !== "undefined" ? PAINTEDMAP : null, painted = PM ? PM.image(v.zoom) : null;
    if (painted && base) base = null;   // drop the procedural picture once the painting is in
    const bimg = SV ? SV.base() : painted || (PM && PM.pending() ? null : (base = base || drawBase()));
    // the canvas holds one pixel per device pixel (phones up to 3×), so lines and words are as sharp as the screen
    // [perfmap] at most 2 device pixels per CSS pixel (1.6 with Battery saver): a 3x phone otherwise fills 2.25x as many
    // pixels every picture for a difference hard to see on a map
    const dpr = Math.min(typeof PERFMODE !== "undefined" ? PERFMODE.dprCap(3) : 3, window.devicePixelRatio || 1);
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) { canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr); }
    const g0 = canvas.getContext("2d");
    let g = g0;   // [glmap] on a GPU frame the middle layers go on #mapgl2 and only the places on this canvas
    const k = Math.max(canvas.width / W, canvas.height / H) * v.zoom;
    let ox = canvas.width / 2 - v.center[0] * W * k, oy = canvas.height / 2 - (v.center[1] - OY) * H * k;
    // zoomed out past the edges: the map sits in the middle (on a matching surround, below)
    ox = W * k <= canvas.width ? (canvas.width - W * k) / 2 : Math.min(0, Math.max(canvas.width - W * k, ox));
    oy = H * k <= canvas.height ? (canvas.height - H * k) / 2 : Math.min(0, Math.max(canvas.height - H * k, oy));
    v.transform = { k: k / dpr, ox: ox / dpr, oy: (oy - OYH * k) / dpr };   // screen <-> world (Solstheim's y included)
    // UI: icons and words a little bigger on big monitors (never smaller than on a phone)
    const UI = Math.max(1, Math.min(1.3, Math.min(cw, ch) / 860));
    const s = dpr / k * UI;               // 1 CSS px in map units (x UI): keeps icons and labels the same size at any zoom
    const Pcss = k / dpr;                 // CSS px per map unit
    // the painting is never shown bigger than PAINT_MAX x its own pixels (it would turn soft): past PAINT_FADE it fades
    // into the close-up ink chart (inkmap.js), a wash of its own colours with crisp hand-inked detail on top
    // with the tile pyramid (maptiles.js) the painting has 8000 px across: it stays the map at every zoom, with a fine
    // painted grain past its own pixels, and the ink chart is only the fallback for builds without the tiles
    const MT = painted && typeof MAPTILES !== "undefined" && !MAPTILES.off ? MAPTILES : null;
    const IK = painted && !MT && typeof INKMAP !== "undefined" ? INKMAP : null;
    const pscale = painted ? (W * Pcss) / (MT ? MT.LEVELS[MT.TOP][0] : painted.naturalWidth) : 0;
    const pa = !painted ? 1 : !IK ? 1 : Math.max(0, Math.min(1, (PAINT_MAX - pscale) / (PAINT_MAX - PAINT_FADE)));
    // [mapsharp] detail-on-zoom: once even the top tiles are blown up past their own pixels (on this screen's device
    // pixels), crisp hand-inked detail is laid on the painting, fading in (inkmap.js drawDetail)
    const DK = MT && typeof INKMAP !== "undefined" && INKMAP.drawDetail && !DETAIL_OFF ? INKMAP : null;
    const da = DK ? Math.max(0, Math.min(1, (pscale * dpr - DETAIL_FROM) / (DETAIL_FULL - DETAIL_FROM))) * DETAIL_MAX : 0;
    stats.detail = +da.toFixed(2);
    // how far into the close-up we are (0 at the painting's own size ... 1 well into the ink chart): the sky's light shafts,
    // cloud shadows, mist and town glows tone down with it so the chart stays clear (lightfx.js, mapart.js)
    v.close = painted ? Math.max(0, Math.min(1, (pscale - PAINT_FADE) / 1.6)) : Math.max(0, Math.min(1, (v.zoom - 1.6) / 2.4));
    stats.close = +v.close.toFixed(2);
    stats.paintScale = pa > 0 ? pscale : 0; stats.paintAlpha = painted ? pa : 0; stats.ink = IK ? 1 - pa : 0; stats.roads = ROAD_STYLE; stats.dpr = dpr;
    const season = SV ? null : v.season ?? (typeof WEVENTS !== "undefined" ? WEVENTS.season() : null), roadsOn = !!painted && PM.roads();
    /* the ground: the painting (or the ink chart), its sharp tiles, roads, compass and frame, the season's colours */
    const ground = (gx, cw2, ch2, ox2, oy2) => {
      gx.setTransform(1, 0, 0, 1, 0, 0); gx.clearRect(0, 0, cw2, ch2);
      if (ox2 > 0 || oy2 > 0 || ox2 + W * k < cw2 || oy2 + H * k < ch2) surround(gx, cw2, ch2, ox2, oy2, W * k, H * k, dpr);
      gx.setTransform(k, 0, 0, k, ox2, oy2);
      gx.imageSmoothingEnabled = true; gx.imageSmoothingQuality = "high";
      if (IK && pa < 1) { gx.save(); gx.setTransform(1, 0, 0, 1, 0, 0); IK.draw(gx, painted, k, ox2, oy2, cw2, ch2, dpr, 1); gx.restore(); }
      if (bimg && pa > 0) { gx.globalAlpha = pa; gx.drawImage(bimg, 0, 0, W, H); gx.globalAlpha = 1; }   // the painting is stretched over the world bounds: world (x, y) -> (x*W, y*H)
      // [mapcheck] the sharp layers can never blank the map: a layer that throws is skipped (the painting under it stays),
      // logged in Diagnostics, and after 3 failures switched off for this session
      if (MT) layer("tiles", gx, k, ox2, oy2, () => { const over = MT.draw(gx, k, ox2, oy2, cw2, ch2); const ts = MT.stats(); stats.tiles = ts.tiles; stats.tileLevel = ts.level; stats.grain = ts.grain; stats.tileOver = +over.toFixed(2); });   // sharp tiles over the base painting (same world -> screen mapping)
      if (DK && da > 0) layer("detail", gx, k, ox2, oy2, () => { gx.save(); gx.setTransform(1, 0, 0, 1, 0, 0); DK.drawDetail(gx, painted, k, ox2, oy2, cw2, ch2, dpr, da); gx.restore(); });
      else if (!bimg) { gx.fillStyle = "#26404c"; gx.fillRect(0, 0, W, H); }
      if (painted) { if (roadsOn) paintRoads(gx, s / UI); paintChrome(gx, s / UI); }   // roads (Settings -> Graphics), compass, frame (the names come after the places)
      const sl = seasonLayer(season); if (sl) gx.drawImage(sl, 0, 0, W, H);   // winter snow, autumn colours, spring green
    };
    /* [perf] the ground only changes when the view moves (pan, zoom, a resize), a tile arrives or the season turns, yet
       it was most of each frame's work (several full-screen scaled pictures). Once the zoom has held still for a frame it
       is kept as one finished picture, GM px bigger than the screen on every side, and copied in 1:1: walking or a slow pan
       just slides it along (it is redrawn when the view has moved more than GM px). While tiles or the ink chart are still
       loading, and while you zoom, it is drawn fresh every frame */
    const cw0 = canvas.width, ch0 = canvas.height;
    const gkey = [cw0, ch0, k, pa, idOf(bimg), idOf(painted), roadsOn, season, UI, dpr, MT ? MT.version() : -1, ROAD_STYLE, da > 0 ? DK.stats().detail : -1].join("|");
    const steady = (!MT || MT.settled()) && !(IK && pa < 1 && IK.pending()) && !(da > 0 && DK.pending()) && !(PM && PM.pending());
    const near = Math.abs(ox - GC.ox) <= GM && Math.abs(oy - GC.oy) <= GM;
    /* [glmap] the map on the GPU (glmap.js): the kept ground and fog become textures on a WebGL canvas under this one.
       Only a settled view: while you zoom or tiles load, and on Solstheim, the PC map's weather or with lighting off,
       the frame is drawn the classic way */
    const fxOn = !SV && typeof MAPFX !== "undefined" && MAPFX.on(), lightOn = typeof LIGHTFX !== "undefined" && LIGHTFX.on();
    const gpuWant = steady && !SV && !fxOn && lightOn && typeof GLMAP !== "undefined" && GLMAP.use();
    const gpu = gpuWant ? GLMAP.begin(canvas, cw0, ch0) : null;
    if (gpu && !gpu.ok) { stats.gl = 0; }
    let GPU = gpu && gpu.ok ? gpu : null;
    if (!GPU && typeof GLMAP !== "undefined") GLMAP.hide();
    stats.gl = GPU ? 1 : 0; stats.t = v.t; stats.tf = v.transform;
    let gground = null;
    if (GPU) {
      if (!(gkey === GC.key && near)) { ground(fit(GC, "ground", cw0 + 2 * GM, ch0 + 2 * GM), cw0 + 2 * GM, ch0 + 2 * GM, ox + GM, oy + GM); GC.key = gkey; GC.ox = ox; GC.oy = oy; GC.gv++; }
      gground = { c: GC.ground, ver: GC.gv, x: Math.round(ox - GC.ox - GM), y: Math.round(oy - GC.oy - GM) };
      g0.setTransform(1, 0, 0, 1, 0, 0); g0.clearRect(0, 0, cw0, ch0);
      g = GPU.b2;
    } else if (steady && gkey === GC.key && near) slide(g, GC.ground, Math.round(ox - GC.ox - GM), Math.round(oy - GC.oy - GM), cw0, ch0);
    else if (steady && gkey === GC.last) {
      ground(fit(GC, "ground", cw0 + 2 * GM, ch0 + 2 * GM), cw0 + 2 * GM, ch0 + 2 * GM, ox + GM, oy + GM);
      GC.key = gkey; GC.ox = ox; GC.oy = oy; GC.gv++; slide(g, GC.ground, -GM, -GM, cw0, ch0);
    } else { ground(g, cw0, ch0, ox, oy); GC.key = ""; }
    GC.last = gkey; stats.groundKept = GC.key === gkey ? 1 : 0;
    g.setTransform(k, 0, 0, k, ox, oy);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
    const MA = typeof MAPART !== "undefined" ? MAPART : null;
    const viewBox = [-ox / k, -oy / k, (canvas.width - ox) / k, (canvas.height - oy) / k];
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();   // clouds, mist and light stay on the map itself
    const rec = GPU ? GLMAP.recorder() : null;   // [glmap] the ambience is recorded and drawn by the GPU, under the fog
    const dark = SV ? SV.ambient(g, v, s, W, H, viewBox) : MA ? MA.ambient(rec || g, v, s, W, H, viewBox) : 0;   // water glints, cloud shadows, birds (under the fog)   // water glints, cloud shadows, birds (under the fog)
    const seen = [...v.explored, ...v.discovered.map((n) => WORLD.places[n])].filter((p) => p && WORLD.regionOf(p) === LAYER);
    const VI = typeof VISION !== "undefined" && v.cones?.length ? VISION : null;
    const fogImg = fogFor(OY ? seen.map((p) => [p[0], p[1] - OY]) : seen, SV ? (LAYER === "solstheim" ? "sol" : LAYER) : "");
    const veilImg = VI ? VI.veil(fogImg, fogKey, v.cones, W, H, OYH) : fogImg;   // your cone of sight cuts through the fog (vision.js)
    const rulers = v.rulers?.length && !SV ? v.rulers : null;
    const veil = (gx) => {
      gx.drawImage(veilImg, 0, 0, W, H);
      if (rulers) { gx.globalAlpha = 0.26; for (const r of rulers) gx.drawImage(tintFor(r.hold, r.color), 0, 0, W, H); gx.globalAlpha = 1; }   // holds ruled by a clan
    };
    // [perf] the fog and the clans' colours: kept as one picture too, GM px bigger than the screen on every side like the
    // ground, so a pan or a walk slides it by whole pixels (the same shift as the ground under it) instead of scaling the
    // whole fog picture up again every frame with high-quality smoothing
    const vkey = `${gkey}|${fogKey}|${VI ? VI.veilKey : ""}|${rulers ? rulers.map((r) => r.hold + r.color).join() : ""}`;
    const vnear = Math.abs(ox - GC.vox) <= GM && Math.abs(oy - GC.voy) <= GM;
    const over = (c, x, y) => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(c, x, y); g.restore(); };
    let gveil = null;
    if (GPU && vkey !== GC.vlast && !(vkey === GC.vkey && vnear)) {
      /* the fog changes every frame (your cone of sight sweeping as you walk): the classic path draws it straight from
         the fog picture without keeping it, and so does this frame, on the map canvas (a full-screen texture upload per
         frame would cost more than it saves) */
      g.restore(); GLMAP.hide(); GPU = null; g = g0; stats.gl = 0;
      slide(g, GC.ground, gground.x, gground.y, cw0, ch0);
      g.setTransform(k, 0, 0, k, ox, oy); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
      g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
      if (MA) MA.ambient(g, v, s, W, H, viewBox);
    }
    if (GPU) {
      if (!(vkey === GC.vkey && vnear)) {
        const vw = cw0 + 2 * GM, vh = ch0 + 2 * GM, vg = fit(GC, "veil", vw, vh);
        vg.setTransform(1, 0, 0, 1, 0, 0); vg.clearRect(0, 0, vw, vh); vg.setTransform(k, 0, 0, k, ox + GM, oy + GM); vg.imageSmoothingEnabled = true; vg.imageSmoothingQuality = "high";
        veil(vg); GC.vkey = vkey; GC.vox = ox; GC.voy = oy; GC.vv++;
      }
      gveil = { c: GC.veil, ver: GC.vv, x: Math.round(ox - GC.vox - GM), y: Math.round(oy - GC.voy - GM) };
    } else if (steady && vkey === GC.vkey && vnear) over(GC.veil, Math.round(ox - GC.vox - GM), Math.round(oy - GC.voy - GM));
    else if (steady && vkey === GC.vlast) {
      const vw = cw0 + 2 * GM, vh = ch0 + 2 * GM, vg = fit(GC, "veil", vw, vh);
      vg.setTransform(1, 0, 0, 1, 0, 0); vg.clearRect(0, 0, vw, vh); vg.setTransform(k, 0, 0, k, ox + GM, oy + GM); vg.imageSmoothingEnabled = true; vg.imageSmoothingQuality = "high";
      veil(vg); GC.vkey = vkey; GC.vox = ox; GC.voy = oy; GC.vv++; over(GC.veil, -GM, -GM);
    } else { veil(g); GC.vkey = ""; }
    GC.vlast = vkey;
    const FX = fxOn ? MAPFX : null;
    if (FX) FX.draw(g, v, dpr / k, W, H, [-ox / k, -oy / k, (canvas.width - ox) / k, (canvas.height - oy) / k]);   // PC map: each hold's weather, chimney smoke (mapfx.js)
    g.restore();   // (the clip to the map)
    if (OY) g.setTransform(k, 0, 0, k, ox, oy - OYH * k);   // from here on: world coordinates
    const [px, py] = P(v.player);
    /* [mapread] who gets room first when words and markers crowd: 1 your party (your name and figure, party members),
       2 the objective (the quest marker, where you're heading), 3 cities then towns, 4 the rest (crisis signs, then
       camps, pins, patrols, wagons...). Each tier's boxes go in first, so later tiers move aside or wait for a closer zoom. */
    const boxes = [], dockBoxes = [];
    // the cards docked over the map (event, raid, caravan: mapdock.js) and the party / quest panels: no names under them
    stats.dockBlocks = 0;
    if (typeof MAPDOCK !== "undefined" && g.getTransform && canvas.getBoundingClientRect) try {
      const cr = canvas.getBoundingClientRect(), inv = g.getTransform().invertSelf(), kx = canvas.width / (cr.width || 1), ky = canvas.height / (cr.height || 1);
      for (const r of MAPDOCK.rects()) {
        const a = inv.transformPoint({ x: (r.left - cr.left) * kx, y: (r.top - cr.top) * ky }), b = inv.transformPoint({ x: (r.right - cr.left) * kx, y: (r.bottom - cr.top) * ky });
        const db = [Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y)]; boxes.push(db); dockBoxes.push(db); stats.dockBlocks++;
      }
    } catch { /* no layout to ask: draw names as before */ }
    // tier 1: your own name and figure, so nothing covers them
    const HF = typeof MAPHERO !== "undefined" && MAPHERO.ok() ? MAPHERO : null;   // heroes as little figures (maphero.js)
    // [partytrain] a party travelling together walks in a line: the leader in front, the rest behind along the road
    // they came by, each a readable distance apart; in a town they stand in a row right of its icon (partytrain.js)
    const meId = v.me || "me", train = typeof PARTYTRAIN !== "undefined" && v.party && v.others?.some((o) => o.party) ? (() => {
      const walkers = [{ id: meId, pos: [px, py], atPlace: !!v.atPlace, moving: !!v.moving }, ...v.others.filter((o) => o.party && o.id && o.pos).map((o) => ({ id: o.id, pos: P(o.pos), atPlace: !!o.atPlace, moving: !!o.moving, trail: o.trail }))];
      const lead = walkers.find((w) => w.id === v.party.leader) || walkers[0];
      const behind = (lead.id === meId ? [...(v.trail || [])] : [...(lead.trail || [])]).map(P).reverse();
      return PARTYTRAIN.place(walkers, { party: v.party, me: meId, behind, gap: (v.horse || v.others.some((o) => o.party && o.horse) ? 54 : 40) * s, tall: 1.35, near: Math.max(8, 40 * s), first: 18 * s });
    })() : new Map();
    stats.train = train.size;
    // [maprider] a long line (5+): simpler figures, and only your name and the leader's over it
    const crowded = train.size > 4, leaderId = v.party?.leader;
    for (const o of v.others || []) { const t = train.get(o.id); if (t) { o.drawX = t[0] / W; o.drawY = t[1] / H; } }   // spell glows (fxart.js) find them there too
    const mySpot = train.get(meId), trainAt = new Map([...train.keys()].map((id, i) => [id, i]));
    // where a name goes in the line: a line running across the map has every other name under the feet; a line
    // running up or down the map has the names beside the figures (over the head they'd sit on the one in front)
    const trainIds = [...train.keys()], nameMode = (id) => {
      const i = trainAt.get(id); if (!HF || i == null) return null;
      const a = train.get(id), b = train.get(trainIds[i ? i - 1 : 1]);
      return b && Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]) ? "side" : i % 2 ? "below" : "above";
    };
    const nameBelow = (id) => nameMode(id) === "below";
    // standing in a town, heroes step aside so the town's own icon stays in sight: you to its right, others to its left
    const hx = mySpot ? mySpot[0] : HF && v.atPlace && !v.moving ? px + 18 * s : px, hy = mySpot ? mySpot[1] : py, townSlot = {};
    stats.meAt = [hx / W, hy / H];   // where your own figure is drawn (tests)
    const myTop = hy - (v.horse ? 46 : 39) * s - 7 * s, myMode = nameMode(meId), myNameY = myMode === "below" ? hy + 14 * s : myMode === "side" ? hy - 22 * s : myTop;
    g.font = FONT(14 * s, 700, ""); { const w = g.measureText(v.name).width; boxes.push(HF ? [myMode === "side" ? hx + 13 * s : hx - w / 2, myNameY - 9 * s, w, 18 * s] : [hx + 12 * s, hy - 13 * s - 9 * s, w, 18 * s]); if (HF) boxes.push([hx - 12 * s, myTop + 9 * s, 24 * s, hy - myTop - 9 * s]); }   // and your figure, so names never sit on it
    // ... and your party members: room for their figure and name (given back just before their names are placed)
    const partyRes = [];
    for (const o of v.others || []) if (o.party && o.pos) { const [ox2, oy2] = train.get(o.id) || P(o.pos), b = [ox2 - 36 * s, oy2 - 44 * s, 100 * s, (nameBelow(o.id) ? 66 : 48) * s]; partyRes.push(b); boxes.push(b); }
    // tier 2: the objective (the quest's gold diamond; the name of where you're heading is added where it's drawn)
    if (v.quest) { const [qx, qy] = P(v.quest); boxes.push([qx - 13 * s, qy - 13 * s, 26 * s, 26 * s]); }
    stats.tiers = { party: 1 + partyRes.length, objective: v.quest ? 1 : 0 };
    if (v.sight || v.sneakRing) {   // fog of war: how far you see other heroes; sneaking: how close they must come to see you (sneakmode.js)
      g.save();
      if (v.sight) { g.setLineDash([5 * s, 7 * s]); g.strokeStyle = "rgba(230,220,190,.3)"; g.lineWidth = 1.3 * s; g.beginPath(); g.arc(px, py, v.sight, 0, 7); g.stroke(); }
      if (v.sneakRing) { g.setLineDash([]); g.fillStyle = "rgba(70,50,110,.18)"; g.strokeStyle = "rgba(190,165,255,.6)"; g.lineWidth = 1.6 * s; g.beginPath(); g.arc(px, py, v.sneakRing, 0, 7); g.fill(); g.stroke(); }
      g.restore();
    }
    if (VI) for (let i = v.cones.length - 1; i >= 0; i--) VI.edges(g, v.cones[i].c, s, v.cones[i].faint, v.t);   // party members' cones under yours
    // which way you're heading: from how your marker moved (a tiny arrow points that way while you travel)
    { const l = heading.last, d = l ? Math.hypot(px - l[0], py - l[1]) : 99; if (d > 60) heading.a = null; else if (d > 0.3) heading.a = Math.atan2(py - l[1], px - l[0]); if (d > 0.3) heading.last = [px, py];
      if (heading.a == null && v.moving && v.dest?.pos) { const [dx, dy] = P(v.dest.pos); if (Math.hypot(dx - px, dy - py) > 1) heading.a = Math.atan2(dy - py, dx - px); } }   // just set off: point at where you're going
    const bob = MA && v.moving && !v.reduceMotion ? Math.abs(Math.sin(v.t * 7)) * 2.2 * s : 0;
    if (v.trail?.length > 1) {
      g.strokeStyle = "rgba(170,40,28,.9)"; g.lineWidth = 3.2 * s; g.lineCap = "round"; g.lineJoin = "round";
      g.beginPath(); v.trail.forEach((p, i) => { const [x, y] = P(p); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.lineTo(px, py); g.stroke();
    }
    if (v.nc && !SV && typeof NCART !== "undefined") NCART.drawMap(g, P, s, v);   // [nc-regions] the Ashfold's grey and the found valley of Vaalheim
    if (v.route?.length) {
      const MO = typeof MOTION !== "undefined" ? MOTION : null, rt = MO ? MO.routeT(v.dest ? `${v.dest.name}|${v.dest.pos}` : null) : 1;   // a new route draws itself out from you
      const rpts = rt < 1 ? MO.cutPath([[px, py], ...v.route.map(P)], rt) : [[px, py], ...v.route.map(P)];
      if (MA) MA.footprints(g, rpts, s, v.reduceMotion ? 0 : v.t);
      else {
        g.setLineDash([7 * s, 7 * s]); g.lineDashOffset = v.reduceMotion ? 0 : -((v.t * 14 * s) % (14 * s));
        g.strokeStyle = "rgba(255,240,205,.95)"; g.lineWidth = 2.6 * s;
        g.beginPath(); g.moveTo(px, py); rpts.slice(1).forEach((p) => g.lineTo(...p)); g.stroke(); g.setLineDash([]);
      }
      if (rt < 1) g.globalAlpha = rt;
      const [bx, by] = P(v.route[v.route.length - 1]);
      g.strokeStyle = "#fff0cd"; g.lineWidth = 2.4 * s; g.beginPath(); g.arc(bx, by, 9 * s, 0, 7); g.stroke();
      if (v.dest && !v.discovered.includes(v.dest.name)) { const dt = v.dest.roam ? " " + v.dest.name : PN(v.dest.name) + " ?"; g.font = FONT(15 * s, 700, ""); boxes.push([bx + 11 * s, by - 10 * s, g.measureText(dt).width + 4 * s, 20 * s]); label(g, dt, bx + 13 * s, by, s, 15, "#ffeac0", 700, false, "left"); }
      boxes.push([bx - 11 * s, by - 11 * s, 22 * s, 22 * s]);
      g.globalAlpha = 1;
    }
    if (v.qol?.route) { const e = P(v.qol.route.to || v.qol.route.pts[v.qol.route.pts.length - 1]); boxes.push([e[0] - 15 * s, e[1] - 15 * s, 30 * s, 30 * s]); }   // [qolmod] the end of the way you asked for: no names on it
    stats.qolRoute = 0;
    if (v.qol?.route && typeof MAPQOL !== "undefined") { MAPQOL.drawRoute(g, v.qol.route, P, s, v.t, v.reduceMotion); stats.qolRoute = v.qol.route.pts.length; }   // under the places' markers
    if (v.spot) {   // a tapped spot for free roam
      const [sx2, sy2] = P(v.spot);
      g.strokeStyle = "#ffeac0"; g.lineWidth = 2.4 * s; g.beginPath(); g.arc(sx2, sy2, 8 * s, 0, 7); g.stroke();
      g.beginPath(); g.moveTo(sx2 - 12 * s, sy2); g.lineTo(sx2 - 4 * s, sy2); g.moveTo(sx2 + 4 * s, sy2); g.lineTo(sx2 + 12 * s, sy2); g.moveTo(sx2, sy2 - 12 * s); g.lineTo(sx2, sy2 - 4 * s); g.moveTo(sx2, sy2 + 4 * s); g.lineTo(sx2, sy2 + 12 * s); g.stroke();
    }
    // places: icons when discovered; labels by zoom level, skipping any that would overlap
    const RANK = { city: 0, town: 1, landmark: 2, farm: 4 };
    const shownAll = v.discovered.filter((n) => WORLD.places[n] && WORLD.regionOf(WORLD.places[n]) === LAYER).map((n) => [n, ...WORLD.places[n]]).sort((a, b) => (a[0] === v.selected ? -1 : b[0] === v.selected ? 1 : (RANK[a[3]] ?? 3) - (RANK[b[3]] ?? 3)));
    // [qolmod] the map key's Show toggles (mapqol.js): hidden kinds of places get no marker or name (their town lights stay)
    const shown = v.qol ? shownAll.filter(([n, , , kind]) => n === v.selected || v.qol.keep(n, kind)) : shownAll;
    stats.qolHidden = shownAll.length - shown.length;
    // zoomed out, the many small spots shrink so cities and towns stay easy to see
    const small = v.zoom < 1.5 && shown.length > 60 ? 0.72 : 1;
    // light and atmosphere over the painted ground, under the markers (lightfx.js; Settings → Graphics → Lighting)
    let lit = false;
    const lout = GPU ? {} : null;   // [glmap] the light layers come back as buffers for the compositor
    if (lightOn) { g.save(); g.beginPath(); g.rect(0, OYH, W, H); g.clip(); lit = LIGHTFX.map(g, canvas, v, { s, W, H, shown: shownAll, view: viewBox, dpr, sol: !!SV, close: v.close, out: lout }); g.restore(); }
    if (GPU) {
      const clip = [ox, oy, W * k, H * k];
      GLMAP.frame({ ground: gground, veil: gveil, clip, k, ox, oy, rec });
      GLMAP.light(lout, clip, dpr);
      g0.setTransform(g.getTransform()); g0.imageSmoothingEnabled = true; g0.imageSmoothingQuality = "high"; g0.font = g.font;
      g = g0;   // the places, names and heroes: on the map canvas, over everything
    }
    if (gpuWant || (typeof GLR !== "undefined" && steady && !SV && !fxOn && lightOn && GLR.on())) GLR.tick("map", GPU ? "gpu" : "cpu", performance.now());   // the Auto race (glrender.js): frame to frame time, each way
    if (MA) {
      if (OY) { g.save(); g.translate(0, OYH); MA.night(g, v, s, W, H, dark, shownAll.map(([n, x, y, kd]) => [n, x, y - OY, kd])); g.restore(); }
      else if (!lit) MA.night(g, v, s, W, H, dark, shownAll);
      const pulseSel = v.reduceMotion ? 0.5 : (Math.sin(v.t * 4) + 1) / 2;
      for (const [n, x, y, kind] of shown) {
        const f = kind === "city" || kind === "town" || v.selected === n ? 1 : small, m = MA.marker(n, kind), w = m.w * s * f, h = m.h * s * f;
        if (v.selected === n) {
          g.drawImage(MA.glowSprite("rgba(160,215,245,.9)"), x * W - 26 * s, y * H - 26 * s, 52 * s, 52 * s);
          g.strokeStyle = `rgba(159,208,240,${0.6 + 0.4 * pulseSel})`; g.lineWidth = 2.6 * s; g.beginPath(); g.arc(x * W, y * H, (17 + 3 * pulseSel) * s, 0, 7); g.stroke();
        }
        g.drawImage(m.c, x * W - w / 2, y * H - h * 0.62, w, h);
      }
    } else for (const [n, x, y, kind] of shown) icon(g, kind, x * W, y * H, s * (kind === "city" || kind === "town" || v.selected === n ? 1 : small), v.selected === n);
    // tier 3 (cities, then towns) and the places of tier 4: cities and towns that would sit on a higher tier try a line
    // lower, then above their icon; smaller places are simply left out until you zoom in
    stats.placeNamesMoved = 0;
    for (const [n, x, y, kind] of shown) {
      if (!(v.zoom >= KIND_MIN_ZOOM[kind] || v.selected === n)) continue;
      const size = kind === "city" ? 16 : 14, italic = ["dungeon", "fort", "camp", "lair", "stone", "shrine"].includes(kind);
      g.font = FONT(size * s, kind === "city" ? 700 : 600, italic ? "italic" : "");
      const nm = PN(n), w = g.measureText(nm).width, bx = x * W - w / 2 - 2 * s, bw = w + 4 * s, bh = size * s * 1.2, dy0 = (MA ? (kind === "city" ? 20 : 16) : 17) * s;
      const tries = n === v.selected || !(kind === "city" || kind === "town") ? [dy0] : [dy0, dy0 + bh, -dy0 - 6 * s];
      const free = (dy) => { const by = y * H + dy - 11 * s; return !boxes.some(([X, Y, Wd, Hd]) => bx < X + Wd && bx + bw > X && by < Y + Hd && by + bh > Y); };
      const dy = n === v.selected ? dy0 : tries.find(free);
      if (dy === undefined) continue;
      if (dy !== dy0) stats.placeNamesMoved++;
      boxes.push([bx, y * H + dy - 11 * s, bw, bh]);
      label(g, nm, x * W, y * H + dy, s, size, "#fbf3dc", kind === "city" ? 700 : 600, italic);
    }
    /* [smallpolish] event labels (great events and what they leave behind, festivals) find a free spot too: clear of
       your party, the objective, town names and icons. They go in before the hold names, so a hold name steps aside
       instead of sitting under "Rebuilding 97%". must: falls back to the first try when nothing is free */
    const evIcons = shown.map(([, x, y]) => [x * W - 8 * s, y * H - 11 * s, 16 * s, 18 * s]);
    function evSpot(text, font, px, tries, must) {
      g.font = font; const w = g.measureText(text).width, h = px * 1.3, pad = 2 * s;
      const box = ([lx, ly, al]) => [(al === "left" ? lx : al === "right" ? lx - w : lx - w / 2) - pad, ly - h / 2 - pad, w + 2 * pad, h + 2 * pad];
      const clear = (b) => ![...boxes, ...evIcons].some(([X, Y, Wd, Hd]) => b[0] < X + Wd && b[0] + b[2] > X && b[1] < Y + Hd && b[1] + b[3] > Y);
      let pick = tries.find((t) => clear(box(t)));
      if (!pick && !must) { stats.evLabelsSkipped = (stats.evLabelsSkipped || 0) + 1; return null; }
      pick = pick || tries[0];
      if (pick !== tries[0]) stats.evLabelsMoved = (stats.evLabelsMoved || 0) + 1;
      boxes.push(box(pick)); return { x: pick[0], y: pick[1], align: pick[2] || "center" };
    }
    stats.evLabelsMoved = 0; stats.evLabelsSkipped = 0;
    let gevPlan = null, tnPlan = null;
    if (typeof GREATEV !== "undefined" && GREATEV.plan) try { gevPlan = GREATEV.plan(g, P, s, v.t, evSpot); } catch { gevPlan = null; }
    if (typeof TOURNEYUI !== "undefined" && TOURNEYUI.plan) try { tnPlan = TOURNEYUI.plan(g, P, s, v.t, v.reduceMotion, evSpot); } catch { tnPlan = null; }
    // hold / province / sea names: faint, under nothing important (places, their names, icons, you)
    if (painted) {
      const keep = boxes.slice();
      for (const [, x, y] of shown) keep.push([x * W - 9 * s, y * H - 11 * s, 18 * s, 20 * s]);
      keep.push([px - 22 * s, py - 56 * s, 44 * s, 64 * s]);
      stats.regionNames = paintRegionNames(g, s, Pcss / UI, keep);
    }
    // cleared dungeons: a small timer badge until they open again
    if (v.cleared) for (const [n, x, y, kind] of shown) {
      const left = v.cleared[n]; if (!left || !(v.zoom >= KIND_MIN_ZOOM[kind] || v.selected === n)) continue;
      const gs = left * G.GAME_SPEED, dd = Math.floor(gs / 86400), h = Math.floor(gs / 3600), mm = Math.ceil(gs / 60);
      label(g, ` ${dd ? dd + "d" : h ? h + "h" : mm + "m"}`, x * W + 9 * s, y * H - 10 * s, s, 11, "#e8c98a", 700, false, "left");
    }
    if (v.selected && !v.discovered.includes(v.selected)) { const [x, y] = WORLD.places[v.selected]; g.strokeStyle = "#9fd0f0"; g.lineWidth = 2.6 * s; g.beginPath(); g.arc(x * W, y * H, 14 * s, 0, 7); g.stroke(); label(g, PN(v.selected), x * W, y * H + 20 * s, s, 14); }
    // from here on the places' icons count too, so a camp's or a patrol's name never sits on a farm's house
    for (const [, x, y] of shown) boxes.push([x * W - 8 * s, y * H - 11 * s, 16 * s, 18 * s]);
    // people and bags: try a few spots around each dot and take the first that doesn't cover another label
    const hit = (bx, by, bw, bh) => boxes.some(([X, Y, Wd, Hd]) => bx < X + Wd && bx + bw > X && by < Y + Hd && by + bh > Y);
    /* [qolmod] towns you've heard of but not seen (a dashed "?"), and the way you asked for, lit in gold (mapqol.js);
       their words find a free spot like everyone else's and are left out when there's none */
    if (v.qol && typeof MAPQOL !== "undefined") {
      const ql = (text, x, y, size, color, must) => smartLabel(text, x, y, size, color, must);
      const gh = v.qol.ghosts.filter((q) => (q.kind === "city" || v.zoom >= 1.3) && !hit(P(q.pos)[0] - 7 * s, P(q.pos)[1] - 7 * s, 14 * s, 14 * s));   // zoomed far out only the cities, so the map stays clean
      MAPQOL.drawGhosts(g, gh, P, s, v.zoom, ql); stats.qolGhosts = gh.length;
      for (const q of gh) { const [x, y] = P(q.pos); boxes.push([x - 9 * s, y - 9 * s, 18 * s, 18 * s]); }
      if (v.qol.route) MAPQOL.routeLabel(v.qol.route, P, s, ql);
    }
    // tier 4 begins with the crisis signs (crises.js): placed clear of everything above, drawn later over the wagons
    let crSigns = null;
    if (typeof CRISES !== "undefined" && CRISES.plan) try { crSigns = CRISES.plan(g, P, s, dockBoxes, boxes); } catch { crSigns = null; }
    /* must: a hero's name or a dropped bag always shows; anything else is left out when there's no free spot, and
       comes back once you zoom in and there's room */
    function smartLabel(text, x, y, size, color, must) {
      g.font = FONT(size * s, 700, "");
      const w = g.measureText(text).width, h = size * s * 1.25;
      const spots = [[x + 11 * s, y, "left"], [x - 11 * s, y, "right"], [x, y - 15 * s, "center"], [x, y + 16 * s, "center"],
        [x + 11 * s, y - h, "left"], [x + 11 * s, y + h, "left"], [x - 11 * s, y - h, "right"], [x - 11 * s, y + h, "right"]];
      const pad = 2 * s, box = ([lx, ly, al]) => [(al === "left" ? lx : al === "right" ? lx - w : lx - w / 2) - pad, ly - h / 2 - pad, w + 2 * pad, h + 2 * pad];
      let pick = spots.find((sp) => !hit(...box(sp)));
      if (!pick && must) { for (let k = 2; k < 8 && !pick; k++) { const sp = [x + 11 * s, y + k * h, "left"]; if (!hit(...box(sp))) pick = sp; } }
      if (!pick && !must) { stats.labelsSkipped = (stats.labelsSkipped || 0) + 1; return false; }
      pick = pick || spots[0];
      boxes.push(box(pick));
      label(g, text, pick[0], pick[1], s, size, color, 700, false, pick[2]);
    }
    // names that needn't sit anywhere exact (patrols, wagons): under their sprite, or a step or two lower, or left out
    // when crowded (must: always shown)
    function tidyLabel(g2, text, x, y, s2, size, color, weight = 700, italic = false, must = false) {
      g.font = FONT(size * s, weight, italic ? "italic" : "");
      const w = g.measureText(text).width + 4 * s, h = size * s * 1.25;
      let at = [0, 1, 2].map((k) => y + k * h).find((yy) => !hit(x - w / 2, yy - h / 2, w, h));
      if (at === undefined) { if (!must) { stats.labelsSkipped = (stats.labelsSkipped || 0) + 1; return; } at = y; }
      boxes.push([x - w / 2, at - h / 2, w, h]);
      label(g2, text, x, at, s2, size, color, weight, italic);
    }
    stats.labelsSkipped = 0;
    const otherHeads = [], otherTops = [];
    for (const o of v.others) {
      let [x, y] = train.get(o.id) || P(o.pos);
      if (HF && o.atPlace && !o.moving && !train.has(o.id)) { const key = Math.round(x) + "," + Math.round(y), n = (townSlot[key] = (townSlot[key] || 0) + 1) - 1; x -= (18 + n * 14) * s; }
      o.drawX = x / W; o.drawY = y / H;   // where the figure really stands (greet.js finds clicks on it)
      if (HF) { const r = HF.draw(g, x, y, s, { id: "o:" + (o.id || o.name), look: o.look || { r: o.race || "nord", id: o.name, eq: {}, gl: {} }, horse: o.horse || null, moving: !!o.moving, gallop: !!o.horse && !!o.moving, pace: o.pace, simple: crowded && train.has(o.id), t: v.t, reduce: v.reduceMotion, scale: 0.82, ring: o.party ? "#8fe08a" : "#6f9fe8" }); otherHeads.push(r.head); otherTops[v.others.indexOf(o)] = r.top; continue; }
      if (MA) MA.token(g, x, y, s, o.look || { r: o.race || "nord", id: o.name, eq: {}, gl: {} }, o.party ? "#8fe08a" : "#6f9fe8", 10);
      else { g.fillStyle = "#2f62a8"; g.strokeStyle = "#e6f0ff"; g.lineWidth = 2 * s; g.beginPath(); g.arc(x, y, 6.5 * s, 0, 7); g.fill(); g.stroke(); }
      if (o.side && typeof SIDES !== "undefined") SIDES.drawEmblem(g, o.side, x + 10 * s, y - 9 * s, 4.5 * s);   // sides.js: their side, even on a stranger
    }
    for (const b of v.bags) {
      const [x, y] = P(b.pos), R = 9 * s;
      g.fillStyle = "#7a1414"; g.strokeStyle = "#ffdcc8"; g.lineWidth = 2 * s; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.stroke();
      g.fillStyle = "#ffe6d2"; g.fillRect(x - 1.5 * s, y - 5 * s, 3 * s, 10 * s); g.fillRect(x - 5 * s, y - 1.5 * s, 10 * s, 3 * s);
    }
    // other heroes' names are drawn last (below), over town flags, banners and caravans
    const otherLabels = () => v.others.forEach((o, i) => {
      const y = (o.drawY ?? o.pos[1]) * H, x = (o.drawX ?? o.pos[0]) * W, color = o.stranger ? "#e8dcc0" : o.party && HF ? "#c8f0c0" : "#cde0ff";
      if (HF && crowded && train.has(o.id) && o.id !== leaderId) return;   // [maprider] a crowded line: names only for you and the leader
      if (HF && train.has(o.id) && otherTops[i] != null) {   // in the party's line: the name sits right over the head (or under the feet), on its own figure
        const md = nameMode(o.id), ly = md === "below" ? y + 12 * s : md === "side" ? y - 20 * s : otherTops[i] - 6 * s, lx = md === "side" ? x + 12 * s : x;
        g.font = FONT(13 * s, 700, ""); const w = g.measureText(o.name).width; boxes.push([md === "side" ? lx : x - w / 2, ly - 8 * s, w, 16 * s]);
        label(g, o.name, lx, ly, s, 13, color, 700, false, md === "side" ? "left" : "center"); return;
      }
      smartLabel(o.name, x, nameBelow(o.id) ? y + 12 * s : otherHeads[i] ?? y, 13, color, true);
    });
    for (const b of v.bags) { const [x, y] = P(b.pos); smartLabel(b.label, x, y, 13, "#ffc8b4", true); }
    if (v.foe && VI && !v.cones[0].faint) VI.foe(g, v.cones[0].c, s, v.foe, v.t, v.reduceMotion, (n, x, y) => smartLabel(n, x, y - 9 * s, 12, "#ffc0b0"));   // what blocks your road, ahead in your cone
    const perTown = {};
    for (const b of v.banners || []) {   // clan banners over members' houses
      const n = (perTown[b.town] = (perTown[b.town] || 0) + 1) - 1;
      const [tx, ty] = P(b.pos), x = tx - (22 + n * 18) * s, y = ty - 30 * s, w = 14 * s, h = 22 * s;
      g.strokeStyle = "#2a1d08"; g.lineWidth = 1.6 * s; g.beginPath(); g.moveTo(x, y - 2 * s); g.lineTo(x, y + h + 6 * s); g.stroke();
      g.fillStyle = b.colors[0]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h * 0.58); g.lineTo(x, y + h * 0.58); g.fill();
      g.fillStyle = b.colors[1]; g.beginPath(); g.moveTo(x, y + h * 0.58); g.lineTo(x + w, y + h * 0.58); g.lineTo(x + w, y + h); g.lineTo(x + w / 2, y + h * 0.8); g.lineTo(x, y + h); g.fill();
      g.strokeStyle = "#140e06"; g.lineWidth = 1.6 * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h); g.lineTo(x + w / 2, y + h * 0.8); g.lineTo(x, y + h); g.closePath(); g.stroke();
      g.beginPath(); g.moveTo(x, y + h * 0.58); g.lineTo(x + w, y + h * 0.58); g.stroke();
    }
    for (const r of v.routes || []) {   // where your party members are heading
      const [fx, fy] = P(r.from), path = r.path.slice(1);
      g.setLineDash([5 * s, 6 * s]); g.strokeStyle = "rgba(205,224,255,.85)"; g.lineWidth = 2.2 * s;
      g.beginPath(); g.moveTo(fx, fy); path.forEach((p) => g.lineTo(...P(p))); g.stroke(); g.setLineDash([]);
      const [ex, ey] = P(path[path.length - 1] || r.from); g.fillStyle = "#cde0ff"; g.strokeStyle = "#13243a"; g.lineWidth = 2 * s; g.beginPath(); g.arc(ex, ey, 4.5 * s, 0, 7); g.fill(); g.stroke();
    }
    if (v.herbRange) {   // how close you must be to gather (gather.js REACH_PX): a soft dashed ring while a ripe patch is near
      const [cx, cy] = P(v.herbRange.pos), [ex] = P([v.herbRange.pos[0] + v.herbRange.r, v.herbRange.pos[1]]), R = Math.abs(ex - cx);
      if (R > 6) { g.setLineDash([4 * s, 5 * s]); g.strokeStyle = "rgba(170,220,130,.75)"; g.lineWidth = 1.6 * s; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke(); g.setLineDash([]); g.fillStyle = "rgba(140,200,100,.07)"; g.fill(); }
    }
    if (v.zoom >= 1) for (const h of v.herbs || []) {   // plant patches you've spotted (gather.js): a painted plant per kind (harvest.js), or a leaf tinted by kind; faded when picked
      const [x, y] = P(h.pos), r = 5.4 * s * (v.zoom >= 1.3 ? 1 : 0.8), col = (typeof HARVEST !== "undefined" && HARVEST.KINDS[h.kind]?.color) || "#6fb04a";
      const pic = typeof ASSETS !== "undefined" && v.zoom >= 1.3 ? ASSETS.img("harvest-" + (h.kind === "clam" ? "egg" : h.kind || "flower")) : null;
      g.globalAlpha = h.ripe ? 1 : 0.5;
      g.fillStyle = "rgba(20,16,8,.55)"; g.beginPath(); g.arc(x, y, r * 1.55, 0, 7); g.fill();
      g.strokeStyle = h.ripe ? col : "#7d7a6e"; g.lineWidth = 1.4 * s; g.stroke();
      if (pic && h.kind !== "clam") g.drawImage(pic, x - r * 1.45, y - r * 1.5, r * 2.9, r * 2.9);
      else {
        g.fillStyle = h.ripe ? col : "#7d7a6e"; g.strokeStyle = "#16210c"; g.lineWidth = 1 * s;
        g.beginPath(); g.moveTo(x, y - r * 1.1); g.quadraticCurveTo(x + r, y - r * 0.15, x, y + r * 0.85); g.quadraticCurveTo(x - r, y - r * 0.15, x, y - r * 1.1); g.fill(); g.stroke();
        g.beginPath(); g.moveTo(x, y - r * 0.8); g.lineTo(x, y + r * 0.7); g.strokeStyle = "rgba(20,30,10,.7)"; g.lineWidth = 0.8 * s; g.stroke();
      }
      g.globalAlpha = 1;
      if (v.zoom >= 2.6) smartLabel(h.label, x, y - r * 1.7, 10, h.ripe ? "#d8f0c0" : "#c8c4b4");
    }
    if (v.zoom >= 1 && (v.gnodes || []).length) {   // [gather-simple] ore veins and deadwood (gather2.js): small painted rocks and logs; faded while they grow back; thinned out when zoomed far
      const drawn = [], thin = v.zoom < 1.6 ? 14 * s : 0, ORE = { ore_iron: "#b9764a", ore_corundum: "#c98a3a", ore_silver: "#dfe6ee", ore_gold: "#f0c84a", ore_moonstone: "#cfe3ff" };
      for (const n of v.gnodes) {
        const [x, y] = P(n.pos);
        if (thin && drawn.some(([a, b]) => Math.abs(a - x) < thin && Math.abs(b - y) < thin)) continue;
        drawn.push([x, y, n.id]);
        const r = 5.2 * s * (v.zoom >= 1.3 ? 1 : 0.8);
        g.globalAlpha = n.ripe ? 1 : 0.45;
        g.fillStyle = "rgba(20,16,8,.55)"; g.beginPath(); g.arc(x, y, r * 1.55, 0, 7); g.fill();
        g.strokeStyle = n.ripe ? (n.kind === "vein" ? "#c9b48a" : "#a8834e") : "#7d7a6e"; g.lineWidth = 1.4 * s; g.stroke();
        /* [artkeep] the game's painted ore / firewood pictures when they're loaded; the drawn rock and log otherwise */
        const pic = typeof ASSETS === "undefined" ? null : n.kind === "vein"
          ? (ASSETS.img("ore-" + String(n.item || "").replace(/^ore_/, "")) || (typeof ARTFALL !== "undefined" ? ARTFALL.img("gnode-vein") : null))
          : (typeof ARTFALL !== "undefined" ? ARTFALL.img("gnode-wood") : null);
        if (pic) {
          const d = r * 2.5, k = d / Math.max(pic.naturalWidth || d, pic.naturalHeight || d), pw = (pic.naturalWidth || d) * k, ph = (pic.naturalHeight || d) * k;
          if (!n.ripe) g.globalAlpha = 0.45;
          g.drawImage(pic, x - pw / 2, y - ph / 2, pw, ph);
        } else if (n.kind === "vein") {   // a lumpy grey rock with glints of its ore
          g.fillStyle = n.ripe ? "#7b7b78" : "#6a6862"; g.strokeStyle = "#1c1a16"; g.lineWidth = 1 * s;
          g.beginPath(); g.moveTo(x - r * 1.05, y + r * 0.6); g.lineTo(x - r * 0.8, y - r * 0.35); g.lineTo(x - r * 0.2, y - r * 0.85); g.lineTo(x + r * 0.55, y - r * 0.6); g.lineTo(x + r * 1.05, y + r * 0.1); g.lineTo(x + r * 0.8, y + r * 0.7); g.closePath(); g.fill(); g.stroke();
          g.fillStyle = n.ripe ? (ORE[n.item] || "#c98a3a") : "#8d8a80";
          for (const [ox, oy] of [[-0.35, -0.1], [0.25, -0.3], [0.45, 0.25], [-0.1, 0.35]]) { g.beginPath(); g.arc(x + ox * r, y + oy * r, r * 0.16, 0, 7); g.fill(); }
        } else {   // a fallen log with a cut end
          g.save(); g.translate(x, y); g.rotate(-0.35);
          g.fillStyle = n.ripe ? "#7a5232" : "#6a6157"; g.strokeStyle = "#1e140a"; g.lineWidth = 1 * s;
          g.beginPath(); g.rect(-r * 1.05, -r * 0.38, r * 1.8, r * 0.76); g.fill(); g.stroke();
          g.fillStyle = n.ripe ? "#d8b47a" : "#9a948a"; g.beginPath(); g.ellipse(r * 0.75, 0, r * 0.3, r * 0.4, 0, 0, 7); g.fill(); g.stroke();
          g.strokeStyle = "rgba(30,20,10,.6)"; g.beginPath(); g.moveTo(-r * 0.8, -r * 0.1); g.lineTo(r * 0.3, -r * 0.1); g.stroke();
          g.restore();
        }
        g.globalAlpha = 1;
        if (v.zoom >= 2.6) smartLabel(n.label, x, y - r * 1.7, 10, n.ripe ? "#efe2c0" : "#c8c4b4");
      }
      if (typeof GATHER2 !== "undefined") GATHER2.drawn = drawn;   // where they landed (canvas px), for screen tests
    }
    for (const m of v.tmaps || []) {   // treasure maps: a red X
      const [x, y] = P(m.pos), r = 7 * s;
      g.strokeStyle = "#1b1408"; g.lineWidth = 5 * s; g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke();
      g.strokeStyle = "#c9392b"; g.lineWidth = 3 * s; g.stroke();
      smartLabel(" " + m.label, x, y - r, 11, "#ffd6c8");
    }
    for (const m of v.rumours || []) {   // rumours you heard (rumours.js): an ember ring with a "?"; it might be true
      const [x, y] = P(m.pos), r = 8 * s, pulse = v.reduceMotion ? 0.5 : (Math.sin(v.t * 2 + x) + 1) / 2;
      if (MA) { const R = (26 + 8 * pulse) * s; g.globalAlpha = 0.45 + 0.3 * pulse; g.drawImage(MA.glowSprite("rgba(232,145,58,.9)"), x - R / 2, y - R / 2, R, R); g.globalAlpha = 1; }
      g.fillStyle = "#3a1d0c"; g.strokeStyle = "#e8913a"; g.lineWidth = 2.2 * s; g.beginPath(); g.arc(x, y - r * 1.2, r, 0, 7); g.fill(); g.stroke();
      g.fillStyle = "#ffd27a"; g.font = `bold ${Math.round(11 * s)}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("?", x, y - r * 1.2 + 0.5 * s);
      if (v.zoom >= 1.6 || m.here) smartLabel(m.label, x, y - r * 2.3, 11, "#ffd9a8");
    }
    for (const p of v.pins || []) {   // your own pins
      const drop = typeof MOTION !== "undefined" ? MOTION.pinDrop(`${p.pos}|${p.label}`) : { dy: 0, sc: 1 };   // new pins drop in with a bounce
      const [x, y0] = P(p.pos), r = (p.on ? 9 : 7) * s * drop.sc, y = y0 + drop.dy * r * 1.6;
      g.fillStyle = p.on ? "#e2bb64" : "#d65a4a"; g.strokeStyle = "#1b1408"; g.lineWidth = 2 * s;
      g.beginPath(); g.moveTo(x, y); g.arc(x, y - r * 1.6, r, Math.PI * 0.8, Math.PI * 2.2); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = "#fff6df"; g.beginPath(); g.arc(x, y - r * 1.6, r * 0.38, 0, 7); g.fill();
      smartLabel(p.label, x, y - r * 1.6, 12, p.on ? "#f0d79a" : "#ffd6c8", true);
    }
    if (v.hall) {   // the shared Hall of the North: a banner on a pole
      const [hx, hy] = P(v.hall.pos), u = s;
      g.strokeStyle = "#2a1d08"; g.lineWidth = 3 * u; g.beginPath(); g.moveTo(hx, hy + 9 * u); g.lineTo(hx, hy - 12 * u); g.stroke();
      g.fillStyle = "#8c2b22"; g.strokeStyle = "#e2bb64"; g.lineWidth = 1.5 * u;
      g.beginPath(); g.moveTo(hx, hy - 12 * u); g.lineTo(hx + 12 * u, hy - 12 * u); g.lineTo(hx + 12 * u, hy - 1 * u); g.lineTo(hx + 6 * u, hy - 4 * u); g.lineTo(hx, hy - 1 * u); g.closePath(); g.fill(); g.stroke();
      smartLabel(v.hall.label, hx, hy, 12, "#f0d79a");
    }
    if (v.quest) {   // the current quest's destination: a gold diamond
      const [qx, qy] = P(v.quest), r = 10 * s;
      if (MA) { const qp = v.reduceMotion ? 0.5 : (Math.sin(v.t * 2.6) + 1) / 2, R = (34 + 14 * qp) * s; g.globalAlpha = 0.55 + 0.35 * qp; g.drawImage(MA.glowSprite("rgba(240,200,90,.95)"), qx - R / 2, qy - R / 2, R, R); g.globalAlpha = 1; }
      g.fillStyle = "rgba(226,187,100,.9)"; g.strokeStyle = "#2a1d08"; g.lineWidth = 2 * s;
      g.beginPath(); g.moveTo(qx, qy - r); g.lineTo(qx + r * 0.75, qy); g.lineTo(qx, qy + r); g.lineTo(qx - r * 0.75, qy); g.closePath(); g.fill(); g.stroke();
    }
    if (v.mask && typeof PRIESTS !== "undefined") {   // the next dragon priest's ruin: a small mask
      const [mx, my] = P(v.mask);
      if (MA) { const R = 30 * s; g.globalAlpha = 0.5; g.drawImage(MA.glowSprite("rgba(200,160,90,.9)"), mx - R / 2, my - R / 2, R, R); g.globalAlpha = 1; }
      PRIESTS.drawMask(g, mx, my - 2 * s, 0.75 * s, "morokei");
    }
    // weather over everything, in screen space
    if (v.weather && v.weather !== "clear" && !(FX && FX.regional())) {   // (the PC map draws each hold's own weather instead)
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
      const cw2 = canvas.width, ch2 = canvas.height, tt = v.reduceMotion ? 0 : v.t;
      if (v.weather === "ashstorm") {   // Solstheim: ash blowing across the map
        g.fillStyle = "rgba(92,78,66,.28)"; g.fillRect(0, 0, cw2, ch2);
        g.strokeStyle = "rgba(60,52,46,.45)"; g.lineWidth = 1.4 * dpr; g.beginPath();
        for (let i = 0; i < 120; i++) { const x = ((i * 131.7 + tt * 180) % (cw2 + 40)) - 20, y = ((i * 71.3 + Math.sin(i + tt * 0.7) * 18 + tt * 22) % ch2); g.moveTo(x, y); g.lineTo(x + 12 * dpr, y + 3 * dpr); }
        g.stroke();
      }
      if (["cloudy", "fog", "storm", "blizzard"].includes(v.weather)) { g.fillStyle = v.weather === "fog" ? "rgba(210,215,220,.22)" : v.weather === "blizzard" ? "rgba(235,240,250,.2)" : "rgba(40,45,55,.18)"; g.fillRect(0, 0, cw2, ch2); }
      if (["rain", "storm"].includes(v.weather)) {
        g.strokeStyle = "rgba(190,210,235,.35)"; g.lineWidth = 1.2 * dpr; g.beginPath();
        for (let i = 0; i < 90; i++) { const x = ((i * 137.5 + tt * 60) % cw2), y = ((i * 89.3 + tt * 520) % ch2); g.moveTo(x, y); g.lineTo(x - 4 * dpr, y + 14 * dpr); }
        g.stroke();
        if (v.weather === "storm" && !v.reduceMotion && Math.sin(tt * 0.9) > 0.995) { g.fillStyle = "rgba(255,255,255,.25)"; g.fillRect(0, 0, cw2, ch2); }
      }
      if (["snow", "blizzard"].includes(v.weather) && typeof SNOWFX === "undefined") {   // old flat snow, only if snowfx.js is missing
        g.fillStyle = "rgba(255,255,255,.75)"; const n = v.weather === "blizzard" ? 160 : 70, drift = v.weather === "blizzard" ? 140 : 40;
        for (let i = 0; i < n; i++) { const x = ((i * 97.1 + tt * drift + Math.sin(i + tt) * 10) % cw2 + cw2) % cw2, y = ((i * 53.7 + tt * 45) % ch2); g.beginPath(); g.arc(x, y, (1 + (i % 3) * 0.6) * dpr, 0, 7); g.fill(); }
      }
      g.restore();
    }
    // [snowfx] realistic snow seen from above (snowfx.js); eases in and out with the weather, so call it every frame
    if (typeof SNOWFX !== "undefined" && !(FX && FX.regional()) && !v.snowOverlay) {   // [perfmap] ui.js may paint the snow on its own layer over the map
      const lite = typeof MOTION !== "undefined" && MOTION.lite && MOTION.lite();
      try { SNOWFX.draw(g, canvas.width / dpr, canvas.height / dpr, dpr, { weather: v.weather, reduce: v.reduceMotion, lite }); } catch (e) { /* the map never breaks for snow */ }
    }
    if (typeof MOTION !== "undefined") { MOTION.trackDiscoveries(v.discovered); MOTION.fogLift(g, s, W, H); }   // fog wipes off new places
    if (MA) { MA.trackDiscoveries(v.discovered); MA.drawBursts(g, s, W, H, v.reduceMotion); }
    // [mapread] zoomed out, patrols and wagons standing close together become one cluster pin with a count
    const CL = clusterMovers(v, P, s);
    stats.clusters = CL.pins.length;
    // caravans rolling between the holds, and your cart behind your horse
    if (v.caravans && typeof CARAVANS !== "undefined") for (const c of v.caravans) {
      const sp = CARAVANS.sprite(c.khajiit, true); if (!sp) continue;
      if (!c.visible) continue;   // only where you've been: no wagons drawn into the fog
      if (CL.skip.has(c)) continue;   // in a cluster pin
      const [cx, cy] = P(c.pos), bob2 = c.moving && !v.reduceMotion ? Math.sin(v.t * 6 + cx) * 0.8 * s : 0;
      if (c.near) { const pu = v.reduceMotion ? 0.5 : (Math.sin(v.t * 4) + 1) / 2; g.strokeStyle = `rgba(255,224,138,${0.45 + 0.4 * pu})`; g.lineWidth = 2.2 * s; g.beginPath(); g.arc(cx, cy - 10 * s, (20 + 4 * pu) * s, 0, 7); g.stroke(); }   // close enough to hail: tap the wagons (caravanroad.js)
      if ((c.hover || c.open) && !c.near) { g.fillStyle = "rgba(255,236,180,.16)"; g.strokeStyle = "rgba(255,236,180,.85)"; g.lineWidth = 1.6 * s; g.beginPath(); g.arc(cx, cy - 10 * s, 22 * s, 0, 7); g.fill(); g.stroke(); }   // under the mouse / its card is open (wagons.js)
      g.drawImage(sp, cx - 21 * s, cy - 25 * s + bob2, 42 * s, 30 * s);
      if (c.trouble) { const bx = cx + 15 * s, by = cy - 26 * s; g.fillStyle = c.trouble === "attacked" ? "#b8322a" : "#c98a2a"; g.strokeStyle = "#1a1206"; g.lineWidth = 1.4 * s; g.beginPath(); g.arc(bx, by, 6.5 * s, 0, 7); g.fill(); g.stroke(); g.fillStyle = "#fff6dc"; g.font = `800 ${Math.round(9 * s)}px system-ui, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("!", bx, by + 0.5 * s); }   // broken down or under attack (wagons.js)
      if (v.zoom >= 1.5 || c.near || c.hover) tidyLabel(g, c.near ? `${LX(c.label)} · ${LX("tap to meet")}` : LX(c.label), cx, cy + 12 * s, s, 11, c.mine || c.near || c.hover ? "#ffe6a0" : "#f3e7c4", 700, true, !!(c.near || c.mine || c.hover));
    }
    if (v.guards && typeof GUARDS !== "undefined") GUARDS.drawMap(g, CL.skip.size ? v.guards.filter((q) => !CL.skip.has(q)) : v.guards, P, s, v.t, v.reduceMotion, v.zoom, tidyLabel);   // hold guards on patrol (guards.js)
    for (const pin of CL.pins) drawCluster(g, pin, s, boxes);
    const UL = (id) => typeof UNLOCKS === "undefined" || UNLOCKS.openNow(id);   // unlocks.js: world events and bosses show from their level
    if (v.raid && typeof RAIDART !== "undefined" && UL("worldevents")) RAIDART.mapRaid(g, v.raid, P, s, v.t, v.reduceMotion);   // a dragon over a town (raidart.js)
    if (typeof WORLDEV !== "undefined" && UL("worldevents")) WORLDEV.drawMap(g, P, s, v.t, v.reduceMotion);   // gates, dragon flights, the Khajiit market (worldevents.js)
    if (typeof GATES !== "undefined") GATES.drawMap(g, P, s, v.t, v.reduceMotion);
    if (typeof NCREM !== "undefined") NCREM.drawMap(g, P, s, v.t, v.reduceMotion);
    if (typeof NCFAC2 !== "undefined") NCFAC2.drawMap(g, P, s, v.t, v.reduceMotion);   // faction tokens: secret places (Loupe), gates (Brand) (nc_fac_extra.js; new campaign, hidden)   // white patches + Remembering marks (new campaign, hidden)   // demon gates and their corruption (nc_gates.js; new campaign, hidden)
    if (typeof GREATEV !== "undefined" && UL("worldbosses")) GREATEV.drawMap(g, P, s, v.t, v.reduceMotion, gevPlan);
    if (typeof CRISES !== "undefined" && UL("worldevents")) CRISES.drawMap(g, P, s, v.t, v.reduceMotion, dockBoxes, crSigns);   // a hold in crisis: sign and stage pips by its capital, kept clear of the docked cards (crises.js)
    if (typeof HUNTMOD !== "undefined" && !SV && !(v.qol && v.qol.off.gather)) HUNTMOD.drawMap(g, P, s, v.t, v.reduceMotion);   // fresh tracks near you, leading off along the trail (huntmod.js)
    if (typeof LEGHUNT !== "undefined" && !SV && UL("legendary")) LEGHUNT.drawMap(g, P, s, null, v.t, v.reduceMotion);   // legendary hunts: rough search areas, never exact (leghunt.js)   // dragon assaults, rifts, sieges, fairs and what they leave behind (greatevents.js)
    if (typeof TOURNEYUI !== "undefined" && UL("worldevents")) TOURNEYUI.drawMap(g, P, s, v.t, v.reduceMotion, tnPlan);   // a festival banner over the host town (tourneyui.js)
    if (v.cart && typeof CARAVANS !== "undefined") { const sp = CARAVANS.sprite(false, false); if (sp) { const back = HF && MAPHERO.flipped("me") ? 16 : -50; g.drawImage(sp, hx + back * s, hy - 16 * s, 34 * s, 24 * s); } }
    if (v.fx && typeof FXART !== "undefined") FXART.mapUnder(g, v.fx, P, s, hx, hy, v.t, v.reduceMotion, v);   // spells and shouts around you (fxart.js)
    const pulse = v.reduceMotion ? 0.5 : (Math.sin(v.t * 3) + 1) / 2;
    if (!HF) { g.fillStyle = `rgba(110,200,255,${0.18 + 0.12 * pulse})`; g.beginPath(); g.arc(hx, hy, (15 + 6 * pulse) * s, 0, 7); g.fill(); }
    const arrow = (cx, cy, rr) => {   // the direction arrow, just outside your marker, pointing the way you're going
      if (!v.moving || heading.a == null) return;
      const a = heading.a, z = 7 * s;
      g.save(); g.translate(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); g.rotate(a);
      g.fillStyle = "#ffe08a"; g.strokeStyle = "#1a1206"; g.lineWidth = 2.2 * s; g.lineJoin = "round";
      g.beginPath(); g.moveTo(z, 0); g.lineTo(-z * 0.75, -z * 0.85); g.lineTo(-z * 0.3, 0); g.lineTo(-z * 0.75, z * 0.85); g.closePath(); g.stroke(); g.fill();
      g.restore();
    };
    for (const b of partyRes) { const i = boxes.indexOf(b); if (i >= 0) boxes.splice(i, 1); }   // party members' names take their reserved room
    otherLabels();
    if (HF) {   // you: walking, standing, or in the saddle, facing the way you travel
      const r = HF.draw(g, hx, hy, s, { id: "me", look: v.look, horse: v.horse, led: v.led || null, moving: v.moving, gallop: !!v.gallop, pace: v.pace, t: v.t, reduce: v.reduceMotion, heading: v.moving ? heading.a : null, ring: "#6ec8ff" });
      if (v.fx && typeof FXART !== "undefined") FXART.mapOver(g, v.fx, P, s, hx, r.head, v.t, v.reduceMotion);
      label(g, v.name, myMode === "side" ? hx + 13 * s : hx, myMode === "below" || myMode === "side" ? myNameY : Math.min(myTop, r.top - 7 * s), s, 14, "#d8f0ff", 700, false, myMode === "side" ? "left" : "center");
      arrow(hx, hy - 2 * s, (v.horse ? 30 : 20) * s);
      return;
    }
    if (MA) {
      const lift = v.horse ? 15 * s : 0;
      if (v.horse && typeof HORSEART !== "undefined" && HORSEART.ok(v.horse, v.moving ? "gallop" : "stand")) { g.save(); g.translate(hx, hy + 23 * s - bob * 0.5); g.scale(s, s); HORSEART.ride(g, v.horse, v.moving ? "gallop" : "stand", 27); g.restore(); }   // [OURS] the painted horse (horseart.js)
      else if (v.horse) g.drawImage(MA.horse(v.horse), hx - 27 * s, hy - 12 * s - bob * 0.5, 54 * s, 35 * s);   // the horse under you, then you in the saddle
      MA.token(g, hx + (v.horse ? 3 * s : 0), hy - lift - bob, s, v.look, "#8fd3ff", v.horse ? 11 : 13);
      if (v.side && typeof SIDES !== "undefined") SIDES.drawEmblem(g, v.side, hx + (v.horse ? 3 * s : 0) + 12 * s, hy - lift - bob - 11 * s, 5 * s);   // your side (sides.js)
      if (v.fx && typeof FXART !== "undefined") FXART.mapOver(g, v.fx, P, s, hx + (v.horse ? 3 * s : 0), hy - lift - bob, v.t, v.reduceMotion);
      label(g, v.name, hx + 16 * s, hy - 16 * s - lift, s, 14, "#d8f0ff", 700, false, "left");
      arrow(hx + (v.horse ? 3 * s : 0), hy - lift - bob, (v.horse ? 18 : 21) * s);
      return;
    }
    if (v.horse) {   // riding: a horseshoe in your horse's coat colour around your marker
      g.lineCap = "round"; g.strokeStyle = "#0b2233"; g.lineWidth = 5.5 * s; g.beginPath(); g.arc(hx, hy, 11.5 * s, 0.72 * Math.PI, 2.28 * Math.PI); g.stroke();
      g.strokeStyle = v.horse; g.lineWidth = 3.2 * s; g.beginPath(); g.arc(hx, hy, 11.5 * s, 0.72 * Math.PI, 2.28 * Math.PI); g.stroke(); g.lineCap = "butt";
    }
    g.fillStyle = "#8fd3ff"; g.strokeStyle = "#0b2233"; g.lineWidth = 2.4 * s; g.beginPath(); g.arc(hx, hy, 7.5 * s, 0, 7); g.fill(); g.stroke();
    label(g, v.name, hx + 12 * s, hy - 13 * s, s, 14, "#d8f0ff", 700, false, "left");
    arrow(hx, hy, 15 * s);
  }

  /* screen point → nearest place you know (within a finger's reach) */
  function placeAt(v, sx, sy, known) {
    const { k, ox, oy } = v.transform;
    const mx = (sx - ox) / k, my = (sy - oy) / k;
    let best = null, bd = 26 / k;
    for (const [n, [x, y]] of Object.entries(WORLD.places)) {
      if (!known(n)) continue;
      const d = Math.hypot(x * W - mx, y * H - my);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }
  const ready = () => { if (typeof PAINTEDMAP !== "undefined" && (PAINTEDMAP.pending() || PAINTEDMAP.image(1))) return; base = base || drawBase(); };
  /* [blackmap2] the phone dropped the GPU's canvas memory (contextlost): every cached picture came back blank, so paint
     them again on the next frame */
  function lost() {
    base = null; fog = null; fogKey = ""; lmask = null; surroundTex = null;
    for (const k of Object.keys(tintCache)) delete tintCache[k];
    for (const k of Object.keys(seasonCache)) delete seasonCache[k];
    try { if (typeof INKMAP !== "undefined") INKMAP.reset(); if (typeof MAPTILES !== "undefined") MAPTILES.reset(); } catch (e) { /* redrawn anyway */ }
  }
  return { draw: safeDraw, lost, placeAt, kindIcon, ready, clusterMovers, exploredHolds, CLUSTER_ZOOM, LABEL_HALO, EXPLORED_CLEAR, W, H, base: () => (base = base || drawBase()), paintBase: drawBase, paintRoads, paintTop, stats: () => ({ ...stats }), detail: (on) => { DETAIL_OFF = !on; }, PAINT_MAX, ROAD_STYLE };
})();
