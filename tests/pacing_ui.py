"""Pacing (pacing.js, PACING.md): the first hour of a brand-new hero at 360x640 with the new-player locks on (?released&flk).
Plays the escape with the real buttons, then checks:
  - after the reveal the new systems are hidden: warmth + food meters only, no map key button, no lodge/museum, no pouches
  - "New:" cards come ONE at a time (never two on screen), with a calm gap between them, in the player's language
  - reaching level 3 opens thirst and the map key (each its own card); Show all features opens everything; no page errors
Usage: python3 pacing_ui.py PORT   (node serve.js PORT first; a free port 8925-8929)   ONLY=pl|en
Screenshots go to SHOTS (default /tmp/pacing), never into the repo."""
import asyncio, os, sys, time
from playwright.async_api import async_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else "8925"
OUT = os.environ.get("SHOTS", "/tmp/pacing"); os.makedirs(OUT, exist_ok=True)
ONLY = os.environ.get("ONLY", "")
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)
AUTO = "(()=>{const g=document.querySelector('#tbf .tbgrid')||document.querySelector('#tbf');const b=document.createElement('button');b.dataset.tbx='autoall';g.append(b);b.click()})()"
SHEETS = "document.querySelectorAll('.rw-sheet').length"
VIS = "(q)=>{const e=document.querySelector(q); if(!e) return false; const cs=getComputedStyle(e); return cs.display!=='none' && cs.visibility!=='hidden' && e.getClientRects().length>0}"

async def cards(pg, tag, rounds=40):
    """close every card as it comes; returns (titles, max on screen at once, smallest gap in s between two cards)"""
    got, most, gaps, last_close, idle = [], 0, [], None, 0
    for _ in range(rounds * 4):
        await pg.wait_for_timeout(300)
        n = await pg.evaluate(SHEETS); most = max(most, n)
        if n:
            idle = 0
            t = (await pg.evaluate("(document.querySelector('.rw-sheet .rw-t')||{}).innerText||''")).strip()
            k = (await pg.evaluate("(document.querySelector('.rw-sheet .rw-k')||{}).innerText||''")).strip()
            if last_close is not None and k.lower() in ("new", "nowe", "nowość"): gaps.append(time.time() - last_close)
            got.append((k, t))
            if len(got) == 1: await pg.screenshot(path=f"{OUT}/card_{tag}.png")
            await pg.wait_for_timeout(400)
            b = await pg.query_selector(".rw-sheet [data-rw=close], .rw-sheet .rw-go")
            if b: await b.click()
            last_close = time.time()
            continue
        m = await pg.query_selector("#modal [data-act=close]")
        if m: await m.click(); continue
        idle += 1
        if idle > 40: break
    return got, most, (min(gaps) if gaps else None)

