# perks2x.js on a phone: the free perk reset card on the Character screen, the bigger perk stars (style diamonds, −/⤢/+
# zoom buttons), one style per tree in the perk list, perk stacks on the fight screen, Polish. One browser; screenshots
# only with SHOTS=1 (to /tmp, never the repo). Usage: python3 perks2x_ui.py PORT
import asyncio, os, sys
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8926"
SHOTS = os.environ.get("SHOTS") == "1"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=(os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)), args=["--no-sandbox"])
        bad = []
        ok = lambda c, m: (print(("ok   " if c else "FAIL ") + m), None if c else bad.append(m))
        try:
            for lang in (os.environ.get("LANGS") or "en,pl").split(","):
                ctx = await b.new_context(viewport={"width": 412, "height": 915}, device_scale_factor=2)
                if lang == "pl": await ctx.add_init_script("localStorage.setItem('rotn_prefs', JSON.stringify({ lang: 'pl' }))")
                errs = []
                pg = await ctx.new_page(); pg.set_default_timeout(180000); pg.on("pageerror", lambda e: errs.append(str(e)))
                await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&notut&p=p2x{lang}"); await pg.wait_for_selector(".press", timeout=180000)
                await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", "Brynja"); await pg.evaluate("document.querySelector('#begin').click()"); await pg.wait_for_timeout(4000)
                await pg.wait_for_function("!!(window.__dbg && window.__dbg.save && window.__dbg.save() && document.querySelector('[data-tab=hero]'))", timeout=240000)
                async def clean(): await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
                async def tab(t):
                    await clean(); await pg.evaluate(f"document.querySelector('[data-tab={t}]').click()"); await pg.wait_for_timeout(600); await clean()
                await pg.evaluate("""()=>{const S=window.__dbg.save(); S.level=40; for (const k in S.skills) S.skills[k].lvl=80; S.perks={armsman:2,fighting_stance:1,oh_parry:2}; }""")
                await tab("hero"); await tab("hero")   # the level-40 unlock notice pops up after the first draw
                # 1. the free reset card
                card = await pg.evaluate("document.querySelector('.p2x-card')?.innerText || ''")
                ok(("Drzewka atutów urosły" if lang == "pl" else "The perk trees have grown").lower() in card.lower(), f"[{lang}] the free reset card shows: {card[:60]!r}")
                # 2. the One-Handed stars: style diamonds, a shut style, zoom buttons
                await pg.evaluate("document.querySelector('[data-act=pskill][data-id=\"One-Handed\"]')?.click()"); await pg.wait_for_timeout(900); await clean()
                dia = await pg.evaluate("document.querySelectorAll('#side .skc .st.sty').length")
                shut = await pg.evaluate("document.querySelectorAll('#side .skc .st.shut').length")
                ok(dia == 3, f"[{lang}] One-Handed shows 3 style stars ({dia})")
                ok(shut == 2, f"[{lang}] the two other styles look shut ({shut})")
                w0 = await pg.evaluate("document.querySelector('#side .skc svg')?.getBoundingClientRect().width || 0")
                await pg.evaluate("document.querySelector('[data-skz=\"+\"]').click()"); await pg.wait_for_timeout(300)
                w1 = await pg.evaluate("document.querySelector('#side .skc svg')?.getBoundingClientRect().width || 0")
                ok(w1 > w0 * 1.15, f"[{lang}] + zooms in ({w0:.0f} → {w1:.0f}px)")
                await pg.evaluate("document.querySelector('[data-skz=\"0\"]').click()"); await pg.wait_for_timeout(300)
                bw = await pg.evaluate("document.querySelector('#side .skc').clientWidth")
                w2 = await pg.evaluate("document.querySelector('#side .skc svg')?.getBoundingClientRect().width || 0")
                ok(w2 <= bw + 2, f"[{lang}] ⤢ fits the whole tree in ({w2:.0f} ≤ {bw}px)")
                if SHOTS:
                    el = await pg.query_selector("#side .skc")
                    if el: await el.screenshot(path=f"/tmp/p2x_sky_{lang}.png")
                # 3. the perk list: Fury is locked by Parry, with a reason
                fury = await pg.evaluate("""(()=>{const b=document.querySelector('[data-act=perk][data-id=oh_fury]'); return b ? b.disabled : null})()""")
                ok(fury is True, f"[{lang}] Berserker's Fury can't be taken next to Parry Master")
                why = await pg.evaluate("PERKS.canTake(window.__dbg.save(), 'oh_fury')")
                ok(why and (("Podążasz" in why) if lang == "pl" else ("one style per tree" in why)), f"[{lang}] the lock explains itself: {why!r}")
                name = await pg.evaluate("document.querySelector('#side').innerText.includes(%s)" % ("'Mistrz parowania'" if lang == "pl" else "'Parry Master'"))
                ok(name, f"[{lang}] new perk names on the list")
                # 4. the free reset: all points back, card gone, styles open
                await pg.evaluate("document.querySelector('.p2x-card [data-act=perkreset]').click()"); await pg.wait_for_timeout(700); await clean()
                pk = await pg.evaluate("Object.keys(window.__dbg.save().perks||{}).length")
                ok(pk == 0, f"[{lang}] the free reset took every perk back ({pk} left)")
                ok(await pg.evaluate("!document.querySelector('.p2x-card')"), f"[{lang}] …and the card is gone")
                # 5. fight chips: momentum on you, a mark on the foe
                chips = await pg.evaluate("""()=>{const S=window.__dbg.save(); S.perks={armsman:1,fighting_stance:1,oh_flow:3,overdraw:1,ar_sniper:1};
                  const f=new G.Fight(S, G.scaleEnemy({...D.ENCOUNTERS.find(e=>/bandit/i.test(e.name))}, 20)); f.p2x={mom:3,rage:0,grit:0,sund:2,sundE:f.e,markE:f.e,markT:2,lastEl:null,focus:0,hurts:0,hesT:-9};
                  return [PERKS2X.chipsHTML(f,'me'), PERKS2X.chipsHTML(f,'foe')];}""")
                ok("p2x-mom" in chips[0] and "p2x-mark" in chips[1] and "p2x-sund" in chips[1], f"[{lang}] fight chips: momentum on you, mark and dents on the foe")
                ok(not errs, f"[{lang}] no page errors {errs[:2]}")
                await ctx.close()
        finally:
            await b.close()
        print("RESULT", "OK" if not bad else f"FAILED {len(bad)}")
        if bad: sys.exit(1)
asyncio.run(main())
