"""Crafting mini-games (mg_craft.js + mg_craftview.js on mgcore.js) on a phone and a PC, in English and Polish.
Usage:  node serve.js 8908 ../game &   then   python3 mgcraft_ui.py 8908      (prints RESULT OK)

Phone (412x915, touch): every game is played with real touch pointer events: the bellows handle is PULLED, blows are
touch-and-pull on the outline, the fold and every cut, glyph, rune and whetstone pass are TRACED, the slag is SKIMMED out
over the rim, facets are SWIPED, the pestle GRINDS round, the dropper bulb is PULLED, ingredients are DRAGGED into the
flask, soul light is DRAGGED from the gem. PC (1280x800, mouse + keys): the bellows and dropper take the mouse WHEEL,
blows are aimed with the mouse (1 2 3 weights) and clicked, the quench is tilted with the mouse and plunged with Space,
facets are CLICKED mark to mark, runes are TYPED with direction keys, soul light is CLICKED onto slots.
A careful answer must grade Great or better, a careless one Rough or Botched; nothing ends by itself (no clock); Auto
gives Good; crafting through CG.run (the forge, ?craftgame) opens #craftgame and hands a grade back.
Screenshots go to $SHOTS (default: a temp folder), never into the repo."""
import asyncio, sys, os, tempfile
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8908"
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
OUT = os.environ.get("SHOTS") or os.path.join(tempfile.gettempdir(), "rotn_mgcraft"); os.makedirs(OUT, exist_ok=True)
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)

HELP = """() => {
  const C = MGCORE;
  window.__ct = {
    ov: () => document.querySelector('.mcg:not(.hit)'),
    pz: () => { const o = __ct.ov(); return o && o._mg ? o._mg.puzzle : null; },
    v: () => { const o = __ct.ov(); return o && o._view ? o._view() : null; },
    px: (x, y) => { const s = __ct.ov().querySelector('svg.mcg-svg'), r = s.getBoundingClientRect(), vb = s.viewBox.baseVal; return [r.left + (x - vb.x) / vb.width * r.width, r.top + (y - vb.y) / vb.height * r.height]; },
    ev: (t, p, o = {}) => { const [cx, cy] = __ct.px(p[0], p[1]); __ct.ov().dispatchEvent(new PointerEvent(t, Object.assign({ pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: cx, clientY: cy, bubbles: true, cancelable: true, button: 0, buttons: t === 'pointerup' ? 0 : 1 }, o))); },
    dense: (pts, step = 1.4) => { const out = [pts[0]]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return out; },
    stroke: (pts, mouse) => { const o = mouse ? { pointerType: 'mouse', pointerId: 1 } : {}; const d = __ct.dense(pts); __ct.ev('pointerdown', d[0], o); for (const p of d.slice(1)) __ct.ev('pointermove', p, o); __ct.ev('pointerup', d[d.length - 1], o); },
    click: (p, btn = 0) => { const o = { pointerType: 'mouse', pointerId: 1, button: btn, buttons: btn === 2 ? 2 : 1 }; __ct.ev('pointerdown', p, o); __ct.ev('pointerup', p, Object.assign({}, o, { buttons: 0 })); },
    hover: (p) => __ct.ev('pointermove', p, { pointerType: 'mouse', pointerId: 1, buttons: 0 }),
    wheel: (p, dy) => { const [cx, cy] = __ct.px(p[0], p[1]); __ct.ov().dispatchEvent(new WheelEvent('wheel', { deltaY: dy, clientX: cx, clientY: cy, bubbles: true, cancelable: true })); },
    key: (code, key) => { dispatchEvent(new KeyboardEvent('keydown', { code, key: key || code, bubbles: true, cancelable: true })); dispatchEvent(new KeyboardEvent('keyup', { code, key: key || code, bubbles: true, cancelable: true })); },
    btn: (id) => { const b = __ct.ov().querySelector(`.mcg-acts [data-a="${id}"]`); if (b && !b.disabled) { b.click(); return true; } return false; },
    start: (k, g, pc) => { window.__r = null; document.querySelectorAll('.mcg').forEach((e) => e.remove()); localStorage.setItem('rotn_mgtips', '{}');
      MGCORE.play(MGCRAFT.GAMES[k], document.body, g, { label: 'Test', w: 1, pc, id: 'craftgame', cls: 'mcg-ov mcg-craft', hold: false, rnd: MGCORE.rng(5) }).then((r) => { window.__r = r; }); },
    /* the forge: the spot on the outline with the most metal still to move (what a sensible smith does) */
    forgeSpot: () => { const z = __ct.pz(), v = __ct.v(), errs = v.cur.map((c, i) => Math.hypot(c[0] - z.tgt[i][0], c[1] - z.tgt[i][1])); let k = 0, best = -1;
      z.tgt.forEach((t, i) => { let s = 0; v.cur.forEach((c, j) => { const d = Math.hypot(t[0] - c[0], t[1] - c[1]); s += errs[j] * Math.exp(-(d * d) / 180); }); if (s > best) { best = s; k = i; } });
      return { p: z.tgt[k], wt: Math.max(0.1, Math.min(1, errs[k] / 12)) }; },
  };
}"""
KEY_CODE = {"W": "KeyW", "A": "KeyA", "S": "KeyS", "D": "KeyD", "Q": "KeyQ", "E": "KeyE", "Z": "KeyZ", "C": "KeyC", "Space": "Space", "Enter": "Enter",
            "1": "Digit1", "2": "Digit2", "3": "Digit3", "R": "KeyR", "Shift": "ShiftLeft"}

