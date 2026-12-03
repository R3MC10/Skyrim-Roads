"""Mechanical fight mini-games (mgcore.js + mg_fight.js) on a phone and a PC, in English and Polish.
Usage:  node serve.js 8925 ../game &   then   python3 mgfight_ui.py 8925      (prints RESULT OK)

Phone (412x915, touch): every game is played with real touch pointer events: a rune is TRACED along its guide, a strike is
a SWIPE that starts on an open weak spot and goes away from the guard, the bow is a hold-DRAG-release, the guard a DRAG
around the dial, the dodge a SWIPE to safe ground. PC (1280x800, mouse + keys): the rune is drawn with a MOUSE PATH and
also TYPED as a key glyph, the strike is a click + direction KEY, the bow follows the mouse, the guard is turned with Q/E +
Space, the dodge is a KEY. A good answer must grade Perfect/Good, a bad one poor; nothing ends by itself (no clock);
the Auto button gives the average result; one real fight checks the whole path (Attack → game → damage).
Screenshots go to $SHOTS (default: a temp folder), never into the repo."""
import asyncio, sys, os, tempfile, math
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8925"
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
OUT = os.environ.get("SHOTS") or os.path.join(tempfile.gettempdir(), "rotn_mgfight"); os.makedirs(OUT, exist_ok=True)
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)

HELP = """() => {
  window.__mgt = {
    ov: () => document.querySelector('.mgc:not(.hit)'),
    pz: () => { const o = document.querySelector('.mgc:not(.hit)'); return o && o._mg ? o._mg.puzzle : null; },
    /* svg units -> page px */
    px: (x, y) => { const s = document.querySelector('.mgc:not(.hit) svg.mgc-svg'), r = s.getBoundingClientRect(), vb = s.viewBox.baseVal; return [r.left + (x - vb.x) / vb.width * r.width, r.top + (y - vb.y) / vb.height * r.height]; },
    /* a touch stroke through svg points (pointer events, pointerType touch) */
    touch: (pts, id = 7) => { const o = __mgt.ov(); const ev = (t, p) => { const [cx, cy] = __mgt.px(p[0], p[1]); o.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', isPrimary: true, clientX: cx, clientY: cy, bubbles: true, cancelable: true, button: 0, buttons: t === 'pointerup' ? 0 : 1 })); };
      ev('pointerdown', pts[0]); for (const p of pts.slice(1)) ev('pointermove', p); ev('pointerup', pts[pts.length - 1]); },
    dense: (pts, step = 1.5) => { const out = [pts[0]]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return out; },
    polar: (cx, cy, r, a) => [cx + Math.cos(a * Math.PI / 180) * r, cy + Math.sin(a * Math.PI / 180) * r],
    start: (spec, pc) => { window.__r = null; localStorage.setItem('rotn_mgtips', '{}'); const x = spec(); MGCORE.play(x.def, document.body, x.g, { cls: 'tbtime mg', label: x.label, w: 1, pc, rnd: MGCORE.rng(x.seed || 3) }).then((r) => { window.__r = r; }); },
  };
}"""
SPECS = {
  "strike": "() => ({ def: MGFIGHT.strike, g: { kind: 'strike', id: 'sword', f: { e: { name: 'Bandit outlaw' } } }, label: 'Attack' })",
  "power": "() => ({ def: MGFIGHT.strike, g: { kind: 'power', id: 'warhammer', f: { e: { name: 'Draugr deathlord' } } }, label: 'Power attack' })",
  "bow": "() => ({ def: MGFIGHT.bow, g: { kind: 'aim', id: 'bow', spFrac: 1 }, label: 'Shoot' })",
  "rune": "() => ({ def: MGFIGHT.rune, g: { kind: 'rune', school: 'Destruction', spell: { school: 'Destruction', element: 'shock', level: 'Adept' } }, label: 'Lightning' })",
  "rite": "() => ({ def: MGFIGHT.rune, g: { kind: 'rune', school: 'Restoration', spell: { school: 'Restoration', kind: 'ritual' } }, label: 'Rite' })",
  "dual": "() => ({ def: MGFIGHT.rune, g: { kind: 'rune', dual: true, school: 'Alteration', spell: { school: 'Alteration', level: 'Novice' } }, label: 'Dual cast' })",
  "parry": "() => ({ def: MGFIGHT.parry, g: { kind: 'parry', foe: 'blade', clever: true }, label: 'Guard', seed: 5 })",
  "dodge": "() => ({ def: MGFIGHT.dodge, g: { kind: 'dodge', foe: 'claw' }, label: 'Dodge roll' })",
}
# answers, as JS run against the live puzzle (svg units)
STRIKE_TOUCH = """(good) => { const z = __mgt.pz(); const sp = z.spots.filter((s) => s.open === good)[0] || z.spots[0];
  const L = (z.band[0] + z.band[1]) / 2, a = good ? (z.want == null ? 0 : z.want) : ((z.want == null ? 0 : z.want) + 180);
  for (let i = 0; i < z.n; i++) { const s = z.spots.filter((x) => x.open === good)[i] || sp; __mgt.touch(__mgt.dense([[s.x, s.y], __mgt.polar(s.x, s.y, L, a)])); }
  if (z.follow) __mgt.touch(__mgt.dense([[50, 50], __mgt.polar(50, 50, L, z.followAng)]), 9); return [z.n, z.follow, z.cls]; }"""
