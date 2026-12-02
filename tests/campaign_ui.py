"""The campaign teaches everything (featlock.js + campaign.js) on a 412x915 phone:
- a brand-new hero in the intro sees Items/Journal/Map only (no Area, no Social, no Magic/Skills sub-tabs);
- after the intro, in Whiterun: Area and Social appear, a "New" card shows, the Journal glows;
- the Journal's first Track has a pointer, gives 25 gold, and the glow stops;
- after reaching Whiterun in the main quest, trainer lessons show in the Journal with Start lesson; starting Hot Iron opens the forge;
- an old save (no S.flk) sees everything. No page errors.
Usage: python tests/campaign_ui.py PORT [outdir]"""
import asyncio, sys, os
from playwright.async_api import async_playwright
_SHOTS = (os.environ.get("SHOTS") or os.path.join(__import__("tempfile").gettempdir(), "rotn_shots")).replace("\\", "/").rstrip("/") + "/"
PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
HOST = os.environ.get("HOST", "localhost")
OUT = (sys.argv[2] if len(sys.argv) > 2 and not sys.argv[2].startswith("--") else _SHOTS + "campaign").rstrip("/\\") + "/"
os.makedirs(OUT, exist_ok=True)
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m)
    if not c: fails.append(m)

VIS = """(sel)=>[...document.querySelectorAll(sel)].some(e=>{const r=e.getBoundingClientRect(), cs=getComputedStyle(e); return r.width>0&&r.height>0&&cs.display!=='none'&&cs.visibility!=='hidden'})"""
CLEAR = "document.querySelectorAll('#modal').forEach(m=>m.remove()); document.querySelectorAll('.lvn,.rw-scene,.rws').forEach(m=>m.remove()); typeof TABMENU!=='undefined' && TABMENU.closeHub?.(); document.querySelector('#sky')?.remove()"

