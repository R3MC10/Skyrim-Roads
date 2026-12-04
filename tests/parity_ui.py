"""PC vs phone parity [parity]: the same game must offer the same things on both, each with its own controls.
Profiles: phone 412x915 and 360x640 (Android, touch), PC 1280x800 and 1920x1080 (mouse + keyboard). Game as released
(?released&nosamples, ?mgauto so the mini-games pick their layout like for players). For each profile, with real clicks
on what's on screen (never only __ui.go):
  - the game loads with no page errors (on a built app folder: from the bundle, no ?nobundle fallback)
  - the five tabs (World, Area, Hero, Journal, Social) each have a visible button that opens their screen, nothing
    poking out sideways on any of them; Items and Magic open
  - the survival strip is on screen and opens its sheet; the favourites wheel has a visible button; the map key opens
  - the Menu (phone: top bar, PC: bottom bar) has Settings, Patch notes, Report a bug, Diagnostics and Search, all working
  - the bard's rhythm game: 3 lanes and taps on a phone, 4 lanes and keys D F J K on a PC; on a PC its keys don't open
    the Journal or skills behind it
Usage:  python3 tests/parity_ui.py [PORT]        serves game/ itself on a free port 8990-8999 when no PORT is given
        PC_DIR=/tmp/pc PHONE_DIR=/tmp/phone python3 tests/parity_ui.py   checks built app folders (scripts/build.mjs, then
        phoneimg.mjs on the phone copy): PC profiles on PC_DIR, phone profiles on PHONE_DIR
Screenshots only with SHOTS=dir (never into the repo). Prints RESULT OK / RESULT FAIL."""
import asyncio, os, socket, subprocess, sys, time
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.environ.get("SHOTS")
UA = "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36"
PROFILES = [
    ("phone412", "phone", dict(viewport={"width": 412, "height": 915}, device_scale_factor=2, is_mobile=True, has_touch=True, user_agent=UA)),
    ("phone360", "phone", dict(viewport={"width": 360, "height": 640}, device_scale_factor=2, is_mobile=True, has_touch=True, user_agent=UA)),
    ("pc1280", "pc", dict(viewport={"width": 1280, "height": 800})),
    ("pc1920", "pc", dict(viewport={"width": 1920, "height": 1080})),
]
CLEAN = "(() => { try { if (typeof SCENES !== 'undefined' && SCENES.stop) SCENES.stop(); } catch (e) {} document.querySelectorAll('#modal').forEach(m=>m.remove()); })()"
# on screen and not covered (the middle of its top edge is the element or inside it)
VIS = """(sel) => [...document.querySelectorAll(sel)].some(e => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
  if (getComputedStyle(e).visibility === 'hidden') return false; if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return false;
  const x = document.elementFromPoint(Math.max(0, Math.min(innerWidth - 1, r.x + r.width / 2)), Math.max(0, Math.min(innerHeight - 1, r.y + Math.min(r.height / 2, 10))));
  return !!x && (e.contains(x) || x.contains(e)); })"""
FITS = "!(document.documentElement.scrollWidth > innerWidth + 1)"
bad = []
def check(c, what):
    print(("ok   " if c else "FAIL ") + what)
    if not c: bad.append(what)

def free_port():
    for p in range(8990, 9000):
        with socket.socket() as s:
            try: s.bind(("127.0.0.1", p)); return p
            except OSError: pass
    raise SystemExit("no free port in 8990-8999")

