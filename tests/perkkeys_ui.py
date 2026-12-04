"""The Skills page (the sky of star signs, starsky.js) on a PC keyboard, like Skyrim: ← → move between the star signs,
Enter flies into one, arrows / W A S D walk its stars and show their perk, Enter (or E / Space) lights the picked star,
P plans instead, [ ] move to the next sign, Esc lets go of the star and then flies back out to the sky.
(perkkeys.js still drives the old tiles page, which only the werewolf / Vampire Lord trees use now.)
Usage: python3 perkkeys_ui.py PORT   (screenshots go to $SHOTS/pk/)"""
import asyncio, sys, os
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
SH = (os.environ.get("SHOTS") or os.path.join(__import__("tempfile").gettempdir(), "rotn_shots")).replace("\\", "/").rstrip("/") + "/pk/"
os.makedirs(SH, exist_ok=True)
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m)
    if not c: fails.append(m)
async def run(b, w, h):
    ctx = await b.new_context(viewport={"width": w, "height": h})
    await ctx.add_init_script("try{localStorage.setItem('rotn_mhints',JSON.stringify({off:true,seen:{}}))}catch(e){}")
    errs = []
    pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(f"http://127.0.0.1:{PORT}/index.html?net=bc&notut&hub=0&p=pkk{w}", timeout=180000); await pg.wait_for_selector(".press", timeout=180000)
    await pg.evaluate("document.querySelector('.press').click()"); await pg.wait_for_timeout(200)
    await pg.evaluate("document.querySelector('.mi[data-t=new]').click()"); await pg.fill("#nm", "Sigrid"); await pg.evaluate("document.querySelector('#begin').click()"); await pg.wait_for_timeout(2500)
    await pg.evaluate("if(window.SCENES) SCENES.play=function(id,o){ try{o&&o.onDone&&o.onDone({skipped:true})}catch(e){} return {next(){},skip(){},i:0}}; document.querySelectorAll('.sc-skip').forEach(b=>b.click())")
    await pg.evaluate("setInterval(()=>{document.querySelectorAll('#modal').forEach(m=>m.remove()); document.querySelectorAll('.sc-skip').forEach(b=>b.click())},150)")
    await pg.evaluate("""()=>{const S=window.__dbg.save(); S.level=20; S.pendingLevels=0; for (const k in S.skills) S.skills[k].lvl=40; S.perks={}; }""")
    await pg.evaluate("TABMENU.closeHub && TABMENU.closeHub(); TABMENU.starSkill='One-Handed'; __ui.go('stars')"); await pg.wait_for_timeout(900)
    await pg.evaluate("document.activeElement?.blur?.()")
    st = lambda: pg.evaluate("""()=>({view:STARSKY.view, sk:TABMENU.starSkill, pick:STARSKY.pick, sel:!!document.querySelector('#side .ss-big g.st.sel'), card:!!document.querySelector('#side .ss-perk'), planning:STARSKY.planning})""")
    if w >= 900:
        s0 = await st(); ok(s0["view"] == "sky" and s0["sk"] == "One-Handed", f"opens on the sky {s0}")
        await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(500); s = await st()
        ok(s["sk"] != "One-Handed", f"→ next sign {s['sk']}")
        await pg.keyboard.press("ArrowLeft"); await pg.wait_for_timeout(500); s = await st()
        ok(s["sk"] == "One-Handed", f"← back {s['sk']}")
        await pg.keyboard.press("Enter"); await pg.wait_for_timeout(900); s = await st()
        ok(s["view"] == "sign" and await pg.evaluate("!!document.querySelector('#side .ss-big svg[data-sky=\"One-Handed\"]')"), f"Enter flies into the sign {s}")
        await pg.keyboard.press("ArrowUp"); await pg.wait_for_timeout(500); s = await st()
        ok(s["pick"] and s["sel"] and s["card"], f"an arrow picks a star and shows its perk {s}")
        p1 = s["pick"]
        await pg.keyboard.press("d"); await pg.wait_for_timeout(500); s = await st()
        await pg.keyboard.press("a"); await pg.wait_for_timeout(500); s2 = await st()
        ok(s["pick"] and s2["pick"] and (s["pick"] != p1 or s2["pick"] != p1), f"W A S D walk the stars {p1} {s['pick']} {s2['pick']}")
        await pg.screenshot(path=SH + f"keys_{w}.png")
        # light Armsman with Enter
        await pg.evaluate("STARSKY.pick='armsman'; __ui.refresh()"); await pg.wait_for_timeout(400)
        r0 = await pg.evaluate("PERKS.rank(__dbg.save(),'armsman')")
        await pg.keyboard.press("Enter"); await pg.wait_for_timeout(700)
        ok(await pg.evaluate("PERKS.rank(__dbg.save(),'armsman')") == r0 + 1, "Enter lights the picked star (takes the perk)")
        # P: plan, Enter plans the picked star
        await pg.keyboard.press("p"); await pg.wait_for_timeout(400); s = await st(); ok(s["planning"], "P switches Plan on")
        await pg.evaluate("STARSKY.pick='savage_strike'; __ui.refresh()"); await pg.wait_for_timeout(400)
        await pg.keyboard.press("Enter"); await pg.wait_for_timeout(500)
        ok("savage_strike" in await pg.evaluate("JSON.stringify(__dbg.save().perkPlan||{})"), "Enter plans the picked star while planning")
        await pg.keyboard.press("p"); await pg.wait_for_timeout(300)
        await pg.keyboard.press("]"); await pg.wait_for_timeout(700); s = await st()
        ok(s["view"] == "sign" and s["sk"] != "One-Handed", f"] moves to the next sign {s['sk']}")
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500); s = await st()
        if s["pick"]: await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500); s = await st()
        ok(s["view"] == "sky", f"Esc flies back out to the sky {s}")
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)
    else:
        await pg.evaluate("document.querySelector('#side .ss-enter').click()"); await pg.wait_for_timeout(900)
        ok(await pg.evaluate("!!document.querySelector('#side .ss-big.skc svg[data-w]')"), "phone: the zoomable sky is there")
        ok(not await pg.evaluate("!!document.querySelector('.pkk-hint')"), "phone: no key hints")
    ok(not errs, f"no page errors {errs[:2]}")
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=(os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)), args=["--no-sandbox"])
        await run(b, 1280, 800)
        await run(b, 412, 915)
        await b.close()
    print("perkkeys_ui " + ("FAILED: " + "; ".join(fails) if fails else "ok"))
    sys.exit(1 if fails else 0)
asyncio.run(main())
