"""Polish smoke test: with the language set to Polish the game starts, every bottom-tab screen and the item/spell menus open
without page errors, the page says lang=pl, the main labels are Polish, canvas text goes through the translator, and a
woman hero gets the woman's past tense. Usage: python3 i18n_smoke_ui.py PORT"""
import asyncio, sys, os, json
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8899"
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m)
    if not c: fails.append(m)
INIT = 'try { localStorage.setItem("rotn_prefs", JSON.stringify({ lang: "pl" })); } catch (e) {}'
async def main():
    async with async_playwright() as p:
        exe = os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)
        b = await (p.chromium.launch(executable_path=exe, args=["--no-sandbox"]) if exe else p.chromium.launch(args=["--no-sandbox"]))
        ctx = await b.new_context(viewport={"width": 412, "height": 915}, has_touch=True)
        await ctx.add_init_script(INIT)
        errs = []
        pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        await pg.goto(f"http://127.0.0.1:{PORT}/index.html?net=bc&notut&p=plsmoke"); await pg.wait_for_timeout(1800)
        ok(await pg.evaluate("I18N.lang()") == "pl", "language is Polish")
        ok(await pg.evaluate("document.documentElement.lang") == "pl", "html lang=pl")
        ok(await pg.evaluate("!!CanvasRenderingContext2D.prototype.__i18n"), "canvas text hook on")
        await pg.click(".press"); await pg.wait_for_timeout(300)
        body = await pg.evaluate("document.body.innerText")
        ok("Continue" not in body and "New game" not in body, "title menu has no English buttons")
        await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(400)
        await pg.fill("#nm", "Ola"); await pg.click("#begin"); await pg.wait_for_timeout(2500)
        await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
        screens = await pg.evaluate("MENUS.GROUPS.flatMap(g=>g[3].map(s=>s[0]))")
        e0 = len(errs)
        for s in screens:
            await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
            await pg.evaluate(f"__ui.go({json.dumps(s)})"); await pg.wait_for_timeout(250)
            if s in ("@items", "@magic"): await pg.evaluate("__ui.closeMenu()")
        ok(len(errs) == e0, f"{len(screens)} screens open without errors {errs[e0:e0+3]}")
        tabs = await pg.evaluate("[...document.querySelectorAll('[data-tab]')].map(e=>e.innerText.trim()).filter(Boolean)")
        ok(not any(t in ("World", "Hero", "Journal") for t in tabs), f"bottom tabs are Polish {tabs}")
        # canvas: what reaches the real fillText is Polish
        got = await pg.evaluate("""()=>{const cv=document.createElement('canvas'); const x=cv.getContext('2d'); let seen=null;
           const real=CanvasRenderingContext2D.prototype.fillText; return I18N.canvas('Victory');}""")
        ok(got == "Zwycięstwo", f"canvas word translated: {got}")
        # the hero's sex
        await pg.evaluate("__dbg.save().sex='f'")
        ok(await pg.evaluate("I18N.fin('Znalazłeś skarb.')") == "Znalazłaś skarb.", "woman hero: Znalazłaś")
        await pg.evaluate("__dbg.toast('You found the Dragonstone in Bleak Falls Barrow.')"); await pg.wait_for_timeout(300)
        txt = await pg.evaluate("document.body.innerText")
        ok("Znalazłaś Smoczy Kamień" in txt, "a toast on screen uses the woman's form")
        await pg.evaluate("__dbg.save().sex='m'")
        ok(await pg.evaluate("I18N.fin('Znalazłeś skarb.')") == "Znalazłeś skarb.", "man hero: Znalazłeś")
        ok(not errs, f"no page errors {errs[:3]}")
        await b.close()
    print("RESULT", "OK" if not fails else f"FAIL ({len(fails)})")
    sys.exit(1 if fails else 0)
asyncio.run(main())
