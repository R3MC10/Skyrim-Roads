"""Follower backpacks and errands (followerrand.js) on a phone (412x915) and a PC (1280x800):
hire Lydia, open the Follower tab -> Backpack, pick potions from Your pack and Put in, open Errands -> Sell,
send her off -> the Follower tab shows her away with Recall and the Character page line, the time runs out ->
she's back with a toast and gold, the backpack is empty; a shopping list; Polish words on the tabs.
   python3 followerrand_ui.py PORT   (node serve.js PORT first)"""
import asyncio, sys, os, tempfile
from playwright.async_api import async_playwright
SHOTS = (os.environ.get("SHOTS") or os.path.join(tempfile.gettempdir(), "rotn_shots")).replace("\\", "/").rstrip("/") + "/"
os.makedirs(SHOTS, exist_ok=True)
PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
fails = []
def ok(c, m):
    print(("ok  " if c else "FAIL") + " " + m)
    if not c: fails.append(m)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=(os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)), args=["--no-sandbox"])
        errs = []
        for tag, vp in [("phone", {"width": 412, "height": 915}), ("pc", {"width": 1280, "height": 800})]:
            ctx = await b.new_context(viewport=vp, device_scale_factor=2 if tag == "phone" else 1)
            pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
            await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&notut&p=fe{tag}"); await pg.wait_for_timeout(1800)
            await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", "Rena"); await pg.click("#begin"); await pg.wait_for_timeout(1000)
            await pg.evaluate("""()=>{const S=window.__dbg.save(); S.level=15; S.gold=3000; S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; S.trip=null;
              S.follower={id:'lydia',hp:999,ts:G.now()}; FOL2.st(S); G.give(S,'potion_health',4); G.give(S,'steel_sword',2); FERRAND.check(S);}""")
            async def closeall():
                for _ in range(6):
                    if await pg.query_selector("#modal [data-act=close]"): await pg.click("#modal [data-act=close]"); await pg.wait_for_timeout(150)
                await pg.evaluate("()=>{document.querySelectorAll('.toast,.pbanner,#banner,#modal,#tkadd').forEach(e=>e.remove())}")
            async def go(t):
                await closeall(); await pg.evaluate(f"()=>window.__ui.go('{t}')"); await pg.wait_for_timeout(400)
            async def tap(sel):
                await closeall(); el = await pg.query_selector(sel)
                if not el: return False
                await el.scroll_into_view_if_needed(); await el.click(); await pg.wait_for_timeout(300); return True
            await go("follower")
            ok(await tap("[data-act=fol2][data-op=view][data-id=bag]"), f"[{tag}] Backpack tab")
            ok(await tap("[data-act=fol2][data-op=feside][data-id=yours]"), f"[{tag}] Your pack side")
            n = await pg.evaluate("""()=>{const S=window.__dbg.save(); return S.inv.filter(r=>r.item==='potion_health'||r.item==='steel_sword').map(r=>r.id)}""")
            for i in n: await tap(f".fe-list [data-op=fesel][data-id='{i}']")
            await pg.screenshot(path=f"{SHOTS}ferrand_pick_{tag}.png", full_page=True)
            ok(await tap("[data-op=feput]"), f"[{tag}] Put in")
            bag = await pg.evaluate("FERRAND.fdata(window.__dbg.save(),'lydia').bag.reduce((a,r)=>a+r.qty,0)")
            ok(bag == 6, f"[{tag}] six things in the backpack ({bag})")
            if tag == "phone":
                small = await pg.evaluate("[...document.querySelectorAll('#side .fe-row button,#side .fe-acts .btn')].filter(b=>b.offsetParent).map(b=>b.getBoundingClientRect()).filter(r=>r.height<40).length")
                ok(small == 0, f"[{tag}] backpack buttons thumb-sized ({small} small)")
            ok(await tap("[data-act=fol2][data-op=view][data-id=errand]"), f"[{tag}] Errands tab")
            t = (await pg.evaluate("document.querySelector('#side').innerText")).lower()
            ok("whiterun" in t and "send to sell" in t, f"[{tag}] errand screen names the town and the sell button")
            await pg.screenshot(path=f"{SHOTS}ferrand_sell_{tag}.png", full_page=True)
            g0 = await pg.evaluate("window.__dbg.save().gold")
            ok(await tap("[data-op=fesend][data-id=sell]"), f"[{tag}] Send to sell")
            st = await pg.evaluate("({away: !!FERRAND.away(window.__dbg.save()), fol: !!window.__dbg.save().follower})")
            ok(st["away"] and not st["fol"], f"[{tag}] Lydia is away, not with you")
            await go("follower")
            t = (await pg.evaluate("document.querySelector('#side').innerText")).lower()
            ok("away" in t and await pg.query_selector("[data-op=ferecall]") is not None, f"[{tag}] away panel with Recall")
            await pg.screenshot(path=f"{SHOTS}ferrand_away_{tag}.png", full_page=True)
            await go("log")
            t = (await pg.evaluate("document.querySelector('#side').innerText")).lower()
            ok("errand" in t, f"[{tag}] the errand shows in the Journal")
            # time's up: the ui tick brings her back with a toast
            await pg.evaluate("()=>{const a=FERRAND.away(window.__dbg.save()); a.t1=G.now()-1;}")
            await pg.wait_for_timeout(2600)
            st = await pg.evaluate("({fol: window.__dbg.save().follower?.id||'', gold: window.__dbg.save().gold, bag: FERRAND.fdata(window.__dbg.save(),'lydia').bag.length})")
            ok(st["fol"] == "lydia" and st["gold"] > g0 and st["bag"] == 0, f"[{tag}] back with gold ({st})")
            await go("follower"); await tap("[data-act=fol2][data-op=view][data-id=errand]")
            ok(await pg.query_selector(".fe-news") is not None, f"[{tag}] 'Back from' card")
            # a shopping list
            await tap("[data-op=feseen]"); await tap("[data-op=fekind][data-id=buy]")
            plus = await pg.query_selector_all(".fe-shop [data-op=feqty][data-q='1']")
            ok(len(plus) > 0, f"[{tag}] shop list")
            if plus:
                await tap(".fe-shop [data-op=feqty][data-q='1']"); await tap(".fe-shop [data-op=feqty][data-q='1']")
                await pg.screenshot(path=f"{SHOTS}ferrand_buy_{tag}.png", full_page=True)
                ok(await tap("[data-op=fesend][data-id=buy]"), f"[{tag}] Send to buy")
                await pg.evaluate("()=>{const a=FERRAND.away(window.__dbg.save()); a.t1=G.now()-1;}"); await pg.wait_for_timeout(2600)
                ok(await pg.evaluate("FERRAND.fdata(window.__dbg.save(),'lydia').bag.reduce((a,r)=>a+r.qty,0)") == 2, f"[{tag}] the shopping is in the backpack")
            if tag == "phone":
                await pg.evaluate("()=>{ if (typeof I18N!=='undefined' && I18N.set) I18N.set('pl'); }"); await go("follower"); await pg.wait_for_timeout(500)
                t = await pg.evaluate("document.querySelector('#side').innerText")
                ok("Plecak" in t and "Sprawunki" in t, f"[{tag}] Polish tab names")
                await pg.screenshot(path=f"{SHOTS}ferrand_pl_{tag}.png", full_page=True)
                await pg.evaluate("()=>{ if (typeof I18N!=='undefined' && I18N.set) I18N.set('en'); }")
            await ctx.close()
        ok(not errs, f"no page errors {errs[:3]}")
        await b.close()
    print("followerrand_ui", "FAILED " + str(len(fails)) if fails else "ok")
    sys.exit(1 if fails else 0)
asyncio.run(main())
