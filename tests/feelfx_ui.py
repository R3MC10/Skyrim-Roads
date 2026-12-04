"""feelfx_ui.py: the feel pass on screen (feelfx.js, levelup.js, musicdir.js, the Polish font parts), at 360x640 and 1280x800.
  - a quest banner slides in at the top left with its objective, inside the screen; a finished quest follows after it;
    it waits while a fight is open;
  - the level-up flourish sits in the middle with its ring, and "Choose what grows" opens the pillars;
  - Polish letters render in each bundled font (same width with a serif or a monospace fallback behind it = no fallback);
  - music: town → combat → town picks the right slot, the fight fades in fast and out slowly; the menu opens with no errors.
Usage: node tests/serve.js 8970 &   then   python3 tests/feelfx_ui.py 8970      Screenshots go to $SHOTS or the temp folder."""
import asyncio, os, sys, tempfile
from playwright.async_api import async_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else "8970"
SHOTS = (os.environ.get("SHOTS") or os.path.join(tempfile.gettempdir(), "rotn_shots")).rstrip("/\\") + "/feelfx_"
os.makedirs(os.path.dirname(SHOTS), exist_ok=True)
fails = []


def ok(c, m):
    print(("ok   " if c else "FAIL ") + m)
    if not c:
        fails.append(m)


PL = "Zażółć gęślą jaźń ŁĄĘŚŻŹĆŃ"
FONTS = [("Cormorant Garamond", 600, "normal"), ("Cormorant Garamond", 700, "normal"), ("Cormorant Garamond", 600, "italic"), ("Cinzel", 600, "normal"), ("Cinzel", 700, "normal"),
         ("Barlow Semi Condensed", 400, "normal"), ("Barlow Semi Condensed", 500, "normal"), ("Barlow Semi Condensed", 600, "normal"), ("Barlow Condensed", 500, "normal"), ("Barlow Condensed", 600, "normal")]


