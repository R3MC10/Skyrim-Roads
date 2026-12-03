"""The hunting mod (huntmod.js) on a 360x640 phone, game as released (?released), in English and Polish:
the hunters' lodge (banner, bounty board, take a bounty, it's in the Journal, sell pelts, hang a trophy), then out in the
wilds: Look for tracks, the tracks card with Follow, prints on the map, following the trail meets the animal.
Run from the repo root:  python3 tests/huntmod_ui.py [PORT]   (needs tests/serve.js; screenshots in tests/out_huntmod/ or $OUT)"""
import asyncio, os, socket, subprocess, sys, time
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get("OUT") or os.path.join(ROOT, "tests", "out_huntmod"); os.makedirs(OUT, exist_ok=True)

def free_port():
    for p in range(8990, 8995):
        with socket.socket() as s:
            try: s.bind(("127.0.0.1", p)); return p
            except OSError: pass
    raise SystemExit("no free port in 8990-8994")

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else free_port()
CLEAN = "(() => { try { if (typeof SCENES !== 'undefined' && SCENES.stop) SCENES.stop(); } catch (e) {} document.querySelectorAll('#modal').forEach(m=>m.remove()); })()"

async def skip(pg, wait=12):   # tap away story scenes and cards over the game (they can arrive a moment later)
    quiet = 0
    for _ in range(wait + 20):
        sk = await pg.query_selector(".sc-skip, [data-sc=skip], [data-ixc=skip]")
        if sk:
            quiet = 0
            try: await sk.click(timeout=1500)
            except Exception: await pg.evaluate("document.querySelectorAll('.sc-skip').forEach(b=>b.click())")
        else:
            quiet += 1
            if quiet >= wait: break
        await pg.wait_for_timeout(300)
    await pg.evaluate(CLEAN)
bad = []
def check(c, what):
    print(("ok   " if c else "FAIL ") + what)
    if not c: bad.append(what)

