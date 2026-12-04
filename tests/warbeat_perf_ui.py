"""Warbeat fights stay smooth on phones (warbeat_ui.js bars, warbeat_fx.js ink strokes, cut-ins, hit-stop, numbers).
A road fight with Auto playing and a crack every ~1.5 s (cut-in, ink lines, camera), the foe kept standing, for
PERF_SECS seconds (default 6). Android phone: 412x915 @3x, Android user agent. The same fight on the old turns (Auto
played every 250 ms) is measured beside it, in the same browser at the same time, so a busy machine moves both alike.
Measured: frame gaps (requestAnimationFrame) median / p95, frames over 50 ms, JavaScript ms a second, full redraws
of the fight screen a second, style writes a frame while nothing moves.
Checks (counts don't depend on how busy the machine is; times compare with the old fight):
  - full redraws of the fight screen: at most 5 a second (the bars move on their own; events are drawn together)
  - while your full bar waits for you (Calm), the bars write nothing at all (0 style / class writes)
  - the ink layer's canvas is at most 1.5x the screen's pixels
  - median frame: a 60 fps frame (<= 17.5 ms) or no worse than the old fight's x 1.3
  - Battery saver + reduce motion: no strokes, shakes or camera; median frame no worse than the old fight's
perf_budget_ui.py runs measure() too (wb_* keys). Usage: node serve.js 8918 &  python3 warbeat_perf_ui.py 8918"""
import asyncio, sys, os, json, statistics
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8918"
RATE = float(os.environ.get("PERF_RATE", "4")); SCALE = float(os.environ.get("PERF_SCALE", "1")); SECS = float(os.environ.get("PERF_SECS", "6"))
UA = "Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36"

START = """() => { document.querySelectorAll('#modal').forEach(m=>m.remove());
  try { const k='rotn_prefs'; localStorage.setItem(k, JSON.stringify({...JSON.parse(localStorage.getItem(k)||'{}'), wbOn:true, tbGames:false, tips:false})); } catch (e) {}
  const S=window.__dbg.save(); S.level=Math.max(S.level,20); for (const k of ['One-Handed','Destruction','Restoration']) if (S.skills[k]) S.skills[k].lvl=45;
  for (const id of ['flames','sparks','healing']) if (D.SPELLS[id] && !S.spells.includes(id)) S.spells.push(id);
  S.dungeon=null; S.trip=null; S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; S.location=null; G.startTrip(S,'Riverwood',WORLD.places.Riverwood.slice(0,2));
  const d=ENC.byId.banditToll; S.trip.status='event'; S.trip.event={id:d.id,title:d.title,enc:true,...d.make(S,ENC.ctx(S))}; window.__dbg.openEvent(); }"""
RUN = """(secs) => new Promise((res) => {
  const s = TB.session, d = s && s.wb; if (!d) return res(null);
  const gaps = []; let last = 0, stop = false, ink = 0, rn = 0;
  const mo = new MutationObserver(() => rn++); mo.observe(document.getElementById('tbf'), { childList: true });
  const loop = (t) => { if (last) gaps.push(t - last); last = t; if (!stop) requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  const keep = setInterval(() => { try { s.f.ehp = Math.max(s.f.ehp, s.ehpMax * 0.8); s.f.hp = Math.max(s.f.hp, G.maxHealth(s.f.s) * 0.8); if (s.field) s.field.foes.forEach((x) => { x.hp = Math.max(x.hp, x.max * 0.8); }); if (d.me && !d.me.autoQ && !d.me.q.length) d.autoNext(true); if (WBFX.live > 0) ink++; } catch (e) {} }, 250);
  const crack = setInterval(() => { try { const x = WBSTRAIN.cur(d); if (x) { if (x.crack > 0) WBSTRAIN.mend(d, x); x.str = 1; WBSTRAIN.crack(d, x); } } catch (e) {} }, 1500);
  setTimeout(() => { stop = true; clearInterval(keep); clearInterval(crack); mo.disconnect();
    const cv = document.querySelector('#wbfx canvas.wbink'), area = cv ? (cv.width * cv.height) / (innerWidth * innerHeight * (devicePixelRatio || 1) ** 2) : 0;
    const g = gaps.slice(5).sort((a, b) => a - b), q = (p) => g.length ? g[Math.min(g.length - 1, Math.floor(p * g.length))] : null;
    res({ p50: q(0.5), p95: q(0.95), long: g.filter((x) => x > 50).length, frames: g.length, ink, renders: rn / secs, inkArea: area }); }, secs * 1000);
})"""

