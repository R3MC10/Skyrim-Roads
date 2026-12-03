"""The travel band (fptravel.js + diorama.js) shows and moves during a trip, on the released build.
Cases: a brand-new hero made after the release (campaign on, real defaults: feature locks, town scenes) and a
veteran (high level, riding); each at phone 412x915 and PC 1280x800; with the classic road view and the painted
diorama (?assets&diorama). Asserts: #fpt sits in #mapwrap, its view band is on screen and not folded, nothing covers
it, the picture changes between two looks a second apart, and no page errors.
Env: QUICK=1 phone only, DIOONLY=1 just the diorama case. ?released = the live campaign on the test server.
Usage: python3 travelview_ui.py PORT [OUTDIR]   (node serve.js PORT first)"""
import asyncio, os, sys, tempfile
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(tempfile.gettempdir(), "out_travelview")
os.makedirs(OUT, exist_ok=True)
CHROME = os.environ.get("CHROME")
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m)
    if not c: fails.append(m)

TRIP = """(vet) => {
  const S = window.__dbg.save(); if (!S) return 'no save';
  if (S.intro) S.intro.done = true;
  if (vet) { S.horse = S.horse || { name: 'Shadow', breed: 'nordic' }; S.riding = true; }
  S.location = null; [S.x, S.y] = WORLD.places.Whiterun; try { G.startEvent = () => null; } catch (e) { /* frozen */ }
  const err = G.startTrip(S, 'Riverwood', WORLD.places.Riverwood.slice(0, 2)); if (err) return err;
  S.trip.lastTick = G.now(); window.__ui.refresh(); return '';
}"""
FREE = """() => { const S = window.__dbg.save(), tr = S && S.trip;   // keep the road quiet: no road event or ambush in the middle of the look
  if (tr && tr.status !== 'travel') { tr.status = 'travel'; tr.event = null; tr.encounter = null; tr.lastTick = G.now(); window.__ui.refresh(); }
  const b = document.getElementById('fpt'); if (!b) return true; const r = b.getBoundingClientRect();
  const el = document.elementFromPoint(r.left + r.width / 2, Math.min(innerHeight - 2, r.top + r.height / 2)); return !!el && b.contains(el); }"""
LOOK = """() => {
  const S = window.__dbg.save(), b = document.getElementById('fpt'), mw = document.getElementById('mapwrap');
  if (!b) return { fpt: false, status: S.trip && S.trip.status };
  const v = b.querySelector('.fpt-view'), r = v.getBoundingClientRect(), br = b.getBoundingClientRect();
  const el = document.elementFromPoint(br.left + br.width / 2, Math.min(innerHeight - 2, br.top + br.height / 2));
  const cv = [...v.querySelectorAll('canvas')].find((c) => getComputedStyle(c).visibility !== 'hidden');
  let sig = null;
  try {
    if (cv.classList.contains('dio-cv')) sig = cv.toDataURL('image/jpeg', 0.5).length;
    else { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let s = 0; for (let i = 0; i < d.length; i += 61) s = (s * 31 + d[i]) | 0; sig = s; }
  } catch (e) { sig = 'err ' + e; }
  return { fpt: true, status: S.trip && S.trip.status, inMap: b.parentNode === mw, w: r.width | 0, h: r.height | 0, top: r.top | 0,
           onScreen: r.bottom > 0 && r.top < innerHeight && r.width > 100, shut: b.classList.contains('shut'),
           shown: getComputedStyle(b).display !== 'none' && getComputedStyle(v).visibility !== 'hidden',
           free: !!el && b.contains(el), cov: el && (el.tagName + '#' + el.id + '.' + el.className + ' < ' + (el.parentNode && (el.parentNode.id || el.parentNode.className))).slice(0, 120), href: location.search, why: typeof DIORAMA !== 'undefined' && DIORAMA.why(), dmode: typeof DIORAMA !== 'undefined' && DIORAMA.mode(), sig, dio: !!v.querySelector('canvas.dio-cv') && getComputedStyle(v.querySelector('canvas.dio-cv')).visibility !== 'hidden' && getComputedStyle(v.querySelector('canvas:not(.dio-cv)')).visibility === 'hidden' };
}"""

