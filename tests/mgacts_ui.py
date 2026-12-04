"""Activity mini-games (mini-game rework part 4) on a phone and a PC, in English and Polish.
Usage:  node serve.js 8911 ../game &   then   python3 mgacts_ui.py 8911      (prints RESULT OK)

Every game is played through its real controls on the released game (?released&nosamples):
  phone (412x915, touch pointer events): snip / ring / scrape / pull / twist / guide / pry the plants, swipe into the rock's
  cracks, drag the hunter from cover to cover and Draw, slingshot the cast and play the line (rod drag, crank circles, Pull),
  tap chords onto bars and draw the loudness, the dungeon puzzles (Step / Wait, probes, digs, an escape line), the tavern
  flick and grip.
  PC (1280x800, mouse + keys): tilt the shears with E + click, spade cuts + Enter, A / D / W for the Nirnroot, click a berry +
  direction key, arrow keys for the egg, Q / E + click into the crack, click steps + F, mouse cast + A / D / W + Space,
  number keys for chords + ↑↓ loudness, keys for the lantern lanes.
A good answer must score Good or Perfect, a sloppy one less; nothing ends by itself (no clock); the ✕ leaves; Auto gives an
average result; the hints are in the player's language. Screenshots go to $SHOTS (default a temp folder), never the repo."""
import asyncio, sys, os, tempfile
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8911"
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
OUT = os.environ.get("SHOTS") or os.path.join(tempfile.gettempdir(), "rotn_mgacts"); os.makedirs(OUT, exist_ok=True)
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)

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
    start: (def, g, pc, seed = 3) => { window.__r = null; MGCORE.play(def, document.body, g, { label: 'test', w: 1, pc, hold: false, leave: true, rnd: MGCORE.rng(seed) }).then((r) => { window.__r = r; }); },
  };
}"""
PLAN = "{plan:{cells:Array.from({length:16},(_,j)=>({kind:j<4?'ore':'stone',item:'ore_iron',hp:j<4?3:1,max:j<4?3:1,glint:true,broken:false})),swings:15,swings0:15,got:{},rnd:()=>0.9}}"
FISHG = "{water:'river',roll:()=>({id:'fish_salmon',str:2,line:1,band:[0.42,0.7],tire:1,slackR:1})}"

async def shot(pg, name):
    try: await pg.screenshot(path=os.path.join(OUT, name), timeout=60000)
    except Exception: print("note: screenshot skipped:", name, flush=True)

async def result(pg, ms=9000):
    for _ in range(ms // 100):
        r = await pg.evaluate("window.__r")
        if r: return r
        await pg.wait_for_timeout(100)
    return None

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

async def harvest(pg, tag, pc):
    for kind in ("flower", "root", "fungus", "nirn", "berry", "egg", "clam"):
        await pg.evaluate(f"__a.start(MGGATHER.harvest, {{ kind: '{kind}' }}, {str(pc).lower()})"); await pg.wait_for_timeout(450)
        if kind in ("flower", "root", "berry") and "en" in tag: await shot(pg, f"harvest_{kind}_{tag.replace('/', '_')}.png")
        if pc: await pg.evaluate(HARVEST_PC[kind])
        else: await pg.evaluate(HARVEST_TOUCH[kind], False)
        r = await result(pg)
        ok(r is not None and r["tier"] in ("perfect", "good"), f"{tag}: {kind} picked the way it wants -> {r and r['tier']} ({r and round(r['score'], 2)})")
        if not pc and kind in ("flower", "root", "nirn", "clam", "fungus", "egg"):
            await pg.evaluate(f"__a.start(MGGATHER.harvest, {{ kind: '{kind}' }}, false)"); await pg.wait_for_timeout(400)
            await pg.evaluate(HARVEST_TOUCH[kind], True); r2 = await result(pg)
            ok(r2 is not None and r is not None and r2["score"] < r["score"] - 0.15, f"{tag}: {kind} done badly scores less ({r2 and round(r2['score'], 2)})")

async def mining(pg, tag, pc):
    await pg.evaluate(f"__a.start(MGGATHER.mine, {PLAN}, {str(pc).lower()})"); await pg.wait_for_timeout(450)
    await shot(pg, f"mine_{tag.replace('/', '_')}.png")
    if pc:
        info = await pg.evaluate("() => { const z = __a.pz(), s = MGGATHER.seamOf(z, 0, 0); let a = 45; for (let i = 0; i < 60 && Math.abs(((s.ang - a + 540) % 360) - 180) > 4; i++) { __a.key('E'); a = (a + 8) % 360; } __a.hover(s.mouth); __a.tap(s.mouth, 'mouse'); return z.plan.cells[0].hp; }")
    else:
        info = await pg.evaluate("() => { const z = __a.pz(), s = MGGATHER.seamOf(z, 0, 0); __a.stroke(__a.dense([__a.polar(s.mouth[0], s.mouth[1], 12, s.ang + 180), s.mouth])); return z.plan.cells[0].hp; }")
    ok(info == 0, f"{tag}: a blow into the crack's mouth, along it, breaks the ore at once (hp left {info})")
    info = await pg.evaluate("() => { const z = __a.pz(), s = MGGATHER.seamOf(z, 1, 0); const p = [s.mouth[0] + 7, s.mouth[1] + 7]; __a.stroke(__a.dense([__a.polar(p[0], p[1], 12, s.ang + 90), p])); return z.plan.cells[1].hp; }")
    ok(info == 2, f"{tag}: a careless blow only chips it (hp left {info})")
    await pg.wait_for_timeout(1500); ok(await pg.evaluate("!!__a.ov() && !window.__r"), f"{tag}: the rock face waits for you (no clock)")
    await pg.evaluate("__a.btn('last')"); r = await result(pg)
    ok(r is not None and len(r["answer"]["blows"]) == 2, f"{tag}: Done keeps what you dug ({r and len(r['answer']['blows'])} blows)")

async def stalk(pg, tag, pc):
    await pg.evaluate(f"__a.start(MGWILD.stalk, {{ skittish: 1, sneak: 40, kind: 'arrow', art: 'deer' }}, {str(pc).lower()}, 5)"); await pg.wait_for_timeout(450)
    moves = await pg.evaluate("() => MGWILD.stalk.sim(__a.pz(), 1, MGCORE.rng(2)).moves")
    for m in moves:
        if pc:
            if m == "w": await pg.evaluate("__a.key('Space')")
            else: await pg.evaluate("(m) => __a.tap(m, 'mouse')", m)
        else:
            if m == "w": await pg.evaluate("() => { const o = document.querySelector('.mcg:not(.hit) .mgw-me').getAttribute('transform').match(/[\\d.]+/g).map(Number); __a.tap(o); }")
            else: await pg.evaluate("(m) => { const o = document.querySelector('.mcg:not(.hit) .mgw-me').getAttribute('transform').match(/[\\d.]+/g).map(Number); __a.stroke(__a.dense([o, m])); }", m)
        await pg.wait_for_timeout(30)
    if "en" in tag: await shot(pg, f"stalk_{tag.replace('/', '_')}.png")
    if pc: await pg.evaluate("__a.key('F')")
    else: await pg.evaluate("__a.btn('Draw') || __a.btn('Napnij')")
    r = await result(pg)
    ok(r is not None and r["answer"].get("shot") and r["answer"].get("sh") and r["tier"] != "poor", f"{tag}: stalked into range unseen and drew ({len(moves)} moves, {r and r['tier']})")

async def fishing(pg, tag, pc):
    await pg.evaluate(f"__a.start(MGWILD.fish, {FISHG}, {str(pc).lower()}, 4)"); await pg.wait_for_timeout(450)
    aim = await pg.evaluate("() => { const z = __a.pz(), t = MGWILD.targetOf(z, z.lies[0]), d = Math.hypot(t[0] - z.tip[0], t[1] - z.tip[1]); return [t[0] - z.wind * d * 0.045, t[1]]; }")
    if pc: await pg.evaluate("(a) => { __a.hover(a); __a.tap(a, 'mouse'); }", aim)
    else: await pg.evaluate("(a) => { const s = [80, 92], v = [(a[0] - 80) / 2.4, (a[1] + 6 - 98) / 2.4]; __a.stroke(__a.dense([s, [s[0] - v[0], s[1] - v[1]]])); }", aim)
    bit = False
    for _ in range(60):
        await pg.wait_for_timeout(100)
        bit = await pg.evaluate("(() => { const f = document.querySelector('.mcg:not(.hit) .mgw-fight'); return !!f && f.style.display !== 'none'; })()")
        if bit: break
    ok(bit, f"{tag}: the cast lands on the lie and a fish takes it")
    if "en" in tag: await shot(pg, f"fish_line_{tag.replace('/', '_')}.png")
    # play the line: the model angler's rounds through the real controls
    rounds = await pg.evaluate("() => { const z = __a.pz(); return MGWILD.fish.sim(z, 1, MGCORE.rng(1), { g: { f: { str: 2, line: 1, band: [0.42, 0.7], tire: 1, slackR: 1 } } }).rounds; }")
    for ang, turns in rounds:
        if pc:
            await pg.evaluate("([ang, turns]) => { let a = 0; while (Math.abs(a - ang) > 5) { if (a < ang) { __a.key('D'); a += 10; } else { __a.key('A'); a -= 10; } } for (let i = 0; i < turns; i++) __a.key('W'); __a.key('Space'); }", [ang, turns])
        else:
            await pg.evaluate("""([ang, turns]) => { const tip = __a.polar(80, 104, 20, -90 + ang); __a.stroke([tip, tip]);
              if (turns) { const pts = []; for (let i = 0; i <= turns * 18 + 2; i++) pts.push(__a.polar(140, 84, 8, -90 + i * 20)); __a.stroke(pts); }
              __a.tap([112, 90]); }""", [ang, turns])
        await pg.wait_for_timeout(60)
    r = await result(pg)
    ok(r is not None and r["answer"].get("over") in ("landed", "snap", "slip"), f"{tag}: the line is played round by round -> {r and r['answer'].get('over')} in {len(rounds)} rounds")

async def bard(pg, tag, pc):
    await pg.evaluate(f"__a.start(MGBARD.bard, {{ song: 'salt', tier: 2 }}, {str(pc).lower()}, 6)"); await pg.wait_for_timeout(450)
    best = await pg.evaluate("""() => { const z = __a.pz(), ids = MGBARD.CHORDS.map((c) => c.id); let top = null, tv = -99; const cur = [];
      const go = (i) => { if (i === z.n) { const p = MGBARD.points(z, cur); if (p > tv) { tv = p; top = cur.slice(); } return; } for (const id of ids) { cur[i] = id; go(i + 1); } }; go(0); return top; }""")
    if pc:
        await pg.evaluate("(b) => { b.forEach((id, i) => { __a.key(String(MGBARD.CHORDS.findIndex((c) => c.id === id) + 1)); }); __a.key('Enter'); }", best)
        await pg.wait_for_timeout(200)
        await pg.evaluate("() => { const z = __a.pz(); for (let i = 0; i < z.n; i++) { if (i) __a.key('Right'); } for (let i = z.n - 1; i >= 0; i--) { /* walk back, setting each bar */ const want = Math.round(z.dyn[i]); for (let k = 0; k < 5; k++) __a.key('Down'); for (let k = 1; k < want; k++) __a.key('Up'); if (i) __a.key('Left'); } __a.key('Enter'); }")
    else:
        await pg.evaluate("(b) => { const z = __a.pz(); b.forEach((id, i) => { __a.tap([MGBARD.barX(z, i), 64]); const t = MGBARD.CHORDS.findIndex((c) => c.id === id); __a.tap([17 + t * 25.2, 87]); }); }", best)
        if "en" in tag: await shot(pg, f"bard_compose_{tag.replace('/', '_')}.png")
        await pg.evaluate("__a.btn('Play') || __a.btn('Graj')"); await pg.wait_for_timeout(200)
        await pg.evaluate("() => { const z = __a.pz(); const pts = [[12, MGBARD.levelY(z.dyn[0])]]; for (let i = 0; i < z.n; i++) pts.push([MGBARD.barX(z, i), MGBARD.levelY(z.dyn[i])]); pts.push([150, MGBARD.levelY(z.dyn[z.n - 1])]); __a.stroke(__a.dense(pts)); }")
    r = await result(pg, 15000)
    ok(r is not None and r["score"] >= 0.75, f"{tag}: the best chords and the marked loudness -> a great show ({r and round(r['score'], 2)})")

async def dungeon(pg, tag, pc):
    for kind in ("dash", "trigger", "search", "sneak", "smash", "flee"):
        await pg.evaluate(f"__a.start(DGAMES.defOf('{kind}'), {{ seed: 77, o: {{ d: 0.4 }} }}, {str(pc).lower()})"); await pg.wait_for_timeout(450)
        if kind in ("dash", "sneak") and "en" in tag: await shot(pg, f"dungeon_{kind}_{tag.replace('/', '_')}.png")
        moves = await pg.evaluate(f"() => DGAMES.SIM['{kind}'](__a.pz().st, 1, MGCORE.rng(3))")
        for m in moves:
            k = m[0]
            if kind == "dash": await pg.evaluate("(k) => pc ? __a.key(k === 's' ? 'D' : 'Space') : __a.btn(k === 's' ? 'last' : 'first')".replace("pc", str(pc).lower()), k)
            elif kind == "sneak":
                if pc: await pg.evaluate("(k) => __a.key({ r: 'D', u: 'W', d: 'S', w: 'Space' }[k])", k)
                else: await pg.evaluate("(k) => { const c = [80, 50]; if (k === 'w') __a.tap(c); else __a.stroke(__a.dense([c, k === 'r' ? [96, 50] : k === 'u' ? [80, 36] : [80, 64]])); }", k)
            elif kind == "trigger": await pg.evaluate("(i) => __a.tap([20 + (i % 5) * 24 + 11, 8 + Math.floor(i / 5) * 20 + 9], '" + ("mouse" if pc else "touch") + "')", m[1])
            elif kind == "search": await pg.evaluate("([x, y]) => __a.tap([14 + x * 22 + 10, 6 + y * 20 + 9], '" + ("mouse" if pc else "touch") + "')", [m[1], m[2]])
            elif kind == "smash": await pg.evaluate("([x, y, a]) => { const p = [x / 10, y / 10]; __a.stroke(__a.dense([__a.polar(p[0], p[1], 12, a + 180), p])); }", [m[1], m[2], m[3]])
            elif kind == "flee": await pg.evaluate("(m) => { const pts = []; for (let i = 1; i + 1 < m.length; i += 2) pts.push([m[i] / 10, m[i + 1] / 10]); __a.stroke(__a.dense(pts, 2)); }", m)
            await pg.wait_for_timeout(25)
        r = await result(pg)
        ok(r is not None and r["score"] >= 0.5, f"{tag}: dungeon {kind}: solved through its controls -> {r and round(r['score'], 2)} ({len(moves)} moves)")

async def tavern(pg, tag, pc):
    await pg.evaluate(f"__a.start(MGTAVERN.dice, {{ vals: [6, 6, 5, 2, 1], held: [] }}, {str(pc).lower()})"); await pg.wait_for_timeout(400)
    if pc: await pg.evaluate("__a.key('Space')")
    else: await pg.evaluate("__a.stroke(__a.dense([[50, 80], [50, 30]]))")
    r = await result(pg); ok(r is not None and r["answer"].get("ok"), f"{tag}: Hearthbones: the flick throws the dice")
    for g, want in ((["W"] if pc else [[50, 80], [50, 20]], "push"), (["S"] if pc else [[50, 20], [50, 80]], "brace")):
        await pg.evaluate(f"__a.start(MGTAVERN.grip, {{ br: 6 }}, {str(pc).lower()})"); await pg.wait_for_timeout(400)
        if pc: await pg.evaluate("(k) => __a.key(k)", g[0])
        else: await pg.evaluate("(p) => __a.stroke(__a.dense(p))", g)
        r = await result(pg); ok(r is not None and r["answer"].get("m") == want, f"{tag}: Iron Grip: the gesture is the stance ({want} -> {r and r['answer'].get('m')})")

async def common(pg, tag, lang, pc):
    # nothing ends by itself; the hint speaks the player's language; ✕ leaves; Auto = average
    await pg.evaluate(f"__a.start(MGGATHER.harvest, {{ kind: 'root' }}, {str(pc).lower()})"); await pg.wait_for_timeout(5000)
    ok(await pg.evaluate("!!__a.ov() && !window.__r"), f"{tag}: nothing ends by itself (5 s later the root still waits)")
    hint = await pg.evaluate("__a.ov().querySelector('.mcg-hint').textContent")
    if lang == "pl": ok(any(w in hint.lower() for w in ("korzeni", "łopat", "pierścień", "kliknij")), f"{tag}: the hint is in Polish ({hint})")
    else: ok("root" in hint.lower() or "spade" in hint.lower(), f"{tag}: the hint is in English ({hint})")
    await pg.evaluate("document.querySelector('.mcg:not(.hit) .mcg-leave').click()"); r = await result(pg)
    ok(r is not None and r.get("cancelled") and r.get("why") == "leave", f"{tag}: the ✕ leaves at once")
    await pg.evaluate(f"__a.start(MGBARD.bard, {{ song: 'ford', tier: 1 }}, {str(pc).lower()})"); await pg.wait_for_timeout(400)
    if lang == "en": await shot(pg, f"bard_{tag.replace('/', '_')}.png")
    tb = await pg.evaluate("(()=>{const b=__a.ov().querySelector('.mcg-auto').getBoundingClientRect(); return [b.width, b.height]})()")
    ok(tb[0] >= 40 and tb[1] >= 32, f"{tag}: Auto is a real target ({tb})")
    await pg.evaluate("__a.ov().querySelector('.mcg-auto').click()"); r = await result(pg)
    ok(r is not None and r.get("auto") and abs(r["score"] - 0.5) < 1e-9, f"{tag}: Auto gives the average show")

async def run(b, lang, pc):
    tag = f"{'PC' if pc else 'phone'}/{lang}"
    vp = {"width": 1280, "height": 800} if pc else {"width": 412, "height": 915}
    ctx = await b.new_context(viewport=vp, has_touch=not pc, is_mobile=not pc, device_scale_factor=1 if pc else 2)
    await ctx.add_init_script(f"localStorage.setItem('rotn_prefs', JSON.stringify({{ lang: '{lang}' }})); localStorage.setItem('rotn_mgtips', JSON.stringify({{}}));")
    pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(f"http://localhost:{PORT}/index.html?released&nosamples&notut&mgwait", timeout=120000); await pg.wait_for_timeout(2500)
    await pg.evaluate(HELP)
    await harvest(pg, tag, pc)
    await mining(pg, tag, pc)
    await stalk(pg, tag, pc)
    await fishing(pg, tag, pc)
    await bard(pg, tag, pc)
    await dungeon(pg, tag, pc)
    await tavern(pg, tag, pc)
    await common(pg, tag, lang, pc)
    ok(not errs, f"{tag}: no page errors {errs[:3]}")
    await ctx.close()

async def main():
    async with async_playwright() as p:
        kw = {"executable_path": CHROME, "args": ["--no-sandbox"]} if os.path.exists(CHROME) else {}
        b = await p.chromium.launch(**kw)
        for lang in ("en", "pl"):
            for pc in (False, True):
                await run(b, lang, pc)
        await b.close()
    print("RESULT", "OK" if not fails else "FAIL " + "; ".join(fails))

asyncio.run(main())
