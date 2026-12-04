# The crafting stations through their real buttons, played by hand (mg_craft.js through CG.run, [mgcraft]): forge a
# sword well (a temper bonus), botch an axe, facet a ring, smelt ore by skimming the slag, tan a pelt, brew at the lab.
# Materials are used up as before; the games leave nothing behind on screen; no page errors.
#   python3 craftgames_ui.py 8908      (prints RESULT OK)
import asyncio, os, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mgcraft_ui as T
PORT = sys.argv[1] if len(sys.argv) > 1 else "8908"
T.PORT = PORT
ok = T.ok
CHROME = os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width": 412, "height": 915}, device_scale_factor=2, has_touch=True, is_mobile=True)
        errs = []
        pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        async def clean(): await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
        async def click(sel):
            for _ in range(8):
                await clean()
                try: await pg.click(sel, timeout=2500); return
                except Exception: await pg.wait_for_timeout(300)
            await pg.click(sel, timeout=3000)
        async def game(cls):
            await pg.wait_for_selector(f"#craftgame.{cls}", timeout=8000); await pg.wait_for_timeout(300)
        async def gone(): await pg.wait_for_selector("#craftgame", state="detached", timeout=15000); await pg.wait_for_timeout(250)
        cnt = lambda i: pg.evaluate(f"SMITH.count(window.__dbg.save(),'{i}')")
        await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&notut&craftgame&mgwait&p=cg"); await pg.wait_for_timeout(1800)
        await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", "Hammer"); await pg.click("#begin"); await pg.wait_for_timeout(1500)
        await pg.evaluate("()=>{ const S=window.__dbg.save(); if (typeof UNLOCKS!=='undefined') { S.unlocks=S.unlocks||{}; for (const f of UNLOCKS.TABLE) S.unlocks[f.id]=1; } }")
        await pg.evaluate("()=>{const S=window.__dbg.save(); S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; S.inv=S.inv.filter(r=>!/^mat_|^ore_|^ing_/.test(r.item)); G.give(S,'mat_iron',20); G.give(S,'mat_strips',10); G.give(S,'ore_iron',8); G.give(S,'pelt_wolf',2); G.give(S,'mat_gold',2); G.give(S,'gem_ruby',2); G.give(S,'ing_blue_flower',2); G.give(S,'ing_wheat',2);}")
        await pg.evaluate(T.HELP)
        for _ in range(5): await clean(); await pg.wait_for_timeout(200)
        # ---- forging well: a temper bonus
        await click("[data-tab=world]"); await click("[data-tab=town]"); await pg.wait_for_timeout(300); await click("[data-id=forge]"); await pg.wait_for_timeout(300)
        iron0 = await cnt("mat_iron")
        await click("[data-act=smake][data-id=iron_sword]"); await game("mcg-forge")
        await T.forge(pg, False, True); await gone()
        sw = await pg.evaluate("(()=>{const r=window.__dbg.save().inv.filter(r=>r.item==='iron_sword').pop(); return [r?.mw||null, r?.temper||0]})()")
        ok(sw[0] in ("great", "masterful", "perfect") and sw[1] >= 1, f"a sword forged well carries its grade and a temper bonus {sw}")
        ok(await cnt("mat_iron") in (iron0 - 3, iron0 - 2) or await cnt("mat_iron") < iron0, "the forge used the iron")
        # ---- a careless axe: Rough or a botch (half back)
        await click("[data-act=smake][data-id=iron_war_axe]"); await game("mcg-forge")
        await T.forge(pg, False, False); await gone()
        ax = await pg.evaluate("(()=>{const r=window.__dbg.save().inv.filter(r=>r.item==='iron_war_axe').pop(); return [!!r, r?.mw||null, r?.temper||0]})()")
        ok(not ax[0] or (ax[1] is None and ax[2] == 0), f"a careless axe is plain or botched {ax}")
        # ---- a ring at the jeweller's bench: facets
        await click("[data-act=fgroup][data-id=jewel]"); await pg.wait_for_timeout(200)
        await click("[data-act=smake][data-id=gold_ruby_ring]"); await game("mcg-facet")
        await T.facet(pg, False, True); await gone()
        ok(await cnt("gold_ruby_ring") == 1, "a ruby ring is made through the facet game")
        # ---- smelting: skim the slag
        await click("[data-act=ftab][data-id=refine]"); await pg.wait_for_timeout(200)
        ore0, ing0 = await cnt("ore_iron"), await cnt("mat_iron")
        await click("[data-act=srefine][data-id='0']"); await game("mcg-smelt")
        await T.smelt(pg, False, True); await gone()
        ok(await cnt("ore_iron") == ore0 - 2 and await cnt("mat_iron") >= ing0 + 1, "smelting uses the ore and pours an ingot")
        # ---- tanning: cut the pelt
        k = await pg.evaluate("SMITH.REFINE.findIndex(r=>r[3]==='tan' && r[2][0][0]==='pelt_wolf')")
        await click(f"[data-act=srefine][data-id='{k}']"); await game("mcg-tan")
        await T.tan(pg, False, True); await gone()
        ok(await cnt("pelt_wolf") == 1 and await cnt("mat_leather") >= 1, "tanning uses a pelt and gives leather")
        # ---- alchemy: grind, drops, brew
        await click("[data-tab=town]"); await pg.wait_for_timeout(300)
        if await pg.query_selector("[data-id=alchemy]"):
            await click("[data-id=alchemy]"); await pg.wait_for_timeout(300)
            ids = await pg.evaluate("[...document.querySelectorAll('[data-act=alch]')].map(e=>e.dataset.id).slice(0,2)")
            for i in ids: await click(f"[data-act=alch][data-id='{i}']"); await pg.wait_for_timeout(150)
            await click("[data-act=brew]"); await game("mcg-brew")
            await T.brew(pg, False, True); await gone()
            ok(len(await pg.evaluate("window.__dbg.save().inv.filter(r=>String(r.item).startsWith('brew|'))")) >= 1, "a potion is brewed through the lab game")
        else: ok(False, "no alchemy lab button")
        ok(not await pg.evaluate("!!document.querySelector('.mcg')"), "nothing left on screen")
        ok(not errs, f"no page errors {errs[:3]}")
        await b.close()
    print("RESULT", "OK" if not T.fails else f"{len(T.fails)} FAILED")
    sys.exit(1 if T.fails else 0)
asyncio.run(main())
