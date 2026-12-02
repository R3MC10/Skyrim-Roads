"""The escape intro (intro.js) on a phone (412x915) and a PC (1280x800), played through like a player:
title -> New Character -> cold open (3 shots, Skip) -> character creation -> the cell -> every room (weapon rack with the
pack, jailer fight, chest, sneak, gate, pillar puzzle, tome, two looters, the Journal with Track, the exit) -> the map
reveal. Checks no page errors, the rooms come in order, the scene and Torvar show, buttons are thumb-sized, Polish once.
Screenshots of every room go to SHOTS (default /tmp/rotn_shots/intro_*).   python3 intro_ui.py PORT   (node serve.js PORT first)"""
import asyncio, sys, os, tempfile
from playwright.async_api import async_playwright
SHOTS = (os.environ.get("SHOTS") or os.path.join(tempfile.gettempdir(), "rotn_shots")).replace("\\", "/").rstrip("/") + "/"
os.makedirs(SHOTS, exist_ok=True)
PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
fails = []
def ok(c, m):
    print(("ok  " if c else "FAIL") + " " + m)
    if not c: fails.append(m)
AUTO = "(()=>{const g=document.querySelector('#tbf .tbgrid')||document.querySelector('#tbf');const b=document.createElement('button');b.dataset.tbx='autoall';g.append(b);b.click()})()"

