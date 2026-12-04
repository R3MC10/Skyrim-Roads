"""Shared page helpers for the activity mini-game screen tests (mgacts_ui.py, harvest_ui.py, minegame_ui.py, fishhunt_ui.py,
dungeongames_ui.py, jobsmod_ui.py): drive the shared mini-game core (mgcore.js) with real pointer and key events, and the
good answers for each game, computed from the live puzzle."""
HELP = """() => {
  window.__a = {
    ov: () => document.querySelector('.mcg:not(.hit)'),
    pz: () => { const o = document.querySelector('.mcg:not(.hit)'); return o && o._mg ? o._mg.puzzle : null; },
    px: (x, y) => { const s = document.querySelector('.mcg:not(.hit) svg.mcg-svg'), r = s.getBoundingClientRect(), vb = s.viewBox.baseVal; return [r.left + (x - vb.x) / vb.width * r.width, r.top + (y - vb.y) / vb.height * r.height]; },
    ev: (t, p, kind = 'touch', id = 7, btn = 0) => { const o = __a.ov(); const [cx, cy] = __a.px(p[0], p[1]); o.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: kind, isPrimary: true, clientX: cx, clientY: cy, button: btn, buttons: t === 'pointerup' ? 0 : 1, bubbles: true, cancelable: true })); },
    stroke: (pts, kind = 'touch') => { __a.ev('pointerdown', pts[0], kind); for (const p of pts.slice(1)) __a.ev('pointermove', p, kind); __a.ev('pointerup', pts[pts.length - 1], kind); },
    tap: (p, kind = 'touch') => __a.stroke([p, p], kind),
    hover: (p) => { const o = __a.ov(); const [cx, cy] = __a.px(p[0], p[1]); o.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, pointerType: 'mouse', clientX: cx, clientY: cy, buttons: 0, bubbles: true })); },
    key: (k) => { const code = k.length === 1 ? (/[0-9]/.test(k) ? 'Digit' + k : 'Key' + k) : k === 'Space' ? 'Space' : k === 'Enter' ? 'Enter' : 'Arrow' + k; for (const t of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(t, { code, key: k, bubbles: true })); },
    dense: (pts, step = 1.5) => { const out = [pts[0]]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return out; },
    polar: (cx, cy, r, a) => [cx + Math.cos(a * Math.PI / 180) * r, cy + Math.sin(a * Math.PI / 180) * r],
    btn: (txt) => { const b = [...document.querySelectorAll('.mcg:not(.hit) .mga-acts .mcg-btn')].find((x) => x.textContent.trim() === txt) || (() => { const all = [...document.querySelectorAll('.mcg:not(.hit) .mga-acts .mcg-btn')]; return txt === 'last' ? all[all.length - 1] : all[0]; })(); if (b) b.click(); return !!b; },
    ready: () => { const o = document.querySelector('.mcg:not(.hit)'); return !!(o && o._mg && o._mg.gate && o._mg.gate.ready); },
    start: (def, g, pc, seed = 3) => { window.__r = null; MGCORE.play(def, document.body, g, { label: 'test', w: 1, pc, hold: false, leave: true, rnd: MGCORE.rng(seed) }).then((r) => { window.__r = r; }); },
  };
}"""
PLAN = "{plan:{cells:Array.from({length:16},(_,j)=>({kind:j<4?'ore':'stone',item:'ore_iron',hp:j<4?3:1,max:j<4?3:1,glint:true,broken:false})),swings:15,swings0:15,got:{},rnd:()=>0.9}}"
FISHG = "{water:'river',roll:()=>({id:'fish_salmon',str:2,line:1,band:[0.42,0.7],tire:1,slackR:1})}"


