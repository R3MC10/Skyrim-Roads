"""Spells mod on a 360x640 phone (spellsmod.js, spellresearch.js): the Magic menu with 170+ spells stays readable
(categories incl. Favourites and Rituals, tier filter, search by name or element, a star for favourites, combos in the
details, no sideways scrolling), in English and Polish; and spell research at the College (pick school / effect /
shape, pay, wait, the spell lands in the spellbook). python3 spellsmod_ui.py <port> — prints RESULT OK."""
import asyncio, sys
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8931"

async def run(b, lang, errs):
    ctx = await b.new_context(viewport={"width": 360, "height": 640}, device_scale_factor=2)
    await ctx.add_init_script(f"try{{const p=JSON.parse(localStorage.getItem('rotn_prefs')||'{{}}');p.lang='{lang}';localStorage.setItem('rotn_prefs',JSON.stringify(p));localStorage.setItem('rotn_lang','{lang}')}}catch(e){{}}")
    pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(f"{lang}: {e}"))
    # ?released: the game as players get it (the new campaign and its names on)
    await pg.goto(f"http://localhost:{PORT}/index.html?released&nosamples&net=bc&notut&hub=0&p=smod{lang}"); await pg.wait_for_timeout(2500)
    await pg.click(".press"); await pg.wait_for_timeout(500); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(800)
    for _ in range(15):
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save())"): break
        try:
            if await pg.query_selector("#nm"): await pg.fill("#nm", "Spellwright")
            bt = await pg.query_selector("#begin")
            if bt: await bt.click(timeout=1500)
        except Exception: pass
        await pg.wait_for_timeout(600)
    await pg.evaluate("() => { const S = window.__dbg.save(); if (S.intro) S.intro.done = true; }")
    await pg.wait_for_timeout(1000)
    await pg.evaluate("setInterval(()=>document.querySelectorAll('#modal,#scene,.sc,#ixcold,.toast').forEach(m=>m.remove()),250)")
    await pg.evaluate("""()=>{const S=window.__dbg.save(); S.gold=20000; S.level=30; for (const k of ['Destruction','Alteration','Illusion','Conjuration','Restoration','Mysticism']) S.skills[k].lvl=60;
      S.spells=[...new Set([...S.spells, ...Object.keys(D.SPELLS).filter(k=>!D.SPELLS[k].custom&&!D.SPELLS[k].hidden)])];}""")
    res = {}
    await pg.evaluate("__ui.openMenu('magic')"); await pg.wait_for_timeout(700)
    rows = await pg.evaluate("document.querySelectorAll('#sky .sky-row').length")
    res["all_rows"] = rows >= 150
    res["no_sideways"] = await pg.evaluate("document.documentElement.scrollWidth <= 362 && (document.querySelector('#sky')?.scrollWidth||0) <= 362")
    cats = await pg.evaluate("[...document.querySelectorAll('#sky .sky-cat')].map(b=>b.dataset.id)")
    res["cats"] = all(c in cats for c in ("favs", "rites", "destruction", "mysticism"))
    # our own magic names (worldnames_magic.js): the old ones never show
    alltxt = await pg.evaluate("document.querySelector('#sky')?.innerText||''")
    if lang == "pl": res["new_names"] = "Płonąca kula" in alltxt and "Kula ognista" not in alltxt and "Zniszczenie" not in alltxt
    else: res["new_names"] = "Blazing Orb" in alltxt and "Fireball" not in alltxt and "Destruction" not in alltxt and "Oakflesh" not in alltxt
    await pg.screenshot(path=f"smod_all_{lang}.png")
    # Rituals
    await pg.evaluate("document.querySelector('#sky [data-act=skycat][data-id=rites]')?.click()"); await pg.wait_for_timeout(300)
    res["rites_tab"] = await pg.evaluate("document.querySelectorAll('#sky .sky-row').length") == 6
    # Destruction + search by element
    await pg.evaluate("document.querySelector('#sky [data-act=skycat][data-id=destruction]')?.click()"); await pg.wait_for_timeout(300)
    nd = await pg.evaluate("document.querySelectorAll('#sky .sky-row').length")
    await pg.fill("#skysearch", "mróz" if lang == "pl" else "frost"); await pg.wait_for_timeout(500)
    nf = await pg.evaluate("document.querySelectorAll('#sky .sky-row').length")
    res["search_element"] = 3 <= nf < nd
    names = await pg.evaluate("[...document.querySelectorAll('#sky .sky-row .sk-nm')].map(b=>b.textContent)")
    res["search_hits"] = any(("Szronowa" if lang == "pl" else "Rime Dart") in n for n in names)
    # tap a spell: numbers, combos, star
    await pg.evaluate("document.querySelector('#sky .sky-row[data-id=\"spell:rime_dart\"]')?.click()"); await pg.wait_for_timeout(400)
    det = await pg.evaluate("document.querySelector('#sky .sky-detail')?.innerText||''")
    res["combos_shown"] = ("Kombinacje" if lang == "pl" else "Combos") in det and (("Wybuch pary" if lang == "pl" else "Steam Burst") in det)
    await pg.screenshot(path=f"smod_detail_{lang}.png")
    await pg.evaluate("document.querySelector('#sky [data-act=spellstar]')?.click()"); await pg.wait_for_timeout(300)
    await pg.fill("#skysearch", ""); await pg.wait_for_timeout(300)
    await pg.evaluate("document.querySelector('#sky [data-act=skycat][data-id=favs]')?.click()"); await pg.wait_for_timeout(300)
    fav = await pg.evaluate("[...document.querySelectorAll('#sky .sky-row')].map(b=>b.dataset.id)")
    res["favourite"] = "spell:rime_dart" in fav and len(fav) <= 3
    if lang == "pl":
        txt = await pg.evaluate("document.querySelector('#sky')?.innerText||''")
        res["pl_words"] = "ulubione" in txt.lower() and "obrzędy" in txt.lower()
    await pg.evaluate("document.querySelector('#sky [data-act=skyclose]')?.click()"); await pg.wait_for_timeout(300)
    # research at the College
    await pg.evaluate("""()=>{const S=window.__dbg.save(); S.location='Winterhold'; [S.x,S.y]=WORLD.places.Winterhold; if(!S.discovered.includes('Winterhold')) S.discovered.push('Winterhold');
      G.give(S,'ing_luna_moth',6); G.give(S,'ing_fire_salts',3); window.__ui?.refresh?.();}""")
    for sel in ("[data-tab=world]", "[data-tab=town]"):
        await pg.evaluate(f"document.querySelector('{sel}')?.click()"); await pg.wait_for_timeout(500)
    await pg.evaluate("document.querySelector('[data-act=shop][data-id=craft]')?.click()"); await pg.wait_for_timeout(700)
    if not await pg.evaluate("!!document.querySelector('#side .sr-box')"): print("SHOPS", await pg.evaluate("[...document.querySelectorAll('[data-act=shop]')].map(b=>b.dataset.id).join(',')"), await pg.evaluate("window.__dbg.save().level"))
    res["research_box"] = await pg.evaluate("!!document.querySelector('#side .sr-box')")
    for k, v in (("school", "Illusion"), ("effect", "hex"), ("shape", "linger")):
        await pg.evaluate(f"document.querySelector('#side [data-act=srch][data-k={k}][data-id={v}]')?.click()"); await pg.wait_for_timeout(300)
    box = await pg.query_selector("#side .sr-box")
    if box: await box.scroll_into_view_if_needed(); await box.screenshot(path=f"smod_research_{lang}.png")
    res["research_no_sideways"] = await pg.evaluate("document.documentElement.scrollWidth <= 362")
    g0 = await pg.evaluate("window.__dbg.save().gold")
    await pg.evaluate("document.querySelector('#side [data-act=srch][data-k=go]')?.click()"); await pg.wait_for_timeout(500)
    res["research_started"] = await pg.evaluate("!!window.__dbg.save().research") and await pg.evaluate("window.__dbg.save().gold") < g0
    if not res["research_started"]: print("SIDE", (await pg.evaluate("document.querySelector('#side')?.innerText||''"))[:900])
    await pg.evaluate("()=>{const S=window.__dbg.save(); if (S.research) S.research.until=G.now()-1;}")
    for sel in ("[data-tab=world]", "[data-tab=town]", "[data-act=shop][data-id=craft]"):   # open the College's spellcraft again: finished research lands
        await pg.evaluate(f"document.querySelector('{sel}')?.click()"); await pg.wait_for_timeout(500)
    res["research_done"] = await pg.evaluate("(window.__dbg.save().customSpells||[]).some(c=>c.rs && window.__dbg.save().spells.includes(c.id))")
    if lang == "pl":
        t = await pg.evaluate("document.querySelector('#side .sr-box')?.innerText||''")
        res["research_pl"] = ("badania nad zaklęciami" in t.lower() or "badania zaklęć" in t.lower()) and "zbadane" in t.lower() and "Mistycyzm" not in t
        if not res["research_pl"]: print("SRBOX", t[:1500])
    await ctx.close()
    return res

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--no-sandbox"])
        allres = {}
        for lang in ("en", "pl"):
            r = await run(b, lang, errs)
            print(lang, r); allres.update({f"{lang}_{k}": v for k, v in r.items()})
        await b.close()
    bad = [k for k, v in allres.items() if not v]
    if errs: print("PAGE ERRORS", errs[:5])
    print("RESULT", "OK" if not bad and not errs else "FAIL " + ", ".join(bad))

asyncio.run(main())
