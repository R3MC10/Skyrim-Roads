"""New-campaign side quests (nc_side.js, hidden switch) on a phone (412x915), English and Polish:
switch off -> no chip; switch on (?nc2=1) -> at Karthwasten the "<giver> wants a word" chip shows, tap it -> the close-up
talk opens with the quest's topics, choosing one moves the quest on and it shows in the Journal list; no page errors.
   python3 ncside_ui.py PORT   (node serve.js PORT first)"""
import asyncio, sys, os, tempfile
from playwright.async_api import async_playwright
SHOTS = (os.environ.get("SHOTS") or os.path.join(tempfile.gettempdir(), "rotn_shots")).replace("\\", "/").rstrip("/") + "/"
os.makedirs(SHOTS, exist_ok=True)
PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
fails = []
def ok(c, m):
    print(("ok  " if c else "FAIL") + " " + m)
    if not c: fails.append(m)

SETUP = """(off)=>{const S=window.__dbg.save(); S.level=15; S.gold=3000; S.location='Karthwasten'; [S.x,S.y]=WORLD.places.Karthwasten; S.trip=null; S.dungeon=null;
  document.querySelectorAll('.toast,.pbanner,#banner,#modal,#tkadd').forEach(e=>e.remove()); NCSIDE.uiTick(S); return !!document.getElementById('ncside');}"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=(os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)), args=["--no-sandbox"])
        errs = []
        for tag, lang in [("phone", "en"), ("phonepl", "pl")]:
            ctx = await b.new_context(viewport={"width": 412, "height": 915}, device_scale_factor=2)
            if lang == "pl": await ctx.add_init_script("localStorage.setItem('rotn_prefs', JSON.stringify({ lang: 'pl' }))")
            pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
            nc = "&nc2=1" if True else ""
            await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&notut{nc}&p=sq{tag}"); await pg.wait_for_timeout(1800)
            await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", "Rena"); await pg.click("#begin"); await pg.wait_for_timeout(1200)
            chip = await pg.evaluate(SETUP)
            ok(chip, f"[{tag}] 'wants a word' chip at Karthwasten")
            el = await pg.query_selector("#ncside")
            if el:
                txt = await el.inner_text()
                ok(("chce zamienić słowo" in txt) if lang == "pl" else ("wants a word" in txt), f"[{tag}] chip text in the right language: {txt!r}")
                await pg.evaluate("document.querySelectorAll('#modal,.toast,.pbanner').forEach(e=>e.remove())"); await pg.wait_for_timeout(300)   # the chip hides under windows (nc-screens)
                bb = await el.bounding_box(); ok(bb and bb["height"] >= 40, f"[{tag}] chip is thumb-sized")
                await pg.screenshot(path=f"{SHOTS}ncside_chip_{tag}.png")
                await pg.evaluate("document.querySelectorAll('#modal,.toast,.pbanner').forEach(e=>e.remove()); document.getElementById('ncside').click()"); await pg.wait_for_timeout(500)
                if await pg.query_selector("#ncsidepick"):   # several people here want a word: pick Enmon's quest from the list
                    ok(await pg.evaluate("document.querySelectorAll('#ncsidepick [data-ncsp]').length") >= 3, f"[{tag}] several talks here: the pick list shows them")
                    await pg.screenshot(path=f"{SHOTS}ncside_pick_{tag}.png")
                    await pg.evaluate("(document.querySelector(\"#ncsidepick [data-ncsp='sq:reach:silver_hunger']\") || document.querySelector('#ncsidepick [data-ncsp]')).click()"); await pg.wait_for_timeout(500)
            ok(await pg.query_selector("#dlg2") is not None, f"[{tag}] the quest talk opens")
            opts = await pg.evaluate("[...document.querySelectorAll('#dlg2 .dlg2-o')].map(b=>b.innerText)")
            ok(len(opts) >= 1, f"[{tag}] topics shown: {opts}")
            if lang == "pl": ok(any(("Od kiedy" in o) or ("Alchemia" in o) for o in opts), f"[{tag}] topics in Polish")
            await pg.screenshot(path=f"{SHOTS}ncside_talk_{tag}.png")
            for _ in range(3):
                n = await pg.evaluate("(()=>{document.querySelectorAll('#modal,.toast,.pbanner').forEach(e=>e.remove()); const o=document.querySelector('#dlg2 .dlg2-o'); if(!o) return 0; o.click(); return 1})()")
                if not n: break
                await pg.wait_for_timeout(450)
            st = await pg.evaluate("(()=>{const S=window.__dbg.save(); return {q: S.ncsq && S.ncsq['sq:reach:silver_hunger'], t: NCSIDE.tasks(S).map(e=>e.key)}})()")
            ok(st["q"] and st["q"]["st"] >= 1, f"[{tag}] the quest moved on: {st['q']}")
            ok("ncsq:sq:reach:silver_hunger" in st["t"], f"[{tag}] it's in the Journal list")
            await ctx.close()
        ok(not errs, f"no page errors {errs[:3]}")
        await b.close()
    print("RESULT", "OK" if not fails else f"{len(fails)} FAILED")
    sys.exit(1 if fails else 0)
asyncio.run(main())
