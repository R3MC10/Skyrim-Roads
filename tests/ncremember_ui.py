"""The Remembering + Ember + legend on screen (nc_remember.js, nc_ember.js, nc_legend.js; new campaign, hidden, on with ?nc2=1).
Usage: python ncremember_ui.py PORT        (serve with: node serve.js PORT)
Phone 412x915 in English and Polish: after the midpoint, the card under the map at an inn (Retell), at a village (Relight
with firewood), at a ruin (Restore: the brush mini-game), S.nc2.remembered goes up, the Journal shows the Lore page and a
legend pick; with the switch off nothing shows. Screenshots: $NCREM_OUT (default /tmp/ncremember)."""
import asyncio, sys, os
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8877"
OUT = os.environ.get("NCREM_OUT", "/tmp/ncremember"); os.makedirs(OUT, exist_ok=True)
fails = []
def check(ok, msg):
    print(("ok   " if ok else "FAIL ") + msg)
    if not ok: fails.append(msg)

async def nomodal(pg):
    quiet = 0
    for _ in range(20):
        n = await pg.evaluate("(()=>{ const n=document.querySelectorAll('#modal').length; document.querySelectorAll('#modal').forEach(m=>m.remove()); return n; })()")
        quiet = quiet + 1 if not n else 0
        if quiet >= 3: return
        await pg.wait_for_timeout(250)

