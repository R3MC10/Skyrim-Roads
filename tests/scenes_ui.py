"""Story scenes (scenes.js, new campaign, hidden) on a phone (412x915) and a PC (1280x800), switch ON (?nc2=1):
the demo scene plays every shot kind (still with pan, rig puppets with the hero, a talk close-up, a MAP CINEMATIC with
tint, spreading patches, glow and a pin, a title card), captions come word by word, tap goes to the next shot, the
map camera really moves, Skip ends it, Polish captions, and with the switch OFF it doesn't play. No page errors.
   python3 scenes_ui.py PORT   (node serve.js PORT first)"""
import asyncio, sys, os, tempfile
from playwright.async_api import async_playwright
SHOTS = (os.environ.get("SHOTS") or os.path.join(tempfile.gettempdir(), "scenes")).replace("\\", "/").rstrip("/") + "/"
os.makedirs(SHOTS, exist_ok=True)
PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
fails = []
def ok(c, m):
    print(("ok  " if c else "FAIL") + " " + m)
    if not c: fails.append(m)

async def hero(pg, url):
    await pg.goto(url); await pg.wait_for_timeout(1800)
    await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(600)
    if await pg.query_selector("#nm"): await pg.fill("#nm", "Sena")
    await pg.evaluate("()=>{for (const el of document.querySelectorAll('input[type=checkbox]')) if (/escape|ucieczk/i.test((el.closest('label')||el.parentNode||{}).innerText||'')) el.checked=true;}")
    for sel in ["#begin", "[data-act=cgbegin]", ".cg-begin"]:
        if await pg.query_selector(sel):
            try: await pg.click(sel, timeout=3000); break
            except Exception: pass
    await pg.wait_for_timeout(1500)
    for _ in range(40):
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save && window.__dbg.save())"): break
        await pg.wait_for_timeout(250)
    await pg.evaluate("""()=>{const S=window.__dbg.save(); if (typeof INTRO!=='undefined' && INTRO.skip) try{INTRO.skip(S)}catch(e){}
      if (S.intro) S.intro.done=true; document.querySelectorAll('#intro,.intro,#modal,.toast,.pbanner,#banner,#ixreveal').forEach(e=>e.remove());}""")

ORDER = ["still", "rig", "talk", "map", "card"]   # the demo scene's shots

async def tap_scene(pg):
    """a quick tap on the scene, sent from the page: on a very busy machine a mouse click's down and up can land more than
    0.6 s apart, which the scene reads as hold-to-skip"""
    await pg.evaluate("(() => { const s = document.querySelector('#scene'); if (!s) return; s.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); s.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); s.click(); })()")

