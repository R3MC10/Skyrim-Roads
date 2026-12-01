"""First-time vs second-time cost of fight actions on a slow phone [fightwarm].
Usage: python firsttime_ui.py PORT [OUT_JSON]   (360x800 @2x, CPU x4 like perf_ui.py; PERF_Q adds URL params, e.g. "&nowarm=1")
A fresh page load, then a road fight. Each action is done twice in the same fight; for each try we record the worst long task
and the summed long-task time in the window after the tap, plus the top game functions of a CPU profile of the FIRST try.
Mini-games are on (?games) and just time out by themselves (a Miss), so their first build is measured too.
Prints a table: action | first worst/sum ms | second worst/sum ms."""
import asyncio, sys, os, json
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(__file__))
_argv = sys.argv; sys.argv = sys.argv[:2]
from perf_ui import top_self, top_total, INIT as PINIT
sys.argv = _argv

PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
OUT = sys.argv[2] if len(sys.argv) > 2 else None
RATE = float(os.environ.get("PERF_RATE", "4"))
URL = f"http://localhost:{PORT}/index.html?net=bc&notut&games&p=firsttime" + os.environ.get("PERF_Q", "")
WIN = int(os.environ.get("FT_WIN", "2600"))

# long tasks starting after t0 (ms since page start)
LONG = """(t0) => { const l = __perf.long.filter((e) => e[0] >= t0).map((e) => e[1]); return { worst: Math.round(Math.max(0, ...l)), sum: Math.round(l.reduce((a, b) => a + b, 0)), n: l.length }; }"""
NOW = "performance.now()"
# do one action: returns a short status. kinds: tab:<magic|items>, back, act:<prefix> (first enabled action whose id starts so), end
DO = """(k) => { try { const tbf = document.getElementById('tbf'); if (!tbf) return 'nofight';
  const back = () => { const b = tbf.querySelector('.tbact.back'); b && b.click(); };
  if (k === 'back') { back(); return 'ok'; }
  if (k.startsWith('tab:')) { back(); const b = tbf.querySelector(`[data-tbm=${k.slice(4)}]`); if (!b) return 'notab'; b.click(); return 'ok'; }
  if (k === 'end') { back(); const b = tbf.querySelector('[data-tba=end]'); if (!b) return 'noend'; b.click(); return 'ok'; }
  if (k.startsWith('act:')) { const want = k.slice(4).split('|');
    const pick = () => [...document.querySelectorAll('#tbf [data-tba]:not([disabled])')].find((b) => want.some((w) => b.dataset.tba === w || b.dataset.tba.startsWith(w)));
    let b = pick(); if (!b) { for (const m of ['magic', 'items']) { back(); const t = document.querySelector(`#tbf [data-tbm=${m}]`); t && t.click(); b = pick(); if (b) break; } }
    if (!b) return 'none:' + [...document.querySelectorAll('#tbf [data-tba]')].map((x) => x.dataset.tba).join(',');
    const id = b.dataset.tba; b.click();
    const t = document.querySelector('#tbf.fc-aiming .tbu.foe, #tbf .fc-tgt'); t && t.click();
    return 'ok:' + id; }
  return 'bad'; } catch (e) { return 'err ' + e; } }"""
FIX = """() => { const f = window.__dbg && window.__dbg.tb && window.__dbg.tb(); return !!document.getElementById('tbf'); }"""

