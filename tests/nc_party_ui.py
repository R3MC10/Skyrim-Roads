"""New campaign in a party, two phones (hidden behind ?nc2=1): Alfa leads, Beta is in her party, both on the main story.
Alfa opens the story talk: Beta's phone shows the same talk read-only ("Your leader does the talking"). When Alfa's
talk ends the stage, Beta's story moves to the same stage (party shares the current active quest's progress).
Alfa plays a story scene: Beta's phone shows the same scene. No page errors.
Usage: python3 nc_party_ui.py PORT   (node serve.js PORT first). Screenshots go to SHOTS (default /tmp/ncparty)."""
import asyncio, os, sys
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8890"
OUT = os.environ.get("SHOTS", "/tmp/ncparty"); os.makedirs(OUT, exist_ok=True)
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)

HERE = """() => { const S = window.__dbg.save(); if (S.intro) S.intro.done = true; S.level = 8; G.setHealth(S, G.maxHealth(S));
  S.dungeon = null; S.trip = null; S.location = 'Riverwood Folly'; [S.x, S.y] = WORLD.places['Riverwood Folly'].slice(0, 2);
  if (!(S.quests||{}).nc_act1) NCSTORY.readLetter(S); window.__dbg.publish(); }"""
STAGE = "() => { const v = (window.__dbg.save().quests || {}).nc_act1; return v ? v.stage : -1; }"

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        ctx = await b.new_context(viewport={"width": 412, "height": 915}, device_scale_factor=2, has_touch=True)
        await ctx.add_init_script("localStorage.setItem('rotn_prefs', JSON.stringify({tbFast:true, tips:false}))")
        errs = []
        async def phone(tag, name):
            pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(tag + " " + str(e)))
            await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&notut&tb&nc2=1&p=ncparty{tag}"); await pg.wait_for_selector(".press", timeout=30000); await pg.wait_for_timeout(800)
            await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(600)
            for _ in range(14):
                if await pg.evaluate("!!(window.__dbg && window.__dbg.save && window.__dbg.save())"): break
                if await pg.query_selector("#nm"): await pg.fill("#nm", name)
                bg = await pg.query_selector("#begin")
                if bg:
                    try: await bg.click(timeout=2000)
                    except Exception: pass
                await pg.wait_for_timeout(500)
            await pg.evaluate("()=>{const S=window.__dbg.save(); if (typeof INTRO!=='undefined' && INTRO.active && INTRO.active(S)) INTRO.skip(S); if (S.intro) S.intro.done=true; document.querySelectorAll('#introx,#modal').forEach(e=>e.remove()); if (typeof SCENES!=='undefined' && SCENES.playing) SCENES.stop(); }")
            await pg.wait_for_timeout(500)
            return pg
        A = await phone("a", "Alfa"); B = await phone("b", "Beta")
        for pg in (A, B): await pg.evaluate(HERE)
        ok(await A.evaluate(STAGE) == 0 and await B.evaluate(STAGE) == 0, "both phones are on the story's first stage")
        ida, idb = [await pg.evaluate("window.__dbg.save().id") for pg in (A, B)]
        await A.evaluate(f"() => Store.put('parties', 'ncparty', {{ leader: '{ida}', leaderName: 'Alfa', members: [{{ id: '{ida}', name: 'Alfa' }}, {{ id: '{idb}', name: 'Beta' }}], invites: [], t: G.now() }})")
        seen = False
        for i in range(40):
            await (A if i % 2 else B).bring_to_front(); await A.wait_for_timeout(600)
            for pg in (A, B): await pg.evaluate("() => window.__dbg.publish()")
            seen = await A.evaluate("() => !!window.__dbg.party() && window.__dbg.others().some(o => o.name === 'Beta')") and await B.evaluate("() => !!window.__dbg.party() && window.__dbg.others().some(o => o.name === 'Alfa')")
            if seen: break
        ok(seen, "two phones in one party")

        # Alfa opens the story talk; Beta watches the same talk
        await A.bring_to_front()
        await A.evaluate("() => { const S = window.__dbg.save(); const h = NCSTORY.talkHere(S); if (h) NCSTORY.openTalk(S, h.dlg); }")
        await A.wait_for_timeout(800)
        ok(await A.evaluate("DIALOGUE2.isOpen()"), "Alfa: the story talk opens")
        watching = False
        for i in range(30):
            await (B if i % 2 else A).bring_to_front(); await A.wait_for_timeout(500)
            for pg in (A, B): await pg.evaluate("() => window.__dbg.publish()")
            watching = await B.evaluate("!!document.querySelector('#dlg2watch .dw-l') || (DIALOGUE2.isOpen() && !!document.querySelector('.dl-note'))")
            if watching: break
        await B.screenshot(path=f"{OUT}/beta_watch_talk.png")
        ok(watching, "Beta: the leader's talk shows read-only on her phone ('Your leader is talking' strip)")
        ok(not await B.query_selector(".dlg2-o"), "Beta has no options to pick (leader talks)")
        # Alfa talks it through
        await A.bring_to_front()
        for _ in range(40):
            if not await A.evaluate("DIALOGUE2.isOpen()"): break
            await A.evaluate("(()=>{const o=document.querySelector('.dlg2-o'); if (o) o.click();})()"); await A.wait_for_timeout(450)
        ok(not await A.evaluate("DIALOGUE2.isOpen()"), "Alfa finishes the talk")
        sa = await A.evaluate(STAGE)
        ok(sa >= 1, f"Alfa's story moved on (stage {sa})")
        moved = False
        for i in range(40):
            await (B if i % 2 else A).bring_to_front(); await A.wait_for_timeout(600)
            for pg in (A, B): await pg.evaluate("() => { window.__dbg.publish(); NCSTORY.after(window.__dbg.save()); }")
            if await B.evaluate(STAGE) >= sa: moved = True; break
        ok(moved, f"Beta's story moved to the same stage as the leader's ({await B.evaluate(STAGE)} / {sa})")
        gone = False
        for i in range(20):
            for pg in (A, B): await pg.evaluate("() => window.__dbg.publish()")
            await A.wait_for_timeout(500)
            if not await B.query_selector("#dlg2watch"): gone = True; break
        ok(gone, "Beta's read-only strip closes with the leader's talk")

        # Alfa plays a story scene; Beta sees it too
        await A.bring_to_front()
        sid = await A.evaluate("(()=>{ const id=SCENES.get && SCENES.get('nc1_gate') ? 'nc1_gate' : 'nc_demo'; SCENES.play(id, { S: window.__dbg.save(), id }); return id; })()")
        await A.wait_for_timeout(900)
        ok(await A.evaluate("!!SCENES.playing"), f"Alfa: scene {sid} plays")
        synced = False
        for i in range(30):
            await (B if i % 2 else A).bring_to_front(); await A.wait_for_timeout(500)
            for pg in (A, B): await pg.evaluate("() => window.__dbg.publish()")
            synced = await B.evaluate("!!SCENES.playing")
            if synced: break
        await B.screenshot(path=f"{OUT}/beta_watch_scene.png")
        ok(synced, "Beta: the leader's scene shows on her phone too")
        await A.evaluate("SCENES.stop()")
        ok(not errs, "no page errors" + ("" if not errs else ": " + " | ".join(errs[:4])))
        await b.close()
    print("RESULT", "OK" if not fails else f"{len(fails)} FAILED")
    sys.exit(1 if fails else 0)

asyncio.run(main())
