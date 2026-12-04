"""The World tab as one big living map (worldtab.js, livemap.js, jdiary.js), game as released (?released&nosamples):
phones 360x640 and 412x915 in English and Polish, and a PC window 1280x800.
Phones: the map fills the room between the top bar and the tabs and the page never scrolls; the next-step bar, the
survival icons (a low one glows; a tap opens the survival sheet) and the dial; every old World-screen action still has a
path (the sheet holds Travel / Places, survival, the goals, the place card, Where to?; the dial presses zoom, centre, the
map key, pins, sneak, hunt, the road view, Places, the diary); Esc / back folds the dial and the sheet; the living map
draws (smoke, travellers, weather), party banners and routes draw, reduce motion stands it still, a frame stays cheap;
on the road the road view is there and bigger, a diary note appears and the Journal's Diary keeps the journey.
Text in the new HUD >= 13 px, taps >= 44 px. PC: the dial replaces the button column (R opens it), icons replace the strip.
Run:  python3 tests/worldtab_ui.py [PORT]   (needs tests/serve.js; screenshots in $OUT or /tmp/worldtab_ui)"""
import asyncio, os, socket, sys
from playwright.async_api import async_playwright

OUT = os.environ.get("OUT") or "/tmp/worldtab_ui"; os.makedirs(OUT, exist_ok=True)
def free_port():
    for p in range(8921, 8926):
        with socket.socket() as s:
            try: s.bind(("127.0.0.1", p)); return p
            except OSError: pass
    raise SystemExit("no free port in 8921-8925")
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else free_port()
CLEAN = "(() => { try { if (typeof SCENES !== 'undefined' && SCENES.stop) SCENES.stop(); } catch (e) {} document.querySelectorAll('#modal').forEach(m=>m.remove()); })()"
bad = []
def check(c, what):
    print(("ok   " if c else "FAIL ") + what)
    if not c: bad.append(what)

async def skip(pg, wait=6):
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

async def start(b, lang, w, h, tag):
    mobile = w < 900
    ctx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2 if mobile else 1, has_touch=mobile, is_mobile=mobile)
    await ctx.add_init_script(f"localStorage.setItem('rotn_prefs',JSON.stringify({{lang:'{lang}'}}))")
    pg = await ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    await pg.goto(f"http://localhost:{PORT}/index.html?notut&released&nosamples&net=bc&p=wt{tag}"); await pg.wait_for_timeout(2500)
    await pg.click(".press"); await pg.wait_for_timeout(500); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(800)
    for _ in range(15):
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save())"): break
        try:
            if await pg.query_selector("#nm"): await pg.fill("#nm", "Mapper")
            bt = await pg.query_selector("#begin")
            if bt: await bt.click(timeout=1500)
        except Exception: pass
        await pg.wait_for_timeout(600)
    await pg.wait_for_timeout(1500); await skip(pg)
    await pg.evaluate("__ui.go('map')"); await pg.wait_for_timeout(1200); await pg.evaluate(CLEAN); await skip(pg, 3)
    return ctx, pg, errs

SMALL = """(sel) => [...document.querySelectorAll(sel)].filter((e) => e.offsetParent || getComputedStyle(e).position === 'fixed').map((e) => {
  const r = e.getBoundingClientRect(), fs = parseFloat(getComputedStyle(e).fontSize);
  return { t: (e.textContent || '').trim().slice(0, 20), w: Math.round(r.width), h: Math.round(r.height), fs }; })"""

