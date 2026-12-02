"""Tap the treasure-map X on the world map (treasurex.js).
Usage: python treasurex_ui.py PORT        (serve with: node serve.js PORT)
For the GPU and the Classic map, on a phone (412x915) and a PC (1280x800):
  a far X → its panel says Go there → set off → on arrival a "Dig here?" window → Dig → the treasure, the X is gone;
  standing on an X → tap it → Dig right away; the Journal's Show on map focuses the X.
Screenshots: $TX_OUT (default /tmp/treasurex)."""
import asyncio, sys, os
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8900"
OUT = os.environ.get("TX_OUT", "/tmp/treasurex"); os.makedirs(OUT, exist_ok=True)
fails = []
def check(ok, msg):
    print(("ok   " if ok else "FAIL ") + msg)
    if not ok: fails.append(msg)

async def start(p, mode, vw, vh):
    b = await p.chromium.launch(args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    ctx = await b.new_context(viewport={"width": vw, "height": vh}, device_scale_factor=2 if vw < 600 else 1, has_touch=True)
    pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.add_init_script(f"""(()=>{{ try {{ const p = JSON.parse(localStorage.getItem('rotn_prefs')||'{{}}'); p.gfxEngine = '{mode}'; localStorage.setItem('rotn_prefs', JSON.stringify(p)); }} catch(e) {{}} }})()""")
    await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&notut&p=tx{mode}{vw}")
    await pg.wait_for_selector(".press"); await pg.wait_for_timeout(800)
    await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", "Digger"); await pg.click("#begin"); await pg.wait_for_timeout(1500)
    await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
    await pg.evaluate("()=>{ if (typeof TABMENU!=='undefined' && TABMENU.closeHub) TABMENU.closeHub(); const t=document.querySelector('[data-tab=world]'); t && t.click(); scrollTo(0,0); }")
    await pg.wait_for_timeout(800)
    return b, pg, errs

async def x_screen(pg, mid):
    return await pg.evaluate("""(id)=>{ const m=EXPLORE.marks(window.__dbg.save()).find(x=>x.id===id); const tf=window.__dbg.view().transform, r=document.querySelector('#map').getBoundingClientRect();
      return m && tf ? { x: r.x + tf.ox + m.pos[0]*WorldMap.W*tf.k, y: r.y + tf.oy + m.pos[1]*WorldMap.H*tf.k, w: r.width, h: r.height } : null; }""", mid)

async def focus(pg, mid, z=3.2):
    await pg.evaluate("""([id,z])=>{ const m=EXPLORE.marks(window.__dbg.save()).find(x=>x.id===id); window.__dbg.setView(z, m.pos.slice()); }""", [mid, z])
    await pg.wait_for_timeout(900)

async def nomodal(pg):   # windows that were waiting in line (quest done, objectives) show up one after another: clear them all
    quiet = 0
    for _ in range(20):
        n = await pg.evaluate("(()=>{ const n=document.querySelectorAll('#modal').length; document.querySelectorAll('#modal').forEach(m=>m.remove()); return n; })()")
        quiet = quiet + 1 if not n else 0
        if quiet >= 3: return
        await pg.wait_for_timeout(250)

async def panel(pg):
    return await pg.evaluate("[...document.querySelectorAll('.mpanel')].map(e=>e.innerText).join(' | ')")

async def run(p, mode, vw, vh):
    tag = f"{mode}_{vw}x{vh}"
    b, pg, errs = await start(p, mode, vw, vh)
    try:
        # ---- a far X: Go there → arrive → Dig
        await pg.evaluate("""()=>{ const S=window.__dbg.save(); G.give(S,'map_tm1'); S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; S.trip=null; }""")
        await pg.wait_for_timeout(1500); await nomodal(pg)
        await focus(pg, "tm1")
        gl = (await pg.evaluate("typeof GLMAP!=='undefined' ? GLMAP.stats().on : false"))
        check(gl == (mode == "gpu"), f"{tag}: map drawn {'on the GPU' if gl else 'classic'}")
        await nomodal(pg)
        xs = await x_screen(pg, "tm1")
        check(bool(xs), f"{tag}: the X is on screen")
        await pg.screenshot(path=f"{OUT}/{tag}_1_x.png")
        for _try in range(3):   # a road-event picture can pop up between the clear and the tap, or the map is still settling: tap again
            await nomodal(pg); await pg.wait_for_timeout(400)
            xs = await x_screen(pg, "tm1") or xs
            await pg.mouse.click(xs["x"] + 12, xs["y"] + 8)   # a slightly-off finger
            await pg.wait_for_timeout(700)
            if (await panel(pg)).strip(): break
        txt = await panel(pg)
        check("treasure map i\n" in txt.lower() and "go there" in txt.lower() and "show map" in txt.lower(), f"{tag}: tapping the X opens its panel ({txt[:70]!r})")
        await pg.screenshot(path=f"{OUT}/{tag}_2_panel.png")
        await nomodal(pg)
        await pg.click(".mpanel [data-act=xmapshow]"); await pg.wait_for_timeout(300)
        mt = await pg.evaluate("document.querySelector('#modal .txmap')?.innerText||''")
        check("crooked pine" in mt, f"{tag}: Show map shows the hint")
        await pg.screenshot(path=f"{OUT}/{tag}_3_showmap.png")
        await pg.click("#modal [data-act=close]"); await pg.wait_for_timeout(200)
        await nomodal(pg)
        await pg.click(".mpanel [data-act=go]"); await pg.wait_for_timeout(500)
        dest = await pg.evaluate("window.__dbg.save().trip?.destName||''")
        check(dest == "Treasure Map I", f"{tag}: Go there sets off for the X ({dest!r})")
        # skip the walk: the trip catches up next tick (encounters on the way are closed)
        await pg.evaluate("()=>{ const S=window.__dbg.save(); S.trip.path=[S.trip.start, S.trip.dest]; S.trip.idx=0; S.trip.lastTick=G.now()-36000; }")
        got = False
        for _ in range(30):
            await pg.wait_for_timeout(500)
            if await pg.query_selector("#modal .txdig"): got = True; break
            st = await pg.evaluate("window.__dbg.save().trip?.status||''")
            if st == "encounter":
                await pg.evaluate("()=>{ const S=window.__dbg.save(); S.trip.status='travel'; S.trip.encounter=null; document.querySelectorAll('#modal').forEach(m=>m.remove()); }")
            elif await pg.query_selector("#modal") and not await pg.query_selector("#modal .txdig"):
                await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
        check(got, f"{tag}: arriving at the X asks to dig")
        await pg.screenshot(path=f"{OUT}/{tag}_4_arrive.png")
        if got:
            g0 = await pg.evaluate("window.__dbg.save().gold")
            await pg.click("#modal .txdig [data-act=xdig]"); await pg.wait_for_timeout(500)
            check(bool(await pg.query_selector("#modal .txchest [data-act=xopen]")) and await pg.evaluate("window.__dbg.save().gold") == g0, f"{tag}: Dig uncovers a locked chest (no loot yet)")
            check(await pg.evaluate("EXPLORE.marks(window.__dbg.save()).some(m=>m.id==='tm1')"), f"{tag}: the X stays while the chest is locked")
            await pg.screenshot(path=f"{OUT}/{tag}_5a_chest.png")
            await pg.evaluate("window.__dbg.save()._lockForce = true")
            await pg.click("#modal .txchest [data-act=xopen]"); await pg.wait_for_timeout(600)
            mt = await pg.evaluate("document.querySelector('#modal')?.innerText||''")
            g1 = await pg.evaluate("window.__dbg.save().gold")
            check("click" in mt.lower() and g1 > g0, f"{tag}: picking the lock gives the treasure (+{g1-g0} gold)")
            await pg.screenshot(path=f"{OUT}/{tag}_5_dug.png")
            check(not await pg.evaluate("EXPLORE.marks(window.__dbg.save()).some(m=>m.id==='tm1')"), f"{tag}: the X is gone after opening")
        await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
        # ---- standing on an X: Dig right away (and it wins over a pin dropped on the same spot)
        await pg.evaluate("""()=>{ const S=window.__dbg.save(); G.give(S,'map_tm2'); const m=EXPLORE.marks(S).find(x=>x.id==='tm2'); S.trip=null; S.location=null; [S.x,S.y]=m.pos;
          S.pins=(S.pins||[]).concat([{id:'txpin', x:m.pos[0]+0.001, y:m.pos[1], label:'My pin', icon:'•'}]); }""")
        await pg.wait_for_timeout(1500)
        check(not await pg.query_selector("#modal .txdig"), f"{tag}: being put on an X without a trip doesn't pop up the dig window")
        await nomodal(pg); await focus(pg, "tm2")
        xs = await x_screen(pg, "tm2")
        await pg.mouse.click(xs["x"], xs["y"]); await pg.wait_for_timeout(700)
        txt = await panel(pg)
        check("treasure map ii\n" in txt.lower() and "\ndig\n" in txt.lower() and "go there" not in txt.lower(), f"{tag}: on the X the panel offers Dig ({txt[:70]!r})")
        await pg.screenshot(path=f"{OUT}/{tag}_6_onspot.png")
        await nomodal(pg)
        await pg.click(".mpanel [data-act=xdig]"); await pg.wait_for_timeout(500)
        check(bool(await pg.query_selector("#modal .txchest")), f"{tag}: Dig on the spot uncovers the chest")
        check(not await pg.query_selector(".mpanel"), f"{tag}: the X's panel closes after digging")
        # all three picks snap → the chest stays shut, the button turns off
        for _ in range(3):
            await pg.evaluate("window.__dbg.save()._lockForce = false")
            await pg.click("#modal .txchest [data-act=xopen]"); await pg.wait_for_timeout(400)
        check(await pg.evaluate("!!EXPLORE.chest(window.__dbg.save(),'tm2')?.out") and bool(await pg.query_selector("#modal .txchest [data-act=xopen][disabled]")), f"{tag}: out of picks: chest stays shut, Pick is off")
        await pg.screenshot(path=f"{OUT}/{tag}_6b_outofpicks.png")
        await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
        # the panel now offers Open the chest; later the picks come back and it opens
        await nomodal(pg); await focus(pg, "tm2")
        xs = await x_screen(pg, "tm2")
        await pg.mouse.click(xs["x"], xs["y"]); await pg.wait_for_timeout(700)
        txt = await panel(pg)
        check("open the chest" in txt.lower(), f"{tag}: a dug-up X offers Open the chest ({txt[:70]!r})")
        await pg.evaluate("()=>{ const S=window.__dbg.save(); EXPLORE.chest(S,'tm2').out -= EXPLORE.RETRY + 1; S._lockForce = true; }")
        await nomodal(pg)
        await pg.click(".mpanel [data-act=xopen]"); await pg.wait_for_timeout(600)
        mt = await pg.evaluate("document.querySelector('#modal')?.innerText||''")
        check("click" in mt.lower() and not await pg.evaluate("EXPLORE.marks(window.__dbg.save()).some(m=>m.id==='tm2')"), f"{tag}: later, with fresh picks, it opens")
        await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
        # ---- Journal: Show on map focuses the X
        await pg.evaluate("()=>{ const S=window.__dbg.save(); G.give(S,'map_tm3'); }"); await nomodal(pg)
        await pg.click("[data-tab=log]"); await pg.wait_for_timeout(500); await nomodal(pg)
        await pg.click("[data-act=jtab][data-id=misc]"); await pg.wait_for_timeout(400)
        q = await pg.query_selector("[data-act=qmapx][data-id=tm3]")
        check(bool(q), f"{tag}: the Journal's treasure map has Show on map")
        if q:
            await q.scroll_into_view_if_needed(); await pg.screenshot(path=f"{OUT}/{tag}_7a_journal.png")
            await pg.click("[data-act=qmapx][data-id=tm3]"); await pg.wait_for_timeout(900)
        txt = await panel(pg)
        check("treasure map iii" in txt.lower(), f"{tag}: the Journal's Show on map opens the X's panel ({txt[:50]!r})")
        await pg.screenshot(path=f"{OUT}/{tag}_7b_journal_x.png")
        xs = await x_screen(pg, "tm3")
        check(bool(xs) and 0 < xs["x"] < 1280 and 0 < xs["y"] < 915, f"{tag}: the map is centred on the X ({xs and (round(xs['x']), round(xs['y']))})")
        check(not errs, f"{tag}: no page errors {errs[:2]}")
    finally:
        await b.close()

async def main():
    async with async_playwright() as p:
        for mode in ["gpu", "classic"]:
            for vw, vh in [(412, 915), (1280, 800)]:
                await run(p, mode, vw, vh)
    print("FAILED: " + "; ".join(fails) if fails else "all ok")
    sys.exit(1 if fails else 0)
asyncio.run(main())
