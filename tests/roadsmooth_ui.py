"""The road view glides every frame (road-smooth): the game saves your spot only once a second, but the painted road
view (diorama.js) must move you on smoothly between saves, never surge, slow down and stand still at each save.
1) Driven test, the game's real rhythm: DIORAMA.frame at 30 fps, the trip's saved spot updated once a second
   - with info.live (what ui.js now gives the band): every frame's step along the road is the same size;
   - without it (old callers): no frame stands still and no step is more than ~2x the usual.
   At a phone band (412 wide) and a PC band (960x310).
2) Place names never overlap (Whiterun -> Broken Fang Cave passes Fort Sungard).
3) In the game: a real trip from Whiterun, the band's live spot and bar follow the game between saves.
Usage: python3 roadsmooth_ui.py PORT [OUTDIR]"""
import asyncio, os, statistics, sys, tempfile
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(tempfile.gettempdir(), "out_roadsmooth")
os.makedirs(OUT, exist_ok=True)
CHROME = os.environ.get("CHROME")

RUN = """async ([o, d, region, w, h, live, f0, frames]) => {
  const S = window.__dbg.save(), look = HEROART.lookOf(S), A = WORLD.places[o], B = WORLD.places[d];
  const path = Terrain.route([A[0], A[1]], [B[0], B[1]]);
  let box = document.getElementById('rsbox'); if (box) box.remove();
  box = document.createElement('div'); box.id = 'rsbox'; box.className = 'fpt-view'; box.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;z-index:99999;background:#000`;
  document.body.appendChild(box);
  if (typeof DIORAMA !== 'undefined') DIORAMA.detach();
  const sky = SKY.make({ tod: 'day', weather: 'clear', season: 'autumn', north: true });
  let i = Math.floor(path.length * f0), pos = path[i], tp = pos, ti = i, t = 0, acc = 0;
  const s = [], over = [];
  for (let f = 0; f < frames; f++) {
    const mv = Terrain.moveAlong(path, ti, tp, 1 / 30, 1.2); tp = mv.pos; ti = mv.idx; acc += 1 / 30;
    if (acc >= 1 - 1e-6) { acc -= 1; pos = tp; i = ti; }   // the game saves your spot once a second
    t += 1 / 30;
    const cur = [tp, ti];
    const info = { pos, path, idx: i, look, sky, dest: d, origin: o, known: () => true, riding: true, horse: { name: 'Plotka', coat: '#9b9b97' }, id: 'me', reduce: false };
    if (live) info.live = () => ({ pos: cur[0], idx: cur[1] });
    const drew = DIORAMA.frame(box, info, 1 / 30, t, region); const dbg = DIORAMA.debug(); s.push(drew && dbg ? dbg.s : null);
    // labels: no two shown names overlap
    const R = [...box.querySelectorAll('.dio-lbl')].filter((e) => e.style.visibility !== 'hidden').map((e) => [e.textContent, e.getBoundingClientRect()]);
    for (let a = 0; a < R.length; a++) for (let b = a + 1; b < R.length; b++) { const p = R[a][1], q = R[b][1];
      if (p.left < q.right && p.right > q.left && p.top < q.bottom && p.bottom > q.top) over.push(R[a][0] + ' / ' + R[b][0]); }
    await new Promise((r) => setTimeout(r, 20));
  }
  const names = [...box.querySelectorAll('.dio-lbl')].map((e) => e.textContent + (e.style.visibility === 'hidden' ? ' (hidden)' : ''));
  const url = box.querySelector('canvas') ? box.querySelector('canvas').toDataURL('image/png') : null;
  return { s, over: [...new Set(over)], names, url };
}"""

