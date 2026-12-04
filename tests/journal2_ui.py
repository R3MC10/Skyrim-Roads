# The new-player Journal (journal2.js) on the released game: a mid-game hero with the main story, side and companion
# quests, a faction quest, notice-board jobs (one ready to hand in) and lodge bounties, at 360x640, 412x915 and 1280x800,
# in English and Polish. Checks: five tabs, type banners, the ready job on top, readable sizes (13 px+ text, 44 px taps),
# no sideways scrolling, "What should I do now?", Show the way (tracks it, lights the way, opens the map), hand-in at the
# giver from the Journal, the first-time hint, empty states, and keys 1–5 on PC.
#   python3 journal2_ui.py PORT          (screenshots go to $SHOTS or the temp folder; never commit them)
import asyncio, sys, os, tempfile
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
OUT = (os.environ.get("SHOTS") or os.path.join(tempfile.gettempdir(), "rotn_shots")).rstrip("/") + "/journal2_"
os.makedirs(os.path.dirname(OUT), exist_ok=True)
fails = []
def ok(c, m):
    print(("ok  " if c else "FAIL") + " " + m)
    if not c: fails.append(m)

SETUP = """() => { const S = window.__dbg.save(); const out = [];
  S.level = 18; S.location = 'Whiterun'; [S.x, S.y] = WORLD.places.Whiterun; S.trip = null; S.gold = 2000; QUESTS.ensure(S);
  try { if (typeof NCQ !== 'undefined' && NCSTORY.MAIN) NCQ.start(S, NCSTORY.MAIN); } catch (e) { out.push('main ' + e.message); }
  const ids = Object.keys(NCSIDE.Q), fac = ids.filter((i) => NCSIDE.Q[i].fac).slice(0, 1), side = ids.filter((i) => !NCSIDE.Q[i].fac).slice(0, 3), comp = ids.filter((i) => /^sq:comp:/.test(i)).slice(0, 1);
  for (const id of [...fac, ...side, ...comp]) { try { NCSIDE.startQ(S, id); } catch (e) { out.push(id + ' ' + e.message); } }
  for (const j of TOWNS.jobsAt(S, 'Whiterun')) TOWNS.takeJob(S, j.id);
  S.location = 'Riverwood'; for (const j of TOWNS.jobsAt(S, 'Riverwood')) TOWNS.takeJob(S, j.id); S.location = 'Whiterun';
  const dj = S.jobs.find((j) => j.type === 'deliver' && j.town === 'Whiterun'); if (dj) dj.ready = 1;
  for (const o of HUNTMOD.offers(S, 'Whiterun').slice(0, 2)) HUNTMOD.take(S, o.key);
  S.ux = {}; S.sv = { food: 90, drink: 90, rest: 90, wet: 0, t: G.now() };
  Store.save(S); return { jobs: S.jobs.length, ready: dj ? dj.id : null, err: out }; }"""

async def skipScenes(pg):
    await pg.wait_for_timeout(1500)
    for _ in range(14):
        sk = await pg.query_selector(".sc-skip, [data-sc=skip], #modal [data-act=close]")
        if not sk: await pg.wait_for_timeout(250); continue
        try: await sk.click(timeout=1500)
        except Exception: pass
        await pg.wait_for_timeout(400)
    await pg.evaluate("document.querySelectorAll('#modal, .intro, .sc-over').forEach(m=>m.remove()); document.querySelectorAll('.toast,#tkadd').forEach(e=>e.remove())")

async def boot(b, w, h, lang):
    mobile = w < 700
    ctx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2, is_mobile=mobile, has_touch=mobile)
    await ctx.add_init_script("if(!localStorage.getItem('rotn_prefs'))localStorage.setItem('rotn_prefs',JSON.stringify({lang:'%s'}));" % lang)
    pg = await ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    url = f"http://localhost:{PORT}/index.html?notut&released&nosamples&p=j2{w}{lang}"
    await pg.goto(url); await pg.wait_for_selector(".press", timeout=30000); await pg.wait_for_timeout(800)
    await pg.click(".press"); await pg.wait_for_timeout(500); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(800)
    for _ in range(15):
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save())"): break
        try:
            if await pg.query_selector("#nm"): await pg.fill("#nm", "Jora")
            bt = await pg.query_selector("#begin")
            if bt: await bt.click(timeout=1500)
        except Exception: pass
        await pg.wait_for_timeout(600)
    await pg.evaluate("() => { const S = window.__dbg.save(); if (S.intro) S.intro.done = true; Store.save(S); }")
    await pg.wait_for_timeout(800)
    await pg.goto(url); await pg.wait_for_selector(".press", timeout=30000); await pg.wait_for_timeout(800)
    await pg.click(".press"); await pg.wait_for_timeout(600)
    await pg.click(".mi[data-t=continue]"); await pg.wait_for_timeout(3000)
    await skipScenes(pg)
    return ctx, pg, errs

