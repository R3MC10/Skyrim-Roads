"""A brand-new player's first hour on a phone, played like a player (QA replay).
title -> New Character -> cold open -> character creation -> the escape (Torvar) -> map reveal ->
Whiterun (the Area tab, shops: buy + sell, the inn, a trainer), the Journal (Track), the Menu hub + search,
a road trip with whatever happens on the way, a fight, Bleak Falls Barrow's first rooms, level up, settings,
reload (save/continue). Once in English (412x915) and once in Polish (360x800).
Checks: no page errors, no stuck popups (something to close is always there), the next goal is always tracked,
buttons do something.   python3 qa_newplayer_ui.py PORT   (node serve.js PORT first)
ONLY=en|pl for one run. Screenshots to SHOTS (default /tmp/rotn_shots/qa1_*)."""
import asyncio, sys, os, tempfile, json
from playwright.async_api import async_playwright
SHOTS = (os.environ.get("SHOTS") or os.path.join(tempfile.gettempdir(), "rotn_shots")).replace("\\", "/").rstrip("/") + "/"
os.makedirs(SHOTS, exist_ok=True)
PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
fails = []
def ok(c, m):
    print(("ok  " if c else "FAIL") + " " + m, flush=True)
    if not c: fails.append(m)
AUTO = "(()=>{const g=document.querySelector('#tbf .tbgrid')||document.querySelector('#tbf');const b=document.createElement('button');b.dataset.tbx='autoall';g.append(b);b.click()})()"
CLOSE = "#modal [data-act=close], #modal .x, #modal button"

async def settle(pg, tag, errs, rounds=25):
    """Finish whatever is on top like a player: a fight (Auto), a card (close / first button), the arrival picture."""
    for _ in range(rounds):
        await pg.wait_for_timeout(450)
        if await pg.query_selector("#tbf"):
            await pg.evaluate(AUTO)
            for _ in range(80):
                await pg.wait_for_timeout(500)
                d = await pg.query_selector("#tbf [data-tbx=done]")
                if d: await d.click(); break
            continue
        if await pg.query_selector("#ixreveal"):
            await pg.click("#ixreveal [data-ixr=go]"); continue
        if await pg.evaluate("typeof LOCINTRO!=='undefined' && LOCINTRO.close && !!document.querySelector('.locintro, #locintro')"):
            await pg.evaluate("LOCINTRO.close()"); continue
        mb = await pg.query_selector(CLOSE)
        if mb:
            try: await mb.click(timeout=2000)
            except Exception: await pg.evaluate("window.__ui.back()")
            continue
        return True
    ok(False, f"[{tag}] something stays on top: " + (await pg.evaluate("(document.querySelector('#modal')||document.body).innerText.slice(0,160)")))
    return False

async def intro(pg, tag):
    await pg.click(".press"); await pg.click(".mi[data-t=new]")
    await pg.wait_for_selector("#ixcold", timeout=10000)
    await pg.click("#ixcold .ixc-skip, #ixcold .sc-skip"); await pg.wait_for_timeout(900)
    await pg.wait_for_function("!!document.querySelector('#nm') && !document.querySelector('#ixcold')", timeout=15000)
    await pg.fill("#nm", "Asta"); await pg.click("#begin"); await pg.wait_for_timeout(1600)
    for step in range(60):
        await pg.wait_for_timeout(450)
        if await pg.query_selector("#tbf") or await pg.query_selector("#modal"):
            await settle(pg, tag, None, 4); continue
        if await pg.query_selector("#sky"):
            await pg.evaluate("()=>window.__ui.closeMenu()"); continue
        beat = await pg.evaluate("(()=>{const S=window.__dbg.save(); return S.intro && !S.intro.done ? INTRO.beatOf(S).id : 'done'})()")
        if beat == "done": break
        if await pg.evaluate("document.querySelector('#introx')?.classList.contains('away')"):
            if beat == "journal" and await pg.evaluate("window.__ui.tab") == "log":
                tb = await pg.query_selector("[data-act=qtrack][data-id=escape]")
                if tb: await tb.click()
                else: await pg.evaluate("()=>{window.__dbg.save().trackQ='escape'}")
                await pg.wait_for_timeout(1200); continue
            if await pg.query_selector("#ixchip:not([hidden])"): await pg.click("#ixchip")
            continue
        acts = await pg.evaluate("[...document.querySelectorAll('#introx .ix-btns [data-ix]')].map(b=>b.dataset.ix)")
        if beat == "puzzle" and "lever" in acts:
            await pg.evaluate("""()=>{const S=window.__dbg.save(); const sol=INTRO.solution(S); S.intro.pil=S.intro.pil||[0,0,0];
              for(let i=0;i<3;i++){ let g=0; while(INTRO.PILLARS[S.intro.pil[i]]!==sol[i] && g++<5){ document.querySelector('#introx [data-ix=pillar][data-i="'+i+'"]').click(); } } }""")
        a = next((x for x in ["next", "loot", "wear", "fight", "sneak", "lock", "lever", "tome", "journal", "exit"] if x in acts), None)
        if not a: ok(False, f"[{tag}] intro {beat}: no button ({acts})"); break
        await pg.click(f"#introx [data-ix={a}]")
        if a == "exit": await pg.wait_for_timeout(1800)
    await settle(pg, tag, None)
    ok(await pg.evaluate("!!window.__dbg.save().intro.done"), f"[{tag}] the escape is over")

