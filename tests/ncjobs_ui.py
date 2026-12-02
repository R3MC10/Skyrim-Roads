"""New campaign jobs, ranks and the Lodge (ncjobs.js, hidden) on a phone (412x915), switch ON (?nc2=1):
Work & ranks in a town (board, take a job, it shows under Your work), the Lodge at Kynesgrove (rank-gated book of names,
oils, take a named contract at rank 3, witness talk opens), and Polish. No page errors.
Run:  node tests/serve.js 8875 &   python3 tests/ncjobs_ui.py 8875    (screenshots in /tmp/ncjobs or $SHOTS)"""
import asyncio, os, sys
from playwright.async_api import async_playwright

SHOTS = os.environ.get("SHOTS") or "/tmp/ncjobs"
os.makedirs(SHOTS, exist_ok=True)
PORT = sys.argv[1] if len(sys.argv) > 1 else "8875"
fails = []
def ok(c, m):
    print(("ok  " if c else "FAIL") + " " + m)
    if not c: fails.append(m)
CLEAN = "document.querySelectorAll('#modal,.toast,.pbanner,#banner,.flk-card,.nc-unlock').forEach(e=>e.remove())"

async def hero(pg, url):
    await pg.goto(url); await pg.wait_for_timeout(1800)
    await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(600)
    if await pg.query_selector("#nm"): await pg.fill("#nm", "Grima")
    await pg.evaluate("()=>{for (const el of document.querySelectorAll('input[type=checkbox]')) if (/escape/i.test((el.closest('label')||el.parentNode||{}).innerText||'')) el.checked=true;}")
    for sel in ["#begin", "[data-act=cgbegin]", ".cg-begin"]:
        if await pg.query_selector(sel):
            try: await pg.click(sel, timeout=3000); break
            except Exception: pass
    await pg.wait_for_timeout(1500)
    for _ in range(40):
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save && window.__dbg.save())"): break
        await pg.wait_for_timeout(250)
    await pg.evaluate("""()=>{const S=window.__dbg.save(); if (typeof INTRO!=='undefined' && INTRO.skip) try{INTRO.skip(S)}catch(e){}
      if (S.intro) S.intro.done=true; if (typeof FEATLOCK!=='undefined' && FEATLOCK.showAll) try{FEATLOCK.showAll(S,true)}catch(e){}
      S.level=30; S.gold=2000; S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; S.trip=null;
      document.querySelectorAll('#intro,.intro,#modal,.toast,.pbanner,#banner').forEach(e=>e.remove());}""")

async def section(pg, shop):
    await pg.evaluate(f"__ui.jump({{ tab: 'town', shop: '{shop}' }})"); await pg.wait_for_timeout(700); await pg.evaluate(CLEAN)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=(os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)), args=["--no-sandbox"])
        errs = []
        for tag, lang in [("phone", "en"), ("phone_pl", "pl")]:
            ctx = await b.new_context(viewport={"width": 412, "height": 915}, device_scale_factor=2, has_touch=True, is_mobile=True)
            if lang == "pl": await ctx.add_init_script("try{localStorage.setItem('rotn_prefs', JSON.stringify({ lang: 'pl' }))}catch(e){}")
            pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
            await hero(pg, f"http://localhost:{PORT}/index.html?net=bc&notut&nc2=1&lang={lang}&p=nj{tag}")
            ok(await pg.evaluate("CAMPAIGN2.on(window.__dbg.save()) && typeof NCJOBS !== 'undefined'"), f"[{tag}] switch on, ncjobs loaded")
            # Work & ranks in Whiterun
            await section(pg, "ncjobs")
            n = await pg.evaluate("document.querySelectorAll('.ncj-job').length")
            ok(n >= 4, f"[{tag}] Whiterun's board shows {n} jobs")
            ok(await pg.evaluate("document.querySelectorAll('.ncj-rank').length") == 5, f"[{tag}] five job lines with ranks")
            ok(not await pg.evaluate("document.documentElement.scrollWidth > innerWidth + 1"), f"[{tag}] fits the screen width")
            await pg.screenshot(path=os.path.join(SHOTS, f"{tag}_work.png"))
            await pg.evaluate("document.querySelector('[data-act=ncjact][data-id=take]')?.click()"); await pg.wait_for_timeout(600); await pg.evaluate(CLEAN)
            ok(await pg.evaluate("(window.__dbg.save().jobs||[]).some(j=>j.nc)"), f"[{tag}] took a job")
            await section(pg, "ncjobs")
            ok(await pg.evaluate("!!document.querySelector('[data-act=ncjact][data-id=drop]')"), f"[{tag}] it shows under Your work")
            if lang == "pl":
                body = await pg.evaluate("document.querySelector('#side')?.innerText || document.body.innerText")
                ok("Praca" in body or "Ranga" in body, f"[{tag}] Polish on the work screen")
            # the Lodge at Kynesgrove
            await pg.evaluate("()=>{const S=window.__dbg.save(); S.location='Kynesgrove'; [S.x,S.y]=WORLD.places.Kynesgrove; S.trip=null;}")
            await section(pg, "nclodge")
            ok(await pg.evaluate("document.querySelectorAll('.lh-poster').length") == 12, f"[{tag}] the book of names lists 12 monsters")
            ok(not await pg.evaluate("!!document.querySelector('.lh-poster [data-act=lhact][data-id=accept]')"), f"[{tag}] rank 1: no contract buttons")
            await pg.screenshot(path=os.path.join(SHOTS, f"{tag}_lodge_locked.png"))
            await pg.evaluate("()=>{const S=window.__dbg.save(); NCJOBS.rankUp(S,'monster',2); NCJOBS.rankUp(S,'monster',3);}")
            await section(pg, "nclodge")
            await pg.evaluate("document.querySelector('[data-act=lhact][data-id=accept][data-c=nc_hunger]')?.click()"); await pg.wait_for_timeout(600); await pg.evaluate(CLEAN)
            ok(await pg.evaluate("LEGHUNT.cur(window.__dbg.save())?.id === 'nc_hunger'"), f"[{tag}] took Old Mother Hunger's contract")
            await section(pg, "nclodge")
            await pg.evaluate("document.querySelector('[data-act=ncjact][data-id=buyoil][data-c=nc_oil_ember]')?.click()"); await pg.wait_for_timeout(500); await pg.evaluate(CLEAN)
            await section(pg, "nclodge")
            await pg.evaluate("document.querySelector('[data-act=ncjact][data-id=oil][data-c=nc_oil_ember]')?.click()"); await pg.wait_for_timeout(500); await pg.evaluate(CLEAN)
            ok(await pg.evaluate("window.__dbg.save().ncj.oil?.id === 'nc_oil_ember'"), f"[{tag}] bought and applied Ember Oil")
            await section(pg, "nclodge")
            await pg.screenshot(path=os.path.join(SHOTS, f"{tag}_lodge_hunt.png"))
            await pg.evaluate("document.querySelector('[data-act=ncjact][data-id=witness]')?.click()"); await pg.wait_for_timeout(900)
            ok(await pg.evaluate("!!document.querySelector('.d2, .dlg2, [class*=dialogue], [class*=d2-]')"), f"[{tag}] the witness talk opens")
            await pg.screenshot(path=os.path.join(SHOTS, f"{tag}_witness.png"))
            await ctx.close()
        ok(not errs, "no page errors" + (": " + " | ".join(errs[:3]) if errs else ""))
        await b.close()
    print("RESULT", "OK" if not fails else f"{len(fails)} FAILED")
    sys.exit(1 if fails else 0)

asyncio.run(main())
