# Quick start presets and the prisoner start (chargen.js, chargen_origins.js): one tap on a ready-made hero jumps to
# Finish with race/origin/calling set, a name starts the game in prisoner rags, and the belongings come back (worn) once
# the hero is somewhere else. Also CHARGEN.open({fromIntro}) works as a layer and hands back the same result.
# python3 chargen_quick_ui.py PORT [pl]
import asyncio, json, sys
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
LANG = sys.argv[2] if len(sys.argv) > 2 else "en"
fails = 0
def ok(c, m):
    global fails
    if not c: fails += 1
    print(("ok   " if c else "FAIL ") + m)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for tag, w, h in (("phone", 412, 915), ("wide", 1280, 800)):
            ctx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2)
            pg = await ctx.new_page(); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            await pg.add_init_script(f"try{{localStorage.setItem('rotn_prefs',JSON.stringify({{lang:'{LANG}'}}))}}catch(e){{}}")
            await pg.goto(f"http://127.0.0.1:{PORT}/index.html?flk&assets&net=bc&notut&kitcard&tb&p=cgq{tag}"); await pg.wait_for_timeout(1500)
            await pg.wait_for_selector(".press", state="attached", timeout=20000); await pg.evaluate("document.querySelector('.press').click()"); await pg.wait_for_timeout(500)
            await pg.wait_for_selector(".mi[data-t=new]", state="attached", timeout=10000); await pg.evaluate("document.querySelector('.mi[data-t=new]').click()")
            await pg.wait_for_selector(".cgpre", timeout=15000)
            n = await pg.evaluate("document.querySelectorAll('.cgpre').length")
            ok(6 <= n <= 8, f"{tag}: {n} quick start heroes")
            await pg.screenshot(path=f"/tmp/rotn_shots/cgquick_{tag}_{LANG}.png")
            await pg.click(".cgpre[data-preset=p_khajiit]"); await pg.wait_for_timeout(500)
            st = json.loads(await pg.evaluate("JSON.stringify((s=>({tab:s.tab,race:s.race,o:s.origin,c:s.calling,sx:s.app.sx}))(CHARGEN.state))"))
            ok(st == {"tab": "start", "race": "khajiit", "o": "cutpurse", "c": "thief", "sx": "m"}, f"{tag}: preset fills everything and jumps to Finish {st}")
            await pg.fill("#nm", "Jzargo"); await pg.wait_for_timeout(200)
            await pg.screenshot(path=f"/tmp/rotn_shots/cgquick_finish_{tag}_{LANG}.png")
            await pg.click("#begin"); await pg.wait_for_timeout(2500)
            s = json.loads(await pg.evaluate("JSON.stringify((S=>({g:S.gold,n:S.inv.length,ch:S.inv.find(x=>x.id===S.loadouts.Main.equipment.chest)?.item,kit:!!S.startKit,loc:S.location}))(__dbg.save()))"))
            ok(s["g"] == 0 and s["n"] == 1 and s["ch"] == "prisoner_rags" and s["kit"], f"{tag}: starts in rags with belongings packed {s}")
            await pg.evaluate("(()=>{const S=__dbg.save(); S.location='Whiterun';})()"); await pg.wait_for_timeout(2500)
            s = json.loads(await pg.evaluate("JSON.stringify((S=>({g:S.gold,kit:!!S.startKit,eq:Object.values(S.loadouts.Main.equipment).map(id=>S.inv.find(x=>x.id===id)?.item)}))(__dbg.save()))"))
            ok(not s["kit"] and s["g"] > 0 and "prisoner_rags" not in s["eq"] and "iron_dagger" in s["eq"], f"{tag}: belongings back and worn {s}")
            msg = ""
            for _ in range(6):   # an unlock card ("New: The Area tab") may come first; the belongings message waits its turn behind it
                msg = await pg.evaluate("(document.querySelector('#modal')||{}).innerText||''")
                if ("belongings" in msg.lower()) or ("rzeczy" in msg.lower()): break
                await pg.evaluate("(()=>{const b=document.querySelector('#modal [data-rw=close], #modal [data-act=close]'); if (b) b.click();})()"); await pg.wait_for_timeout(1200)
            ok(("belongings" in msg.lower()) or ("rzeczy" in msg.lower()), f"{tag}: a card says the belongings are back ({msg[:80]!r})")
            await pg.screenshot(path=f"/tmp/rotn_shots/cgquick_kit_{tag}_{LANG}.png")
            # mid-intro layer
            got = await pg.evaluate("""new Promise(res=>{CHARGEN.open({fromIntro:true,toast:()=>{},onDone:o=>res(o)});
              setTimeout(()=>{document.querySelector('.cg-intro .cgpre[data-preset=p_nord]').click();
                setTimeout(()=>{const f=document.querySelector('.cg-intro #nm');f.value='Ulf';f.dispatchEvent(new Event('input',{bubbles:true}));
                  setTimeout(()=>document.querySelector('.cg-intro #begin').click(),200)},300)},500)})""")
            ok(got and got.get("name") == "Ulf" and got.get("race") == "nord" and got.get("origin") == "stormcloak", f"{tag}: fromIntro hands back the hero {got and {k: got[k] for k in ('name','race','origin','calling')}}")
            ok(await pg.evaluate("!document.querySelector('.cg-over')"), f"{tag}: intro layer closed")
            ok(not errs, f"{tag}: no page errors {errs[:3]}")
            await ctx.close()
        await b.close()
    print("chargen_quick_ui ok" if not fails else f"FAILED {fails}")
    sys.exit(1 if fails else 0)

asyncio.run(main())
