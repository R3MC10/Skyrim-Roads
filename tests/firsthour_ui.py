"""The new campaign's first hour as a brand-new player meets it (campaign on, fresh start, no dev shortcuts):
title -> New character -> cold open (watched) -> character creation (a Quick start preset + a name) -> the escape,
room by room with the real buttons -> the world-map reveal -> the map. Phone 412x915, Polish then English.
Checks what the first-hour polish fixed (branch claude/firsthour):
  - the bug button stays off the cold open and the reveal; Quick start icons draw (GameIcons font)
  - the creator's button says "Begin" (the escape comes next), not "Begin in Riverwood"
  - with the campaign on, no dragon talk in the escape or the reveal (the campaign has no dragons until the endgame)
  - no "New:" card under the reveal; after it ONE card lists what opened; then the page sits at the top of the map
  - a brand-new hero gets no demon-gate strips / Remembering card in their face yet
  - Polish: the Journal's step list keeps the Polish titles ("✓ Kłopoty przy młynie"), no "the" in Polish names
Usage: python3 firsthour_ui.py PORT   (node serve.js PORT first)   ONLY=pl|en
Screenshots go to SHOTS (default /tmp/firsthour), never into the repo."""
import asyncio, os, sys
from playwright.async_api import async_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else "8907"
OUT = os.environ.get("SHOTS", "/tmp/firsthour"); os.makedirs(OUT, exist_ok=True)
ONLY = os.environ.get("ONLY", "")
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)
AUTO = "(()=>{const g=document.querySelector('#tbf .tbgrid')||document.querySelector('#tbf');const b=document.createElement('button');b.dataset.tbx='autoall';g.append(b);b.click()})()"
BUG_SHOWN = "(()=>{const b=document.querySelector('.bugbtn'); if(!b) return false; const cs=getComputedStyle(b); return cs.display!=='none' && cs.visibility!=='hidden'})()"