async def tab(pg, t):
    await pg.evaluate("()=>{window.__ui.go('log'); document.querySelectorAll('.toast,#tkadd').forEach(e=>e.remove());}"); await pg.wait_for_timeout(250)
    await pg.evaluate(f"()=>document.querySelector('[data-act=jtab][data-id={t}]').click()"); await pg.wait_for_timeout(350)

SIZES = """() => { const bad = [], side = document.querySelector('#side');
  const px = (e) => parseFloat(getComputedStyle(e).fontSize);
  for (const e of side.querySelectorAll('.jq-next, .jq-meta span, .jq-ban, .jq-more summary, .jq-t small, .jq-tab, .jq-what p, .jq-hint p, .jq-empty p')) if (e.offsetParent && px(e) < 13) bad.push('text ' + e.className + ' ' + px(e));
  for (const e of side.querySelectorAll('.jq-btns .btn, .jq-tab, .jq-more summary, .jq-whatb')) { const r = e.getBoundingClientRect(); if (e.offsetParent && r.height < 43.5) bad.push('tap ' + e.className + ' ' + r.height); }
  const ow = (e) => { const r = e.getBoundingClientRect(); return [...e.querySelectorAll('*')].filter((k) => { const q = k.getBoundingClientRect(); return k.offsetParent && q.width > 0 && (q.right > r.right + 2 || q.left < r.left - 2); }).map((k) => k.className || k.tagName).slice(0, 2); };
  const over = [...side.querySelectorAll('.jq')].map(ow).filter((x) => x.length);
  return { bad: bad.slice(0, 6), over, wide: document.documentElement.scrollWidth > innerWidth + 1 }; }"""