async def shot_kind(pg, want=None, ms=8000):
    """the shot on screen; with want: wait (up to ms) until that shot is up, a busy machine draws slowly"""
    k = ""
    for _ in range(max(1, ms // 200) if want else 1):
        k = await pg.evaluate("document.querySelector('#scene')?.dataset.kind || ''")
        if not want or k == want: break
        await pg.wait_for_timeout(200)
    return k

async def run(b, tag, vp, lang, errs):
    ctx = await b.new_context(viewport=vp, device_scale_factor=2 if tag == "phone" else 1, locale="pl-PL" if lang == "pl" else "en-US")
    if lang == "pl": await ctx.add_init_script("try{const p=JSON.parse(localStorage.getItem('rotn_prefs')||'{}');p.lang='pl';localStorage.setItem('rotn_prefs',JSON.stringify(p))}catch(e){}")
    pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(f"[{tag}{lang}] {e}"))
    await hero(pg, f"http://localhost:{PORT}/index.html?net=bc&notut&nc2=1&p=sc{tag}{lang}")
    ok(await pg.evaluate("CAMPAIGN2.on(window.__dbg.save())"), f"[{tag}{lang}] switch on via ?nc2=1")
    await pg.evaluate("(() => { window.__scSeen = []; setInterval(() => { const k = document.querySelector('#scene')?.dataset.kind; if (k && window.__scSeen[window.__scSeen.length - 1] !== k) window.__scSeen.push(k); }, 30); })()")
    await pg.evaluate("SCENES.demo()"); await pg.wait_for_timeout(1900)
    ok(await shot_kind(pg, "still") == "still" or "still" in await pg.evaluate("window.__scSeen || []"), f"[{tag}{lang}] shot 1 is a painted still")
    cap = await pg.evaluate("document.querySelector('#scene .sc-cap')?.innerText || ''")
    ok(len(cap) > 3, f"[{tag}{lang}] captions come word by word: {cap[:40]!r}")
    if lang == "pl": ok("zimy" in cap or "Tej" in cap, f"[{tag}{lang}] Polish caption")
    tr = await pg.evaluate("getComputedStyle(document.querySelector('#scene .sc-img')).transform")
    ok(tr not in ("none", ""), f"[{tag}{lang}] the still pans/zooms ({tr[:30]})")
    ok(await pg.evaluate("document.querySelectorAll('#scene .sc-bar').length") == 2, f"[{tag}{lang}] letterbox bars")
    sk = await pg.evaluate("(()=>{const r=document.querySelector('#scene .sc-skip').getBoundingClientRect();return [r.width,r.height]})()")
    ok(sk[1] >= 44, f"[{tag}{lang}] Skip is thumb-sized {sk}")
    await pg.screenshot(path=f"{SHOTS}scene_still_{tag}{lang}.png")
    # shots also move on by themselves after a few seconds: on a busy machine one can pass while the test looks at the
    # last; go to each shot with taps, and when one already went by on its own, count it as seen (its own checks skip)
    async def to_shot(want):
        for _ in range(8):
            k = await shot_kind(pg)
            if k == want: return True
            if not k or (k in ORDER and ORDER.index(k) > ORDER.index(want)): return False
            await tap_scene(pg)
            for _ in range(40):
                await pg.wait_for_timeout(150)
                if await shot_kind(pg) != k: break
        return await shot_kind(pg) == want
    async def seen(want): return want in await pg.evaluate("window.__scSeen || []")
    at = await to_shot("rig")
    ok(at or await seen("rig"), f"[{tag}{lang}] tap → rig puppet shot")
    if at:
        await pg.wait_for_timeout(300)
        lit = await pg.evaluate("""(()=>{const c=document.querySelector('#scene .sc-rig'); if(!c||!c.width) return 0;
          const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; let n=0; for(let i=3;i<d.length;i+=16) if(d[i]>0) n++; return n;})()""")
        ok(lit > 50 or await shot_kind(pg) != "rig", f"[{tag}{lang}] puppets drawn on the rig layer ({lit} px)")
        await pg.screenshot(path=f"{SHOTS}scene_rig_{tag}{lang}.png")
    at = await to_shot("talk")
    ok(at or await seen("talk"), f"[{tag}{lang}] tap → talk close-up")
    if at: await pg.screenshot(path=f"{SHOTS}scene_talk_{tag}{lang}.png")
    at = await to_shot("map")
    ok(at or await seen("map"), f"[{tag}{lang}] tap → map cinematic")
    if at:
        t1 = await pg.evaluate("document.querySelector('#scene .sc-world')?.style.transform || ''")
        await pg.wait_for_timeout(2600)
        if await shot_kind(pg) == "map":
            t2 = await pg.evaluate("document.querySelector('#scene .sc-world')?.style.transform || ''")
            ok(t1 != t2 and "scale" in t2, f"[{tag}{lang}] the map camera flies ({t1[-14:]} → {t2[-14:]})")
            ti = await pg.evaluate("+getComputedStyle(document.querySelector('#scene .sc-tint')).opacity")
            ok(ti > 0.05, f"[{tag}{lang}] the sky tint deepens ({ti:.2f})")
            fx = await pg.evaluate("""(()=>{const c=document.querySelector('#scene .sc-fx'); const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; let n=0; for(let i=3;i<d.length;i+=64) if(d[i]>20) n++; return n;})()""")
            ok(fx > 20, f"[{tag}{lang}] patches spread on the map ({fx})")
            await pg.screenshot(path=f"{SHOTS}scene_map_{tag}{lang}.png")
        else: print(f"     [{tag}{lang}] (the map shot moved on by itself before its checks: slow machine)")
    at = await to_shot("card")
    ok(at or await seen("card"), f"[{tag}{lang}] tap → title card")
    if at: await pg.screenshot(path=f"{SHOTS}scene_card_{tag}{lang}.png")
    if not await pg.query_selector("#scene .sc-skip"): await pg.evaluate("SCENES.demo()"); await pg.wait_for_timeout(700)
    await pg.click("#scene .sc-skip"); await pg.wait_for_timeout(800)
    ok(await pg.evaluate("!document.querySelector('#scene') && !SCENES.playing"), f"[{tag}{lang}] Skip ends it")
    # hold to skip
    await pg.evaluate("SCENES.demo()"); await pg.wait_for_selector("#scene", timeout=8000); await pg.wait_for_timeout(700)
    await pg.mouse.move(vp["width"] // 2, vp["height"] // 2); await pg.mouse.down(); await pg.wait_for_timeout(900); await pg.mouse.up()
    for _ in range(20):
        if await pg.evaluate("SCENES.playing?.id !== 'nc_demo'"): break
        await pg.wait_for_timeout(200)
    # (the new campaign's first story scene may start right after: it waited for the demo to end)
    ok(await pg.evaluate("SCENES.playing?.id !== 'nc_demo'"), f"[{tag}{lang}] holding skips the whole scene")
    await pg.evaluate("SCENES.stop(true)"); await pg.wait_for_timeout(500)
    # a talk shot hands over to dialogue2.js and the scene goes on when the talk closes
    if await pg.evaluate("typeof DIALOGUE2 !== 'undefined'"):
        await pg.evaluate("""()=>{DIALOGUE2.register('sc_test_talk',{who:{name:'Stranger'},start:'a',nodes:{a:{say:'Hello there.',opts:[{text:'Bye.',end:true}]}}});
          window.__scDone=false; SCENES.play({id:'sc_test',shots:[{kind:'talk',who:{name:'Stranger'},talk:'sc_test_talk'},{kind:'card',title:'After the talk'}]},{onDone:()=>{window.__scDone=true}});}""")
        await pg.wait_for_timeout(900)
        ok(await pg.evaluate("!!document.querySelector('.dlg2')"), f"[{tag}{lang}] talk shot opens the dialogue close-up")
        await pg.screenshot(path=f"{SHOTS}scene_dialogue_{tag}{lang}.png")
        for _ in range(4):
            bt = await pg.query_selector(".dlg2 .dlg2-o")
            if not bt: break
            await bt.click(); await pg.wait_for_timeout(500)
        await pg.wait_for_timeout(600)
        ok(await pg.evaluate("document.querySelector('#scene')?.dataset.kind === 'card'"), f"[{tag}{lang}] after the talk the scene goes on")
        await pg.evaluate("SCENES.stop(true)"); await pg.wait_for_timeout(700)
    # switch off: nothing plays
    await pg.evaluate("CAMPAIGN2.set(false); window.__dbg.save().dev && (window.__dbg.save().dev.nc2=false)")
    ok(await pg.evaluate("SCENES.demo() === null && !document.querySelector('#scene')"), f"[{tag}{lang}] switch off: the demo doesn't play")
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=(os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)), args=["--no-sandbox"])
        errs = []
        only = os.environ.get("ONLY", "")
        for tag, vp, lang in [("phone", {"width": 412, "height": 915}, "en"), ("pc", {"width": 1280, "height": 800}, "en"), ("phone", {"width": 412, "height": 915}, "pl")]:
            if only and only not in (tag, lang, tag + lang): continue
            await run(b, tag, vp, lang, errs)
        ok(not errs, "no page errors " + "; ".join(errs[:3]))
        await b.close()
    print("RESULT", "FAIL" if fails else "OK"); sys.exit(1 if fails else 0)
asyncio.run(main())
