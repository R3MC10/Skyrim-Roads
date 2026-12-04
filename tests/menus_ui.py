"""Menu hub (menuhub.js), menu hints (menuhints.js), headers with Search/Menu, folded settings, scrolling.
Every screen is at most 2 taps away (Menu + tile), every screen scrolls to its bottom above the tab bar, search finds
screens (English and Polish) and jumps there, hints show once. Phone and PC sizes. Usage: python3 menus_ui.py PORT"""
import asyncio, sys, os, json
from playwright.async_api import async_playwright
_SHOTS = (os.environ.get("SHOTS") or os.path.join(__import__("tempfile").gettempdir(), "rotn_shots")).replace("\\", "/").rstrip("/") + "/"
PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
OUT = _SHOTS + "menus/"; os.makedirs(OUT, exist_ok=True)
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m)
    if not c: fails.append(m)
CLEAR = "document.querySelectorAll('#modal,#lvlpick,.levelup,#lvlup').forEach(m=>m.remove())"
STATE = """()=>({tab: __ui.tab, hub: !!document.getElementById('mhub'), sky: document.querySelector('#sky .sky-page.on')?.dataset.id || (document.getElementById('sky') ? 'open' : null),
  modal: document.querySelector('#modal .sheet h2')?.textContent || (document.querySelector('#modal') ? 'modal' : null), srch: !!document.querySelector('#srch')})"""
BOTTOM = """()=>{ window.scrollTo(0, 1e7); const side=document.querySelector('#side');
  /* the screen may scroll itself (PC: #side or a parent is the scroll box): scroll every scrollable ancestor to the bottom */
  for (let e=side; e; e=e.parentElement) if (e.scrollHeight>e.clientHeight+2 && /auto|scroll/.test(getComputedStyle(e).overflowY)) e.scrollTop=1e7;
  const tabs=document.querySelector('#tabs'); const tr=tabs&&!tabs.classList.contains('hide')?tabs.getBoundingClientRect():null;
  let tb=tr && tr.top>innerHeight/2 ? tr.top : innerHeight;   /* phones: tab bar at the bottom; PC: it sits on top, the window is the limit */
  for (let e=side; e && e!==document.body; e=e.parentElement) if (/auto|scroll/.test(getComputedStyle(e).overflowY)) { tb=Math.min(tb, e.getBoundingClientRect().bottom); break; } const kids=side?[...side.querySelectorAll('button,.btn,p,.item,h2,h3,input,summary')].filter(e=>e.getClientRects().length && !e.closest('details:not([open]) > :not(summary)')):[];
  const last=kids[kids.length-1]; return {tb:Math.round(tb), last: last?Math.round(last.getBoundingClientRect().bottom):0}; }"""
