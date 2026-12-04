"""Performance budgets on a slow Android phone (perfpass). Usage: python perf_budget_ui.py PORT
Serve game/ (or the built www/) with node tests/serve.js PORT [DIR]. Chromium as an Android phone: Android user agent,
412x915 at deviceScaleFactor 3, CPU slowed PERF_RATE times (default 4) through CDP, ?released&nosamples (the page as
players get it, new campaign on).

Hard checks (counts, they don't depend on how busy the machine is):
  restyle       a node added to the page with the Items menu open must not restyle the whole page (two :has() rules
                did: ~1,100 elements per node, every compass tick and toast)
  art_keep      a picture file landing must not throw away pictures already drawn (the town painting was re-encoded
                after every burst, ~1 s on a slow phone)
  lang_parse    I18N.lang() asked 2,000 times parses the settings at most once
  hidden_work   with the app in the background (no frames) the UI pollers rest: DOM queries per second stay under
                budget (what's left is the 1 s game update)
  [firstuse] first-use checks:
  hero_main_halvings  the painted hero's body parts are not halved on the page's own thread (rigmip.js makes them in a
                      worker; before, ~40 halvings of the big part pictures froze the first map frame ~1.5 s)
  magic_first_icons   the first open of a full spellbook draws at most a screen of icons before it shows (was all 171)
  magic_lzi_left      ...and the rest are drawn right after (none left a few seconds later)
  gather_all_built    the gathering patches of the whole map are not worked out at start-up (only where you look)
  chat_sync_slots     the fake world chat's 3 hours are worked out in idle time, not inside one chat update
Time budgets (generous, they catch big regressions; PERF_SCALE multiplies them on a slow machine):
  hero_walk_worst_ms  the slowest map frame of the painted hero on foot (was ~0.8 s the first time)
  game_ms       Continue -> the World tab with the map drawn
  open_*_ms     Magic (all 171 spells), Items (260+ items), the perk stars, the Journal
  world_script  JavaScript ms per second on the World map, idle
  wb_frame_p50_ms / wb_script_ms_per_s  [warbeat] a fight on the bar with Auto and cracks (warbeat_perf_ui.py measure)
No page errors either. Prints one JSON line and "perf budget ok" / the failures."""
import asyncio, sys, os, json
from playwright.async_api import async_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
RATE = float(os.environ.get("PERF_RATE", "4"))
SCALE = float(os.environ.get("PERF_SCALE", "1"))
UA = "Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36"
URL = f"http://localhost:{PORT}/index.html?released&nosamples&notut&net=bc&p=perfbudget"
BUDGET = {"game_ms": 90000, "open_magic_ms": 9000, "open_items_ms": 6000, "open_stars_ms": 12000, "open_log_ms": 6000, "world_script_ms_per_s": 700,
          "restyle_big": 0, "art_reencode": 2, "lang_parse": 1, "hidden_queries_per_s": 120,
          "hero_main_halvings": 0, "magic_first_icons": 30, "wb_frame_p50_ms": 34, "wb_script_ms_per_s": 450, "magic_lzi_left": 0, "gather_all_built": 0, "chat_sync_slots": 12, "hero_walk_worst_ms": 450}
TIMED = {"wb_frame_p50_ms", "wb_script_ms_per_s", "game_ms", "open_magic_ms", "open_items_ms", "open_stars_ms", "open_log_ms", "world_script_ms_per_s", "hero_walk_worst_ms"}
INIT = """
try { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }); } catch (e) {}
window.__pb = { td: 0, q: 0 };
(() => { const o = HTMLCanvasElement.prototype.toDataURL; HTMLCanvasElement.prototype.toDataURL = function (...a) { __pb.td++; return o.apply(this, a); };
  for (const k of ['querySelector', 'querySelectorAll', 'getElementById']) { const f = Document.prototype[k]; Document.prototype[k] = function (...a) { __pb.q++; return f.apply(this, a); }; }
  for (const k of ['querySelector', 'querySelectorAll']) { const f = Element.prototype[k]; Element.prototype[k] = function (...a) { __pb.q++; return f.apply(this, a); }; } })();
// [firstuse] halvings of the painted parts on the page's thread, and the painted hero's map frames
__pb.halve = 0; __pb.walk = 0; __pb.painted = 0;
(() => { const o = CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.drawImage = function (s, ...a) {
    if (s instanceof HTMLImageElement && a.length >= 4 && /\\/rig-(nord[mf]|head)-/.test(s.src) && a[2] < s.naturalWidth * 0.55) __pb.halve++;
    return o.call(this, s, ...a); };
  const hook = () => { if (typeof MAPRIDE === 'undefined') return setTimeout(hook, 50);
    const w = MAPRIDE.walker; MAPRIDE.walker = function (...a) { const t = performance.now(); const r = w.apply(this, a); const d = performance.now() - t; if (r) { __pb.painted = __pb.painted || performance.now(); __pb.walk = Math.max(__pb.walk, d); } return r; }; };
  hook(); })();
"""
RICH = """()=>{ const S=window.__dbg.save(); S.level=40; S.gold=50000; S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun;
  for (const k in S.skills) S.skills[k].lvl=70;
  S.spells=[...new Set([...S.spells, ...Object.keys(D.SPELLS).filter(k=>!D.SPELLS[k].custom&&!D.SPELLS[k].hidden)])];
  let n = 0; for (const k of Object.keys(D.ITEMS)) { if (n >= 260) break; const it = D.ITEMS[k]; if (it.quest || it.hidden) continue; try { G.give(S, k, 1); n++; } catch (e) {} }
  Store.save(S); return [S.spells.length, S.inv.length]; }"""