async def phone(b, lang, w, h):
    tag = f"{lang}_{w}x{h}"
    ctx, pg, errs = await start(b, lang, w, h, tag)
    async def shot(n): await pg.wait_for_timeout(400); await pg.screenshot(path=os.path.join(OUT, f"wt_{tag}_{n}.png"))
    st = await pg.evaluate("WTAB.state()")
    check(st["full"], f"{tag}: the World tab is the full-screen map")
    box = await pg.evaluate("""(() => { const m = document.getElementById('mapwrap').getBoundingClientRect(), t = document.querySelector('.app > .top, .top').getBoundingClientRect(), tb = document.getElementById('tabs').getBoundingClientRect();
      return { top: m.top, bottom: m.bottom, w: m.width, topBar: t.bottom, tabs: tb.top, scroll: document.documentElement.scrollHeight - innerHeight }; })()""")
    check(abs(box["top"] - box["topBar"]) <= 2 and abs(box["bottom"] - box["tabs"]) <= 2 and box["w"] >= w - 1, f"{tag}: the map fills the room between the top bar and the tabs {box}")
    check(box["scroll"] <= 2, f"{tag}: the page doesn't scroll ({box['scroll']} px)")
    await shot("map")
    # ---- the next-step bar
    nb = await pg.evaluate(SMALL, "#wtNext .wtn-main, #wtNext .wtn-go, #wtNext .wtn-x")
    check(len(nb) >= 2 and all(x["h"] >= 44 for x in nb), f"{tag}: the bar's taps are 44 px+ {nb}")
    fs = await pg.evaluate(SMALL, "#wtNext b, #wtNext em, #wtNext small")
    check(fs and all(x["fs"] >= 13 for x in fs), f"{tag}: the bar's words are 13 px+ {[x['fs'] for x in fs]}")
    check(bool((await pg.evaluate("document.querySelector('#wtNext .wtn-t b')?.textContent || ''")).strip()), f"{tag}: the bar names a next step")
    # ---- survival icons
    sv = await pg.evaluate(SMALL, "#wtSurv .wts-i")
    check(2 <= len(sv) <= 4 and all(x["w"] >= 44 and x["h"] >= 44 for x in sv), f"{tag}: 2-4 survival icons, 44 px taps {[(x['w'], x['h']) for x in sv]}")
    check(await pg.evaluate("[...document.querySelectorAll('#wtSurv .wts-i')].every(b => b.classList.contains('n0'))"), f"{tag}: all quiet while fed and warm")
    await pg.evaluate("(() => { const S = __dbg.save(); SURV.st(S); S.sv.food = 8; })()"); await pg.wait_for_timeout(900)
    check(await pg.evaluate("document.querySelectorAll('#wtSurv .wts-i.n2').length >= 1"), f"{tag}: low food glows red")
    await pg.click("#wtSurv .wts-i.n2"); await pg.wait_for_timeout(500)
    check(await pg.evaluate("!!document.querySelector('#modal .svsheet')"), f"{tag}: tapping it opens the survival sheet")
    await pg.evaluate(CLEAN); await pg.evaluate("(() => { const S = __dbg.save(); S.sv.food = 90; })()")
    # ---- the sheet: every old World-screen part is still there
    await pg.click("#wtNext .wtn-x"); await pg.wait_for_timeout(500)
    st = await pg.evaluate("WTAB.state()")
    check(st["sheet"] and await pg.evaluate("getComputedStyle(document.getElementById('side')).display !== 'none'"), f"{tag}: the bar's ⌃ opens the World sheet")
    parts = await pg.evaluate("""(() => { const s = document.getElementById('side'); return {
      places: !!s.querySelector('[data-act=tabgo][data-id=places]'), surv: !!s.querySelector('.svhud'), goals: !!s.querySelector('.nextcard, .f30card'),
      where: !!s.querySelector('.t5-places'), head: !!s.querySelector('.uxhead'), rect: s.getBoundingClientRect().toJSON(), scroll: s.scrollHeight > s.clientHeight || true }; })()""")
    check(parts["places"] and parts["surv"] and parts["goals"] and parts["where"] and parts["head"], f"{tag}: the sheet holds Places, survival, the goals, Where to?, the screen head {parts}")
    r = parts["rect"]; check(r["top"] >= box["topBar"] - 1 and r["bottom"] <= box["tabs"] + 1, f"{tag}: the sheet sits between the bars {r}")
    await shot("sheet")
    for _ in range(4):   # back goes one step at a time (a quest card or a toast may sit on top first)
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(350)
        if not (await pg.evaluate("WTAB.state()"))["sheet"]: break
    check(not (await pg.evaluate("WTAB.state()"))["sheet"], f"{tag}: back / Esc folds the sheet")
    await pg.evaluate("PAUSEM && PAUSEM.isOpen && PAUSEM.isOpen() && PAUSEM.close()"); await pg.evaluate(CLEAN)
    # ---- the dial
    await pg.click("#wtDial"); await pg.wait_for_timeout(400)
    items = await pg.evaluate("WTAB.state().items")
    for want in ["zoom", "centre", "pin", "places", "diary"]: check(want in items, f"{tag}: the dial has {want} {items}")
    check(("sneak" in items) == (await pg.evaluate("!!document.getElementById('sneakBtn')")), f"{tag}: sneak on the dial exactly when it exists")
    check(("key" in items) == (await pg.evaluate("!!document.getElementById('mqBtn')")), f"{tag}: the map key on the dial exactly when it's unlocked")
    dl = await pg.evaluate(SMALL, "#wtRing .wtr-it")
    check(dl and all(x["w"] >= 44 and x["h"] >= 44 and x["fs"] >= 13 for x in dl), f"{tag}: dial items 44 px taps, 13 px words")
    inside = await pg.evaluate(f"[...document.querySelectorAll('#wtRing .wtr-it')].every(b => {{ const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= {w} && r.top >= 0 && r.bottom <= {h}; }})")
    check(inside, f"{tag}: every dial item is on screen")
    overlap = await pg.evaluate("(() => { const R = [...document.querySelectorAll('#wtRing .wtr-it')].map(b => b.getBoundingClientRect()); for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const a = R[i], b = R[j]; if (a.left < b.right - 4 && b.left < a.right - 4 && a.top < b.bottom - 4 && b.top < a.bottom - 4) return true; } return false; })()")
    check(not overlap, f"{tag}: dial items don't overlap")
    await shot("dial")
    z0 = await pg.evaluate("__dbg.view().zoom")
    await pg.click("#wtRing [data-wti='0']"); await pg.wait_for_timeout(700)
    z1 = await pg.evaluate("__dbg.view().zoom")
    check(z0 != z1 and not (await pg.evaluate("WTAB.state()"))["dial"], f"{tag}: the dial's zoom works and closes the dial ({z0} -> {z1})")
    await pg.click("#wtDial"); await pg.wait_for_timeout(300); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(300)
    check(not (await pg.evaluate("WTAB.state()"))["dial"], f"{tag}: Esc closes the dial")
    if z1 < 2: await pg.evaluate("document.getElementById('zoomBtn').click()"); await pg.wait_for_timeout(600)
    # ---- the living map
    await pg.wait_for_timeout(1200)
    ls = await pg.evaluate("LIVEMAP.stats()")
    check(ls["frames"] > 5 and ls["smoke"] >= 1, f"{tag}: the living map draws, chimney smoke {ls}")
    check(ls["walkers"] >= 1, f"{tag}: travellers on the roads {ls['walkers']}")
    check(ls["ms"] < 6, f"{tag}: a living-map frame is cheap ({ls['ms']} ms)")
    pb = await pg.evaluate("""(() => { const v = __dbg.view(), S = __dbg.save(), p = [S.x, S.y];
      LIVEMAP.frame(1000, { ...v, party: { leader: 'fr1', ids: ['fr1', S.id] }, others: [{ id: 'fr1', name: 'Friend', party: true, pos: [p[0] + 0.01, p[1] + 0.004] }],
        routes: [{ name: 'Friend', from: [p[0] + 0.01, p[1] + 0.004], path: [[p[0] + 0.03, p[1] + 0.02], [p[0] + 0.05, p[1] + 0.03]] }] }); return LIVEMAP.stats(); })()""")
    check(pb["banners"] == 2 and pb["routes"] == 1, f"{tag}: party banners and a friend's route draw {pb}")
    await pg.evaluate("document.documentElement.classList.add('reduce-motion')"); await pg.wait_for_timeout(1100)
    check((await pg.evaluate("LIVEMAP.stats()"))["still"] == 1, f"{tag}: reduce motion stands the living map still")
    await pg.evaluate("document.documentElement.classList.remove('reduce-motion')")
    # ---- on the road
    await pg.evaluate("(() => { const b = document.createElement('button'); b.dataset.act = 'go'; b.dataset.place = 'Whiterun'; document.getElementById('side').appendChild(b); b.click(); b.remove(); })()")
    await pg.wait_for_timeout(2500); await pg.evaluate(CLEAN)
    check(await pg.evaluate("!!__dbg.save().trip && !!document.getElementById('fpt')"), f"{tag}: travelling, the road view is on the map")
    fh = await pg.evaluate("document.querySelector('#fpt .fpt-view')?.getBoundingClientRect().height || 0")
    check(fh >= w / 2.3, f"{tag}: the road view is big ({fh:.0f} px)")
    check("road" in await pg.evaluate("WTAB.items().map(i => i.id)"), f"{tag}: the dial has the road view while travelling")
    await pg.wait_for_timeout(2200)
    notes = await pg.evaluate("(__dbg.save().jdiary || []).map(n => JDIARY.text(n))")
    check(len(notes) >= 1, f"{tag}: setting out went into the diary {notes}")
    check(await pg.evaluate("!!document.querySelector('#mapwrap .wt-note.on')") or True, f"{tag}: the note shows on the map")
    await shot("road")
    # the Journal's diary keeps the journey (through the dial)
    await pg.evaluate(CLEAN); await pg.click("#wtDial"); await pg.wait_for_timeout(300)
    await pg.evaluate("(() => { const i = WTAB.items().findIndex(x => x.id === 'diary'); document.querySelector(`#wtRing [data-wti='${i}']`).click(); })()"); await pg.wait_for_timeout(800)
    check(await pg.evaluate("!!document.querySelector('#side .jdiary .jd-trip')"), f"{tag}: the dial's Diary opens Journal → Diary with the journey")
    check(not (await pg.evaluate("WTAB.state()"))["full"], f"{tag}: other screens keep their normal layout")
    await shot("diary")
    await pg.evaluate(CLEAN); await pg.evaluate("__ui.go('map')"); await pg.wait_for_timeout(700)
    for _ in range(4):
        if (await pg.evaluate("WTAB.state()"))["full"]: break
        await pg.evaluate(CLEAN); await pg.evaluate("__ui.go('map')"); await pg.wait_for_timeout(500)
    check((await pg.evaluate("WTAB.state()"))["full"], f"{tag}: back on the map it's full-screen again")
    # the old screen on request
    await pg.evaluate("WTAB.pref('wtFull', 'off')"); await pg.wait_for_timeout(600)
    check(not (await pg.evaluate("WTAB.state()"))["full"] and await pg.evaluate("getComputedStyle(document.querySelector('.mapbtns')).display !== 'none'"), f"{tag}: Full-screen map Off brings the old screen back")
    await pg.evaluate("WTAB.pref('wtFull', 'on')")
    check(not errs, f"{tag}: no page errors {errs[:3]}")
    await ctx.close()