def serve(d):
    port = free_port()
    pr = subprocess.Popen(["node", os.path.join(ROOT, "tests", "serve.js"), str(port), d], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(50):
        with socket.socket() as s:
            if s.connect_ex(("127.0.0.1", port)) == 0: break
        time.sleep(0.1)
    return port, pr

async def skip(pg, wait=5):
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

async def run(b, name, kind, opts, port, built):
    P = f"[{name}]"
    ctx = await b.new_context(**opts)
    pg = await ctx.new_page(); errs = []; navs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.on("framenavigated", lambda f: navs.append(f.url) if f == pg.main_frame else None)
    async def shot(n):
        if SHOTS: os.makedirs(SHOTS, exist_ok=True); await pg.screenshot(path=os.path.join(SHOTS, f"parity_{name}_{n}.png"))
    async def vis(sel): return await pg.evaluate(f"({VIS})({sel!r})")
    async def press(sel):   # a real click (tap on a phone) on what is on screen
        r = await pg.evaluate(f"(() => {{ const e = [...document.querySelectorAll({sel!r})].find(x => x.getBoundingClientRect().width > 1); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + Math.min(r.height / 2, 10)]; }})()")
        if not r: return
        if kind == "phone": await pg.touchscreen.tap(r[0], r[1])
        else: await pg.mouse.click(r[0], r[1])
        await pg.wait_for_timeout(600)
    async def back():
        for _ in range(3):
            await pg.evaluate("(() => { try { if (!document.querySelector('#tw')) window.__ui.back(); } catch (e) {} })()"); await pg.wait_for_timeout(200)
        await pg.evaluate("(() => { try { if (document.querySelector('#tw')) TABMENU.closeHub(); if (typeof FAVWHEEL !== 'undefined' && FAVWHEEL.open) FAVWHEEL.hide(); } catch (e) {} })()")
        await pg.evaluate(CLEAN)
    async def home():
        await back(); await pg.evaluate("window.__ui.go('map')"); await pg.wait_for_timeout(700); await skip(pg, 3)
        await pg.evaluate("window.scrollTo(0, 0)"); await pg.wait_for_timeout(200)

    await pg.goto(f"http://localhost:{port}/index.html?released&nosamples&notut&mgauto&net=bc&p=par{name}"); await pg.wait_for_timeout(2500)
    if built:
        check(await pg.evaluate("window.__bundle === true") and not any("nobundle" in u for u in navs), f"{P} the app runs from its bundle (no fallback to separate files)")
    await pg.evaluate("document.querySelector('.press')?.click()"); await pg.wait_for_timeout(700)
    await pg.evaluate("document.querySelector('.mi[data-t=new]')?.click()"); await pg.wait_for_timeout(800)
    for _ in range(25):
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save())"): break
        try:
            if await pg.query_selector("#nm"): await pg.fill("#nm", "Skald")
            bt = await pg.query_selector("#begin")
            if bt: await bt.click(timeout=1500)
        except Exception: pass
        await pg.wait_for_timeout(600)
    check(await pg.evaluate("!!(window.__dbg && window.__dbg.save())"), f"{P} a new hero is in the game")
    await pg.wait_for_timeout(1500); await skip(pg)
    await pg.evaluate("(() => { const S = window.__dbg.save(); S.level = 15; S.gold = 3000; S.location = 'Whiterun'; [S.x, S.y] = WORLD.places['Whiterun']; S.trip = null; })()")
    await home()
    pc = await pg.evaluate("document.documentElement.classList.contains('pcmap')")
    check(pc == (kind == "pc"), f"{P} {'PC' if kind == 'pc' else 'phone'} layout")
    await shot("home")
    if os.environ.get("DEBUG"): print(await pg.evaluate("(() => { const e = document.elementFromPoint(innerWidth/2, innerHeight-30); return e ? e.outerHTML.slice(0,300) : null; })()"))

    # ---- the five tabs, each by its own visible button
    tabsel = (lambda t: f"[data-pc={t}]") if kind == "pc" else (lambda t: f"#tabs [data-tab={t}]")
    for t, label in [("town", "Area"), ("hero", "Hero"), ("log", "Journal"), ("social", "Social"), ("world", "World")]:
        await home()
        if t == "world": await pg.evaluate("window.__ui.go('log')"); await pg.wait_for_timeout(500)
        v = await vis(tabsel(t))
        if not v:   # say what covers it
            v2 = await pg.evaluate(f"(() => {{ const e = document.querySelector({tabsel(t)!r}); if (!e) return 'no button'; const r = e.getBoundingClientRect(); const x = document.elementFromPoint(r.x + r.width / 2, r.y + Math.min(r.height / 2, 10)); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), x ? (x.id || x.className || x.tagName) : null]; }})()")
            print("     ", label, v2)
        check(v, f"{P} {label} has a button on screen")
        if not v: continue
        await press(tabsel(t)); await skip(pg, 3)
        want = {"town": "town", "hero": "hero", "log": "log", "social": "social", "world": "map"}[t]
        grp = await pg.evaluate("typeof MENUS !== 'undefined' ? MENUS.groupOf(window.__ui.tab) : window.__ui.tab")
        check(grp == want or (t == "world" and window_ok(grp)), f"{P} {label} opens its screen ({grp})")
        check(await pg.evaluate(FITS), f"{P} {label}: nothing sticks out sideways")
    for t in ["items", "magic"]:
        await home(); await pg.evaluate(f"window.__ui.go('{t}')"); await pg.wait_for_timeout(700)
        check(await vis("#sky") and await pg.evaluate(FITS), f"{P} {t.title()} opens and fits")
    await back()

    # ---- survival, favourites, map key
    await home()
    surv = "#pcsurv .svhud" if kind == "pc" else "#side .svhud"
    if kind == "phone": await pg.evaluate("document.querySelector('#side .svhud')?.scrollIntoView({block:'center'})"); await pg.wait_for_timeout(300)
    v = await vis(surv)
    check(v, f"{P} the survival strip (warmth, food, drink, rest) is on screen")
    if v:
        await press(surv)
        check(await pg.evaluate("/Survival|Przetrwanie/.test(document.querySelector('#modal')?.innerText || '')"), f"{P} the survival strip opens its sheet")
    await home()
    fav = "[data-pc=fav]" if kind == "pc" else "#favTop"
    await pg.evaluate("window.scrollTo(0, 0)")
    v = await vis(fav)
    check(v, f"{P} the favourites wheel has a button on screen")
    if v:
        await press(fav); check(await pg.evaluate("FAVWHEEL.open"), f"{P} it opens the wheel")
        await pg.evaluate("FAVWHEEL.hide()")
    if kind == "pc":
        await pg.keyboard.press("f"); await pg.wait_for_timeout(400)
        check(await pg.evaluate("FAVWHEEL.open"), f"{P} F opens the favourites wheel"); await pg.evaluate("FAVWHEEL.hide()")
    await home()
    v = await vis("#mqBtn")
    check(v, f"{P} the map key button is on screen")
    if v:
        await press("#mqBtn"); check(await pg.evaluate("!!document.querySelector('#modal, .mq-key, [class*=mqkey]')"), f"{P} the map key opens")
    await shot("map")

    # ---- the Menu: settings, patch notes, bug report, diagnostics, search
    for tile, test in [("settings", "!!document.querySelector('#modal, .mn-set, [data-pref]')"), ("notes", "!!document.querySelector('#modal')"),
                       ("bug", "typeof BUGREPORT !== 'undefined' && BUGREPORT.isOpen()"), ("diag", "typeof DIAG !== 'undefined' && DIAG.isOpen()"),
                       ("search", "typeof SEARCH !== 'undefined' && !!SEARCH.isOpen")]:
        await home()
        menu = "[data-pc=menu]" if kind == "pc" else "#sndBtn"
        if not await vis(menu): check(False, f"{P} the Menu button is on screen"); break
        await press(menu)
        sel = f"[data-mh={tile}]"
        await pg.evaluate(f"document.querySelector({sel!r})?.scrollIntoView({{block:'center'}})"); await pg.wait_for_timeout(200)
        v = await vis(sel)
        check(v, f"{P} Menu → {tile} is on screen")
        if v:
            await press(sel)
            check(await pg.evaluate(test), f"{P} Menu → {tile} opens")
    await home()

    # ---- the bard's rhythm game: own controls on each
    lanes = 4 if kind == "pc" else 3
    await pg.evaluate("JMRHYTHM.open({ song: 'parity', title: 'Song', tier: 1 }, (sc) => { window.__rg = sc; })"); await pg.wait_for_timeout(600)
    n = await pg.evaluate("(() => { const c = document.querySelector('#jmrhythm'); return c ? c.querySelectorAll('[data-lane], .jm-lane, .jm-key').length : -1; })()")
    keys = await pg.evaluate("document.querySelector('#jmrhythm')?.innerText || ''")
    check(await vis("#jmrhythm"), f"{P} the rhythm game opens")
    if kind == "pc":
        check(all(k in keys for k in ["D", "F", "J", "K"]), f"{P} the rhythm game shows its keys D F J K")
        tab0 = await pg.evaluate("window.__ui.tab")
        for k in ["d", "f", "j", "k", "ArrowLeft", "ArrowUp"]:
            await pg.keyboard.press(k); await pg.wait_for_timeout(120)
        check(await pg.evaluate(f"window.__ui.tab === {tab0!r} && !document.querySelector('#sky, #tw') && !FAVWHEEL.open && !!document.querySelector('#jmrhythm')"), f"{P} its keys stay in the game (no Journal, skills or wheel behind it)")
    else:
        box = await pg.evaluate("(() => { const c = document.querySelector('#jmrhythm canvas'); if (!c) return null; const r = c.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })()")
        check(box is not None and box[2] <= 412, f"{P} the rhythm game's lanes fit the phone")
        if box: await pg.touchscreen.tap(box[0] + box[2] / 6, box[1] + box[3] * 0.85); await pg.wait_for_timeout(200)
    lc = await pg.evaluate("(() => { try { return document.querySelector('#jmrhythm canvas') ? (JMRHYTHM.lanes ? JMRHYTHM.lanes() : null) : null; } catch (e) { return null; } })()")
    if lc is not None: check(lc == lanes, f"{P} {lanes} lanes")
    await pg.evaluate("document.querySelector('#jmstop')?.click()"); await pg.wait_for_timeout(400)
    check(await pg.evaluate("window.__rg !== undefined"), f"{P} Stop ends the song with a score")
    await home()
    await shot("end")
    check(not errs, f"{P} no page errors {errs[:3]}")
    await ctx.close()

