/* chargen_scene.js: the painted place behind character creation (chargen.js), Baldur's Gate 3 style. [OURS]
   One full-screen canvas behind the whole creator. The scene follows the Origin you pick (chargen_origins.js): Helgen
   burning at dusk, a misty pine forest with a campfire, a fort gate with Legion or Stormcloak banners, the College of
   Winterhold under the aurora, Riften's canals at night, a snowy Dawnstar mine, a warm inn, the Temple of Kynareth.
   Hand-drawn like the rest of the game (ART.H ink shapes, SKY skies).
   Speed: the still parts are drawn once per scene and size into three layers (far, middle, near); each frame only slides
   those layers a little (parallax, follows the hero's turn) and draws the moving bits (fire glow, embers or snow, fog,
   light shafts, aurora). It runs at most 30 frames a second, stops when the screen is hidden or the canvas is gone,
   and draws one still frame when motion is off.
     CGSCENE.draw(canvas, kind, { t, par, banner, still }) → draws the scene into the canvas (sized to its box)
     CGSCENE.KINDS                                           → the scene names */
const CGSCENE = (() => {
  const KINDS = ["helgen", "forest", "fort", "college", "docks", "mine", "tavern", "temple"];
  const LH = 360, M = 40;
  let WF = 0;                              // the full width being built (the scene itself is laid out in the part you can see)                  // the scene is 360 units tall; layers get M units spare on each side for parallax
  const H = () => ART.H, INK = "#2a2018";
  const rnd = (seed) => ART.seeded(seed);
  const MOOD = {
    helgen: { tod: "dusk", season: "autumn", weather: "cloudy", hz: 0.6, parts: "ember", tint: "rgba(90,40,20,.18)" },
    forest: { tod: "dawn", season: "summer", weather: "clear", hz: 0.62, parts: "mote", fog: 1, tint: "rgba(40,60,50,.12)" },
    fort: { tod: "dusk", season: "winter", weather: "snow", hz: 0.62, parts: "snow", north: true, tint: "rgba(30,40,70,.14)" },
    college: { tod: "night", season: "winter", weather: "clear", hz: 0.6, parts: "snow", north: true, aurora: 1, tint: "rgba(20,40,80,.16)" },
    docks: { tod: "night", season: "autumn", weather: "cloudy", hz: 0.56, parts: "mote", fog: 1, tint: "rgba(30,30,50,.16)" },
    mine: { tod: "day", season: "winter", weather: "cloudy", hz: 0.64, parts: "snow", north: true, tint: "rgba(50,55,70,.1)" },
    tavern: { indoor: 1, parts: "ember", tint: "rgba(80,40,10,.14)" },
    temple: { tod: "dawn", season: "spring", weather: "clear", hz: 0.62, parts: "petal", shafts: 1, tint: "rgba(80,60,30,.08)" },
  };

  // ---------------------------------------------------------------- small drawing helpers (logical units)
  const rect = (g, x, y, w, h, fill, stroke = INK, lw = 1.2) => { g.fillStyle = fill; g.fillRect(x, y, w, h); if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.strokeRect(x, y, w, h); } };
  function stoneWall(g, x0, x1, top, bot, col, seed) {
    rect(g, x0, top, x1 - x0, bot - top, col);
    const r = rnd(seed); g.strokeStyle = "rgba(30,22,16,.35)"; g.lineWidth = 0.8;
    for (let y = top + 7; y < bot; y += 7) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); for (let x = x0 + r() * 12; x < x1; x += 11 + r() * 8) { g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x, y); g.stroke(); } }
    for (let x = x0; x < x1; x += 12) rect(g, x, top - 6, 7, 6, col);   // battlements
  }
  function tower(g, x, base, w, h, col, seed) {
    stoneWall(g, x - w / 2, x + w / 2, base - h, base, col, seed);
    g.fillStyle = "#1a1410"; g.fillRect(x - 3, base - h * 0.7, 6, 12); g.fillRect(x - 3, base - h * 0.4, 6, 12);
  }
  function house(g, x, base, w, h, wall, roof, lit) {
    rect(g, x, base - h, w, h, wall);
    H().poly(g, [[x - 5, base - h], [x + w / 2, base - h - h * 0.75], [x + w + 5, base - h]], roof, INK, 1.2);
    if (lit) { g.fillStyle = "#f0b45a"; g.fillRect(x + w * 0.25, base - h * 0.62, 6, 7); g.fillRect(x + w * 0.62, base - h * 0.62, 6, 7); }
  }
  function torch(g, x, y) { rect(g, x - 1.5, y, 3, 16, "#4a3322", INK, 0.8); rect(g, x - 3, y - 3, 6, 4, "#2e231a", INK, 0.8); }
  function banner(g, x, y, col) { g.fillStyle = "#3b2c1e"; g.fillRect(x - 1, y - 4, 2, 52); H().poly(g, [[x + 1, y], [x + 22, y], [x + 22, y + 40], [x + 11.5, y + 33], [x + 1, y + 40]], col, INK, 1); g.fillStyle = "rgba(230,210,160,.75)"; g.beginPath(); g.arc(x + 11.5, y + 15, 5, 0, 7); g.fill(); }
  function pine(g, x, base, s, col = "#2f4a2e") { H().poly(g, [[x - s * 0.5, base], [x, base - s * 1.7], [x + s * 0.5, base]], col, INK, 1); H().poly(g, [[x - s * 0.38, base - s * 0.55], [x, base - s * 2.1], [x + s * 0.38, base - s * 0.55]], col, INK, 1); g.fillStyle = "#4a3322"; g.fillRect(x - 1.5, base, 3, s * 0.2); }
  function ground(g, w, top, c0, c1) { const gr = g.createLinearGradient(0, top, 0, LH); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(0, top, w, LH - top); }
  function cart(g, x, y) {
    rect(g, x, y - 24, 80, 18, "#6a4628"); for (let i = 1; i < 4; i++) { g.strokeStyle = INK; g.beginPath(); g.moveTo(x + i * 20, y - 24); g.lineTo(x + i * 20, y - 6); g.stroke(); }
    rect(g, x - 4, y - 34, 4, 28, "#5a3c22"); rect(g, x + 80, y - 34, 4, 28, "#5a3c22");
    for (const wx of [x + 14, x + 66]) { H().circle(g, wx, y - 3, 10, "#4e3420", INK, 1.4); g.strokeStyle = INK; g.beginPath(); g.moveTo(wx - 10, y - 3); g.lineTo(wx + 10, y - 3); g.moveTo(wx, y - 13); g.lineTo(wx, y + 7); g.stroke(); }
    g.strokeStyle = "#4a3322"; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 84, y - 12); g.lineTo(x + 120, y - 4); g.stroke(); g.lineWidth = 1;
  }
  function barrel(g, x, y, s = 1) { rect(g, x - 9 * s, y - 22 * s, 18 * s, 22 * s, "#6a4628"); g.strokeStyle = "#2e231a"; g.lineWidth = 1.5; for (const k of [0.25, 0.75]) { g.beginPath(); g.moveTo(x - 9 * s, y - 22 * s * k); g.lineTo(x + 9 * s, y - 22 * s * k); g.stroke(); } g.lineWidth = 1; }
  function crates(g, x, y) { rect(g, x, y - 18, 22, 18, "#7a5232"); rect(g, x + 22, y - 14, 16, 14, "#6a4628"); rect(g, x + 6, y - 32, 16, 14, "#7a5232"); }
  function campfire(g, x, y) { for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; H().circle(g, x + Math.cos(a) * 12, y + Math.sin(a) * 3.5, 3.5, "#6f6a62", INK, 0.8); } g.strokeStyle = "#3b2416"; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 9, y + 1); g.lineTo(x + 9, y - 3); g.moveTo(x - 8, y - 3); g.lineTo(x + 9, y + 1); g.stroke(); g.lineWidth = 1; }

  // ---------------------------------------------------------------- the scenes: far / middle / near + lights
  /* each returns the lights (fires, lanterns: x, y, r, colour) in the layer's units (x already includes the margin) */
  const SCENES = {
    helgen(L, w) {
      const r = rnd("hg");
      L.far((g) => H().mountains(g, WF, LH * 0.6, 120, 61, "#4a3f48", true));
      L.mid((g) => {
        stoneWall(g, -10, WF + 10, LH * 0.47, LH * 0.66, "#6d6258", "hgw");
        tower(g, w * 0.7, LH * 0.66, 46, 150, "#776a5e", "hgt");
        H().poly(g, [[w * 0.7 - 30, LH * 0.66 - 150], [w * 0.7, LH * 0.66 - 196], [w * 0.7 + 30, LH * 0.66 - 150]], "#3b2c22", INK, 1.2);
        for (let i = 0; i < 5; i++) house(g, w * (0.08 + i * 0.12) + r() * 20, LH * 0.5, 40, 22, "#5e4a38", "#3a2a1c", false);
        g.fillStyle = "rgba(35,28,28,.55)"; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(w * 0.66 + i * 6, LH * 0.25 - i * 14, 14 + i * 5, 0, 7); g.fill(); }   // smoke from the tower
      });
      L.near((g) => { ground(g, WF, LH * 0.66, "#5a4a3a", "#231a12"); cart(g, M + 10, LH * 0.92); barrel(g, w - M - 30, LH * 0.93); barrel(g, w - M - 52, LH * 0.94, 0.8); g.fillStyle = "#3b2e22"; g.fillRect(w * 0.84, LH * 0.62, 8, 50); g.fillRect(w * 0.8, LH * 0.62, 48, 8); /* the headsman's block */ rect(g, w * 0.82, LH * 0.86, 26, 12, "#5a3c22"); });
      return [[w * 0.2, LH * 0.5, 70, "255,140,60"], [w * 0.46, LH * 0.5, 60, "255,130,50"], [w * 0.7, LH * 0.3, 50, "255,150,70"], [w * 0.62, LH * 0.48, 50, "255,120,40"]];
    },
    forest(L, w) {
      const r = rnd("fo");
      L.far((g) => { H().mountains(g, WF, LH * 0.6, 110, 62, "#55665e", true); for (let i = 0; i < 26; i++) pine(g, r() * w, LH * 0.62 + r() * 6, 14 + r() * 10, "#3c5a44"); });
      L.mid((g) => { for (let i = 0; i < 16; i++) pine(g, r() * w, LH * 0.7 + r() * 10, 24 + r() * 14, "#2f4a36"); });
      L.near((g) => { ground(g, WF, LH * 0.72, "#55663e", "#1e2614"); pine(g, M + 4, LH * 1.02, 70, "#24382a"); pine(g, w - M - 8, LH * 1.03, 80, "#203424"); campfire(g, w * 0.72, LH * 0.9); g.fillStyle = "#6a4628"; g.fillRect(w * 0.6, LH * 0.88, 30, 6); });
      return [[w * 0.72, LH * 0.86, 80, "255,150,60"]];
    },
    fort(L, w, o) {
      L.far((g) => H().mountains(g, WF, LH * 0.6, 130, 63, "#6c7684", true));
      L.mid((g) => {
        stoneWall(g, -10, WF + 10, LH * 0.4, LH * 0.7, "#7a7470", "ftw"); tower(g, w * 0.22, LH * 0.7, 50, 170, "#837c76", "ft1"); tower(g, w * 0.78, LH * 0.7, 50, 170, "#837c76", "ft2");
        rect(g, w * 0.5 - 28, LH * 0.48, 56, LH * 0.22, "#2a221c"); H().poly(g, [[w * 0.5 - 28, LH * 0.48], [w * 0.5, LH * 0.42], [w * 0.5 + 28, LH * 0.48]], "#2a221c", INK);   // the gate
        for (const bx of [w * 0.36, w * 0.6]) banner(g, bx, LH * 0.42, o.banner || "#8a2a24");
        torch(g, w * 0.5 - 40, LH * 0.52); torch(g, w * 0.5 + 40, LH * 0.52);
        g.fillStyle = "#eef2f5"; g.fillRect(-10, LH * 0.4 - 7, WF + 20, 3);
      });
      L.near((g) => { ground(g, WF, LH * 0.7, "#dfe5e9", "#8f9aa4"); g.fillStyle = "#9c8b72"; g.beginPath(); g.moveTo(w * 0.42, LH * 0.7); g.lineTo(w * 0.58, LH * 0.7); g.lineTo(w * 0.8, LH); g.lineTo(w * 0.2, LH); g.fill(); crates(g, w - M - 60, LH * 0.95); barrel(g, M + 20, LH * 0.95); });
      return [[w * 0.5 - 40, LH * 0.5, 40, "255,160,70"], [w * 0.5 + 40, LH * 0.5, 40, "255,160,70"]];
    },
    college(L, w) {
      L.far((g) => H().mountains(g, WF, LH * 0.66, 90, 64, "#2e3a50", true));
      L.mid((g) => {
        H().poly(g, [[w * 0.45, LH * 0.66], [w * 0.55, LH * 0.38], [w * 0.95, LH * 0.36], [w + 20, LH * 0.66]], "#3a4458", INK, 1.2);   // the cliff
        rect(g, w * 0.64, LH * 0.14, 34, LH * 0.24, "#58607a"); H().poly(g, [[w * 0.64 - 6, LH * 0.14], [w * 0.64 + 17, LH * 0.04], [w * 0.64 + 40, LH * 0.14]], "#2e3448", INK);
        rect(g, w * 0.78, LH * 0.2, 60, LH * 0.18, "#4e5670"); g.fillStyle = "#9fd0f0"; g.fillRect(w * 0.64 + 13, LH * 0.2, 8, 10); g.fillRect(w * 0.8, LH * 0.26, 6, 8); g.fillRect(w * 0.86, LH * 0.26, 6, 8);
        g.strokeStyle = "#8a90a6"; g.lineWidth = 2; g.beginPath(); g.moveTo(w * 0.3, LH * 0.5); g.quadraticCurveTo(w * 0.45, LH * 0.44, w * 0.56, LH * 0.38); g.stroke(); g.lineWidth = 1;   // the bridge
      });
      L.near((g) => { ground(g, WF, LH * 0.72, "#d8e0ea", "#6a7690"); H().poly(g, [[M - 20, LH], [M + 30, LH * 0.7], [M + 70, LH * 0.78], [M + 90, LH]], "#4a5266", INK); for (const x of [w * 0.66, w * 0.7]) { rect(g, x, LH * 0.84, 4, 26, "#4e5670"); } });
      return [[w * 0.64 + 17, LH * 0.23, 50, "140,200,255"], [w * 0.83, LH * 0.28, 40, "140,200,255"], [w * 0.68, LH * 0.84, 46, "150,190,255"]];
    },
    docks(L, w) {
      const r = rnd("dk");
      L.far((g) => { for (let i = 0; i < 9; i++) house(g, i * w / 8 - 20 + r() * 20, LH * 0.5, 50 + r() * 20, 40 + r() * 30, "#3c3128", "#2a221c", r() < 0.6); });
      L.mid((g) => { for (let i = 0; i < 5; i++) house(g, i * w / 4 - 10, LH * 0.62, 70, 54 + r() * 20, "#4e3e30", "#30261e", true); rect(g, -10, LH * 0.62, WF + 20, 6, "#5a4630"); for (let x = 0; x < WF; x += 30) rect(g, x, LH * 0.62, 4, 18, "#3b2c1e"); });
      L.near((g) => {
        const gr = g.createLinearGradient(0, LH * 0.66, 0, LH * 0.8); gr.addColorStop(0, "#1c2a36"); gr.addColorStop(1, "#2c4050"); g.fillStyle = gr; g.fillRect(0, LH * 0.66, WF, LH * 0.14);   // the canal
        g.strokeStyle = "rgba(240,180,90,.35)"; for (let i = 0; i < 14; i++) { const x = r() * w, y = LH * (0.68 + r() * 0.1); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10 + r() * 14, y); g.stroke(); }
        ground(g, WF, LH * 0.8, "#5a4630", "#1e1810"); for (let x = 0; x < WF; x += 18) { g.strokeStyle = "rgba(20,14,10,.6)"; g.beginPath(); g.moveTo(x, LH * 0.8); g.lineTo(x, LH); g.stroke(); }
        crates(g, M + 6, LH * 0.98); barrel(g, w - M - 30, LH * 0.98); rect(g, w * 0.82, LH * 0.6, 3, 60, "#3b2c1e"); torch(g, w * 0.82 + 1.5, LH * 0.6);
      });
      return [[w * 0.82 + 1.5, LH * 0.59, 46, "255,170,80"], [w * 0.3, LH * 0.5, 40, "255,170,80"], [w * 0.6, LH * 0.5, 40, "255,170,80"]];
    },
    mine(L, w) {
      L.far((g) => H().mountains(g, WF, LH * 0.62, 140, 65, "#7d8590", true));
      L.mid((g) => {
        H().poly(g, [[-10, LH * 0.7], [-10, LH * 0.2], [w * 0.3, LH * 0.24], [w * 0.6, LH * 0.4], [w * 0.62, LH * 0.7]], "#6b625a", INK, 1.2);   // the cliff
        rect(g, w * 0.26, LH * 0.46, 70, LH * 0.24, "#120e0a");   // the mine mouth
        rect(g, w * 0.26 - 6, LH * 0.44, 82, 8, "#6a4628"); rect(g, w * 0.26 - 6, LH * 0.44, 8, LH * 0.26, "#6a4628"); rect(g, w * 0.26 + 68, LH * 0.44, 8, LH * 0.26, "#6a4628");
        g.fillStyle = "#eef2f5"; H().poly(g, [[-10, LH * 0.22], [w * 0.3, LH * 0.25], [w * 0.2, LH * 0.29], [-10, LH * 0.27]], "#eef2f5", null);
        torch(g, w * 0.26 + 84, LH * 0.5);
      });
      L.near((g) => { ground(g, WF, LH * 0.7, "#e2e6ea", "#8c949c"); g.strokeStyle = "#4a3322"; g.lineWidth = 2; for (const k of [-6, 6]) { g.beginPath(); g.moveTo(w * 0.38 + k, LH * 0.7); g.lineTo(w * 0.3 + k * 4, LH); g.stroke(); } g.lineWidth = 1; rect(g, w * 0.66, LH * 0.84, 40, 22, "#4e3420"); g.fillStyle = "#3a3634"; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(w * 0.67 + i * 8, LH * 0.84, 6, 0, 7); g.fill(); } barrel(g, M + 14, LH * 0.96); });
      return [[w * 0.26 + 84, LH * 0.48, 46, "255,160,70"], [w * 0.3, LH * 0.6, 60, "255,120,40"]];
    },
    tavern(L, w) {
      L.far((g) => { const gr = g.createLinearGradient(0, 0, 0, LH); gr.addColorStop(0, "#2a1c12"); gr.addColorStop(1, "#4a3220"); g.fillStyle = gr; g.fillRect(0, 0, WF, LH); g.strokeStyle = "rgba(20,12,6,.6)"; for (let x = 0; x < WF; x += 22) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, LH); g.stroke(); } });
      L.mid((g) => {
        for (const x of [w * 0.12, w * 0.5, w * 0.88]) rect(g, x - 8, 0, 16, LH * 0.78, "#3b2616");
        rect(g, -10, LH * 0.08, WF + 20, 14, "#3b2616");
        rect(g, w * 0.62, LH * 0.38, 120, LH * 0.4, "#5a524a"); rect(g, w * 0.62 + 24, LH * 0.54, 72, LH * 0.24, "#1a120c");   // the hearth
        for (let i = 0; i < 6; i++) rect(g, w * 0.04 + i * 16, LH * 0.34, 10, 18, "#6a4628");   // a shelf of mugs
        rect(g, w * 0.02, LH * 0.52, 110, 6, "#4e3420");
        g.fillStyle = "#5a2a1c"; g.fillRect(w * 0.3, LH * 0.18, 36, 50); banner(g, w * 0.36, LH * 0.2, "#6a2a1c");
      });
      L.near((g) => { ground(g, WF, LH * 0.78, "#4a3220", "#1a100a"); rect(g, M + 4, LH * 0.84, 90, 8, "#6a4628"); rect(g, M + 10, LH * 0.84, 6, 40, "#4e3420"); rect(g, M + 80, LH * 0.84, 6, 40, "#4e3420"); barrel(g, w - M - 24, LH * 0.97); barrel(g, w - M - 48, LH * 0.98, 0.9); });
      return [[w * 0.62 + 60, LH * 0.68, 110, "255,140,50"], [M + 40, LH * 0.8, 30, "255,190,100"]];
    },
    temple(L, w) {
      L.far((g) => { H().mountains(g, WF, LH * 0.6, 100, 66, "#7a8470", true); const x = w * 0.5; g.fillStyle = "#4a3a28"; g.fillRect(x - 6, LH * 0.38, 12, LH * 0.24); g.fillStyle = "#7f9a5a"; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.beginPath(); g.arc(x + Math.cos(a) * 34, LH * 0.34 + Math.sin(a) * 18, 18, 0, 7); g.fill(); } g.fillStyle = "#f2c8d8"; for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2; g.beginPath(); g.arc(x + Math.cos(a) * 36, LH * 0.33 + Math.sin(a) * 18, 2.5, 0, 7); g.fill(); } });
      L.mid((g) => { for (const x of [w * 0.1, w * 0.26, w * 0.74, w * 0.9]) { rect(g, x - 9, LH * 0.22, 18, LH * 0.46, "#b3a68e"); rect(g, x - 13, LH * 0.2, 26, 8, "#a09078"); } rect(g, -10, LH * 0.14, WF + 20, 14, "#a09078"); });
      L.near((g) => { ground(g, WF, LH * 0.68, "#c8bca0", "#6a604e"); for (let y = LH * 0.72; y < LH; y += 12) { g.strokeStyle = "rgba(60,50,40,.3)"; g.beginPath(); g.moveTo(0, y); g.lineTo(WF, y); g.stroke(); } rect(g, w * 0.78, LH * 0.82, 40, 24, "#8a7c64"); H().circle(g, w * 0.78 + 20, LH * 0.8, 9, "#d6b25e", INK, 1); });
      return [[w * 0.78 + 20, LH * 0.78, 36, "255,210,120"]];
    },
  };

  // ---------------------------------------------------------------- placeholders (CLAUDE.md: code-drawn now, painted later)
  /* Each scene is code-drawn for now and listed in ARTTODO as "to replace". When the painted file arrives
     (cg-scene-<kind>.webp in game/, 2400×1350, the hero stands in the left half, keep the right 40% calm: the
     options panel covers it on a PC), remove its ARTTODO entry and it is drawn instead of the code-drawn layers
     (the fire glow, snow, embers and fog still move on top). */
  /* one line per scene, written out so tests/test_arttodo.js can list them */
  if (typeof ARTTODO !== "undefined") {
    ARTTODO.add("cg-scene-helgen", { size: "2400×1350", file: "cg-scene-helgen.webp", what: "Character creation backdrop: Helgen at dusk: stone wall and tower, burning roofs, smoke, the prisoner cart, embers", where: "chargen_scene.js (full screen behind character creation; the Origin picks it)" });
    ARTTODO.add("cg-scene-forest", { size: "2400×1350", file: "cg-scene-forest.webp", what: "Character creation backdrop: Misty pine forest at dawn in the Rift, a small campfire", where: "chargen_scene.js (full screen behind character creation; the Origin picks it)" });
    ARTTODO.add("cg-scene-fort", { size: "2400×1350", file: "cg-scene-fort.webp", what: "Character creation backdrop: A snowy fort gate at dusk with torches and banners (works for both Legion red and Stormcloak blue)", where: "chargen_scene.js (full screen behind character creation; the Origin picks it)" });
    ARTTODO.add("cg-scene-college", { size: "2400×1350", file: "cg-scene-college.webp", what: "Character creation backdrop: The College of Winterhold on its cliff at night under the aurora, snow", where: "chargen_scene.js (full screen behind character creation; the Origin picks it)" });
    ARTTODO.add("cg-scene-docks", { size: "2400×1350", file: "cg-scene-docks.webp", what: "Character creation backdrop: Riften's canals at night: wooden houses, lanterns, the dark canal", where: "chargen_scene.js (full screen behind character creation; the Origin picks it)" });
    ARTTODO.add("cg-scene-mine", { size: "2400×1350", file: "cg-scene-mine.webp", what: "Character creation backdrop: A snowy Dawnstar mine mouth with timber frame, rails and a lantern", where: "chargen_scene.js (full screen behind character creation; the Origin picks it)" });
    ARTTODO.add("cg-scene-tavern", { size: "2400×1350", file: "cg-scene-tavern.webp", what: "Character creation backdrop: Inside a warm Nord inn: hearth fire, beams, tables, barrels", where: "chargen_scene.js (full screen behind character creation; the Origin picks it)" });
    ARTTODO.add("cg-scene-temple", { size: "2400×1350", file: "cg-scene-temple.webp", what: "Character creation backdrop: The Temple of Kynareth in Whiterun at dawn: columns, the Gildergreen tree, light shafts", where: "chargen_scene.js (full screen behind character creation; the Origin picks it)" });
  }
  const imgs = {};
  /* the painted picture for a scene, once it exists and has loaded (null until then) */
  function painted(kind) {
    if (typeof Image === "undefined") return null;
    /* [artkeep] no own painting yet: a real one from the game that fits (Helgen raid, the fort, Winterhold…) */
    if (typeof ARTTODO === "undefined" || ARTTODO.has("cg-scene-" + kind)) {
      const pic = typeof ARTFALL !== "undefined" ? ARTFALL.img("cg-scene-" + kind) : null;
      if (pic) return pic;
      if (typeof ASSETS !== "undefined" && ASSETS.on && !painted.hooked) { painted.hooked = 1; ASSETS.on(() => { cache.key = ""; }); }
      return null;
    }
    let im = imgs[kind];
    if (!im) { im = imgs[kind] = new Image(); im.onload = () => { cache.key = ""; }; im.src = "cg-scene-" + kind + ".webp"; }
    return im.complete && im.naturalWidth ? im : null;
  }

  // ---------------------------------------------------------------- building the layers
  const cache = { key: "", layers: null, lights: [], u: 1, w: 0, last: 0 };
  function layer(W, Hh, u, fn) {
    const c = document.createElement("canvas"); c.width = W; c.height = Hh;
    const g = c.getContext("2d"); g.setTransform(u, 0, 0, u, 0, 0); g.lineJoin = "round";
    try { fn(g); } catch (e) { console.warn("chargen scene", e); }
    return c;
  }
  function build(kind, W, Hh, o) {
    const u = Hh / LH, wf = W / u + 2 * M, w = Math.max(240, (o.vis || 1) * W / u) + 2 * M, PW = Math.ceil(wf * u), mood = MOOD[kind] || MOOD.helgen;
    WF = wf;
    const fns = {}, L = { far: (f) => (fns.far = f), mid: (f) => (fns.mid = f), near: (f) => (fns.near = f) };
    const pic = painted(kind);
    let lights = (SCENES[kind] || SCENES.helgen)(L, w, o) || [];
    if (pic) {   // the painted backdrop replaces the code-drawn layers (cover, anchored left)
      lights = [];
      const k = Math.max(wf / pic.naturalWidth, LH / pic.naturalHeight);
      fns.far = (g) => g.drawImage(pic, 0, (LH - pic.naturalHeight * k) / 2, pic.naturalWidth * k, pic.naturalHeight * k);
      fns.mid = null; fns.near = null;
    }
    const sky = layer(PW, Hh, u, (g) => {
      if (mood.indoor || pic) return;
      SKY.backdrop(g, H(), wf, LH, SKY.make({ tod: mood.tod, season: mood.season, weather: mood.weather, north: mood.north }), { horizon: mood.hz, seed: "cg" + kind });
    });
    /* air between you and the far hills: each layer further back is washed with the sky's colour (depth, like a painting) */
    let haze = "#2a1c12";
    try { if (!mood.indoor) haze = SKY.skyColors(SKY.make({ tod: mood.tod, season: mood.season, weather: mood.weather, north: mood.north }))[1]; } catch { /* keep */ }
    const wash = (g, a) => { g.globalCompositeOperation = "source-atop"; g.globalAlpha = a; g.fillStyle = haze; g.fillRect(0, 0, wf, LH); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; };
    const far = layer(PW, Hh, u, (g) => { fns.far && fns.far(g); wash(g, 0.38); });
    const mid = layer(PW, Hh, u, (g) => { fns.mid && fns.mid(g); wash(g, 0.14); });
    const near = layer(PW, Hh, u, (g) => { fns.near && fns.near(g); if (mood.tint) { g.fillStyle = mood.tint; g.fillRect(0, 0, wf, LH); } });
    const r = rnd("pt" + kind), n = Math.round((mood.parts === "snow" ? 70 : mood.parts === "ember" ? 46 : 26) * (typeof PERFMODE !== "undefined" && PERFMODE.particles ? PERFMODE.particles() : 1));
    const parts = []; for (let i = 0; i < n; i++) parts.push({ x: r() * wf, y: r() * LH, v: 0.5 + r(), a: r() * 7, s: 0.6 + r() });
    return { key: "", layers: [sky, far, mid, near], lights, u, w: wf, PW, parts, mood };
  }

  // ---------------------------------------------------------------- one frame
  function draw(c, kind, o = {}) {
    if (!c || !c.isConnected) return false;
    const r = c.getBoundingClientRect(), dpr = Math.min(2, (typeof devicePixelRatio !== "undefined" && devicePixelRatio) || 1);
    const W = Math.max(1, Math.round(r.width * dpr)), Hh = Math.max(1, Math.round(r.height * dpr));
    if (c.width !== W || c.height !== Hh) { c.width = W; c.height = Hh; cache.key = ""; }
    return frame(c, W, Hh, kind, o, cache);
  }
  /* a small still picture of a scene for the Origin cards (data: URL, made once) */
  const thumbs = new Map();
  function thumb(kind, w = 168, h = 96, banner = "") {
    const key = [kind, w, h, banner].join("|");
    if (!thumbs.has(key)) {
      let url = "";
      try { const c = document.createElement("canvas"); c.width = w; c.height = h; frame(c, w, h, kind, { still: true, t: 2, banner, thumb: 1 }, { key: "" }); url = c.toDataURL("image/jpeg", 0.82); } catch (e) { console.warn("scene thumb", e); }
      thumbs.set(key, url);
    }
    return thumbs.get(key);
  }
  function frame(c, W, Hh, kind, o, cache) {
    const key = [kind, W, Hh, o.banner || "", (o.vis || 1).toFixed(2)].join("|");
    if (cache.key !== key) { Object.assign(cache, build(kind, W, Hh, o)); cache.key = key; cache.last = 0; }
    const t = o.t || 0, dt = cache.last ? Math.min(0.1, t - cache.last) : 0; cache.last = t;
    const g = c.getContext("2d"), u = cache.u, par = Math.max(-1, Math.min(1, o.par || 0)), mood = cache.mood;
    g.setTransform(1, 0, 0, 1, 0, 0);
    const K = [0.15, 0.35, 0.65, 1];   // how far each layer slides
    cache.layers.forEach((L, i) => g.drawImage(L, Math.round((-M + par * M * K[i] * 0.8) * u), 0));
    g.setTransform(u, 0, 0, u, (-M + par * M * 0.5) * u, 0);
    const w = cache.w;
    // aurora over the College
    if (mood.aurora) for (let k = 0; k < 3; k++) {
      g.globalAlpha = 0.16 + 0.06 * Math.sin(t * 0.4 + k); g.fillStyle = ["#6fe0a8", "#7ab8ff", "#b48aff"][k];
      g.beginPath(); g.moveTo(0, LH * (0.12 + k * 0.05)); for (let x = 0; x <= w; x += 20) g.lineTo(x, LH * (0.12 + k * 0.05) + Math.sin(x * 0.012 + t * 0.3 + k) * 16); for (let x = w; x >= 0; x -= 20) g.lineTo(x, LH * (0.2 + k * 0.05) + Math.sin(x * 0.012 + t * 0.3 + k + 0.6) * 18); g.fill();
      g.globalAlpha = 1;
    }
    // light shafts through the temple
    if (mood.shafts) for (let k = 0; k < 4; k++) { const x = w * (0.2 + k * 0.18); g.fillStyle = `rgba(255,236,190,${0.07 + 0.04 * Math.sin(t * 0.5 + k * 1.7)})`; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 30, 0); g.lineTo(x + 110, LH); g.lineTo(x + 50, LH); g.fill(); }
    // fire and lantern glow (flickers)
    g.globalCompositeOperation = "lighter";
    for (const [x, y, rr, col] of cache.lights) {
      const f = 0.75 + 0.15 * Math.sin(t * 9 + x) + 0.1 * Math.sin(t * 23 + y);
      const gr = g.createRadialGradient(x, y, 0, x, y, rr * f); gr.addColorStop(0, `rgba(${col},.45)`); gr.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
      if (col[0] === "2") { g.fillStyle = `rgba(255,${200 + Math.round(30 * f)},120,.9)`; g.beginPath(); g.ellipse(x, y - 2 * f, 2.6, 5 * f, 0, 0, 7); g.fill(); }
    }
    g.globalCompositeOperation = "source-over";
    // fog drifting low
    if (mood.fog || mood.indoor === undefined) for (let k = 0; k < 2; k++) {
      const y = LH * (0.66 + k * 0.1), x = ((t * (6 + k * 4)) % (w + 200)) - 200;
      const gr = g.createLinearGradient(0, y - 20, 0, y + 30); gr.addColorStop(0, "rgba(220,226,232,0)"); gr.addColorStop(0.5, `rgba(220,226,232,${mood.fog ? 0.16 : 0.07})`); gr.addColorStop(1, "rgba(220,226,232,0)");
      g.fillStyle = gr; g.fillRect(x - w, y - 20, w * 3, 50);
    }
    // embers, snow, motes, petals
    const P = mood.parts;
    for (const p of cache.parts) {
      if (!o.still) {
        if (P === "ember") { p.y -= (14 + 18 * p.v) * dt; p.x += Math.sin(t * 2 + p.a) * 8 * dt; }
        else if (P === "snow") { p.y += (14 + 18 * p.v) * dt; p.x += (Math.sin(t + p.a) * 6 + 5) * dt; }
        else if (P === "petal") { p.y += 12 * p.v * dt; p.x += (Math.sin(t + p.a) * 10 + 6) * dt; }
        else { p.x += Math.sin(t * 0.6 + p.a) * 6 * dt; p.y += Math.cos(t * 0.5 + p.a) * 4 * dt; }
        if (p.y < -5) p.y += LH + 10; if (p.y > LH + 5) p.y -= LH + 10; if (p.x < -5) p.x += w + 10; if (p.x > w + 5) p.x -= w + 10;
      }
      if (P === "ember") { g.fillStyle = `rgba(255,${120 + Math.round(80 * p.v)},60,${0.5 + 0.4 * Math.sin(t * 5 + p.a)})`; g.fillRect(p.x, p.y, 1.6 * p.s, 1.6 * p.s); }
      else if (P === "snow") { g.fillStyle = "rgba(244,246,250,.85)"; g.beginPath(); g.arc(p.x, p.y, 1.1 * p.s, 0, 7); g.fill(); }
      else if (P === "petal") { g.fillStyle = "rgba(248,214,226,.9)"; g.beginPath(); g.ellipse(p.x, p.y, 1.8 * p.s, 1 * p.s, p.a + t, 0, 7); g.fill(); }
      else { g.fillStyle = `rgba(250,230,150,${0.3 + 0.5 * Math.abs(Math.sin(t * 1.5 + p.a))})`; g.beginPath(); g.arc(p.x, p.y, 1.2 * p.s, 0, 7); g.fill(); }
    }
    // a soft dark edge so the menus read well on top
    g.setTransform(1, 0, 0, 1, 0, 0);
    const vg = g.createRadialGradient(W * 0.4, Hh * 0.55, Math.min(W, Hh) * 0.3, W * 0.4, Hh * 0.55, Math.max(W, Hh) * 0.8);
    vg.addColorStop(0, "rgba(8,6,4,0)"); vg.addColorStop(1, `rgba(8,6,4,${o.thumb ? 0.3 : 0.55})`); g.fillStyle = vg; g.fillRect(0, 0, W, Hh);
    return true;
  }
  return { draw, thumb, KINDS, MOOD };
})();
