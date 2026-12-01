"""How smooth each fight minigame runs on a slow phone, inside a real fight. Usage: python mgperf_ui.py PORT [OUT_JSON] [SHOTS_DIR]
Same phone setup as fightperf_ui.py (360x800 @2x, CPU x4; PERF_DPR=3 for 412x915@3x, PERF_RATE for the slowdown).
Enters a real road fight, then opens every minigame (mg_games.js, 44 variants) on the fight screen the way tbfight.js does,
leaves it up without playing until it times out (at most PERF_SECS, default 3 s; frames are counted only while it is up), and measures: fps and frame-gap p95 (requestAnimationFrame),
long tasks, and style/layout/script/task time from CDP Performance.getMetrics (what the browser spent while the game was up).
PERF_ONLY=id,id limits the run; PERF_PROFILE=1 adds the top JS functions per variant (CPU profile).
SHOTS_DIR saves a mid-game screenshot of each variant (for before/after picture checks)."""
import asyncio, sys, os, json
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(__file__))
_argv = sys.argv; sys.argv = sys.argv[:2]
from perf_ui import top_self, top_total, INIT as PINIT, CLEAR
sys.argv = _argv
def _games():
    t = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "minigames_ui.py")).read()
    i = t.index("GAMES = ["); j = t.index("\n]", i) + 2; ns = {"True": True, "False": False}
    exec(t[i:j], ns); return ns["GAMES"]
GAMES = _games()

PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
OUT = sys.argv[2] if len(sys.argv) > 2 else None
SHOTS = sys.argv[3] if len(sys.argv) > 3 else None
if SHOTS: os.makedirs(SHOTS, exist_ok=True)
RATE = float(os.environ.get("PERF_RATE", "4")); DPR = float(os.environ.get("PERF_DPR", "2"))
VW, VH = (412, 915) if DPR >= 3 else (360, 800)
SECS = float(os.environ.get("PERF_SECS", "3"))
ONLY = [s for s in os.environ.get("PERF_ONLY", "").split(",") if s]
PROF = os.environ.get("PERF_PROFILE") == "1"
TRACE = os.environ.get("PERF_TRACE") == "1"
URL = f"http://localhost:{PORT}/index.html?net=bc&notut&games&p=mgperf" + os.environ.get("PERF_Q", "")
FRAMES = """(ms) => new Promise((res) => { const gaps = []; let last = 0; const t0 = performance.now(); const l0 = __perf.long.length;
  const f = (ts) => { if (last) gaps.push(ts - last); last = ts; const up = !window.__mgLive || document.querySelector('.tbtime.mg:not(.hit)'); if (ts - t0 < ms && up) requestAnimationFrame(f);
    else { const long = __perf.long.slice(l0).filter((e) => e[0] >= t0).map((e) => e[1]); res({ gaps, long, wall: performance.now() - t0 }); } };
  requestAnimationFrame(f); })"""
# open a game on the fight screen like tbfight.js does (MINIGAME.play's registry path), no input
OPEN = """([id, g]) => { document.querySelectorAll('.tbtime').forEach(e => e.remove());
  g = Object.assign({ id, label: id }, g); window.__mgr = null;
  const host = document.getElementById('tbf') || document.body;
  const o = { icon: '', label: id.replace(/-/g, ' '), onProgress: () => {} };
  const K = MINIGAME.KIT, R = MINIGAME.REG, w = 1;
  if (MINIGAME.opened) MINIGAME.opened(host);
  const run = g.dual && R.dualcast ? R.dualcast : R[id];
  const pr = run ? run(host, g, o, w, K) : K.bar(host, g, o, w);
  pr.then((r) => { window.__mgr = r; }); return !!run; }"""
DEBUG = """() => new Promise((res) => { const C = {}; const wrap = (o, n) => { const f = o[n]; o[n] = function (...a) { const k = n + " " + ((new Error().stack || "").split("\\n")[2] || "").trim().replace(/https?:[^ ]*\\//, ""); C[k] = (C[k] || 0) + 1; return f.apply(this, a); }; return () => { o[n] = f; }; };
  const un = [wrap(window, "requestAnimationFrame"), wrap(window, "setTimeout"), ...Object.getOwnPropertyNames(CanvasRenderingContext2D.prototype).filter((n) => { try { return typeof CanvasRenderingContext2D.prototype[n] === "function" && n !== "constructor"; } catch (e) { return false; } }).map((n) => wrap(CanvasRenderingContext2D.prototype, n)), ...["drawArrays", "drawElements", "texImage2D", "readPixels", "clear"].flatMap((n) => [wrap(WebGLRenderingContext.prototype, n), wrap(WebGL2RenderingContext.prototype, n)]), wrap(CSSStyleDeclaration.prototype, "setProperty")];
  setTimeout(() => { un.forEach((u) => u()); res(Object.entries(C).sort((a, b) => b[1] - a[1]).slice(0, 25).map((e) => e[1] + " " + e[0]).join("\\n")); }, 1000); })"""
