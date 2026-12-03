# survival.js on a phone: the warmth / food / drink / rest strip, its details sheet (eat, drink, actions), the Camp card
# (fire, tent, sleep), no Survival switch in Settings, Polish. One browser; screenshots only with SHOTS=1 (not kept in the repo).
import asyncio, os, sys
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8925"
SHOTS = os.environ.get("SHOTS") == "1"
FORCE = """(id)=>{ if (!window.__wx0) window.__wx0 = WEVENTS.weather; const r = window.__wx0; WEVENTS.weather = (p, t) => ({ ...r(p, t), id, name: WEVENTS.W[id][0], icon: WEVENTS.W[id][1], speed: WEVENTS.W[id][2], sneak: WEVENTS.W[id][3], encounters: WEVENTS.W[id][4] }); }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=(os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)), args=["--no-sandbox"])
        bad = []
        ok = lambda c, m: (print(("ok   " if c else "FAIL ") + m), None if c else bad.append(m))
        try:
            for lang in ("en", "pl"):
                ctx = await b.new_context(viewport={"width": 412, "height": 915}, device_scale_factor=2)
                if lang == "pl": await ctx.add_init_script("localStorage.setItem('rotn_prefs', JSON.stringify({ lang: 'pl' }))")
                errs = []
                pg = await ctx.new_page(); pg.set_default_timeout(180000); pg.on("pageerror", lambda e: errs.append(str(e)))
                await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&notut&p=sv{lang}"); await pg.wait_for_selector(".press", timeout=180000)
                await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", "Hrodi"); await pg.click("#begin"); await pg.wait_for_timeout(1000)
                async def clean(): await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
                async def tab(t):
                    await clean(); await pg.evaluate(f"document.querySelector('[data-tab={t}]').click()"); await pg.wait_for_timeout(500)
                # out in the wilds near Winterhold, hungry, in a blizzard
                await pg.evaluate(FORCE, "blizzard")
                await pg.evaluate("""()=>{const S=window.__dbg.save(); S.location=null; S.trip=null; const w=WORLD.places.Winterhold; S.x=w[0]+0.01; S.y=w[1]+0.01;
                  for (const sl of ['chest','head','hands','feet']) G.unequip(S, sl); S.coldV=75; S.coldT=G.now(); SURV.st(S); S.sv.food=20; S.sv.drink=60; S.sv.rest=50;
                  G.give(S,'food_bread',2); G.give(S,'water_skin'); G.give(S,'mat_firewood',2); G.give(S,'sv_tent'); }""")
                await tab("log"); await tab("world")
                hud = await pg.query_selector(".svhud")
                ok(hud is not None, f"[{lang}] the survival strip is on the main panel")
                txt = await pg.evaluate("document.querySelector('.svhud')?.innerText || ''")
                want = ("Ciepło", "Jedzenie", "Głodny") if lang == "pl" else ("Warmth", "Food", "Hungry")
                ok(all(w.lower() in txt.lower() for w in want), f"[{lang}] strip reads {txt!r}")
                h = await pg.evaluate("document.querySelector('.svhud')?.getBoundingClientRect().height || 999")
                ok(h < 60, f"[{lang}] the strip stays small: {h:.0f}px")
                if SHOTS and hud: await hud.screenshot(path=f"/tmp/sv_hud_{lang}.png")
                # tap it: the details sheet, eat something
                await pg.evaluate("document.querySelector('.svhud').click()"); await pg.wait_for_timeout(500)
                sheet = await pg.evaluate("document.querySelector('#modal .svsheet')?.innerText || ''")
                ok(("Przetrwanie" if lang == "pl" else "Survival") in sheet and ("Ciepło ubrania" if lang == "pl" else "Clothing warmth") in sheet, f"[{lang}] details sheet opens")
                if SHOTS: await pg.screenshot(path=f"/tmp/sv_sheet_{lang}.png")
                f0 = await pg.evaluate("window.__dbg.save().sv.food")
                await pg.evaluate("document.querySelector('#modal [data-act=surv][data-k=eat]').click()"); await pg.wait_for_timeout(500)
                f1 = await pg.evaluate("window.__dbg.save().sv.food")
                ok(f1 > f0, f"[{lang}] Eat something: food {f0} → {f1}")
                ok(await pg.query_selector("#modal .svsheet") is not None, f"[{lang}] the sheet stays open after an action")
                await pg.evaluate("document.querySelector('#modal [data-act=close]').click()"); await pg.wait_for_timeout(300)
                ok(await pg.query_selector("#modal") is None, f"[{lang}] Close shuts the sheet")
                # camping from the sheet: fire, tent, sleep (the same actions as the Camp card)
                async def sheet_act(k):
                    await clean(); await pg.evaluate("document.querySelector('.svhud').click()"); await pg.wait_for_timeout(400)
                    await pg.evaluate(f"(()=>{{const b=document.querySelector('#modal [data-act=surv][data-k={k}]'); if (b) b.click();}})()"); await pg.wait_for_timeout(500)
                await sheet_act("fire")
                ok(await pg.evaluate("COOK.campLit(window.__dbg.save())"), f"[{lang}] light a campfire")
                camp = await pg.evaluate("SURV.campHTML(window.__dbg.save())")
                ok("data-k=\"sleep\"" in camp and "data-k=\"tent\"" in camp, f"[{lang}] the Camp card has tent and sleep")
                await sheet_act("tent")
                ok(await pg.evaluate("SURV.tentHere(window.__dbg.save())"), f"[{lang}] pitch the tent")
                await sheet_act("sleep")
                rest = await pg.evaluate("window.__dbg.save().sv.rest")
                ok(rest == 100, f"[{lang}] sleep in the tent by the fire: rest {rest}")
                if SHOTS: await pg.screenshot(path=f"/tmp/sv_camp_{lang}.png")
                # the pack: waterskins say Drink
                lbl = await pg.evaluate("""(()=>{const S=window.__dbg.save(); const r=S.inv.find(x=>x.item==='water_skin'); return r ? G.itemStats('water_skin') : ''})()""")
                ok("Drink" in lbl, f"[{lang}] a waterskin shows how much it quenches: {lbl!r}")
                # settings: no switch to turn it off
                await clean()
                await pg.evaluate("(b=>{b.dataset.mhSettings=1;b.click();delete b.dataset.mhSettings;document.querySelectorAll('#modal details').forEach(d=>d.open=true)})(document.getElementById('sndBtn'))")
                await pg.wait_for_timeout(500)
                ok(await pg.query_selector("[data-k=survival]") is None, f"[{lang}] no Survival switch in Settings")
                ok(not errs, f"[{lang}] no page errors {errs[:3]}")
                await ctx.close()
        finally:
            await b.close()
        print("RESULT", "OK" if not bad else "FAIL " + "; ".join(bad))
        sys.exit(0 if not bad else 1)
asyncio.run(main())
