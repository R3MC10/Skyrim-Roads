"""The homes mod (homesmod.js) on a 360x640 phone, game as released (?released), in English and Polish:
your town house (rooms list, build a bedroom, the decor picker, place a rug, comfort goes up), then out in the wilds:
claim land, build the cabin phase by phase (Foundation → Walls → Roof), the Journal task, the finished cabin's panel.
Run from the repo root:  python3 tests/homesmod_ui.py [PORT]   (needs tests/serve.js; screenshots in tests/out_homesmod/ or $OUT)"""
import asyncio, os, socket, subprocess, sys, time
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get("OUT") or os.path.join(ROOT, "tests", "out_homesmod"); os.makedirs(OUT, exist_ok=True)

def free_port():
    for p in range(8915, 8920):
        with socket.socket() as s:
            try: s.bind(("127.0.0.1", p)); return p
            except OSError: pass
    raise SystemExit("no free port in 8915-8919")

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else free_port()
CLEAN = "(() => { try { if (typeof SCENES !== 'undefined' && SCENES.stop) SCENES.stop(); } catch (e) {} document.querySelectorAll('#modal').forEach(m=>m.remove()); })()"

async def skip(pg, wait=12):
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

async def tap(pg, sel):
    await pg.evaluate(f"document.querySelector({sel!r})?.click()"); await pg.wait_for_timeout(600); await pg.evaluate(CLEAN)