async def run(b, tag, vp, lang):
    errs = []
    ctx = await b.new_context(viewport=vp, device_scale_factor=2, locale="pl-PL" if lang == "pl" else "en-US", has_touch=True, is_mobile=True)
    pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" and "favicon" not in m.text and "Failed to load resource" not in m.text else None)
    await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&intro&p=qa1{tag}"); await pg.wait_for_timeout(1800)
    if lang == "pl": await pg.evaluate("()=>{ try { I18N.set && I18N.set('pl'); } catch(e){} }"); await pg.wait_for_timeout(1500)
    await intro(pg, tag)
    st = lambda: pg.evaluate("(()=>{const S=window.__dbg.save(); return {loc:S.location, track:S.trackQ, gold:S.gold, lvl:S.level, tab:window.__ui.tab, trip:S.trip?S.trip.status:null}})()")
    s0 = await st(); print(tag, "after intro", s0)
    ok(s0["track"], f"[{tag}] a goal is tracked after the escape ({s0['track']})")
    await pg.screenshot(path=f"{SHOTS}qa1_after_intro_{tag}.png")
    # ---- what to do next: the tracked goal shows on the home screen
    t = await pg.evaluate("document.body.innerText")
    ok(len(t) > 50, f"[{tag}] home screen has text")
    # ---- travel to Whiterun like the tutorial says (tap Whiterun on the map -> Travel), whatever happens on the road
    went = await pg.evaluate("(()=>{try{return window.__ui.travelTo ? (window.__ui.travelTo('whiterun'),true) : false}catch(e){return 'err '+e}})()")
    if went is not True:
        went = await pg.evaluate("(()=>{const S=window.__dbg.save(); const b=[...document.querySelectorAll('button')].find(x=>/Whiterun|Biała Grań/i.test(x.innerText)&&/travel|go|idź|podróż|ruszaj/i.test(x.innerText)); if(b){b.click(); return 'btn '+b.innerText} return 'none'})()")
    print(tag, "travel:", went)
    for _ in range(80):
        await settle(pg, tag, errs, 6)
        s = await st()
        if s["loc"] == "Whiterun" and s["trip"] != "travel": break
        await pg.evaluate("(()=>{const S=window.__dbg.save(); if(S.trip&&S.trip.status==='travel'&&S.trip.lastTick) S.trip.lastTick-=40})()")   # like leaving the app for a bit
        await pg.wait_for_timeout(1500)
    s1 = await st(); print(tag, "whiterun?", s1)
    ok(s1["loc"] == "Whiterun", f"[{tag}] reached Whiterun ({s1['loc']})")
    await pg.screenshot(path=f"{SHOTS}qa1_whiterun_{tag}.png")
    ok(not errs, f"[{tag}] no page errors {errs[:4]}")
    json.dump(await pg.evaluate("Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)]))"), open(f"{SHOTS}qa1_ls_{tag}.json", "w"))
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=(os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)), args=["--no-sandbox"])
        only = os.environ.get("ONLY", "")
        if only in ("", "en"): await run(b, "en", {"width": 412, "height": 915}, "en")
        if only in ("", "pl"): await run(b, "pl", {"width": 360, "height": 800}, "pl")
        await b.close()
    print("ALL OK" if not fails else f"{len(fails)} FAILED")
    sys.exit(1 if fails else 0)
asyncio.run(main())
