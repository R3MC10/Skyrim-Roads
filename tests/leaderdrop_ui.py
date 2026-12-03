"""[party3] A dropped leader hands over (dundropout.js handOver). Three phones in one browser (?net=bc&released&nosamples):
Alfa leads, Beta and Cora follow her into Bleak Falls Barrow. Alfa's page is closed (the app closed): Beta and Cora are
told "Alfa dropped out — ... leads the party now", the run goes on with Beta leading, both stay inside. Alfa comes back:
she's at the entrance, told Beta leads now, and rejoins the run as a member.
Usage: python3 leaderdrop_ui.py PORT [OUTDIR]  ->  RESULT OK."""
import asyncio, os, re, sys
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8950"
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.environ.get("TEMP", "/tmp"), "rotn_leaderdrop")
os.makedirs(OUT, exist_ok=True)
PLACE = "Bleak Falls Barrow"

async def main():
    async with async_playwright() as p:
        exe = os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)
        b = await p.chromium.launch(executable_path=exe, args=["--no-sandbox"]) if exe else await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 360, "height": 640}, device_scale_factor=2)
        errs = []
        def ok(c, m):
            if not c: raise AssertionError(m)
            print("ok", m)
        async def until(pg, js, n=60, ms=150):
            for _ in range(n):
                if await pg.evaluate(js): return True
                await pg.wait_for_timeout(ms)
            return False
        async def clean(pg): await pg.evaluate("() => document.querySelectorAll('#modal,.modal:not(#ddnote),#wwall').forEach(m => m.remove())")
        async def phone(name):
            pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(name + " " + str(e)))
            await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&released&nosamples&notut&p=ld{name}"); await pg.wait_for_timeout(1800)
            await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", name); await pg.click("#begin"); await pg.wait_for_timeout(1400)
            await clean(pg)
            await pg.evaluate(f"() => {{ const S = window.__dbg.save(); S.trip = null; S.location = '{PLACE}'; [S.x, S.y] = WORLD.places['{PLACE}']; S.level = 14; S.cleared = {{}}; S.discovered = [...new Set([...(S.discovered||[]), '{PLACE}'])]; if (typeof EXPLORE !== 'undefined') {{ const c = EXPLORE.CLAWS['{PLACE}']; if (c) G.give(S, c.item, 1); }} Store.save(S); }}")
            return pg
        A = await phone("Alfa"); B = await phone("Beta"); C = await phone("Cora")
        ids = [await pg.evaluate("window.__dbg.save().id") for pg in (A, B, C)]
        rid = await A.evaluate(f"""() => {{ const s = window.__dbg.save(); const r = COOP.newRun(s); let d = r.doc;
          for (const [id, name] of [['{ids[1]}','Beta'],['{ids[2]}','Cora']]) d = COOP.addMember(d, {{ id, name, level: 14 }});
          Store.put('runs', r.id, {{ ...d, pool: {{ items: [{{ item: 'potion_health', qty: 2 }}], gold: 90 }} }}); return r.id; }}""")
        for pg in (A, B, C):
            ok(await until(pg, f"() => (window.__dbg.coopRuns() || []).some(r => r.id === '{rid}' && r.members.length === 3)"), "every phone hears about the run")
        # Alfa goes in; Beta and Cora follow her
        await clean(A)   # the door card may be gated for a fresh hero (unlocks.js): press its Go in together through the same click handler
        await A.evaluate("() => { const b = document.createElement('button'); b.dataset.act = 'coopgo'; document.querySelector('#side').appendChild(b); b.click(); b.remove(); }")
        for pg, nm in ((A, "Alfa"), (B, "Beta"), (C, "Cora")):
            ok(await until(pg, f"() => window.__dbg.save().dungeon?.run === '{rid}' && !!document.querySelector('#dun')", 100), nm + " is inside with the dungeon screen open")
        ok(await until(A, f"() => {{ let n = 0; Store.watch('rbeat', (d) => n = d.filter(x => x.run === '{rid}').length); return n === 3; }}", 80), "all three phones beat")
        await A.screenshot(path=os.path.join(OUT, "leaderdrop_before_A.png"))
        # Alfa (the leader) closes the game
        await A.close()
        ok(await until(B, "() => !!document.querySelector('#ddnote .ddrop.handed')", 240, 150), "Beta is told the lead passed")
        ok(await until(C, "() => !!document.querySelector('#ddnote .ddrop.handed')", 240, 150), "Cora is told the lead passed")
        tb = (await B.locator("#ddnote .ddrop-line").text_content()).strip(); tc = (await C.locator("#ddnote .ddrop-line").text_content()).strip()
        ok(tb == "Alfa dropped out — you lead the party now.", "Beta: " + tb)
        ok(tc == "Alfa dropped out — Beta leads the party now.", "Cora: " + tc)
        ok(await C.locator("#ddnote button", has_text="OK").count() == 1, "an OK button")
        await B.screenshot(path=os.path.join(OUT, "leaderdrop_notice_B.png")); await C.screenshot(path=os.path.join(OUT, "leaderdrop_notice_C.png"))
        r = await C.evaluate(f"() => {{ const r = (window.__dbg.coopRuns() || []).find(r => r.id === '{rid}'); return r && {{ leader: r.leader, ended: !!r.ended, status: r.status }}; }}")
        ok(r and r["leader"] == ids[1] and not r["ended"] and r["status"] == "in", "the run goes on with Beta leading: " + str(r))
        for pg, nm in ((B, "Beta"), (C, "Cora")):
            await pg.click("#ddnote button:has-text('OK')")
            ok(await pg.evaluate(f"() => window.__dbg.save().dungeon?.run === '{rid}' && !!document.querySelector('#dun') && !document.querySelector('#ddnote')"), nm + " is still inside with the dungeon screen")
        await B.wait_for_timeout(3000)
        ok(await C.evaluate(f"() => !(window.__dbg.coopRuns() || []).find(r => r.id === '{rid}')?.ended"), "the run hasn't ended a few seconds later")
        # Alfa comes back: out at the entrance as a member, can rejoin
        A = await ctx.new_page(); A.on("pageerror", lambda e: errs.append("Alfa2 " + str(e)))
        await A.goto(f"http://localhost:{PORT}/index.html?net=bc&released&nosamples&notut&p=ldAlfa"); await A.wait_for_timeout(1800)
        if await A.locator(".press").count(): await A.click(".press")
        if await A.locator(".mi[data-t=continue]").count(): await A.click(".mi[data-t=continue]")
        ok(await until(A, "() => !!document.querySelector('#ddnote .ddrop.away')", 200), "Alfa sees she dropped out")
        ta = (await A.locator("#ddnote .ddrop-line").text_content()).strip()
        ok(re.search(r"^You dropped out of .+ — Beta leads the party now\.$", ta), "Alfa: " + ta)
        ok(await A.evaluate("() => !window.__dbg.save().dungeon"), "Alfa is at the entrance")
        await A.screenshot(path=os.path.join(OUT, "leaderdrop_back_A.png"))
        await A.click("#ddnote button:has-text('Rejoin the run')")
        ok(await until(A, f"() => window.__dbg.save().dungeon?.run === '{rid}'", 100), "Alfa rejoins the run")
        ok(await until(B, f"() => {{ const r = (window.__dbg.coopRuns() || []).find(r => r.id === '{rid}'); return r && r.leader === '{ids[1]}' && !r.members.find(m => m.id === '{ids[0]}').left; }}", 60), "Alfa is back in as a member; Beta still leads")
        bad = [e for e in errs if "favicon" not in e]
        ok(not bad, "no page errors: " + "; ".join(bad[:3]))
        await b.close()
        print("RESULT OK")

asyncio.run(main())