async def run(p, name, vp, mobile):
    exe = os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)
    b = await (p.chromium.launch(executable_path=exe, args=["--no-sandbox"]) if exe else p.chromium.launch(args=["--no-sandbox"]))
    ctx = await b.new_context(viewport=vp, device_scale_factor=1, has_touch=mobile)
    errs = []
    pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(f"http://{HOST}:{PORT}/index.html?flk&assets&net=bc&notut&hub=0&p=cg{name}"); await pg.wait_for_timeout(1500)
    for _ in range(120):
        if await pg.query_selector("#nm"): break
        await pg.evaluate("(document.querySelector('.mi[data-t=new]')||document.querySelector('.press')||document.querySelector('#title'))?.click()"); await pg.wait_for_timeout(500)
    await pg.fill("#nm", "Sigrid"); await pg.evaluate("document.querySelector('#begin').click()")
    await pg.wait_for_function("window.__dbg && window.__dbg.save && window.__dbg.save()", timeout=60000); await pg.wait_for_timeout(1500)
    vis = lambda sel: pg.evaluate(VIS, sel)

    async def tab(t, extra=None):
        await pg.evaluate(CLEAR)
        await pg.evaluate(f"(()=>{{const b=document.createElement('button'); b.dataset.act='uxtab'; b.dataset.id='{t}'; b.hidden=true; document.querySelector('#side').appendChild(b); b.click();}})()")
        await pg.wait_for_timeout(600); await pg.evaluate(CLEAR); await pg.evaluate("scrollTo(0,0)")

    async def jtab(k):
        await pg.evaluate(f"(()=>{{const b=document.createElement('button'); b.dataset.act='jtab'; b.dataset.id='{k}'; b.hidden=true; document.querySelector('#side').appendChild(b); b.click();}})()")
        await pg.wait_for_timeout(600)

    async def shot(tag):
        await pg.wait_for_timeout(400)
        await pg.screenshot(path=f"{OUT}campaign_{name}_{tag}.png")

    async def setup(js):
        await pg.evaluate("(js)=>{const S=window.__dbg.save(); (new Function('S', js))(S); try{UNLOCKS.sync(S,true)}catch(e){} window.__ui.refresh();}", js)
        await pg.wait_for_timeout(900)

    ok(await pg.evaluate("!!__dbg.save().flk"), f"{name}: a new hero is a campaign hero (S.flk)")
    # ---- in the intro: Items, Journal, Map only
    await setup("S.flk.o={}; S.flk.seen={}; S.intro={done:false}; S.location=null; S.level=1; S.quests={main:{stage:0,t:0,bf:1}};")
    await tab("map"); await shot("1_intro_map")
    ok(not await vis("#tabs [data-tab=town]"), f"{name} intro: no Area tab")
    ok(not await vis("#tabs [data-tab=social]") and not await vis("#socBtn"), f"{name} intro: no Social tab / friends button")
    ok(await vis("#tabs [data-tab=log]") and await vis("#tabs [data-tab=world], #tabs [data-tab=map]"), f"{name} intro: Journal and World/Map are there")
    await tab("hero"); await shot("1_intro_hero")
    ok(not await vis(".mn-sub [data-id='@magic']") and not await vis(".mn-sub [data-id=stars]"), f"{name} intro: no Magic / Skills sub-tabs")
    ok(await vis(".mn-sub [data-id='@items']") or not mobile, f"{name} intro: Items sub-tab is there")
    # ---- after the intro, in Whiterun
    await setup("S.intro.done=true; S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; if(!S.discovered.includes('Whiterun')) S.discovered.push('Whiterun');")
    await pg.wait_for_timeout(800); await shot("2_after_intro_card")
    await tab("map"); await shot("2_after_intro_map")
    ok(await vis("#tabs [data-tab=town]"), f"{name} Whiterun: the Area tab opened")
    ok(await vis("#tabs [data-tab=social]") or await vis("#socBtn"), f"{name} after the intro: Social opened")
    ok(await pg.evaluate("!!document.querySelector('#tabs [data-tab=log].cg-jnew')"), f"{name}: the Journal button glows before the first Track")
    # ---- the Journal: first Track
    await tab("log"); await shot("3_journal_track_pointer")
    ok(await pg.evaluate("!!document.querySelector('[data-act=qtrack].cg-pointme')"), f"{name}: the first Track button has a pointer")
    g0 = await pg.evaluate("__dbg.save().gold")
    await pg.evaluate("document.querySelector('[data-act=qtrack]').click()"); await pg.wait_for_timeout(900)
    g1 = await pg.evaluate("__dbg.save().gold")
    ok(g1 == g0 + 25, f"{name}: the first Track gives 25 gold ({g0} -> {g1})")
    await tab("map")
    ok(not await pg.evaluate("!!document.querySelector('#tabs [data-tab=log].cg-jnew')"), f"{name}: after tracking and opening the Journal the glow stops")
    # ---- lessons
    await setup("S.quests.main.stage=1; S.level=3;")
    await tab("log"); await jtab("misc"); await shot("4_journal_lessons")
    ok(await vis("[data-act=taskact][data-id='lesson:train_smith']"), f"{name}: Hot Iron is offered with Start lesson")
    await tab("town")
    ok(not await vis("[data-act=shop][data-id=forge]"), f"{name}: the forge is still closed at level 3")
    await tab("log"); await jtab("misc")
    await pg.evaluate("document.querySelector(\"[data-act=taskact][data-id='lesson:train_smith']\")?.click()"); await pg.wait_for_timeout(900)
    ok(await pg.evaluate("!!__dbg.save().quests.train_smith && __dbg.save().trackQ==='train_smith'"), f"{name}: Start lesson starts and tracks Hot Iron")
    await tab("town"); await shot("5_forge_open")
    ok(await vis("[data-act=shop][data-id=forge]"), f"{name}: Hot Iron opens the forge in Whiterun")
    # ---- an old save sees everything
    await setup("delete S.flk; S.intro=null; S.location=null; S.level=1;")
    await tab("map")
    ok(await vis("#tabs [data-tab=town]") and (await vis("#tabs [data-tab=social]") or await vis("#socBtn")), f"{name} old save: Area and Social are there")
    await tab("hero"); await shot("6_oldsave_hero")
    ok(await vis(".mn-sub [data-id='@magic']") or not mobile, f"{name} old save: Magic sub-tab is there")
    ok(not errs, f"{name}: no page errors {errs[:2]}")
    await b.close()

async def main():
    async with async_playwright() as p:
        await run(p, "phone", {"width": 412, "height": 915}, True)
    print("FAILED" if fails else "campaign_ui ok", len(fails), "· shots in", OUT)
    sys.exit(1 if fails else 0)
asyncio.run(main())