OPEN = """(js) => new Promise(r => { const a = performance.now(); (0, eval)(js); requestAnimationFrame(() => setTimeout(() => r(Math.round(performance.now() - a)), 0)); })"""
POKE = """() => { const host = document.querySelector('.ctape') || document.querySelector('#side') || document.body;
  for (let i = 0; i < 5; i++) { const e = document.createElement('i'); e.className = 'ctick'; host.appendChild(e); getComputedStyle(e).color; e.remove(); getComputedStyle(host).color; } }"""
CLEAR = "document.querySelectorAll('#modal,.toast,#scene').forEach(m=>m.remove())"
GAME = "() => { const t = document.querySelector('#tabs'); return !!t && !t.classList.contains('hide') && !document.querySelector('#title'); }"

async def main():
    out, fails, errs = {}, [], []
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width": 412, "height": 915}, device_scale_factor=3, has_touch=True, is_mobile=True, user_agent=UA)
        # a hero with a full spellbook and a big pack (not timed)
        pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        await pg.add_init_script(INIT)
        await pg.goto(URL); await pg.wait_for_selector(".press", timeout=180000)
        await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", "Budget"); await pg.click("#begin"); await pg.wait_for_timeout(2500)
        await pg.evaluate(CLEAR); out["rich"] = await pg.evaluate(RICH); await pg.wait_for_timeout(800); await pg.close()
        # cold start on the slow phone
        pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        await pg.add_init_script(INIT)
        cdp = await ctx.new_cdp_session(pg)
        await cdp.send("Performance.enable"); await cdp.send("Emulation.setCPUThrottlingRate", {"rate": RATE})
        await pg.goto(URL, wait_until="commit"); await pg.wait_for_selector(".press", timeout=240000)
        await pg.click(".press"); t0 = await pg.evaluate("performance.now()")
        await pg.click(".mi[data-t=continue]", timeout=240000, no_wait_after=True)
        await pg.wait_for_function(GAME, timeout=240000)
        await pg.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
        out["game_ms"] = round(await pg.evaluate("performance.now()") - t0)
        await pg.wait_for_timeout(8000); await pg.evaluate(CLEAR)
        # [firstuse] the painted hero on the map (its parts made off the page's thread), the start-up checks
        try: await pg.wait_for_function("__pb.painted > 0", timeout=int(120000 * SCALE))
        except Exception: pass
        await pg.wait_for_timeout(3000)
        fu = await pg.evaluate("""() => ({ halve: __pb.halve, walk: Math.round(__pb.walk), painted: __pb.painted ? Math.round(__pb.painted) : null,
          gather: typeof GATHER !== 'undefined' && GATHER.built ? (GATHER.built().all ? 1 : 0) : null,
          chat: typeof FAKECHAT !== 'undefined' && FAKECHAT.stats ? FAKECHAT.stats().sync : null, mip: typeof RIGMIP !== 'undefined' ? RIGMIP.stats() : null })""")
        out["hero_main_halvings"] = fu["halve"]; out["hero_walk_worst_ms"] = fu["walk"] if fu["painted"] else None
        out["hero_painted_after_game_ms"] = round(fu["painted"] - t0 - out["game_ms"]) if fu["painted"] else None
        out["gather_all_built"] = fu["gather"]; out["chat_sync_slots"] = fu["chat"]; out["mip"] = fu["mip"]
        # the World map, idle: JavaScript per second
        m0 = {x["name"]: x["value"] for x in (await cdp.send("Performance.getMetrics"))["metrics"]}
        await pg.wait_for_timeout(6000)
        m1 = {x["name"]: x["value"] for x in (await cdp.send("Performance.getMetrics"))["metrics"]}
        out["world_script_ms_per_s"] = round((m1["ScriptDuration"] - m0["ScriptDuration"]) * 1000 / 6)
        # pictures kept when a file lands: ask for a picture not loaded yet, let it arrive, redraw the panel
        await pg.evaluate("__ui.refresh()"); await pg.wait_for_timeout(1500)
        await pg.evaluate("__pb.td = 0; ASSETS.img('bg-loading-3'); ASSETS.img('foe-wolf')"); await pg.wait_for_timeout(2500)
        await pg.evaluate("__ui.refresh()"); await pg.wait_for_timeout(800)
        out["art_reencode"] = await pg.evaluate("__pb.td")
        # the settings are parsed once, not on every lang()
        out["lang_parse"] = await pg.evaluate("""() => { const P = JSON.parse; let n = 0; JSON.parse = function (...a) { n++; return P.apply(JSON, a); };
          try { for (let i = 0; i < 2000; i++) I18N.lang(); } finally { JSON.parse = P; } return n; }""")
        # screens
        for js, k in [("__ui.openMenu('magic')", "open_magic_ms"), ("__ui.closeMenu(); __ui.openMenu('items')", "open_items_ms")]:
            await pg.evaluate(CLEAR)
            if k == "open_magic_ms":   # [firstuse] icons drawn before the menu shows (each one is encoded once), the rest right after
                out[k] = await pg.evaluate("(js) => { __pb.td = 0; const a = performance.now(); (0, eval)(js); const n = __pb.td; return new Promise(r => requestAnimationFrame(() => setTimeout(() => r([Math.round(performance.now() - a), n]), 0))); }", js)
                out[k], out["magic_first_icons"] = out[k]
                try: await pg.wait_for_function("!document.querySelector('#sky .lzi[data-lzi]')", timeout=int(30000 * SCALE))
                except Exception: pass
                out["magic_lzi_left"] = await pg.evaluate("document.querySelectorAll('#sky .lzi[data-lzi]').length")
                out["magic_rows"] = await pg.evaluate("document.querySelectorAll('#sky .sky-row').length")
            else: out[k] = await pg.evaluate(OPEN, js)
            await pg.wait_for_timeout(1500)
        # a node added with the Items menu open must not restyle the whole page
        await b.start_tracing(page=pg, categories=["devtools.timeline"])
        await pg.evaluate(POKE)
        ev = json.loads(await b.stop_tracing())["traceEvents"]
        out["restyle_big"] = len([e for e in ev if e.get("name") == "UpdateLayoutTree" and e.get("ph") == "X" and (e.get("args", {}).get("elementCount") or 0) > 300])
        for js, k in [("__ui.closeMenu(); __ui.go('stars')", "open_stars_ms"), ("__ui.go('log')", "open_log_ms")]:
            await pg.evaluate(CLEAR); out[k] = await pg.evaluate(OPEN, js); await pg.wait_for_timeout(1500)
        await pg.evaluate("__ui.go('map')"); await pg.wait_for_timeout(1500)
        # [warbeat] a fight on the bar (new combat): bars, ink strokes, cut-ins and hit-stop stay smooth (warbeat_perf_ui.py)
        try:
            sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import warbeat_perf_ui as WBP
            out.update({k: v for k, v in (await WBP.measure(pg, cdp)).items() if k in ("wb_frame_p50_ms", "wb_script_ms_per_s", "wb_frame_p95_ms")})
            await pg.evaluate("__ui.go('map')"); await pg.wait_for_timeout(1500)
        except Exception as e: errs.append("warbeat fight: " + str(e)[:150])
        # the app in the background: the page's own pollers rest
        await pg.evaluate("""() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); window.requestAnimationFrame = () => 0; document.dispatchEvent(new Event('visibilitychange')); }""")   # a hidden page gets no frames
        await pg.wait_for_timeout(2000); await pg.evaluate("__pb.q = 0"); await pg.wait_for_timeout(6000)
        out["hidden_queries_per_s"] = round(await pg.evaluate("__pb.q") / 6, 1)
        h = await cdp.send("Runtime.getHeapUsage"); out["heap_mb"] = round(h["usedSize"] / 1048576, 1)
        await b.close()
    for k, lim in BUDGET.items():
        v = out.get(k)
        if v is None: fails.append(f"{k}: not measured"); continue
        cap = lim * SCALE if k in TIMED else lim
        if v > cap: fails.append(f"{k} {v} > {cap:g}")
    if errs: fails.append("page errors: " + " | ".join(errs[:3]))
    print(json.dumps({"rate": RATE, **out}))
    print("perf budget ok" if not fails else "PERF BUDGET FAILED:\n  " + "\n  ".join(fails))
    sys.exit(1 if fails else 0)

if __name__ == "__main__": asyncio.run(main())