async def run(b, lang):
    ctx = await b.new_context(viewport={"width": 360, "height": 640}, device_scale_factor=2, has_touch=True, is_mobile=True)
    await ctx.add_init_script(f"localStorage.setItem('rotn_prefs',JSON.stringify({{lang:'{lang}'}}))")
    pg = await ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    async def shot(name):
        await pg.wait_for_timeout(300); await pg.screenshot(path=os.path.join(OUT, f"hm_{lang}_{name}.png"))
    await pg.goto(f"http://localhost:{PORT}/index.html?notut&released&nosamples&net=bc&p=hm{lang}"); await pg.wait_for_timeout(2500)
    await pg.click(".press"); await pg.wait_for_timeout(500); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(800)
    for _ in range(15):
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save())"): break
        try:
            if await pg.query_selector("#nm"): await pg.fill("#nm", "Lowca")
            bt = await pg.query_selector("#begin")
            if bt: await bt.click(timeout=1500)
        except Exception: pass
        await pg.wait_for_timeout(600)
    check(await pg.evaluate("typeof HUNTMOD !== 'undefined' && !!window.__dbg.save()"), f"{lang}: game up with the hunting mod")
    await pg.wait_for_timeout(1500); await skip(pg)
    await pg.evaluate("""() => { const S = window.__dbg.save(); S.level = 15; S.location = 'Whiterun'; [S.x, S.y] = WORLD.places.Whiterun; S.trip = null; S.dungeon = null;
      S.gold = 100; G.give(S, 'pelt_wolf', 3); G.give(S, 'pelt_prime_deer', 1); G.give(S, 'hm_bone', 4); G.give(S, 'trophy_stag', 1); G.give(S, 'hunting_bow', 1); G.give(S, 'arrow_iron', 20); }""")
    # ---- the lodge
    await pg.evaluate("__ui.jump({ tab: 'town', shop: 'hmlodge' })"); await pg.wait_for_timeout(900); await skip(pg)
    n = await pg.evaluate("document.querySelectorAll('.hm-bounty').length")
    check(n >= 3, f"{lang}: the bounty board shows {n} bounties")
    try: await pg.wait_for_function("(() => { const i = document.querySelector('.hm-banner img'); return i && i.complete && i.naturalWidth > 0; })()", timeout=6000)
    except Exception: pass
    check(await pg.evaluate("(() => { const i = document.querySelector('.hm-banner img'); return !!i && i.naturalWidth > 0; })()"), f"{lang}: the lodge shows the real hunters painting")
    check(not await pg.evaluate("document.documentElement.scrollWidth > innerWidth + 1"), f"{lang}: the lodge fits 360 px")
    txt = await pg.evaluate("document.body.innerText")
    await pg.evaluate(CLEAN); await pg.wait_for_timeout(400); txt = await pg.evaluate("document.body.innerText")
    if lang == "pl": check("tablica zleceń" in txt.lower() and "ściana trofeów" in txt.lower(), "pl: the lodge is in Polish")
    else: check("bounty board" in txt.lower() and "trophy wall" in txt.lower(), "en: the lodge headings")
    await shot("lodge")
    await pg.evaluate("document.querySelector('[data-act=hmact][data-id=take]').click()"); await pg.wait_for_timeout(600); await pg.evaluate(CLEAN)
    check(await pg.evaluate("HUNTMOD.st(window.__dbg.save()).bnt.length === 1"), f"{lang}: took a bounty")
    check(await pg.evaluate("NPCTASKS.list(window.__dbg.save()).some(e => e.src === 'hmbounty')"), f"{lang}: the bounty is in the Journal")
    g0 = await pg.evaluate("window.__dbg.save().gold")
    await pg.evaluate("document.querySelector('[data-act=hmact][data-id=sellp]').click()"); await pg.wait_for_timeout(500); await pg.evaluate(CLEAN)
    g1 = await pg.evaluate("window.__dbg.save().gold")
    check(g1 > g0, f"{lang}: sold the pelts ({g0} -> {g1} gold)")
    await pg.evaluate("document.querySelector('[data-act=hmact][data-id=hang]').click()"); await pg.wait_for_timeout(500); await pg.evaluate(CLEAN)
    check(await pg.evaluate("HUNTMOD.st(window.__dbg.save()).wall.includes('trophy_stag')"), f"{lang}: hung the stag antlers on the wall")
    await pg.evaluate(CLEAN); await pg.evaluate("document.querySelector('.hm-trophy')?.scrollIntoView({block:'center'})"); await shot("wall")
    # ---- the Journal card
    await pg.evaluate("__ui.go('log')"); await pg.wait_for_timeout(900); await pg.evaluate(CLEAN)
    jt = await pg.evaluate("document.body.innerText")
    check(("Cull the wolves" in jt or "Przetrzebić wilki" in jt), f"{lang}: the Journal lists the bounty")
    await shot("journal")
    # ---- the wilds: look for tracks, follow them
    await pg.evaluate("""() => { const S = window.__dbg.save(); S.location = null; [S.x, S.y] = [WORLD.places.Riverwood[0] + 0.02, WORLD.places.Riverwood[1] + 0.015]; S.trip = null; }""")
    await pg.evaluate("__ui.jump({ tab: 'town' })"); await pg.wait_for_timeout(900); await pg.evaluate(CLEAN)
    check(await pg.evaluate("!!document.querySelector('.hm-wild')"), f"{lang}: the Tracking card shows in the wilds")
    await pg.evaluate("document.querySelector('[data-act=hmact][data-id=look]')?.click()"); await pg.wait_for_timeout(700); await pg.evaluate(CLEAN)
    check(await pg.evaluate("!!document.querySelector('.hm-track [data-id=follow]')"), f"{lang}: Look finds tracks, with a Follow button")
    check(not await pg.evaluate("document.documentElement.scrollWidth > innerWidth + 1"), f"{lang}: the tracks card fits 360 px")
    await pg.evaluate("document.querySelector('.hm-wild')?.scrollIntoView({block:'center'})"); await shot("tracks")
    await pg.evaluate("document.querySelector('.hm-track [data-id=follow]').click()"); await pg.wait_for_timeout(900); await pg.evaluate(CLEAN)
    check(await pg.evaluate("window.__dbg.save().trip?.hmTrail === 1"), f"{lang}: Follow sets off along the trail")
    await pg.evaluate("__ui.go('map')"); await pg.wait_for_timeout(1500); await shot("map")
    # walk the trail (fast-forward) to the animal
    found = await pg.evaluate("""() => { const S = window.__dbg.save(); let out = {}; for (let k = 1; k < 400 && S.trip && S.trip.status === 'travel'; k++) out = G.advance(S, S.trip.lastTick + 30); return S.trip?.status === 'encounter' ? S.trip.encounter.name : ''; }""")
    check(bool(found), f"{lang}: the trail ends at the animal ({found})")
    check(not errs, f"{lang}: no page errors {errs[:3]}")
    await ctx.close()

async def main():
    srv = subprocess.Popen(["node", os.path.join(ROOT, "tests", "serve.js"), str(PORT), os.path.join(ROOT, "game")], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.0)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(args=["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
            try:
                for lang in ("en", "pl"): await run(b, lang)
            finally: await b.close()
    finally:
        srv.terminate(); srv.wait()
    print("huntmod_ui " + ("ok" if not bad else f"FAILED ({len(bad)})"))
    sys.exit(1 if bad else 0)

asyncio.run(main())