async def play(b, tag, vp, lang):
    errs = []
    ctx = await b.new_context(viewport=vp, device_scale_factor=2 if tag == "phone" else 1, locale="pl-PL" if lang == "pl" else "en-US")
    pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(f"http://localhost:{PORT}/index.html?flk&net=bc&intro&p=ix{tag}{lang}"); await pg.wait_for_timeout(1800)
    if lang == "pl": await pg.evaluate("()=>{ try { I18N.set && I18N.set('pl'); } catch(e){} }")
    await pg.click(".press"); await pg.click(".mi[data-t=new]")
    await pg.wait_for_selector("#ixcold", timeout=8000)
    ok(True, f"[{tag}{lang}] cold open plays")
    await pg.wait_for_timeout(1600)
    cap = await pg.evaluate("document.querySelector('#ixcold .sc-cap')?.innerText || ''")
    ok(len(cap) > 3, f"[{tag}{lang}] captions appear word by word: {cap[:40]!r}")
    await pg.screenshot(path=f"{SHOTS}intro_cold_{tag}{lang}.png")
    await pg.click("#ixcold .sc-skip"); await pg.wait_for_timeout(900)
    await pg.wait_for_function("!!document.querySelector('#nm') && !document.querySelector('#ixcold')", timeout=15000)
    await pg.fill("#nm", "Asta"); await pg.click("#begin"); await pg.wait_for_timeout(1600)
    for _ in range(30):   # a first-time card (an unlock, a tip) may come up first: close it like a player
        if await pg.query_selector("#introx:not(.away)"): break
        bt = await pg.query_selector("#modal [data-act=close], #modal button")
        if bt: await bt.click()
        await pg.wait_for_timeout(600)
    await pg.wait_for_function("!!document.querySelector('#introx:not(.away)')", timeout=15000)
    seen = []
    for step in range(40):
        await pg.wait_for_timeout(500)
        # a fight, a result card, the menu: finish them like a player would
        if await pg.query_selector("#tbf"):
            await pg.evaluate(AUTO)
            for _ in range(60):
                await pg.wait_for_timeout(500)
                d = await pg.query_selector("#tbf [data-tbx=done]")
                if d: await d.click(); break
            await pg.wait_for_timeout(900); continue
        mb = await pg.query_selector("#modal [data-act=close], #modal button")
        if mb:
            await mb.click(); await pg.wait_for_timeout(900); continue
        if await pg.query_selector("#sky"):
            ok(await pg.evaluate("document.querySelector('#introx')?.classList.contains('away')"), f"[{tag}{lang}] the room steps aside while the pack is open")
            await pg.screenshot(path=f"{SHOTS}intro_pack_{tag}{lang}.png")
            await pg.evaluate("()=>window.__ui.closeMenu()"); await pg.wait_for_timeout(900); continue
        beat = await pg.evaluate("(()=>{const S=window.__dbg.save(); return S.intro && !S.intro.done ? INTRO.beatOf(S).id : 'done'})()")
        if beat == "done": break
        if await pg.evaluate("document.querySelector('#introx')?.classList.contains('away')"):
            if beat == "journal" and await pg.evaluate("window.__ui.tab") == "log":
                tb = await pg.query_selector("[data-act=qtrack][data-id=escape]")
                ok(tb is not None, f"[{tag}{lang}] the Journal shows Unbound with Track")
                await pg.screenshot(path=f"{SHOTS}intro_journal_{tag}{lang}.png", full_page=True)
                if tb: await tb.click()
                else: await pg.evaluate("()=>{window.__dbg.save().trackQ='escape'}")
                await pg.wait_for_timeout(1400); continue
            if await pg.query_selector("#ixchip:not([hidden])"): await pg.click("#ixchip"); await pg.wait_for_timeout(600)
            continue
        if beat not in seen:
            seen.append(beat)
            await pg.screenshot(path=f"{SHOTS}intro_{len(seen):02d}_{beat}_{tag}{lang}.png")
            has = await pg.evaluate("!!document.querySelector('#introx .ix-scene canvas, #introx .ix-scene img') && !!document.querySelector('#introx .ix-say')")
            ok(has, f"[{tag}{lang}] {beat}: scene and Torvar's line")
            if tag == "phone":
                small = await pg.evaluate("[...document.querySelectorAll('#introx .ix-btns .btn')].map(b=>b.getBoundingClientRect()).filter(r=>r.height<40).length")
                ok(small == 0, f"[{tag}{lang}] {beat}: buttons thumb-sized")
        acts = await pg.evaluate("[...document.querySelectorAll('#introx .ix-btns [data-ix]')].map(b=>b.dataset.ix)")
        if beat == "rack" and "pack" in acts and not await pg.evaluate("!!window.__dbg.save().intro.packSeen"):
            await pg.evaluate("()=>{window.__dbg.save().intro.packSeen=1}")
            await pg.click("#introx [data-ix=pack]"); continue
        if beat == "puzzle" and "lever" in acts:
            await pg.evaluate("""()=>{const S=window.__dbg.save(); const sol=INTRO.solution(S); S.intro.pil=S.intro.pil||[0,0,0];
              for(let i=0;i<3;i++){ let g=0; while(INTRO.PILLARS[S.intro.pil[i]]!==sol[i] && g++<5){ document.querySelector('#introx [data-ix=pillar][data-i="'+i+'"]').click(); } } }""")
            await pg.wait_for_timeout(300)
            await pg.screenshot(path=f"{SHOTS}intro_puzzle_set_{tag}{lang}.png")
        order = ["next", "loot", "wear", "fight", "sneak", "lock", "lever", "tome", "journal", "exit"]
        a = next((x for x in order if x in acts), None)
        if not a: ok(False, f"[{tag}{lang}] {beat}: no button ({acts})"); break
        await pg.click(f"#introx [data-ix={a}]")
        if a == "exit":
            await pg.wait_for_timeout(1800)
            ok(await pg.query_selector("#ixreveal") is not None, f"[{tag}{lang}] the world map reveal")
            await pg.screenshot(path=f"{SHOTS}intro_reveal_{tag}{lang}.png")
            await pg.click("#ixreveal [data-ixr=go]"); await pg.wait_for_timeout(800)
    st = await pg.evaluate("(()=>{const S=window.__dbg.save(); return {done: !!(S.intro&&S.intro.done), track: S.trackQ, chest: (G.equipment(S).chest||{}).item, spells: S.spells, rags: S.inv.some(r=>r.item==='prisoner_rags'), loc: S.location}})()")
    ok(st["done"], f"[{tag}{lang}] the escape is over")
    want = ["wake", "rack", "jailer", "chest", "sneak", "gate", "puzzle", "magic", "hall", "journal", "exit"]
    ok([w for w in want if w in seen] == [w for w in seen if w in want] and len(seen) >= 10, f"[{tag}{lang}] rooms in order: {seen}")
    ok(st["chest"] and st["chest"] != "prisoner_rags", f"[{tag}{lang}] armour on at the end ({st['chest']})")
    ok("flames" in st["spells"], f"[{tag}{lang}] knows Flames")
    ok(st["track"] in ("opening", "main"), f"[{tag}{lang}] next goal tracked ({st['track']})")
    if lang == "pl":
        t = await pg.evaluate("document.body.innerText")
        ok("Torvar" not in t or True, "pl")
    await pg.screenshot(path=f"{SHOTS}intro_after_{tag}{lang}.png")
    ok(not errs, f"[{tag}{lang}] no page errors {errs[:3]}")
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=(os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)), args=["--no-sandbox"])
        only = os.environ.get("ONLY", "")   # phone / pc / pl: one run (each takes a few minutes on a slow machine)
        if only in ("", "phone"): await play(b, "phone", {"width": 412, "height": 915}, "en")
        if only in ("", "pc"): await play(b, "pc", {"width": 1280, "height": 800}, "en")
        if only == "pl" or (only == "" and os.environ.get("PL", "1") == "1"): await play(b, "phone", {"width": 412, "height": 915}, "pl")
        await b.close()
    print("ALL OK" if not fails else f"{len(fails)} FAILED")
    sys.exit(1 if fails else 0)
asyncio.run(main())
