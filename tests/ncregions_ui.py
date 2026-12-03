"""The new campaign's regions on screen (nc_regionsworld.js, nc_regions.js, nc_regionart.js; hidden, so ?nc2=1).
Usage: python ncregions_ui.py PORT        (serve with: node serve.js PORT)
Phone (412x915), Classic map (pixel checks) and GPU map (no errors):
  the Vigil's Stair's docks section → go down → arrive in the Deepvault (its own map is drawn, places shown) →
  the Far-North map → back on Skyrim's map: the Ashfold's grey (Act V, crawling) and the found valley of Vaalheim.
Screenshots: $NCR_OUT (default /tmp/ncregions)."""
import asyncio, sys, os
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8871"
OUT = os.environ.get("NCR_OUT", "/tmp/ncregions"); os.makedirs(OUT, exist_ok=True)
fails = []
def check(ok, msg):
    print(("ok   " if ok else "FAIL ") + msg)
    if not ok: fails.append(msg)

async def start(p, mode, vw, vh):
    b = await p.chromium.launch(args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    ctx = await b.new_context(viewport={"width": vw, "height": vh}, device_scale_factor=2, has_touch=True)
    pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.add_init_script(f"""(()=>{{ try {{ const p = JSON.parse(localStorage.getItem('rotn_prefs')||'{{}}'); p.gfxEngine = '{mode}'; localStorage.setItem('rotn_prefs', JSON.stringify(p)); }} catch (e) {{}} }})()""")
    await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&notut&nc2=1&p=ncr{mode}{vw}")
    await pg.wait_for_selector(".press"); await pg.wait_for_timeout(800)
    await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", "Delver"); await pg.click("#begin"); await pg.wait_for_timeout(1500)
    await nomodal(pg)
    await pg.evaluate("()=>{ const S=window.__dbg.save(); if (typeof INTRO!=='undefined' && S.intro) S.intro.done=true; if (typeof TABMENU!=='undefined' && TABMENU.closeHub) TABMENU.closeHub(); const t=document.querySelector('[data-tab=world]'); t && t.click(); scrollTo(0,0); }")
    await pg.wait_for_timeout(800)
    return b, pg, errs

async def nomodal(pg):
    quiet = 0
    for _ in range(20):
        n = await pg.evaluate("(()=>{ const n=document.querySelectorAll('#modal').length; document.querySelectorAll('#modal').forEach(m=>m.remove()); return n; })()")
        quiet = quiet + 1 if not n else 0
        if quiet >= 3: return
        await pg.wait_for_timeout(250)

async def put(pg, place):
    await pg.evaluate("""(n)=>{ const S=window.__dbg.save(); S.trip=null; S.dungeon=null; S.location=n; [S.x,S.y]=WORLD.places[n].slice(0,2); if(!S.discovered.includes(n)) S.discovered.push(n); }""", place)
    await pg.wait_for_timeout(1200); await nomodal(pg)
    await pg.evaluate("()=>{ const t=document.querySelector('[data-tab=world]'); t && t.click(); scrollTo(0,0); }"); await pg.wait_for_timeout(600)

async def look(pg, pos, z=2.5):
    await pg.evaluate("([p,z])=>window.__dbg.setView(z, p.slice())", [pos, z]); await pg.wait_for_timeout(1200)

async def pixel(pg, pos):
    """colour of the map canvas at a world point (classic map: everything is on #map)"""
    return await pg.evaluate("""(p)=>{ const tf=window.__dbg.view().transform, c=document.querySelector('#map'), r=c.getBoundingClientRect();
      if (!tf) return null; const sx=(tf.ox + p[0]*WorldMap.W*tf.k), sy=(tf.oy + p[1]*WorldMap.H*tf.k); const k=c.width/r.width;
      const d=c.getContext('2d').getImageData(Math.round(sx*k), Math.round(sy*k), 1, 1).data; return [d[0],d[1],d[2]]; }""", pos)

async def run(p, mode, vw, vh):
    tag = f"{mode}_{vw}x{vh}"
    b, pg, errs = await start(p, mode, vw, vh)
    try:
        on = await pg.evaluate("typeof NCREG!=='undefined' && NCREG.ON && !!WORLD.LAYERS.deepvault")
        check(on, f"{tag}: the new campaign's regions are on with ?nc2=1")
        # ---- the Vigil's Stair → the Deepvault
        await pg.evaluate("()=>{ const S=window.__dbg.save(); NCREG.unlock(S,'deepvault'); NCREG.unlock(S,'vaalheim'); NCREG.unlock(S,'farnorth'); NCREG.setAct(S,3); S.gold=5000; }")
        await put(pg, "The Vigil's Stair")
        secs = await pg.evaluate("SOL.sections(\"The Vigil's Stair\")")
        check("docks" in secs, f"{tag}: the stair has its way down ({secs})")
        html = await pg.evaluate("(()=>{ const S=window.__dbg.save(); return (SOL.docksHTML(S, x=>String(x))||{}).body||''; })()")
        check("Go down" in html and "Vigil's Landing" in html, f"{tag}: the screen offers the way down")
        err = await pg.evaluate("(()=>{ const S=window.__dbg.save(); return SOL.sail(S); })()")
        check(err is None, f"{tag}: going down starts ({err})")
        await pg.evaluate("()=>{ const S=window.__dbg.save(); if (S.trip) S.trip.lastTick = G.now() - S.trip.sail - 5; }")
        got = ""
        for _ in range(30):
            await pg.wait_for_timeout(500); await nomodal(pg)
            got = await pg.evaluate("window.__dbg.save().location||''")
            if got == "Vigil's Landing": break
        await pg.evaluate("()=>{ const t=document.querySelector('[data-tab=world]'); t && t.click(); scrollTo(0,0); }"); await pg.wait_for_timeout(600)
        check(got == "Vigil's Landing", f"{tag}: arrived at the bottom ({got!r})")
        reg = await pg.evaluate("window.__dbg.view().region")
        check(reg == "deepvault", f"{tag}: the map shows the Deepvault ({reg})")
        await look(pg, await pg.evaluate("WORLD.places[\"Vigil's Landing\"].slice(0,2)"), 1.6)
        await pg.screenshot(path=f"{OUT}/{tag}_1_deepvault.png")
        if mode == "classic":
            rock = await pixel(pg, [0.02, 4.02]); floor = await pixel(pg, [0.85, 4.77])
            check(bool(rock) and sum(rock) < 200, f"{tag}: solid rock is dark ({rock})")
            check(bool(floor) and floor != rock, f"{tag}: the cavern floor is painted ({floor})")
        shown = await pg.evaluate("(()=>{ const S=window.__dbg.save(); return S.discovered.filter(n=>WORLD.regionOf(WORLD.places[n]||[0,0])==='deepvault').length; })()")
        check(shown >= 2, f"{tag}: places around the landing discovered ({shown})")
        # ---- the Far-North
        await put(pg, "Rimehaven")
        await look(pg, await pg.evaluate("WORLD.places.Rimehaven.slice(0,2)"), 1.6)
        reg = await pg.evaluate("window.__dbg.view().region")
        check(reg == "farnorth", f"{tag}: the map shows the Far-North ({reg})")
        await pg.screenshot(path=f"{OUT}/{tag}_2_farnorth.png")
        # ---- [nc-regpol] the town lives: backdrop, shops, inn, the ship's tile
        bd = await pg.evaluate("(()=>{ const b=NCRLIFE.backdrop('Rimehaven')||[]; return [b[0]||'', (b[b.length-1]||'').slice(0,15)]; })()")   # [artkeep] real biome paintings sit between the key and the drawn one
        check(bd[0] == "place-farnorth" and bd[1].startswith("data:image"), f"{tag}: Rimehaven has its own drawn backdrop ({bd})")
        await pg.evaluate("()=>{ const t=document.querySelector('[data-tab=town]'); t && t.click(); scrollTo(0,0); }"); await pg.wait_for_timeout(1200); await nomodal(pg)
        town = await pg.evaluate("(()=>{ const bg=document.querySelector('.ls-bg'); return { bg: bg ? bg.style.backgroundImage.slice(0,60) : '', txt: (document.querySelector('#panel')||document.body).innerText.slice(0,4000) }; })()")
        await pg.screenshot(path=f"{OUT}/{tag}_2b_rimehaven_town.png")
        check(("data:image" in town["bg"]) or ("Drowned Lantern" in town["txt"]), f"{tag}: Rimehaven's place screen uses the region look or lists its inn ({town['bg'][:40]!r})")
        check("dragon" not in town["txt"].lower(), f"{tag}: no dragons in Rimehaven's lines")
        lbl = await pg.evaluate("NCRLIFE.names('Rimehaven').docks||''")
        check("Ship" in lbl, f"{tag}: the docks tile reads Ship ({lbl!r})")
        if mode == "classic":
            ice = await pixel(pg, [0.57, 6.76])
            check(bool(ice) and sum(ice) > 450, f"{tag}: the ice is pale ({ice})")
        # ---- back on Skyrim: the Ashfold (Act V, crawling) and Vaalheim
        await pg.evaluate("()=>{ const S=window.__dbg.save(); NCREG.setAct(S,5); S.nc2.reg.since = NCREGIONS.dayNow() - 10; }")
        await put(pg, "Whiterun")
        o = await pg.evaluate("NCREGIONS.ASH_O")
        await look(pg, o, 3)
        await pg.screenshot(path=f"{OUT}/{tag}_3_ashfold.png")
        if mode == "classic":
            c = await pg.evaluate("(()=>{ const b=NCREGIONS.cur.border; return b.reduce((a,p)=>[a[0]+p[0]/b.length,a[1]+p[1]/b.length],[0,0]); })()")
            px = await pixel(pg, c)
            check(bool(px) and max(px) - min(px) < 40 and sum(px) > 300, f"{tag}: the Ashfold is grey ({px})")
        inside = await pg.evaluate("(()=>{ const b=NCREGIONS.cur.border; return NCREGIONS.inPoly(WORLD.places.Whiterun, b); })()")
        check(not inside, f"{tag}: Whiterun stays out of the ash")
        await look(pg, [0.64, 0.69], 4)
        await pg.screenshot(path=f"{OUT}/{tag}_4_vaalheim.png")
        if mode == "classic":
            g = await pixel(pg, [0.654, 0.706])
            check(bool(g) and g[1] > g[0] and g[1] > g[2], f"{tag}: Vaalheim is green ({g})")
        check(not errs, f"{tag}: no page errors {errs[:2]}")
    finally:
        await b.close()

async def main():
    async with async_playwright() as p:
        await run(p, "classic", 412, 915)
        await run(p, "gpu", 412, 915)
    print("RESULT", "OK" if not fails else f"{len(fails)} FAILED")
    sys.exit(1 if fails else 0)

asyncio.run(main())