async def run(p, name, vp, mobile):
    exe = os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)
    b = await p.chromium.launch(executable_path=exe, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    ctx = await b.new_context(viewport=vp, device_scale_factor=2 if mobile else 1, has_touch=mobile)
    errs = []
    pg = await ctx.new_page()
    pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(f"http://localhost:{PORT}/index.html?assets&net=bc&notut&hub=0&audio&p=ffx{name}")
    await pg.wait_for_timeout(1500)
    for _ in range(120):
        if await pg.query_selector("#nm"):
            break
        await pg.evaluate("(document.querySelector('.mi[data-t=new]')||document.querySelector('.press')||document.querySelector('#title'))?.click()")
        await pg.wait_for_timeout(500)
    await pg.fill("#nm", "Sigrid")
    await pg.evaluate("document.querySelector('#begin').click()")
    await pg.wait_for_function("window.__dbg && window.__dbg.save && window.__dbg.save()", timeout=60000)
    await pg.wait_for_timeout(1500)
    clear = "document.querySelectorAll('#modal,.lvn,#qbanner .qbn').forEach(m=>m.remove())"
    await pg.evaluate(clear)
    await pg.evaluate("()=>{const S=window.__dbg.save(); S.level=6; S.charXp=60; window.__ui.refresh(); }")
    await pg.wait_for_timeout(800)
    await pg.evaluate(clear)
    W, H = vp["width"], vp["height"]

    # 1) quest banner, top left, with its objective
    await pg.evaluate("()=>{ POLISH.banner('quest','Quest started','The Long Road North to the Hall of the Old Kings'); POLISH.banner('objective','Objective','Talk to the steward in the great hall'); }")
    await pg.wait_for_timeout(1300)
    r = await pg.evaluate("(()=>{const e=document.querySelector('#qbanner .qbn'); if(!e) return null; const b=e.getBoundingClientRect(); return {l:b.left,t:b.top,r:b.right,b:b.bottom,txt:e.innerText, ob:!!e.querySelector('.qbn-ob'), font:getComputedStyle(e.querySelector('.qbn-tx b')).fontFamily}})()")
    ok(r is not None, f"{name}: quest banner shows")
    if r:
        ok(r["l"] < 40 and r["t"] < H * 0.45, f"{name}: banner sits top-left ({r['l']:.0f},{r['t']:.0f})")
        ok(r["r"] <= W + 1 and r["b"] <= H, f"{name}: banner inside the screen (right {r['r']:.0f} of {W})")
        ok("Long Road" in r["txt"] and r["ob"], f"{name}: title and objective: {r['txt']!r}")
        ok("Cormorant" in r["font"], f"{name}: the quest's name in the serif ({r['font']})")
    await pg.screenshot(path=f"{SHOTS}{name}_1_banner.png")
    await pg.evaluate("POLISH.banner('quest','Quest completed','Rats in the Cellar')")
    t2 = ""
    for _ in range(40):   # after the first one's time is up
        await pg.wait_for_timeout(250)
        t2 = await pg.evaluate("document.querySelector('#qbanner .qbn:not(.out)')?.innerText||''")
        if "Rats" in t2:
            break
    ok("Rats" in t2 and "completed" in t2.lower(), f"{name}: the finished quest follows: {t2!r}")
    await pg.screenshot(path=f"{SHOTS}{name}_2_done.png")
    await pg.wait_for_timeout(4600)
    # waits while a fight is open
    await pg.evaluate("()=>{const d=document.createElement('div'); d.id='tbf'; document.body.appendChild(d); FEELFX.push({kind:'job', name:'Clear the mine'});}")
    await pg.wait_for_timeout(900)
    ok(not await pg.evaluate("!!document.querySelector('#qbanner .qbn')"), f"{name}: no banner over a fight")
    await pg.evaluate("document.getElementById('tbf').remove()")
    await pg.wait_for_timeout(1300)
    ok(await pg.evaluate("!!document.querySelector('#qbanner .qbn-job')"), f"{name}: banner shows once the fight closes")
    await pg.wait_for_timeout(3800)

    # 2) level-up flourish in the middle, then the choice
    # (a level that opens something new shows the big rewards card instead: keep this one plain)
    await pg.evaluate("()=>{ if (typeof REWARDS!=='undefined') REWARDS.onLevel = () => false; const S=__dbg.save(); S.charXp=F.charXpNeeded(S.level)-5; G.raiseSkill(S,'Smithing');}")
    lv = None
    for _ in range(40):
        await pg.wait_for_timeout(250)
        await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")   # a window that popped up meanwhile
        lv = await pg.evaluate("(()=>{const e=document.querySelector('#lvln .lvn-flourish'); if(!e) return null; const b=e.getBoundingClientRect(); return {cx:(b.left+b.right)/2, cy:(b.top+b.bottom)/2, mid:document.getElementById('lvln').classList.contains('lvn-mid'), rays:e.querySelectorAll('.lvf-rays i').length, go:!!e.querySelector('[data-lvf=go]'), n:e.querySelector('.lvn-n')?.textContent}})()")
        if lv:
            break
    ok(lv is not None, f"{name}: level-up flourish shows")
    if lv:
        ok(abs(lv["cx"] - W / 2) < 24 and lv["mid"] and H * 0.15 < lv["cy"] < H * 0.7, f"{name}: flourish centred ({lv['cx']:.0f},{lv['cy']:.0f})")
        ok(lv["rays"] == 12 and lv["go"] and lv["n"] == "7", f"{name}: ring, level 7, choose button")
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path=f"{SHOTS}{name}_3_levelup.png")
        await pg.evaluate("()=>{ document.querySelectorAll('#modal').forEach(m=>m.remove()); document.querySelector('[data-lvf=go]')?.click(); }")
        await pg.wait_for_timeout(700)
        ok(await pg.evaluate("document.querySelectorAll('#lvlpick .lvk-p').length") == 3, f"{name}: Choose what grows opens the pillars")
        await pg.evaluate("document.querySelector('#lvlpick [data-lvk=later]')?.click()")

    # 3) Polish letters in each font: no fallback = the same width whatever stands behind it
    await pg.evaluate("document.fonts.ready")
    res = await pg.evaluate("""async (a)=>{ const [txt, fonts]=a, out=[];
      for (const [fam,w,st] of fonts) { const f=`${st} ${w} 32px "${fam}"`; await document.fonts.load(f, txt);
        const m=(fb)=>{const s=document.createElement('span'); s.textContent=txt; s.style.cssText=`position:absolute;left:-9999px;white-space:nowrap;font:${st} ${w} 32px "${fam}", ${fb}`; document.body.appendChild(s); const x=s.getBoundingClientRect().width; s.remove(); return x;};
        out.push([fam+' '+w+' '+st, m('monospace'), m('serif'), document.fonts.check(f, 'ąęłśż')]); }
      return out; }""", [PL, FONTS])
    for nm, a, s, chk in res:
        ok(abs(a - s) < 0.5 and chk, f"{name}: Polish letters in {nm} (width {a:.1f} vs {s:.1f})")

    # 4) music follows the moment (needs audio files; skipped if the browser has no audio)
    await pg.mouse.click(W // 2, H // 2)
    await pg.wait_for_timeout(2600)
    st = await pg.evaluate("SOUND.state")
    if st["ctx"] != "none":
        await pg.evaluate("()=>{SOUND.ambience({scene:'town', weather:'clear', tod:'day'}); SOUND.mood('day');}")
        await pg.wait_for_timeout(700)
        t_town = await pg.evaluate("SOUND.state.track")
        await pg.evaluate("()=>{ window.__m0 = SOUND.mood; SOUND.mood('combat'); SOUND.mood = ()=>{}; }")   # hold the fight mood (the game's own beat would reset it)
        await pg.wait_for_timeout(500)
        t_fight, f_in = await pg.evaluate("[SOUND.state.track, SOUND.lastFade]")
        await pg.evaluate("()=>{ SOUND.mood = window.__m0; SOUND.mood('day'); }")
        await pg.wait_for_timeout(500)
        t_back, f_out = await pg.evaluate("[SOUND.state.track, SOUND.lastFade]")
        ok(t_town == "town" and t_fight == "combat" and t_back == "town", f"{name}: music town → combat → town ({t_town}, {t_fight}, {t_back})")
        ok(f_in and f_in["in"] <= 0.3 and f_out and f_out["in"] >= 1, f"{name}: fast into the fight, slow out ({f_in}, {f_out})")
        await pg.evaluate("SOUND.set('musOffTown', true)")
        await pg.wait_for_timeout(300)
        ok(await pg.evaluate("SOUND.state.track") is None, f"{name}: town music off → quiet")
        await pg.evaluate("SOUND.set('musOffTown', false)")
    else:
        print(f"{name}: no audio in this browser, music checks skipped")
    # the menu opens and closes (deep thum) without errors
    await pg.evaluate("window.__ui && TABMENU.openHub && TABMENU.openHub()")
    await pg.wait_for_timeout(600)
    ok(not errs, f"{name}: no page errors {errs[:3]}")
    await b.close()


async def main():
    async with async_playwright() as p:
        for name, vp, mob in [("phone", {"width": 360, "height": 640}, True), ("pc", {"width": 1280, "height": 800}, False)]:
            await run(p, name, vp, mob)
    print("feelfx_ui: " + ("ok" if not fails else f"FAILED {len(fails)}"))
    sys.exit(1 if fails else 0)

asyncio.run(main())
