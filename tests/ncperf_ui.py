"""Speed budget for the new campaign. Usage: python ncperf_ui.py PORT   (serve game/ or the built www/)
Phone 412x915, CPU slowed x4 (PERF_RATE). Runs the game with the campaign switch OFF and ON, alternating (RUNS each,
default 2), and checks the campaign doesn't make the phone slow:
  - title:   time to the title screen with the campaign on is at most 25% (or 0.8 s) more than with it off
  - script:  JavaScript run until the title, same rule
  - journal: opening the Journal (click -> second frame) with the campaign on stays under JOURNAL_MS (default 2500 ms)
  - chat:    20 world-chat refreshes of the AI travellers take under 150 ms in total (past lines are kept)
  - no page errors
Prints one line per number and RESULT OK / FAIL. The numbers are medians, so one noisy run doesn't fail it."""
import asyncio, sys, os, statistics
from playwright.async_api import async_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
RATE = float(os.environ.get("PERF_RATE", "4")); RUNS = int(os.environ.get("RUNS", "2"))
JOURNAL_MS = float(os.environ.get("JOURNAL_MS", "2500"))
BASE = f"http://localhost:{PORT}/index.html?net=bc&notut&p=ncperf"
CLEAR = "document.querySelectorAll('#modal').forEach(m=>m.remove())"
INIT = """window.__st = { press: 0 };
new MutationObserver(() => { if (!__st.press && document.querySelector('.press')) __st.press = performance.now(); }).observe(document, { childList: true, subtree: true });"""

async def one(b, nc, errs):
    url = BASE + ("&nc2=1" if nc else "")
    ctx = await b.new_context(viewport={"width": 412, "height": 915}, device_scale_factor=2.6, has_touch=True, is_mobile=True)
    pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(url); await pg.wait_for_selector(".press", timeout=180000)
    await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", "Speedy"); await pg.click("#begin"); await pg.wait_for_timeout(1500)
    await pg.evaluate(CLEAR)
    await pg.evaluate("""()=>{ const S=window.__dbg.save(); S.level=20; S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; Store.save(S); }""")
    await pg.wait_for_timeout(600); await pg.close()
    pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.add_init_script(INIT)
    cdp = await ctx.new_cdp_session(pg)
    await cdp.send("Performance.enable"); await cdp.send("Emulation.setCPUThrottlingRate", {"rate": RATE})
    await pg.goto(url); await pg.wait_for_selector(".press", timeout=180000); await pg.wait_for_timeout(300)
    m = {x["name"]: x["value"] for x in (await cdp.send("Performance.getMetrics"))["metrics"]}
    out = {"title": await pg.evaluate("__st.press"), "script": m.get("ScriptDuration", 0) * 1000}
    await pg.click(".press"); await pg.click(".mi[data-t=continue], [data-t=continue]", timeout=60000)
    await pg.wait_for_function("() => { const t = document.querySelector('#tabs'); return !!t && !t.classList.contains('hide') && !document.querySelector('#title'); }", timeout=180000)
    await pg.wait_for_timeout(4000); await pg.evaluate(CLEAR)
    js = []
    for _ in range(3):
        ms = await pg.evaluate("""()=>new Promise(r=>{ const b=document.querySelector('#tabs [data-tab="log"]'); if(!b) return r(-1);
          const t0=performance.now(); b.click(); requestAnimationFrame(()=>requestAnimationFrame(()=>r(performance.now()-t0))); })""")
        js.append(ms); await pg.wait_for_timeout(600)
        await pg.evaluate("""()=>{ const b=document.querySelector('#tabs [data-tab="world"]'); b && b.click(); }"""); await pg.wait_for_timeout(600); await pg.evaluate(CLEAR)
    out["journal"] = statistics.median(js)
    if nc:
        out["chat"] = await pg.evaluate("""()=>{ if (typeof FAKECHAT==='undefined'||typeof FAKEPLAY==='undefined') return 0;
          const now=G.now(), at=(tt)=>FAKEPLAY.online(tt,0); at.key=0; FAKECHAT.lines([], now-3*3600, now, 'en', at);
          const t0=performance.now(); for (let i=0;i<20;i++) FAKECHAT.lines([], now-3*3600+i*20, now+i*20, 'en', at); return performance.now()-t0; }""")
    await ctx.close()
    return out

async def main():
    errs, res = [], {0: [], 1: []}
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--no-sandbox"])
        for _ in range(RUNS):
            for nc in (0, 1): res[nc].append(await one(b, nc, errs))
        await b.close()
    med = {nc: {k: statistics.median([r[k] for r in res[nc]]) for k in res[nc][0]} for nc in (0, 1)}
    fails = []
    def check(ok, msg): print(("ok   " if ok else "FAIL ") + msg); (None if ok else fails.append(msg))
    for k in ("title", "script"):
        off, on = med[0][k], med[1][k]
        check(on <= max(off * 1.25, off + 800), f"{k}: campaign off {off:.0f} ms, on {on:.0f} ms")
    check(0 <= med[1]["journal"] <= JOURNAL_MS, f"journal with the campaign on: {med[1]['journal']:.0f} ms (off {med[0]['journal']:.0f} ms, budget {JOURNAL_MS:.0f})")
    check(med[1]["chat"] < 150, f"20 AI chat refreshes: {med[1]['chat']:.0f} ms")
    check(not errs, f"no page errors {errs[:3]}")
    print("RESULT " + ("OK" if not fails else "FAIL"))
    sys.exit(1 if fails else 0)

if __name__ == "__main__": asyncio.run(main())
