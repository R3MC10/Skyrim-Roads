"""QA mid-game replay: a level-25 hero from an OLD save (no feature gating), phone and PC.
Checks: every Menu tile is there for an old save, every tile opens without page errors, the town's places
open, the follower's backpack/errand tabs open, the Journal, perks, magic and map work.
Usage: python3 qa_midgame_ui.py PORT   (ONLY=phone|pc to run one size)"""
import asyncio, sys, os
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8792"
SETUP = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "qa_setup.js")).read()
SIZES = {"phone": (412, 915), "pc": (1280, 800)}
ONLY = os.environ.get("ONLY")
MUST = ["items", "magic", "perks", "quests", "map", "party", "friends", "settings"]
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m)
    if not c: fails.append(m)

async def run(p, name, W, H):
    exe = "/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None
    b = await (p.chromium.launch(executable_path=exe, args=["--no-sandbox"]) if exe else p.chromium.launch(args=["--no-sandbox"]))
    touch = W < 800
    ctx = await b.new_context(viewport={"width": W, "height": H}, has_touch=touch, is_mobile=touch)
    pg = await ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    await pg.goto(f"http://127.0.0.1:{PORT}/index.html?net=bc&notut&p=qamid{W}"); await pg.wait_for_timeout(2000)
    await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(400)
    await pg.fill("#nm", "Qa"); await pg.click("#begin"); await pg.wait_for_timeout(2500)
    await pg.evaluate("localStorage.setItem('rotn_prefs', JSON.stringify({...JSON.parse(localStorage.getItem('rotn_prefs')||'{}'), tips:false}))")
    await pg.evaluate(SETUP)
    clear = "document.querySelectorAll('#modal,.arrive,.placecard,.rwcard').forEach(m=>m.remove())"
    await pg.evaluate(clear)
    # old save: every feature open
    for f in ["town", "skills", "magic", "social"]:
        ok(await pg.evaluate(f"FEATLOCK.isOpen(__dbg.save(), {f!r})"), f"{name}: old save has {f} open")
    await pg.evaluate("MENUHUB.open()"); await pg.wait_for_timeout(400)
    tiles = await pg.evaluate("[...document.querySelectorAll('[data-mh]')].map(e=>e.dataset.mh)")
    for t in MUST: ok(t in tiles, f"{name}: Menu shows {t}")
    for t in [x for x in tiles if x not in ("close", "search", "q", "title")][:60]:
        n0 = len(errs)
        await pg.evaluate(clear); await pg.evaluate("try{MENUHUB.open()}catch(e){}"); await pg.wait_for_timeout(150)
        await pg.evaluate("(t)=>{const e=[...document.querySelectorAll('[data-mh]')].find(x=>x.dataset.mh===t); if(e) e.click();}", t); await pg.wait_for_timeout(300)
        if len(errs) > n0: ok(False, f"{name}: tile {t}: {errs[n0]}")
        if await pg.evaluate("!!document.querySelector('#title')"):
            ok(False, f"{name}: tile {t} dropped to the title screen"); break
    ok(not await pg.evaluate("!!document.querySelector('#title')"), f"{name}: never fell back to the title screen")
    # follower backpack + errands
    await pg.evaluate(clear); await pg.evaluate("try{MENUHUB.close()}catch(e){}; __ui.go('follower')"); await pg.wait_for_timeout(400)
    n0 = len(errs)
    for op in ["fe-tab-bag", "fe-tab-err"]:
        await pg.evaluate(f"(()=>{{const e=[...document.querySelectorAll('button')].find(b=>/{'Backpack' if op=='fe-tab-bag' else 'Errand'}/i.test(b.innerText)); if(e) e.click();}})()"); await pg.wait_for_timeout(300)
    ok(len(errs) == n0, f"{name}: follower backpack/errand tabs open without errors")
    for scr in ["quests", "perks", "magic", "map", "town", "hero"]:
        n0 = len(errs); await pg.evaluate(clear); await pg.evaluate(f"__ui.go({scr!r})"); await pg.wait_for_timeout(300)
        ok(len(errs) == n0, f"{name}: {scr} opens" + (f" ({errs[n0]})" if len(errs) > n0 else ""))
    ok(not errs, f"{name}: no page errors" + (f" ({errs[:3]})" if errs else ""))
    await b.close()

async def main():
    async with async_playwright() as p:
        for name, (W, H) in SIZES.items():
            if ONLY and ONLY != name: continue
            await run(p, name, W, H)
    print("RESULT", "OK" if not fails else f"{len(fails)} FAILED")
    sys.exit(1 if fails else 0)
asyncio.run(main())
