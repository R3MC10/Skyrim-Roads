"""The jobs mod (jobsmod.js) on a 360x640 phone, game as released (?released), in English and Polish:
the Bard's stage (join the Hall of Voices in Solitude, the real bard painting, songs, a Quick show pays, the bard's show
(compose chords, draw the loudness) plays with taps on a phone and scores, a bard job goes to the Journal), the Trading post (buy, travel, sell at a
profit, the ledger, a caravan contract in the Journal) and the hunters' lodge rank card. Nothing wider than 360 px.
Run from the repo root:  python3 tests/jobsmod_ui.py [PORT]   (needs tests/serve.js; port 8910-8914; screenshots go to
$OUT or /tmp/out_jobsmod, never into the repo)"""
import asyncio, os, socket, subprocess, sys, time
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mga_js import HELP

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get("OUT") or "/tmp/out_jobsmod"; os.makedirs(OUT, exist_ok=True)

def free_port():
    for p in range(8910, 8915):
        with socket.socket() as s:
            try: s.bind(("127.0.0.1", p)); return p
            except OSError: pass
    raise SystemExit("no free port in 8910-8914")

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else free_port()
CLEAN = "(() => { try { if (typeof SCENES !== 'undefined' && SCENES.stop) SCENES.stop(); } catch (e) {} document.querySelectorAll('#modal').forEach(m=>m.remove()); })()"

async def skip(pg, wait=12):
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
FITS = "!(document.documentElement.scrollWidth > innerWidth + 1)"