async def ev(pg, js, *a):
    return await pg.evaluate(js, *a) if a else await pg.evaluate(js)

async def result(pg, ms=8000):
    for _ in range(ms // 100):
        r = await pg.evaluate("window.__r")
        if r: return r
        await pg.wait_for_timeout(100)
    return None

async def shot(pg, name):
    try: await pg.screenshot(path=os.path.join(OUT, name + ".png"), timeout=60000)
    except Exception: print("note: screenshot skipped", name, flush=True)

async def advance(pg, was, ms=1600):
    """wait until the game moves on to the next glyph / rune (its little flourish takes a moment)"""
    for _ in range(ms // 50):
        v = await pg.evaluate("() => __ct.v()")
        if not v or v.get("i") != was or v.get("phase") not in (None, "trace"): return
        await pg.wait_for_timeout(50)

async def key(pg, k):
    await pg.evaluate("([c, k]) => __ct.key(c, k)", [KEY_CODE.get(k, k), " " if k == "Space" else k])
    await pg.wait_for_timeout(40)

# ------------------------------------------------------------------ the games, played
async def forge(pg, pc, good):
    z = await ev(pg, "() => { const z = __ct.pz(); return { target: z.target, folds: z.folds, blows: z.blows }; }")
    async def heat():
        for _ in range(40):
            v = await ev(pg, "() => __ct.v()")
            need = z["target"] - v["h"]
            if need < (0.012 if good else 9): break
            if pc:
                if need < 0.02: break
                await ev(pg, "() => __ct.wheel([80, 50], 100)")
            else:
                air = max(0.06, min(1, need / 0.16 * 0.92))
                await ev(pg, "(a) => __ct.stroke([[18, 64], [18, 64 + a * 22]])", air)
            await pg.wait_for_timeout(60)
        if pc: await key(pg, "Enter")
        else: await ev(pg, "() => __ct.btn('out')")
        await pg.wait_for_timeout(120)
    await heat()
    v = await ev(pg, "() => __ct.v()")
    if v["phase"] == "fold":
        for _ in range(z["folds"] if good else 0):
            await ev(pg, "() => __ct.stroke(__ct.v().fold)")
            await pg.wait_for_timeout(320)
        if pc: await key(pg, "Enter")
        else: await ev(pg, "() => __ct.btn('fdone')")
        await pg.wait_for_timeout(100)
    ok((await ev(pg, "() => __ct.v().phase")) == "hammer", "forge: on to the anvil")
    for b in range(z["blows"] - 1 if good else 4):
        v = await ev(pg, "() => __ct.v()")
        if v["phase"] != "hammer": break
        if good and v["h"] < z["target"] - 0.09:
            if pc: await key(pg, "R")
            else: await ev(pg, "() => __ct.btn('reheat')")
            await pg.wait_for_timeout(80); await heat(); continue
        if good and v["err"] < 0.012: break
        sp = await ev(pg, "() => __ct.forgeSpot()") if good else {"p": [80, 18 + b * 3], "wt": 1}
        if pc:
            await key(pg, "1" if sp["wt"] < 0.33 else "2" if sp["wt"] < 0.7 else "3")
            await ev(pg, "(p) => { __ct.hover(p); __ct.click(p); }", sp["p"])
        else:
            await ev(pg, "(s) => __ct.stroke([s.p, [s.p[0], s.p[1] + s.wt * 22]])", sp)
        await pg.wait_for_timeout(330)
    blows = await ev(pg, "() => __ct.v().blows")
    ok(blows >= 3 or not good, f"forge: blows land ({blows})")
    await shot(pg, f"forge_{'pc' if pc else 'phone'}_{'good' if good else 'bad'}")
    if pc: await key(pg, "Enter")
    else: await ev(pg, "() => __ct.btn('water')")
    await pg.wait_for_timeout(250)
    ok((await ev(pg, "() => __ct.v().phase")) == "quench", "forge: over the barrel")
    if good:
        if pc: await ev(pg, "() => __ct.hover([80, 40])")
        else: await ev(pg, "() => { const a = __ct.v().ang; __ct.stroke([[80, 40], [80 + (90 - a) / 1.6, 40]]); }")
        await pg.wait_for_timeout(1800)   # hold still: the sway settles
    else:
        await ev(pg, "() => __ct.stroke([[80, 40], [80 + 40 / 1.6, 40]])") if not pc else await ev(pg, "() => __ct.hover([110, 40])")
    if pc: await key(pg, "Space")
    else: await ev(pg, "() => __ct.btn('plunge')")

async def smelt(pg, pc, good):
    if not good:
        await ev(pg, "() => { __ct.stroke([[50, 54], [52, 56]]); __ct.btn('pour'); }"); return
    for _ in range(12):
        v = await ev(pg, "() => __ct.v()")
        if not v or not v["left"]: break
        path = await ev(pg, """() => { const L = __ct.v().left.slice().sort((a, b) => Math.hypot(b[0] - 50, b[1] - 54) - Math.hypot(a[0] - 50, a[1] - 54));
          const a = L[0], b = L.slice(1).sort((p, q) => Math.hypot(p[0] - a[0], p[1] - a[1]) - Math.hypot(q[0] - a[0], q[1] - a[1]))[0];
          const pts = b ? [[b[0], b[1]], [a[0], a[1]]] : [[a[0], a[1]]]; const ang = Math.atan2(a[1] - 54, a[0] - 50); pts.push([50 + Math.cos(ang) * 41, 54 + Math.sin(ang) * 41]); return pts; }""")
        if pc and _ == 0:   # keys: Space dips, arrows move, Space lifts
            await key(pg, "Space"); await key(pg, "Space"); await ev(pg, "(p) => __ct.stroke(p, true)", path)
        else:
            await ev(pg, "([p, m]) => __ct.stroke(p, m)", [path, pc])
        await pg.wait_for_timeout(120)
        if await ev(pg, "() => !!window.__r"): return

async def tan(pg, pc, good):
    if pc: await ev(pg, "() => dispatchEvent(new KeyboardEvent('keydown', { code: 'ShiftLeft', key: 'Shift', bubbles: true }))")
    await ev(pg, """([good, pc]) => { const t = __ct.pz().tpl.strokes[0]; __ct.stroke(good ? t : t.map(([x, y], i) => [x + Math.sin(i) * 14, y + Math.cos(i * 1.3) * 14]), pc); }""", [good, pc])

async def facet(pg, pc, good):
    if pc:
        await ev(pg, "(good) => { for (const p of __ct.pz().pts) __ct.click(good ? p : [p[0] + 9, p[1] - 8]); }", good)
    else:
        n = await ev(pg, "() => __ct.pz().pts.length")
        for i in range(n - 1):
            await ev(pg, "([i, good]) => { const P = __ct.pz().pts; const a = P[i], b = P[i + 1]; __ct.stroke(good ? [a, b] : [[a[0] + 8, a[1]], [b[0], b[1] + 9]]); }", [i, good])
            await pg.wait_for_timeout(40)

async def brew(pg, pc, good):
    z = await ev(pg, "() => { const z = __ct.pz(); return { turns: z.turns, line: z.line, order: z.order, ids: z.ids }; }")
    t = z["turns"] if good else z["turns"] + 2.5
    await ev(pg, "([t, m]) => { const pts = []; for (let a = 0; a <= t * 360; a += 6) pts.push([50 + Math.cos(a * Math.PI / 180) * 19.5, 50 + Math.sin(a * Math.PI / 180) * 19.5]); __ct.stroke(pts, m); }", [t, pc])
    if pc: await key(pg, "Enter")
    else: await ev(pg, "() => __ct.btn('next')")
    await pg.wait_for_timeout(100)
    line = z["line"] if good else z["line"] + 3
    while True:
        have = await ev(pg, "() => __ct.v().drops")
        need = line - have
        if need < 0.2: break
        if pc and need > 1.2: await ev(pg, "() => __ct.wheel([50, 40], 100)")
        else:
            d = 1 if need > 3 else max(0.03, min(1, ((need - 0.4) / 2.6) ** (1 / 1.3))) if need > 0.42 else 0.03
            if d <= 0.03: break
            await ev(pg, "([d, m]) => __ct.stroke([[50, 10], [50, 10 + d * 20]], m)", [d, pc])
        await pg.wait_for_timeout(60)
    if pc: await key(pg, "Enter")
    else: await ev(pg, "() => __ct.btn('next')")
    await pg.wait_for_timeout(120)
    if z["order"]:
        order = z["order"] if good else list(reversed(z["order"]))
        for id_ in order:
            i = z["ids"].index(id_); x = 12 + i * (76 / max(1, len(z["ids"]) - 1))
            if pc: await ev(pg, "(x) => __ct.hover([x, 10])", x); await key(pg, "Space")
            else: await ev(pg, "(x) => __ct.stroke([[x, 10], [50, 60]])", x)
            await pg.wait_for_timeout(80)

async def enchant(pg, pc, good):
    n = await ev(pg, "() => __ct.pz().glyphs.length")
    for i in range(n):
        await ev(pg, """([good, pc]) => { const z = __ct.pz(), v = __ct.v(), g = z.glyphs[v.i], [k, cx, cy] = v.map;
          for (const st of g.strokes) __ct.stroke(st.map(([x, y], j) => [cx + (x - 50) * k + (good ? 0 : Math.sin(j * 2) * 8), cy + (y - 50) * k + (good ? 0 : 7)]), pc); }""", [good, pc])
        await advance(pg, i)
    if await ev(pg, "() => __ct.v().phase") == "link":
        await ev(pg, "([good, pc]) => { const s = __ct.pz().slots; __ct.stroke(good ? s : s.slice().reverse().map(([x, y]) => [x + 9, y + 9]), pc); }", [good, pc])
        await pg.wait_for_timeout(120)
    ok((await ev(pg, "() => __ct.v().phase")) == "charge", "enchant: on to the soul's light")
    want = await ev(pg, "() => __ct.pz().want")
    give = want if good else [sum(want)] + [0] * (len(want) - 1)
    for i, k in enumerate(give):
        for _ in range(k):
            if pc: await ev(pg, "(i) => __ct.click(__ct.pz().slots[i])", i)
            else: await ev(pg, "(i) => __ct.stroke([[50, 89], __ct.pz().slots[i]])", i)
            await pg.wait_for_timeout(30)
    if pc: await key(pg, "Enter")
    else: await ev(pg, "() => __ct.btn('bind')")

async def carve(pg, pc, good):
    n = await ev(pg, "() => __ct.pz().tpls.length")
    for r in range(n):
        if pc and good:   # PC: type the rune
            gl = await ev(pg, "() => __ct.pz().glyphs[__ct.v().i]")
            kod = {"U": "W", "D": "S", "L": "A", "R": "D", "UL": "Q", "UR": "E", "DL": "Z", "DR": "C", "|": "Space"}
            for d in gl: await key(pg, kod[d])
            await advance(pg, r)
        else:
            await ev(pg, """([good, pc]) => { const z = __ct.pz(), v = __ct.v(), t = z.tpls[v.i], [k, cx, cy] = v.map;
              for (const st of (good ? t.strokes : t.strokes.map((s) => s.slice().reverse()))) __ct.stroke(st.map(([x, y], j) => [cx + (x - 50) * k + (good ? 0 : 6 * Math.sin(j)), cy + (y - 50) * k + (good ? 0 : 6)]), pc); }""", [good, pc])
        await advance(pg, r)

async def whet(pg, pc, good):
    n = await ev(pg, "() => __ct.pz().passes")
    for i in range(n):
        await ev(pg, "([good, pc]) => { const b = __ct.pz().bevel; __ct.stroke(good ? b : b.slice().reverse().map(([x, y]) => [x, y + 10]), pc); }", [good, pc])
        await pg.wait_for_timeout(300)

GAMES = {
    "forge": ("{ id: 'steel_sword', skill: 40 }", forge), "smelt": ("{ value: 50 }", smelt), "tan": ("{ id: 'leather_armor' }", tan),
    "facet": ("{ id: 'gold_ring', value: 600 }", facet), "brew": ("{ ids: ['fire_salts', 'frost_salts', 'glowing_mushroom'] }", brew),
    "enchant": ("{ eff: 'fire', skill: 50, soul: 3 }", enchant), "carve": ("{ el: 'fire', dl: 'bolt', mods: ['quick'] }", carve), "whet": ("{ sub: 'weapon', skill: 40 }", whet),
}

async def play_all(b, lang, pc):
    vp = {"width": 1280, "height": 800} if pc else {"width": 412, "height": 915}
    ctx = await b.new_context(viewport=vp, has_touch=not pc, is_mobile=not pc, device_scale_factor=1)
    await ctx.add_init_script(f"localStorage.setItem('rotn_prefs', JSON.stringify({{ lang: '{lang}' }}))")
    pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(f"http://localhost:{PORT}/index.html?released&nosamples&notut&mgwait", timeout=120000); await pg.wait_for_timeout(2500)
    await pg.evaluate(HELP)
    tag = f"{'pc' if pc else 'phone'}/{lang}"
    for k, (g, fn) in GAMES.items():
        for good in (True, False):
            await pg.evaluate(f"() => __ct.start('{k}', {g}, {str(pc).lower()})"); await pg.wait_for_timeout(450)
            if good and k == "forge": await shot(pg, f"forge_{tag.replace('/', '_')}_start")
            if good:
                hint = await pg.evaluate("() => (__ct.ov().querySelector('.mcg-hint') || {}).textContent || ''")
                if lang == "pl": ok(not any(w in hint for w in (" the ", "Drag ", "Pull ", "Cut ", "Trace ", "Grind ", "Swipe ", "Carve ", "Stroke ", "Wheel ", "Click ")), f"{tag} {k}: the hint is Polish ({hint[:60]})")
                else: ok(len(hint) > 10, f"{tag} {k}: a hint ({hint[:50]})")
            try: await fn(pg, pc, good)
            except Exception as e: ok(False, f"{tag} {k}: played ({e})")
            r = await result(pg)
            if good: await shot(pg, f"{k}_{tag.replace('/', '_')}")
            gr = await pg.evaluate("(s) => MGCRAFT.gradeOf(s)", r["score"]) if r and r.get("score") is not None else None
            if good: ok(r and not r.get("auto") and gr in ("great", "masterful", "perfect"), f"{tag} {k}: careful play is {gr} ({r and round(r['score'], 2)}) {r and r.get('parts')}")
            else: ok(r and gr in ("botched", "rough"), f"{tag} {k}: careless play is {gr} ({r and round(r['score'], 2)})")
    ok(not errs, f"{tag}: no page errors {errs[:3]}")
    await ctx.close()

async def no_clock_and_auto(b):
    ctx = await b.new_context(viewport={"width": 412, "height": 915}, has_touch=True, is_mobile=True)
    pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(f"http://localhost:{PORT}/index.html?released&nosamples&notut&mgwait", timeout=120000); await pg.wait_for_timeout(2500)
    await pg.evaluate(HELP)
    for k, (g, _) in GAMES.items():
        await pg.evaluate(f"() => __ct.start('{k}', {g}, false)")
    await pg.evaluate("() => __ct.start('forge', { id: 'iron_sword' }, false)")
    await pg.wait_for_timeout(7000)
    ok(await pg.evaluate("() => !!__ct.ov() && !window.__r"), "no clock: an untouched forge is still waiting after 7 s")
    await pg.evaluate("() => __ct.ov().querySelector('.mcg-auto').click()")
    r = await result(pg, 3000)
    ok(r and r.get("auto") and await pg.evaluate("(s) => MGCRAFT.gradeOf(s)", r["score"]) == "good", "Auto gives the plain Good result")
    # the crafting path: CG.run opens #craftgame (?craftgame), Auto hands back Quick craft's grade
    await pg.goto(f"http://localhost:{PORT}/index.html?released&nosamples&notut&mgwait&craftgame", timeout=120000); await pg.wait_for_timeout(2500)
    await pg.evaluate("() => { window.__g = null; CG.run('hammer', { id: 'iron_sword', skill: 20, skillName: 'Smithing', what: 'Iron Sword' }, (g) => window.__g = g); }")
    await pg.wait_for_timeout(500)
    ok(await pg.evaluate("() => !!document.querySelector('#craftgame.mcg-forge')"), "CG.run('hammer') opens the forge as #craftgame")
    await pg.evaluate("() => document.querySelector('#craftgame .mcg-auto').click()"); await pg.wait_for_timeout(400)
    ok(await pg.evaluate("() => window.__g") == CGQ, "Auto → Quick craft's grade")
    for game, want in (("bellows", "mcg-smelt"), ("precise", "mcg-tan"), ("mix", "mcg-brew"), ("rune", "mcg-enchant"), ("temper", "mcg-whet"), ("carve", "mcg-carve")):
        await pg.evaluate(f"() => {{ window.__g = null; CG.run('{game}', {{ skill: 30, el: 'frost', dl: 'rune', ids: ['a', 'b'] }}, (g) => window.__g = g); }}"); await pg.wait_for_timeout(350)
        ok(await pg.evaluate(f"() => !!document.querySelector('#craftgame.{want}')"), f"CG.run('{game}') opens {want}")
        await pg.evaluate("() => document.querySelector('#craftgame .mcg-auto').click()"); await pg.wait_for_timeout(300)
    ok(await pg.evaluate("() => CG.pick('hammer', { id: 'leather_armor' }) === 'tan' && CG.pick('precise', { id: 'gold_ring' }) === 'facet' && CG.pick('hammer', { id: 'hunting_bow' }) === 'tan'"), "leather and wooden bows are cut, rings faceted")
    ok(not errs, f"auto/path: no page errors {errs[:3]}")
    await ctx.close()
CGQ = "good"

async def perf(b):
    """a slow phone (CPU x4): every crafting game runs about as smoothly as the fight's rune game (part 1, the yardstick)
    while it waits and while a finger works it. Frame gaps (p95) are measured in the same session, so a busy test machine
    slows the yardstick too; the hard line is max(70 ms × PERF_SCALE, 1.6 × the yardstick)."""
    ctx = await b.new_context(viewport={"width": 412, "height": 915}, has_touch=True, is_mobile=True, device_scale_factor=2.6)
    pg = await ctx.new_page()
    await pg.goto(f"http://localhost:{PORT}/index.html?released&nosamples&notut&mgwait", timeout=120000); await pg.wait_for_timeout(2500)
    await pg.evaluate(HELP)
    cdp = await ctx.new_cdp_session(pg); await cdp.send("Emulation.setCPUThrottlingRate", {"rate": float(os.environ.get("PERF_RATE", "4"))})
    MEASURE = """() => new Promise((res) => { const g = []; let last = performance.now(), t0 = last, i = 0; const o = __ct.ov();
      const pts = Array.from({ length: 40 }, (_, j) => [30 + j, 40 + Math.sin(j / 4) * 10]);   // half the time idle, half a finger moving
      const ev = (t, p) => { const s = o.querySelector('svg'), r = s.getBoundingClientRect(), vb = s.viewBox.baseVal; o.dispatchEvent(new PointerEvent(t, { pointerId: 9, pointerType: 'touch', clientX: r.left + (p[0] - vb.x) / vb.width * r.width, clientY: r.top + (p[1] - vb.y) / vb.height * r.height, bubbles: true, cancelable: true, buttons: 1 })); };
      ev('pointerdown', [97, 3]);
      const f = (t) => { g.push(t - last); last = t; if (t - t0 > 900 && i < pts.length) ev('pointermove', pts[i++]); if (t - t0 < 2000) requestAnimationFrame(f); else { ev('pointerup', [97, 3]); g.sort((a, b) => a - b); res([g[Math.floor(g.length * 0.95)] || 0, g.length]); } };
      requestAnimationFrame(f); })"""
    await pg.evaluate("() => { document.querySelectorAll('.mcg').forEach((e) => e.remove()); MGCORE.play(MGFIGHT.rune, document.body, { kind: 'rune', school: 'Destruction', spell: { school: 'Destruction', element: 'shock', level: 'Adept' } }, { cls: 'tbtime mg', label: 'x', w: 1, pc: false }); }")
    await pg.wait_for_timeout(600)
    base = await pg.evaluate(MEASURE)
    line = max(float(os.environ.get("PERF_SCALE", "1")) * 70, 1.6 * base[0])
    print(f"yardstick (fight rune game): frame gap p95 {base[0]:.0f} ms over {base[1]} frames", flush=True)
    for k, (g, _) in GAMES.items():
        await pg.evaluate(f"() => __ct.start('{k}', {g}, false)"); await pg.wait_for_timeout(600)
        gaps = await pg.evaluate(MEASURE)
        ok(gaps[0] <= line, f"slow phone {k}: frame gap p95 {gaps[0]:.0f} ms (line {line:.0f}) over {gaps[1]} frames")
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME if os.path.exists(CHROME) else None, args=["--no-sandbox"])
        only = os.environ.get("ONLY", "")   # e.g. ONLY=en-phone,auto for a quick run
        for lang, pc in (("en", False), ("en", True), ("pl", False), ("pl", True)):
            if not only or f"{lang}-{'pc' if pc else 'phone'}" in only: await play_all(b, lang, pc)
        if not only or "auto" in only: await no_clock_and_auto(b)
        if not only or "perf" in only: await perf(b)
        await b.close()
    print("RESULT", "OK" if not fails else f"{len(fails)} FAILED", flush=True)
    sys.exit(1 if fails else 0)

if __name__ == "__main__": asyncio.run(main())