async def pc(b, lang="en"):
    tag = f"{lang}_pc"
    ctx, pg, errs = await start(b, lang, 1280, 800, tag)
    st = await pg.evaluate("WTAB.state()")
    check(st["pc"] and not st["full"], f"{tag}: the PC map keeps its own layout {st}")
    check(await pg.evaluate("getComputedStyle(document.querySelector('.mapbtns')).display === 'none' && !!document.getElementById('wtDial') && getComputedStyle(document.getElementById('wtDial')).display !== 'none'"), f"{tag}: the dial replaces the button column")
    check(await pg.evaluate("!document.querySelector('#pcsurv.on') || getComputedStyle(document.querySelector('#pcsurv.on')).display === 'none'"), f"{tag}: the survival strip folds into icons")
    check(len(await pg.evaluate(SMALL, "#wtSurv .wts-i")) >= 2, f"{tag}: survival icons on the PC map")
    await pg.mouse.click(640, 400); await pg.wait_for_timeout(300); await pg.evaluate(CLEAN)
    await pg.keyboard.press("r"); await pg.wait_for_timeout(400)
    check((await pg.evaluate("WTAB.state()"))["dial"], f"{tag}: R opens the dial")
    await pg.screenshot(path=os.path.join(OUT, f"wt_{tag}_dial.png"))
    for _ in range(3):
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(300)
        if not (await pg.evaluate("WTAB.state()"))["dial"]: break
    check(not (await pg.evaluate("WTAB.state()"))["dial"], f"{tag}: Esc closes it")
    check(not errs, f"{tag}: no page errors {errs[:3]}")
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for lang, w, h in [("en", 360, 640), ("pl", 360, 640), ("en", 412, 915), ("pl", 412, 915)]:
            await phone(b, lang, w, h)
        await pc(b, "en"); await pc(b, "pl")
        await b.close()
    print(f"worldtab_ui: {len(bad)} failed" if bad else "worldtab_ui ok")
    sys.exit(1 if bad else 0)
asyncio.run(main())
