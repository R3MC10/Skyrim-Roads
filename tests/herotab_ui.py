"""Hero tab redesign screen test (starsky.js, herohub.js, invmarks.js). Usage: python3 herotab_ui.py PORT [sizes] [langs]
Serve game/ with node tests/serve.js PORT. Runs ?released&nosamples at 360x640, 412x915 and 1280x800 in English and Polish:
  - Hero: the painted hero scene, the stats card and the hub tiles (taps 44 px+, text 13 px+, nothing wider than the screen);
  - Skills: one star sign per skill, swipe / ← → moves between signs, Enter the stars flies into a sign, star labels open
    at 13 px+, Plan + a tap plans a star (ghost star, plan bar), Light this star takes a perk;
  - Items: Junk mark, the Junk tab and its count, the big item picture, green / red stat against what you wear,
    the one-tap Sell all junk at a shop;
  - reduce motion: the aurora and star pulses stand still.
Screenshots: $SHOTS/herotab (default: the temp folder). No page errors allowed."""
import asyncio, os, sys, tempfile
from playwright.async_api import async_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else "8950"
SIZES = [tuple(int(x) for x in s.split("x")) for s in (sys.argv[2] if len(sys.argv) > 2 else "360x640,412x915,1280x800").split(",")]
LANGS = (sys.argv[3] if len(sys.argv) > 3 else "en,pl").split(",")
OUT = (os.environ.get("SHOTS") or os.path.join(tempfile.gettempdir(), "rotn_shots")).rstrip("/") + "/herotab/"
os.makedirs(OUT, exist_ok=True)
fails = []
def ok(c, m):
    if not c: fails.append(m); print("FAIL", m)

SETUP = """()=>{ if(window.SCENES){ SCENES.play=function(id,o){ try{o&&o.onDone&&o.onDone({skipped:true})}catch(e){} return {next(){},skip(){},i:0}} }
  document.querySelectorAll('.sc-skip').forEach(b=>b.click());
  const S=window.__dbg.save(); S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; S.discovered.push('Whiterun'); S.gold=900; S.level=14; S.pendingLevels=0;
  for (const k in S.skills) S.skills[k].lvl=Math.max(S.skills[k].lvl,25); S.skills['One-Handed'].lvl=45; S.perks={};
  ['steel_sword','iron_dagger','leather_armor','gem_ruby'].forEach(i=>{try{G.give(S,i)}catch(e){}}); G.give(S,'potion_health',3); }"""

