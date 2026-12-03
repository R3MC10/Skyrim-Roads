"""The World tab never comes up as an empty black map (branch claude/blackmap).
Owner's phone, 3 Dec 2026: the map frame was empty and black, the hero bar empty (no level, name, date, gold) and the
first-person road band missing. That is what the screen looks like when the once-a-second update (ui.js tick) stops
early: it draws the hero bar and the road band, and on start-up the map's drawing loop only began after the first update.
One error from any system on one hero's save was enough.
This test makes a hero (Polish, campaign on as released, page as players get it: ?nosamples), puts them on the road,
closes and reopens the game, and checks on phone sizes 412x915 and 360x640:
  - normal: no page errors; the map canvas has drawn pixels; the hero bar has the name and level; the road band draws
  - broken: the same with parts of the update made to throw on purpose (survival, immersion, caravans): the map, the hero
    bar and the road band still show, and the error is logged ("[tick] … failed")
Usage: python3 blackmap_ui.py PORT   (node serve.js PORT first; to test the app's bundled build: node serve.js PORT ../www
after node scripts/build.mjs). Screenshots go to SHOTS (default /tmp/blackmap)."""
import asyncio, os, sys
from playwright.async_api import async_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
OUT = os.environ.get("SHOTS", "/tmp/blackmap"); os.makedirs(OUT, exist_ok=True)
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)

TRIP = """() => { const S = window.__dbg.save(); if (!S) return 'no save';
  if (S.intro) S.intro.done = true; S.location = null; [S.x, S.y] = WORLD.places.Whiterun;
  const err = G.startTrip(S, 'Riverwood', WORLD.places.Riverwood.slice(0, 2)); if (err) return err;
  S.trip.lastTick = G.now(); Store.save(S); return ''; }"""
BREAK = """() => { const boom = () => { throw new Error('blackmap test: broken on purpose'); };
  SURV.tick = boom; IMM.tick = boom; CARAVANS.tick = boom; return true; }"""
LOOK = """() => {
  const lit = (c) => { if (!c || !c.width || !c.height) return 0; let n = 0;
    try { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 0; i < d.length; i += 4 * 29) if (d[i + 3] > 0 && d[i] + d[i + 1] + d[i + 2] > 60) n++; } catch (e) { return -1; }
    return n; };
  const m = document.getElementById('map'), b = document.getElementById('fpt');
  const fc = b && [...b.querySelectorAll('.fpt-view canvas')].find((c) => getComputedStyle(c).visibility !== 'hidden');
  const r = m && m.getBoundingClientRect();
  return { map: lit(m), mapBox: r ? [r.width | 0, r.height | 0] : null, name: (document.getElementById('nm') || {}).textContent || '',
    lvl: ((document.getElementById('lvlb') || {}).textContent || '').trim(), fpt: !!b && getComputedStyle(b).display !== 'none' && !b.classList.contains('shut'),
    fptLit: lit(fc), status: (window.__dbg.save() || {}).trip ? window.__dbg.save().trip.status : null };
}"""

async def case(b, w, h, broken):
    tag = f"{w}x{h} {'broken' if broken else 'normal'}"
    ctx = await b.new_context(viewport={"width": w, "height": h}, has_touch=True, locale="pl-PL")
    await ctx.add_init_script("if(!localStorage.getItem('rotn_prefs'))localStorage.setItem('rotn_prefs',JSON.stringify({lang:'pl'}));try{localStorage.removeItem('rotn_roadview')}catch(e){}")
    pg = await ctx.new_page(); errs, logs = [], []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.on("console", lambda m: logs.append(m.text[:200]) if m.type == "error" else None)
    url = f"http://localhost:{PORT}/index.html?notut&released&nosamples&p=bm{w}{int(broken)}"
    await pg.goto(url); await pg.wait_for_timeout(2500)
    await pg.click(".press"); await pg.wait_for_timeout(500); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(800)
    for _ in range(15):
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save())"): break
        try:
            if await pg.query_selector("#nm"): await pg.fill("#nm", "Mapka")
            bt = await pg.query_selector("#begin")
            if bt: await bt.click(timeout=1500)
        except Exception: pass
        await pg.wait_for_timeout(600)
    err = await pg.evaluate(TRIP); ok(not err, f"[{tag}] on the road ({err!r})")
    await pg.wait_for_timeout(1500)
    # close and reopen the game, then continue the hero (as on the owner's phone in the morning)
    await pg.goto(url); await pg.wait_for_timeout(2500)
    if broken: await pg.evaluate(BREAK)
    await pg.click(".press"); await pg.wait_for_timeout(600)
    await pg.click(".mi[data-t=continue]"); await pg.wait_for_timeout(4000)
    for _ in range(8):   # tap away cards and story scenes over the map
        sk = await pg.query_selector(".sc-skip, [data-sc=skip], #modal [data-act=close], #modal .btn.pri")
        if not sk: break
        try: await sk.click(timeout=1500)
        except Exception: await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
        await pg.wait_for_timeout(700)
    await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
    await pg.wait_for_timeout(2500)
    z = await pg.evaluate(LOOK)
    await pg.screenshot(path=f"{OUT}/{tag.replace(' ', '_')}.png")
    ok(z["map"] > 300, f"[{tag}] the map is drawn, not an empty black frame ({z['map']} lit samples, box {z['mapBox']})")
    ok(z["name"] == "Mapka" and z["lvl"] != "", f"[{tag}] the hero bar shows the name and level ({z['name']!r}, {z['lvl']!r})")
    ok(z["status"] == "travel" and z["fpt"] and z["fptLit"] > 50, f"[{tag}] the first-person road band shows and draws ({z})")
    if broken:
        ok(not errs, f"[{tag}] the broken parts don't escape as page errors {errs[:2]}")
        ok(any("[tick]" in l and "failed" in l for l in logs), f"[{tag}] the failure is logged for the bug report ({[l for l in logs if '[tick]' in l][:2]})")
    else:
        ok(not errs, f"[{tag}] no page errors {errs[:3]}")
        ok(not any("[tick]" in l for l in logs), f"[{tag}] nothing in the update failed {[l for l in logs if '[tick]' in l][:2]}")
    await ctx.close()

async def main():
    async with async_playwright() as p:
        args = ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
        b = await p.chromium.launch(args=args)
        try:
            for (w, h) in [(412, 915), (360, 640)]:
                for broken in (False, True):
                    await case(b, w, h, broken)
        finally:
            await b.close()
    print("blackmap_ui " + ("ok" if not fails else f"FAILED ({len(fails)})"))
    sys.exit(1 if fails else 0)

asyncio.run(main())
