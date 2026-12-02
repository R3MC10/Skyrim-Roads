"""New campaign Act I (hidden switch) on a phone (412x915, English and Polish): switch off -> no letter, no story;
switch on (?nc2=1) -> after the intro a sealed letter shows in the Journal (Misc) with Read; at level 5 the story finds
you: "Ash on the Wind" starts and its opening scene plays (scenes.js); at Riverwood Folly a story chip offers the first
talk (Brenna at the dead watch-fire): close-up, Polish options, a skill check, and the stage moves on when the talk ends;
no page errors.   python3 ncact1_ui.py PORT   (node serve.js PORT first)"""
import asyncio, sys, os, tempfile
from playwright.async_api import async_playwright
SHOTS = (os.environ.get("SHOTS") or os.path.join(tempfile.gettempdir(), "rotn_shots")).replace("\\", "/").rstrip("/") + "/"
os.makedirs(SHOTS, exist_ok=True)
PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
fails = []
def ok(c, m):
    print(("ok  " if c else "FAIL") + " " + m)
    if not c: fails.append(m)

CLEAN = "document.querySelectorAll('.toast,.pbanner,#banner,#modal,#tkadd,.flk-card,#nc2card').forEach(e=>e.remove())"

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=(os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)), args=["--no-sandbox"])
        errs = []
        for tag, lang in [("phone", "en"), ("phonepl", "pl")]:
            ctx = await b.new_context(viewport={"width": 412, "height": 915}, device_scale_factor=2)
            if lang == "pl": await ctx.add_init_script("localStorage.setItem('rotn_prefs', JSON.stringify({ lang: 'pl' }))")
            pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
            if tag == "phone":
                await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&notut&p=a1off"); await pg.wait_for_timeout(1500)
                off = await pg.evaluate("""()=>{const S=G.newSave('off','Off','nord'); S.level=9; S.location='Whiterun'; delete S.intro; QUESTS.check(S); return {on:CAMPAIGN2.on(), q:!!S.quests.nc_act1, l:(S.inv||[]).some(r=>r.item==='nc_letter')}}""")
                ok(off["on"] is False and not off["q"] and not off["l"], f"[{tag}] switch off: no story, no letter")
            await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&notut&nc2=1&p=a1{tag}"); await pg.wait_for_timeout(1800)
            await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", "Rena"); await pg.click("#begin"); await pg.wait_for_timeout(1500)
            st = await pg.evaluate("""()=>{const S=window.__dbg.save(); S.intro={done:true}; S.level=1; S.location='Riverwood Folly'; [S.x,S.y]=WORLD.places['Riverwood Folly']; S.trip=null; S.dungeon=null;
              G.isNight=()=>false; QUESTS.check(S); """ + CLEAN + """; const e=NPCTASKS.list(S).find(x=>x.key==='nc2letter');
              return {letter:(S.inv||[]).some(r=>r.item==='nc_letter'), task:!!e, title:e&&e.title, q:!!(S.quests||{}).nc_act1}}""")
            ok(st["letter"] and st["task"], f"[{tag}] after the intro: a sealed letter in the pack and the Journal ({st['title']!r})")
            ok(not st["q"], f"[{tag}] the story waits at level 1 by day")
            if lang == "pl": ok(st["title"] == "Zapieczętowany list", f"[{tag}] letter entry in Polish")
            st = await pg.evaluate("""()=>{const S=window.__dbg.save(); S.level=5; const m=QUESTS.check(S); return {q:!!S.quests.nc_act1, m:m.join(' ')}}""")
            ok(st["q"], f"[{tag}] level 5: Act I starts ({st['m'][:70]!r})")
            await pg.wait_for_timeout(2600)
            scn = await pg.evaluate("(typeof SCENES!=='undefined' && SCENES.playing) ? SCENES.playing.id : (document.getElementById('nc2card')?'card':null)")
            ok(scn in ("nc1_letter", "card"), f"[{tag}] the opening scene plays ({scn})")
            await pg.screenshot(path=f"{SHOTS}ncact1_letter_{tag}.png")
            await pg.evaluate("()=>{ if (typeof SCENES!=='undefined' && SCENES.playing) SCENES.stop(true); document.getElementById('nc2card')?.remove(); }")
            await pg.wait_for_timeout(300)
            await pg.evaluate("()=>{const S=window.__dbg.save(); " + CLEAN + "; IMM.tick(S);}")
            await pg.wait_for_timeout(500)
            chip = await pg.query_selector("#nc2story")
            ok(chip is not None, f"[{tag}] story chip at Riverwood Folly")
            if chip:
                txt = await chip.inner_text()
                ok(("Obejrzyj" in txt) if lang == "pl" else ("dead fire" in txt), f"[{tag}] chip text: {txt!r}")
                bb = await chip.bounding_box(); ok(bb and bb["height"] >= 44, f"[{tag}] chip is thumb-sized")
                await chip.click(); await pg.wait_for_timeout(500)
            ok(await pg.query_selector("#dlg2") is not None, f"[{tag}] the talk opens")
            opts = await pg.evaluate("[...document.querySelectorAll('#dlg2 .dlg2-o')].map(b=>b.innerText)")
            ok(len(opts) >= 3, f"[{tag}] topic list ({len(opts)})")
            ok(any(("Alchemia" in o) if lang == "pl" else ("Alchemy" in o) for o in opts), f"[{tag}] a skill check option with its chance")
            await pg.screenshot(path=f"{SHOTS}ncact1_talk_{tag}.png")
            for want in ["Who are you", "What doors", "Show me"] if lang == "en" else ["Kim jesteś", "Jakie drzwi", "Pokaż mi"]:
                btn = await pg.query_selector(f"#dlg2 .dlg2-o:has-text('{want}')")
                ok(btn is not None, f"[{tag}] option {want!r}")
                if btn: await btn.click(); await pg.wait_for_timeout(350)
            leave = await pg.query_selector("#dlg2 .dlg2-o.end")
            if leave: await leave.click(); await pg.wait_for_timeout(500)
            ok(await pg.query_selector("#dlg2") is None, f"[{tag}] the talk closed")
            stg = await pg.evaluate("window.__dbg.save().quests.nc_act1.stage")
            ok(stg == 1, f"[{tag}] the story moved on to The First Gate (stage {stg})")
            await ctx.close()
        await b.close()
        bad = [e for e in errs if "ResizeObserver" not in e]
        ok(not bad, "no page errors" + (": " + "; ".join(bad[:3]) if bad else ""))
    print("RESULT " + ("OK" if not fails else f"{len(fails)} FAILED"))
    sys.exit(1 if fails else 0)

asyncio.run(main())
