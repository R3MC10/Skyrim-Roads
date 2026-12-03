/* introart.js: code-drawn PLACEHOLDER pictures for the escape intro (intro.js). [OURS]
   Every scene is a simple hand-drawn-style canvas painting (stone, torches, bars, smoke) so the intro works now; each one is
   registered with ARTTODO ("to replace") so Kacper's Claude can paint the real 16:9 picture. When a painting with the
   same key lands in game/ (assets.js naming: <key>.webp), INTROART.html shows it instead of the drawing.
   INTROART.html(key, cls) → <canvas>/<img> markup; INTROART.paint(root) draws every pending canvas inside root.
   No animation loop: torchlight flicker is a CSS layer (.ix-flick) on top. Randomness: VRAND (seeded per scene). */
const INTROART = (() => {
  const DOM = typeof document !== "undefined";
  const W = 640, H = 360;
  const SCENES = {
    "intro-cart":    "Cold open: prisoners in a cart on a pine road at dusk, a tower of Helgen ahead, smoke on the horizon",
    "intro-dragon":  "Cold open: a black dragon over burning Helgen, the keep's tower cracking, embers in the sky",
    "intro-dark":    "Cold open: falling into darkness, a stone stair, a torch far below",
    "intro-cell":    "A cell under Helgen keep: straw, chains, an open barred door, Torvar kneeling by the lock",
    "intro-rack":    "Guard room with a weapon rack (swords, axes, a bow), a table with a candle",
    "intro-jailer":  "A narrow corridor with a bandit jailer blocking the way, torch on the wall",
    "intro-chest":   "Store room: a big iron-bound chest, crates, sacks, a hanging lantern",
    "intro-sneak":   "A sleeping bandit guard on a stool by a brazier; a shadowed path along the wall",
    "intro-gate":    "A locked iron gate with a heavy lock, the next hall dimly visible behind",
    "intro-puzzle":  "Old Nordic chamber: three carved rotating pillars, a lever, a carved clue above the door",
    "intro-magic":   "A ruined wizard's corner: a desk with a glowing spell tome, scattered scrolls, blue light",
    "intro-hall":    "A collapsed great hall: two bandits looting by a fallen pillar, daylight through a hole in the roof",
    "intro-journal": "A quiet alcove: Torvar handing you a worn leather journal by candlelight",
    "intro-exit":    "Cave mouth opening onto Skyrim: bright snowy valley, mountains, a dragon far away in the sky",
    "intro-guide":   "Portrait 512x512 of Torvar, a scarred Nord prisoner in rags, braided beard, kind tired eyes",
    "prisoner-rags": "Gear look for Prisoner's Rags (rig chest part): torn grey roughspun tunic and trousers, bare feet",
  };
  try { if (typeof ARTTODO !== "undefined") for (const [k, what] of Object.entries(SCENES)) ARTTODO.add(k, {
    size: k === "intro-guide" ? "512×512" : k === "prisoner-rags" ? "rig part sheet like rig-nordm-leather-*" : "1600×900",
    file: k === "prisoner-rags" ? "rig-<who>-rags-<part>.webp" : k + ".webp", what, where: "introart.js / intro.js (the escape intro)" }); } catch { /* fine */ }

  const rnd = (seed) => { let s = (typeof VRAND !== "undefined" ? VRAND.hash(seed) : 7) || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const INK = "#1a130d";
  function lin(g, y0, y1, a, b) { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; }
  function stoneWall(g, r, x, y, w, h, base = "#3a332d") {
    g.fillStyle = base; g.fillRect(x, y, w, h);
    const bh = 22;
    for (let row = 0, yy = y; yy < y + h; row++, yy += bh) {
      let xx = x - (row % 2 ? 20 : 0);
      while (xx < x + w) {
        const bw = 34 + r() * 26, sh = 0.85 + r() * 0.3;
        g.fillStyle = `rgba(${(60 * sh) | 0},${(53 * sh) | 0},${(46 * sh) | 0},.9)`;
        g.fillRect(xx + 1, yy + 1, bw - 2, bh - 2);
        g.strokeStyle = "rgba(10,8,6,.55)"; g.lineWidth = 1.2; g.strokeRect(xx + 1, yy + 1, bw - 2, bh - 2);
        xx += bw;
      }
    }
  }
  function floor(g, y, w, h, c1 = "#2b241e", c2 = "#120e0b") { g.fillStyle = lin(g, y, h, c1, c2); g.fillRect(0, y, w, h - y); }
  function torch(g, x, y, s = 1) {
    g.fillStyle = "#4a3320"; g.fillRect(x - 3 * s, y, 6 * s, 26 * s);
    const gr = g.createRadialGradient(x, y - 6 * s, 2, x, y - 6 * s, 90 * s); gr.addColorStop(0, "rgba(255,190,90,.55)"); gr.addColorStop(1, "rgba(255,150,60,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y - 6 * s, 90 * s, 0, 7); g.fill();
    g.fillStyle = "#ffb347"; g.beginPath(); g.moveTo(x - 6 * s, y); g.quadraticCurveTo(x, y - 26 * s, x + 6 * s, y); g.fill();
    g.fillStyle = "#fff1b0"; g.beginPath(); g.moveTo(x - 3 * s, y); g.quadraticCurveTo(x, y - 14 * s, x + 3 * s, y); g.fill();
  }
  function bars(g, x, y, w, h, n = 7) { g.strokeStyle = "#16120e"; g.lineWidth = 5; for (let i = 0; i <= n; i++) { const xx = x + (w * i) / n; g.beginPath(); g.moveTo(xx, y); g.lineTo(xx, y + h); g.stroke(); } g.lineWidth = 6; g.beginPath(); g.moveTo(x, y + 8); g.lineTo(x + w, y + 8); g.moveTo(x, y + h - 10); g.lineTo(x + w, y + h - 10); g.stroke(); }
  /* a simple ink figure: standing, kneeling or lying; c = clothes colour */
  function figure(g, x, y, s = 1, c = "#6b6155", pose = "stand", flip = 1) {
    g.save(); g.translate(x, y); g.scale(s * flip, s); g.strokeStyle = INK; g.lineWidth = 2; g.fillStyle = c;
    if (pose === "lie") { g.beginPath(); g.ellipse(0, -8, 34, 9, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = "#c9a58a"; g.beginPath(); g.arc(38, -10, 8, 0, 7); g.fill(); g.stroke(); g.restore(); return; }
    const kneel = pose === "kneel", hy = kneel ? -62 : -84;
    g.beginPath(); g.moveTo(-12, hy + 14); g.lineTo(12, hy + 14); g.lineTo(15, kneel ? -20 : -36); g.lineTo(-15, kneel ? -20 : -36); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); if (kneel) { g.moveTo(-10, -20); g.lineTo(-14, 0); g.lineTo(10, 0); g.moveTo(8, -20); g.lineTo(18, -6); } else { g.moveTo(-8, -36); g.lineTo(-10, 0); g.moveTo(8, -36); g.lineTo(10, 0); } g.lineWidth = 6; g.strokeStyle = c; g.stroke();
    g.lineWidth = 2; g.strokeStyle = INK; g.fillStyle = "#c9a58a"; g.beginPath(); g.arc(0, hy, 10, 0, 7); g.fill(); g.stroke();
    g.fillStyle = "#6a4a2c"; g.beginPath(); g.arc(0, hy - 3, 10, Math.PI, 0); g.fill();
    g.restore();
  }
  function dragon(g, x, y, s = 1) {
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = "#14100e";
    g.beginPath(); g.moveTo(-60, 0); g.quadraticCurveTo(-20, -40, 0, -6); g.quadraticCurveTo(20, -40, 60, 0); g.quadraticCurveTo(20, -14, 6, 4); g.lineTo(0, 22); g.lineTo(-6, 4); g.quadraticCurveTo(-20, -14, -60, 0); g.fill();
    g.beginPath(); g.moveTo(0, -6); g.lineTo(-4, -18); g.lineTo(4, -18); g.fill(); g.restore();
  }
  function sky(g, w, h, top, bot) { g.fillStyle = lin(g, 0, h, top, bot); g.fillRect(0, 0, w, h); }
  function mountains(g, r, w, y, hgt, col) { g.fillStyle = col; g.beginPath(); g.moveTo(0, y); let x = 0; while (x < w) { x += 30 + r() * 50; g.lineTo(x, y - hgt * (0.3 + r() * 0.7)); } g.lineTo(w, y); g.closePath(); g.fill(); }
  function pines(g, r, w, y, n, col) { g.fillStyle = col; for (let i = 0; i < n; i++) { const x = r() * w, s = 0.6 + r() * 0.8; g.beginPath(); g.moveTo(x, y - 46 * s); g.lineTo(x - 13 * s, y); g.lineTo(x + 13 * s, y); g.fill(); } }
  function embers(g, r, w, h, n = 40) { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(255,${(140 + r() * 80) | 0},60,${0.4 + r() * 0.5})`; g.fillRect(r() * w, r() * h, 2, 2); } }
  function vignette(g, w, h) { const gr = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.7); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,.65)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }

  const DRAW = {
    "intro-cart"(g, r, w, h) {
      sky(g, w, h, "#3b3a55", "#b9785a"); mountains(g, r, w, h * 0.6, 110, "#4b4458"); mountains(g, r, w, h * 0.66, 60, "#3a3440");
      g.fillStyle = "#57514c"; g.fillRect(w * 0.78, h * 0.3, 26, h * 0.36); g.fillStyle = "rgba(30,25,25,.45)"; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(w * 0.8 + i * 8, h * 0.26 - i * 14, 10 + i * 4, 0, 7); g.fill(); }
      floor(g, h * 0.66, w, h, "#3e3424", "#18120c"); pines(g, r, w, h * 0.7, 16, "#1c2620");
      g.fillStyle = "#5a3e24"; g.fillRect(w * 0.18, h * 0.66, w * 0.42, 26); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(w * 0.18, h * 0.66, w * 0.42, 26);
      for (const cx of [0.24, 0.52]) { g.fillStyle = "#2a1c10"; g.beginPath(); g.arc(w * cx, h * 0.66 + 34, 16, 0, 7); g.fill(); g.stroke(); }
      figure(g, w * 0.26, h * 0.66, 0.7, "#6d6559", "kneel"); figure(g, w * 0.36, h * 0.66, 0.7, "#5c5448", "kneel", -1); figure(g, w * 0.48, h * 0.66, 0.7, "#6d6559", "kneel");
      figure(g, w * 0.66, h * 0.66 + 2, 0.75, "#7a2a22", "stand");
      vignette(g, w, h);
    },
    "intro-dragon"(g, r, w, h) {
      sky(g, w, h, "#1e1418", "#a3452a"); embers(g, r, w, h * 0.7, 70);
      g.fillStyle = "#2b2422"; g.fillRect(w * 0.45, h * 0.28, 60, h * 0.5); g.fillStyle = "#e8803a"; g.fillRect(w * 0.47, h * 0.4, 10, 14);
      g.fillStyle = "rgba(255,140,60,.35)"; g.beginPath(); g.arc(w * 0.5, h * 0.7, 160, 0, 7); g.fill();
      dragon(g, w * 0.3, h * 0.22, 1.6);
      floor(g, h * 0.78, w, h, "#2a1a12", "#0c0806");
      for (let i = 0; i < 7; i++) { g.fillStyle = "#1c1410"; g.fillRect(w * (0.05 + i * 0.13), h * 0.7, 50, h * 0.1); g.fillStyle = "#ff9b45"; g.beginPath(); g.moveTo(w * (0.05 + i * 0.13) + 10, h * 0.7); g.quadraticCurveTo(w * (0.05 + i * 0.13) + 25, h * 0.6 - r() * 20, w * (0.05 + i * 0.13) + 40, h * 0.7); g.fill(); }
      vignette(g, w, h);
    },
    "intro-dark"(g, r, w, h) {
      g.fillStyle = "#050404"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(70,60,50,${0.12 + i * 0.05})`; g.fillRect(w * 0.3 + i * 8, h * 0.2 + i * 26, w * 0.4 - i * 16, 14); }
      torch(g, w * 0.5, h * 0.88, 0.7); vignette(g, w, h);
    },
    "intro-cell"(g, r, w, h) {
      stoneWall(g, r, 0, 0, w, h * 0.72); floor(g, h * 0.72, w, h);
      g.fillStyle = "#8a7a4a"; for (let i = 0; i < 60; i++) g.fillRect(w * 0.1 + r() * w * 0.4, h * 0.8 + r() * h * 0.12, 10, 2);
      bars(g, w * 0.62, h * 0.18, w * 0.32, h * 0.56, 6); g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(w * 0.62, h * 0.18, w * 0.32, h * 0.56);
      torch(g, w * 0.55, h * 0.3); figure(g, w * 0.25, h * 0.9, 0.9, "#6d6559", "lie"); figure(g, w * 0.66, h * 0.9, 1, "#5b6a5a", "kneel", -1);
      vignette(g, w, h);
    },
    "intro-rack"(g, r, w, h) {
      stoneWall(g, r, 0, 0, w, h * 0.7, "#3b3029"); floor(g, h * 0.7, w, h);
      g.fillStyle = "#4e3520"; g.fillRect(w * 0.12, h * 0.25, w * 0.36, 12); g.fillRect(w * 0.12, h * 0.58, w * 0.36, 12);
      g.strokeStyle = "#b8b4ad"; g.lineWidth = 4; for (let i = 0; i < 5; i++) { const x = w * (0.15 + i * 0.07); g.beginPath(); g.moveTo(x, h * 0.27); g.lineTo(x + (i % 2 ? 6 : -4), h * 0.58); g.stroke(); }
      g.fillStyle = "#4a3320"; g.fillRect(w * 0.6, h * 0.55, w * 0.28, 14); g.fillRect(w * 0.62, h * 0.57, 8, h * 0.15); g.fillRect(w * 0.84, h * 0.57, 8, h * 0.15);
      g.fillStyle = "#f2e6c0"; g.fillRect(w * 0.72, h * 0.47, 8, 18); torch(g, w * 0.74, h * 0.47, 0.35); vignette(g, w, h);
    },
    "intro-jailer"(g, r, w, h) {
      stoneWall(g, r, 0, 0, w, h * 0.74, "#342c27"); floor(g, h * 0.74, w, h); torch(g, w * 0.2, h * 0.3); torch(g, w * 0.82, h * 0.3);
      figure(g, w * 0.6, h * 0.92, 1.25, "#5a3a26", "stand", -1); g.strokeStyle = "#a9a39a"; g.lineWidth = 4; g.beginPath(); g.moveTo(w * 0.56, h * 0.62); g.lineTo(w * 0.5, h * 0.48); g.stroke();
      vignette(g, w, h);
    },
    "intro-chest"(g, r, w, h) {
      stoneWall(g, r, 0, 0, w, h * 0.7, "#37302a"); floor(g, h * 0.7, w, h);
      g.fillStyle = "#5c3d22"; g.fillRect(w * 0.36, h * 0.6, w * 0.28, h * 0.2); g.beginPath(); g.ellipse(w * 0.5, h * 0.6, w * 0.14, 22, 0, Math.PI, 0); g.fill();
      g.fillStyle = "#3a3a3a"; g.fillRect(w * 0.36, h * 0.66, w * 0.28, 6); g.fillRect(w * 0.48, h * 0.62, 18, 22);
      for (let i = 0; i < 4; i++) { g.fillStyle = "#4d3a27"; g.fillRect(w * (0.05 + i * 0.06), h * 0.56 - i * 10, 50, 50 + i * 10); }
      torch(g, w * 0.82, h * 0.25, 0.6); vignette(g, w, h);
    },
    "intro-sneak"(g, r, w, h) {
      stoneWall(g, r, 0, 0, w, h * 0.72, "#2e2722"); floor(g, h * 0.72, w, h, "#221c17", "#0b0907");
      g.fillStyle = "#3a2a1a"; g.fillRect(w * 0.55, h * 0.78, 40, 30); figure(g, w * 0.6, h * 0.8, 1, "#5a3a26", "kneel");
      g.fillStyle = "#ff8c3a"; g.beginPath(); g.arc(w * 0.75, h * 0.8, 16, 0, 7); g.fill(); torch(g, w * 0.75, h * 0.8, 0.5);
      g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(0, 0, w * 0.3, h); g.font = "italic 18px Georgia"; g.fillStyle = "rgba(240,230,200,.7)"; g.fillText("z z z", w * 0.62, h * 0.48);
      vignette(g, w, h);
    },
    "intro-gate"(g, r, w, h) {
      stoneWall(g, r, 0, 0, w, h * 0.74, "#353029"); floor(g, h * 0.74, w, h);
      g.fillStyle = "#0b0a09"; g.fillRect(w * 0.3, h * 0.12, w * 0.4, h * 0.62); bars(g, w * 0.3, h * 0.12, w * 0.4, h * 0.62, 8);
      g.fillStyle = "#6b6157"; g.fillRect(w * 0.47, h * 0.42, 34, 40); g.fillStyle = "#111"; g.beginPath(); g.arc(w * 0.47 + 17, h * 0.42 + 16, 5, 0, 7); g.fill(); g.fillRect(w * 0.47 + 15, h * 0.42 + 18, 4, 12);
      torch(g, w * 0.2, h * 0.3); torch(g, w * 0.8, h * 0.3); vignette(g, w, h);
    },
    "intro-puzzle"(g, r, w, h) {
      stoneWall(g, r, 0, 0, w, h * 0.74, "#3a3630"); floor(g, h * 0.74, w, h, "#2a2620", "#100e0b");
      for (let i = 0; i < 3; i++) { const x = w * (0.25 + i * 0.25); g.fillStyle = "#5a554c"; g.fillRect(x - 22, h * 0.36, 44, h * 0.42); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(x - 22, h * 0.36, 44, h * 0.42); }
      g.fillStyle = "#2a2622"; g.fillRect(w * 0.3, h * 0.06, w * 0.4, 46); g.strokeStyle = "#8e8270"; g.strokeRect(w * 0.3, h * 0.06, w * 0.4, 46);
      torch(g, w * 0.08, h * 0.3); torch(g, w * 0.92, h * 0.3); vignette(g, w, h);
    },
    "intro-magic"(g, r, w, h) {
      stoneWall(g, r, 0, 0, w, h * 0.72, "#2f2c35"); floor(g, h * 0.72, w, h, "#24212a", "#0b0a0d");
      g.fillStyle = "#4a3320"; g.fillRect(w * 0.32, h * 0.6, w * 0.36, 14); g.fillRect(w * 0.34, h * 0.62, 8, h * 0.14); g.fillRect(w * 0.64, h * 0.62, 8, h * 0.14);
      const gr = g.createRadialGradient(w * 0.5, h * 0.56, 2, w * 0.5, h * 0.56, 120); gr.addColorStop(0, "rgba(120,170,255,.7)"); gr.addColorStop(1, "rgba(80,120,255,0)"); g.fillStyle = gr; g.beginPath(); g.arc(w * 0.5, h * 0.56, 120, 0, 7); g.fill();
      g.fillStyle = "#7a2222"; g.fillRect(w * 0.46, h * 0.54, 48, 12); g.fillStyle = "#e6d8b0"; for (let i = 0; i < 6; i++) g.fillRect(w * (0.2 + r() * 0.6), h * (0.8 + r() * 0.12), 16, 8);
      vignette(g, w, h);
    },
    "intro-hall"(g, r, w, h) {
      stoneWall(g, r, 0, 0, w, h * 0.7, "#3a332c"); floor(g, h * 0.7, w, h);
      const gr = g.createLinearGradient(w * 0.55, 0, w * 0.4, h); gr.addColorStop(0, "rgba(255,240,200,.45)"); gr.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = gr; g.beginPath(); g.moveTo(w * 0.5, 0); g.lineTo(w * 0.62, 0); g.lineTo(w * 0.5, h); g.lineTo(w * 0.3, h); g.fill();
      g.fillStyle = "#4c463e"; g.save(); g.translate(w * 0.2, h * 0.78); g.rotate(-0.3); g.fillRect(0, 0, w * 0.3, 30); g.restore();
      figure(g, w * 0.62, h * 0.9, 1.05, "#5a3a26", "stand", -1); figure(g, w * 0.78, h * 0.86, 0.9, "#4a4a2a", "stand", -1); vignette(g, w, h);
    },
    "intro-journal"(g, r, w, h) {
      stoneWall(g, r, 0, 0, w, h * 0.72, "#3a312a"); floor(g, h * 0.72, w, h); torch(g, w * 0.5, h * 0.4, 0.5);
      figure(g, w * 0.4, h * 0.9, 1, "#5b6a5a", "stand"); g.fillStyle = "#6b4426"; g.fillRect(w * 0.46, h * 0.6, 26, 32); g.strokeStyle = INK; g.strokeRect(w * 0.46, h * 0.6, 26, 32);
      vignette(g, w, h);
    },
    "intro-exit"(g, r, w, h) {
      sky(g, w, h, "#8db6d8", "#e8eef2"); mountains(g, r, w, h * 0.62, 120, "#9aa8b8"); mountains(g, r, w, h * 0.7, 70, "#7d8b99");
      floor(g, h * 0.7, w, h, "#dfe7ec", "#b7c3cc"); pines(g, r, w, h * 0.74, 22, "#2e3d34"); dragon(g, w * 0.7, h * 0.2, 0.4);
      g.fillStyle = "#1a1612"; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, h); g.lineTo(w * 0.9, h); g.quadraticCurveTo(w * 0.94, h * 0.2, w * 0.5, h * 0.1); g.quadraticCurveTo(w * 0.06, h * 0.2, w * 0.1, h); g.lineTo(0, h); g.fill();
    },
    "intro-guide"(g, r, w, h) {
      g.fillStyle = lin(g, 0, h, "#2c2621", "#0f0c0a"); g.fillRect(0, 0, w, h);
      g.fillStyle = "#5b6a5a"; g.beginPath(); g.moveTo(w * 0.12, h); g.quadraticCurveTo(w * 0.5, h * 0.55, w * 0.88, h); g.fill();
      g.fillStyle = "#c9a58a"; g.beginPath(); g.ellipse(w * 0.5, h * 0.42, w * 0.2, h * 0.26, 0, 0, 7); g.fill();
      g.fillStyle = "#8a6a44"; g.beginPath(); g.ellipse(w * 0.5, h * 0.58, w * 0.17, h * 0.14, 0, 0, Math.PI); g.fill();
      g.fillStyle = "#7a5a3a"; g.beginPath(); g.ellipse(w * 0.5, h * 0.24, w * 0.21, h * 0.1, 0, Math.PI, 0); g.fill();
      g.fillStyle = INK; g.fillRect(w * 0.4, h * 0.4, 10, 5); g.fillRect(w * 0.56, h * 0.4, 10, 5);
      g.strokeStyle = "#8b4a3a"; g.lineWidth = 2; g.beginPath(); g.moveTo(w * 0.58, h * 0.3); g.lineTo(w * 0.63, h * 0.46); g.stroke();
    },
  };

  const cache = new Map();
  function url(key) { try { return typeof ASSETS !== "undefined" && ASSETS.url ? ASSETS.url(key) : ""; } catch { return ""; } }
  /* markup: the painting if it's there, else a canvas painted by paint() */
  function html(key, cls = "ix-pic", w = W, h = H) {
    hook();
    const u = url(key) || (typeof ARTFALL !== "undefined" ? ARTFALL.url(key) : "");   // [artkeep] its own painting, else a real one that fits
    if (u) return `<img class="${cls}" src="${u}" alt="" draggable="false">`;
    return `<canvas class="${cls}" data-ixart="${key}" width="${w}" height="${h}" aria-hidden="true"></canvas>`;
  }
  /* [artkeep] a real painting that fits (ARTFALL: dungeon rooms, the raid on a town…) before the code drawing */
  function realPic(key) { try { return typeof ARTFALL !== "undefined" ? ARTFALL.img(key) : null; } catch { return null; } }
  function drawTo(cv, key) {
    const g = cv.getContext && cv.getContext("2d"); if (!g) return;
    const w = cv.width, h = cv.height, pic = realPic(key);
    if (pic) { try { if (typeof ASSETS !== "undefined" && ASSETS.cover) ASSETS.cover(g, pic, w, h); else g.drawImage(pic, 0, 0, w, h); cv.dataset.ixreal = "1"; return; } catch (e) { /* fall back to the drawing */ } }
    const p1 = typeof P1ART !== "undefined" && P1ART.has(key);   // [p1art] the richer stand-in where there's no painting
    if (!DRAW[key] && !p1) return;
    if (cache.has(key + w + "x" + h)) { g.drawImage(cache.get(key + w + "x" + h), 0, 0); return; }
    try { if (p1) P1ART.draw(g, w, h, key); else DRAW[key](g, rnd(key), w, h); } catch (e) { console.warn("introart", key, e); }
    try { const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(cv, 0, 0); cache.set(key + w + "x" + h, c); } catch { /* no cache */ }
  }
  function paint(root) { if (!DOM || !root) return; hook(); for (const cv of root.querySelectorAll("canvas[data-ixart]")) drawTo(cv, cv.dataset.ixart); }
  /* a painting that arrives later replaces the drawing still on screen. [p1-paint] hooked on first use, not at load:
     this file loads before assets.js, so ASSETS isn't there yet when it runs */
  let hooked = false;
  function hook() {
    if (hooked || !DOM || typeof ASSETS === "undefined" || !ASSETS.on) return;
    hooked = true;
    try { ASSETS.on(() => { for (const cv of document.querySelectorAll("canvas[data-ixart]:not([data-ixreal])")) if (realPic(cv.dataset.ixart)) drawTo(cv, cv.dataset.ixart); }); } catch { /* fine */ }
  }
  return { SCENES, html, paint, drawTo, keys: () => Object.keys(DRAW) };
})();
if (typeof module !== "undefined") module.exports = INTROART;
