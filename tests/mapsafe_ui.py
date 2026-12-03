"""Map safe on Android (mapcheck): the World map is sharp when zoomed in AND never black on a weak Android phone.
Runs on the BUILT phone web bundle, the way CI makes it:
    node scripts/build.mjs && node scripts/phoneimg.mjs www
    node tests/serve.js 8970 www &
    python3 tests/mapsafe_ui.py 8970
Phone profiles (Android WebView user agent, touch, Polish, ?released&nosamples, CPU slowed 4x, a small JS heap and a small
GPU memory budget; one run with the GPU switched off):
    412x915 at 2.75x, 360x640 at 3.5x, 412x915 at 3.5x without GPU
For each: a new hero, game closed and reopened, Continue, then
  - the map draws (lit pixels, not an empty black frame), the hero bar's level circle and name are there
  - every zoom step 1..6: which painting / tile level is drawn, how far the tiles are stretched (device px per tile px:
    must stay <= 1.5, so no upscaling blur), the map's sharpness (mean |Laplacian|) against the base painting drawn
    straight to the same screen (the "old" blurry way), and that the crisp detail is on at the closest zoom
  - panning and zooming at the closest zoom: the map's own draw time per frame (with the CPU slowed 4x)
  - memory: every map picture the phone loaded (px, MB decoded), map tiles kept, every canvas alive and the largest
    canvas backing store; all must fit a weak phone's budget (no picture over 16 MP, no canvas over 4096 px a side
    or 16 MP, all map pictures + canvases under MEM_BUDGET MB)
  - no canvas context loss; a forced context loss and a broken tile layer / detail layer still give a drawn map, and the
    failure is listed in Diagnostics
Screenshots go to SHOTS (default /tmp/mapsafe); nothing is written into the repo."""
import asyncio, os, sys, json
from playwright.async_api import async_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else "8970"
OUT = os.environ.get("SHOTS", "/tmp/mapsafe"); os.makedirs(OUT, exist_ok=True)
QUICK = os.environ.get("QUICK") == "1"
UA = "Mozilla/5.0 (Linux; Android 14; SM-A145F Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.135 Mobile Safari/537.36"
MEM_BUDGET = 192          # MB: map pictures decoded + every live canvas (a weak 3 GB phone's WebView copes with ~256)
MAX_IMG_MP, MAX_CAN_SIDE, MAX_CAN_MP = 16, 4096, 16
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)

# every canvas the game makes is remembered (weakly), so the test can add up their backing stores
TRACK = """(() => {
  const list = window.__cans = [];
  const ce = Document.prototype.createElement;
  Document.prototype.createElement = function (t, ...a) { const el = ce.call(this, t, ...a); if (String(t).toLowerCase() === 'canvas') list.push(new WeakRef(el)); return el; };
  if (window.OffscreenCanvas) { const O = window.OffscreenCanvas; window.OffscreenCanvas = function (w, h) { const c = new O(w, h); list.push(new WeakRef(c)); return c; }; window.OffscreenCanvas.prototype = O.prototype; }
  window.__lostN = 0; document.addEventListener('contextlost', () => window.__lostN++, true);
  if (!localStorage.getItem('rotn_prefs')) localStorage.setItem('rotn_prefs', JSON.stringify({ lang: 'pl' }));
  try { localStorage.removeItem('rotn_roadview'); } catch (e) {}
})();"""
LOOK = """() => {
  const m = document.getElementById('map'); let lit = 0, n = 0;
  try { const d = m.getContext('2d').getImageData(0, 0, m.width, m.height).data;
    for (let i = 0; i < d.length; i += 4 * 31) { n++; if (d[i + 3] > 0 && d[i] + d[i + 1] + d[i + 2] > 60) lit++; } } catch (e) { lit = -1; }
  const gl = document.getElementById('mapgl2');
  return { lit, n, px: [m.width, m.height], gl: !!(gl && gl.style.display !== 'none' && WorldMap.stats().gl),
    lvl: ((document.getElementById('lvlb') || {}).textContent || '').trim(), name: (document.getElementById('nm') || {}).textContent || '',
    failed: Object.keys(DIAG.failed()), lost: window.__lostN };
}"""
# sharpness of what the player sees: GPU frames put the ground on #mapgl2, so the screenshot is measured (Python side)
MEM = """() => {
  if (window.gc) { window.gc(); window.gc(); }
  const live = []; for (const r of window.__cans) { const c = r.deref(); if (c && c.width && c.height) live.push(c); }
  for (const c of document.querySelectorAll('canvas')) if (!live.includes(c)) live.push(c);
  const cans = live.map((c) => ({ id: c.id || c.className || '', w: c.width, h: c.height })).sort((a, b) => b.w * b.h - a.w * a.h);
  const canMB = cans.reduce((s, c) => s + c.w * c.h * 4, 0) / 1048576;
  const res = performance.getEntriesByType('resource').map((e) => e.name.split('/').pop().split('?')[0]).filter((f) => /^(map-|mapt-|sol-map|nc\\d+-mask-map)/.test(f));
  return { cans: cans.slice(0, 8), canN: cans.length, canMB, res: [...new Set(res)], tiles: MAPTILES.stats(), ink: INKMAP.stats(),
    heap: performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null };
}"""

