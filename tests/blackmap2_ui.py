"""Black map, round 2 (branch claude/blackmap2), on an Android-like phone, plus the Diagnostics screen.
Owner's Android phone, 3 Dec 2026 10:12, after round 1: the World tab map was black, the level circle, name, date and
gold empty, the map's top ribbon empty, no Favourites button; the panel, tabs and map buttons below still worked.
That is the screen you get when ui.js start() stops part-way after the party watcher drew the panel: the map's drawing
loop, the 1 s update and Favourites are set up at the end of start(). (A canvas running out of memory would not empty
the hero bar, which is plain text.)
Settings: Android WebView user agent, pixel density 3.5, 412x915 and 360x780, touch, Polish, ?released&nosamples.
Cases (hero made, game closed and reopened, Continue):
  - normal: the map draws, hero bar and Favourites are there, nothing failed
  - start-up part broken on purpose (TOWNS.guardCheck late in start(), DIFF.mount, SAMEVER.watch): the same, and the part
    is listed in Diagnostics and logged (main: black map + empty hero bar, as on the owner's phone)
  - the phone takes the map's canvas memory away and gives it back (contextlost / contextrestored): the map paints again
  - Menu → Diagnostics (hub tile) opens the screen in Polish with build, engine, pixel density, the failed part and the map
    canvas; it fits 360 px without sideways scrolling; Back closes it
Usage: python3 blackmap2_ui.py PORT   (node serve.js PORT first; bundled build: node serve.js PORT ../www after
node scripts/build.mjs). Screenshots go to SHOTS (default /tmp/blackmap2)."""
import asyncio, os, sys
from playwright.async_api import async_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
OUT = os.environ.get("SHOTS", "/tmp/blackmap2"); os.makedirs(OUT, exist_ok=True)
UA = "Mozilla/5.0 (Linux; Android 14; SM-S918B Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.135 Mobile Safari/537.36"
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)

BREAK = """() => { const boom = () => { throw new Error('blackmap2 test: broken on purpose'); };
  TOWNS.guardCheck = boom; DIFF.mount = boom; SAMEVER.watch = boom; return true; }"""
LOOK = """() => {
  const lit = (c) => { if (!c || !c.width || !c.height) return 0; let n = 0;
    try { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 0; i < d.length; i += 4 * 29) if (d[i + 3] > 0 && d[i] + d[i + 1] + d[i + 2] > 60) n++; } catch (e) { return -1; }
    return n; };
  const m = document.getElementById('map');
  return { map: lit(m), px: m ? [m.width, m.height] : null, name: (document.getElementById('nm') || {}).textContent || '',
    lvl: ((document.getElementById('lvlb') || {}).textContent || '').trim(), fav: !!document.getElementById('favBtn'),
    failed: Object.keys(DIAG.failed()), draws: (DIAG.canvases().find((c) => c.name === 'map') || {}).draws || 0 };
}"""

async def boot(b, w, h, tag, broken):
    ctx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=3.5, is_mobile=True, has_touch=True, locale="pl-PL", user_agent=UA)
    await ctx.add_init_script("if(!localStorage.getItem('rotn_prefs'))localStorage.setItem('rotn_prefs',JSON.stringify({lang:'pl'}));try{localStorage.removeItem('rotn_roadview')}catch(e){}")
    pg = await ctx.new_page(); errs, logs = [], []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.on("console", lambda m: logs.append(m.text[:200]) if m.type == "error" else None)
    url = f"http://localhost:{PORT}/index.html?notut&released&nosamples&p=bm2{w}{int(broken)}"
    await pg.goto(url); await pg.wait_for_timeout(2500)
    await pg.click(".press"); await pg.wait_for_timeout(500); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(800)
    for _ in range(15):
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save())"): break
        try:
            if await pg.query_selector("#nm"): await pg.fill("#nm", "Mapka")
            bt = await pg.query_selector("#begin")
            if bt: await bt.click(timeout=1500)
        except Exception: pass
        await pg.wait_for_timeout(600)
    await pg.evaluate("() => { const S = window.__dbg.save(); if (S.intro) S.intro.done = true; Store.save(S); }")
    await pg.wait_for_timeout(1200)
    await pg.goto(url); await pg.wait_for_timeout(2500)
    if broken: await pg.evaluate(BREAK)
    await pg.click(".press"); await pg.wait_for_timeout(600)
    await pg.click(".mi[data-t=continue]"); await pg.wait_for_timeout(4000)
    for _ in range(8):
        sk = await pg.query_selector(".sc-skip, [data-sc=skip], #modal [data-act=close], #modal .btn.pri")
        if not sk: break
        try: await sk.click(timeout=1500)
        except Exception: await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
        await pg.wait_for_timeout(700)
    await pg.evaluate("document.querySelectorAll('#modal, .intro, .sc-over').forEach(m=>m.remove())")
    await pg.wait_for_timeout(2500)
    return ctx, pg, errs, logs