# ---- the good answers, played through the real controls (svg units from the live puzzle)
HARVEST_TOUCH = {
  "flower": "(bad) => { const z = __a.pz(), a = z.slant + (bad ? 70 : 0), c = Math.cos(a * Math.PI / 180) * 13, s = Math.sin(a * Math.PI / 180) * 13, y = z.cut[1] + (bad ? 9 : 0), x = z.stem.reduce((b, p) => Math.abs(p[1] - y) < Math.abs(b[1] - y) ? p : b, z.stem[0])[0]; __a.stroke(__a.dense([[x - c, y - s], [x + c, y + s]])); }",
  "root": "(bad) => { const z = __a.pz(), cc = [z.c[0], z.c[1] + 8], pts = []; for (let i = 0; i <= 36; i++) { const a = i * 10; let r = 4; while (r < 48) { const p = __a.polar(cc[0], cc[1], r, a); let m = 1e9; for (const rt of z.roots) for (let k = 1; k < rt.length; k++) { const A = rt[k-1], B = rt[k], dx = B[0]-A[0], dy = B[1]-A[1], L = dx*dx+dy*dy; let t = L ? ((p[0]-A[0])*dx+(p[1]-A[1])*dy)/L : 0; t = Math.max(0, Math.min(1, t)); m = Math.min(m, Math.hypot(p[0]-A[0]-t*dx, p[1]-A[1]-t*dy)); } if (m >= z.margin) break; r += 0.5; } pts.push(__a.polar(cc[0], cc[1], bad ? 7 : r, a)); } __a.stroke(__a.dense(pts)); }",
  "fungus": "(bad) => { const z = __a.pz(); __a.stroke(__a.dense(z.seam.map(([x, y], k) => bad ? [x + Math.sin(k) * 7, y + 8] : [x, y]))); }",
  "nirn": "(bad) => { const z = __a.pz(), e = __a.polar(z.tuber[0], z.tuber[1], 30, z.lean + (bad ? 70 : 0)); __a.stroke(__a.dense([z.tuber, e])); }",
  "berry": "(bad) => { const z = __a.pz(); z.berries.forEach((b, i) => { if (!b.ripe && !bad) return; const e = __a.polar(b.x, b.y, 12, b.stalk + (bad ? 0 : 180)); __a.stroke(__a.dense([[b.x, b.y], e])); }); }",
  "egg": "(bad) => { const z = __a.pz(), g = __a.polar(z.c[0], z.c[1], 30, z.gapA + (bad ? 120 : 0)); __a.stroke(__a.dense([z.c, g, z.basket])); }",
  "clam": "(bad) => { const z = __a.pz(), s = __a.polar(z.at[0], z.at[1], -14, z.ang + (bad ? 80 : 0)); __a.stroke(__a.dense([s, bad ? [z.at[0] + 12, z.at[1] + 8] : z.at])); }",
}
HARVEST_PC = {
  "flower": "() => { const z = __a.pz(); let a = ((z.slant % 360) + 360) % 360; for (let k = 0; k < Math.round(a / 6); k++) __a.key('E'); __a.hover(z.cut); __a.tap(z.cut, 'mouse'); }",
  "root": "() => { const z = __a.pz(), cc = [z.c[0], z.c[1] + 8]; for (let i = 0; i < 30; i++) { const a = i * 12; let r = 4; while (r < 48) { const p = __a.polar(cc[0], cc[1], r, a); let m = 1e9; for (const rt of z.roots) for (let k = 1; k < rt.length; k++) { const A = rt[k-1], B = rt[k], dx = B[0]-A[0], dy = B[1]-A[1], L = dx*dx+dy*dy; let t = L ? ((p[0]-A[0])*dx+(p[1]-A[1])*dy)/L : 0; t = Math.max(0, Math.min(1, t)); m = Math.min(m, Math.hypot(p[0]-A[0]-t*dx, p[1]-A[1]-t*dy)); } if (m >= z.margin) break; r += 0.5; } __a.tap(__a.polar(cc[0], cc[1], r, a), 'mouse'); } __a.key('Enter'); }",
  "fungus": "() => { const z = __a.pz(); __a.stroke(__a.dense(z.seam), 'mouse'); }",
  "nirn": "() => { const z = __a.pz(); let a = -90; while (Math.abs(a - z.lean) > 2.5) { if (a < z.lean) { __a.key('D'); a += 5; } else { __a.key('A'); a -= 5; } } for (let k = 0; k < 8; k++) __a.key('W'); }",
  "berry": "() => { const z = __a.pz(), K = { R: 'D', DR: 'C', D: 'S', DL: 'Z', L: 'A', UL: 'Q', U: 'W', UR: 'E' }; z.berries.forEach((b) => { if (!b.ripe) return; __a.tap([b.x, b.y], 'mouse'); __a.key(K[MGCORE.dir8((b.stalk + 180) % 360)]); }); }",
  "egg": "() => { const z = __a.pz(); const go = (to) => { let p = window.__egg || z.c.slice(); for (let i = 0; i < 40 && Math.hypot(to[0] - p[0], to[1] - p[1]) > 2.5; i++) { const a = Math.atan2(to[1] - p[1], to[0] - p[0]) * 180 / Math.PI, d = MGCORE.dir8((a + 360) % 360), K = { R: 'Right', L: 'Left', U: 'Up', D: 'Down', UR: 'E', UL: 'Q', DR: 'C', DL: 'Z' }[d]; __a.key(K); p = __a.polar(p[0], p[1], 3, MGCORE.DIR_ANG[d]); } window.__egg = p; }; window.__egg = null; go(__a.polar(z.c[0], z.c[1], 30, z.gapA)); go(z.basket); }",
  "clam": "() => { const z = __a.pz(); let a = 90; while (Math.abs(((z.ang - a + 540) % 360) - 180) > 3) { __a.key('E'); a = (a + 6) % 360; } __a.hover(z.at); __a.tap(z.at, 'mouse'); }",
}


# one dungeon-puzzle move through the real controls: ([kind, move, pc]) where move is DGAMES.SIM's [key, a, b, ...]
DG_MOVE = """([kind, m, pc]) => { const k = m[0], kind2 = pc ? 'mouse' : 'touch';
  if (kind === 'dash') { if (pc) __a.key(k === 's' ? 'D' : 'Space'); else __a.btn(k === 's' ? 'last' : 'first'); }
  else if (kind === 'sneak') { if (pc) __a.key({ r: 'D', u: 'W', d: 'S', w: 'Space' }[k]); else { const c = [80, 50]; if (k === 'w') __a.tap(c); else __a.stroke(__a.dense([c, k === 'r' ? [96, 50] : k === 'u' ? [80, 36] : [80, 64]])); } }
  else if (kind === 'trigger') __a.tap([20 + (m[1] % 5) * 24 + 11, 8 + Math.floor(m[1] / 5) * 20 + 9], kind2);
  else if (kind === 'search') __a.tap([14 + m[1] * 22 + 10, 6 + m[2] * 20 + 9], kind2);
  else if (kind === 'smash') { const p = [m[1] / 10, m[2] / 10]; __a.stroke(__a.dense([__a.polar(p[0], p[1], 12, m[3] + 180), p]), kind2); }
  else if (kind === 'flee') { const pts = []; for (let i = 1; i + 1 < m.length; i += 2) pts.push([m[i] / 10, m[i + 1] / 10]); __a.stroke(__a.dense(pts, 2), kind2); } }"""