IDLE = """() => new Promise((res) => {   // your full bar waits for you (Calm): nothing moves, nothing is written
  const s = TB.session, d = s && s.wb; if (!d) return res(null);
  d.me.q.length = 0; d.me.autoQ = false; d.me.g = d.me.cap; d.plan();
  setTimeout(() => {
    let n = 0; const mo = new MutationObserver((ms) => { n += ms.length; }); mo.observe(document.querySelector('#tbf .wbme') || document.body, { attributes: true, subtree: true, attributeFilter: ['style', 'class'] });
    const b = document.querySelector('#tbf .wbboard'); if (b) mo.observe(b, { attributes: true, subtree: true, attributeFilter: ['style', 'class'] });
    let frames = 0; const loop = () => { frames++; if (frames < 60) requestAnimationFrame(loop); else { mo.disconnect(); res({ writes: n, frames, waiting: d.waiting }); } }; requestAnimationFrame(loop);
  }, 400);
})"""
OLD = """(secs) => new Promise((res) => {   // the old turns, Auto every 250 ms, the foe kept standing
  const s = TB.session; const gaps = []; let last = 0, stop = false, rn = 0;
  const mo = new MutationObserver(() => rn++); mo.observe(document.getElementById('tbf'), { childList: true });
  const loop = (t) => { if (last) gaps.push(t - last); last = t; if (!stop) requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  const keep = setInterval(() => { try { s.f.ehp = Math.max(s.f.ehp, s.ehpMax * 0.8); s.f.hp = Math.max(s.f.hp, G.maxHealth(s.f.s) * 0.8); if (s.field) s.field.foes.forEach((x) => { x.hp = Math.max(x.hp, x.max * 0.8); }); if (!TB.busy) { const st = s.advance(); if (st.turn === 'me') { s.autoTurn(); TB.redraw(s); } } } catch (e) {} }, 250);
  setTimeout(() => { stop = true; clearInterval(keep); mo.disconnect(); const g = gaps.slice(5).sort((a, b) => a - b), q = (p) => g.length ? g[Math.min(g.length - 1, Math.floor(p * g.length))] : null;
    res({ p50: q(0.5), p95: q(0.95), long: g.filter((x) => x > 50).length, frames: g.length, renders: rn / secs }); }, secs * 1000);
})"""

async def open_fight(pg):
    await pg.evaluate(START); await pg.wait_for_timeout(400)
    await pg.click("#modal [data-act=ev][data-c=fight]"); await pg.wait_for_timeout(1200)
    await pg.evaluate("document.querySelector('[data-obt=off]')?.click(); document.querySelectorAll('#obtip').forEach(e=>e.remove())")
    return await pg.evaluate("!!(TB.session && TB.session.wb)")

async def measure(pg, cdp, secs=SECS):
    """a page with a hero in the game: one Warbeat fight, measured. Returns wb_* numbers."""
    if not await open_fight(pg): return {"wb_frame_p50_ms": None}
    idle = await pg.evaluate(IDLE)
    m0 = {x["name"]: x["value"] for x in (await cdp.send("Performance.getMetrics"))["metrics"]}
    r = await pg.evaluate(RUN, secs)
    m1 = {x["name"]: x["value"] for x in (await cdp.send("Performance.getMetrics"))["metrics"]}
    script = (m1.get("ScriptDuration", 0) - m0.get("ScriptDuration", 0)) * 1000 / secs
    try:
        await pg.evaluate("(()=>{const s=TB.session; s.f.ehp=0; if (s.field) s.field.foes.forEach(x=>x.hp=0);})()"); await pg.wait_for_timeout(1500)
        await pg.evaluate("document.querySelector('#tbf .tbdone')?.click()"); await pg.wait_for_timeout(600)
        await pg.evaluate("document.querySelectorAll('#modal [data-act=close]').forEach(b=>b.click())")
    except Exception: pass
    return {"wb_frame_p50_ms": r and round(r["p50"], 1), "wb_frame_p95_ms": r and round(r["p95"], 1), "wb_long_frames": r and r["long"], "wb_frames": r and r["frames"], "wb_ink_ticks": r and r["ink"],
            "wb_script_ms_per_s": round(script), "wb_redraws_per_s": r and round(r["renders"], 2), "wb_ink_area": r and round(r["inkArea"], 2), "wb_idle_writes": idle and idle["writes"]}