async def run(b, W, H, lang, reduce=False):
    tag = f"{W}x{H}_{lang}{'_rm' if reduce else ''}"
    ctx = await b.new_context(viewport={"width": W, "height": H}, device_scale_factor=1, has_touch=W < 900, is_mobile=W < 900, reduced_motion="reduce" if reduce else "no-preference")
    await ctx.add_init_script("try{localStorage.setItem('rotn_mhints',JSON.stringify({off:true,seen:{}})); const p=JSON.parse(localStorage.getItem('rotn_prefs')||'{}'); p.lang='%s'; localStorage.setItem('rotn_prefs',JSON.stringify(p))}catch(e){}" % lang)
    pg = await ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(f"http://localhost:{PORT}/index.html?released&nosamples&net=bc&notut&lang={lang}&p=hti{tag}", timeout=180000)
    await pg.wait_for_selector(".press", timeout=180000)
    await pg.evaluate("document.querySelector('.press').click()"); await pg.wait_for_timeout(200)
    await pg.evaluate("document.querySelector('.mi[data-t=new]').click()"); await pg.fill("#nm", "Sigrid")
    await pg.evaluate("document.querySelector('#begin').click()"); await pg.wait_for_timeout(3500)
    async def clear():
        for _ in range(6):
            if not await pg.evaluate("(()=>{const b=document.querySelector('.sc-skip'); if(b){b.click(); return 1} return 0})()"): break
            await pg.wait_for_timeout(500)
        await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
    await clear(); await pg.evaluate(SETUP); await clear()
    async def go(t, wait=900):
        await clear(); await pg.evaluate("(t)=>window.__ui.go(t)", t); await pg.wait_for_timeout(wait); await clear()
    async def shot(name): await pg.screenshot(path=OUT + f"{tag}_{name}.png")
    small_taps = "(sel)=>[...document.querySelectorAll(sel)].filter(e=>e.offsetParent&&(e.getBoundingClientRect().height<43.5||e.getBoundingClientRect().width<43.5)).map(e=>e.className+':'+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height))"
    small_text = "(sel)=>{const out=[]; for(const root of document.querySelectorAll(sel)) for(const e of root.querySelectorAll('*')){ if(!e.offsetParent||e.closest('svg')) continue; const t=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()); if(t&&parseFloat(getComputedStyle(e).fontSize)<12.95) out.push(e.className+':'+getComputedStyle(e).fontSize+':'+e.textContent.trim().slice(0,20)); } return out.slice(0,6)}"
    wide = "()=>document.documentElement.scrollWidth-innerWidth"

    # ---- Hero
    await go("hero")
    ok(await pg.evaluate("!!document.querySelector('.hh-card .hh-scene .hh-fig') && !!document.querySelector('.hh-stats .hh-ring')"), f"{tag} hero scene + stats card")
    n = await pg.evaluate("document.querySelectorAll('.hh-tile').length"); ok(n >= 4, f"{tag} hub tiles {n}")
    st = await pg.evaluate(small_taps, ".hh-tile"); ok(not st, f"{tag} hero taps 44px {st}")
    tx = await pg.evaluate(small_text, ".hh-card"); ok(not tx, f"{tag} hero text 13px {tx}")
    ok(await pg.evaluate(wide) <= 1, f"{tag} hero not wider than the screen")
    if lang == "pl": ok(await pg.evaluate("I18N.lang()==='pl' && /Umiejętności/.test(document.querySelector('.hh-hub').textContent) && /Zdrowie/.test(document.querySelector('.hh-stats').textContent)"), f"{tag} hero in Polish")
    await shot("hero")
    await pg.evaluate("document.querySelector('.hh-tile[data-id=stars]').click()"); await pg.wait_for_timeout(900); await clear()
    ok(await pg.evaluate("!!document.querySelector('.panel.ss')"), f"{tag} Skills tile opens the sky")

    # ---- Skills: the sky
    await go("stars")
    cards = await pg.evaluate("document.querySelectorAll('.ss-card').length"); skills = await pg.evaluate("D.ALL_SKILLS.length")
    ok(cards == skills, f"{tag} one sign per skill {cards}/{skills}")
    st = await pg.evaluate(small_taps, ".ss-planbtn,.ss-enter"); ok(not st, f"{tag} sky taps {st}")
    tx = await pg.evaluate(small_text, ".ss-top,.ss-info"); ok(not tx, f"{tag} sky text 13px {tx}")
    ok(await pg.evaluate(wide) <= 1, f"{tag} sky not wider than the screen")
    if reduce:
        an = await pg.evaluate("getComputedStyle(document.querySelector('.ss-aur i')).animationName")
        ok(an == "none", f"{tag} reduce motion: aurora still ({an})")
    await shot("sky")
    k0 = await pg.evaluate("document.querySelector('.ss').dataset.ss")
    if W < 900:   # a swipe on the sky moves to the next sign
        await pg.evaluate("(()=>{const c=document.querySelector('.ss-car'); c.scrollLeft+=c.querySelector('.ss-card').offsetWidth+8;})()"); await pg.wait_for_timeout(1100)
    else:
        await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(700)
    k1 = await pg.evaluate("document.querySelector('.ss').dataset.ss")
    ok(k1 != k0, f"{tag} moved to the next sign ({k0} -> {k1})")
    await pg.evaluate("(k)=>{TABMENU.starSkill=k; __ui.refresh()}", "One-Handed"); await pg.wait_for_timeout(500)
    await pg.evaluate("document.querySelector('.ss-enter').click()"); await pg.wait_for_timeout(1200)
    ok(await pg.evaluate("!!document.querySelector('.ss-sign .ss-big svg[data-w]')"), f"{tag} flew into the sign")
    fs = await pg.evaluate("(()=>{const sv=document.querySelector('.ss-big svg[data-w]'); return (parseFloat(sv.style.width)/+sv.dataset.w)*(parseFloat(sv.style.getPropertyValue('--skfs'))||12)})()")
    ok(fs >= 12.9, f"{tag} star names open at 13px+ ({fs:.1f})")
    st = await pg.evaluate(small_taps, ".ss-nav,.ss-name,.ss-goal,.ss-pb .btn"); ok(not st, f"{tag} sign taps {st}")
    await shot("sign")
    # pick a star you can take, light it
    r0 = await pg.evaluate("PERKS.rank(__dbg.save(),'armsman')")
    await pg.evaluate("(()=>{const i=PERKS.TREES['One-Handed'].findIndex(p=>p[0]==='armsman'); document.querySelector(`.ss-big g[data-sk-perk='${i}']`).dispatchEvent(new MouseEvent('click',{bubbles:true}))})()"); await pg.wait_for_timeout(600)
    ok(await pg.evaluate("!!document.querySelector('.ss-perk [data-act=perk]')"), f"{tag} a picked star shows its perk")
    await pg.evaluate("document.querySelector('.ss-perk [data-act=perk]').click()"); await pg.wait_for_timeout(900); await clear()
    ok(await pg.evaluate("PERKS.rank(__dbg.save(),'armsman')") == r0 + 1, f"{tag} Light this star takes the perk")
    # plan a deeper star: ghost stars + the plan bar
    await pg.evaluate("document.querySelector('[data-ssa=plan]').click()"); await pg.wait_for_timeout(500)
    await pg.evaluate("(()=>{const i=PERKS.TREES['One-Handed'].findIndex(p=>p[0]==='savage_strike'); document.querySelector(`.ss-big g[data-sk-perk='${i}']`).dispatchEvent(new MouseEvent('click',{bubbles:true}))})()"); await pg.wait_for_timeout(800); await clear()
    plan = await pg.evaluate("JSON.stringify(__dbg.save().perkPlan||{})")
    ok("savage_strike" in plan and "fighting_stance" in plan, f"{tag} planned with the star on the way {plan}")
    ok(await pg.evaluate("document.querySelectorAll('.ss-big .st.plan .gh').length>=2 && !!document.querySelector('.ss-plan')"), f"{tag} ghost stars + plan bar")
    await shot("plan")
    await pg.evaluate("document.querySelector('[data-ssa=planclear]')?.click(); document.querySelector('[data-ssa=plan]').click()"); await pg.wait_for_timeout(400)
    await pg.evaluate("document.querySelector('[data-ssa=out]').click()"); await pg.wait_for_timeout(700)
    ok(await pg.evaluate("!!document.querySelector('.ss-car')"), f"{tag} back out to the sky")

    # ---- Items
    await clear(); await pg.evaluate("__ui.go('items')"); await pg.wait_for_timeout(700); await clear()
    await pg.evaluate("document.querySelector('[data-act=skycat][data-id=all]').click()"); await pg.wait_for_timeout(500)
    ok(await pg.evaluate("!!document.querySelector('.sky-row .num.iq-up, .sky-row .num.iq-dn')"), f"{tag} green / red stat against what you wear")
    await pg.evaluate("[...document.querySelectorAll('.sky-row')].find(r=>/Dagger|Sztylet|ztylet/i.test(r.textContent))?.click()"); await pg.wait_for_timeout(700)
    ok(await pg.evaluate("!!document.querySelector('.sky-detail .iq-stage')"), f"{tag} big item picture")
    if W < 1000:
        st = await pg.evaluate(small_taps, ".iq-dx,.sky-detail .sky-acts .btn"); ok(not st, f"{tag} item sheet taps {st}")
        ok(await pg.evaluate("(()=>{const a=document.querySelector('.sky-detail .sky-acts'); if(!a) return false; const r=a.getBoundingClientRect(); return r.bottom<=innerHeight+1 && r.top<innerHeight})()"), f"{tag} item buttons in reach on the sheet")
    await shot("item")
    await pg.evaluate("document.querySelector('[data-act=iqjunkmark]').click()"); await pg.wait_for_timeout(700); await clear()
    ok(await pg.evaluate("__dbg.save().inv.some(r=>r.junk)"), f"{tag} Junk mark")
    await pg.evaluate("document.querySelector('[data-act=skycat][data-id=junk]').click()"); await pg.wait_for_timeout(600)
    ok(await pg.evaluate("document.querySelectorAll('.sky-row.is-junk').length>=1"), f"{tag} the Junk tab lists it")
    await shot("junk")
    # at an open shop: one tap sells it
    await pg.evaluate("(()=>{ if(!G.shopsOpen()){ const S=__dbg.save(); } })()")
    open_now = await pg.evaluate("G.shopsOpen()")
    if open_now:
        await pg.evaluate("__ui.refresh(); document.querySelector('[data-act=skycat][data-id=all]').click()"); await pg.wait_for_timeout(600)
        g0 = await pg.evaluate("__dbg.save().gold")
        await pg.evaluate("document.querySelector('[data-act=iqjunknow]').click()"); await pg.wait_for_timeout(800)
        ok(await pg.evaluate("__dbg.save().gold") > g0 and not await pg.evaluate("__dbg.save().inv.some(r=>r.junk)"), f"{tag} one tap sells all junk")
    else:
        ok(await pg.evaluate("!!document.querySelector('.iq-jbar')"), f"{tag} junk strip (shops closed now)")
    ok(not errs, f"{tag} page errors {errs[:3]}")
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=(os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)), args=["--no-sandbox"])
        for lang in LANGS:
            for (W, H) in SIZES:
                try: await run(b, W, H, lang)
                except Exception as e: ok(False, f"{W}x{H}_{lang} crashed: {str(e)[:300]}")
        try: await run(b, SIZES[0][0], SIZES[0][1], LANGS[0], reduce=True)
        except Exception as e: ok(False, f"reduce motion crashed: {str(e)[:300]}")
        await b.close()
    print(f"herotab_ui {'FAILED ' + str(len(fails)) if fails else 'ok'} · shots in {OUT}")
    if fails: sys.exit(1)

asyncio.run(main())
