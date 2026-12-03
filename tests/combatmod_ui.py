"""Combat mod (combatmod.js) on a phone, 360x640, the game as players get it (?released): a road fight with bandits.
Checks: the Dodge roll move is in the dock and costs AP + stamina, tapping it puts a "ready to roll" chip on your frame
and a line in the log, a foe's blow at you can then come out as "Dodged" (tried a few rounds), the foe's intent chips
show, an injury shows on the hero page and the survival sheet, in English and in Polish, with no page errors and
nothing poking out sideways. Screenshots go to SHOTS (default /tmp/combatmod_ui), never into the repo.
  node serve.js 8970 &   then   python3 combatmod_ui.py 8970"""
import asyncio, os, sys
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8970"
OUT = os.environ.get("SHOTS", "/tmp/combatmod_ui"); os.makedirs(OUT, exist_ok=True)
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)

START = """()=>{ document.querySelectorAll('#modal').forEach(m=>m.remove());
  const S=window.__dbg.save(); if (S.intro) S.intro.done=true; S.level=20; S.skills.Acrobatics.lvl=40; S.dungeon=null; S.trip=null;
  S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; S.location=null; G.startTrip(S,'Riverwood',WORLD.places.Riverwood.slice(0,2));
  const d=ENC.byId.banditToll; S.trip.status='event'; S.trip.event={id:d.id,title:d.title,enc:true,...d.make(S,ENC.ctx(S))}; window.__dbg.openEvent(); }"""
MYTURN = "(()=>{const b=document.querySelector('#tbf [data-tba=end]'); return !!b && !b.disabled && !(typeof FIGHTART!=='undefined' && FIGHTART.playing && FIGHTART.playing()) && !TB.session?.done})()"
CLEAN = "document.querySelector('[data-obt=off]')?.click(); document.querySelectorAll('#obtip').forEach(e=>e.remove()); document.querySelectorAll('#tip').forEach(e=>{e.style.transition='none'; e.classList.remove('on');})"
# a big blow is coming at you (so the phone tray offers the roll), plenty of breath, the foe stays up
SETUP = """()=>{ const s=TB.session, f=s.f; f.sp=Math.max(f.sp,300); f.hp=Math.max(f.hp, G.maxHealth(f.s)*0.9); f.ehp=Math.max(f.ehp, s.ehpMax*0.9);
  if (f.kit) f.kit.windup='smash'; TB.redraw(s,{turn:'me'}); return true; }"""

