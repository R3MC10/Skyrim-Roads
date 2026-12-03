"""Sharp map when zoomed in (mapsharp): at the closest zoom, crisp hand-inked detail (inkmap.js drawDetail) is laid over the
painted map's tile pyramid. Checks, on a phone (412x915 at 2.625x) and a PC window (1280x800):
  - zoomed out the detail is off (the painting alone); at the closest zoom it is fully on and its tiles finish inking
  - sharpness: the high-frequency energy (mean |Laplacian|) of the map at the closest zoom is clearly higher with the
    detail than without it (the old map), measured in the same session with the ambience frozen
  - the painting under the ink is untouched: away from the ink marks the two pictures match
  - panning at the closest zoom stays within a frame budget (the detail is cached; new tiles are inked a few per frame)
Screenshots (before / after) in tests/out_mapsharp/.
   node serve.js 8765 &
   python3 mapsharp_ui.py 8765
"""
import asyncio, sys, os, json
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out_mapsharp") + os.sep
os.makedirs(OUT, exist_ok=True)
CHROME = os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)

# the map canvas's pixels -> mean |Laplacian| (high-frequency energy), and a per-pixel "same" fraction against another grab
GRAB = """() => { const c = document.querySelector('#map'), g = c.getContext('2d'); return g.getImageData(0, 0, c.width, c.height); }"""
ENERGY = """(o) => {
  const c = document.querySelector('#map'), g = c.getContext('2d'), W = c.width, H = c.height, d = g.getImageData(0, 0, W, H).data;
  const L = (i) => d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
  let e = 0, n = 0, same = 0, cmp = 0;
  const y0 = Math.round(H * 0.15), y1 = Math.round(H * 0.85);   // the middle band: clear of the compass bar and the buttons
  for (let y = y0; y < y1; y += 2) for (let x = 2; x < W - 2; x += 2) {
    const i = (y * W + x) * 4;
    e += Math.abs(4 * L(i) - L(i - 4) - L(i + 4) - L(i - W * 4) - L(i + W * 4)); n++;
    if (o && window.__ref) { cmp++; const r = window.__ref; if (Math.abs(r[i] - d[i]) + Math.abs(r[i + 1] - d[i + 1]) + Math.abs(r[i + 2] - d[i + 2]) <= 24) same++; }
  }
  if (!o) window.__ref = d.slice();
  return { e: e / n, same: cmp ? same / cmp : null };
}"""

async def run(b, W, H, dpr, zmax, tag):
    ctx = await b.new_context(viewport={"width": W, "height": H}, device_scale_factor=dpr)
    pg = await ctx.new_page(); errs = []
    pg.set_default_timeout(120000)
    pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&notut&assets&p=mapsharp{tag}"); await pg.wait_for_timeout(1500)
    await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", "Pictor"); await pg.click("#begin"); await pg.wait_for_timeout(1500)
    # midday, clear sky, the drifting ambience frozen (cloud shadows would differ between two grabs), no cards over the map
    await pg.evaluate("""()=>{ const S=window.__dbg.save(); S.location=null; S.discovered=Object.keys(WORLD.places);
      const c=G.clock; G.clock=(t)=>({...c(t),hour:12}); const wx=WEVENTS.weather; WEVENTS.weather=(p,t)=>({...wx(p,t), id:'clear'});
      const am=MAPART.ambient; MAPART.ambient=(g,v,...a)=>am(g,{...v,t:0},...a);
      if (typeof LIGHTFX!=='undefined') LIGHTFX.setLevel('off');
      const st=document.createElement('style'); st.textContent='.pban,#toast{display:none!important}'; document.head.appendChild(st); }""")
    async def clear():
        await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
    async def settle(z, on, ms=2500):
        await clear()
        await pg.evaluate(f"()=>{{ WorldMap.detail({str(on).lower()}); const S=window.__dbg.save(); window.__dbg.setView({z}, [S.x,S.y]); }}")
        await pg.wait_for_timeout(ms)
        for _ in range(40):   # the detail tiles ink a few per frame
            if not await pg.evaluate("()=>INKMAP.pending() || MAPTILES.pending()"): break
            await pg.wait_for_timeout(250)
        await pg.wait_for_timeout(600)
        return await pg.evaluate("()=>{ const s=WorldMap.stats(); return { detail: s.detail, tileLevel: s.tileLevel, ink: INKMAP.stats() }; }")

    st = await settle(1, True, 1500)
    print(f"[{tag}] zoomed out: detail {st['detail']}")
    assert st["detail"] == 0, f"{tag}: zoomed out the painting is shown alone"
    await (await pg.query_selector("#map")).screenshot(path=OUT + f"{tag}_z1.png")

    off = await settle(zmax, False)
    await (await pg.query_selector("#map")).screenshot(path=OUT + f"{tag}_z{zmax}_before.png")
    e0 = await pg.evaluate(ENERGY, False)
    on = await settle(zmax, True)
    await (await pg.query_selector("#map")).screenshot(path=OUT + f"{tag}_z{zmax}_after.png")
    e1 = await pg.evaluate(ENERGY, True)
    print(f"[{tag}] zoom {zmax}: detail {on['detail']} (tile level {on['tileLevel']}), ink {json.dumps(on['ink'])}")
    print(f"[{tag}] sharpness (mean |Laplacian|): without detail {e0['e']:.2f}, with {e1['e']:.2f} (x{e1['e'] / e0['e']:.2f}); painting untouched on {e1['same'] * 100:.1f}% of the map")
    assert on["detail"] >= 0.99, f"{tag}: the detail is fully on at the closest zoom"
    assert on["ink"]["detailMissing"] == 0 and on["ink"]["detail"] is not None, f"{tag}: the detail tiles finished inking"
    assert e1["e"] > e0["e"] * 1.08, f"{tag}: the zoomed-in map is clearly sharper with the detail ({e0['e']:.2f} -> {e1['e']:.2f})"
    assert e1["same"] > 0.85, f"{tag}: the ink only adds marks, the painting under it stays as it was ({e1['same']:.2f})"

    # panning at the closest zoom: time the map's own draw while the view slides across the map
    r = await pg.evaluate(f"""() => new Promise((done) => {{
      const S = window.__dbg.save(), c0 = [S.x, S.y], wd = WorldMap.draw, times = [];
      WorldMap.draw = (...a) => {{ const t = performance.now(); const r = wd(...a); times.push(performance.now() - t); return r; }};
      let i = 0;
      const step = () => {{
        if (i++ >= 60) {{ WorldMap.draw = wd; times.sort((a, b) => a - b);
          return done({{ n: times.length, med: times[times.length >> 1], p90: times[Math.floor(times.length * 0.9)] }}); }}
        window.__dbg.setView({zmax}, [c0[0] + i * 0.0015, c0[1] + i * 0.0006]);
        requestAnimationFrame(step);
      }};
      requestAnimationFrame(step);
    }})""")
    print(f"[{tag}] panning at zoom {zmax}: {r['n']} frames, median {r['med']:.1f} ms, 90% {r['p90']:.1f} ms")
    assert r["n"] >= 8, f"{tag}: the map redrew while panning"
    assert r["med"] < 60, f"{tag}: panning stays smooth (median {r['med']:.1f} ms)"
    assert not errs, f"{tag}: page errors {errs[:3]}"
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({"executable_path": CHROME} if CHROME else {}), args=["--no-sandbox"])
        try:
            await run(b, 412, 915, 2.625, 6, "phone")
            await run(b, 1280, 800, 1, 8, "pc")
        finally:
            await b.close()
    print("mapsharp ok")

asyncio.run(main())