def img_size(name):
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "www", name)
    try:
        from PIL import Image
        with Image.open(p) as im: return im.size
    except Exception: return None

async def shot_map(pg, path):
    """the map's rectangle from a page screenshot (an element screenshot waits for the ever-moving map to be 'stable')"""
    bb = await pg.evaluate("() => { const r = document.getElementById('map').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }")
    await pg.screenshot(path=path, clip=bb, animations="allow")

async def lit(pg, path):
    """share of the map's on-screen area (whatever layer drew it: the map canvas or the GPU layer under it) that is not black"""
    from PIL import Image
    import numpy as np
    await shot_map(pg, path)
    a = np.asarray(Image.open(path).convert("RGB"), dtype=np.int32).sum(axis=2)
    return float((a > 60).mean())

def sharp(png):
    """mean |Laplacian| of the map area in a screenshot (the middle band, clear of buttons)"""
    from PIL import Image
    import numpy as np
    a = np.asarray(Image.open(png).convert("L"), dtype=np.float32)
    h, w = a.shape; a = a[int(h * .2):int(h * .8), int(w * .08):int(w * .82)]
    lap = np.abs(4 * a[1:-1, 1:-1] - a[:-2, 1:-1] - a[2:, 1:-1] - a[1:-1, :-2] - a[1:-1, 2:])
    return float(lap.mean())

async def boot(b, w, h, dpr, tag):
    ctx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=dpr, is_mobile=True, has_touch=True, locale="pl-PL", user_agent=UA)
    await ctx.add_init_script(TRACK)
    pg = await ctx.new_page(); errs, logs = [], []
    pg.set_default_timeout(90000)
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.on("console", lambda m: logs.append(m.text[:200]) if m.type == "error" else None)
    cdp = await ctx.new_cdp_session(pg)
    url = f"http://localhost:{PORT}/index.html?notut&released&nosamples&assets&p=ms{w}{int(dpr*100)}{tag[-2:]}"
    await pg.goto(url); await pg.wait_for_timeout(3000)
    await pg.click(".press"); await pg.wait_for_timeout(500); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(800)
    for _ in range(15):
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save())"): break
        try:
            if await pg.query_selector("#nm"): await pg.fill("#nm", "Mapka")
            bt = await pg.query_selector("#begin")
            if bt: await bt.click(timeout=1500)
        except Exception: pass
        await pg.wait_for_timeout(600)
    await pg.evaluate("() => { const S = window.__dbg.save(); if (S.intro) S.intro.done = true; Store.save(S); }")
    await pg.wait_for_timeout(1200)
    await cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})   # a mid/low Android phone
    await pg.goto(url); await pg.wait_for_timeout(4000)
    await pg.click(".press"); await pg.wait_for_timeout(800)
    await pg.click(".mi[data-t=continue]"); await pg.wait_for_timeout(5000)
    for _ in range(8):
        sk = await pg.query_selector(".sc-skip, [data-sc=skip], #modal [data-act=close], #modal .btn.pri")
        if not sk: break
        try: await sk.click(timeout=1500)
        except Exception: await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
        await pg.wait_for_timeout(700)
    await pg.evaluate("""() => { document.querySelectorAll('#modal, .intro, .sc-over').forEach(m => m.remove());
      const st = document.createElement('style'); st.textContent = '.pban,#toast{display:none!important}'; document.head.appendChild(st);
      const S = window.__dbg.save(); S.discovered = Object.keys(WORLD.places); }""")
    await pg.wait_for_timeout(3000)
    return ctx, pg, cdp, errs, logs

