"""wipenotice.js on the title screen: the 'big update on Friday 4 Dec' heads-up shows on the main menu (EN + PL), doesn't cover
the menu buttons, 'Got it' hides it for the day (also after a reload), and it's gone when the release flag is on.
The clock is pinned to Thu 3 Dec 2026 so the test means the same thing any day.
Usage: python3 wipenotice_ui.py PORT   (node serve.js PORT first)"""
import asyncio, sys
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8891"
fails = 0
def ok(c, m):
    global fails
    print(("ok   " if c else "FAIL ") + m)
    if not c: fails += 1
CLOCK = "(()=>{const T=Date.parse('2026-12-03T10:00:00Z'), RD=Date; const off=T-RD.now(); class D extends RD{constructor(...a){super(...(a.length?a:[RD.now()+off]))} static now(){return RD.now()+off}}; window.Date=D;})();"

async def run(b, w, h, lang, tag):
    ctx = await b.new_context(viewport={"width": w, "height": h})
    pg = await ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.add_init_script(CLOCK + (f"localStorage.setItem('rotn_prefs', JSON.stringify({{lang:'pl'}}));" if lang == "pl" else ""))
    await pg.goto(f"http://localhost:{PORT}/index.html?notut&p=wn{tag}")
    await pg.wait_for_selector(".press", timeout=30000); await pg.click(".press"); await pg.wait_for_timeout(700)
    n = await pg.query_selector(".wipenote")
    ok(bool(n), f"[{tag}] the notice shows on the main menu")
    if n:
        txt = await n.inner_text()
        want = ("piątek 4 grudnia", "od nowa", "Jasne") if lang == "pl" else ("Friday 4 December", "start fresh", "Got it")
        ok(all(x.lower() in txt.lower() for x in want), f"[{tag}] notice text: {txt[:90]!r}")
        nb = await n.bounding_box()
        mis = await pg.evaluate("[...document.querySelectorAll('.title .mi')].map(e=>{const r=e.getBoundingClientRect();return [r.top,r.bottom]})")
        ok(all(t >= nb["y"] + nb["height"] - 1 or b2 <= nb["y"] + 1 for t, b2 in mis), f"[{tag}] it doesn't cover any menu button")
        btn = await n.query_selector("[data-wn]"); bb = await btn.bounding_box()
        ok(bb["height"] >= 44, f"[{tag}] 'Got it' is a big enough tap target ({bb['height']:.0f}px)")
        await pg.screenshot(path=f"/tmp/wipenotice_{tag}.png")
        await btn.click(); await pg.wait_for_timeout(300)
        ok(not await pg.query_selector(".wipenote"), f"[{tag}] 'Got it' hides it")
        await pg.reload(); await pg.wait_for_selector(".press", timeout=30000); await pg.click(".press"); await pg.wait_for_timeout(600)
        ok(not await pg.query_selector(".wipenote"), f"[{tag}] still hidden after a reload the same day")
    ok(not errs, f"[{tag}] no page errors" + ("" if not errs else ": " + " | ".join(errs[:3])))
    await ctx.close()

async def flag(b):
    ctx = await b.new_context(viewport={"width": 412, "height": 915}); pg = await ctx.new_page()
    await pg.add_init_script(CLOCK + 'window.ROTN_RELEASE = { id: "nc2-test", wipe: true };')
    await pg.goto(f"http://localhost:{PORT}/index.html?notut&p=wnflag")
    await pg.wait_for_selector(".press", timeout=30000); await pg.click(".press"); await pg.wait_for_timeout(600)
    ok(not await pg.query_selector(".wipenote"), "[flag] release flag on: no notice")
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        await run(b, 360, 800, "en", "en360")
        await run(b, 412, 915, "pl", "pl412")
        await run(b, 1280, 800, "en", "pc")
        await flag(b)
        await b.close()
    print("RESULT OK" if not fails else f"RESULT {fails} FAILED")
asyncio.run(main())