async def run(b, W, H, lang, tag):
    ctx = await b.new_context(viewport={"width": W, "height": H}, device_scale_factor=1, has_touch=W < 900)
    pg = await ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.add_init_script(f"try{{localStorage.setItem('rotn_prefs', JSON.stringify({{lang:'{lang}'}}))}}catch(e){{}}")
    await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&notut&p=mn{tag}"); await pg.wait_for_timeout(2500)
    await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(800)
    await pg.fill("#nm", "Sigrid"); await pg.click("#begin"); await pg.wait_for_timeout(2500)
    await pg.evaluate(CLEAR)
    await pg.evaluate("""()=>{const S=__dbg.save(); S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; S.gold=1234; S.discovered.push('Whiterun'); G.give(S,'iron_sword'); S.level=12; S.pendingLevels=0; __ui.go('map');}""")
    await pg.wait_for_timeout(500)
    st = lambda: pg.evaluate(STATE)
    async def tap(sel):
        await pg.evaluate(CLEAR); await pg.evaluate(f"document.querySelector({json.dumps(sel)}).click()"); await pg.wait_for_timeout(450)
    # ---- the Menu button opens the hub; first hint shows; back closes it
    await tap("#sndBtn"); s = await st(); ok(s["hub"], f"[{tag}] Menu button opens the hub")
    ok(await pg.evaluate("!!document.querySelector('#mhub .mh-hint[data-hint=hub1]')"), f"[{tag}] first visit: hub hint")
    await pg.screenshot(path=OUT + f"{tag}_hub.png")
    for i in range(4):
        if await pg.evaluate("!!document.querySelector('#mhub [data-mhint=ok]')"): await pg.evaluate("document.querySelector('#mhub [data-mhint=ok]').click()"); await pg.wait_for_timeout(120)
    ok(not await pg.evaluate("!!document.querySelector('#mhub .mh-hint')"), f"[{tag}] hub hints done after Got it")
    here = await pg.evaluate("document.querySelectorAll('#mhub .mh-here').length")
    ok(here == 0, f"[{tag}] [towntab] the town's places left the hub (Area tab has them)")
    big = await pg.evaluate("document.querySelectorAll('#mhub .mh-t[data-big]').length")
    ok(5 <= big <= 7, f"[{tag}] [towntab] a few big tiles ({big})")
    await pg.evaluate("__ui.back()"); await pg.wait_for_timeout(200); ok(not (await st())["hub"], f"[{tag}] back closes the hub")
    await tap("#sndBtn"); ok(not await pg.evaluate("!!document.querySelector('#mhub .mh-hint')"), f"[{tag}] hub hints don't come back")
    # ---- every tile, reached with 2 taps: Menu + tile
    tiles = await pg.evaluate("[...document.querySelectorAll('#mhub .mh-t[data-mh], #mhub .mh-c[data-mh]')].map(b=>b.dataset.mh)")   # [towntab] big tiles + All screens
    ok(len(tiles) >= 25, f"[{tag}] tiles {len(tiles)}")
    expect = {"hero": ("tab", "hero"), "stats": ("tab", "stats"), "follower": ("tab", "follower"), "items": ("sky", "items"), "pack": ("tab", "pack"), "magic": ("sky", "magic"),
              "stars": ("tab", "stars"), "perks": ("tab", "perks"), "area": ("tab", "town"), "map": ("tab", "map"), "places": ("tab", "places"), "quests": ("tab", "log"), "tasks": ("tab", "log"),
              "news": ("tab", "world"), "library": ("tab", "library"), "ach": ("tab", "ach"), "diary": ("tab", "diary"), "party": ("tab", "social"), "friends": ("tab", "social"), "msgs": ("tab", "social"),
              "chat": ("tab", "social"), "trades": ("tab", "social"), "faction": ("tab", "social"), "company": ("tab", "social"), "realm": ("tab", "social"), "settings": ("modal", None),
              "guide": ("modal", None), "account": ("modal", None), "notes": ("any", None), "bug": ("any", None), "hints": ("hub", None)}
    for t in tiles:
        if t == "title": continue
        await pg.evaluate(CLEAR); await pg.evaluate("window.__ui.closeMenu && __ui.closeMenu(); MENUHUB.open()"); await pg.wait_for_timeout(150)
        await pg.evaluate(f"document.querySelector('#mhub [data-mh=\"{t}\"]').click()"); await pg.wait_for_timeout(500)
        s = await st()
        if t.startswith("shop:"):
            good = s["tab"] == "town" and not s["hub"]
        else:
            k, v = expect.get(t, ("any", None))
            good = (not s["hub"] if k != "hub" else s["hub"]) and (k in ("any", "hub") or (k == "tab" and s["tab"] == v and not s["sky"]) or (k == "sky" and s["sky"] in (v, "open")) or (k == "modal" and s["modal"]))
        ok(good, f"[{tag}] tile {t} → {s}")
        if await pg.evaluate("typeof BUGREPORT!=='undefined' && BUGREPORT.isOpen()"): await pg.evaluate("BUGREPORT.close()")
        await pg.evaluate("window.__ui.closeMenu && __ui.closeMenu()")
    # ---- every screen: header with Search + Menu, and the bottom is reachable above the tab bar
    for sc in ["map", "places", "world", "town", "hero", "stars", "perks", "stats", "follower", "settings", "log", "library", "ach", "diary", "social", "pack"]:
        await pg.evaluate(CLEAR); await pg.evaluate(f"__ui.go('{sc}')"); await pg.wait_for_timeout(400); await pg.evaluate(CLEAR)
        if sc not in ("map", "town"):
            ok(await pg.evaluate("!!document.querySelector('#side [data-mhnav=menu]') && !!document.querySelector('#side [data-mhnav=search]')"), f"[{tag}] {sc}: Search and Menu buttons on the screen")
        ok(not await pg.evaluate("!!document.getElementById('mhub')"), f"[{tag}] {sc}: going to a screen closes the hub")
        r = await pg.evaluate(BOTTOM)
        ok(r["last"] <= r["tb"] + 1, f"[{tag}] {sc}: scrolls to the bottom above the tab bar {r}")
    await pg.evaluate("__ui.go('hero')"); await pg.wait_for_timeout(300); await pg.evaluate("window.scrollTo(0,0)")
    await pg.screenshot(path=OUT + f"{tag}_hero.png")
    # ---- settings fold into sections
    await pg.evaluate(CLEAR); await pg.evaluate("__ui.settings()"); await pg.wait_for_timeout(400)
    n = await pg.evaluate("document.querySelectorAll('#modal details.mh-set').length"); ok(n >= 8, f"[{tag}] settings fold into {n} sections")
    ok(await pg.evaluate("[...document.querySelectorAll('#modal .sheet > .setrow')].length") == 0, f"[{tag}] no settings row left outside a section")
    await pg.screenshot(path=OUT + f"{tag}_settings.png")
    # ---- search from a screen header: screens first, then jump there
    await pg.evaluate(CLEAR); await pg.evaluate("__ui.go('log')"); await pg.wait_for_timeout(300); await pg.evaluate(CLEAR)
    await pg.evaluate("document.querySelector('#side [data-mhnav=search]').click()"); await pg.wait_for_timeout(400)
    ok((await st())["srch"], f"[{tag}] magnifier on the screen opens search")
    word = "kowal" if lang == "pl" else "forge"
    await pg.fill("#srch .srch-q input, #srch input", word); await pg.wait_for_timeout(700)
    g = await pg.evaluate("[...document.querySelectorAll('#srch .srch-g')].map(h=>h.textContent.trim())[0]||''")
    ok("Go to" in g or "Przejdź" in g, f"[{tag}] '{word}': screens come first ({g})")
    await pg.screenshot(path=OUT + f"{tag}_search.png")
    if lang == "pl":
        en = await pg.evaluate("[...document.querySelectorAll('#srch .srch-g')].map(h=>h.textContent).join('|')")
        ok("Items in the game" not in en and "Your items" not in en, f"[{tag}] search group names in Polish ({en})")
    await pg.evaluate("document.querySelector('#srch .srch-r').click()"); await pg.wait_for_timeout(600)
    s = await st(); ok(s["tab"] == "town" and not s["srch"], f"[{tag}] search result jumps to the town ({s})")
    # ---- screen hints once
    await pg.evaluate(CLEAR); await pg.evaluate("__ui.go('social')"); await pg.wait_for_timeout(300)
    ok(await pg.evaluate("!!document.querySelector('#side .mh-hint')"), f"[{tag}] first visit to Social: a hint")
    await pg.evaluate("document.querySelector('#side .mh-hint [data-mhint=ok]').click()"); await pg.wait_for_timeout(100)
    await pg.evaluate("__ui.go('map')"); await pg.wait_for_timeout(200); await pg.evaluate("__ui.go('social')"); await pg.wait_for_timeout(300)
    ok(not await pg.evaluate("!!document.querySelector('#side .mh-hint')"), f"[{tag}] the Social hint shows once")
    ok(not errs, f"[{tag}] no page errors {errs[:3]}")
    await ctx.close()
async def main():
    async with async_playwright() as p:
        exe = os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)
        b = await (p.chromium.launch(executable_path=exe, args=["--no-sandbox"]) if exe else p.chromium.launch(args=["--no-sandbox"]))
        await run(b, 360, 800, "en", "p360")
        await run(b, 412, 915, "pl", "p412pl")
        await run(b, 1280, 800, "en", "pc")
        await b.close()
    print("FAILED: " + str(len(fails)) if fails else "menus ok")
    sys.exit(1 if fails else 0)
asyncio.run(main())