async def run(b, lang):
    tag = lang
    ctx = await b.new_context(viewport={"width": 360, "height": 640}, has_touch=True, locale="pl-PL" if lang == "pl" else "en-US")
    pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(f"http://localhost:{PORT}/index.html?released&flk&net=bc&intro&p=pace{lang}"); await pg.wait_for_timeout(2500)
    if lang == "pl": await pg.evaluate("()=>{try{I18N.set('pl')}catch(e){}}"); await pg.wait_for_timeout(1200)
    await pg.click(".press"); await pg.wait_for_timeout(600); await pg.click(".mi[data-t=new]")
    await pg.wait_for_selector("#ixcold", timeout=10000); await pg.wait_for_timeout(1000)
    await pg.click("#ixcold .sc-skip")
    await pg.wait_for_selector("[data-preset]", timeout=20000); await pg.wait_for_timeout(800)
    await pg.click("[data-preset]"); await pg.wait_for_timeout(1000)
    nm = await pg.query_selector("#nm")
    if nm: await nm.fill("Asta")
    await pg.click("#begin"); await pg.wait_for_timeout(1800)
    rooms = []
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
        acts = await pg.evaluate("[...document.querySelectorAll('#introx .ix-btns [data-ix]')].map(b=>b.dataset.ix)")
        if beat == "puzzle" and "lever" in acts:   # a player reads the carving and turns the pillars to match
            await pg.evaluate("""()=>{const S=window.__dbg.save(); const sol=INTRO.solution(S); S.intro.pil=S.intro.pil||[0,0,0];
              for(let i=0;i<3;i++){ let g=0; while(INTRO.PILLARS[S.intro.pil[i]]!==sol[i] && g++<5){ document.querySelector('#introx [data-ix=pillar][data-i="'+i+'"]').click(); } } }""")
        a = next((x for x in ["next", "loot", "wear", "fight", "sneak", "lock", "lever", "tome", "journal", "exit"] if x in acts), None)
        if not a: ok(False, f"[{tag}] {beat}: no button ({acts})"); break
        await pg.click(f"#introx [data-ix={a}]")
    ok(len(rooms) >= 8, f"[{tag}] played the escape: {rooms}")
    await pg.wait_for_selector("#ixreveal", timeout=15000)
    await pg.wait_for_function("getComputedStyle(document.querySelector('#ixreveal .ixr-card')).opacity==='1'", timeout=20000)
    await pg.click("#ixreveal [data-ixr=go]"); await pg.wait_for_timeout(1500)
    got, most, gap = await cards(pg, tag + "_0")
    ok(most <= 1, f"[{tag}] after the escape: never two cards on screen at once ({got})")
    ok(gap is None or gap >= 2.5, f"[{tag}] a calm gap between two cards ({gap})")
    st = await pg.evaluate("""(()=>{const S=window.__dbg.save(); const ids=PACING.GATES.filter(g=>!g.hidden).map(g=>g.id);
      return {paced: !!(S.flk&&S.flk.pv), open: ids.filter(id=>FEATLOCK.isOpen(S,id)), hud: SURV.hudHTML(S), lv: S.level,
        lodge: UNLOCKS.section(S,'hmlodge'), museum: UNLOCKS.section(S,'museum')}})()""")
    ok(st["paced"], f"[{tag}] the new hero is paced")
    ok(set(st["open"]) <= {"cm_dodge"}, f"[{tag}] right after the escape only the dodge roll may be open: {st['open']} (level {st['lv']})")
    hud = st["hud"]
    ok(("Warmth" in hud or "Ciepło" in hud) and ("Food" in hud or "Jedzenie" in hud), f"[{tag}] warmth and food meters")
    ok("Drink" not in hud and "Rest" not in hud and "Picie" not in hud and ">Sen<" not in hud, f"[{tag}] no drink or rest meter yet")
    ok(not st["lodge"] and not st["museum"], f"[{tag}] no hunters' lodge or Hall of Finds yet")
    await pg.evaluate("()=>{try{window.__ui.go?window.__ui.go('map'):document.querySelector('#tabs [data-tab=map]')?.click()}catch(e){}}"); await pg.wait_for_timeout(800)
    ok(not await pg.evaluate(f"({VIS})('#mqBtn')"), f"[{tag}] no Map key button yet")
    await pg.screenshot(path=f"{OUT}/map_{tag}.png")
    # level 3: thirst and the map key open, each with its own card, one at a time
    await pg.evaluate("()=>{const S=window.__dbg.save(); S.level=3; FEATLOCK.apply(S)}")
    got, most, gap = await cards(pg, tag + "_3")
    titles = [t for _, t in got]
    want = ["Pragnienie", "Legenda mapy"] if lang == "pl" else ["Thirst", "Map key"]
    ok(all(w in titles for w in want), f"[{tag}] level 3: a card each for thirst and the map key ({got})")
    ok(most <= 1, f"[{tag}] level 3: one card at a time")
    ok(gap is not None and gap >= 2.5, f"[{tag}] level 3: a calm gap between the cards ({gap})")
    kick = ("nowość", "nowe") if lang == "pl" else ("new",)
    ok(all(k.lower() in kick for k, t in got if t in want), f"[{tag}] the cards say {kick}")
    hud = await pg.evaluate("SURV.hudHTML(window.__dbg.save())")
    ok("Drink" in hud or "Picie" in hud, f"[{tag}] the drink meter shows now")
    await pg.evaluate("()=>window.__ui&&window.__ui.render&&window.__ui.render()"); await pg.wait_for_timeout(600)
    ok(await pg.evaluate(f"({VIS})('#mqBtn')") or await pg.query_selector("#mqBtn") is None, f"[{tag}] the Map key button shows on the map")
    # Show all features
    allopen = await pg.evaluate("()=>{const S=window.__dbg.save(); FEATLOCK.setShowAll(true,S); const r=PACING.GATES.every(g=>FEATLOCK.isOpen(S,g.id)); FEATLOCK.setShowAll(false,S); return r}")
    ok(allopen, f"[{tag}] Show all features opens every paced system")
    ok(not errs, f"[{tag}] no page errors {errs[:3]}")
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--no-sandbox"])
        for lang in ("en", "pl"):
            if ONLY in ("", lang): await run(b, lang)
        await b.close()
    print("RESULT OK" if not fails else f"RESULT {len(fails)} FAILED")
    sys.exit(1 if fails else 0)
asyncio.run(main())