async def case(b, w, h, broken):
    tag = f"{w}x{h} {'broken' if broken else 'normal'}"
    ctx, pg, errs, logs = await boot(b, w, h, tag, broken)
    z = await pg.evaluate(LOOK)
    await pg.screenshot(path=f"{OUT}/{tag.replace(' ', '_')}.png")
    ok(z["map"] > 300, f"[{tag}] the map is drawn, not an empty black frame ({z['map']} lit samples, {z['px']} px)")
    ok(z["name"] == "Mapka" and z["lvl"] != "", f"[{tag}] the hero bar shows the name and level ({z['name']!r}, {z['lvl']!r})")
    ok(z["fav"], f"[{tag}] the Favourites button is there")
    if broken:
        want = {"start TOWNS", "start DIFF", "start SAMEVER"}
        ok(want <= set(z["failed"]), f"[{tag}] Diagnostics lists the broken start-up parts {z['failed']}")
        ok(any("[tick] start TOWNS failed" in l for l in logs), f"[{tag}] the failure is logged for the bug report")
        ok(not errs, f"[{tag}] the broken parts don't escape as page errors {errs[:2]}")
    else:
        ok(not errs, f"[{tag}] no page errors {errs[:2]}")
        ok(not z["failed"], f"[{tag}] nothing failed {z['failed']}")
    # the phone takes the map's drawing memory away and gives it back
    d0 = z["draws"]
    await pg.evaluate("""() => { const m = document.getElementById('map'); m.dispatchEvent(new Event('contextlost'));
      m.getContext('2d').clearRect(0, 0, m.width, m.height); m.dispatchEvent(new Event('contextrestored')); }""")
    await pg.wait_for_timeout(1500)
    z2 = await pg.evaluate(LOOK)
    ok(z2["map"] > 300 and z2["draws"] > d0, f"[{tag}] after the canvas memory comes back the map paints again ({z2['map']} lit, draws {d0}→{z2['draws']})")
    # Menu → Diagnostics
    await pg.click("#sndBtn"); await pg.wait_for_timeout(900)
    t = await pg.query_selector("[data-mh=diag]")
    if not t:
        await pg.evaluate("() => { const s = document.querySelector('.mh-search') ; }")
    ok(t is not None, f"[{tag}] the Menu has a Diagnostics tile")
    if t:
        await t.scroll_into_view_if_needed(); await t.click(); await pg.wait_for_timeout(700)
    else: await pg.evaluate("DIAG.open()")
    d = await pg.evaluate("""() => { const x = document.getElementById('diag'); if (!x) return null; const s = x.querySelector('.dgsheet');
      return { text: x.innerText, wide: s.scrollWidth > s.clientWidth + 2 || document.documentElement.scrollWidth > innerWidth + 2 }; }""")
    await pg.screenshot(path=f"{OUT}/{tag.replace(' ', '_')}_diag.png")
    ok(d is not None, f"[{tag}] Diagnostics opens")
    if d:
        tx = d["text"]
        ok("DIAGNOSTYKA" in tx.upper() and "Gęstość pikseli" in tx and "3.5" in tx and "WebView 131" in tx, f"[{tag}] Polish screen with pixel density and WebView ({tx[:160]!r})")
        ok("map " in tx and "px" in tx, f"[{tag}] the map canvas is listed")
        ok(("start TOWNS" in tx) == broken, f"[{tag}] the failed part shows only when something failed")
        ok(not d["wide"], f"[{tag}] fits the screen width")
        await pg.evaluate("window.__ui.back()"); await pg.wait_for_timeout(300)
        ok(not await pg.query_selector("#diag"), f"[{tag}] Back closes it")
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--disable-gpu"])
        for w, h in [(412, 915), (360, 780)]:
            for broken in (False, True):
                await case(b, w, h, broken)
        await b.close()
    print("blackmap2_ui " + ("ok" if not fails else f"FAILED ({len(fails)})"))
    sys.exit(1 if fails else 0)

asyncio.run(main())
