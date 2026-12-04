"""One-tap gathering (gather2.js) with real taps, phone and PC:
- a ripe plant in reach: the strip over the map has one Gather button; one tap picks it (no popup, no mini-game) and a toast says "+2 …";
- an ore vein on the map: tap its marker → its card with Walk here → you set off; standing at it, one tap mines it;
- a mine town: one tap on Mine ore digs (no rock-face game);
- several things in reach: one Gather all tap;
- Settings has Gathering → mini-games Skip / Play; everything in Polish too.
    python3 gather2_ui.py 8797 [shots_dir]"""
import asyncio, sys, os
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8797"
OUT = sys.argv[2] if len(sys.argv) > 2 else "/tmp/gather2"
CHROME = "/usr/bin/google-chrome"
CNT = "(ing)=>window.__dbg.save().inv.filter(r=>r.item===ing).reduce((a,r)=>a+r.qty,0)"
POPUP = "()=>!!document.querySelector('#modal .sheet, #hgame, #minegame, #craftgame, .mcg')"
HERB = """()=>{const S=window.__dbg.save(); S.level=Math.max(S.level,6); const n=GATHER.nodes().find(n=>!/nirnroot|pearl/.test(n.ing) && GATHER2.around(n.pos,60).length===0 && GATHER.around(n.pos,60).length===1);
  S.location=null; S.trip=null; S.x=n.pos[0]+0.005; S.y=n.pos[1]; GATHER.st(S).seen[n.id]=1; delete GATHER.st(S).picked[n.id]; return n.ing;}"""
VEIN = """()=>{const S=window.__dbg.save(); S.level=Math.max(S.level,6); const v=GATHER2.nodes().find(n=>n.kind==='vein' && !WORLD.isSol(n.pos) && GATHER.around(n.pos,45).length===0 && GATHER2.around(n.pos,45).length===1);
  S.location=null; S.trip=null; S.x=v.pos[0]+0.12; S.y=v.pos[1]; GATHER2.st(S).seen[v.id]=1; delete GATHER2.st(S).took[v.id];
  window.__dbg.setView(3.2, [v.pos[0], v.pos[1]]); return {id:v.id, item:v.item, pos:v.pos};}"""

async def tap(pg, phone, x, y):
    if phone: await pg.touchscreen.tap(x, y)
    else: await pg.mouse.click(x, y)

async def tap_sel(pg, phone, sel):
    el = await pg.query_selector(sel)
    if not el: return False
    bb = await el.bounding_box()
    if not bb or bb["height"] <= 0: return False
    await tap(pg, phone, bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2)
    return True

async def start(b, w, h, phone, lang="en"):
    ctx = await b.new_context(viewport={"width": w, "height": h}, has_touch=phone, is_mobile=phone)
    pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.add_init_script("try{localStorage.setItem('rotn_showall','1')}catch(e){}")   # a veteran: no 'New feature' / unlock cards over the test
    if lang == "pl": await pg.add_init_script("try{const p=JSON.parse(localStorage.getItem('rotn_prefs')||'{}');p.lang='pl';localStorage.setItem('rotn_prefs',JSON.stringify(p));localStorage.setItem('rotn_lang','pl')}catch(e){}")
    for _ in range(3):   # a busy local server sometimes drops a script: load again
        errs.clear(); await pg.goto(f"http://localhost:{PORT}/index.html?flk&net=bc&notut&gather2&p=g2{w}{lang}"); await pg.wait_for_timeout(2000)
        if not errs and await pg.evaluate("typeof GATHER2!=='undefined' && typeof GATHER!=='undefined'"): break
    await pg.wait_for_selector(".press", timeout=60000); await pg.click(".press"); await pg.wait_for_timeout(500); await pg.click(".mi[data-t=new]"); await pg.wait_for_selector("#nm"); await pg.fill("#nm", "Zbieracz"); await pg.click("#begin"); await pg.wait_for_timeout(1200)
    await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
    return ctx, pg, errs

async def refresh(pg):
    await pg.evaluate("document.querySelector('[data-tab=log]')?.click()"); await pg.wait_for_timeout(300)
    await pg.evaluate("document.querySelector('[data-tab=world]')?.click()"); await pg.wait_for_timeout(1500)
    await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")