async def start(p, vw, vh, lang="en", nc2=True):
    b = await p.chromium.launch(args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    ctx = await b.new_context(viewport={"width": vw, "height": vh}, device_scale_factor=2 if vw < 600 else 1, has_touch=True)
    pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    if lang == "pl": await pg.add_init_script('try { localStorage.setItem("rotn_prefs", JSON.stringify({ lang: "pl" })); } catch (e) {}')
    await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&notut&p=ncrem{lang}{vw}{'&nc2=1' if nc2 else ''}")
    await pg.wait_for_selector(".press"); await pg.wait_for_timeout(800)
    await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", "Ember"); await pg.click("#begin"); await pg.wait_for_timeout(1500)
    await nomodal(pg)
    await pg.evaluate("()=>{ if (typeof TABMENU!=='undefined' && TABMENU.closeHub) TABMENU.closeHub(); const t=document.querySelector('[data-tab=world]'); t && t.click(); scrollTo(0,0); }")
    await pg.wait_for_timeout(600)
    return b, pg, errs

SETUP = """(place)=>{ const S=window.__dbg.save(); if (S.dungeon) S.dungeon=null; S.trip=null; if (S.intro) S.intro.done=true;
  if (typeof FEATLOCK!=='undefined' && FEATLOCK.unlock) for (const f of ['town','skills','magic','social']) try { FEATLOCK.unlock(S,f); } catch(e) {}
  S.nc2f=S.nc2f||{}; S.nc2f.midpoint=1; S.location=place; [S.x,S.y]=WORLD.places[place]; S.gold=(S.gold||0)+50;
  if (!(S.inv||[]).some(r=>r.item==='mat_firewood')) G.give(S,'mat_firewood',3); return true; }"""

async def at(pg, place, act=None):
    await pg.evaluate(SETUP, place)
    sel = f"#ncrem [data-ncr={act}]" if act else "#ncrem .ncr-strip"
    for _ in range(16):
        await pg.wait_for_timeout(500)
        if await pg.evaluate("(s)=>!!document.querySelector(s)", sel): return True
    return False

async def tap(pg, sel):
    await pg.evaluate("(s)=>{ const b=document.querySelector(s); if (b) b.click(); }", sel)
    await pg.wait_for_timeout(400)

async def run(p, vw, vh, lang):
    tag = f"{lang}_{vw}x{vh}"
    b, pg, errs = await start(p, vw, vh, lang)
    try:
        check(await pg.evaluate("CAMPAIGN2.on(window.__dbg.save())"), f"{tag}: the new campaign is on")
        # inn: retell the forgotten verse
        check(await at(pg, "Whiterun", "retell"), f"{tag}: Whiterun shows the Remembering card")
        await pg.screenshot(path=f"{OUT}/inn_{tag}.png")
        await tap(pg, "#ncrem [data-ncr=retell]")
        check(await pg.evaluate("NCREM.remembered(window.__dbg.save())===1"), f"{tag}: retelling the tale counts")
        await nomodal(pg)
        # village: relight the hearth
        check(await at(pg, "Riverwood", "relight"), f"{tag}: Riverwood shows the card")
        await tap(pg, "#ncrem [data-ncr=relight]")
        check(await pg.evaluate("window.__dbg.save().nc2.remembered===2"), f"{tag}: relighting the hearth counts (S.nc2.remembered = 2)")
        await nomodal(pg)
        # ruin: restore the mural with the brush mini-game
        site = await pg.evaluate("NCREM.sites().murals.find(n=>!/Riverwood|Whiterun/.test(n))")
        check(await at(pg, site, "restore"), f"{tag}: {site} shows the mural card")
        await tap(pg, "#ncrem [data-ncr=restore]")
        check(await pg.evaluate("!!document.querySelector('.ncr-grid .ncr-cell.dirt')"), f"{tag}: the brush mini-game opens")
        await pg.screenshot(path=f"{OUT}/brush_{tag}.png")
        for _ in range(14):
            if not await pg.evaluate("!!document.querySelector('.ncr-grid .ncr-cell.dirt')"): break
            await pg.evaluate("()=>{ const c=document.querySelector('.ncr-grid .ncr-cell.dirt'); c && c.click(); }"); await pg.wait_for_timeout(120)
        await pg.wait_for_timeout(400)
        check(await pg.evaluate("window.__dbg.save().nc2.remembered===3"), f"{tag}: the restored mural counts (3)")
        await pg.screenshot(path=f"{OUT}/restored_{tag}.png")
        await nomodal(pg)
        # Journal: Lore page + a legend pick
        await pg.evaluate("()=>{ const S=window.__dbg.save(); S.nc2f.epilogue=1; NCLEGEND.open(S); S.level+=1; }")
        html = await pg.evaluate("NCREM.journal()+NCLEGEND.journal(window.__dbg.save())")
        check(("Pamiętanie" if lang == "pl" else "The Remembering") in html and "data-ncl" in html, f"{tag}: Journal Lore + legend pick render")
        picked = await pg.evaluate("""()=>{ const d=document.createElement('div'); d.innerHTML=NCLEGEND.journal(window.__dbg.save()); document.body.appendChild(d); d.querySelector('[data-ncl]').click(); const n=window.__dbg.save().nc2.legend.picks.length; d.remove(); return n; }""")
        check(picked == 1, f"{tag}: tapping a legend bonus picks it")
        check(await pg.evaluate("NCEMBER.list(window.__dbg.save()).includes('hearthlight')"), f"{tag}: the Ember woke at the midpoint")
        check(not errs, f"{tag}: no page errors {errs[:3]}")
    finally:
        await b.close()

async def off(p):
    b, pg, errs = await start(p, 412, 915, "en", nc2=False)
    try:
        await pg.evaluate(SETUP, "Whiterun"); await pg.wait_for_timeout(2500)
        check(not await pg.evaluate("!!document.querySelector('#ncrem .ncr-strip')"), "switch off: no Remembering card")
        check(await pg.evaluate("NCREM.journal()===''&&NCLEGEND.journal(window.__dbg.save())===''"), "switch off: no Journal pages")
        check(not errs, f"switch off: no page errors {errs[:3]}")
    finally:
        await b.close()

async def main():
    async with async_playwright() as p:
        await run(p, 412, 915, "en")
        await run(p, 412, 915, "pl")
        await off(p)
    print("RESULT", "OK" if not fails else f"{len(fails)} FAILED")
    sys.exit(1 if fails else 0)

asyncio.run(main())
