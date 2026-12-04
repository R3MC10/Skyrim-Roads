# Fishing and hunting mini-games on screen (mg_wild.js on the shared core): read the water and cast, play the line round by
# round by the tension gauge; stalk from cover to cover, draw, the bow shot, skin; the road "Stalk and shoot"
# choice. Phone and PC widths, ink and pixel art. Screenshots: fh_*.png next to this file.
#   node serve.js 8765 &   then   python3 fishhunt_ui.py 8765
# Chrome: CHROME=/path/to/chrome (default /usr/bin/google-chrome if it exists, else Playwright's own Chromium).
import asyncio, os, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mga_js import HELP
PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
HERE = os.path.dirname(os.path.abspath(__file__))
CHROME = os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)
shot = lambda n: os.path.join(HERE, n)
fails = []
def ok(v, m):
    print(("ok   " if v else "FAIL ") + m)
    if not v: fails.append(m)

async def run(p, w, h, tag, pixel=False):
    b = await p.chromium.launch(**({"executable_path": CHROME} if CHROME else {}), args=["--no-sandbox"])
    ctx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2 if w < 600 else 1)
    pg = await ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    async def clean():
        await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
    await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&notut&p=fh{tag}"); await pg.wait_for_timeout(1800)
    await pg.click(".press", timeout=60000); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", "Angler"); await pg.click("#begin")
    await pg.wait_for_function("window.__dbg && window.__dbg.save() && typeof HUNTGAME !== 'undefined'", timeout=60000); await pg.wait_for_timeout(1500)
    await pg.evaluate("""()=>{const S=window.__dbg.save(); S.location='Riverwood'; [S.x,S.y]=WORLD.places.Riverwood; S.trip=null;
      G.give(S,'rod_fine'); G.give(S,'hunting_bow'); G.give(S,'arrow_iron',30); G.give(S,'skin_knife');
      S.skills.Archery.lvl=40; S.skills.Sneak.lvl=40;}""")
    if pixel: await pg.evaluate("document.documentElement.classList.add('art-pixel')")
    for _ in range(4):
        await clean(); await pg.wait_for_timeout(250)

    # ---------------------------------------------------------------- fishing
    await pg.evaluate("FISHGAME.play(window.__dbg.save(), [window.__dbg.save().x, window.__dbg.save().y], {})")
    await pg.wait_for_selector(".mcg.mcg-fish", timeout=4000)
    await pg.evaluate(HELP); await pg.wait_for_timeout(500)
    # [mgacts] read the water: cast onto the first lie (upstream in a river, beyond it on a lake), leaning into the wind
    aim = await pg.evaluate("() => { const z = __a.pz(), t = MGWILD.targetOf(z, z.lies[0]), d = Math.hypot(t[0] - z.tip[0], t[1] - z.tip[1]); return [t[0] - z.wind * d * 0.045, t[1]]; }")
    pc = tag == "pc"
    if pc: await pg.evaluate("(a) => { __a.hover(a); __a.tap(a, 'mouse'); }", aim)
    else: await pg.evaluate("(a) => { const s = [80, 92], v = [(a[0] - 80) / 2.4, (a[1] + 6 - 98) / 2.4]; __a.stroke(__a.dense([s, [s[0] - v[0], s[1] - v[1]]])); }", aim)
    await pg.wait_for_function("(() => { const o = document.querySelector('.mcg.mcg-fish:not(.hit)'); return !o || (o._fish && o._fish().phase === 'fight'); })()", timeout=8000)
    ok(await pg.evaluate("document.querySelector('.mcg.mcg-fish:not(.hit)')?._fish?.().phase") == "fight", f"{tag}: the lure lands on the lie and a fish takes it")
    # play the line: each round set the rod against the run and pick the crank turns the tension gauge says
    shot_done = False
    for i in range(16):
        st = await pg.evaluate("""() => { const o = document.querySelector('.mcg.mcg-fish:not(.hit)'); if (!o) return null; const x = o._fish(); if (x.phase !== 'fight') return null;
          const ang = MGWILD.IDEAL[x.run.dir], mid = (x.f.band[0] + x.f.band[1]) / 2; let best = 0, bv = 9; for (let t = 0; t <= 3; t++) { const v = Math.abs(MGWILD.round(x.f, x.s, x.run, ang, t).T - mid); if (v < bv) { bv = v; best = t; } } return [ang, best]; }""")
        if not st: break
        if i == 1 and not shot_done: await pg.screenshot(path=shot(f"fh_fish_reel_{tag}.png")); shot_done = True
        if pc: await pg.evaluate("([ang, turns]) => { let a = 0; while (Math.abs(a - ang) > 5) { if (a < ang) { __a.key('D'); a += 10; } else { __a.key('A'); a -= 10; } } for (let i = 0; i < turns; i++) __a.key('W'); __a.key('Space'); }", st)
        else: await pg.evaluate("""([ang, turns]) => { const tip = __a.polar(80, 104, 20, -90 + ang); __a.stroke([tip, tip]); if (turns) { const pts = []; for (let i = 0; i <= turns * 18 + 2; i++) pts.push(__a.polar(140, 84, 8, -90 + i * 20)); __a.stroke(pts); } __a.tap([112, 90]); }""", st)
        await pg.wait_for_timeout(120)
    await pg.wait_for_selector("#fishgame", timeout=6000)
    msg = await pg.inner_text("#fhmsg")
    ok(await pg.evaluate("FISHGAME.state()?.phase") == "done" and len(msg) > 5, f"{tag}: the fight ends: {msg}")
    ok(await pg.evaluate("(window.__dbg.save().stats||{}).fish||0") > 0, f"{tag}: playing the line by the gauge lands the fish")
    landed = await pg.evaluate("(window.__dbg.save().stats||{}).fish||0") > 0
    print("     landed:", landed)
    box = await (await pg.query_selector("#fishgame .fhcard")).bounding_box()
    ok(box["height"] <= h + 1 and box["width"] <= w + 1, f"{tag}: fishing fits the screen ({int(box['width'])}x{int(box['height'])} in {w}x{h})")
    await (await pg.query_selector("#fishgame .fhcard")).screenshot(path=shot(f"fh_fish_done_{tag}.png"))
    await pg.click("#fhdone"); await pg.wait_for_timeout(200)
    ok(not await pg.query_selector("#fishgame"), f"{tag}: Done closes fishing")

    # ---------------------------------------------------------------- hunting (straight in: the Area tab tile is checked below)
    await clean()
    r = await pg.evaluate("HUNTGAME.play(window.__dbg.save(), {id:'deer', pos:[window.__dbg.save().x, window.__dbg.save().y]}, (res)=>{window.__hunt=res||'none'})")
    ok(r == "", f"{tag}: the hunt starts ({r})")
    await pg.wait_for_selector(".mcg.mcg-stalk", timeout=3000)
    await pg.evaluate(HELP); await pg.wait_for_timeout(400)
    # [mgacts] the stalk: a sharp hunter's moves (cover, the looks, the wind), played through the real controls
    pc = tag == "pc"
    moves = await pg.evaluate("() => MGWILD.stalk.sim(__a.pz(), 1, MGCORE.rng(2)).moves")
    for m in moves:
        if pc: await pg.evaluate("(m) => m === 'w' ? __a.key('Space') : __a.tap(m, 'mouse')", m)
        else: await pg.evaluate("(m) => { const o = document.querySelector('.mcg:not(.hit) .mgw-me').getAttribute('transform').match(/[\\d.]+/g).map(Number); if (m === 'w') __a.tap(o); else __a.stroke(__a.dense([o, m])); }", m)
        await pg.wait_for_timeout(40)
    await pg.screenshot(path=shot(f"fh_hunt_stalk_{tag}.png"))
    ok(await pg.evaluate("!!document.querySelector('.mcg.mcg-stalk.mgw-ready')"), f"{tag}: crept into range with a clear shot ({len(moves)} moves)")
    await pg.evaluate("__a.btn('Draw')"); await pg.wait_for_selector(".mcg.mcg-bow:not(.hit)", timeout=4000)
    await pg.evaluate(HELP); await pg.wait_for_timeout(600)
    await pg.screenshot(path=shot(f"fh_hunt_aim_{tag}.png"))
    arrows0 = await pg.evaluate("window.__dbg.save().inv.filter(r=>r.item==='arrow_iron').reduce((a,r)=>a+r.qty,0)")
    # the shot: the part-1 bow game with the painted animal; aim at the heart, mind the drop and the wind
    await pg.evaluate("""() => new Promise((res) => { const z = __a.pz(), drop = z.dropK * z.d * z.d, drift = z.wind * z.windK * z.d, aim = [z.tgt[0] - drift, z.tgt[1] - drop];
      const s = [50, 80], e = [s[0] + (aim[0] - 50) / 0.75, s[1] + (aim[1] - 50) / 0.75]; __a.ev('pointerdown', s); for (const p of __a.dense([s, e], 2)) __a.ev('pointermove', p); setTimeout(() => { __a.ev('pointerup', e); res(); }, 2600); })""")
    await pg.wait_for_selector("#huntgame", timeout=8000)
    await pg.wait_for_timeout(500)
    msg = await pg.inner_text("#hgmsg")
    res = await pg.evaluate("HUNTGAME.state().res")
    ok(len(msg) > 5, f"{tag}: the shot lands ({res['shot']}, {res['quality']}): {msg}")
    arrows1 = await pg.evaluate("window.__dbg.save().inv.filter(r=>r.item==='arrow_iron').reduce((a,r)=>a+r.qty,0)")
    ok(arrows1 in (arrows0 - 1, arrows0), f"{tag}: one arrow used (maybe picked up again): {arrows0} -> {arrows1}")
    if res["kill"]: ok(await pg.evaluate("window.__dbg.save().inv.some(r=>r.item==='pelt_deer')"), f"{tag}: the deer was skinned (hide in the pack)")
    await (await pg.query_selector("#huntgame .fhcard")).screenshot(path=shot(f"fh_hunt_done_{tag}.png"))
    await pg.click("#hgfin"); await pg.wait_for_timeout(200)
    ok(not await pg.query_selector("#huntgame") and await pg.evaluate("window.__hunt") is not None, f"{tag}: Done closes the hunt")

    # ---------------------------------------------------------------- Area tab: the hunting grounds tile and card
    await clean()
    await pg.evaluate("window.__ui.go('town')"); await pg.wait_for_timeout(400)   # no tab bar on a PC layout
    hub = await pg.query_selector("[data-id=hunt]")
    ok(hub is not None, f"{tag}: Riverwood shows hunting grounds in the Area tab")
    if hub:
        await hub.click(); await pg.wait_for_timeout(300)
        ok(await pg.query_selector("[data-act=huntgo]") is not None, f"{tag}: the hunting card has a Stalk button")
        if tag == "phone": await (await pg.query_selector("#side")).screenshot(path=shot(f"fh_area_hunt_{tag}.png"))

    # ---------------------------------------------------------------- the road: a deer met while hunting
    await pg.evaluate("""()=>{const S=window.__dbg.save(); G.startTrip(S,'Whiterun',WORLD.places.Whiterun); const e=G.scaleEnemy(HUNT.pick(S,()=>0),S.level);
      S.trip.status='encounter'; S.trip.encounter=e; window.__dbg.openEncounter();}""")
    await pg.wait_for_timeout(300)
    btn = await pg.query_selector("#modal [data-act=huntroad]")
    ok(btn is not None, f"{tag}: a deer on the road offers Stalk and shoot")
    if btn:
        if tag == "phone": await (await pg.query_selector("#modal")).screenshot(path=shot(f"fh_road_{tag}.png"))
        await btn.click(); await pg.wait_for_timeout(300)
        ok(await pg.query_selector(".mcg.mcg-stalk") is not None, f"{tag}: it opens the hunt")
        await pg.click(".mcg.mcg-stalk .mcg-leave"); await pg.wait_for_timeout(300)   # left before shooting: back to the encounter
        ok(await pg.query_selector("#modal [data-act=enc]") is not None and await pg.evaluate("window.__dbg.save().trip.status") == "encounter", f"{tag}: leaving early goes back to the choice")
    ok(not errs, f"{tag}: no page errors {errs[:3]}")
    await b.close()

async def main():
    async with async_playwright() as p:
        await run(p, 412, 915, "phone")
        await run(p, 1366, 768, "pc")
        await run(p, 412, 915, "pixel", pixel=True)
    print("FAILED: %d" % len(fails) if fails else "fishhunt_ui: all passed")
    sys.exit(1 if fails else 0)
asyncio.run(main())