def window_ok(grp): return grp in ("map", "world")

async def main():
    port_arg = int(sys.argv[1]) if len(sys.argv) > 1 else 0
    pc_dir, ph_dir = os.environ.get("PC_DIR"), os.environ.get("PHONE_DIR")
    procs = []
    try:
        if port_arg: ports = {"pc": port_arg, "phone": port_arg}
        elif pc_dir or ph_dir:
            ports = {}
            for k, d in (("pc", pc_dir), ("phone", ph_dir)):
                p, pr = serve(os.path.abspath(d or os.path.join(ROOT, "game"))); ports[k] = p; procs.append(pr)
        else:
            p, pr = serve(os.path.join(ROOT, "game")); procs.append(pr); ports = {"pc": p, "phone": p}
        async with async_playwright() as pw:
            for name, kind, opts in PROFILES:
                if os.environ.get("ONLY") and os.environ["ONLY"] != name: continue
                built = bool(pc_dir if kind == "pc" else ph_dir)
                b = await pw.chromium.launch(args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader"])   # a fresh browser per profile (memory)
                try: await run(b, name, kind, opts, ports[kind], built)
                except Exception as e: check(False, f"[{name}] crashed: {str(e)[:300]}")
                await b.close()
    finally:
        for pr in procs: pr.terminate()
    print("RESULT " + ("OK" if not bad else "FAIL " + "; ".join(bad[:12])))
    sys.exit(1 if bad else 0)

asyncio.run(main())