GAME = """async () => {
  // no road events or ambushes during the probe: they'd stop the trip (random, so the check would come and go)
  try { G.startEvent = () => null; } catch (e) {}
  const rnd = Math.random; Math.random = () => 0.999;
  const S = window.__dbg.save(); S.location = 'Whiterun'; [S.x, S.y] = WORLD.places.Whiterun; S.location = null;
  G.startTrip(S, 'Riverwood', WORLD.places.Riverwood.slice(0, 2)); S.trip.lastTick = G.now();
  window.__ui.refresh();
  await new Promise((r) => setTimeout(r, 1200));
  const fill = () => { const e = document.querySelector('.fpt-fill'); return e ? parseFloat(e.style.width) : null; };
  const out = [], bars = [];
  const t0 = performance.now();
  while (performance.now() - t0 < 3500 || (out.length < 40 && performance.now() - t0 < 20000)) {   // a busy machine draws slowly: wait for enough frames
    await new Promise((r) => requestAnimationFrame(r));
    const tr = S.trip; if (!tr || tr.status !== 'travel') break;
    const sec = G.now() - tr.lastTick;
    const p = Terrain.moveAlong(tr.path, tr.idx, [S.x, S.y], Math.max(0, Math.min(2, sec)), G.speed(S) / 60).pos;
    out.push(G.pxDist([S.x, S.y], p)); bars.push(fill());
  }
  Math.random = rnd;
  const d = typeof DIORAMA !== 'undefined' ? DIORAMA.debug() : null;
  return { n: out.length, status: S.trip && S.trip.status, bars: bars.filter((b) => b != null), dio: typeof DIORAMA !== 'undefined' && DIORAMA.showing(), s: d && d.s };
}"""

def steps(s):
    s = [x for x in s if x is not None]
    st = [s[k] - s[k - 1] for k in range(1, len(s))]
    return st[30:]   # the first second settles in

async def main():
    fails = []
    def check(ok, msg):
        print(("ok   " if ok else "FAIL ") + msg)
        if not ok: fails.append(msg)
    async with async_playwright() as p:
        opts = {"args": ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]}
        if CHROME and os.path.exists(CHROME): opts["executable_path"] = CHROME
        b = await p.chromium.launch(**opts)
        ctx = await b.new_context(viewport={"width": 1000, "height": 700}); pg = await ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(f"http://localhost:{PORT}/index.html?notut&assets&diorama"); await pg.wait_for_timeout(1500)
        await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", "Ysolda"); await pg.click("#begin"); await pg.wait_for_timeout(1500)
        await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
        await pg.evaluate("localStorage.removeItem('rotn_roadview')")
        for (w, h, tag) in [(412, 150, "phone"), (960, 310, "pc")]:
            r = await pg.evaluate(RUN, ["Whiterun", "Riverwood", "tundra", w, h, True, 0.3, 150])
            st = steps(r["s"])
            if len(st) < 60: check(False, f"{tag} live: the road view drew ({len(st)} steps)"); continue
            med, mx, mn = statistics.median(st), max(st), min(st)
            check(med > 0 and mx <= med * 1.35 and mn >= med * 0.65, f"{tag} live: even steps every frame (median {med:.3f}, min {mn:.3f}, max {mx:.3f})")
            r = await pg.evaluate(RUN, ["Whiterun", "Riverwood", "tundra", w, h, False, 0.3, 150])
            st = steps(r["s"])
            med, mx, mn = statistics.median(st), max(st), min(st)
            check(mn > med * 0.3 and mx <= med * 2.2, f"{tag} without live spot: never stands still, no surge (median {med:.3f}, min {mn:.3f}, max {mx:.3f})")
        # names: Whiterun -> Broken Fang Cave, near the end (Fort Sungard beside it)
        for f0 in (0.55, 0.7, 0.8):
            r = await pg.evaluate(RUN, ["Whiterun", "Broken Fang Cave", "tundra", 412, 150, True, f0, 75])
            check(not r["over"], f"names don't overlap (from {int(f0 * 100)}% of the trip; shown: {', '.join(r['names']) or 'none'}; overlaps: {r['over']})")
            if r["url"]:
                import base64
                open(os.path.join(OUT, f"names_{int(f0 * 100)}.png"), "wb").write(base64.b64decode(r["url"].split(",")[1]))
        await pg.evaluate("document.getElementById('rsbox')?.remove(); DIORAMA.detach()")
        # the game itself
        g = await pg.evaluate(GAME)
        check(g["status"] == "travel" and g["n"] > 20, f"in the game: a real trip runs ({g['n']} frames, {g['status']})")
        bars = g["bars"]
        if len(bars) > 20:
            ups = sum(1 for k in range(1, len(bars)) if bars[k] > bars[k - 1])
            check(ups > len(bars) * 0.25, f"in the game: the progress bar fills between saves ({ups} of {len(bars)} frames moved it)")
        else: check(False, f"in the game: the band's bar showed ({len(bars)})")
        await pg.screenshot(path=os.path.join(OUT, "game.png"))
        check(not errs, f"no page errors {errs[:3]}")
        await b.close()
    print("all ok" if not fails else f"{len(fails)} FAILED")
    sys.exit(1 if fails else 0)

asyncio.run(main())
