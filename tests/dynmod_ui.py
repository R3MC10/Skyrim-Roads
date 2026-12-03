"""The dungeons mod on a 360x640 phone, game as released (?released), in English and Polish:
a changing dungeon (the visit banner with crowd / twist / light / master, a hazard warning on a room card, a room, nothing
spilling sideways), and a road tale in the game's own event window (its painting, chance on the buttons, a second step).
Run from the repo root:  python3 tests/dynmod_ui.py [PORT]   (needs tests/serve.js on a free port 8920-8924;
starts and stops its own server when no PORT is given; screenshots in $OUT or /tmp/out_dynmod, never in the repo)"""
import asyncio, os, socket, subprocess, sys
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get("OUT") or "/tmp/out_dynmod"; os.makedirs(OUT, exist_ok=True)

def free_port():
    for p in range(8920, 8925):
        with socket.socket() as s:
            try: s.bind(("127.0.0.1", p)); return p
            except OSError: pass
    raise SystemExit("no free port in 8920-8924")

srv = None
if len(sys.argv) > 1: PORT = int(sys.argv[1])
else:
    PORT = free_port()
    srv = subprocess.Popen(["node", os.path.join(ROOT, "tests", "serve.js"), str(PORT)], cwd=os.path.join(ROOT, "tests"), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

CLEAN = "(() => { try { if (typeof SCENES !== 'undefined' && SCENES.stop) SCENES.stop(); } catch (e) {} document.querySelectorAll('#modal,.modal,#wwall,#obtip,.intro,.rw-sheet').forEach(m=>m.remove()); })()"
bad = []
def check(c, what):
    print(("ok   " if c else "FAIL ") + what)
    if not c: bad.append(what)

async def skip(pg, wait=8):
    quiet = 0
    for _ in range(wait + 16):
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

async def tap(pg, act):
    await pg.evaluate(f"() => {{ const s = document.querySelector('#side') || document.body; const b = document.createElement('button'); b.dataset.act = '{act}'; s.appendChild(b); b.click(); b.remove(); }}")

async def run(b, lang):
    ctx = await b.new_context(viewport={"width": 360, "height": 640}, device_scale_factor=2, has_touch=True, is_mobile=True)
    await ctx.add_init_script(f"localStorage.setItem('rotn_prefs',JSON.stringify({{lang:'{lang}'}}))")
    pg = await ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    await pg.goto(f"http://localhost:{PORT}/index.html?notut&released&nosamples&net=bc&p=dm{lang}"); await pg.wait_for_timeout(2500)
    await pg.wait_for_selector(".press", state="attached", timeout=90000); await pg.click(".press"); await pg.wait_for_timeout(500)
    await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(800)
    for _ in range(15):
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save())"): break
        try:
            await pg.evaluate("() => document.querySelector('.cgtab[data-tab=start]')?.click()")
            if await pg.query_selector("#nm"): await pg.fill("#nm", "Grotolaz")
            bt = await pg.query_selector("#begin")
            if bt: await bt.click(timeout=1500)
        except Exception: pass
        await pg.wait_for_timeout(600)
    check(await pg.evaluate("typeof DYNDUN !== 'undefined' && typeof ROADTALES !== 'undefined' && !!window.__dbg.save()"), f"{lang}: game up with the dungeons mod")
    await pg.wait_for_timeout(1200); await skip(pg)
    # a veteran-style hero (no pacing gate) at the door of an ordinary cave
    await pg.evaluate("""() => { const S = window.__dbg.save(); delete S.flk; S.sideAsked = true; S.level = 20; S.hpBonus = 200; S.location = 'Wolfskull Cave'; [S.x, S.y] = WORLD.places['Wolfskull Cave'].slice(0, 2);
      if (!S.discovered.includes('Wolfskull Cave')) S.discovered.push('Wolfskull Cave'); S.trip = null; S.dungeon = null; S.cleared = {}; S.dyndun = {}; S.quests = S.quests || {};
      G.setHealth(S, G.maxHealth(S)); G.give(S, 'dd_torch', 1); window.__dbg.publish(); }""")
    await pg.evaluate(CLEAN)
    await tap(pg, "enter"); await pg.wait_for_timeout(700); await pg.evaluate(CLEAN)
    # force a dark visit with a hazard on the first fork so the screen shows every piece
    has = await pg.evaluate("""() => { const d = window.__dbg.save().dungeon; if (!d || !d.dyn) return false; d.dyn.tw = 'dark'; d.dyn.lit = null; d.dyn.aff = 'scarred'; d.dyn.occ = 'beasts';
      d.rows[0][0].hz = 'floor'; return true; }""")
    check(has, f"{lang}: the cave changed for this visit (crowd, twist, map)")
    await tap(pg, "dun"); await pg.wait_for_timeout(700); await pg.evaluate(CLEAN)
    ban = await pg.evaluate("() => { const b = document.querySelector('#dun .ddban'); return b ? b.innerText : ''; }")
    check(bool(ban), f"{lang}: the visit banner shows: {ban[:120]!r}")
    if lang == "pl": check("Bestie" in ban and "Ciemno" in ban, "pl: the banner is in Polish")
    else: check("Beasts" in ban and "Pitch dark" in ban and "Scarred" in ban, "en: crowd, twist and master on the banner")
    warn = await pg.evaluate("() => [...document.querySelectorAll('#dun .dcwarn')].map(x => x.innerText).join(' | ')")
    check("⚠" in warn, f"{lang}: a room card warns of the hazard: {warn!r}")
    over = await pg.evaluate("() => document.documentElement.scrollWidth > innerWidth + 1 || [...document.querySelectorAll('#dun .ddchip, #dun .dchoice')].some(c => c.getBoundingClientRect().right > innerWidth + 1)")
    check(not over, f"{lang}: nothing spills past 360 px")
    await pg.screenshot(path=os.path.join(OUT, f"dm_{lang}_fork.png"))
    # walk into the hazard room: the torch lights the way, the hazard rolls
    await pg.evaluate("() => document.querySelector('#dun .dchoice[data-c=\"0\"]')?.click()"); await pg.wait_for_timeout(700); await pg.evaluate(CLEAN)
    st = await pg.evaluate("() => { const d = window.__dbg.save().dungeon; return { room: !!d.room, lit: d.dyn.lit, txt: d.room ? d.room.text : '' }; }")
    check(st["room"] and st["lit"] == "torch", f"{lang}: walking in lights the torch: {st['txt'][:110]!r}")
    lit = await pg.evaluate("() => document.querySelector('#dun .ddchip.lt')?.innerText || ''")
    check(lit in ("Lit", "Oświetlone"), f"{lang}: the banner says it's lit now ({lit})")
    await pg.screenshot(path=os.path.join(OUT, f"dm_{lang}_room.png"))
    await pg.evaluate("() => { window.__dbg.save().dungeon = null; document.querySelector('#dun')?.remove(); }")
    # ---- a road tale in the game's own event window
    await pg.evaluate("""() => { const S = window.__dbg.save(); S.location = 'Whiterun'; [S.x, S.y] = WORLD.places.Whiterun.slice(0, 2); G.startTrip(S, 'Windhelm', WORLD.places.Windhelm.slice(0, 2));
      S.trip.status = 'event'; S.trip.event = ROADTALES.make(S, ROADTALES.BY.journalcamp, null, G.now(), ROADTALES.ctx(S)); window.__dbg.openEvent(); }""")
    await pg.wait_for_timeout(700)
    m = await pg.evaluate("() => { const m = document.querySelector('#modal'); return m ? { t: m.querySelector('h2')?.innerText || '', pic: !!m.querySelector('.scene.evt, img'), btn: [...m.querySelectorAll('[data-act=ev]')].map(b => b.innerText) } : null; }")
    check(m and m["btn"] and m["pic"], f"{lang}: the tale opens with a picture and choices: {m and m['t']!r} {m and m['btn']}")
    if lang == "pl": check(m and "obóz" in m["t"].lower(), "pl: the tale's title is Polish")
    await pg.screenshot(path=os.path.join(OUT, f"dm_{lang}_tale.png"))
    await pg.evaluate("() => document.querySelector('#modal [data-act=ev][data-c=read]')?.click()"); await pg.wait_for_timeout(700)
    step = await pg.evaluate("() => window.__dbg.save().trip?.event?.step || ''")
    btn2 = await pg.evaluate("() => [...document.querySelectorAll('#modal [data-act=ev]')].map(b => b.innerText)")
    check(step == "b" and any("%" in x for x in btn2), f"{lang}: the second step, with a chance on the button: {btn2}")
    over = await pg.evaluate("() => document.documentElement.scrollWidth > innerWidth + 1")
    check(not over, f"{lang}: the event window fits 360 px")
    await pg.screenshot(path=os.path.join(OUT, f"dm_{lang}_tale2.png"))
    real = [e for e in errs if "net::" not in e and "Failed to fetch" not in e]
    check(not real, f"{lang}: no page errors {real[:3]}")
    await ctx.close()

async def main():
    try:
        async with async_playwright() as p:
            chrome = os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)
            b = await p.chromium.launch(executable_path=chrome, args=["--no-sandbox"])
            if srv: await asyncio.sleep(1.5)
            for lang in ("en", "pl"): await run(b, lang)
            await b.close()
    finally:
        if srv: srv.terminate(); srv.wait()
    print("dynmod_ui:", "FAILED " + str(len(bad)) if bad else "ok")
    sys.exit(1 if bad else 0)

asyncio.run(main())
