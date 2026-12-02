"""Release rehearsal — now checking the RELEASED build (2 Dec 2026: game/release_build.js turns the new campaign + full wipe on).
   A LOCAL server (server/src/index.js, memory store) on SPORT and the game served locally (never the real server). Phones:
     A) the build release: heroes made on the pre-release game (test server ?prerelease skips release_build.js) are wiped once with
        an owner-only backup on phone/PC size and offline too, Restore can't bring them back, the reveal note is the newest entry,
        the new hero is stamped and kept, a brand-new player, the owner's emergency undo, and a server WITHOUT the flag can't switch
        the build release off;
     B) the secondary server switch (RELEASE.md), on the pre-release path: NC_RELEASE wipe flag, older builds never get it,
        'stop wiping' (NC_RELEASE=nc2-r1) and rollback (flag removed).
   Usage: python3 release_rehearsal.py [GPORT=8902] [SPORT=8903]   ROOT=../www to run against the bundled build
   Screenshots: /tmp/rehearsal (never in the repo). """
import asyncio, os, subprocess, sys, time, json, urllib.request
from playwright.async_api import async_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
GPORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8902
SPORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8903
ROOT = os.environ.get("ROOT", os.path.join(HERE, "..", "game"))
OUT = os.environ.get("SHOTS", "/tmp/rehearsal"); os.makedirs(OUT, exist_ok=True)
fails = []; n = 0
def ok(c, m):
    global n; n += 1
    print(("ok   " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)

srv = None
def server(flag):
    global srv
    if srv: srv.terminate(); srv.wait()
    env = dict(os.environ, PORT=str(SPORT)); env.pop("DATABASE_URL", None)
    if flag: env["NC_RELEASE"] = flag
    else: env.pop("NC_RELEASE", None)
    srv = subprocess.Popen(["node", os.path.join(HERE, "..", "server", "src", "index.js")], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(60):
        try: urllib.request.urlopen(f"http://localhost:{SPORT}/api/health", timeout=1); return
        except Exception: time.sleep(0.25)
    raise RuntimeError("local server didn't start")
def version(q=""):
    try: return json.loads(urllib.request.urlopen(f"http://localhost:{SPORT}/api/version{q}", timeout=20).read())
    except Exception as e: return {"err": str(e)}

PRE = False   # True: play the game as it was before the release (?prerelease → the test server skips release_build.js)
URL = lambda extra="": f"http://localhost:{GPORT}/index.html?net=bc&notut&tb&server=http://localhost:{SPORT}{'&prerelease' if PRE else ''}{extra}"

async def boot(pg, extra=""):
    for i in range(3):   # the release watch may restart the page on its own while we navigate: just go again
        try: await pg.goto(URL(extra), wait_until="domcontentloaded", timeout=90000); break
        except Exception as e:   # busy machine: a slow load is retried too
            if i == 2 or ("ERR_ABORTED" not in str(e) and "Timeout" not in str(e)): raise
            await pg.wait_for_timeout(1500)
    await pg.wait_for_selector(".press", timeout=90000); await pg.wait_for_timeout(800)

async def make_hero(pg, name):
    await boot(pg)
    await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(600)
    for _ in range(16):
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save && window.__dbg.save())"): break
        for sel in ["#nm", "#begin"]:
            el = await pg.query_selector(sel)
            try:
                if sel == "#nm" and el: await pg.fill("#nm", name)
                elif el: await el.click(timeout=2000)
            except Exception: pass
        await pg.wait_for_timeout(500)
    await pg.evaluate("()=>{const S=window.__dbg.save(); if (S.intro) S.intro.done=true; S.level=14; S.gold=700; window.__ui.save && window.__ui.save();}")
    await pg.wait_for_timeout(1500)
    return await pg.evaluate("window.__dbg.save() && window.__dbg.save().name")

async def after_flag_start(pg, extra=""):
    """first start after the flag: the poll (3 s) sees it and, on the title screen, restarts by itself"""
    await boot(pg, extra)
    try:
        async with pg.expect_navigation(timeout=15000): pass
    except Exception: pass
    await pg.wait_for_selector(".press", timeout=90000); await pg.wait_for_timeout(900)

async def state(pg):
    return await pg.evaluate("""()=>({ hero: window.__dbg && window.__dbg.save() ? window.__dbg.save().name : null,
      nc2: CAMPAIGN2.on(), cfg: NCRELEASE.config(), backups: NCRELEASE.backups().map(b=>b.name),
      notice: !!document.querySelector('.wipenote:not(.ncrel-card)') || typeof WIPENOTICE !== 'undefined', top: PATCHNOTES.LIST[0].id })""")

async def main():
    game = subprocess.Popen(["node", os.path.join(HERE, "serve.js"), str(GPORT), ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.5)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
            errs = []
            async def phone(w=412, h=915):
                ctx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=1, has_touch=w < 600)
                pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); return ctx, pg

            global PRE
            server(None)
            # ---- A0) heroes made BEFORE the release (the previous builds had no release_build.js)
            PRE = True
            cA, A = await phone(); cB, B = await phone(1280, 800); cC, C = await phone()
            a0 = await make_hero(A, "OldPhone"); b0 = await make_hero(B, "OldPC"); c0 = await make_hero(C, "Offline")
            await boot(A); sA = await state(A)
            ok(not sA["nc2"] and sA["hero"] == a0 and sA["top"] != "nc2-newcampaign", f"pre-release game: campaign off, old hero plays, reveal note hidden ({sA})")
            # ---- A1) the released build (no server flag at all: the release is in the build)
            PRE = False
            blk = lambda route: route.abort()
            await cC.route(f"**/localhost:{SPORT}/**", blk)   # this phone is offline: our server can't be reached
            for tag, pg, name in (("phone", A, a0), ("pc", B, b0), ("offline", C, c0)):
                await boot(pg); s = await state(pg)
                ok(s["nc2"], f"[{tag}] released build: campaign on")
                ok(s["hero"] is None, f"[{tag}] old hero {name} wiped from the slot")
                ok(name in s["backups"], f"[{tag}] owner-only backup kept ({s['backups']})")
                ok(not s["notice"], f"[{tag}] no 'big update' notice any more")
                ok(s["top"] == "nc2-newcampaign", f"[{tag}] the reveal patch note is the newest entry")
                await pg.screenshot(path=f"{OUT}/{tag}_released_title.png")
            await cC.unroute(f"**/localhost:{SPORT}/**", blk)
            # Restore doesn't offer the old hero
            await A.click(".press"); await A.wait_for_timeout(500)
            if await A.query_selector(".mi[data-t=settings]"):
                await A.evaluate("document.querySelector('.mi[data-t=settings]').click()"); await A.wait_for_timeout(600)
                r = await A.query_selector("[data-bk=openrestore]")
                if r: await A.evaluate("document.querySelector('[data-bk=openrestore]').click()"); await A.wait_for_timeout(700)
                txt = await A.evaluate("document.body.innerText")
                ok(a0 not in txt, "[phone] Restore doesn't offer the old hero (full wipe)")
            # wipe happens once: the next start keeps the empty slot, no second backup
            await boot(A); s = await state(A)
            ok(s["backups"].count(a0) == 1, f"[phone] wiped once (one backup, {s['backups']})")
            # new hero on the released phone: cold open of the new campaign, save sticks and is stamped
            await A.goto(f"http://localhost:{GPORT}/index.html?net=bc&tb&intro&server=http://localhost:{SPORT}", wait_until="domcontentloaded", timeout=120000); await A.wait_for_selector(".press", timeout=90000); await A.wait_for_timeout(800)
            await A.click(".press"); await A.click(".mi[data-t=new]"); await A.wait_for_timeout(1500)
            cold = await A.query_selector("#ixcold")
            ok(bool(cold), "[phone] New character → the new campaign's cold open plays")
            if cold:
                await A.screenshot(path=f"{OUT}/phone_cold.png")
                sk = await A.query_selector("#ixcold .sc-skip")
                if sk: await sk.click()
            for _ in range(20):
                if await A.evaluate("!!(window.__dbg && window.__dbg.save && window.__dbg.save())"): break
                for sel in ["#nm", "#begin", ".ix-skip", "[data-ix=skip]"]:
                    el = await A.query_selector(sel)
                    try:
                        if sel == "#nm" and el: await A.fill("#nm", "NewHero")
                        elif el: await el.click(timeout=1500)
                    except Exception: pass
                await A.wait_for_timeout(500)
            await A.evaluate("()=>{ window.__ui && window.__ui.save && window.__ui.save(); }"); await A.wait_for_timeout(1200)
            nh = await A.evaluate("(()=>{const S=window.__dbg.save(); return S ? {name:S.name, rel:S.nc2rel} : null})()")
            ok(bool(nh) and nh.get("rel") == "nc2-r1", f"[phone] the new hero is made and stamped as post-release ({nh})")
            await boot(A); s = await state(A)
            ok(s["hero"] == (nh or {}).get("name"), f"[phone] the new hero survives a restart (not wiped) ({s['hero']})")
            # a server without the flag can't switch the build release off (the poll runs ~3 s after start)
            await boot(A); await A.wait_for_timeout(5000); await boot(A); s = await state(A)
            ok(s["nc2"] and s["hero"] == (nh or {}).get("name"), f"[phone] server without NC_RELEASE: still released, new hero kept ({s['hero']}, {s['nc2']})")
            # ---- owner emergency undo (RELEASE.md snippet)
            await C.evaluate("(async()=>{ const s = await NCRELEASE.undo(); NCRELEASE.keep(s); s.id = Store.uid; Store.save(s); })()")
            await C.wait_for_timeout(1500); await boot(C); s = await state(C)
            ok(s["hero"] == c0, f"[owner] emergency undo brings {c0} back and it stays after a restart ({s['hero']})")
            # ---- a brand-new player (fresh phone)
            cD, D = await phone()
            await boot(D); s = await state(D)
            ok(s["nc2"] and s["hero"] is None and not s["backups"], f"[new] brand-new player: campaign on, nothing wiped ({s})")

            # ---- B) the secondary server switch, on the pre-release path
            PRE = True
            server("nc2-r1:wipe")
            v = version("?nc=2"); ok((v.get("ncRelease") or {}).get("wipe") is True, f"[server] /api/version?nc=2 → ncRelease wipe ({v.get('ncRelease')})")
            ok("ncRelease" not in version(), "[server] an older build (no ?nc=2) never gets the flag")
            cE, E = await phone(); server(None); e0 = await make_hero(E, "SrvOld"); server("nc2-r1:wipe")
            await after_flag_start(E); s = await state(E)
            ok(s["nc2"] and s["hero"] is None and e0 in s["backups"], f"[server] flag on: campaign on, old hero wiped with a backup ({s})")
            cF, F = await phone(); server(None); f0 = await make_hero(F, "LateOld"); server("nc2-r1")
            await after_flag_start(F); s = await state(F)
            ok(s["nc2"] and s["hero"] == f0, f"[server stop-wiping] campaign on, old hero kept ({s['hero']}, {s['nc2']})")
            server(None)
            await after_flag_start(F); s = await state(F)
            ok(not s["nc2"] and s["hero"] == f0, f"[server rollback] flag removed: campaign off again at the next start, hero kept ({s['hero']}, {s['nc2']})")
            PRE = False

            ok(not errs, "no page errors" + ("" if not errs else ": " + " | ".join(errs[:5])))
            await b.close()
    finally:
        if srv: srv.terminate()
        game.terminate()
    print(f"RESULT {'OK' if not fails else 'FAIL'} ({n} checks, {len(fails)} failed)")
    sys.exit(1 if fails else 0)

asyncio.run(main())
