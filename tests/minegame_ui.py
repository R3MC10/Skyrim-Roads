"""Mining mini-game (mg_gather.js on the shared core): open the rock face at Embershard Mine, strike into the cracks, keep what you dug.
Usage: python3 minegame_ui.py PORT"""
import asyncio, sys, os
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mga_js import HELP
PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
OUT = os.path.join(__import__("tempfile").gettempdir(), "rotn_minegame") + os.sep
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m)
    if not c: fails.append(m)
async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width": 412, "height": 915}, device_scale_factor=2, has_touch=True); await ctx.add_init_script("try{localStorage.setItem('rotn_showall','1')}catch(e){}")   # new heroes start with gathering locked (featlock.js); this test needs it open
        errs = []
        pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&notut&minegame&p=mine1"); await pg.wait_for_timeout(1800)
        await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", "Miner"); await pg.click("#begin"); await pg.wait_for_timeout(2500)
        await pg.evaluate("""()=>{ const S=window.__dbg.save(); const l='Embershard Mine'; S.location=l; [S.x,S.y]=WORLD.places[l]; S.mined={}; S.trip=null;
          if(!SMITH.count(S,'pickaxe')) G.give(S,'pickaxe'); if(!S.discovered.includes(l)) S.discovered.push(l); }""")
        for t in ["world", "town"]:
            await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())"); await pg.evaluate(f"document.querySelector('[data-tab={t}]').click()"); await pg.wait_for_timeout(400)
        for _ in range(4):
            await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove()); document.querySelectorAll('.toast,#toast').forEach(m=>m.remove())"); await pg.wait_for_timeout(300)
        await pg.evaluate("[...document.querySelectorAll('[data-act=mine]')].find((b) => b.offsetParent)?.click()"); await pg.wait_for_timeout(500)
        if not await pg.query_selector(".mcg.mcg-mine"):   # (the Area tab's button can sit in a hidden panel on this layout: open it the way ui.js does)
            await pg.evaluate("() => { const S = window.__dbg.save(), at = S.location; MINEGAME.play(S, at, (got) => { if (got === 'cancel') return; SMITH.mine(S, at, G.now(), got); }); }"); await pg.wait_for_timeout(500)
        ok(await pg.query_selector(".mcg.mcg-mine") is not None, "the rock face opens")
        ok(await pg.evaluate("document.querySelectorAll('.mcg-mine .mga-stone').length") == 16, "16 stones")
        await pg.evaluate(HELP)
        before = await pg.evaluate("SMITH.count(window.__dbg.save(),'ore_iron')+SMITH.count(window.__dbg.save(),'ore_corundum')+SMITH.count(window.__dbg.save(),'ore_silver')")
        # [mgacts] swipe into the crack's mouth along the crack for each ore stone (until it breaks), and one plain rock
        await pg.evaluate("""() => { const z = __a.pz(), plan = z.plan, hits = {};
          const blank = plan.cells.findIndex((c) => c.kind === 'stone'), b = MGGATHER.CELL(blank, z.cols); __a.stroke(__a.dense([[b.cx - 8, b.cy], [b.cx, b.cy]]));
          plan.cells.forEach((c, i) => { if (c.kind === 'stone') return; for (let k = 0; k < 4 && !c.broken; k++) { const s = MGGATHER.seamOf(z, i, k); __a.stroke(__a.dense([__a.polar(s.mouth[0], s.mouth[1], 12, s.ang + 180), s.mouth])); } });
          window.__holes = document.querySelectorAll('.mcg-mine .mga-stone.broken').length; window.__veins = plan.cells.filter((c) => c.kind !== 'stone').length; }""")
        await pg.wait_for_timeout(300)
        got = await pg.evaluate("MINEGAME.total(MINEGAME.state().g.got)")
        ok(got >= 3, f"every vein broken out with clean blows: {got} pieces")
        await pg.screenshot(path=OUT + "minegame.png")
        ok(await pg.evaluate("window.__holes === window.__veins + 1"), "broken stones show as holes")
        await pg.wait_for_timeout(1200)   # every vein out: the haul is kept by itself
        if await pg.query_selector(".mcg.mcg-mine:not(.hit)"): await pg.evaluate("__a.btn('last')")
        await pg.wait_for_timeout(1200)
        after = await pg.evaluate("SMITH.count(window.__dbg.save(),'ore_iron')+SMITH.count(window.__dbg.save(),'ore_corundum')+SMITH.count(window.__dbg.save(),'ore_silver')")
        ok(await pg.query_selector(".mcg.mcg-mine") is None and after > before, f"done: the ore is in your pack ({before} → {after})")
        ok(await pg.evaluate("SMITH.mineLeft(window.__dbg.save(),'Embershard Mine')") > 0, "the veins are bare now")
        ok(not errs, f"no page errors {errs}")
        await b.close()
    print("RESULT", "OK" if not fails else f"FAIL {len(fails)}")
asyncio.run(main())