async def clear(pg):
    """Tap away whatever sits on the band: level-up / unlock scenes, story scenes, a 'new' card; and keep the road quiet."""
    for _ in range(20):
        if await pg.evaluate(FREE): return
        sk = await pg.query_selector("[data-sc=skip], #modal [data-act=close], #modal .btn.pri, #modal button")
        try:
            if sk: await sk.click(timeout=2000)
            else: await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
        except Exception: await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
        await pg.wait_for_timeout(900)

async def case(b, w, h, vet, dio):
    tag = f"{w}x{h} {'veteran' if vet else 'new hero'} {'diorama' if dio else 'classic'}"
    ctx = await b.new_context(viewport={"width": w, "height": h}, has_touch=w < 500)
    await ctx.add_init_script("try{localStorage.removeItem('rotn_roadview')}catch(e){}")
    pg = await ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    q = "?notut&released&locscene" + ("" if vet else "&flk") + ("&assets&diorama" if dio else "")   # the test server opens what a veteran has; ?flk = a new hero's locks
    await pg.goto(f"http://localhost:{PORT}/index.html{q}"); await pg.wait_for_timeout(2500)
    await pg.click(".press"); await pg.wait_for_timeout(500); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(800)
    for _ in range(15):
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save())"): break
        try:
            if await pg.query_selector("#nm"): await pg.fill("#nm", "Roadwalker")
            bt = await pg.query_selector("#begin")
            if bt: await bt.click(timeout=1500)
        except Exception: pass
        await pg.wait_for_timeout(600)
    ok(await pg.evaluate("CAMPAIGN2.on()"), f"[{tag}] released build: the new campaign is on")
    await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
    err = await pg.evaluate(TRIP, vet)
    ok(not err, f"[{tag}] trip started {err!r}")
    await pg.wait_for_timeout(3000)
    if dio:   # the painted road loads three.js and its paintings first (slow on a software GPU)
        for _ in range(40):
            await clear(pg)
            if await pg.evaluate("(()=>{const c=document.querySelector('#fpt canvas.dio-cv'); return !!c && getComputedStyle(c).visibility!=='hidden' && !DIORAMA.why()})()"): break
            await pg.wait_for_timeout(1000)
    await clear(pg)
    await pg.wait_for_timeout(1500); await pg.evaluate(FREE)
    await clear(pg)
    a = await pg.evaluate(LOOK); await pg.wait_for_timeout(1300); z = await pg.evaluate(LOOK)
    await pg.screenshot(path=f"{OUT}/{tag.replace(' ', '_')}.png")
    ok(z.get("fpt") and z.get("inMap"), f"[{tag}] the travel band is in the map ({z})")
    ok(z.get("onScreen") and z.get("shown") and not z.get("shut") and z.get("h", 0) >= 60, f"[{tag}] its road view is on screen and open ({z.get('w')}x{z.get('h')} at {z.get('top')})")
    ok(z.get("free"), f"[{tag}] nothing covers it ({z.get('cov')})")
    ok(a.get("sig") != z.get("sig") and not str(z.get("sig")).startswith("err"), f"[{tag}] it moves ({a.get('sig')} -> {z.get('sig')})")
    if dio: ok(z.get("dio"), f"[{tag}] the painted diorama is drawing ({z})")
    ok(not errs, f"[{tag}] no page errors {errs[:3]}")
    await ctx.close()

async def main():
    async with async_playwright() as p:
        args = ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
        b = await (p.chromium.launch(executable_path=CHROME, args=args) if CHROME else p.chromium.launch(args=args))
        try:
            for (w, h) in ([(412, 915)] if os.environ.get("QUICK") else [(412, 915), (1280, 800)]):
                for vet in (() if os.environ.get("DIOONLY") else (False, True)):
                    await case(b, w, h, vet, False)
            await case(b, 412, 915, False, True)
        finally:
            await b.close()
    print("FAILED: %d" % len(fails) if fails else "ALL OK")
    sys.exit(1 if fails else 0)

asyncio.run(main())