async def case(b, lang):
    tag = f"360x640_{lang}"
    ctx = await b.new_context(viewport={"width": 360, "height": 640}, has_touch=True, locale=("pl-PL" if lang == "pl" else "en-US"))
    await ctx.add_init_script(f"if(!localStorage.getItem('rotn_prefs'))localStorage.setItem('rotn_prefs',JSON.stringify({{lang:'{lang}',tips:false}}))")
    pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    async def shot(n): await pg.screenshot(path=os.path.join(OUT, f"{tag}_{n}.png"))
    async def my_turn():
        for _ in range(100):
            await pg.evaluate(CLEAN)
            if await pg.evaluate(MYTURN): return True
            if await pg.evaluate("!!TB.session?.done"): return False
            if await pg.evaluate("!!document.querySelector('#tbf [data-tbx=skip]')"):
                try: await pg.click("#tbf [data-tbx=skip]", timeout=3000)
                except Exception: pass
            await pg.wait_for_timeout(250)
        return False
    for _ in range(3):
        await pg.goto(f"http://localhost:{PORT}/index.html?notut&released&tb&p=cm{lang}"); await pg.wait_for_timeout(2000)
        if await pg.evaluate("typeof ENC!=='undefined' && typeof CMOD!=='undefined'"): break
    ok(await pg.evaluate("typeof CMOD!=='undefined'"), f"{tag}: combatmod.js loaded")
    await pg.click(".press"); await pg.wait_for_timeout(500); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(800)
    for _ in range(15):
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save())"): break
        try:
            if await pg.query_selector("#nm"): await pg.fill("#nm", "Turlak")
            bt = await pg.query_selector("#begin")
            if bt: await bt.click(timeout=1500)
        except Exception: pass
        await pg.wait_for_timeout(600)
    for _ in range(4):   # the trip event sometimes opens late
        await pg.evaluate(START); await pg.wait_for_timeout(600)
        if await pg.evaluate("!!document.querySelector('#modal [data-act=ev][data-c=fight]')"): break
    await pg.evaluate("document.querySelector('#modal [data-act=ev][data-c=fight]')?.click()"); await pg.wait_for_timeout(800)
    ok(await my_turn(), f"{tag}: the fight starts on your turn")
    await pg.evaluate(SETUP); await pg.wait_for_timeout(500); await pg.evaluate(CLEAN)
    has = await pg.evaluate("!!document.querySelector('#tbf [data-tba=\"rx:dodge\"]')")
    ok(has, f"{tag}: the Dodge roll move sits in the dock")
    ok(await pg.evaluate("document.querySelectorAll('#tbf .fitg, #tbf [class*=intent], #tbf .fi').length > 0"), f"{tag}: the foe's intent chips show")
    await shot("1_dock")
    sp0 = await pg.evaluate("TB.session.f.sp"); ap0 = await pg.evaluate("TB.session.myActs")
    if has: await pg.click("#tbf [data-tba=\"rx:dodge\"]")
    else: await pg.evaluate("TB.session.act('rx:dodge'); TB.redraw(TB.session,{turn:'me'})")
    await pg.mouse.move(2, 2); await pg.wait_for_timeout(600)
    st = await pg.evaluate("({sp:TB.session.f.sp, ap:TB.session.myActs, dg:TB.session.f.cmDodge||0, chip:!!document.querySelector('#tbf .st.cmdg, .fx-cm_dodge'), log:TB.session.ev.slice(-3).map(e=>e.text).join(' / ')})")
    ok(st["dg"] > 0 and st["sp"] < sp0 and st["ap"] == ap0 + 1, f"{tag}: the roll costs 1 AP and stamina and readies a {st['dg']:.2f} roll")
    ok(st["chip"], f"{tag}: a 'ready to roll' chip on your frame")
    ok(("roll" in st["log"]) if lang == "en" else ("odturl" in st["log"] or "przewr" in st["log"].lower()), f"{tag}: the log says so: {st['log'][:110]}")
    await shot("2_ready")
    # end the turn and let the foes act; within a few rounds a blow at you should be dodged
    dodged = False
    for r in range(6):
        await pg.evaluate(CLEAN)
        try: await pg.click("#tbf [data-tba=end]", timeout=3000)
        except Exception: pass
        await pg.mouse.move(2, 2)
        if not await my_turn(): break
        if await pg.evaluate("TB.session.ev.some(e=>e.kind==='foe' && /\\(dodge roll\\)|przewrót/.test(e.text))"): dodged = True; break
        await pg.evaluate("(()=>{const s=TB.session,f=s.f; f.sp=Math.max(f.sp,300); f.hp=Math.max(f.hp,G.maxHealth(f.s)*0.9); f.ehp=Math.max(f.ehp,s.ehpMax*0.9); f.cmDodge=0.7; f.cmDodgeN=1; TB.redraw(s,{turn:'me'});})()")
    ok(dodged, f"{tag}: a foe's blow at you was dodged within a few rounds")
    await shot("3_after")
    ok(await pg.evaluate("document.scrollingElement.scrollWidth <= innerWidth + 1"), f"{tag}: nothing pokes out sideways in the fight")
    # injuries: hero page and survival sheet
    await pg.evaluate("TB.abort && TB.abort(); document.querySelectorAll('#modal').forEach(m=>m.remove())"); await pg.wait_for_timeout(800)
    await pg.evaluate("(()=>{const S=window.__dbg.save(); S.cmInj=[]; CMOD.give(S,'cracked_ribs'); CMOD.give(S,'deep_cut');})()")
    ht = ""
    for _ in range(5):   # story cards ("Quest added", a letter) can pop up over the map first
        await pg.evaluate("document.querySelectorAll('#modal, .qcard, .qadd').forEach(m=>m.remove()); document.querySelector('[data-tab=hero]')?.click()")
        await pg.wait_for_timeout(700)
        ht = await pg.evaluate("(document.querySelector('.cminjp')||{}).textContent||''")
        if ht: break
    ok(("Cracked ribs" in ht) if lang == "en" else ("Pęknięte żebra" in ht), f"{tag}: the hero page lists the injuries: {ht[:80]!r}")
    el = await pg.query_selector(".cminjp")
    if el:
        try: await el.scroll_into_view_if_needed(timeout=2000)
        except Exception: pass
    await shot("4_hero")
    await pg.evaluate("window.__dbg && (()=>{ const S=window.__dbg.save(); const m=document.createElement('div'); m.id='modal'; m.innerHTML=SURV.infoHTML(S); document.body.appendChild(m); })()")
    await pg.wait_for_timeout(400)
    sv = await pg.evaluate("(document.querySelector('.svsheet .svinj')||{}).textContent||''")
    ok(("Deep cut" in sv) if lang == "en" else ("Głębokie cięcie" in sv), f"{tag}: the survival sheet lists them: {sv[:80]!r}")
    await shot("5_survival")
    ok(await pg.evaluate("document.scrollingElement.scrollWidth <= innerWidth + 1"), f"{tag}: nothing pokes out sideways")
    ok(not errs, f"{tag}: no page errors {errs[:3]}")
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--no-sandbox"])
        try:
            for lang in ["en", "pl"]: await case(b, lang)
        finally: await b.close()
    print("combatmod_ui " + ("ok" if not fails else f"FAILED ({len(fails)})")); sys.exit(1 if fails else 0)
asyncio.run(main())