RUNE_TOUCH = """(sloppy) => { const z = __mgt.pz(); let id = 11;
  z.tpls.forEach((t, i) => { if (z.mirror && i === 1) return; for (const st of t.strokes) { const pts = __mgt.dense(st).map(([x, y], k) => sloppy ? [x + Math.sin(k * 0.7) * 9, y + Math.cos(k * 0.5) * 9] : [x, y]); __mgt.touch(pts, id++); } });
  return z.tpls.map((t) => t.id); }"""
BOW_TOUCH = """(good) => { const z = __mgt.pz(); const drop = z.dropK * z.d * z.d, drift = z.wind * z.windK * z.d;
  const aim = good ? [z.tgt[0] - drift, z.tgt[1] - drop] : [z.tgt[0] + 30, z.tgt[1] + 30];
  // the sight starts at (50, 50) and moves 0.75x the finger: drag from a spot so it lands on the aim
  const s = [50, 80], e = [s[0] + (aim[0] - 50) / 0.75, s[1] + (aim[1] - 50) / 0.75];
  const o = __mgt.ov(); const ev = (t, p) => { const [cx, cy] = __mgt.px(p[0], p[1]); o.dispatchEvent(new PointerEvent(t, { pointerId: 3, pointerType: 'touch', isPrimary: true, clientX: cx, clientY: cy, bubbles: true, cancelable: true, buttons: 1 })); };
  ev('pointerdown', s); for (const p of __mgt.dense([s, e], 2)) ev('pointermove', p);
  return new Promise((res) => setTimeout(() => { ev('pointerup', e); res([z.d.toFixed(2), z.wind]); }, 1800)); }"""

async def shot(pg, path):
    try: await pg.screenshot(path=path, timeout=60000)
    except Exception as e: print("note: screenshot skipped (busy machine):", os.path.basename(path), flush=True)

