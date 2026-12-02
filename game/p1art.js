/* p1art.js: richer code-drawn PLACEHOLDER paintings for the new campaign's first hour. [OURS]
   Only for pictures that have NO real painting yet (ART_NEEDS.md P1, "code-drawn only"). Real art always wins:
   introart.js / scenes.js ask ASSETS + ARTFALL first and only then call P1ART. Every key here stays in ARTTODO.
   Style: hand-drawn Skyrim-like — layered silhouettes, warm/cold light, fog, embers, ink edges, paper grain.
   P1ART.has(key) / P1ART.draw(g, w, h, key) for named pictures; P1ART.mood(g, w, h, hint, key) for any other still.
   Drawings are deterministic per key (seeded) and cached by the callers; nothing animates here. */
const P1ART = (() => {
  const TAU = Math.PI * 2;
  const seedOf = (k) => { let s = 2166136261; for (const ch of String(k)) { s ^= ch.charCodeAt(0); s = Math.imul(s, 16777619) >>> 0; } return s || 1; };
  const rnd = (k) => { let s = seedOf(k); return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const INK = "rgba(22,15,10,.85)";

  /* ---------------------------------------------------------------- brushes */
  const lin = (g, x0, y0, x1, y1, stops) => { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; };
  const rad = (g, x, y, r0, r1, stops) => { const gr = g.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; };
  function sky(g, w, h, stops) { g.fillStyle = lin(g, 0, 0, 0, h, stops); g.fillRect(0, 0, w, h); }
  function glow(g, x, y, r, col, a = 0.8) { g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = rad(g, x, y, 0, r, [[0, col.replace("A", a)], [1, col.replace("A", 0)]]); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }
  /* a jagged ridge line filled to the bottom, with an ink edge and a lighter rim on top */
  function ridge(g, r, w, h, y, amp, col, opt = {}) {
    const step = w * (opt.step || 0.035), pts = [];
    let x = -step; while (x <= w + step) { pts.push([x, y - amp * (0.25 + r() * 0.75) * (opt.peaky ? (r() < 0.25 ? 1.6 : 0.8) : 1)]); x += step * (0.6 + r() * 0.9); }
    g.beginPath(); g.moveTo(-10, h + 10); pts.forEach(([px, py]) => g.lineTo(px, py)); g.lineTo(w + 10, h + 10); g.closePath();
    g.fillStyle = col; g.fill();
    if (opt.rim) { g.strokeStyle = opt.rim; g.lineWidth = Math.max(1, w / 640); g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.stroke(); }
    if (opt.snow) { g.fillStyle = opt.snow; for (let i = 1; i < pts.length - 1; i++) { const [px, py] = pts[i], [ax, ay] = pts[i - 1], [bx, by] = pts[i + 1]; if (py >= ay || py >= by || py > y - amp * 0.55) continue;
      const f = 0.32, lx = px + (ax - px) * f, ly = py + (ay - py) * f, rx = px + (bx - px) * f, ry = py + (by - py) * f;
      g.beginPath(); g.moveTo(lx, ly); g.lineTo(px, py); g.lineTo(rx, ry); g.lineTo(px + (rx - px) * 0.5, ry + (py - ry) * 0.1 + amp * 0.03); g.lineTo(px + (lx - px) * 0.2, ly + amp * 0.05); g.closePath(); g.fill(); } }
  }
  function fog(g, r, w, h, y, thick, col, n = 7) { for (let i = 0; i < n; i++) { const cx = r() * w, cy = y + (r() - 0.5) * thick, rx = w * (0.18 + r() * 0.25); g.fillStyle = rad(g, cx, cy, 0, rx, [[0, col], [1, "rgba(0,0,0,0)"]]); g.save(); g.translate(cx, cy); g.scale(1, 0.28); g.translate(-cx, -cy); g.fillRect(cx - rx, cy - rx, rx * 2, rx * 2); g.restore(); } }
  function pines(g, r, w, y, n, col, s0 = 1) { g.fillStyle = col; for (let i = 0; i < n; i++) { const x = r() * w, s = (0.6 + r() * 0.8) * s0 * (w / 640), ht = 52 * s; g.beginPath(); g.moveTo(x, y - ht); for (let k = 1; k <= 4; k++) { const yy = y - ht + (ht * k) / 4, ww = 4 + 4 * k * s; g.lineTo(x + ww, yy); g.lineTo(x + ww * 0.45, yy - 2); } g.lineTo(x + 2 * s, y); g.lineTo(x - 2 * s, y); for (let k = 4; k >= 1; k--) { const yy = y - ht + (ht * k) / 4, ww = 4 + 4 * k * s; g.lineTo(x - ww * 0.45, yy - 2); g.lineTo(x - ww, yy); } g.closePath(); g.fill(); } }
  function embers(g, r, w, h, n, y0 = 0, y1 = 1) { g.save(); g.globalCompositeOperation = "lighter"; for (let i = 0; i < n; i++) { const x = r() * w, y = h * (y0 + r() * (y1 - y0)), s = (0.6 + r() * 1.8) * (w / 640); g.fillStyle = `rgba(255,${(120 + r() * 100) | 0},50,${0.35 + r() * 0.55})`; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); } g.restore(); }
  function snowfall(g, r, w, h, n, a = 0.7) { g.fillStyle = `rgba(245,248,255,${a})`; for (let i = 0; i < n; i++) { const s = (0.4 + r() * 1.4) * (w / 640); g.beginPath(); g.arc(r() * w, r() * h, s, 0, TAU); g.fill(); } }
  function stars(g, r, w, h, n) { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(235,240,255,${0.2 + r() * 0.7})`; g.fillRect(r() * w, r() * h * 0.55, w / 640 + r(), w / 640 + r()); } }
  function aurora(g, r, w, h, col1, col2) { g.save(); g.globalCompositeOperation = "lighter"; for (let b = 0; b < 3; b++) { const y0 = h * (0.12 + b * 0.07); g.beginPath(); g.moveTo(0, y0); for (let x = 0; x <= w; x += w / 24) g.lineTo(x, y0 + Math.sin(x / w * 7 + b * 1.7 + r()) * h * 0.05); g.lineTo(w, y0 + h * 0.18); for (let x = w; x >= 0; x -= w / 24) g.lineTo(x, y0 + h * 0.18 + Math.sin(x / w * 6 + b) * h * 0.04); g.closePath(); g.fillStyle = lin(g, 0, y0, 0, y0 + h * 0.2, [[0, b % 2 ? col2 : col1], [1, "rgba(0,0,0,0)"]]); g.fill(); } g.restore(); }
  /* paper grain + ink vignette: the "painted" finish every picture gets */
  function finish(g, r, w, h, vig = 0.62, warm = "rgba(60,40,20,.06)") {
    const n = Math.round(w * h / 900); g.save();
    for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,240,210,.035)" : "rgba(0,0,0,.05)"; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1); }
    g.fillStyle = warm; g.fillRect(0, 0, w, h);
    g.fillStyle = rad(g, w / 2, h * 0.48, h * 0.28, w * 0.72, [[0, "rgba(0,0,0,0)"], [1, `rgba(8,5,3,${vig})`]]); g.fillRect(0, 0, w, h);
    g.restore();
  }
  function stoneWall(g, r, w, h, top, bottom, base, light) {
    g.fillStyle = base; g.fillRect(0, top, w, bottom - top);
    const bh = h * 0.06, bw = w * 0.09;
    for (let y = top, row = 0; y < bottom; y += bh, row++) for (let x = -(row % 2) * bw * 0.5; x < w; x += bw) {
      const shade = (r() - 0.5) * 22; g.fillStyle = `rgba(${shade > 0 ? 255 : 0},${shade > 0 ? 235 : 0},${shade > 0 ? 210 : 0},${Math.abs(shade) / 260})`;
      g.fillRect(x + 1.5, y + 1.5, bw - 3, bh - 3); g.strokeStyle = "rgba(10,7,5,.55)"; g.lineWidth = Math.max(1, w / 900); g.strokeRect(x + 1, y + 1, bw - 2, bh - 2);
    }
    if (light) { g.fillStyle = light; g.fillRect(0, top, w, bottom - top); }
  }
  function flame(g, x, y, s, col = "255,160,60") { glow(g, x, y - 6 * s, 90 * s, `rgba(${col},A)`, 0.55); g.fillStyle = "rgba(255,210,120,.95)"; g.beginPath(); g.moveTo(x - 5 * s, y); g.quadraticCurveTo(x - 7 * s, y - 12 * s, x, y - 24 * s); g.quadraticCurveTo(x + 7 * s, y - 12 * s, x + 5 * s, y); g.closePath(); g.fill(); g.fillStyle = "rgba(255,255,230,.95)"; g.beginPath(); g.ellipse(x, y - 6 * s, 2.4 * s, 6 * s, 0, 0, TAU); g.fill(); }
  function fire(g, x, y, s) {   // a small campfire: tongues of flame drawn once, one soft glow
    glow(g, x, y - 14 * s, 70 * s, "rgba(255,150,60,A)", 0.35);
    const tongue = (dx, ht, wd, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x + dx - wd, y); g.quadraticCurveTo(x + dx - wd * 0.9, y - ht * 0.55, x + dx, y - ht); g.quadraticCurveTo(x + dx + wd * 0.9, y - ht * 0.55, x + dx + wd, y); g.closePath(); g.fill(); };
    tongue(-9 * s, 26 * s, 9 * s, "rgba(214,80,30,.95)"); tongue(9 * s, 30 * s, 9 * s, "rgba(214,80,30,.95)"); tongue(0, 40 * s, 12 * s, "rgba(240,130,40,.95)");
    tongue(0, 28 * s, 7 * s, "rgba(255,200,90,.95)"); tongue(0, 14 * s, 4 * s, "rgba(255,245,200,.95)");
  }
  function candle(g, x, y, s) { g.fillStyle = "#e8dcbc"; g.fillRect(x - 3 * s, y - 16 * s, 6 * s, 16 * s); g.strokeStyle = INK; g.lineWidth = s * 0.8; g.strokeRect(x - 3 * s, y - 16 * s, 6 * s, 16 * s); flame(g, x, y - 16 * s, 0.6 * s); }
  function hooded(g, x, y, s, cloak, skin = "#c49a7a", flip = 1) {   // a seated/kneeling cloaked figure silhouette, painterly
    g.save(); g.translate(x, y); g.scale(s * flip, s);
    g.fillStyle = cloak; g.beginPath(); g.moveTo(-34, 0); g.quadraticCurveTo(-40, -60, -18, -92); g.quadraticCurveTo(0, -118, 18, -94); g.quadraticCurveTo(40, -60, 34, 0); g.closePath(); g.fill();
    g.strokeStyle = INK; g.lineWidth = 2; g.stroke();
    g.fillStyle = "rgba(0,0,0,.45)"; g.beginPath(); g.ellipse(2, -86, 11, 13, 0, 0, TAU); g.fill();
    g.fillStyle = skin; g.beginPath(); g.ellipse(6, -82, 6, 8, 0, 0, TAU); g.fill();
    g.restore();
  }

  /* ---------------------------------------------------------------- the moods (any unpainted still) */
  const MOODS = {
    night(g, r, w, h) { sky(g, w, h, [[0, "#070a16"], [0.55, "#1d2440"], [1, "#0c0b10"]]); stars(g, r, w, h, 160); aurora(g, r, w, h, "rgba(80,220,160,.22)", "rgba(120,140,255,.18)"); ridge(g, r, w, h, h * 0.62, h * 0.24, "#141a2a", { snow: "rgba(200,215,240,.5)", peaky: 1, rim: "rgba(150,170,220,.35)" }); fog(g, r, w, h, h * 0.66, h * 0.08, "rgba(120,140,190,.16)"); ridge(g, r, w, h, h * 0.78, h * 0.1, "#0b0e16"); pines(g, r, w, h * 0.86, 26, "#06080c"); },
    fire(g, r, w, h) { sky(g, w, h, [[0, "#1a0d0d"], [0.5, "#5a1f14"], [1, "#160a06"]]); glow(g, w * 0.5, h * 0.62, w * 0.5, "rgba(255,110,40,A)", 0.45); ridge(g, r, w, h, h * 0.66, h * 0.16, "#1c0f0b", { rim: "rgba(255,140,70,.5)" }); fog(g, r, w, h, h * 0.4, h * 0.2, "rgba(40,20,18,.5)", 9); embers(g, r, w, h, 120, 0.1, 0.9); ridge(g, r, w, h, h * 0.82, h * 0.06, "#0b0605"); },
    snow(g, r, w, h) { sky(g, w, h, [[0, "#7f9fc0"], [0.6, "#dfe7ee"], [1, "#f4f6f8"]]); ridge(g, r, w, h, h * 0.56, h * 0.26, "#9fb0c3", { snow: "rgba(255,255,255,.9)", peaky: 1, rim: "rgba(255,255,255,.6)" }); fog(g, r, w, h, h * 0.6, h * 0.08, "rgba(255,255,255,.5)"); ridge(g, r, w, h, h * 0.72, h * 0.1, "#c9d4de", { rim: "rgba(255,255,255,.7)" }); pines(g, r, w, h * 0.84, 22, "#2f3d38"); snowfall(g, r, w, h, 220); },
    cave(g, r, w, h) { g.fillStyle = "#0c0a08"; g.fillRect(0, 0, w, h); glow(g, w * 0.52, h * 0.55, w * 0.45, "rgba(255,150,70,A)", 0.3); for (let i = 0; i < 9; i++) { const x = r() * w; g.fillStyle = "#1a1511"; g.beginPath(); g.moveTo(x - w * 0.03, 0); g.lineTo(x, h * (0.12 + r() * 0.22)); g.lineTo(x + w * 0.03, 0); g.fill(); } ridge(g, r, w, h, h * 0.78, h * 0.08, "#17120e", { rim: "rgba(255,170,90,.25)" }); fog(g, r, w, h, h * 0.75, h * 0.06, "rgba(80,60,40,.3)"); },
    hall(g, r, w, h) { stoneWall(g, r, w, h, 0, h * 0.74, "#2c231c", "rgba(30,15,5,.25)"); g.fillStyle = lin(g, 0, h * 0.74, 0, h, [[0, "#2a1f17"], [1, "#0e0a07"]]); g.fillRect(0, h * 0.74, w, h * 0.26); for (let i = 0; i < 4; i++) { const x = w * (0.12 + i * 0.25); g.fillStyle = "#1e1712"; g.fillRect(x - w * 0.025, 0, w * 0.05, h * 0.76); g.strokeStyle = INK; g.strokeRect(x - w * 0.025, 0, w * 0.05, h * 0.76); } flame(g, w * 0.5, h * 0.7, w / 260); },
    dawn(g, r, w, h) { sky(g, w, h, [[0, "#2a2c48"], [0.45, "#8c6a7a"], [0.72, "#e2a06a"], [1, "#3a2a1e"]]); glow(g, w * 0.62, h * 0.6, w * 0.3, "rgba(255,200,140,A)", 0.6); ridge(g, r, w, h, h * 0.6, h * 0.22, "#4a3e52", { snow: "rgba(255,225,210,.6)", peaky: 1, rim: "rgba(255,200,160,.5)" }); fog(g, r, w, h, h * 0.64, h * 0.1, "rgba(255,210,190,.25)"); ridge(g, r, w, h, h * 0.76, h * 0.1, "#2a2230"); pines(g, r, w, h * 0.86, 24, "#151018"); },
    ash(g, r, w, h) { sky(g, w, h, [[0, "#2b2726"], [0.6, "#7d726c"], [1, "#3a3432"]]); glow(g, w * 0.4, h * 0.3, w * 0.25, "rgba(255,240,220,A)", 0.18); ridge(g, r, w, h, h * 0.64, h * 0.12, "#57504c", { rim: "rgba(230,225,220,.35)" }); fog(g, r, w, h, h * 0.62, h * 0.14, "rgba(160,150,145,.35)", 9); ridge(g, r, w, h, h * 0.8, h * 0.06, "#3a3532"); g.fillStyle = "rgba(220,214,210,.55)"; for (let i = 0; i < 260; i++) g.fillRect(r() * w, r() * h, w / 500, w / 500); },
    void(g, r, w, h) { sky(g, w, h, [[0, "#f4f2ec"], [1, "#d8d3c8"]]); g.strokeStyle = "rgba(120,110,100,.25)"; g.lineWidth = w / 640; for (let i = 0; i < 14; i++) { const y = h * (0.15 + i * 0.055); g.beginPath(); g.moveTo(w * 0.1, y); g.lineTo(w * 0.9, y); g.stroke(); } fog(g, r, w, h, h * 0.5, h * 0.4, "rgba(255,255,255,.6)", 6); },
  };
  function mood(g, w, h, hint, key) { const r = rnd(key || hint || "x"); (MOODS[hint] || MOODS.dawn)(g, r, w, h); finish(g, r, w, h); }

  /* ---------------------------------------------------------------- named pictures */
  const DRAW = {
    "intro-dark"(g, r, w, h) {   // falling into darkness: a stone stair spiralling down, a torch far below
      g.fillStyle = "#040303"; g.fillRect(0, 0, w, h);
      const cx = w * 0.5, cy = h * 0.88;
      glow(g, cx, cy, h * 0.75, "rgba(255,140,60,A)", 0.28);
      for (let i = 0; i < 16; i++) {   // steps narrowing toward the light, each with a lit edge
        const t = i / 16, y = h * (0.06 + t * 0.78), sw = w * (0.62 - t * 0.5), off = Math.sin(t * 5.2) * w * 0.12 * (1 - t);
        g.fillStyle = `rgb(${18 + t * 40},${14 + t * 28},${11 + t * 18})`; g.beginPath(); g.moveTo(cx - sw / 2 + off, y); g.lineTo(cx + sw / 2 + off, y); g.lineTo(cx + sw / 2 * 0.94 + off, y + h * 0.045); g.lineTo(cx - sw / 2 * 0.94 + off, y + h * 0.045); g.closePath(); g.fill();
        g.strokeStyle = `rgba(255,170,90,${0.05 + t * 0.45})`; g.lineWidth = Math.max(1, w / 700); g.beginPath(); g.moveTo(cx - sw / 2 + off, y); g.lineTo(cx + sw / 2 + off, y); g.stroke();
      }
      for (const side of [-1, 1]) { g.fillStyle = "#0a0807"; g.beginPath(); g.moveTo(cx + side * w * 0.5, 0); g.lineTo(cx + side * w * 0.36, 0); g.quadraticCurveTo(cx + side * w * 0.12, h * 0.55, cx + side * w * 0.06, h); g.lineTo(cx + side * w * 0.5, h); g.fill(); }
      fog(g, r, w, h, h * 0.78, h * 0.06, "rgba(255,150,80,.06)", 4);
      g.strokeStyle = "#2a1d12"; g.lineWidth = w / 400; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy - h * 0.06); g.stroke(); flame(g, cx, cy - h * 0.06, w / 520);
      embers(g, r, w, h, 26, 0.55, 0.95); finish(g, r, w, h, 0.75);
    },
    "intro-magic"(g, r, w, h) {   // a ruined wizard's corner: desk, glowing tome, scrolls, blue light
      stoneWall(g, r, w, h, 0, h * 0.72, "#25232c", "rgba(20,30,70,.25)");
      g.fillStyle = lin(g, 0, h * 0.72, 0, h, [[0, "#211e28"], [1, "#09080c"]]); g.fillRect(0, h * 0.72, w, h * 0.28);
      g.fillStyle = "#14121a"; g.beginPath(); g.moveTo(w * 0.7, 0); g.lineTo(w, 0); g.lineTo(w, h * 0.6); g.lineTo(w * 0.86, h * 0.45); g.lineTo(w * 0.8, h * 0.2); g.fill();   // collapsed corner
      for (let i = 0; i < 6; i++) { const x = w * (0.05 + i * 0.035); g.fillStyle = ["#4a2a22", "#2a3a4a", "#3a3020", "#22302a"][i % 4]; g.fillRect(x, h * 0.3, w * 0.03, h * 0.12); g.strokeStyle = INK; g.strokeRect(x, h * 0.3, w * 0.03, h * 0.12); }   // a shelf of books
      g.fillStyle = "#3a2615"; g.fillRect(w * 0.04, h * 0.42, w * 0.24, h * 0.02);
      const dx = w * 0.32, dy = h * 0.6, dw = w * 0.38;   // desk
      g.fillStyle = "#3d2817"; g.fillRect(dx, dy, dw, h * 0.03); g.fillRect(dx + w * 0.02, dy, w * 0.015, h * 0.16); g.fillRect(dx + dw - w * 0.035, dy, w * 0.015, h * 0.16); g.strokeStyle = INK; g.lineWidth = w / 640; g.strokeRect(dx, dy, dw, h * 0.03);
      glow(g, w * 0.5, dy - h * 0.03, w * 0.3, "rgba(110,160,255,A)", 0.75); glow(g, w * 0.5, dy - h * 0.03, w * 0.08, "rgba(200,230,255,A)", 0.9);
      g.fillStyle = "#5a1d1d"; g.beginPath(); g.moveTo(w * 0.44, dy); g.lineTo(w * 0.5, dy - h * 0.035); g.lineTo(w * 0.56, dy); g.closePath(); g.fill(); g.strokeStyle = "rgba(200,220,255,.9)"; g.stroke();   // open tome
      g.strokeStyle = "rgba(160,200,255,.6)"; g.lineWidth = w / 900; for (let i = 0; i < 7; i++) { g.beginPath(); const a = r() * Math.PI; g.arc(w * 0.5, dy - h * 0.06, w * (0.03 + i * 0.012), a, a + 0.9); g.stroke(); }   // runes swirling
      for (let i = 0; i < 9; i++) { const x = w * (0.12 + r() * 0.76), y = h * (0.78 + r() * 0.17); g.save(); g.translate(x, y); g.rotate((r() - 0.5) * 0.8); g.fillStyle = "#d8c9a0"; g.fillRect(-w * 0.02, -h * 0.008, w * 0.04, h * 0.016); g.fillStyle = "#8a6a3a"; g.fillRect(-w * 0.022, -h * 0.01, w * 0.004, h * 0.02); g.fillRect(w * 0.018, -h * 0.01, w * 0.004, h * 0.02); g.restore(); }   // scrolls
      candle(g, w * 0.66, dy, w / 700);
      g.fillStyle = "rgba(170,200,255,.6)"; for (let i = 0; i < 40; i++) g.fillRect(w * (0.35 + r() * 0.3), h * (0.25 + r() * 0.35), w / 640, w / 640);   // motes
      finish(g, r, w, h, 0.7, "rgba(20,25,60,.06)");
    },
    "intro-journal"(g, r, w, h) {   // Torvar hands you a worn journal by candlelight
      stoneWall(g, r, w, h, 0, h * 0.74, "#33291f", "rgba(60,30,10,.2)");
      g.fillStyle = "#1a130d"; g.beginPath(); g.moveTo(w * 0.3, h * 0.74); g.lineTo(w * 0.3, h * 0.25); g.quadraticCurveTo(w * 0.5, h * 0.05, w * 0.7, h * 0.25); g.lineTo(w * 0.7, h * 0.74); g.fill();   // alcove
      g.fillStyle = lin(g, 0, h * 0.74, 0, h, [[0, "#2a2018"], [1, "#0c0907"]]); g.fillRect(0, h * 0.74, w, h * 0.26);
      glow(g, w * 0.5, h * 0.5, w * 0.35, "rgba(255,170,80,A)", 0.55);
      candle(g, w * 0.5, h * 0.42, w / 520);
      g.fillStyle = "#3b2c1d"; g.fillRect(w * 0.38, h * 0.42, w * 0.24, h * 0.02);   // ledge
      hooded(g, w * 0.36, h * 0.92, w / 520, "#4c5a4a", "#c49a7a", 1);   // Torvar, rags, kneeling
      g.save(); g.translate(w * 0.47, h * 0.66); g.rotate(-0.15);   // the journal held out
      g.fillStyle = "#6b3f22"; g.fillRect(-w * 0.035, -h * 0.05, w * 0.07, h * 0.1); g.strokeStyle = INK; g.lineWidth = w / 640; g.strokeRect(-w * 0.035, -h * 0.05, w * 0.07, h * 0.1);
      g.strokeStyle = "#c9a35a"; g.beginPath(); g.moveTo(-w * 0.025, -h * 0.03); g.lineTo(w * 0.025, -h * 0.03); g.moveTo(-w * 0.025, h * 0.03); g.lineTo(w * 0.025, h * 0.03); g.stroke(); g.restore();
      g.fillStyle = "#c49a7a"; g.beginPath(); g.ellipse(w * 0.44, h * 0.68, w * 0.012, h * 0.018, 0, 0, TAU); g.fill();   // his hand
      g.fillStyle = "rgba(0,0,0,.6)"; g.beginPath(); g.ellipse(w * 0.8, h * 0.96, w * 0.14, h * 0.16, 0, 0, TAU); g.fill();   // your shoulder in the foreground
      embers(g, r, w, h, 10, 0.3, 0.6); finish(g, r, w, h, 0.7);
    },
    "intro-guide"(g, r, w, h) {   // portrait of Torvar: scarred Nord prisoner, braided beard, kind tired eyes
      g.fillStyle = lin(g, 0, 0, 0, h, [[0, "#3a2e24"], [1, "#120d09"]]); g.fillRect(0, 0, w, h);
      glow(g, w * 0.25, h * 0.3, w * 0.6, "rgba(255,160,80,A)", 0.35);
      const cx = w * 0.5, cy = h * 0.44, s = w / 512;
      g.fillStyle = "#56604f"; g.beginPath(); g.moveTo(w * 0.08, h); g.quadraticCurveTo(w * 0.15, h * 0.68, cx, h * 0.66); g.quadraticCurveTo(w * 0.85, h * 0.68, w * 0.92, h); g.fill(); g.strokeStyle = INK; g.lineWidth = 3 * s; g.stroke();   // rag tunic
      g.strokeStyle = "rgba(20,15,10,.5)"; for (let i = 0; i < 8; i++) { g.beginPath(); const x = w * (0.18 + r() * 0.64); g.moveTo(x, h * 0.78); g.lineTo(x + (r() - 0.5) * 30 * s, h); g.stroke(); }
      g.fillStyle = "#c79c7c"; g.fillRect(cx - 34 * s, cy + 70 * s, 68 * s, 60 * s);   // neck
      g.fillStyle = "#d1a585"; g.beginPath(); g.ellipse(cx, cy, 92 * s, 118 * s, 0, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 3 * s; g.stroke();   // face
      g.fillStyle = "rgba(120,60,40,.18)"; g.beginPath(); g.ellipse(cx - 46 * s, cy + 22 * s, 26 * s, 18 * s, 0, 0, TAU); g.ellipse(cx + 46 * s, cy + 22 * s, 26 * s, 18 * s, 0, 0, TAU); g.fill();   // weathered cheeks
      g.fillStyle = "#8a6237"; g.beginPath(); g.moveTo(cx - 98 * s, cy - 10 * s); g.quadraticCurveTo(cx - 100 * s, cy - 140 * s, cx, cy - 132 * s); g.quadraticCurveTo(cx + 100 * s, cy - 140 * s, cx + 98 * s, cy - 10 * s); g.quadraticCurveTo(cx + 70 * s, cy - 92 * s, cx, cy - 92 * s); g.quadraticCurveTo(cx - 70 * s, cy - 92 * s, cx - 98 * s, cy - 10 * s); g.fill(); g.stroke();   // hair
      g.fillStyle = "#8a6237"; g.beginPath(); g.moveTo(cx - 80 * s, cy + 20 * s); g.quadraticCurveTo(cx - 70 * s, cy + 150 * s, cx, cy + 190 * s); g.quadraticCurveTo(cx + 70 * s, cy + 150 * s, cx + 80 * s, cy + 20 * s); g.quadraticCurveTo(cx + 40 * s, cy + 70 * s, cx, cy + 64 * s); g.quadraticCurveTo(cx - 40 * s, cy + 70 * s, cx - 80 * s, cy + 20 * s); g.fill(); g.stroke();   // beard
      for (const bx of [-22, 22]) { g.fillStyle = "#7a5530"; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(cx + bx * s, cy + (150 + k * 22) * s, 11 * s, 12 * s, 0, 0, TAU); g.fill(); g.stroke(); } g.fillStyle = "#c9a35a"; g.fillRect(cx + bx * s - 9 * s, cy + 255 * s, 18 * s, 8 * s); }   // braids + rings
      g.fillStyle = "#c79c7c"; g.beginPath(); g.moveTo(cx - 10 * s, cy - 8 * s); g.lineTo(cx - 14 * s, cy + 34 * s); g.lineTo(cx + 12 * s, cy + 36 * s); g.closePath(); g.fill(); g.stroke();   // nose
      for (const ex of [-38, 38]) { g.fillStyle = "#efe6d6"; g.beginPath(); g.ellipse(cx + ex * s, cy - 12 * s, 15 * s, 8 * s, 0, 0, TAU); g.fill(); g.fillStyle = "#4a6a7a"; g.beginPath(); g.arc(cx + ex * s + 2 * s, cy - 11 * s, 6 * s, 0, TAU); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(cx + ex * s + 2 * s, cy - 11 * s, 2.6 * s, 0, TAU); g.fill();
        g.strokeStyle = INK; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(cx + ex * s - 16 * s, cy - 18 * s); g.quadraticCurveTo(cx + ex * s, cy - 24 * s, cx + ex * s + 16 * s, cy - 18 * s); g.stroke();   // tired lids
        g.strokeStyle = "rgba(90,50,30,.45)"; g.lineWidth = 2 * s; g.beginPath(); g.moveTo(cx + ex * s - 12 * s, cy - 1 * s); g.quadraticCurveTo(cx + ex * s, cy + 4 * s, cx + ex * s + 12 * s, cy - 1 * s); g.stroke();
        g.strokeStyle = "#6a4626"; g.lineWidth = 7 * s; g.beginPath(); g.moveTo(cx + ex * s - 20 * s, cy - 36 * s); g.quadraticCurveTo(cx + ex * s, cy - 44 * s, cx + ex * s + 20 * s, cy - 34 * s); g.stroke(); }   // brows
      g.strokeStyle = "#8b3a2a"; g.lineWidth = 4 * s; g.beginPath(); g.moveTo(cx + 52 * s, cy - 58 * s); g.lineTo(cx + 66 * s, cy + 18 * s); g.stroke();   // the scar
      g.strokeStyle = INK; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(cx - 22 * s, cy + 58 * s); g.quadraticCurveTo(cx, cy + 66 * s, cx + 22 * s, cy + 58 * s); g.stroke();   // a small kind smile
      finish(g, r, w, h, 0.55);
    },
    "nc1-letter"(g, r, w, h) {   // a sealed letter on a traveller's knee by a small campfire; the seal glows like an ember
      sky(g, w, h, [[0, "#06070d"], [0.6, "#151622"], [1, "#0b0807"]]); stars(g, r, w, h, 120);
      ridge(g, r, w, h, h * 0.5, h * 0.16, "#1b2032", { snow: "rgba(170,180,210,.35)", peaky: 1, rim: "rgba(140,150,190,.3)" }); pines(g, r, w, h * 0.62, 28, "#07090d", 1.3);
      const fx = w * 0.26, fy = h * 0.86; glow(g, fx, fy - h * 0.05, w * 0.45, "rgba(255,120,40,A)", 0.3);
      g.fillStyle = "#2a1c12"; for (let i = 0; i < 5; i++) { g.save(); g.translate(fx, fy); g.rotate(-1 + i * 0.5); g.fillRect(-w * 0.05, -h * 0.008, w * 0.1, h * 0.016); g.restore(); }
      fire(g, fx, fy, w / 640); embers(g, r, w, h, 40, 0.45, 0.85);
      g.fillStyle = "#2b2721"; g.beginPath(); g.moveTo(w * 0.4, h); g.quadraticCurveTo(w * 0.52, h * 0.6, w * 0.8, h * 0.62); g.quadraticCurveTo(w * 0.98, h * 0.66, w, h * 0.8); g.lineTo(w, h); g.fill(); g.strokeStyle = "rgba(255,150,70,.35)"; g.lineWidth = w / 500; g.stroke();   // knee + cloak, lit edge
      g.save(); g.translate(w * 0.66, h * 0.66); g.rotate(-0.12);   // the letter
      g.fillStyle = "#e6d6ae"; g.fillRect(-w * 0.12, -h * 0.07, w * 0.24, h * 0.14); g.strokeStyle = INK; g.lineWidth = w / 640; g.strokeRect(-w * 0.12, -h * 0.07, w * 0.24, h * 0.14);
      g.strokeStyle = "rgba(120,95,60,.5)"; g.beginPath(); g.moveTo(-w * 0.12, -h * 0.07); g.lineTo(0, h * 0.01); g.lineTo(w * 0.12, -h * 0.07); g.stroke();
      g.fillStyle = "rgba(255,130,60,.18)"; g.fillRect(-w * 0.12, -h * 0.07, w * 0.24, h * 0.14);
      glow(g, 0, h * 0.01, w * 0.07, "rgba(255,90,30,A)", 0.9); g.fillStyle = "#b3261a"; g.beginPath(); g.arc(0, h * 0.01, w * 0.018, 0, TAU); g.fill(); g.fillStyle = "#ffb070"; g.beginPath(); g.arc(0, h * 0.01, w * 0.007, 0, TAU); g.fill(); g.restore();
      g.fillStyle = "#c49a7a"; g.beginPath(); g.ellipse(w * 0.58, h * 0.72, w * 0.025, h * 0.035, -0.4, 0, TAU); g.fill();   // a hand on it
      finish(g, r, w, h, 0.7);
    },
    "nc1-mask-map"(g, r, w, h) {   // inside a cracked mirror mask: a hand-drawn map with little doors inked where gates opened
      g.fillStyle = "#0c0b0d"; g.fillRect(0, 0, w, h);
      const cx = w * 0.5, cy = h * 0.52, rx = w * 0.36, ry = h * 0.44;
      g.save(); g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.clip();
      g.fillStyle = lin(g, 0, cy - ry, 0, cy + ry, [[0, "#d9caa2"], [1, "#b6a277"]]); g.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
      g.strokeStyle = "rgba(70,50,30,.75)"; g.lineWidth = w / 520; g.beginPath(); let a0 = 0; for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU, rr = 0.7 + Math.sin(a * 5 + 1) * 0.08 + r() * 0.05; const px = cx + Math.cos(a) * rx * rr, py = cy + Math.sin(a) * ry * rr * 0.9; i ? g.lineTo(px, py) : g.moveTo(px, py); a0 = a; } g.closePath(); g.stroke();   // coastline
      g.fillStyle = "rgba(90,70,45,.5)"; for (let i = 0; i < 26; i++) { const x = cx + (r() - 0.5) * rx * 1.1, y = cy + (r() - 0.5) * ry * 1.1; g.beginPath(); g.moveTo(x, y - h * 0.02); g.lineTo(x - w * 0.01, y); g.lineTo(x + w * 0.01, y); g.fill(); }   // mountains
      g.strokeStyle = "rgba(60,90,120,.6)"; for (let i = 0; i < 4; i++) { g.beginPath(); let x = cx + (r() - 0.5) * rx, y = cy - ry * 0.5; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * w * 0.05; y += ry * 0.16; g.lineTo(x, y); } g.stroke(); }   // rivers
      for (let i = 0; i < 9; i++) { const x = cx + (r() - 0.5) * rx * 1.2, y = cy + (r() - 0.5) * ry * 1.2, s = w / 520; g.fillStyle = "#3a1d12"; g.fillRect(x - 5 * s, y - 9 * s, 10 * s, 13 * s); g.beginPath(); g.arc(x, y - 9 * s, 5 * s, Math.PI, 0); g.fill(); g.fillStyle = "#c2381e"; g.beginPath(); g.arc(x + 2 * s, y - 2 * s, 1.4 * s, 0, TAU); g.fill(); }   // little inked doors
      g.fillStyle = "rgba(70,45,25,.7)"; g.font = `${Math.round(w / 48)}px Georgia`; for (let i = 0; i < 10; i++) g.fillText("ᚱᚢᚾ".charAt(i % 3) + "ᛟᚦ".charAt(i % 2), cx - rx * 0.9 + (i % 5) * rx * 0.42, i < 5 ? cy - ry * 0.85 : cy + ry * 0.9);   // runes in the margin
      g.restore();
      g.strokeStyle = "#9aa2ad"; g.lineWidth = w / 60; g.beginPath(); g.ellipse(cx, cy, rx + w / 120, ry + w / 120, 0, 0, TAU); g.stroke();   // the mask's silver rim
      g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = w / 400; g.beginPath(); g.ellipse(cx, cy, rx + w / 70, ry + w / 70, 0, -2.6, -1.2); g.stroke();
      g.strokeStyle = "rgba(20,20,25,.9)"; g.lineWidth = w / 360; g.beginPath(); let x = cx + rx * 0.2, y = cy - ry; g.moveTo(x, y); for (let i = 0; i < 9; i++) { x += (r() - 0.4) * w * 0.05; y += ry * 0.22; g.lineTo(x, y); } g.stroke();   // the crack
      for (const ex of [-0.38, 0.38]) { g.fillStyle = "rgba(10,10,12,.8)"; g.beginPath(); g.ellipse(cx + rx * ex, cy - ry * 0.18, rx * 0.12, ry * 0.07, 0, 0, TAU); g.fill(); }   // eye holes
      finish(g, r, w, h, 0.65);
    },
  };

  /* realm-avatar silhouettes, one motif and colour per prince (used when no foe painting fits) */
  const AVATAR = {
    vaskareth: ["#3a3346", "#d9c8a8", "masks"], ourgrim: ["#3a2a1c", "#c98a4a", "maw"], morrowane: ["#20262e", "#c9b36a", "ledger"],
    kaelhurn: ["#3a160c", "#ffb040", "crown"], ithrael: ["#1c2a3a", "#bfe4ff", "still"], nhal: ["#e8e4dc", "#6b6660", "blank"],
  };
  function avatar(g, w, h, prince) {
    const [bg, hi, motif] = AVATAR[prince] || AVATAR.nhal, r = rnd("avatar-" + prince), cx = w / 2, s = w / 512;
    g.fillStyle = lin(g, 0, 0, 0, h, [[0, bg], [1, "#050404"]]); g.fillRect(0, 0, w, h);
    glow(g, cx, h * 0.45, w * 0.5, "rgba(255,240,220,A)", 0.18);
    g.fillStyle = prince === "nhal" ? "#f6f3ec" : "#0d0b0a"; g.beginPath(); g.moveTo(cx - 150 * s, h); g.quadraticCurveTo(cx - 170 * s, h * 0.45, cx - 60 * s, h * 0.28); g.quadraticCurveTo(cx, h * 0.12, cx + 60 * s, h * 0.28); g.quadraticCurveTo(cx + 170 * s, h * 0.45, cx + 150 * s, h); g.fill();
    g.strokeStyle = hi; g.lineWidth = 3 * s; g.stroke();
    g.fillStyle = hi; g.strokeStyle = hi;
    if (motif === "masks") for (let i = 0; i < 14; i++) { const x = cx + (r() - 0.5) * 220 * s, y = h * (0.3 + r() * 0.5); g.beginPath(); g.ellipse(x, y, 14 * s, 18 * s, 0, 0, TAU); g.fill(); g.fillStyle = "#0d0b0a"; g.beginPath(); g.arc(x, y + 4 * s, 7 * s, 0.2, Math.PI - 0.2); g.lineWidth = 2 * s; g.stroke(); g.fillStyle = hi; }
    else if (motif === "maw") { g.beginPath(); g.ellipse(cx, h * 0.5, 70 * s, 46 * s, 0, 0, TAU); g.fillStyle = "#1a0a05"; g.fill(); g.fillStyle = hi; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.beginPath(); g.moveTo(cx + Math.cos(a) * 70 * s, h * 0.5 + Math.sin(a) * 46 * s); g.lineTo(cx + Math.cos(a) * 50 * s, h * 0.5 + Math.sin(a) * 30 * s); g.lineTo(cx + Math.cos(a + 0.2) * 70 * s, h * 0.5 + Math.sin(a + 0.2) * 46 * s); g.fill(); } }
    else if (motif === "ledger") { g.fillStyle = "#d8c9a0"; g.fillRect(cx - 90 * s, h * 0.45, 180 * s, 110 * s); g.strokeStyle = "#2a2418"; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(cx - 80 * s, h * 0.45 + (12 + i * 11) * s); g.lineTo(cx + 80 * s, h * 0.45 + (12 + i * 11) * s); g.stroke(); } g.fillStyle = hi; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(cx + (r() - 0.5) * 200 * s, h * (0.25 + r() * 0.2), 6 * s, 0, TAU); g.fill(); } }
    else if (motif === "crown") { glow(g, cx, h * 0.3, 160 * s, "rgba(255,140,40,A)", 0.7); for (let i = 0; i < 7; i++) { const x = cx - 90 * s + i * 30 * s; g.beginPath(); g.moveTo(x, h * 0.3); g.lineTo(x + 15 * s, h * (0.18 - r() * 0.06)); g.lineTo(x + 30 * s, h * 0.3); g.fill(); } }
    else if (motif === "still") { g.strokeStyle = hi; g.lineWidth = 2 * s; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(cx, h * 0.45, (60 + i * 26) * s, 0, TAU); g.stroke(); } snowfall(g, r, w, h, 120, 0.8); }
    else { g.strokeStyle = "rgba(90,85,80,.4)"; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(cx - 120 * s, h * (0.3 + i * 0.05)); g.lineTo(cx + 120 * s, h * (0.3 + i * 0.05)); g.stroke(); } }
    finish(g, r, w, h, 0.6);
  }

  /* trinket trophy icon (a fang on a cord), drawn small and crisp */
  function trophyIcon(g, w, h) {
    const s = w / 128;
    g.strokeStyle = "#6a4a2a"; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(24 * s, 18 * s); g.quadraticCurveTo(64 * s, 46 * s, 104 * s, 18 * s); g.stroke();
    g.fillStyle = "#e9dfc6"; g.beginPath(); g.moveTo(52 * s, 40 * s); g.quadraticCurveTo(48 * s, 80 * s, 66 * s, 116 * s); g.quadraticCurveTo(80 * s, 76 * s, 76 * s, 40 * s); g.closePath(); g.fill();
    g.strokeStyle = INK; g.lineWidth = 3 * s; g.stroke();
    g.strokeStyle = "rgba(120,100,70,.6)"; g.lineWidth = 2 * s; g.beginPath(); g.moveTo(58 * s, 52 * s); g.quadraticCurveTo(58 * s, 82 * s, 66 * s, 104 * s); g.stroke();
    g.fillStyle = "#c9a35a"; g.fillRect(52 * s, 36 * s, 24 * s, 8 * s); g.strokeStyle = INK; g.strokeRect(52 * s, 36 * s, 24 * s, 8 * s);
  }

  return {
    keys: () => Object.keys(DRAW),
    has: (k) => Object.prototype.hasOwnProperty.call(DRAW, k),
    draw(g, w, h, key) { const r = rnd(key); DRAW[key](g, r, w, h); },
    mood, avatar, trophyIcon,
  };
})();
if (typeof module !== "undefined") module.exports = P1ART;