async def run(b, lang):
    tag = lang
    ctx = await b.new_context(viewport={"width": 412, "height": 915}, has_touch=True, locale="pl-PL" if lang == "pl" else "en-US")
    await ctx.add_init_script("try{localStorage.setItem('rotn_nc2','1')}catch(e){}")
    pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&intro&p=fh{lang}"); await pg.wait_for_timeout(2500)
    if lang == "pl": await pg.evaluate("()=>{try{I18N.set('pl')}catch(e){}}"); await pg.wait_for_timeout(1200)
    await pg.click(".press"); await pg.wait_for_timeout(600); await pg.click(".mi[data-t=new]")
    await pg.wait_for_selector("#ixcold", timeout=10000); await pg.wait_for_timeout(1500)
    ok(not await pg.evaluate(BUG_SHOWN), f"[{tag}] the bug button stays off the cold open")
    cap = await pg.evaluate("(document.querySelector('#ixcold .sc-cap')||{}).innerText||''")
    ok(len(cap) > 3, f"[{tag}] cold open captions: {cap[:40]!r}")
    await pg.screenshot(path=f"{OUT}/cold_{tag}.png")
    await pg.click("#ixcold .sc-skip")
    await pg.wait_for_selector("[data-preset]", timeout=20000); await pg.wait_for_timeout(800)
    fam = await pg.evaluate("getComputedStyle(document.querySelector('.cgpre .cgci')).fontFamily")
    ok("GameIcons" in fam, f"[{tag}] Quick start icons use the game's icon font ({fam[:30]})")
    await pg.click("[data-preset]"); await pg.wait_for_timeout(1200)
    nm = await pg.query_selector("#nm")
    if nm: await nm.fill("Asta")
    lab = (await pg.inner_text("#begin")).strip()
    ok(lab and "riverwood" not in lab.lower() and "alderbrook" not in lab.lower() and "olszow" not in lab.lower() and "bród" not in lab.lower(), f"[{tag}] the creator's button doesn't promise a town: {lab!r}")
    await pg.screenshot(path=f"{OUT}/chargen_{tag}.png")
    await pg.click("#begin"); await pg.wait_for_timeout(1800)
    dragon = []; rooms = []
    for _ in range(90):
        await pg.wait_for_timeout(600)
        if await pg.query_selector("#tbf"):
            await pg.evaluate(AUTO)
            for _ in range(90):
                await pg.wait_for_timeout(500)
                d = await pg.query_selector("#tbf [data-tbx=done]")
                if d: await d.click(); break
            continue
        if await pg.query_selector("#ixreveal"): break
        m = await pg.query_selector("#modal [data-act=close], #modal button")
        if m: await m.click(); continue
        if await pg.query_selector("#sky"): await pg.evaluate("()=>window.__ui.closeMenu()"); continue
        beat = await pg.evaluate("(()=>{const S=window.__dbg.save(); return S && S.intro && !S.intro.done ? INTRO.beatOf(S).id : 'done'})()")
        if beat == "done": break
        if await pg.evaluate("document.querySelector('#introx')?.classList.contains('away')"):
            if beat == "journal" and await pg.evaluate("window.__ui.tab") == "log":
                tb = await pg.query_selector("[data-act=qtrack][data-id=escape]")
                if tb: await tb.click(); await pg.wait_for_timeout(1200); continue
            c = await pg.query_selector("#ixchip:not([hidden])")
            if c: await c.click()
            continue
        if beat not in rooms:
            rooms.append(beat)
            t = (await pg.evaluate("(document.querySelector('#introx')||{}).innerText||''")).lower()
            if "dragon" in t or "smok" in t: dragon.append(beat)
        acts = await pg.evaluate("[...document.querySelectorAll('#introx .ix-btns [data-ix]')].map(b=>b.dataset.ix)")
        if beat == "puzzle" and "lever" in acts:   # a player reads the carving and turns the pillars to match
            await pg.evaluate("""()=>{const S=window.__dbg.save(); const sol=INTRO.solution(S); S.intro.pil=S.intro.pil||[0,0,0];
              for(let i=0;i<3;i++){ let g=0; while(INTRO.PILLARS[S.intro.pil[i]]!==sol[i] && g++<5){ document.querySelector('#introx [data-ix=pillar][data-i="'+i+'"]').click(); } } }""")
        a = next((x for x in ["next", "loot", "wear", "fight", "sneak", "lock", "lever", "tome", "journal", "exit"] if x in acts), None)
        if not a: ok(False, f"[{tag}] {beat}: no button ({acts})"); break
        await pg.click(f"#introx [data-ix={a}]")
    ok(len(rooms) >= 10, f"[{tag}] played the escape room by room: {rooms}")
    ok(not dragon, f"[{tag}] no dragon talk in the escape with the campaign on {dragon}")
    await pg.wait_for_selector("#ixreveal", timeout=15000)
    await pg.wait_for_function("getComputedStyle(document.querySelector('#ixreveal .ixr-card')).opacity==='1'", timeout=20000)
    ok(not await pg.evaluate(BUG_SHOWN), f"[{tag}] the bug button stays off the map reveal")
    rv = (await pg.inner_text("#ixreveal")).lower()
    ok("dragon" not in rv and "smok" not in rv, f"[{tag}] the reveal's next goal has no dragon")
    ok(await pg.query_selector("#modal") is None, f"[{tag}] no 'New:' card under the reveal")
    await pg.screenshot(path=f"{OUT}/reveal_{tag}.png")
    await pg.click("#ixreveal [data-ixr=go]"); await pg.wait_for_timeout(1300)
    ok(await pg.query_selector("#modal") is None, f"[{tag}] a moment with the map before the 'New:' card (it used to land straight after the reveal)")
    await pg.wait_for_timeout(1700)
    cards = []
    for _ in range(8):
        m = await pg.query_selector("#modal")
        if not m: await pg.wait_for_timeout(2500); m = await pg.query_selector("#modal")
        if not m: break
        cards.append((await m.inner_text())[:120].replace("\n", " | "))
        bt = await pg.query_selector("#modal [data-act=close], #modal .btn.pri, #modal button")
        if bt: await bt.click()
        await pg.wait_for_timeout(1200)
    ok(len(cards) <= 1, f"[{tag}] what opened during the escape comes as one card, not a pile ({len(cards)}: {cards})")
    top = await pg.evaluate("(()=>{const m=document.querySelector('#mapwrap, #map, canvas.map'); if(!m) return null; const r=m.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0})()")
    ok(top is not False, f"[{tag}] after the reveal the map is on screen")
    ok(await pg.query_selector(".ncg-card") is None, f"[{tag}] a brand-new hero gets no demon-gate strips yet")
    ok(await pg.query_selector(".ncr-card") is None, f"[{tag}] a brand-new hero gets no Remembering card yet")
    goal = (await pg.evaluate("document.body.innerText")).lower()
    ok("about the dragon" not in goal and "o smoku" not in goal, f"[{tag}] the opening goal has no dragon")
    await pg.screenshot(path=f"{OUT}/map_{tag}.png")
    if lang == "pl":
        # the Journal: the old opening steps keep their Polish titles after an icon
        t = await pg.evaluate("I18N.tr('✓ Trouble at the Mill')")
        ok(t and "Trouble" not in t, f"[pl] icon + quest title translates whole: {t!r}")
        t = await pg.evaluate("I18N.tr('You defeat the Lone wolf.')")
        ok(t and " the " not in t, f"[pl] no English 'the' in a Polish name: {t!r}")
        t = await pg.evaluate("I18N.tr('Minor encounter · Whiterun')")
        ok(t and "encounter" not in t, f"[pl] encounter card danger line: {t!r}")
    ok(not errs, f"[{tag}] no page errors {errs[:3]}")
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--no-sandbox"])
        for lang in ("pl", "en"):
            if ONLY in ("", lang): await run(b, lang)
        await b.close()
    print("RESULT OK" if not fails else f"RESULT {len(fails)} FAILED")
    sys.exit(1 if fails else 0)
asyncio.run(main())