async def run(b, w, h, lang):
    tag = f"{w}x{h} {lang}"
    pl = lang == "pl"
    ctx, pg, errs = await boot(b, w, h, lang)
    st = await pg.evaluate(SETUP)
    ok(st["jobs"] >= 5 and st["ready"], f"[{tag}] a mid-game hero with {st['jobs']} jobs (one ready) {st['err'][:2]}")
    await skipScenes(pg)
    await tab(pg, "main")
    tabs = await pg.evaluate("[...document.querySelectorAll('#side .jq-tab')].map(b=>b.dataset.id).join()")
    ok(tabs == "main,side,jobs,fac,done", f"[{tag}] five tabs: {tabs}")
    t = await pg.evaluate("document.querySelector('#side').innerText")
    ok(("GŁÓWNA HISTORIA" if pl else "MAIN STORY") in t.upper(), f"[{tag}] the main story's banner")
    ok(("Jak działa Dziennik" if pl else "How the Journal works") in t, f"[{tag}] the first-time hint")
    z = await pg.evaluate(SIZES); ok(not z["bad"] and not len(z["over"]) and not z["wide"], f"[{tag}] main: readable, 44 px taps, nothing sideways {z}")
    await pg.screenshot(path=f"{OUT}{w}_{lang}_main.png")
    # What should I do now?
    await pg.evaluate("()=>document.querySelector('[data-act=jwhat][data-id=\"1\"]').click()"); await pg.wait_for_timeout(300)
    wt = await pg.evaluate("document.querySelector('.jq-what')?.innerText || ''")
    ok(len(wt) > 20, f"[{tag}] What should I do now? suggests: {wt[:90]!r}")
    await pg.evaluate("()=>document.querySelector('[data-act=jwhat][data-id=\"0\"]').click()"); await pg.wait_for_timeout(200)
    # dismiss the hint
    await pg.evaluate("()=>document.querySelector('[data-act=jhint]').click()"); await pg.wait_for_timeout(300)
    ok(not await pg.query_selector("#side .jq-hint"), f"[{tag}] the hint goes away for good")
    for tb in ["side", "jobs", "fac", "done"]:
        await tab(pg, tb)
        z = await pg.evaluate(SIZES); ok(not z["bad"] and not len(z["over"]) and not z["wide"], f"[{tag}] {tb}: readable, 44 px taps, nothing sideways {z}")
        await pg.screenshot(path=f"{OUT}{w}_{lang}_{tb}.png")
        if tb == "side":
            ok(await pg.query_selector("#side .jq-side") is not None, f"[{tag}] side quests on parchment")
        if tb == "fac":
            ok(await pg.query_selector("#side .jq-fac[style*='--fc']") is not None, f"[{tag}] a faction quest in its colours")
        if tb == "jobs":
            first = await pg.evaluate("(()=>{const c=document.querySelector('#side .jq'); return c ? c.className + '|' + c.innerText : ''})()")
            ok("jq-ready" in first and ("ZLECENIE" if pl else "JOB") in first.upper(), f"[{tag}] the ready job is on top with the JOB banner")
            n = await pg.evaluate("document.querySelectorAll('#side .jq-jobs').length")
            ok(n >= 7, f"[{tag}] all {n} jobs listed (no cap)")
            # hand in at the giver, from the Journal
            g0 = await pg.evaluate("window.__dbg.save().gold")
            await pg.evaluate("()=>document.querySelector('#side .jq-ready [data-act=taskact]').click()"); await pg.wait_for_timeout(500)
            g1 = await pg.evaluate("window.__dbg.save().gold")
            ok(g1 > g0, f"[{tag}] handed in to the giver from the Journal: {g0} → {g1}")
            # details: the step checklist
            await pg.evaluate("()=>document.querySelector('#side details.jq-more').open = true"); await pg.wait_for_timeout(150)
            ok(await pg.query_selector("#side details[open] .jq-steps li.dn") is not None, f"[{tag}] Details: steps with the done one ticked")
    # Show the way: tracks it, lights the way, opens the map
    await tab(pg, "jobs")
    k = await pg.evaluate("(()=>{const b=document.querySelector('#side [data-act=jway]'); if(!b) return null; const k=b.dataset.k, p=b.dataset.place; b.click(); return [k,p];})()")
    await pg.wait_for_timeout(500)
    if k:
        s = await pg.evaluate("(()=>{const S=window.__dbg.save(); return [S.trackQ, S.mapq && S.mapq.route && S.mapq.route.id];})()")
        ok(s[0] == k[0] and s[1] == k[1], f"[{tag}] Show the way tracks it and lights the way to {k[1]} ({s})")
    else: ok(False, f"[{tag}] a Show the way button")
    if w >= 1000:   # PC keys 1–5
        await tab(pg, "main"); await pg.keyboard.press("3"); await pg.wait_for_timeout(300)
        on = await pg.evaluate("document.querySelector('#side .jq-tab.on')?.dataset.id")
        ok(on == "jobs", f"[{tag}] key 3 opens Jobs ({on})")
    ok(not errs, f"[{tag}] no page errors {errs[:2]}")
    await ctx.close()

async def empty(b):
    ctx = await b.new_context(viewport={"width": 360, "height": 640}, device_scale_factor=2, is_mobile=True, has_touch=True)
    pg = await ctx.new_page()
    await pg.goto(f"http://localhost:{PORT}/index.html?notut&released&nosamples&p=j2e"); await pg.wait_for_timeout(2500)
    h = await pg.evaluate("JOURNAL2.panel({ quests: {}, jobs: [], level: 1 }, 'jobs', {})")
    ok("jq-empty" in h and "Notice board" in h, "an empty Jobs tab says where to find work")
    await ctx.close()

async def main():
    async with async_playwright() as p:
        launch = lambda: p.chromium.launch(executable_path=(os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)), args=["--no-sandbox"])
        only = os.environ.get("ONLY", "")   # e.g. ONLY=412pl
        for (w, h) in [(360, 640), (412, 915), (1280, 800)]:
            for lang in ["en", "pl"]:
                if only and only != f"{w}{lang}": continue
                b = await launch()   # a fresh browser per run: the game is big, one crashed page shouldn't take the rest down
                try: await run(b, w, h, lang)
                except Exception as e: ok(False, f"[{w}x{h} {lang}] ran to the end: {str(e)[:160]}")
                await b.close()
        b = await launch(); await empty(b); await b.close()
    print("RESULT", "OK" if not fails else f"FAIL {len(fails)}")
asyncio.run(main())