ACTIONS = [   # (power attack, Oakflesh, Conjure Familiar and shouts aren't offered to this test hero, so they aren't timed)
  ("open Magic", "tab:magic"), ("open Items", "tab:items"), ("sword attack", "act:attack"),
  ("Flames (Destruction)", "act:flames|spell:flames"), ("Healing (Restoration)", "act:healing|spell:healing"),
  ("Fury (Illusion)", "act:fury|spell:fury|courage|spell:courage"), ("potion", "act:potion|item:potion|use:potion"),
  ("end turn (foes act)", "end"),
]

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--no-sandbox"] + os.environ.get("PERF_ARGS", "").split())
        ctx = await b.new_context(viewport={"width": 360, "height": 800}, device_scale_factor=2, has_touch=True)
        pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.add_init_script(PINIT)
        await pg.goto(URL); await pg.wait_for_selector(".press")
        await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", "Probe"); await pg.click("#begin"); await pg.wait_for_timeout(1500)
        await pg.evaluate("""()=>{ document.querySelectorAll('#modal').forEach(m=>m.remove()); const S=window.__dbg.save(); S.level=14; S.gold=900;
          S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; G.give(S,'iron_sword'); G.give(S,'potion_health',4);
          for (const k of ['Destruction','Restoration','Alteration','Conjuration','Illusion']) if (S.skills[k]) S.skills[k].lvl=Math.max(S.skills[k].lvl,40);
          S.spells=Array.from(new Set([...(S.spells||[]),'flames','healing','oakflesh','conjure_familiar','fury','courage']));
          
          S.magicka = 300; Store.save(S); }""")
        await pg.wait_for_timeout(800); await pg.close()
        # the measured run: a fresh page load (nothing cached in memory)
        pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.add_init_script(PINIT)
        cdp = await ctx.new_cdp_session(pg)
        await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", {"interval": 200})
        await cdp.send("Emulation.setCPUThrottlingRate", {"rate": RATE})
        await pg.goto(URL, wait_until="commit"); await pg.wait_for_selector(".press", timeout=90000)
        await pg.wait_for_timeout(1000)
        await pg.click(".press"); await pg.wait_for_selector(".mi[data-t=continue]"); await pg.click(".mi[data-t=continue]")
        await pg.wait_for_timeout(5000)
        # a road encounter approaches (the warm-up gets its idle slices here, as on a real trip)
        await pg.evaluate("""()=>{ document.querySelectorAll('#modal').forEach(m=>m.remove()); const S=window.__dbg.save(); G.setHealth(S,G.maxHealth(S)); S.dungeon=null; S.trip=null;
          S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; S.location=null; G.startTrip(S,'Riverwood',WORLD.places.Riverwood.slice(0,2)); }""")
        await pg.wait_for_timeout(int(os.environ.get("FT_TRAVEL", "4000")))
        # the encounter card shows (its own cost, not counted), the player reads it for a moment, then taps Fight
        await pg.evaluate("""()=>{ const S=window.__dbg.save(); const d=ENC.byId.banditToll; S.trip.status='event';
          S.trip.event={id:d.id,title:d.title,enc:true,...d.make(S,ENC.ctx(S))}; window.__dbg.openEvent(); }""")
        await pg.wait_for_selector("#modal [data-act=ev][data-c=fight]")
        await pg.wait_for_timeout(int(os.environ.get("FT_READ", "2500")))
        print("warm-up:", await pg.evaluate("()=>typeof FIGHTWARM!=='undefined'?JSON.stringify(FIGHTWARM.stats()):'none'"), flush=True)
        await pg.evaluate("""()=>{ window.__stageAt=0; const mo=new MutationObserver(()=>{ if(!__stageAt && document.querySelector('#tbf .fscene canvas')){ __stageAt=performance.now(); mo.disconnect(); } }); mo.observe(document.documentElement,{childList:true,subtree:true}); }""")
        t_enter = await pg.evaluate(NOW)
        await cdp.send("Profiler.start")
        await pg.click("#modal [data-act=ev][data-c=fight]")
        try: await pg.wait_for_selector("#tbf", timeout=30000)
        except Exception:
            await pg.screenshot(path="/tmp/ft_nofight.png"); print("ERRS", errs[:6]); print("no #tbf; modal:", await pg.evaluate("()=>{const m=document.querySelector('#modal'); return m? m.innerText.slice(0,300):'no modal'}")); raise
        await pg.wait_for_timeout(3000)
        enter = await pg.evaluate(LONG, t_enter)
        t_stage = await pg.evaluate("()=>__stageAt")
        vis = await pg.evaluate("(t0)=>{ const l=__perf.long.filter((e)=>e[0]+e[1]>t0).map((e)=>e[0]+e[1]-Math.max(e[0],t0)); return { worst: Math.round(Math.max(0,...l)), sum: Math.round(l.reduce((a,b)=>a+b,0)), n: l.length, wait: Math.round(t0-%d) }; }" % 0, t_stage)
        vis["wait"] = round(t_stage - t_enter)
        print("visible (after the stage shows):", vis, flush=True)
        epr = (await cdp.send("Profiler.stop"))["profile"]
        print("ENTER self:"); [print(f"    {ms:6} {pc:5}%  {k}") for ms, pc, k in top_self(epr, 25)]
        print("ENTER total:"); [print(f"    {ms:6}  {k}") for ms, k in top_total(epr, 40)]
        etl = await pg.evaluate("(t0)=>__perf.long.filter(e=>e[0]>=t0).map(e=>[Math.round(e[0]-t0),Math.round(e[1])])", t_enter)
        print("ENTER long tasks [start,dur]:", etl)
        rows = [("enter the fight", enter, None, []), ("  ...once the stage shows", vis, None, [])]
        print("enter:", enter, "t_enter", round(t_enter), flush=True)
        print("after:", await pg.evaluate("()=>JSON.stringify({warm: typeof FIGHTWARM!=='undefined'?FIGHTWARM.stats():null, gl: typeof GLR!=='undefined'?GLR.stats():null, bs: (document.querySelector('[data-bs]')||{dataset:{}}).dataset.bs})"), flush=True)

        async def mytrn():   # wait until it's my turn again (foes done, mini-game closed)
            for _ in range(60):
                ok = await pg.evaluate("()=>!!document.querySelector('#tbf [data-tba]:not([disabled])') && !document.querySelector('.mgame, .mg, [class*=minigame]')")
                if ok: return
                await pg.wait_for_timeout(250)

        async def one(kind, prof=False):
            await mytrn()
            await pg.evaluate("()=>{ const S=window.__dbg.save(); S.magicka=Math.max(S.magicka||0,300); }")
            t0 = await pg.evaluate(NOW)
            if prof: await cdp.send("Profiler.start")
            st = await pg.evaluate(DO, kind)
            await pg.wait_for_timeout(WIN)
            top = []
            if prof:
                pr = (await cdp.send("Profiler.stop"))["profile"]; top = top_self(pr, 8)
            return st, await pg.evaluate(LONG, t0), top

        for label, kind in ([] if os.environ.get("FT_ENTER_ONLY") else ACTIONS):
            s1, a, top = await one(kind, prof=True)
            if kind.startswith("tab:"): await pg.evaluate(DO, "back")
            s2, c, _ = await one(kind)
            if kind.startswith("tab:"): await pg.evaluate(DO, "back")
            print(f"{label:24} first {a['worst']:5}/{a['sum']:5}  second {c['worst']:5}/{c['sum']:5}   [{s1} | {s2}]", flush=True)
            for ms, pc, k in top[:4]: print(f"      {ms:6} {pc:5}%  {k}")
            rows.append((label, a, c, top, s1))
            # keep the hero alive and the fight going
            await pg.evaluate("()=>{ const S=window.__dbg.save(); G.setHealth(S,G.maxHealth(S)); }")
        print("\nACTION                     FIRST worst/sum ms   SECOND worst/sum ms")
        for r in rows:
            a, c = r[1], r[2]
            print(f"{r[0]:26} {a['worst']:6}/{a['sum']:6}        " + (f"{c['worst']:6}/{c['sum']:6}" if c else "-"))
        print("errors", errs[:5])
        if OUT: json.dump({"rows": [{"label": r[0], "first": r[1], "second": r[2], "top": r[3], "status": r[4] if len(r) > 4 else ""} for r in rows], "errors": errs[:5]}, open(OUT, "w"), indent=1)
        await b.close()
asyncio.run(main())