CLOSE = """() => { document.querySelectorAll('.tbtime').forEach(e => e.remove()); if (MINIGAME.closed) MINIGAME.closed(); }"""

def p95(a):
    if not a: return 0
    a = sorted(a); return round(a[min(len(a) - 1, int(len(a) * .95))], 1)
def med(a):
    if not a: return 0
    a = sorted(a); return round(a[len(a) // 2], 1)

def trace_sum(raw, wall):
    ev = json.loads(raw)["traceEvents"]; tot = {}
    # self-ish time per event name on every thread, "X" complete events only (nested ones double count - read as rough)
    names = {}
    for e in ev:
        if e.get("ph") == "M" and e.get("name") == "thread_name": names[(e["pid"], e["tid"])] = e["args"]["name"]
    for e in ev:
        if e.get("ph") != "X" or "dur" not in e: continue
        th = names.get((e["pid"], e["tid"]), "?")
        k = th.split(":")[0][:14] + "/" + e["name"]
        tot[k] = tot.get(k, 0) + e["dur"] / 1000
    return sorted(((k, round(v / wall)) for k, v in tot.items()), key=lambda x: -x[1])

async def metrics(cdp):
    m = (await cdp.send("Performance.getMetrics"))["metrics"]
    return {x["name"]: x["value"] for x in m}

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--no-sandbox"] + os.environ.get("PERF_ARGS", "").split())
        ctx = await b.new_context(viewport={"width": VW, "height": VH}, device_scale_factor=DPR, has_touch=True)
        pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.add_init_script(PINIT)
        await pg.goto(URL); await pg.wait_for_selector(".press")
        await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", "Probe"); await pg.click("#begin"); await pg.wait_for_timeout(1500)
        await pg.evaluate(CLEAR)
        await pg.evaluate("""()=>{ const S=window.__dbg.save(); S.level=12; S.gold=900; S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun;
          G.give(S,'iron_sword'); G.give(S,'potion_health',3); Store.save(S); }""")
        await pg.wait_for_timeout(800); await pg.close()
        pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.add_init_script(PINIT)
        cdp = await ctx.new_cdp_session(pg)
        await cdp.send("Performance.enable")
        if PROF: await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", {"interval": 100})
        await cdp.send("Emulation.setCPUThrottlingRate", {"rate": RATE})
        await pg.goto(URL, wait_until="commit"); await pg.wait_for_selector(".press", timeout=90000)
        await pg.wait_for_timeout(1000)
        await pg.click(".press"); await pg.wait_for_selector(".mi[data-t=continue]"); await pg.click(".mi[data-t=continue]")
        await pg.wait_for_timeout(4000); await pg.evaluate(CLEAR); await pg.wait_for_timeout(800); await pg.evaluate(CLEAR)
        await pg.evaluate("""()=>{ document.querySelectorAll('#modal').forEach(m=>m.remove()); const S=window.__dbg.save(); G.setHealth(S,G.maxHealth(S)); S.dungeon=null; S.trip=null;
          S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; S.location=null; G.startTrip(S,'Riverwood',WORLD.places.Riverwood.slice(0,2));
          const d=ENC.byId.banditToll; S.trip.status='event'; S.trip.event={id:d.id,title:d.title,enc:true,...d.make(S,ENC.ctx(S))}; window.__dbg.openEvent(); }""")
        await pg.wait_for_timeout(600)
        if not await pg.query_selector("#tbf"): await pg.click("#modal [data-act=ev][data-c=fight]")
        await pg.wait_for_selector("#tbf", timeout=30000); await pg.wait_for_timeout(3000)
        # the fight on its own first: the floor under every game
        res = {}
        async def measure(name, setup=None, teardown=None):
            await pg.evaluate("(on) => { window.__mgLive = on; }", bool(setup))
            if setup: await setup(); await pg.evaluate("() => new Promise((r) => requestAnimationFrame(() => r()))")
            if setup and os.environ.get("PERF_HIDE"): print("hid", await pg.evaluate("(sel) => { const c = [...document.querySelectorAll(sel)]; c.forEach((e) => e.style.visibility = 'hidden'); return c.map((e) => e.className + ' ' + e.width + 'x' + e.height + ' ' + (e.closest('[id]') || {}).id); }", os.environ["PERF_HIDE"]))
            else: await pg.wait_for_timeout(250)
            m0 = await metrics(cdp)
            if PROF: await cdp.send("Profiler.start")
            if TRACE: await b.start_tracing(page=pg, categories=["devtools.timeline", "disabled-by-default-devtools.timeline", "blink", "cc", "gpu", "viz"])
            f = await pg.evaluate(FRAMES, int(SECS * 1000))
            tr = await b.stop_tracing() if TRACE else None
            prof = (await cdp.send("Profiler.stop"))["profile"] if PROF else None
            m1 = await metrics(cdp)
            if teardown: await teardown()
            gaps = f["gaps"]; wall = f["wall"] / 1000
            d = lambda k: round((m1.get(k, 0) - m0.get(k, 0)) * 1000 / wall) if wall else 0   # ms per second
            r = {"fps": round(len(gaps) / wall, 1) if wall else 0, "gap_med": med(gaps), "gap_p95": p95(gaps), "long_ms": round(sum(f["long"])),
                 "style": d("RecalcStyleDuration"), "layout": d("LayoutDuration"), "script": d("ScriptDuration"), "task": d("TaskDuration"),
                 "styleN": round((m1.get("RecalcStyleCount", 0) - m0.get("RecalcStyleCount", 0)) / wall), "layoutN": round((m1.get("LayoutCount", 0) - m0.get("LayoutCount", 0)) / wall)}
            if prof: r["self"] = top_self(prof, 8)
            if tr: r["trace"] = trace_sum(tr, wall)
            res[name] = r
            print(f"{name:28} fps {r['fps']:5} med {r['gap_med']:6} p95 {r['gap_p95']:6} long {r['long_ms']:5}  ms/s style {r['style']:4} layout {r['layout']:4} script {r['script']:4} task {r['task']:4}  n/s style {r['styleN']} layout {r['layoutN']}", flush=True)
            if tr: print("      trace ms/s:", ", ".join(f"{k} {v}" for k, v in r["trace"][:14]))
            if prof: [print(f"      {ms:6} {pc:5}%  {k}") for ms, pc, k in r["self"][:6]]
        await pg.wait_for_timeout(int(os.environ.get("PERF_SETTLE", "6000")))   # the fight's opening has played out
        await measure("_fight_only")
        for gid, g, how in GAMES:
            name = gid + ("+" + (g.get("foe") or ("hard" if g.get("hard") else "dual" if g.get("dual") else "power" if g.get("kind") == "power" else str(g.get("words", "")))) if (g.get("foe") or g.get("hard") or g.get("dual") or g.get("kind") == "power" or g.get("words")) else "")
            if ONLY and gid not in ONLY: continue
            async def setup(gid=gid, g=g): await pg.evaluate(OPEN, [gid, g])
            async def teardown(): await pg.evaluate(CLOSE)
            if os.environ.get("PERF_DEBUG"):
                await pg.evaluate(OPEN, [gid, g]); await pg.wait_for_timeout(300)
                print(gid, "held", await pg.evaluate("() => typeof FIGHTHOLD !== 'undefined' && FIGHTHOLD.held()"))
                print(await pg.evaluate(DEBUG))
                print(await pg.evaluate("() => document.getAnimations().filter(a => a.playState === 'running').map(a => { const t = a.effect && a.effect.target; return (a.animationName || a.transitionProperty || '?') + ' @ ' + (t ? t.tagName + '.' + String(t.className && t.className.baseVal !== undefined ? t.className.baseVal : t.className).slice(0, 40) + (t.closest && t.closest('.tbtime') ? ' [mg]' : '') : '') }).join('\\n')"))
                await pg.evaluate(CLOSE)
            await measure(name, setup, teardown)
            if SHOTS:
                await setup(); await pg.wait_for_timeout(350); await pg.screenshot(path=os.path.join(SHOTS, f"{name}.png")); await teardown(); await pg.wait_for_timeout(200)
        out = {"rate": RATE, "dpr": DPR, "secs": SECS, "variants": res, "errors": errs[:5]}
        print("errors", errs[:5])
        if OUT: json.dump(out, open(OUT, "w"), indent=1)
        await b.close()
asyncio.run(main())