async def run(b, lang):
    ctx = await b.new_context(viewport={"width": 360, "height": 640}, device_scale_factor=2, has_touch=True, is_mobile=True)
    await ctx.add_init_script(f"localStorage.setItem('rotn_prefs',JSON.stringify({{lang:'{lang}'}}))")
    pg = await ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    async def shot(name):
        await pg.wait_for_timeout(300); await pg.screenshot(path=os.path.join(OUT, f"hmo_{lang}_{name}.png"))
    fits = "document.documentElement.scrollWidth <= innerWidth + 1"
    await pg.goto(f"http://localhost:{PORT}/index.html?notut&released&nosamples&net=bc&p=hmo{lang}"); await pg.wait_for_timeout(2500)
    await pg.click(".press"); await pg.wait_for_timeout(500); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(800)
    for _ in range(15):
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save())"): break
        try:
            if await pg.query_selector("#nm"): await pg.fill("#nm", "Budowniczy")
            bt = await pg.query_selector("#begin")
            if bt: await bt.click(timeout=1500)
        except Exception: pass
        await pg.wait_for_timeout(600)
    check(await pg.evaluate("typeof HOMESMOD !== 'undefined' && !!window.__dbg.save()"), f"{lang}: game up with the homes mod")
    await pg.wait_for_timeout(1500); await skip(pg)
    await pg.evaluate("""() => { const S = window.__dbg.save(); S.level = 20; S.location = 'Whiterun'; [S.x, S.y] = WORLD.places.Whiterun; S.trip = null; S.dungeon = null;
      S.gold = 50000; S.thaneWhiterun = true; TOWNS.buyHome(S); G.give(S, 'mat_firewood', 80); G.give(S, 'mat_iron', 30); G.give(S, 'mat_leather', 20); G.give(S, 'mat_strips', 10); }""")
    # ---- the town house
    await pg.evaluate("__ui.jump({ tab: 'town', shop: 'home' })"); await pg.wait_for_timeout(900); await skip(pg)
    check(await pg.evaluate("!!document.querySelector('.hmo .hmo-room')"), f"{lang}: the house shows its rooms")
    check(await pg.evaluate(fits), f"{lang}: the house fits 360 px")
    await pg.evaluate("document.querySelector('.hmo')?.scrollIntoView({block:'start'})"); await shot("rooms")
    await tap(pg, "[data-act=hmoact][data-id=build][data-c=bedroom]")
    check(await pg.evaluate("HOMESMOD.hasRoom(window.__dbg.save(), 't:Whiterun', 'bedroom')"), f"{lang}: built a bedroom from the list")
    await tap(pg, "[data-act=hmoact][data-id=view][data-c=decor]")
    n = await pg.evaluate("document.querySelectorAll('.hmo-slot').length")
    check(n >= 6, f"{lang}: decor spots for the main room and the bedroom ({n})")
    await tap(pg, ".hmo-slot[data-c='main:0']")
    check(await pg.evaluate("document.querySelectorAll('.hmo-pickrow').length >= 8"), f"{lang}: the picker lists decor")
    check(await pg.evaluate(fits), f"{lang}: the picker fits 360 px")
    await pg.evaluate("document.querySelector('.hmo-picker')?.scrollIntoView({block:'center'})"); await shot("picker")
    c0 = await pg.evaluate("HOMESMOD.comfort(window.__dbg.save(), 't:Whiterun')")
    await tap(pg, "[data-act=hmoact][data-id=place][data-c='main:0:rug']")
    c1 = await pg.evaluate("HOMESMOD.comfort(window.__dbg.save(), 't:Whiterun')")
    check(c1 == c0 + 2, f"{lang}: a rug raises comfort ({c0} -> {c1})")
    txt = (await pg.evaluate("document.querySelector('.hmo')?.innerText || ''")).lower()
    if lang == "pl": check("wygoda" in txt and "wystrój" in txt, "pl: the house panel is in Polish")
    else: check("comfort" in txt and "decor" in txt, "en: the house panel headings")
    await pg.evaluate("document.querySelector('.hmo')?.scrollIntoView({block:'start'})"); await shot("decor")
    # ---- the wilds: claim, phases
    spot = await pg.evaluate("""() => { const S = window.__dbg.save(); S.location = null; S.trip = null; const w = WORLD.places.Whiterun;
      for (let r = 0.04; r < 0.3; r += 0.01) for (let a = 0; a < 6.28; a += 0.4) { [S.x, S.y] = [w[0] + r * Math.cos(a), w[1] + r * Math.sin(a)]; if (!HOMESMOD.canClaim(S)) return [S.x, S.y]; }
      return null; }""")
    check(bool(spot), f"{lang}: found open land to claim {spot}")
    await pg.evaluate("__ui.jump({ tab: 'town' })"); await pg.wait_for_timeout(900); await pg.evaluate(CLEAN)
    ok_claim = await pg.evaluate("!!document.querySelector('.hmo-claim [data-id=claim]:not([disabled])')")
    if not ok_claim: print("debug:", await pg.evaluate("(() => { const S = window.__dbg.save(); return [S.location, HOMESMOD.canClaim(S), !!document.querySelector('.hmo-claim'), HOMESMOD.wildHTML(S).length, [...document.querySelectorAll('[data-sheet],.sheet-tab,.chip')].map(x=>x.textContent.trim()).slice(0,20).join('|')]; })()"))
    check(ok_claim, f"{lang}: open land offers a claim")
    await tap(pg, ".hmo-claim [data-id=claim]")
    check(await pg.evaluate("!!HOMESMOD.st(window.__dbg.save()).wild"), f"{lang}: land claimed")
    await pg.evaluate("__ui.jump({ tab: 'town' })"); await pg.wait_for_timeout(700); await pg.evaluate(CLEAN)
    check(await pg.evaluate("!!document.querySelector('.hmo-wild .hmo-phases')"), f"{lang}: the cabin shows its phases")
    await pg.evaluate("document.querySelector('.hmo-wild')?.scrollIntoView({block:'start'})"); await shot("cabin_start")
    check(await pg.evaluate("NPCTASKS.list(window.__dbg.save()).some(e => e.key === 'hmo:w:found')"), f"{lang}: the Journal has the foundation task")
    await pg.evaluate("window.__dbg.save().hmo.wild.stock.stone = 30")
    await pg.evaluate("__ui.jump({ tab: 'town' })"); await pg.wait_for_timeout(700); await pg.evaluate(CLEAN)
    for ph in range(3):
        await tap(pg, ".hmo-wild [data-act=hmoact][data-id=phase]")
    roofed = await pg.evaluate("HOMESMOD.roofed(window.__dbg.save())")
    if not roofed: print("debug:", await pg.evaluate("(() => { const S = window.__dbg.save(); return [S.location, S.x, S.y, JSON.stringify(S.hmo.wild), HOMESMOD.nearCabin(S), JSON.stringify(HOMESMOD.buildPhase(S)), !!document.querySelector('.hmo-wild [data-id=phase]')]; })()"))
    check(roofed, f"{lang}: Foundation, Walls and Roof built by tapping")
    await pg.evaluate("__ui.jump({ tab: 'town' })"); await pg.wait_for_timeout(700); await pg.evaluate(CLEAN)
    check(await pg.evaluate("!!document.querySelector('.hmo-wild .hmo .hmo-tabs')"), f"{lang}: the finished cabin has rooms, decor, storage and household")
    check(await pg.evaluate(fits), f"{lang}: the cabin fits 360 px")
    await pg.evaluate("document.querySelector('.hmo-wild')?.scrollIntoView({block:'start'})"); await shot("cabin_done")
    await tap(pg, ".hmo-wild [data-act=hmoact][data-id=sleep]")
    check(await pg.evaluate("window.__dbg.save().rested > G.now()"), f"{lang}: slept in the cabin")
    check(not errs, f"{lang}: no page errors {errs[:3]}")
    await ctx.close()

async def main():
    srv = subprocess.Popen(["node", os.path.join(ROOT, "tests", "serve.js"), str(PORT), os.path.join(ROOT, "game")], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.0)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(args=["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
            try:
                for lang in (os.environ.get("LANGS") or "en,pl").split(","): await run(b, lang)
            finally: await b.close()
    finally:
        srv.terminate(); srv.wait()
    print("homesmod_ui " + ("ok" if not bad else f"FAILED ({len(bad)})"))
    sys.exit(1 if bad else 0)

asyncio.run(main())
