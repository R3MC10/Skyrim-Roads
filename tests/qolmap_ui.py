"""The better world map (mapqol.js) on phones, game as released (?released): 360x640 and 412x915 in English, 360x640 in
Polish. Map zoomed out and in with pins (one with a note), the Map key card (fits the screen, four Show toggles, every
marker with its word), a toggle hides dungeons on the map, tapping a pin opens its panel with the note, Show the way and
Edit note, Show the way lights a road to it (map.js stats), towns heard of show as ghosts, and pouches add carry weight.
Run from the repo root:  python3 tests/qolmap_ui.py [PORT]   (needs tests/serve.js; screenshots in tests/out_qolmap/ or $OUT)"""
import asyncio, os, socket, subprocess, sys, time
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get("OUT") or os.path.join(ROOT, "tests", "out_qolmap"); os.makedirs(OUT, exist_ok=True)

def free_port():
    for p in range(8900, 8905):
        with socket.socket() as s:
            try: s.bind(("127.0.0.1", p)); return p
            except OSError: pass
    raise SystemExit("no free port in 8900-8904")

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else free_port()
CLEAN = "(() => { try { if (typeof SCENES !== 'undefined' && SCENES.stop) SCENES.stop(); } catch (e) {} document.querySelectorAll('#modal').forEach(m=>m.remove()); })()"

async def skip(pg, wait=10):
    quiet = 0
    for _ in range(wait + 20):
        sk = await pg.query_selector(".sc-skip, [data-sc=skip], [data-ixc=skip]")
        if sk:
            quiet = 0
            try: await sk.click(timeout=1500)
            except Exception: await pg.evaluate("document.querySelectorAll('.sc-skip').forEach(b=>b.click())")
        else:
            quiet += 1
            if quiet >= wait: break
        await pg.wait_for_timeout(300)
    await pg.evaluate(CLEAN)
bad = []
def check(c, what):
    print(("ok   " if c else "FAIL ") + what)
    if not c: bad.append(what)

