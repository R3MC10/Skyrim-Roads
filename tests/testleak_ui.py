"""No test content reaches players (branch claude/testleak). The page is loaded exactly as players get it (?nosamples:
the test server leaves out testsamples.js), the campaign on as released. A brand-new hero (phone 412x915) starts, then
walks the places where the sample companions used to wait (Riverwood, Falkreath, Whiterun) and travels a bit.
Checks: no visible 'Sample' / 'Próbka' / '(sample)' / 'demo' / 'test' text, no "Talk to Sample…" button stuck on top,
the sample companions, trinkets and demo scene don't exist, and a second load WITH the samples still has them (for tests).
Usage: python3 testleak_ui.py PORT   (node serve.js PORT first). Screenshots go to SHOTS (default /tmp/testleak)."""
import asyncio, os, sys
from playwright.async_api import async_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else "8932"
OUT = os.environ.get("SHOTS", "/tmp/testleak"); os.makedirs(OUT, exist_ok=True)
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)
SCAN = r"""(()=>{const out=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){
  const t=n.nodeValue.trim(); if(!t) continue; const e=n.parentElement; if(!e) continue; const c=getComputedStyle(e);
  if(c.display==='none'||c.visibility==='hidden') continue; const r=e.getBoundingClientRect(); if(r.width<1||r.height<1) continue;
  if(/\bsamples?\b|próbk|\(sample\)|\bdemo\b|\btest\b|próba odtw/i.test(t)) out.push((e.id||e.className||e.tagName)+': '+t.slice(0,90))} return out})()"""
GONE = """(()=>({comps: COMPDATA.LIST.filter(c=>/^nc_(veteran|bard|rival)$/.test(c.id)).length,
  trinkets: Object.keys(D.ITEMS).filter(k=>/^tk_s_/.test(k)).length, demo: !!SCENES.get('nc_demo'),
  names: COMPDATA.LIST.filter(c=>/sample/i.test(c.name&&c.name.en||'')).length}))()"""
GO = """(p)=>{const S=window.__dbg.save(); if(S.intro) S.intro.done=1; S.location=p; [S.x,S.y]=WORLD.places[p]; S.trip=null; S.dungeon=null;
  try{window.__ui.closeMenu()}catch(e){} return COMPANIONS.meetable(S).map(c=>c.id)}"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        try:
            ctx = await b.new_context(viewport={"width": 412, "height": 915}, has_touch=True)
            pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
            await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&nosamples&released&p=tleak"); await pg.wait_for_timeout(3000)
            await pg.click(".press"); await pg.wait_for_timeout(600); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(3000)
            if await pg.query_selector("#ixcold .sc-skip"): await pg.click("#ixcold .sc-skip")
            await pg.wait_for_selector("[data-preset]", timeout=20000); await pg.click("[data-preset]"); await pg.wait_for_timeout(800)
            nm = await pg.query_selector("#nm")
            if nm: await nm.fill("Asta")
            await pg.click("#begin"); await pg.wait_for_timeout(3000)
            ok(await pg.evaluate("CAMPAIGN2.on(window.__dbg.save())"), "the campaign is on, as released")
            g = await pg.evaluate(GONE)
            ok(g == {"comps": 0, "trinkets": 0, "demo": False, "names": 0}, f"no sample companions, trinkets or demo scene for players: {g}")
            ok(not await pg.evaluate("[...document.scripts].some(s=>/testsamples/.test(s.src))"), "testsamples.js is not on the players' page")
            leaks = await pg.evaluate(SCAN); ok(not leaks, f"start: no test text on screen {leaks[:3]}")
            for place in ["Riverwood", "Falkreath", "Whiterun", "Riverwood"]:
                m = await pg.evaluate(GO, place); await pg.wait_for_timeout(3500)
                ok(not [x for x in m if x in ("nc_veteran", "nc_bard", "nc_rival")], f"{place}: no sample companion waits here ({m})")
                chip = await pg.evaluate("(document.getElementById('nc2meet')||{}).innerText||''")
                ok("sample" not in chip.lower() and "próbka" not in chip.lower(), f"{place}: no 'Talk to Sample…' button on top ({chip!r})")
                leaks = await pg.evaluate(SCAN); ok(not leaks, f"{place}: no test text on screen {leaks[:3]}")
                await pg.screenshot(path=f"{OUT}/{place.lower()}.png")
            # a short trip on the road, then look again
            await pg.evaluate("()=>{try{const S=window.__dbg.save(); G.startTravel && G.startTravel(S,'Whiterun')}catch(e){}}")
            for _ in range(6):
                await pg.wait_for_timeout(2500)
                m = await pg.query_selector("#modal [data-act=close]")
                if m: await m.click()
            leaks = await pg.evaluate(SCAN); ok(not leaks, f"road: no test text on screen {leaks[:3]}")
            ok(not errs, f"no page errors {errs[:2]}")
            await ctx.close()
            # the tests' own page still has the fixtures
            ctx = await b.new_context(viewport={"width": 412, "height": 915}); pg = await ctx.new_page()
            await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&released&p=tleak2"); await pg.wait_for_timeout(3000)
            g = await pg.evaluate(GONE)
            ok(g["comps"] == 3 and g["trinkets"] >= 12 and g["demo"], f"the test server still gives tests their samples: {g}")
            await ctx.close()
        finally:
            await b.close()
    print("testleak_ui " + ("ok" if not fails else f"FAILED ({len(fails)})"))
    sys.exit(1 if fails else 0)
asyncio.run(main())
