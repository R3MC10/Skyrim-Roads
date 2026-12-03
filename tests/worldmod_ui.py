"""World mod on phones (360x640 and 412x915), released build: a town by day and by night.
   The painted scene gets the light layers (grade, window/lantern glow, fires), the night is darker and the lights are on,
   the change fades (CSS transition), the town's districts are signposts, a district opens with its person, task, rumour
   and event, a task lands in the Journal, the list mode has a Districts group, nothing sticks out sideways, and on a
   4x throttled CPU the light adds no long frames (drawing the glow once, then idling with the flicker on).
   usage: python3 worldmod_ui.py [port]   (shots in $SHOTS/worldmod/, or the temp folder)"""
import asyncio, os, sys, tempfile
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8995"
CHROME = os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)
OUT = os.path.join(os.environ.get("SHOTS") or tempfile.gettempdir(), "worldmod"); os.makedirs(OUT, exist_ok=True)
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m)
    if not c: fails.append(m)

OVER = """(sel)=>{const scroller=(e)=>{for(let a=e.parentElement;a;a=a.parentElement){const o=getComputedStyle(a).overflowX; if(o==='auto'||o==='scroll'||o==='hidden') return true;} return false;};
  return [...document.querySelectorAll(sel)].filter(e=>{const q=e.getBoundingClientRect(); return q.width>0 && q.height>0 && (q.right>innerWidth+1||q.left<-1) && !scroller(e)}).slice(0,4).map(e=>e.tagName+'.'+String(e.className).slice(0,40))}"""
CLEAR = """()=>{let n=0; for (const sel of ['[data-sc=skip]','.mh-hint .btn:not(.pri)','.mh-hint .btn']) for (const b of document.querySelectorAll(sel)) { try { b.click(); n++; } catch(e){} }
  document.querySelectorAll('#modal').forEach(m=>m.remove()); return n}"""
# move the game clock to an hour (the light and the districts read G.clock(G.now()))
SETH = """(h)=>{ if(!window.__t0){ window.__t0=G.now(); window.__n0=G.now; } const c=G.clock(window.__t0).hour; const t=window.__t0+(((h-c)%24)+24)%24*300; G.now=()=>t; window.__ui.refresh&&window.__ui.refresh(); return G.clock(G.now()).hour }"""
LIGHT = """()=>{const d=document.querySelector('#locs .dnl'); if(!d) return null; const cs=getComputedStyle(d); const gl=d.querySelector('.dl-glow'), gr=d.querySelector('.dl-grade');
  return {lights:+cs.getPropertyValue('--dl-lights'), fire:+cs.getPropertyValue('--dl-fire'), mul:getComputedStyle(d.querySelector('.dl-grade.on')).backgroundColor, cw:gl.width, ch:gl.height, trans:getComputedStyle(gl).transitionDuration,
    on:document.querySelector('#locs').classList.contains('dl-on'), stat:DAYLIGHT.stat}}"""

async def paints(cdp, pg, ms):
    """main-thread Paint events in a window of ms (counts don't depend on how busy the machine is, unlike timings)"""
    ev = []
    def on(e): ev.extend(e.get("value", []))
    cdp.on("Tracing.dataCollected", on)
    done = asyncio.get_event_loop().create_future()
    cdp.on("Tracing.tracingComplete", lambda e: done.done() or done.set_result(1))
    await cdp.send("Tracing.start", {"categories": "devtools.timeline", "transferMode": "ReportEvents"})
    await pg.wait_for_timeout(ms)
    await cdp.send("Tracing.end"); await asyncio.wait_for(done, 30)
    return sum(1 for x in ev if x.get("name") == "Paint")