async def run(b, lang):
    ctx = await b.new_context(viewport={"width": 360, "height": 640}, device_scale_factor=2, has_touch=True, is_mobile=True)
    await ctx.add_init_script(f"localStorage.setItem('rotn_prefs',JSON.stringify({{lang:'{lang}', tbGamesCtl:'phone'}}))")
    pg = await ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    async def shot(name):
        await pg.wait_for_timeout(300); await pg.screenshot(path=os.path.join(OUT, f"jm_{lang}_{name}.png"))
    async def town(t):
        await pg.evaluate(f"""() => {{ const S = window.__dbg.save(); S.location = '{t}'; [S.x, S.y] = WORLD.places['{t}']; S.trip = null; S.dungeon = null; }}""")
    async def open_sec(sec):
        await pg.evaluate(f"__ui.jump({{ tab: 'town', shop: '{sec}' }})"); await pg.wait_for_timeout(900); await pg.evaluate(CLEAN); await pg.wait_for_timeout(200)
    async def click(sel):
        await pg.evaluate(f"(() => {{ const b = document.querySelector({sel!r}); if (b) b.click(); return !!b; }})()"); await pg.wait_for_timeout(500); await pg.evaluate(CLEAN)
    await pg.goto(f"http://localhost:{PORT}/index.html?notut&released&nosamples&net=bc&p=jm{lang}"); await pg.wait_for_timeout(2500)
    await pg.click(".press"); await pg.wait_for_timeout(500); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(800)
    for _ in range(15):
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save())"): break
        try:
            if await pg.query_selector("#nm"): await pg.fill("#nm", "Skald")
            bt = await pg.query_selector("#begin")
            if bt: await bt.click(timeout=1500)
        except Exception: pass
        await pg.wait_for_timeout(600)
    check(await pg.evaluate("typeof JOBSMOD !== 'undefined' && typeof JMRHYTHM !== 'undefined' && !!window.__dbg.save()"), f"{lang}: game up with the jobs mod")
    await pg.wait_for_timeout(1500); await skip(pg)
    # pacing: a brand-new hero sees no career menus at first
    await town("Whiterun"); await pg.evaluate("() => { const S = window.__dbg.save(); S.level = 1; S.inv = (S.inv || []).filter(r => !/^jm_/.test(r.item)); }")
    check(await pg.evaluate("(() => { const S = window.__dbg.save(); const sa = FEATLOCK.showAll(); FEATLOCK.setShowAll(false, S); const r = !!S.flk && !JOBSMOD.sections('Whiterun', S).length && !JOBSMOD.hunterHTML(S); FEATLOCK.setShowAll(sa, S); return r; })()"), f"{lang}: a fresh hero has no career menus yet (Show all off)")
    await pg.evaluate("() => { const S = window.__dbg.save(); S.level = 15; S.gold = 3000; G.give(S, 'jm_sheet_salt', 1); JOBSMOD.meet(S); }")
    check(await pg.evaluate("JOBSMOD.sections('Whiterun', window.__dbg.save()).length === 2"), f"{lang}: they open with progress")
    await town("Solitude")
    # ---- the Bard's stage
    await open_sec("jmstage")
    check(await pg.evaluate("!!document.querySelector('[data-act=jobsmod][data-op=join]')"), f"{lang}: Solitude offers to join the Hall of Voices")
    try: await pg.wait_for_function("(() => { const i = document.querySelector('.jm-banner img'); return i && i.complete && i.naturalWidth > 0; })()", timeout=6000)
    except Exception: pass
    check(await pg.evaluate("(() => { const i = document.querySelector('.jm-banner img'); return !!i && i.naturalWidth > 0 && /road-bard|shop-inn/.test(i.src); })()"), f"{lang}: the stage shows the real bard painting")
    await click("[data-act=jobsmod][data-op=join]")
    check(await pg.evaluate("JOBSMOD.st(window.__dbg.save()).bard.joined > 0"), f"{lang}: joined the Hall")
    check(await pg.evaluate(FITS), f"{lang}: the stage fits 360 px")
    txt = (await pg.evaluate("document.body.innerText")).lower()
    if lang == "pl": check("twoje pieśni" in txt and "sceny tutaj" in txt and "szybki występ" in txt, "pl: the stage is in Polish")
    else: check("your songs" in txt and "stages here" in txt and "quick show" in txt, "en: the stage headings")
    await shot("stage")
    await click("[data-act=jobsmod][data-op=learn]")
    check(await pg.evaluate("JOBSMOD.knows(window.__dbg.save(), 'salt')"), f"{lang}: learned a song from a sheet")
    g0 = await pg.evaluate("window.__dbg.save().gold")
    await click("[data-act=jobsmod][data-op=quick][data-id=inn]")
    g1 = await pg.evaluate("window.__dbg.save().gold")
    check(g1 > g0, f"{lang}: a quick show pays tips ({g0} -> {g1})")
    # the bard's show (mg_bard.js on the shared core): rest over, open it, compose a chord per bar, draw the loudness, play
    await pg.evaluate("() => { const b = JOBSMOD.st(window.__dbg.save()).bard; b.rest = 0; b.last = {}; }")
    await open_sec("jmstage")
    await pg.evaluate("document.querySelector('[data-act=jobsmod][data-op=perf][data-id=inn]').click()"); await pg.wait_for_timeout(700)
    check(await pg.evaluate("!!document.querySelector('.mcg.mcg-bard')"), f"{lang}: Perform opens the bard's show")
    check(await pg.evaluate("JMRHYTHM.isOpen() && !MGCORE.pcOn()"), f"{lang}: phone controls (tap bars and chords)")
    box = await pg.evaluate("(() => { const r = document.querySelector('.mcg.mcg-bard .mcg-stage').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()")
    check(box[0] >= 0 and box[0] + box[2] <= 360, f"{lang}: the show fits the phone ({box})")
    await shot("bard")
    await pg.evaluate(HELP)
    # a chord that holds each bar's note, then a line through the marked loudness (real taps and a drawn line)
    await pg.evaluate("""() => { const z = __a.pz(); for (let i = 0; i < z.n; i++) { __a.tap([MGBARD.barX(z, i), 64]); const t = MGBARD.CHORDS.findIndex((c) => c.n.includes(z.notes[i]) && (i < z.n - 1 || c.id === 'hearth')); __a.tap([17 + Math.max(0, t) * 25.2, 87]); } }""")
    await pg.evaluate("__a.btn('last')"); await pg.wait_for_timeout(300)
    await pg.evaluate("() => { const z = __a.pz(); const pts = [[12, MGBARD.levelY(z.dyn[0])]]; for (let i = 0; i < z.n; i++) pts.push([MGBARD.barX(z, i), MGBARD.levelY(z.dyn[i])]); pts.push([150, MGBARD.levelY(z.dyn[z.n - 1])]); __a.stroke(__a.dense(pts)); }")
    await pg.wait_for_timeout(4000); await pg.evaluate(CLEAN)
    check(await pg.evaluate("!JMRHYTHM.isOpen() && JOBSMOD.st(window.__dbg.save()).bard.gigs === 2"), f"{lang}: the show ends and counts")
    # a bard job into the Journal
    await open_sec("jmstage")
    await click("[data-act=jobsmod][data-op=jtake]")
    check(await pg.evaluate("NPCTASKS.list(window.__dbg.save()).some(e => e.src === 'jmjobs')"), f"{lang}: a bard job is in the Journal")
    await pg.evaluate("document.querySelector('.jm-job')?.scrollIntoView({block:'center'})"); await shot("bardjobs")
    # ---- the Trading post
    await pg.evaluate("() => { const S = window.__dbg.save(); JOBSMOD.st(S).mer.pts = 25; }")
    await town("Markarth"); await open_sec("jmtrade")
    try: await pg.wait_for_function("(() => { const i = document.querySelector('.jm-banner img'); return i && i.complete && i.naturalWidth > 0; })()", timeout=6000)
    except Exception: pass
    check(await pg.evaluate("(() => { const i = document.querySelector('.jm-banner img'); return !!i && i.naturalWidth > 0; })()"), f"{lang}: the trading post shows the real merchants painting")
    check(await pg.evaluate(FITS), f"{lang}: the trading post fits 360 px")
    await shot("trade")
    await click("[data-act=jobsmod][data-op=buy][data-id=silver][data-n='99']")
    check(await pg.evaluate("JOBSMOD.load(window.__dbg.save()) === 3"), f"{lang}: filled the backpack frame with silver")
    await click("[data-act=jobsmod][data-op=ctake]")
    check(await pg.evaluate("!!JOBSMOD.st(window.__dbg.save()).mer.con && NPCTASKS.list(window.__dbg.save()).some(e => e.key.startsWith('jmc:'))"), f"{lang}: a caravan contract is in the Journal")
    await town("Riften"); await open_sec("jmtrade")
    g0 = await pg.evaluate("window.__dbg.save().gold")
    await click("[data-act=jobsmod][data-op=sell][data-id=silver][data-n='99']")
    g1 = await pg.evaluate("window.__dbg.save().gold")
    check(g1 > g0 and await pg.evaluate("JOBSMOD.st(window.__dbg.save()).mer.profit > 0"), f"{lang}: sold the silver in Riften at a profit ({g0} -> {g1})")
    await pg.evaluate("document.querySelector('.jm-ledger').open = true; document.querySelector('.jm-ledger').scrollIntoView({block:'center'})")
    check(await pg.evaluate(FITS), f"{lang}: the ledger fits 360 px")
    txt = (await pg.evaluate("document.body.innerText")).lower()
    check(("księga handlowa" in txt) if lang == "pl" else ("trade ledger" in txt), f"{lang}: the ledger heading")
    await shot("ledger")
    # ---- the Journal lists both
    await pg.evaluate("__ui.go('log')"); await pg.wait_for_timeout(900); await pg.evaluate(CLEAN)
    jt = await pg.evaluate("document.body.innerText")
    check(("Kontrakt karawanowy" in jt) if lang == "pl" else ("Caravan contract" in jt), f"{lang}: the Journal shows the contract")
    await shot("journal")
    # ---- the hunters' lodge rank card
    await town("Whiterun"); await open_sec("hmlodge")
    check(await pg.evaluate("!!document.querySelector('.jm-card .jm-rank')"), f"{lang}: the lodge shows your hunter rank")
    check(await pg.evaluate(FITS), f"{lang}: the lodge still fits 360 px")
    await pg.evaluate("document.querySelector('.jm-card')?.scrollIntoView({block:'center'})"); await shot("lodge")
    check(not errs, f"{lang}: no page errors {errs[:3]}")
    await ctx.close()

async def main():
    srv = subprocess.Popen(["node", os.path.join(ROOT, "tests", "serve.js"), str(PORT), os.path.join(ROOT, "game")], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.0)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(args=["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
            try:
                for lang in ("en", "pl"): await run(b, lang)
            finally: await b.close()
    finally:
        srv.terminate(); srv.wait()
    print("jobsmod_ui " + ("ok" if not bad else f"FAILED ({len(bad)})"))
    sys.exit(1 if bad else 0)

asyncio.run(main())