async def measure_old(pg, secs=SECS):
    await pg.evaluate("(()=>{const k='rotn_prefs';localStorage.setItem(k,JSON.stringify({...JSON.parse(localStorage.getItem(k)||'{}'),wbOn:false}))})()")
    await pg.evaluate(START.replace("wbOn:true", "wbOn:false")); await pg.wait_for_timeout(400)
    await pg.click("#modal [data-act=ev][data-c=fight]"); await pg.wait_for_timeout(1200)
    r = await pg.evaluate(OLD, secs)
    return {"old_frame_p50_ms": r and round(r["p50"], 1), "old_frame_p95_ms": r and round(r["p95"], 1), "old_redraws_per_s": r and round(r["renders"], 2)}

async def main():
    fails, out, errs = [], {}, []
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--no-sandbox"])
        async def page(tag, rate, rm=False, saver=False, atb=True):
            ctx = await b.new_context(viewport={"width": 412, "height": 915}, device_scale_factor=3, has_touch=True, is_mobile=True, user_agent=UA, reduced_motion="reduce" if rm else "no-preference")
            if saver: await ctx.add_init_script("try{const k='rotn_prefs';localStorage.setItem(k,JSON.stringify({...JSON.parse(localStorage.getItem(k)||'{}'),battSaver:true}))}catch(e){}")
            pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200])); pg.set_default_timeout(120000)
            await pg.goto(f"http://localhost:{PORT}/index.html?released&nosamples&{'atb' if atb else 'noatb'}&notut&net=bc&tb&p=wbperf{tag}"); await pg.wait_for_selector(".press", timeout=180000)
            await pg.click(".press"); await pg.wait_for_timeout(300); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", "Perf"); await pg.click("#begin"); await pg.wait_for_timeout(2500)
            cdp = await ctx.new_cdp_session(pg); await cdp.send("Performance.enable"); await cdp.send("Emulation.setCPUThrottlingRate", {"rate": rate})
            return ctx, pg, cdp
        for tag, rate, rm, saver in [("full", 1, False, False), ("slow", RATE, False, False), ("still", RATE, True, True)]:
            c1, p1, d1 = await page(tag + "old", rate, rm, saver, atb=False)
            old = await measure_old(p1); await c1.close()
            c2, p2, d2 = await page(tag, rate, rm, saver)
            r = await measure(p2, d2); await c2.close()
            out[tag] = {**r, **old}
            print(tag, json.dumps(out[tag]))
        await b.close()
    for tag, o in out.items():
        if o.get("wb_frame_p50_ms") is None: fails.append(f"{tag}: the fight didn't run on the bar"); continue
        if o["wb_redraws_per_s"] > 5: fails.append(f"{tag}: {o['wb_redraws_per_s']} full redraws a second > 5")
        if o["wb_idle_writes"]: fails.append(f"{tag}: the bars wrote {o['wb_idle_writes']} times while nothing moved")
        if o["wb_ink_area"] > 1.5 ** 2 / 9 + 0.01: fails.append(f"{tag}: the ink canvas is {o['wb_ink_area']} of the screen's pixels")
        k = 1.0 if tag == "still" else 1.3
        if o["wb_frame_p50_ms"] > 17.5 and o["wb_frame_p50_ms"] > (o["old_frame_p50_ms"] or 0) * k * SCALE: fails.append(f"{tag}: median frame {o['wb_frame_p50_ms']} ms (old fight {o['old_frame_p50_ms']} ms x {k})")
    if not out["full"]["wb_ink_ticks"]: fails.append("full: the ink strokes never drew")
    if out["still"]["wb_ink_ticks"]: fails.append(f"reduce motion + Battery saver: ink strokes still drew ({out['still']['wb_ink_ticks']})")
    if errs: fails.append("page errors: " + " | ".join(errs[:3]))
    print(json.dumps({"rate": RATE, **out}))
    print("warbeat perf ok" if not fails else "WARBEAT PERF FAILED:\n  " + "\n  ".join(fails))
    sys.exit(1 if fails else 0)

if __name__ == "__main__": asyncio.run(main())