async def run(b, w, h, phone, bad):
    tag = f"[{'phone' if phone else 'pc'} {w}x{h}]"; name = "phone" if phone else "pc"
    ok = lambda c, m: (print(("ok   " if c else "FAIL ") + tag + " " + m), None if c else bad.append(tag + " " + m))
    ctx, pg, errs = await start(b, w, h, phone)
    os.makedirs(OUT, exist_ok=True)
    ok(await pg.evaluate("!GATHER2.games()"), "gathering mini-games are skipped by default")

    # 1) a plant in reach: one tap
    ing = await pg.evaluate(HERB); await refresh(pg)
    sel = "#gnear [data-act=gpick]"
    n0 = await pg.evaluate(CNT, ing)
    await pg.screenshot(path=os.path.join(OUT, f"herb_prompt_{name}.png"))
    ok(await tap_sel(pg, phone, sel), "plant: the Gather button shows over the map")
    await pg.wait_for_timeout(700)
    ok(not await pg.evaluate(POPUP), "plant: no popup, no mini-game")
    n1 = await pg.evaluate(CNT, ing)
    ok(n1 - n0 >= 2, f"plant: one tap picks it ({n1 - n0} {ing})")
    toast = await pg.evaluate("()=>document.querySelector('#toast')?.innerText||''")
    ok("+" in toast or "gather" in toast.lower(), f"plant: a short toast ({toast[:50]!r})")

    # 2) an ore vein: its marker on the map → card → Walk here; at it → one tap mines it
    v = await pg.evaluate(VEIN); await pg.evaluate("document.querySelector('[data-tab=world]')?.click()"); await pg.wait_for_timeout(1500)
    await pg.evaluate("()=>{window.scrollTo(0,0); document.querySelector('#mapwrap')?.scrollIntoView({block:'start'})}")
    await pg.evaluate("window.__dbg.setView(3.2, " + str(v["pos"]) + ")"); await pg.wait_for_timeout(1500)
    await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")   # the level-6 card the test's own level bump brings
    await pg.screenshot(path=os.path.join(OUT, f"vein_map_{name}.png"))
    cv = await (await pg.query_selector("#map")).bounding_box()
    spot = await pg.evaluate("""(v)=>{const c=document.querySelector('#map'), r=c.getBoundingClientRect(), d=(GATHER2.drawn||[]).find(x=>x[2]===v.id); if(!d) return null;
      const tr=window.__dbg.view().transform; if(!tr) return null;   // the same transform the map's taps use (the drawn canvas px may sit under a slid GPU layer)
      return [r.left+v.pos[0]*WorldMap.W*tr.k+tr.ox, r.top+v.pos[1]*WorldMap.H*tr.k+tr.oy];}""", v)
    ok(bool(spot), "vein: its marker is drawn on the map")
    if spot: await tap(pg, phone, spot[0], spot[1])
    await pg.wait_for_timeout(900)
    card = await pg.evaluate("()=>{const s=document.querySelector('.mapsheet, #mapsheet, .msheet'); return s ? s.innerText : ''}")
    if not card: card = await pg.evaluate("()=>document.body.innerText.includes('Ore vein') ? 'Ore vein' : ''")
    await pg.screenshot(path=os.path.join(OUT, f"vein_card_{name}.png"))
    ok("Ore vein" in card, f"vein: tapping its marker opens its card ({card[:60]!r})")
    went = await tap_sel(pg, phone, "[data-act=go][data-place^='__gnode:']")
    await pg.wait_for_timeout(600)
    ok(went and await pg.evaluate("!!window.__dbg.save().trip"), "vein: Walk here sets off toward it")
    await pg.evaluate("(v)=>{const S=window.__dbg.save(); S.trip=null; S.x=v.pos[0]; S.y=v.pos[1]; G.give(S,'pickaxe',1);}", v); await refresh(pg)
    o0 = await pg.evaluate(CNT, v["item"])
    ok(await tap_sel(pg, phone, "#gnear [data-act=gpick]"), "vein: standing at it, the strip offers Mine")
    await pg.wait_for_timeout(700)
    o1 = await pg.evaluate(CNT, v["item"])
    ok(o1 > o0 and not await pg.evaluate(POPUP), f"vein: one tap mines it, no popup (+{o1 - o0})")
    await pg.screenshot(path=os.path.join(OUT, f"vein_mined_{name}.png"))

    # 3) a mine town: one tap, no rock-face game
    await pg.evaluate("()=>{const S=window.__dbg.save(); S.trip=null; S.location='Markarth'; const p=WORLD.places.Markarth; S.x=p[0]; S.y=p[1]; S.mined={}; }"); await refresh(pg)
    m0 = await pg.evaluate("()=>window.__dbg.save().inv.filter(r=>/^ore_|^gem_/.test(r.item)).reduce((a,r)=>a+r.qty,0)")
    await pg.wait_for_timeout(800); await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
    ok(await tap_sel(pg, phone, "#gnear [data-act=mine]"), "mine town: Mine ore right on the map strip")
    await pg.wait_for_timeout(800)
    m1 = await pg.evaluate("()=>window.__dbg.save().inv.filter(r=>/^ore_|^gem_/.test(r.item)).reduce((a,r)=>a+r.qty,0)")
    ok(m1 > m0 and not await pg.evaluate(POPUP), f"mine town: one tap digs ore, no mini-game (+{m1 - m0})")

    # 4) Settings: the Gathering rows
    await pg.evaluate("()=>{const S=window.__dbg.save(); S.location=null;}")
    setx = await pg.evaluate("()=>{try{return typeof GATHER2!=='undefined' && GATHER2.settingsHTML((k,o,c)=>'<i>'+k+'</i>', window.__dbg.save())}catch(e){return ''}}")
    ok("gatherGame" in setx and "gatherAuto" in setx, "Settings: mini-games Skip/Play and pick-as-you-pass rows")
    ok(not errs, f"no page errors {errs[:2]}")
    await ctx.close()

async def polish(b, w, h, phone, bad):
    tag = f"[pl {'phone' if phone else 'pc'} {w}x{h}]"
    ok = lambda c, m: (print(("ok   " if c else "FAIL ") + tag + " " + m), None if c else bad.append(tag + " " + m))
    ctx, pg, errs = await start(b, w, h, phone, "pl")
    await pg.evaluate("()=>{ if (typeof I18N!=='undefined' && I18N.set) I18N.set('pl'); }")
    await pg.evaluate(HERB); await refresh(pg)
    near = await pg.evaluate("()=>document.querySelector('#gnear')?.innerText||''")
    ok("zbierz" in near.lower() and "gather" not in near.lower(), f"the strip is in Polish ({near[:60]!r})")
    await pg.screenshot(path=os.path.join(OUT, f"herb_pl_{'phone' if phone else 'pc'}.png"))
    ok(not errs, f"no page errors {errs[:2]}")
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await (p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"]) if os.path.exists(CHROME) else p.chromium.launch())
        bad = []
        await run(b, 412, 915, True, bad)
        await run(b, 1280, 800, False, bad)
        await polish(b, 412, 915, True, bad)
        print("RESULT OK" if not bad else "RESULT FAIL " + "; ".join(bad))
        await b.close()
asyncio.run(main())