async def run(b, lang, w, h):
    tag = f"{lang}_{w}x{h}"
    ctx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2, has_touch=True, is_mobile=True)
    await ctx.add_init_script(f"localStorage.setItem('rotn_prefs',JSON.stringify({{lang:'{lang}'}}))")
    pg = await ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    async def shot(name):
        await pg.wait_for_timeout(500); await pg.screenshot(path=os.path.join(OUT, f"qm_{tag}_{name}.png"))
    await pg.goto(f"http://localhost:{PORT}/index.html?notut&released&nosamples&net=bc&p=qm{lang}{w}"); await pg.wait_for_timeout(2500)
    await pg.click(".press"); await pg.wait_for_timeout(500); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(800)
    for _ in range(15):
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save())"): break
        try:
            if await pg.query_selector("#nm"): await pg.fill("#nm", "Mapper")
            bt = await pg.query_selector("#begin")
            if bt: await bt.click(timeout=1500)
        except Exception: pass
        await pg.wait_for_timeout(600)
    check(await pg.evaluate("typeof MAPQOL !== 'undefined' && typeof POUCHES !== 'undefined' && !!window.__dbg.save()"), f"{tag}: game up with the QoL mod")
    await pg.wait_for_timeout(1500); await skip(pg)
    # a hero out on the road near Riverwood who has seen a few places, with two pins (one with a note)
    await pg.evaluate("""() => { const S = window.__dbg.save(); S.level = 12; S.location = null; S.trip = null; S.dungeon = null;
      const rw = WORLD.places.Riverwood; [S.x, S.y] = [rw[0] + 0.012, rw[1] + 0.01];
      const near = Object.keys(WORLD.places).filter((n) => WORLD.regionOf(WORLD.places[n]) === 'skyrim' && Math.hypot(WORLD.places[n][0] - rw[0], WORLD.places[n][1] - rw[1]) < 0.14);
      for (const n of near) if (!S.discovered.includes(n)) S.discovered.push(n);
      S.pins = [{ id: 'qa1', x: rw[0] + 0.05, y: rw[1] - 0.04, label: 'Bear cave', icon: '', note: 'Two bears. Come back at level 15.' },
                { id: 'qa2', x: rw[0] - 0.04, y: rw[1] + 0.03, label: 'Good fishing', icon: '' }];
      S.mapq = { off: {}, route: null }; }""")
    await pg.evaluate("__ui.go('map')"); await pg.wait_for_timeout(900); await pg.evaluate(CLEAN)
    await pg.evaluate("document.getElementById('mapwrap')?.scrollIntoView({block:'start'})")
    # ---- zoomed out
    await pg.evaluate("window.__dbg.setView(1, [0.5, 0.5])"); await pg.wait_for_timeout(1200)
    st = await pg.evaluate("WorldMap.stats()")
    check(st.get("qolGhosts", 0) > 0, f"{tag}: towns heard of show as ghosts ({st.get('qolGhosts')})")
    await skip(pg, 3); await shot("out")
    # ---- the key card
    check(await pg.evaluate("!!document.getElementById('mqBtn')"), f"{tag}: the Map key button is on the map")
    await skip(pg, 3); await pg.evaluate(CLEAN); await pg.evaluate("document.getElementById('mqBtn').click()"); await pg.wait_for_timeout(500); await pg.evaluate(CLEAN)
    box = await pg.evaluate("(() => { const r = document.getElementById('mqKey')?.getBoundingClientRect(); return r ? [r.left, r.top, r.right, r.bottom] : null; })()")
    check(box and box[0] >= 0 and box[2] <= w + 0.5, f"{tag}: the key fits the screen width {box}")
    check(await pg.evaluate("document.querySelectorAll('#mqKey .mq-chip.on').length") == 4, f"{tag}: four Show toggles, all on")
    check(await pg.evaluate("document.querySelectorAll('#mqKey .mq-list li').length") == 21, f"{tag}: 21 rows in the key")
    pics = await pg.evaluate("new Set([...document.querySelectorAll('#mqKey .mq-list img')].map(i => i.src)).size")
    check(pics >= 7, f"{tag}: each kind of place has its own painted marker in the key ({pics} different)")
    check(await pg.evaluate("[...document.querySelectorAll('#mqKey .mq-chip')].every(b => b.getBoundingClientRect().height >= 32)"), f"{tag}: toggles are big enough to tap")
    check(await pg.evaluate("[...document.querySelectorAll('#mqKey .mq-list li span')].every(s => s.scrollWidth <= s.clientWidth + 1)"), f"{tag}: no key word cut off")
    txt = await pg.evaluate("document.getElementById('mqKey').textContent")
    if lang == "pl": check("Legenda mapy" in txt and "Lochy" in txt and "Główna droga" in txt, "pl: the key is in Polish")
    else: check("Map key" in txt and "Dungeons" in txt and "Main road" in txt, "en: the key's words")
    check(not await pg.evaluate("document.documentElement.scrollWidth > innerWidth + 1"), f"{tag}: nothing wider than the screen")
    await skip(pg, 2); await pg.evaluate("document.getElementById('mqKey') || document.getElementById('mqBtn').click()"); await shot("key")
    h0 = (await pg.evaluate("WorldMap.stats()")).get("qolHidden", 0)
    await pg.evaluate(CLEAN); await pg.evaluate("document.querySelector('#mqKey .mq-chip[data-id=dungeons]').click()"); await pg.wait_for_timeout(900)
    check(await pg.evaluate("!!window.__dbg.save().mapq.off.dungeons && !document.querySelector('#mqKey .mq-chip[data-id=dungeons]').classList.contains('on')"), f"{tag}: Dungeons toggled off (saved on the hero)")
    h1 = (await pg.evaluate("WorldMap.stats()")).get("qolHidden", 0)
    check(h1 > h0, f"{tag}: dungeons hidden on the map ({h0} -> {h1})")
    await shot("filter")
    await pg.evaluate(CLEAN); await pg.evaluate("document.querySelector('#mqKey .mq-x').click()"); await pg.wait_for_timeout(300)
    check(not await pg.evaluate("!!document.getElementById('mqKey')"), f"{tag}: the key closes")
    # ---- tap the pin: its panel with the note, Show the way, Edit note
    await pg.evaluate("(() => { const S = window.__dbg.save(); window.__dbg.setView(2.4, [S.pins[0].x, S.pins[0].y]); })()"); await pg.wait_for_timeout(1500)
    pos = await pg.evaluate("""(() => { const v = window.__dbg.view(), S = window.__dbg.save(), p = S.pins[0], t = v.transform, r = document.getElementById('map').getBoundingClientRect();
      return [r.left + p.x * WorldMap.W * t.k + t.ox, r.top + p.y * WorldMap.H * t.k + t.oy]; })()""")
    await pg.evaluate(CLEAN); await pg.mouse.click(pos[0], pos[1]); await pg.wait_for_timeout(900)
    ptxt = await pg.evaluate("document.body.innerText")
    check("Two bears" in ptxt, f"{tag}: the pin's panel shows its note")
    check(await pg.evaluate("!!document.querySelector('[data-act=mqroute][data-k=pin]') && !!document.querySelector('[data-act=mqnote]')"), f"{tag}: Show the way and Edit note in the pin's panel")
    await shot("pin")
    await pg.evaluate("document.querySelector('[data-act=mqroute][data-k=pin]').click()"); await pg.wait_for_timeout(1200)
    check(await pg.evaluate("window.__dbg.save().mapq.route?.id === 'qa1'"), f"{tag}: the way to the pin is on")
    await pg.evaluate("(() => { if (typeof MAPSHEET !== 'undefined') MAPSHEET.close(); })()")
    await pg.evaluate("window.__dbg.setView(1.6, [window.__dbg.save().x, window.__dbg.save().y])"); await pg.wait_for_timeout(1500)
    st = await pg.evaluate("WorldMap.stats()")
    check(st.get("qolRoute", 0) > 2, f"{tag}: the way is drawn ({st.get('qolRoute')} points)")
    await skip(pg, 2); await shot("way")
    # ---- zoomed in close, on the way
    await pg.evaluate("(() => { const S = window.__dbg.save(); window.__dbg.setView(5, [(S.x + S.pins[0].x) / 2, (S.y + S.pins[0].y) / 2]); })()"); await pg.wait_for_timeout(2000)
    st = await pg.evaluate("WorldMap.stats()")
    check(st.get("qolRoute", 0) > 2, f"{tag}: zoomed in, the way still shows")
    await skip(pg, 2); await shot("in")
    # ---- the note window
    await pg.evaluate("(() => { const b = document.createElement('button'); b.dataset.act = 'mqnote'; b.dataset.id = 'qa2'; MAPQOL.act(b); })()"); await pg.wait_for_timeout(500)
    await pg.fill("#mqnotetext", "Salmon jump here at dawn"); await pg.evaluate("document.querySelector('[data-act=mqnotesave]').click()"); await pg.wait_for_timeout(400)
    check(await pg.evaluate("window.__dbg.save().pins[1].note === 'Salmon jump here at dawn'"), f"{tag}: a note saved from the note window")
    # ---- pouches
    c0 = await pg.evaluate("G.capacity(window.__dbg.save())")
    c1 = await pg.evaluate("(() => { const S = window.__dbg.save(); G.give(S, 'qol_pouch_double'); G.give(S, 'qol_band_hunter'); return G.capacity(S); })()")
    check(c1 == c0 + 50, f"{tag}: a pouch and a bandolier add 50 carry ({c0} -> {c1})")
    check(not errs, f"{tag}: no page errors {errs[:3]}")
    await ctx.close()

async def main():
    srv = subprocess.Popen(["node", os.path.join(ROOT, "tests", "serve.js"), str(PORT), os.path.join(ROOT, "game")], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.0)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(args=["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
            try:
                for lang, w, h in (("en", 360, 640), ("en", 412, 915), ("pl", 360, 640)): await run(b, lang, w, h)
            finally: await b.close()
    finally:
        srv.terminate(); srv.wait()
    print("qolmap_ui " + ("ok" if not bad else f"FAILED ({len(bad)})"))
    sys.exit(1 if bad else 0)

asyncio.run(main())
