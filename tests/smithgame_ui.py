# The forge's mini-games from the real forge (mg_craft.js through CG.run, [mgcraft]) on phones and PCs: a hero at the
# Whiterun forge plays the forge game by hand (heat by colour, hammer the outline, reheat when it dulls, quench), the
# painted smithy shows, the Make button opens the game and Auto makes a plain item (materials used up), the Improve
# button plays the whetstone. No page errors, no sideways scrolling. Screenshots go to a temp folder, never the repo.
#   python3 smithgame_ui.py 8908 [out_dir]
import asyncio, os, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mgcraft_ui as T
PORT = sys.argv[1] if len(sys.argv) > 1 else "8908"
T.PORT = PORT
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(__import__("tempfile").gettempdir(), "out_smithgame")   # never into the repo
os.makedirs(OUT, exist_ok=True); T.OUT = OUT
SIZES = [("phone360", 360, 780, 3, True), ("phone412", 412, 915, 2.625, True), ("pc1920", 1920, 1080, 1, False), ("pc3440", 3440, 1440, 1, False)]
CHROME = os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)
HOST = os.environ.get("HOST", "localhost")
ok = T.ok

async def main():
    async with async_playwright() as p:
        kw = {"args": ["--no-sandbox"]}
        if CHROME and os.path.exists(CHROME): kw["executable_path"] = CHROME
        b = await p.chromium.launch(**kw)
        for name, w, h, dpr, touch in SIZES:
            ctx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=dpr, has_touch=touch, is_mobile=touch)
            pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
            await pg.goto(f"http://{HOST}:{PORT}/index.html?net=bc&notut&craftgame&assets&mgwait&p=sg{name}"); await pg.wait_for_timeout(1800)
            await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", "Smith"); await pg.click("#begin"); await pg.wait_for_timeout(1500)
            await pg.evaluate("()=>{ const S=window.__dbg.save(); if (typeof UNLOCKS!=='undefined') { S.unlocks=S.unlocks||{}; for (const f of UNLOCKS.TABLE) S.unlocks[f.id]=1; } }")
            await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
            await pg.evaluate("()=>{const S=window.__dbg.save(); S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; G.give(S,'mat_iron',20); G.give(S,'mat_strips',10); G.give(S,'mat_steel',10); S.skills.Smithing.lvl=Math.max(S.skills.Smithing.lvl||0,30);}")
            await pg.evaluate(T.HELP)
            shot = lambda ph: pg.screenshot(path=os.path.join(OUT, f"mgsmith_{ph}_{name}.png"))
            pc = await pg.evaluate("MGCORE.pcOn()")   # what this screen really plays (Settings → mini-game controls: Auto)
            await pg.evaluate(f"window.__r=null; window.__g=null; CG.run('hammer',{{skill:30,skillName:'Smithing',what:'Steel Sword',id:'steel_sword',s:window.__dbg.save()}},(g)=>window.__g=g)")
            await pg.wait_for_selector("#craftgame.mcg-forge", timeout=20000)
            await pg.wait_for_function("ASSETS.state('mg-smithing-bg')!=='loading'", timeout=15000)
            await pg.wait_for_timeout(600)
            ok(await pg.evaluate("!!document.querySelector('#craftgame .mgc-bg')?.getAttribute('href')"), f"{name}: the painted smithy is behind the forge")
            await shot("1heat")
            # the real CG.run overlay: hook its result like the harness does
            await pg.evaluate("() => { const el = document.querySelector('#craftgame'); window.__r = null; }")
            try: await T.forge(pg, pc, True)
            except Exception as e: ok(False, f"{name}: forge played ({e})")
            await pg.wait_for_function("window.__g", timeout=8000)
            g = await pg.evaluate("window.__g")
            ok(g in ("great", "masterful", "perfect"), f"{name}: careful forging by hand is {g}")
            ok(not await pg.evaluate("!!document.querySelector('#craftgame')"), f"{name}: the forge closes when it's done")
            # cold metal lights Reheat up
            await pg.evaluate("window.__g=null; CG.run('hammer',{skill:30,id:'iron_sword',s:window.__dbg.save()},(g)=>window.__g=g)"); await pg.wait_for_selector("#craftgame.mcg-forge", timeout=8000)
            await pg.evaluate("() => __ct.btn('out')"); await pg.wait_for_timeout(200)
            await shot("2anvil")
            ok(await pg.evaluate("!!document.querySelector('#craftgame .mcg-acts [data-a=reheat].warn')"), f"{name}: a cold bar lights Reheat up")
            await pg.evaluate("() => __ct.btn('reheat')"); await pg.wait_for_timeout(150)
            ok(await pg.evaluate("() => __ct.v().phase") == "heat", f"{name}: Reheat goes back to the fire")
            await pg.evaluate("document.querySelector('#craftgame .mcg-auto').click()")
            try: await pg.wait_for_function("window.__g", timeout=5000)
            except Exception: pass
            ok(await pg.evaluate("window.__g") == "good", f"{name}: Auto = Good")
            if name == "phone412":
                # the real Make button: the game opens; Auto makes a plain dagger and uses the materials
                await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
                for sel in ["[data-tab=world]", "[data-tab=town]", "[data-id=forge]"]:
                    try: await pg.click(sel, timeout=3000)
                    except Exception: pass
                    await pg.wait_for_timeout(300)
                iron0 = await pg.evaluate("SMITH.count(window.__dbg.save(),'mat_iron')")
                await pg.click("[data-act=smake][data-id=iron_dagger]", timeout=5000)
                await pg.wait_for_selector("#craftgame.mcg-forge", timeout=20000)
                await shot("3make")
                await pg.click("#craftgame .mcg-auto"); await pg.wait_for_selector("#craftgame", state="detached", timeout=3000); await pg.wait_for_timeout(200)
                r = await pg.evaluate("(()=>{const r=window.__dbg.save().inv.filter(r=>r.item==='iron_dagger').pop(); return [!!r, r?.mw||null, r?.temper||0]})()")
                ok(r == [True, None, 0], f"{name}: Make → Auto → a plain dagger {r}")
                ok(await pg.evaluate("SMITH.count(window.__dbg.save(),'mat_iron')") == iron0 - (await pg.evaluate("SMITH.RECIPES.iron_dagger.mats[0][1]")), f"{name}: the forge used up the iron")
                # the real Improve button plays the whetstone
                try:
                    await pg.click("[data-act=ftab][data-id=improve]", timeout=3000); await pg.wait_for_timeout(300)
                    await pg.click("[data-act=temper]", timeout=3000)
                    await pg.wait_for_selector("#craftgame.mcg-whet", timeout=8000); await shot("4whet")
                    await pg.evaluate("() => __ct.start && 0"); await T.whet(pg, False, True); await pg.wait_for_selector("#craftgame", state="detached", timeout=4000); await pg.wait_for_timeout(200)
                    ok(await pg.evaluate("window.__dbg.save().inv.some(r=>r.tq>0)"), f"{name}: Improve → the whetstone → the gear is better")
                except Exception as e: ok(False, f"{name}: improve through the whetstone ({e})")
            ok(not await pg.evaluate("document.documentElement.scrollWidth > innerWidth + 1"), f"{name}: no sideways scrolling")
            ok(not errs, f"{name}: no page errors {errs[:3]}")
            await ctx.close()
        await b.close()
    print("RESULT", "OK" if not T.fails else f"{len(T.fails)} FAILED")
    sys.exit(1 if T.fails else 0)
asyncio.run(main())
