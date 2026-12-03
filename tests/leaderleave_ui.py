"""[party2] The party leader leaves a dungeon: everyone leaves (dundropout.js leaderLeft, coop.js out). Three phones in one
browser (?net=bc&released&nosamples): Alfa leads, Beta and Cora follow her into Bleak Falls Barrow. Cora walks out first:
she leaves alone, Alfa and Beta stay inside. Then Alfa taps "Lead the party out": Beta's dungeon screen closes and she sees
"Alfa (the party leader) left Bleak Falls Barrow, so the whole party left with them."; the loot vote opens for both.
Usage: python3 leaderleave_ui.py PORT [OUTDIR]  ->  RESULT OK."""
import asyncio, os, re, sys
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8950"
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.environ.get("TEMP", "/tmp"), "rotn_leaderleave")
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
            await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&released&nosamples&notut&p=ll{name}"); await pg.wait_for_timeout(1800)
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
        await clean(A)
        ok(await until(A, "() => /Lead the party out/.test(document.querySelector('#dun [data-act=dleave]')?.textContent || '')", 40), "the leader's button says Lead the party out")
        await clean(C)
        ok((await C.locator("#dun [data-act=dleave]").text_content()).strip() == "Leave", "a member's button just says Leave")
        await A.screenshot(path=os.path.join(OUT, "leaderleave_inside_A.png"))
        # Cora walks out alone
        await C.click("#dun [data-act=dleave]")
        ok(await until(A, f"() => (window.__dbg.coopRuns() || []).some(r => r.id === '{rid}' && r.members.find(m => m.id === '{ids[2]}')?.left)", 60), "Cora is out of the run")
        await A.wait_for_timeout(1500)
        ok(await A.evaluate(f"() => window.__dbg.save().dungeon?.run === '{rid}'") and await B.evaluate(f"() => window.__dbg.save().dungeon?.run === '{rid}' && !!document.querySelector('#dun')"), "Alfa and Beta are still inside after Cora left alone")
        ok(await B.locator("#ddnote").count() == 0, "no 'run is over' notice when a member leaves")
        # Alfa leads the party out
        await clean(A); await A.click("#dun [data-act=dleave]")
        ok(await until(A, "() => !window.__dbg.save().dungeon && !document.querySelector('#dun')", 40), "Alfa is outside")
        ok(await until(B, "() => !!document.querySelector('#ddnote .ddrop.leader')", 120), "Beta sees who led them out")
        txt = await B.locator("#ddnote").inner_text()
        txt = await B.locator("#ddnote .ddrop-line").text_content()
        ok(re.search(r"^Alfa \(the party leader\) left .+, so the whole party left with them\.$", txt.strip()), "notice: " + txt)
        ok(await B.evaluate(f"() => !window.__dbg.save().dungeon && !document.querySelector('#dun') && window.__dbg.save().lastRun === '{rid}'"), "Beta is outside, no stale room screen, the loot vote reaches her")
        ok(await A.evaluate(f"() => !!(window.__dbg.coopRuns() || []).find(r => r.id === '{rid}')?.vote?.members?.includes('{ids[1]}')"), "the loot vote is open for the party")
        await B.screenshot(path=os.path.join(OUT, "leaderleave_notice_B.png"))
        await B.click("#ddnote button:has-text('OK')")
        ok(await until(B, "() => !!document.querySelector('#modal .lv-list')", 60), "Beta gets the party loot vote")
        await B.screenshot(path=os.path.join(OUT, "leaderleave_vote_B.png"))
        ok(await C.locator("#ddnote").count() == 0, "Cora, who left before, gets no notice")
        bad = [e for e in errs if "favicon" not in e]
        ok(not bad, "no page errors: " + "; ".join(bad[:3]))
        await b.close()
        print("RESULT OK")

asyncio.run(main())