async def settle(pg, z, center=None, ms=1500):
    await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
    await pg.evaluate(f"(c) => {{ const S = window.__dbg.save(); window.__dbg.setView({z}, c || [S.x, S.y]); }}", center)
    await pg.wait_for_timeout(ms)
    for _ in range(80):
        if not await pg.evaluate("() => INKMAP.pending() || MAPTILES.pending() || !MAPTILES.settled()"): break
        await pg.wait_for_timeout(250)
    await pg.wait_for_timeout(700)
    return await pg.evaluate("() => { const s = WorldMap.stats(); return { tileLevel: s.tileLevel, tiles: s.tiles, over: s.tileOver, detail: s.detail, grain: s.grain, dpr: s.dpr, gl: s.gl, ps: s.paintScale }; }")

async def run(b, w, h, dpr, tag):
    print(f"\n== {tag}: {w}x{h} at {dpr}x", flush=True)
    ctx, pg, cdp, errs, logs = await boot(b, w, h, dpr, tag)
    z = await pg.evaluate(LOOK)
    await pg.screenshot(path=f"{OUT}/{tag}_start.png"); L = await lit(pg, f"{OUT}/{tag}_start_map.png")
    ok(L > 0.6, f"[{tag}] the map is drawn, not black ({L * 100:.0f}% lit, canvas {z['px']} px, GPU layer {z['gl']})")
    ok(z["lvl"] != "" and z["name"] == "Mapka", f"[{tag}] hero bar: level circle {z['lvl']!r}, name {z['name']!r}")
    ok(not z["failed"], f"[{tag}] nothing failed at start-up {z['failed']}")
    # ---- every zoom step: tile level, stretch, sharpness against the base painting drawn straight
    peak = {"canMB": 0}
    zooms = [1, 2, 6] if QUICK else [1, 1.5, 2, 3, 4, 5, 6]
    worst = 0
    for zz in zooms:
        st = await settle(pg, zz)
        shot = f"{OUT}/{tag}_z{zz}.png"; await shot_map(pg, shot); e = sharp(shot)
        # the same view with the base painting only (2000 px, the way it looked before the tiles): what blur would look like
        await pg.evaluate("() => { window.__mtd0 = MAPTILES.draw; MAPTILES.draw = () => 1; WorldMap.detail(false); }")
        await pg.wait_for_timeout(900)
        shot0 = f"{OUT}/{tag}_z{zz}_base.png"; await shot_map(pg, shot0); e0 = sharp(shot0)
        await pg.evaluate("() => { MAPTILES.draw = window.__mtd0; WorldMap.detail(true); }")
        stretch = (st["over"] or 0)   # device px per top-level tile px... per drawn level below
        lvl = st["tileLevel"] or 0
        lw = [2000, 4000, 8000][lvl]
        devW = None
        m = await pg.evaluate("() => { const t = window.__dbg.view().transform; return t ? t.k * 1000 : 0; }")
        devPerPx = m * dpr / lw if m else 0
        worst = max(worst, devPerPx)
        mem = await pg.evaluate(MEM); peak["canMB"] = max(peak["canMB"], mem["canMB"])
        print(f"   zoom {zz}: tile level {lvl} ({lw} px), {st['tiles']} tiles in view, {devPerPx:.2f} device px per tile px, detail {st['detail']}, grain {st['grain']}, "
              f"GPU {st['gl']}; sharpness {e:.2f} vs base-only {e0:.2f} (x{e / max(e0, 1e-6):.2f}); canvases {mem['canMB']:.1f} MB, tiles kept {mem['tiles']['cached']}, ink tiles {mem['ink']['tiles']}", flush=True)
        ok(devPerPx <= 1.55, f"[{tag}] zoom {zz}: tiles never stretched past 1.5x ({devPerPx:.2f})")
        # the tiles are a careful 4x upscale of the 2000 px painting, so where the ink detail is off they match it (no worse);
        # where the detail is on, the map must be clearly crisper than the stretched painting
        if (st["detail"] or 0) >= 0.5: ok(e >= e0 * 1.05, f"[{tag}] zoom {zz}: crisper than the stretched painting ({e:.2f} vs {e0:.2f})")
        else: ok(e >= e0 * 0.95, f"[{tag}] zoom {zz}: at least as sharp as the painting ({e:.2f} vs {e0:.2f})")
        if zz == zooms[-1]: ok((st["detail"] or 0) >= 0.99 or devPerPx <= 0.6, f"[{tag}] closest zoom: crisp detail on ({st['detail']})")
    # ---- panning and zooming at the closest zoom (CPU 4x slower)
    r = await pg.evaluate("""() => new Promise((done) => {
      const S = window.__dbg.save(), c0 = [S.x, S.y], wd = WorldMap.draw, times = [];
      WorldMap.draw = (...a) => { const t = performance.now(); const r = wd(...a); times.push(performance.now() - t); return r; };
      let i = 0;
      const step = () => {
        if (i++ >= 50) { WorldMap.draw = wd; times.sort((a, b) => a - b);
          return done({ n: times.length, med: times[times.length >> 1], p90: times[Math.floor(times.length * 0.9)] }); }
        const z = i < 30 ? 6 : 6 - (i - 30) * 0.2;
        window.__dbg.setView(z, [c0[0] + i * 0.002, c0[1] + i * 0.0008]);
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    })""")
    print(f"   pan + zoom at 4x slower CPU: {r['n']} frames, median {r['med']:.1f} ms, 90% {r['p90']:.1f} ms", flush=True)
    # frame times depend on the machine running the test (a busy box makes them meaningless): the check is that the map keeps
    # drawing; PAN_MS=<ms> also holds the median to a budget
    ok(r["n"] >= 10, f"[{tag}] panning/zooming keeps drawing ({r['n']} frames, median {r['med']:.1f} ms with CPU 4x slower)")
    if os.environ.get("PAN_MS"): ok(r["med"] <= float(os.environ["PAN_MS"]), f"[{tag}] pan median within {os.environ['PAN_MS']} ms")
    st = await settle(pg, 6)
    # ---- memory
    mem = await pg.evaluate(MEM); peak["canMB"] = max(peak["canMB"], mem["canMB"])
    imgs = []
    for f in mem["res"]:
        s = img_size(f)
        if s: imgs.append((f, s[0], s[1], s[0] * s[1] * 4 / 1048576))
    imgs.sort(key=lambda x: -x[3])
    total_loaded = sum(x[3] for x in imgs)
    tile_kept = mem["tiles"]["cached"] * 512 * 512 * 4 / 1048576
    base = next((x for x in imgs if x[0].startswith("map-world")), None)
    print(f"   map pictures loaded: {len(imgs)} ({total_loaded:.1f} MB decoded if all kept); largest: " + ", ".join(f"{f} {a}x{b_} {mb:.1f} MB" for f, a, b_, mb in imgs[:4]), flush=True)
    print(f"   kept now: base {base[3] if base else 0:.1f} MB + {mem['tiles']['cached']} tiles ~{tile_kept:.1f} MB; {mem['canN']} canvases {mem['canMB']:.1f} MB (peak {peak['canMB']:.1f} MB); "
          f"largest canvases: " + ", ".join(f"{c['id'] or '?'} {c['w']}x{c['h']}" for c in mem["cans"][:4]) + (f"; JS heap {mem['heap']:.0f} MB" if mem["heap"] else ""), flush=True)
    big_img = max((x[1] * x[2] / 1e6 for x in imgs), default=0)
    big_can = mem["cans"][0] if mem["cans"] else {"w": 0, "h": 0}
    ok(big_img <= MAX_IMG_MP, f"[{tag}] no map picture over {MAX_IMG_MP} MP (largest {big_img:.1f} MP)")
    ok(max(big_can["w"], big_can["h"]) <= MAX_CAN_SIDE and big_can["w"] * big_can["h"] / 1e6 <= MAX_CAN_MP, f"[{tag}] largest canvas {big_can['w']}x{big_can['h']} fits a phone")
    kept = (base[3] if base else 0) + tile_kept + peak["canMB"]
    ok(kept <= MEM_BUDGET, f"[{tag}] map memory at its peak {kept:.0f} MB <= {MEM_BUDGET} MB")
    z = await pg.evaluate(LOOK)
    ok(z["lost"] == 0, f"[{tag}] the phone never took the canvas memory away ({z['lost']} context losses)")
    # ---- failures still give a drawn map, logged in Diagnostics
    await settle(pg, 4)
    await pg.evaluate("""() => { window.__mtd = MAPTILES.draw; MAPTILES.draw = () => { throw new Error('mapsafe test: tiles broken on purpose'); };
      window.__ikd = INKMAP.drawDetail; INKMAP.drawDetail = () => { throw new Error('mapsafe test: detail broken on purpose'); };
      const m = document.getElementById('map'); m.getContext('2d').clearRect(0, 0, m.width, m.height); }""")
    await pg.evaluate("() => { const S = window.__dbg.save(); window.__dbg.setView(4.2, [S.x, S.y]); }")
    await pg.wait_for_timeout(2500)
    z = await pg.evaluate(LOOK); L = await lit(pg, f"{OUT}/{tag}_broken.png")
    ok(L > 0.6, f"[{tag}] tile + detail layers broken: still a drawn map ({L * 100:.0f}% lit)")
    ok({"map tiles", "map detail"} <= set(z["failed"]), f"[{tag}] ... and Diagnostics lists both layers {z['failed']}")
    await pg.evaluate("() => { MAPTILES.draw = window.__mtd; INKMAP.drawDetail = window.__ikd; MAPTILES.enable(true); WorldMap.detail(true); }")
    # a whole frame failing (here the map's ambience): a plain painted map, never black
    await pg.evaluate("() => { window.__amb = MAPART.ambient; MAPART.ambient = () => { throw new Error('mapsafe test: frame broken on purpose'); }; const m = document.getElementById('map'); m.getContext('2d').clearRect(0, 0, m.width, m.height); const S = window.__dbg.save(); window.__dbg.setView(2, [S.x, S.y]); }")
    await pg.wait_for_timeout(2500)
    z = await pg.evaluate(LOOK); L = await lit(pg, f"{OUT}/{tag}_plain.png")
    ok(L > 0.6 and "map draw" in z["failed"], f"[{tag}] a broken frame shows the plain painted map ({L * 100:.0f}% lit), Diagnostics: {z['failed']}")
    await pg.evaluate("() => { MAPART.ambient = window.__amb; }")
    # the phone takes the map's canvas memory away and gives it back
    await pg.evaluate("""() => { const m = document.getElementById('map'); m.dispatchEvent(new Event('contextlost'));
      m.getContext('2d').clearRect(0, 0, m.width, m.height); m.dispatchEvent(new Event('contextrestored')); }""")
    await pg.wait_for_timeout(2500)
    L = await lit(pg, f"{OUT}/{tag}_restored.png")
    ok(L > 0.6, f"[{tag}] after a context loss the map paints again ({L * 100:.0f}% lit)")
    ok(not errs, f"[{tag}] no page errors {errs[:2]}")
    await ctx.close()

async def main():
    flags = ["--no-sandbox", "--js-flags=--max-old-space-size=256 --expose-gc", "--force-gpu-mem-available-mb=256", "--renderer-process-limit=1"]
    async with async_playwright() as p:
        b = await p.chromium.launch(args=flags)
        try:
            await run(b, 412, 915, 2.75, "a412")
            if not QUICK: await run(b, 360, 640, 3.5, "b360")
        finally: await b.close()
        if not QUICK:
            b = await p.chromium.launch(args=flags + ["--disable-gpu", "--disable-gpu-compositing"])
            try: await run(b, 412, 915, 3.5, "c412nogpu")
            finally: await b.close()
    print("\nmapsafe: " + ("ok" if not fails else f"{len(fails)} FAILED"), flush=True)
    sys.exit(1 if fails else 0)

if __name__ == "__main__":
    asyncio.run(main())