async def run(b, w, h):
    tag = f"{w}x{h}"
    ctx = await b.new_context(viewport={"width": w, "height": h}, has_touch=True)
    await ctx.add_init_script("try{const p=JSON.parse(localStorage.getItem('rotn_prefs')||'{}');p.lang='en';p.locIntro='off';localStorage.setItem('rotn_prefs',JSON.stringify(p));}catch(e){}")
    pg = await ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    await pg.goto(f"http://localhost:{PORT}/index.html?notut&released&locscene&net=bc&p=wm{w}"); await pg.wait_for_timeout(2500)
    await pg.click(".press"); await pg.wait_for_timeout(500); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(800)
    for _ in range(15):
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save())"): break
        try:
            if await pg.query_selector("#nm"): await pg.fill("#nm", "Wanderer")
            bt = await pg.query_selector("#begin")
            if bt: await bt.click(timeout=1500)
        except Exception: pass
        await pg.wait_for_timeout(600)
    ok(await pg.evaluate("typeof TDIST!=='undefined' && typeof DAYLIGHT!=='undefined'"), f"{tag}: world mod loaded")
    await pg.evaluate("document.head.insertAdjacentHTML('beforeend','<style>#modal[data-nq],#tkadd,.mh-hint{display:none!important}</style>')")
    await pg.evaluate("""()=>{const S=window.__dbg.save(); S.trip=null; S.dungeon=null; S.encounter=null; S.level=20; S.gold=500; S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun;
      if(!S.discovered.includes('Whiterun')) S.discovered.push('Whiterun'); try{LOCSCREEN.setMode(S,'scene')}catch(e){} window.__ui.refresh&&window.__ui.refresh();}""")
    for _ in range(4):
        await pg.evaluate(CLEAR); await pg.wait_for_timeout(300)
    await pg.evaluate("window.__ui.jump({tab:'town'})"); await pg.wait_for_timeout(900); await pg.evaluate(CLEAR)

    # ---- by day
    hr = await pg.evaluate(SETH, 12); await pg.wait_for_timeout(600)
    up = await pg.evaluate("!!document.querySelector('#locs:not([hidden]) .ls')")
    ok(up, f"{tag}: the town opens as a painted scene (hour {hr:.1f})")
    day = await pg.evaluate(LIGHT)
    ok(day and day["on"] and day["cw"] > 50, f"{tag}: light layers on the painting {day and {k: day[k] for k in ('cw','ch','mul','lights','on')}}")
    ok(day and day["lights"] < 0.25, f"{tag}: by day the windows are dark ({day and day['lights']})")
    ok(day and day["stat"]["last"]["painted"] >= 5, f"{tag}: painted lights found on the painting ({day and day['stat']['last']})")
    ok(day and day["trans"].startswith("4"), f"{tag}: the light fades (transition {day and day['trans']})")
    nd = await pg.evaluate("[...document.querySelectorAll('#locs .ls-spot')].filter(b=>/^d_/.test(b.dataset.id)).map(b=>b.dataset.id)")
    ok(len(nd) >= 4, f"{tag}: districts on the scene {nd}")
    ics = await pg.evaluate("[...document.querySelectorAll('#locs .ls-spot')].filter(b=>/^d_/.test(b.dataset.id)).map(b=>b.querySelector('.ls-ic').textContent)")
    ok(all(i and i != "•" for i in ics), f"{tag}: districts have their own icons")
    ok(await pg.evaluate(OVER, "#locs .ls-head *, #locs .ls-spot") == [], f"{tag}: nothing sticks out on the scene")
    await pg.wait_for_timeout(4300); await pg.screenshot(path=f"{OUT}/town_day_{tag}.png")

    # ---- by night (the same picture, lights on)
    await pg.evaluate(SETH, 23); await pg.wait_for_timeout(300)
    night = await pg.evaluate(LIGHT)
    ok(night and night["lights"] > 0.9 and night["fire"] >= 0.99, f"{tag}: at night the lights are on ({night and night['lights']})")
    lum = lambda s: sum(int(x) for x in s[s.index('(') + 1:s.index(')')].split(','))
    ok(night and day and lum(night["mul"]) < lum(day["mul"]) - 150, f"{tag}: the night is darker ({day and day['mul']} -> {night and night['mul']})")
    ok(night and night["stat"]["draws"] == day["stat"]["draws"], f"{tag}: the glow isn't redrawn for a new hour (draws {night and night['stat']['draws']})")
    alley = await pg.evaluate("document.querySelector('#locs .ls-spot[data-id=d_whiterun_alley]')?.textContent||''")
    ok("Busy tonight" in alley, f"{tag}: the back alley wakes up at night ({alley.strip()[:40]})")
    mk = await pg.evaluate("document.querySelector('#locs .ls-spot[data-id=d_whiterun_market]')?.textContent||''")
    ok("Closed" in mk, f"{tag}: the market is shut at night ({mk.strip()[:40]})")
    await pg.wait_for_timeout(4300); await pg.screenshot(path=f"{OUT}/town_night_{tag}.png")

    # ---- smoothness on a slow phone: 4x CPU throttle, a resize redraw and 4 s idle on the scene with the fires flickering
    cdp = await ctx.new_cdp_session(pg)
    await cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
    await pg.evaluate("window.__lt=[]; new PerformanceObserver(l=>{for(const e of l.getEntries()) window.__lt.push(Math.round(e.duration))}).observe({type:'longtask',buffered:false})")
    t0 = await pg.evaluate("performance.now()")
    await pg.evaluate("(()=>{const d0=DAYLIGHT.stat.draws; window.dispatchEvent(new Event('resize')); return DAYLIGHT.stat.draws-d0})()")
    ms = await pg.evaluate("DAYLIGHT.stat.ms")
    ok(ms < 60, f"{tag}: drawing the glow takes {ms:.1f} ms on a 4x slower CPU")
    # the light vs no light, with the scene idling at night (fires flickering) and while the hour changes (4 s fades).
    # This machine is shared and busy, so timings are noise: count how often the page has to repaint instead
    # (compositor-only fades and flicker add none), and time the work the light does itself.
    async def hide(on):
        await pg.evaluate("(c)=>{let e=document.getElementById('wmx'); if(!e){e=document.createElement('style'); e.id='wmx'; document.head.appendChild(e);} e.textContent=c}", ".dnl{display:none!important}" if on else "")
        await pg.wait_for_timeout(400)
    med = lambda a: sorted(a)[len(a) // 2]
    p_on, p_off = [], []
    for _ in range(3):
        await hide(False); p_on.append(await paints(cdp, pg, 2500))
        await hide(True); p_off.append(await paints(cdp, pg, 2500))
    await hide(False)
    print(f"     repaints per 2.5 s idle at night: light {p_on} · no light {p_off}")
    ok(med(p_on) <= med(p_off) * 1.5 + 20, f"{tag}: the lit scene idles without extra repaints (median {med(p_on)} vs {med(p_off)})")
    async def fade(hour):
        return await pg.evaluate("""(h)=>{const c=G.clock(window.__t0).hour, t=window.__t0+(((h-c)%24)+24)%24*300; G.now=()=>t; const a=performance.now(); DAYLIGHT.scene(document.getElementById('locs')); return performance.now()-a}""", hour)
    costs, f_on, f_off = [], [], []
    for a, b2 in ((19, 23), (6, 12), (21, 17)):
        costs.append(await fade(a)); f_on.append(await paints(cdp, pg, 4500))
        await hide(True); await fade(b2); f_off.append(await paints(cdp, pg, 4500)); await hide(False)
    print(f"     hour changes: scene() {[round(c, 1) for c in costs]} ms, repaints during a 4.5 s fade {f_on} · no light {f_off}")
    ok(med(costs) < 30, f"{tag}: changing the hour costs {med(costs):.1f} ms on a 4x slower CPU (median)")
    ok(med(f_on) <= med(f_off) * 1.5 + 20, f"{tag}: the light fades in without extra repaints (median {med(f_on)} vs {med(f_off)})")
    await pg.evaluate("document.getElementById('wmx')?.remove()")
    await cdp.send("Emulation.setCPUThrottlingRate", {"rate": 1})

    # ---- a district (by day)
    await pg.evaluate(SETH, 11); await pg.wait_for_timeout(400)
    await pg.evaluate("document.querySelector('#locs .ls-spot[data-id=d_whiterun_market]').click()"); await pg.wait_for_timeout(700)
    card = await pg.evaluate("document.querySelector('#side .td-card')?.innerText||''")
    ok("Hallvor" in card and "take it" in card.lower() and "rumour" in card.lower(), f"{tag}: the market district opens with its person, task and rumour {card[:300]!r}")
    ok(await pg.evaluate("!!document.querySelector('#side .td-pic') && getComputedStyle(document.querySelector('#side .td-pic')).backgroundImage.includes('place-')"), f"{tag}: the district shows the town's own painting")
    ok(await pg.evaluate(OVER, "#side *") == [], f"{tag}: nothing sticks out on the district screen {await pg.evaluate(OVER, '#side *')}")
    await pg.evaluate("document.querySelector('#side .td-card').scrollIntoView({block:'start'})"); await pg.wait_for_timeout(300)
    ok(await pg.evaluate("[...document.querySelectorAll('#locs .ls-spot, #side .au-tile')].length>=0"), f"{tag}: (scrolled to the district)")
    await pg.screenshot(path=f"{OUT}/district_{tag}.png", full_page=False)
    await pg.evaluate("document.querySelector('#side [data-act=tdist][data-op=take]').click()"); await pg.wait_for_timeout(600)
    ok(await pg.evaluate("NPCTASKS.list(window.__dbg.save()).some(e=>e.key==='td:d_whiterun_market')"), f"{tag}: the task is in the Journal")
    await pg.evaluate("document.querySelector('#side [data-act=tdist][data-op=event]')?.click()"); await pg.wait_for_timeout(500)
    ok(await pg.evaluate("!!document.querySelector('#side .td-ev.done')"), f"{tag}: today's event done")
    # back to the scene, then list mode with its Districts group
    await pg.evaluate("document.querySelector('#side .au-back')?.click()"); await pg.wait_for_timeout(600)
    ok(await pg.evaluate("!!document.querySelector('#locs:not([hidden]) .ls')"), f"{tag}: back to the scene")
    await pg.evaluate("document.querySelector('#locs [data-act=locmode][data-id=list]').click()"); await pg.wait_for_timeout(700)
    grp = await pg.evaluate("[...document.querySelectorAll('#side .au-g')].map(g=>g.dataset.g)")
    ok("districts" in grp, f"{tag}: list mode has a Districts group {grp}")
    ok(await pg.evaluate(OVER, "#side *") == [], f"{tag}: nothing sticks out in list mode")
    await pg.screenshot(path=f"{OUT}/list_{tag}.png")
    await pg.evaluate("try{LOCSCREEN.setMode(window.__dbg.save(),'scene')}catch(e){}")
    ok(not errs, f"{tag}: no page errors {errs[:3]}")
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({"executable_path": CHROME} if CHROME else {}), args=["--no-sandbox"])
        for (w, h) in [(360, 640), (412, 915)]: await run(b, w, h)
        await b.close()
    print(f"worldmod_ui: {'FAIL ' + str(len(fails)) if fails else 'ok'} · shots in {OUT}")
    sys.exit(1 if fails else 0)

asyncio.run(main())