async def solved(pg, ms=10000):
    for _ in range(ms // 100):
        r = await pg.evaluate("window.__r")
        if r: return r
        await pg.wait_for_timeout(100)
    return None

async def phone(b, lang):
    ctx = await b.new_context(viewport={"width": 412, "height": 915}, has_touch=True, is_mobile=True, device_scale_factor=2)
    pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(f"http://localhost:{PORT}/index.html?released&nosamples&notut&mgwait" + ("&lang=pl" if lang == "pl" else ""), timeout=120000); await pg.wait_for_timeout(2500)
    if lang == "pl": await pg.evaluate("(()=>{try{I18N.set('pl')}catch(e){}})()")
    await pg.evaluate(HELP)
    tag = f"phone/{lang}"
    # strike: good and bad
    for good in (True, False):
        await pg.evaluate(f"__mgt.start({SPECS['strike']}, false)"); await pg.wait_for_timeout(500)
        if good: await shot(pg, os.path.join(OUT, f"strike_phone_{lang}.png"))
        info = await pg.evaluate(STRIKE_TOUCH, good); r = await solved(pg)
        ok(r is not None and (r["tier"] in ("perfect", "good")) == good, f"{tag}: strike {'on a weak spot, away from the guard' if good else 'on armour, into the guard'} -> {r and r['tier']} ({r and round(r['score'], 2)}) {info}")
    await pg.evaluate(f"__mgt.start({SPECS['power']}, false)"); await pg.wait_for_timeout(500)
    info = await pg.evaluate(STRIKE_TOUCH, True); r = await solved(pg)
    ok(r is not None and r["tier"] in ("perfect", "good"), f"{tag}: power attack with its follow-through -> {r and r['tier']} {info}")
    # runes: a careful trace, a sloppy one, a rite (multi-stroke), a dual cast (two runes)
    for name, sloppy, want in (("rune", False, ("perfect",)), ("rune", True, ("poor", "good")), ("rite", False, ("perfect", "good")), ("dual", False, ("perfect", "good"))):
        await pg.evaluate(f"__mgt.start({SPECS[name]}, false)"); await pg.wait_for_timeout(500)
        ids = await pg.evaluate(RUNE_TOUCH, sloppy)
        if name == "rune" and not sloppy: await pg.wait_for_timeout(120); await shot(pg, os.path.join(OUT, f"rune_lit_phone_{lang}.png"))
        r = await solved(pg)
        ok(r is not None and r["tier"] in want, f"{tag}: {name} {'sloppy' if sloppy else 'traced'} {ids} -> {r and r['tier']} ({r and round(r['score'], 2)})")
        if sloppy and r: ok(r["score"] < 0.75, f"{tag}: a sloppy trace is not Perfect ({round(r['score'], 2)})")
    # bow: drag and release on the right hold-over, and far off
    for good in (True, False):
        await pg.evaluate(f"__mgt.start({SPECS['bow']}, false)"); await pg.wait_for_timeout(500)
        info = await pg.evaluate(BOW_TOUCH, good); r = await solved(pg)
        ok(r is not None and (r["tier"] != "poor") == good, f"{tag}: bow {'on target with drop and wind' if good else 'far off'} -> {r and r['tier']} ({r and round(r['score'], 2)}) {info}")
    # guard: drag the shield onto the real line (not the feint)
    await pg.evaluate(f"__mgt.start({SPECS['parry']}, false)"); await pg.wait_for_timeout(700)
    await shot(pg, os.path.join(OUT, f"parry_phone_{lang}.png"))
    info = await pg.evaluate("() => { const z = __mgt.pz(); __mgt.touch(__mgt.dense([__mgt.polar(50, 56, 20, z.A + 90), __mgt.polar(50, 56, 22, z.A + 40), __mgt.polar(50, 56, 22, z.A)], 2)); return [z.A, z.feint]; }")
    r = await solved(pg); ok(r is not None and r["tier"] == "perfect", f"{tag}: guard turned onto the blow's line -> {r and r['tier']} {info}")
    # dodge: swipe straight away from the danger
    await pg.evaluate(f"__mgt.start({SPECS['dodge']}, false)"); await pg.wait_for_timeout(500)
    await pg.evaluate("() => { const z = __mgt.pz(); __mgt.touch(__mgt.dense([[50, 55], __mgt.polar(50, 55, 20, z.D + 180)])); }")
    r = await solved(pg); ok(r is not None and r["tier"] == "perfect", f"{tag}: dodge to safe ground -> {r and r['tier']}")
    await pg.evaluate(f"__mgt.start({SPECS['dodge']}, false)"); await pg.wait_for_timeout(500)
    await pg.evaluate("() => { const z = __mgt.pz(); __mgt.touch(__mgt.dense([[50, 55], __mgt.polar(50, 55, 20, z.D)])); }")
    r = await solved(pg); ok(r is not None and r["tier"] == "poor", f"{tag}: dodge INTO the danger -> {r and r['tier']}")
    # no clock: a game left alone stays up; Auto gives the average result
    await pg.evaluate(f"__mgt.start({SPECS['rune']}, false)"); await pg.wait_for_timeout(5000)
    ok(await pg.evaluate("!!__mgt.ov() && !window.__r"), f"{tag}: nothing ends by itself (5 s later the rune still waits)")
    hint = await pg.evaluate("__mgt.ov().querySelector('.mgc-hint').textContent")
    if lang == "pl": ok("runę" in hint.lower() or "obrysuj" in hint.lower(), f"{tag}: the hint is in Polish ({hint})")
    else: ok("rune" in hint.lower(), f"{tag}: the hint is in English ({hint})")
    tb = await pg.evaluate("(()=>{const b=__mgt.ov().querySelector('.mgc-auto').getBoundingClientRect(); return [b.width, b.height]})()")
    ok(tb[0] >= 40 and tb[1] >= 38, f"{tag}: the Auto button is a real touch target ({tb})")
    await pg.evaluate("__mgt.ov().querySelector('.mgc-auto').click()"); r = await solved(pg)
    ok(r is not None and r.get("auto") and r["tier"] == "good", f"{tag}: Auto gives the average result (Good)")
    ok(not errs, f"{tag}: no page errors {errs[:3]}")
    await ctx.close()

async def pc(b, lang):
    ctx = await b.new_context(viewport={"width": 1280, "height": 800})
    pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(f"http://localhost:{PORT}/index.html?released&nosamples&notut&mgwait" + ("&lang=pl" if lang == "pl" else ""), timeout=120000); await pg.wait_for_timeout(2500)
    if lang == "pl": await pg.evaluate("(()=>{try{I18N.set('pl')}catch(e){}})()")
    await pg.evaluate(HELP)
    tag = f"PC/{lang}"
    async def mouse_path(pts, steps=1):
        p0 = await pg.evaluate(f"__mgt.px({pts[0][0]}, {pts[0][1]})"); await pg.mouse.move(*p0); await pg.mouse.down()
        for p in pts[1:]:
            q = await pg.evaluate(f"__mgt.px({p[0]}, {p[1]})"); await pg.mouse.move(*q, steps=steps)
        await pg.mouse.up()
    # rune: mouse path
    await pg.evaluate(f"__mgt.start({SPECS['rune']}, true)"); await pg.wait_for_timeout(500)
    strokes = await pg.evaluate("__mgt.pz().tpls[0].strokes.map((s) => __mgt.dense(s, 3))")
    for st in strokes: await mouse_path(st)
    r = await solved(pg); ok(r is not None and r["tier"] in ("perfect", "good"), f"{tag}: rune drawn with the mouse -> {r and r['tier']} ({r and round(r['score'], 2)})")
    # rune: typed glyph
    await pg.evaluate(f"__mgt.start({SPECS['rune']}, true)"); await pg.wait_for_timeout(500)
    glyph = await pg.evaluate("__mgt.pz().glyphs[0]")
    KEY = {"U": "w", "D": "s", "L": "a", "R": "d", "UL": "q", "UR": "e", "DL": "z", "DR": "c", "|": " "}
    for t in glyph: await pg.keyboard.press(KEY[t]); await pg.wait_for_timeout(40)
    await shot(pg, os.path.join(OUT, f"rune_typed_pc_{lang}.png"))
    r = await solved(pg); ok(r is not None and r["tier"] == "perfect", f"{tag}: rune typed as a key glyph {glyph} -> {r and r['tier']}")
    # strike: click a weak spot + the key away from the guard (keys pressed fast are buffered)
    await pg.evaluate(f"__mgt.start({SPECS['strike']}, true)"); await pg.wait_for_timeout(500)
    await shot(pg, os.path.join(OUT, f"strike_pc_{lang}.png"))
    z = await pg.evaluate("(() => { const z = __mgt.pz(); const s = z.spots.find((x) => x.open); return { x: s.x, y: s.y, want: z.want, cls: z.cls }; })()")
    pxy = await pg.evaluate(f"__mgt.px({z['x']}, {z['y']})"); await pg.mouse.click(*pxy); await pg.wait_for_timeout(80)
    key = {0: "d", 90: "s", 180: "a", 270: "w"}[int(z["want"])]
    await pg.keyboard.press(key)
    if z["cls"] == "thrust": await pg.keyboard.press(" ")
    r = await solved(pg); ok(r is not None and r["tier"] == "perfect", f"{tag}: strike = click the gap + '{key}' -> {r and r['tier']}")
    # bow: mouse aim (absolute), Shift to hold breath, hold and release
    await pg.evaluate(f"__mgt.start({SPECS['bow']}, true)"); await pg.wait_for_timeout(500)
    aim = await pg.evaluate("(() => { const z = __mgt.pz(); return __mgt.px(z.tgt[0] - z.wind * z.windK * z.d, z.tgt[1] - z.dropK * z.d * z.d); })()")
    await pg.mouse.move(*aim, steps=4); await pg.keyboard.down("Shift"); await pg.wait_for_timeout(300); await pg.mouse.down(); await pg.wait_for_timeout(1600); await pg.mouse.up(); await pg.keyboard.up("Shift")
    r = await solved(pg); ok(r is not None and r["tier"] in ("perfect", "good"), f"{tag}: bow aimed with the mouse, breath held -> {r and r['tier']} ({r and round(r['score'], 2)})")
    # guard: Q / E to turn in 15° steps, Space to brace
    await pg.evaluate(f"__mgt.start({SPECS['parry']}, true)"); await pg.wait_for_timeout(600)
    await pg.mouse.move(5, 5)
    A = await pg.evaluate("__mgt.pz().A")
    await pg.keyboard.press("d")   # jump to 0° (Right), then step
    steps = round(((A - 0 + 540) % 360 - 180) / 15)
    for _ in range(abs(steps)): await pg.keyboard.press("e" if steps > 0 else "q")
    await pg.keyboard.press(" ")
    r = await solved(pg); ok(r is not None and r["tier"] == "perfect", f"{tag}: guard turned with D + {abs(steps)}x{'E' if steps > 0 else 'Q'} and braced with Space (A={A}) -> {r and r['tier']}")
    # dodge: a key toward safe ground
    await pg.evaluate(f"__mgt.start({SPECS['dodge']}, true)"); await pg.wait_for_timeout(500)
    D = await pg.evaluate("__mgt.pz().D")
    k = {0: "d", 45: "c", 90: "s", 135: "z", 180: "a", 225: "q", 270: "w", 315: "e"}[int((D + 180) % 360)]
    await pg.keyboard.press(k)
    r = await solved(pg); ok(r is not None and r["tier"] == "perfect", f"{tag}: dodge key '{k}' away from the danger -> {r and r['tier']}")
    ok(not errs, f"{tag}: no page errors {errs[:3]}")
    await ctx.close()

# ---- one real fight: Attack → the strike game → solved → the foe loses health
START = """()=>{ document.querySelectorAll('#modal').forEach(m=>m.remove());
  const S=window.__dbg.save(); S.level=20; for (const k of ['One-Handed','Destruction','Restoration','Blocking']) S.skills[k].lvl=40;
  G.setHealth(S,G.maxHealth(S)); S.dungeon=null; S.trip=null;
  S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; S.location=null; G.startTrip(S,'Riverwood',WORLD.places.Riverwood.slice(0,2));
  const d=ENC.byId.banditToll; S.trip.status='event'; S.trip.event={id:d.id,title:d.title,enc:true,...d.make(S,ENC.ctx(S))}; window.__dbg.openEvent(); }"""
FIGHT = "(()=>{const b=document.querySelector('#modal [data-act=ev][data-c=fight]'); if(b){b.click();return true} if(document.querySelector('#tbf')) return true; document.querySelectorAll('#modal').forEach(m=>m.remove()); window.__dbg.openEvent(); return false})()"
async def fight(b, w, h, touch, tag):
    ctx = await b.new_context(viewport={"width": w, "height": h}, has_touch=touch)
    pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(f"http://localhost:{PORT}/index.html?released&nosamples&net=bc&notut&tb&games&mgwait&p=mgf{w}", timeout=120000); await pg.wait_for_timeout(2500)
    await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", "Ink"); await pg.click("#begin"); await pg.wait_for_timeout(1500)
    await pg.evaluate(START); await pg.wait_for_timeout(500)
    for _ in range(40):
        if await pg.evaluate(FIGHT): break
        await pg.wait_for_timeout(400)
    mine = False
    for _ in range(80):
        if await pg.evaluate("!!document.querySelector('#tbf [data-tba=attack]:not([disabled])')"): mine = True; break
        await pg.wait_for_timeout(250)
    ok(mine, f"{tag}: my turn with Attack ready")
    e0 = await pg.evaluate("TB.session.f.ehp")
    await pg.click("#tbf [data-tba=attack]"); await pg.wait_for_timeout(500)
    ok(await pg.evaluate("!!document.querySelector('#tbf .mgc.mgc-strike, .mgc.mgc-strike')"), f"{tag}: Attack opens the strike game (not a timing bar)")
    await pg.evaluate(HELP)
    await shot(pg, os.path.join(OUT, f"fight_strike_{tag.replace('/', '_')}.png"))
    await pg.evaluate(STRIKE_TOUCH, True); await pg.wait_for_timeout(1500)
    e1 = await pg.evaluate("TB.session.f.ehp")
    ok(e1 < e0 or await pg.evaluate("/perfect|dodge|block|miss|parr/i.test(document.querySelector('#tbf')?.textContent||'')"), f"{tag}: the blow lands after the game ({e0:.0f} -> {e1:.0f})")
    ok(not await pg.evaluate("!!document.querySelector('.mgc:not(.hit)')"), f"{tag}: the game closed")
    ok(not errs, f"{tag}: no page errors {errs[:3]}")
    await ctx.close()

async def main():
    async with async_playwright() as p:
        kw = {"executable_path": CHROME, "args": ["--no-sandbox"]} if os.path.exists(CHROME) else {}
        b = await p.chromium.launch(**kw)
        for lang in ("en", "pl"):
            await phone(b, lang)
            await pc(b, lang)
        await fight(b, 412, 915, True, "fight/phone")
        await fight(b, 1280, 800, False, "fight/PC")
        await b.close()
    print("RESULT", "OK" if not fails else "FAIL " + "; ".join(fails))

asyncio.run(main())
