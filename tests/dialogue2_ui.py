"""New-campaign companions + dialogue2 (hidden switch) on a phone (412x915, English and Polish) and a PC (1280x800):
switch off -> nothing; switch on (?nc2=1) -> "Talk to ..." chip in Whiterun when the story flag is set, tap it -> the
close-up talk (portrait, topic list, thumb-sized options), ask "Who are you?", recruit; the rival's duel check rolls the
dice and writes the roll; a bribe talk gets the companion's interjection and their own option; the back button leaves
the talk; no page errors.   python3 dialogue2_ui.py PORT   (node serve.js PORT first)"""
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
        for tag, vp, lang in [("phone", {"width": 412, "height": 915}, "en"), ("phonepl", {"width": 412, "height": 915}, "pl"), ("pc", {"width": 1280, "height": 800}, "en")]:
            ctx = await b.new_context(viewport=vp, device_scale_factor=2 if tag.startswith("phone") else 1)
            if lang == "pl": await ctx.add_init_script("localStorage.setItem('rotn_prefs', JSON.stringify({ lang: 'pl' }))")
            pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
            # 1. switch off: nothing of it shows
            if tag == "phone":
                await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&notut&p=d2off"); await pg.wait_for_timeout(1500)
                off = await pg.evaluate("""()=>({on: CAMPAIGN2.on(), d: DIALOGUE2.open({name:'x'}, 'nc_bard_meet')})""")
                ok(off["on"] is False and off["d"] == "", f"[{tag}] switch off by default: no talks")
            await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&notut&nc2=1&p=d2{tag}"); await pg.wait_for_timeout(1800)
            await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", "Rena"); await pg.click("#begin"); await pg.wait_for_timeout(1200)
            await pg.evaluate("""()=>{const S=window.__dbg.save(); S.level=15; S.gold=3000; S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; S.trip=null; S.dungeon=null;
              S.follower=null; S.nc2f={nc_sample_quest:1}; document.querySelectorAll('.toast,.pbanner,#banner,#modal,#tkadd').forEach(e=>e.remove()); COMPANIONS.curS=S; COMPANIONS.uiTick(S);}""")
            await pg.wait_for_timeout(300)
            chip = await pg.query_selector("#nc2meet")
            ok(chip is not None, f"[{tag}] 'Talk to' chip in Whiterun")
            if chip:
                txt = await chip.inner_text()
                ok(("Porozmawiaj" in txt) if lang == "pl" else ("Talk to" in txt), f"[{tag}] chip text in the right language: {txt!r}")
                await chip.click(); await pg.wait_for_timeout(400)
            ok(await pg.query_selector("#dlg2 .dlg2-npc :is(svg,img,canvas)") is not None, f"[{tag}] the talk opens with a portrait")
            opts = await pg.evaluate("[...document.querySelectorAll('#dlg2 .dlg2-o')].map(b=>({t:b.innerText,h:b.getBoundingClientRect().height}))")
            ok(len(opts) >= 3, f"[{tag}] topic list ({len(opts)} options)")
            ok(all(o["h"] >= 44 for o in opts), f"[{tag}] options are thumb-sized")
            if lang == "pl": ok(any("Kim jesteś" in o["t"] for o in opts), f"[{tag}] options in Polish")
            await pg.screenshot(path=f"{SHOTS}dlg2_meet_{tag}.png")
            await pg.click("#dlg2 .dlg2-o >> nth=0"); await pg.wait_for_timeout(300)
            n = await pg.evaluate("document.querySelectorAll('#dlg2 .dl').length")
            ok(n >= 3, f"[{tag}] the history grows ({n} lines)")
            join = await pg.query_selector("#dlg2 .dlg2-o:has-text('Come with me'), #dlg2 .dlg2-o:has-text('Chodź ze mną')")
            ok(join is not None, f"[{tag}] join option")
            if join:
                await join.click(); await pg.wait_for_timeout(300)
                end = await pg.query_selector("#dlg2 .dlg2-o.end")
                if end: await end.click(); await pg.wait_for_timeout(200)
            fol = await pg.evaluate("window.__dbg.save().follower?.id")
            ok(fol == "nc_veteran", f"[{tag}] the veteran joined ({fol})")
            ok(await pg.query_selector("#dlg2") is None, f"[{tag}] the talk closed")
            # 2. interjection in a bribe talk
            await pg.evaluate("""()=>{DIALOGUE2.register('t_bribe',{who:{name:'Guard'},tags:['bribe'],start:'a',nodes:{a:{say:'Pay up.',opts:[{text:'Fine.',do:[{gold:-10}],end:true}]}}}); DIALOGUE2.open(window.__dbg.save(),'t_bribe');}""")
            await pg.wait_for_timeout(300)
            ok(await pg.query_selector("#dlg2 .dl-comp") is not None, f"[{tag}] the companion interjects")
            ok(await pg.query_selector("#dlg2 .dlg2-o.c") is not None, f"[{tag}] ...with their own option")
            await pg.screenshot(path=f"{SHOTS}dlg2_interject_{tag}.png")
            ok(await pg.evaluate("window.__ui.back()"), f"[{tag}] back button leaves the talk")
            ok(await pg.query_selector("#dlg2") is None, f"[{tag}] closed by back")
            # 3. rival duel check: the dice roll
            await pg.evaluate("""()=>{const S=window.__dbg.save(); TOWNS.dismiss(S); S.location='Falkreath'; [S.x,S.y]=WORLD.places.Falkreath; DIALOGUE2.open(S,'nc_rival_meet');}""")
            await pg.wait_for_timeout(300)
            chk = await pg.query_selector("#dlg2 .dlg2-o:has(.chk)")
            ok(chk is not None, f"[{tag}] duel option shows its chance")
            if chk:
                await chk.click(); await pg.wait_for_timeout(150)
                dice = await pg.query_selector("#dlg2 .dlg2-dice")
                ok(dice is not None, f"[{tag}] the dice roll")
                try: await pg.wait_for_selector("#dlg2 .dl-roll", timeout=5000)
                except Exception: pass
                roll = await pg.evaluate("(document.querySelector('#dlg2 .dl-roll')||{}).innerText||''")
                ok("/" in roll, f"[{tag}] the roll is written: {roll!r}")
                await pg.screenshot(path=f"{SHOTS}dlg2_roll_{tag}.png")
            await pg.evaluate("DIALOGUE2.close()")
            await ctx.close()
        ok(not errs, "no page errors" + (": " + "; ".join(errs[:3]) if errs else ""))
        await b.close()
    print("RESULT", "OK" if not fails else f"{len(fails)} FAILED")
    sys.exit(1 if fails else 0)

asyncio.run(main())
