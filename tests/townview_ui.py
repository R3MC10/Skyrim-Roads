"""Town, Social and Menu made simple (townview.js, socialhub.js, menuhub.js, settabs.js) on phones (360x640, 412x915) and a PC
(1280x800), in English and Polish:
  Okolica  the town's painting with places on it (apart, inside the picture), every town place still has a row in the
           list, quest markers, the pinned bar (Inn / Journal / Leave), taps >= 44 px, text >= 13 px, a place opens and
           its back button returns, the wilds (a camp) open their own card from the bar, arrows + Enter on a PC.
  Social   People (party card on top, friends below), Together tiles, Chat + Private; every old Social screen id opens.
  Menu     a few big tiles; every screen the hub knew is still one tap away (big tile or All screens); tap sizes.
  Settings five tabs, each shows something; search for a setting lands on the right tab with the row visible.
usage: python3 townview_ui.py PORT   (serve game/ first: node serve.js PORT). Shots in $OUT (default a temp folder)."""
import asyncio, os, sys, tempfile
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8926"
OUT = os.environ.get("OUT") or os.path.join(tempfile.gettempdir(), "townview_ui"); os.makedirs(OUT, exist_ok=True)
CHROME = os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)
fails = []
def ok(c, what):
    print(("ok   " if c else "FAIL ") + what)
    if not c: fails.append(what)

SMALL_TAPS = """(sel)=>[...document.querySelectorAll(sel)].filter(e=>{if(!e.offsetParent||e.closest('details:not([open])')&&!e.matches('summary'))return false; const q=e.getBoundingClientRect(); return q.width>0&&q.bottom>0&&q.top<innerHeight&&(q.width<43.5||q.height<43.5)}).map(e=>(e.dataset.id||e.dataset.mh||e.dataset.sgtab||e.className||e.tagName)+':'+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height)).slice(0,6)"""
SMALL_TEXT = """(sel)=>{const out=[]; for(const root of document.querySelectorAll(sel)){const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); let n; while((n=w.nextNode())){const t=n.textContent.trim(); if(!t||/^[\\uE000-\\uF8FF\\s•✕▾›‹⚑!?·+0-9]*$/.test(t))continue; const e=n.parentElement; if(!e||!e.offsetParent||e.closest('details:not([open])>:not(summary)'))continue; const q=e.getBoundingClientRect(); if(q.width<1)continue; const fs=parseFloat(getComputedStyle(e).fontSize); if(fs<12.9)out.push(t.slice(0,24)+':'+fs);}} return [...new Set(out)].slice(0,6)}"""
PINS = """()=>{const st=document.querySelector('#locs .tv-stage').getBoundingClientRect(); const ps=[...document.querySelectorAll('#locs .tv-pin')].filter(p=>!p.hidden).map(p=>[p.dataset.id||'q',p.querySelector('.tv-pc').getBoundingClientRect()]); const out=[];
  for(const [id,q] of ps){ if(q.left<st.left-1||q.right>st.right+1||q.top<st.top-1||q.bottom>st.bottom+1) out.push('outside:'+id); }
  for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){const a=ps[i][1],b=ps[j][1]; if(a.left<b.right-2&&b.left<a.right-2&&a.top<b.bottom-2&&b.top<a.bottom-2) out.push(ps[i][0]+'/'+ps[j][0]);}
  return {n:ps.length,bad:out.slice(0,6)}}"""

async def start(b, w, h, lang, tag):
    ctx = await b.new_context(viewport={"width": w, "height": h})
    await ctx.add_init_script("try{const p=JSON.parse(localStorage.getItem('rotn_prefs')||'{}');p.lang='%s';localStorage.setItem('rotn_prefs',JSON.stringify(p));}catch(e){}" % lang)
    pg = await ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    url = f"http://localhost:{PORT}/index.html?released&nosamples&locscene&net=bc&notut&p=tv{tag}"
    await pg.goto(url); await pg.wait_for_timeout(1500)
    await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", "Remi"); await pg.click("#begin"); await pg.wait_for_timeout(1500)
    await pg.evaluate("() => { const S = window.__dbg.save(); S.intro = { done: true }; S.level = 20; S.gold = 3000; if (typeof FEATLOCK !== 'undefined') FEATLOCK.sync(S, true); Store.save(S); }")
    await pg.wait_for_timeout(800)
    await pg.goto(url); await pg.wait_for_timeout(1500)
    await pg.click(".press"); await pg.wait_for_timeout(400); await pg.click(".mi[data-t=continue]"); await pg.wait_for_timeout(2500)
    for _ in range(6):
        sk = await pg.query_selector(".sc-skip, [data-sc=skip]")
        if not sk: break
        try: await sk.click(timeout=1500)
        except Exception: pass
        await pg.wait_for_timeout(400)
    return ctx, pg, errs

async def clear(pg):
    await pg.evaluate("() => { document.querySelectorAll('#modal,.intro,.sc-over').forEach(m => m.remove()); if (typeof MENUHINTS !== 'undefined' && MENUHINTS.hide) MENUHINTS.hide(); }")

async def go(pg, place):
    await clear(pg)
    await pg.evaluate("""(pl)=>{const S=window.__dbg.save(); S.trip=null; S.dungeon=null; S.location=pl; [S.x,S.y]=WORLD.places[pl]; window.__ui.refresh();}""", place)
    await pg.evaluate("document.querySelector('[data-tab=town]').click()"); await pg.wait_for_timeout(900); await clear(pg)

async def run(b, w, h, lang):
    tag = f"{w}x{h}-{lang}"; pc = w >= 900
    ctx, pg, errs = await start(b, w, h, lang, tag)
    # ---------------- Okolica
    await go(pg, "Whiterun")
    ok(await pg.evaluate("!!document.querySelector('#locs:not([hidden]) .ls.tv')"), f"{tag}: the town view is up")
    bg = await pg.evaluate("document.querySelector('#locs .ls-bg').style.backgroundImage")
    ok("place-whiterun" in bg, f"{tag}: the town's own painting ({bg[:40]})")
    pins = await pg.evaluate(PINS)
    ok(pins["n"] >= (10 if pc else 6) and not pins["bad"], f"{tag}: places on the picture, apart and inside it ({pins})")
    miss = await pg.evaluate("(()=>{const t=window.__ui.townHere(); return t.sections.filter(s=>!document.querySelector(`#locs .ls-spot[data-id=\"${s}\"]`))})()")
    ok(miss == [], f"{tag}: every town place still has a row in the list {miss}")
    ok(await pg.evaluate("document.querySelectorAll('#locs .tv-q').length") > 0, f"{tag}: quest givers are marked")
    bar = await pg.evaluate("(()=>{const b=document.querySelector('#locs .tv-bar').getBoundingClientRect(); return {bottom:b.bottom, top:b.top, acts:[...document.querySelectorAll('#locs .tv-act')].map(a=>a.dataset.act||(a.dataset.tvq?'journal':''))}})()")
    ok(bar["bottom"] <= h + 1 and "locleave" in bar["acts"] and "journal" in bar["acts"] and "shop" in bar["acts"], f"{tag}: Inn / Journal / Leave pinned at the bottom {bar}")
    st = await pg.evaluate(SMALL_TAPS, "#locs button, #locs summary")
    ok(st == [], f"{tag}: taps at least 44 px {st}")
    tx = await pg.evaluate(SMALL_TEXT, "#locs .tv")
    ok(tx == [], f"{tag}: text at least 13 px {tx}")
    sh = await pg.evaluate("(pc)=>{const s=document.querySelector('#locs .tv-list'); const x=pc?s:document.querySelector('#locs .tv-scroll'); return x.scrollHeight}", pc)
    print(f"     {tag}: town scroll height {sh}px")
    ok(sh < (2600 if not pc else 2000), f"{tag}: short list (scroll height {sh})")
    await pg.screenshot(path=f"{OUT}/town_{tag}.png")
    # open a place from the picture, come back
    await pg.evaluate("document.querySelector('#locs .tv-pin[data-id=general]:not([hidden]), #locs .ls-spot[data-id=general]').click()"); await pg.wait_for_timeout(600)
    ok(await pg.query_selector("#side [data-act=buy]") is not None, f"{tag}: General goods opens from the town view")
    await pg.evaluate("document.querySelector('#side .au-back').click()"); await pg.wait_for_timeout(600)
    ok(await pg.evaluate("!!document.querySelector('#locs:not([hidden]) .ls.tv')"), f"{tag}: back to the town view")
    # Journal button
    await pg.evaluate("document.querySelector('#locs .tv-act[data-tvq]').click()"); await pg.wait_for_timeout(600)
    ok(await pg.evaluate("window.__ui.tab") == "log", f"{tag}: the Journal button opens the Journal")
    await go(pg, "Whiterun")
    if pc:
        await pg.mouse.move(5, h // 2); await pg.evaluate("document.activeElement && document.activeElement.blur()")
        await pg.keyboard.press("ArrowRight"); await pg.keyboard.press("ArrowRight")
        f = await pg.evaluate("(()=>{const a=document.activeElement; return a&&a.closest('#locs')&&a.tagName==='BUTTON' ? (a.dataset.id||a.dataset.tvq||a.className) : ''})()")
        ok(bool(f), f"{tag}: arrows walk between places ({f})")
        await pg.keyboard.press("Enter"); await pg.wait_for_timeout(500)
        ok(await pg.evaluate("window.__ui.tab") != "town" or not await pg.evaluate("!!document.querySelector('#locs:not([hidden]) .ls.tv')") or await pg.evaluate("!!document.querySelector('#locs .ls-sheet:not([hidden])')"), f"{tag}: Enter opens the focused place")
    # wilds
    await go(pg, "Halted Stream Camp")
    ok(await pg.evaluate("!!document.querySelector('#locs .tv-act[data-act=locsheet][data-id=main]')"), f"{tag}: a camp's own card is pinned in the bar")
    await pg.evaluate("document.querySelector('#locs .tv-act[data-id=main]').click()"); await pg.wait_for_timeout(500)
    ok(await pg.evaluate("!!document.querySelector('#locs .ls-sheet[data-sheet=main]:not([hidden])')"), f"{tag}: the camp's card opens")
    await pg.screenshot(path=f"{OUT}/camp_{tag}.png")
    await pg.evaluate("document.querySelector('#locs .ls-x').click()"); await pg.wait_for_timeout(300)

    # ---------------- Social
    await pg.evaluate("window.__ui.jump({tab:'social',soc:'party'})"); await pg.wait_for_timeout(700); await clear(pg)
    ok(await pg.evaluate("(()=>{const c=document.querySelector('#side .soh-card'), f=document.querySelector('#side .soh-friends'); return !!c&&!!f&&c.getBoundingClientRect().top<f.getBoundingClientRect().top})()"), f"{tag}: party card on top, friends below")
    ok(await pg.evaluate("document.querySelectorAll('#side .soh-tabs > button').length") == 3, f"{tag}: three big Social tabs")
    st = await pg.evaluate(SMALL_TAPS, "#side .soh-tabs button, #side .soh-card button, #side .soh-fold summary, #side .socmore-d summary")
    ok(st == [], f"{tag}: Social taps at least 44 px {st}")
    await pg.screenshot(path=f"{OUT}/social_{tag}.png", full_page=True)
    for sid, want in [("friends", "party"), ("together", "together"), ("chat", "chat"), ("msgs", "chat"), ("company", "company"), ("trades", "trades"), ("faction", "faction"), ("realm", "realm")]:
        await pg.evaluate(f"window.__ui.jump({{tab:'social',soc:'{sid}'}})"); await pg.wait_for_timeout(300)
        on = await pg.evaluate("[...document.querySelectorAll('#side [data-act=soctab].on')].map(b=>b.dataset.id)")
        ok(want in on or (sid == "faction" and not await pg.evaluate("typeof SIDEUI!=='undefined'")), f"{tag}: Social screen '{sid}' still opens ({on})")
    await pg.evaluate("window.__ui.jump({tab:'social',soc:'together'})"); await pg.wait_for_timeout(500)
    nt = await pg.evaluate("document.querySelectorAll('#side .tg-tile').length")
    ok(nt >= 2, f"{tag}: Together shows big tiles ({nt})")
    if nt:
        await pg.evaluate("document.querySelector('#side .tg-tile[data-tg]').click()"); await pg.wait_for_timeout(500)
        ok(await pg.evaluate("!!document.querySelector('#side .tg-back [data-tg=tab]')"), f"{tag}: a tile opens its activity with a way back")
        await pg.evaluate("document.querySelector('#side .tg-back [data-tg=tab]').click()"); await pg.wait_for_timeout(400)

    # ---------------- Menu
    await clear(pg); await pg.evaluate("MENUHUB.open()"); await pg.wait_for_timeout(400); await pg.evaluate("MENUHINTS && MENUHINTS.hide && MENUHINTS.hide()")
    big = await pg.evaluate("[...document.querySelectorAll('#mhub [data-big]')].map(t=>t.dataset.mh)")
    ok(len(big) >= 5 and "settings" in big and "account" in big, f"{tag}: Menu is a few big tiles {big}")
    gone = await pg.evaluate("(()=>{const S=window.__dbg.save(); return MENUHUB.FEATURES.filter(f=>f.hub!==false&&MENUHUB.available(S,f.id)&&!document.querySelector(`#mhub [data-mh=\"${f.id}\"]`)).map(f=>f.id)})()")
    ok(gone == [], f"{tag}: every screen the hub knew is still in it {gone}")
    ok(not await pg.evaluate("!!document.querySelector('#mhub .mh-here')"), f"{tag}: the town's places left the hub (they're on the Area tab)")
    st = await pg.evaluate(SMALL_TAPS, "#mhub [data-big], #mhub .mh-x, #mhub summary")
    ok(st == [], f"{tag}: Menu taps at least 44 px {st}")
    await pg.screenshot(path=f"{OUT}/menu_{tag}.png")
    await pg.evaluate("document.querySelector('#mhub details.mh-all').open=true")
    st = await pg.evaluate(SMALL_TAPS, "#mhub .mh-c")
    ok(st == [], f"{tag}: All screens chips at least 44 px {st}")
    await pg.evaluate("document.querySelector('#mhub [data-mh=account]').click()"); await pg.wait_for_timeout(600)
    ok(await pg.evaluate("document.querySelector('#modal .settabs .on')?.dataset.sgtab") == "account", f"{tag}: Account & save opens Settings on Account")

    # ---------------- Settings
    tabs = await pg.evaluate("[...document.querySelectorAll('#modal .settabs [data-sgtab]')].map(b=>b.dataset.sgtab)")
    ok(tabs == ["game", "sound", "display", "controls", "account"], f"{tag}: Settings in five groups {tabs}")
    for t in tabs:
        await pg.evaluate(f"document.querySelector('#modal [data-sgtab={t}]').click()"); await pg.wait_for_timeout(150)
        n = await pg.evaluate("[...document.querySelectorAll('#modal .sheet > [data-sg]')].filter(x=>!x.hidden&&x.offsetParent).length")
        ok(n >= 1, f"{tag}: Settings → {t} shows its sections ({n})")
    await pg.screenshot(path=f"{OUT}/settings_{tag}.png")
    allk = await pg.evaluate("[...document.querySelectorAll('#modal details.mh-set')].filter(d=>!d.dataset.empty).length")
    ok(allk >= 10, f"{tag}: every settings section is still there ({allk})")
    await clear(pg)
    for q in ["text size"]:
        await clear(pg); await pg.evaluate("(q)=>SEARCH.open(q)", q); await pg.wait_for_timeout(500)
        hit = await pg.evaluate("(()=>{const r=[...document.querySelectorAll('#srch .srch-r[data-sr=pick]')].find(x=>/Accessibility|Dostępność/.test(x.textContent)); if(r){r.click(); return true} return false})()")
        if hit: break
    await pg.wait_for_timeout(900)
    found = await pg.evaluate("(()=>{const e=document.querySelector('#modal [data-k=a11yText]'); return {tab:document.querySelector('#modal .settabs .on')?.dataset.sgtab, vis:!!(e&&e.offsetParent)}})()")
    ok(found["tab"] == "display" and found["vis"], f"{tag}: search finds Text size on the Display tab {found}")
    await clear(pg)
    ok(not errs, f"{tag}: no page errors {errs[:3]}")
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({"executable_path": CHROME} if CHROME else {}), args=["--no-sandbox"])
        for (w, h) in [(360, 640), (412, 915), (1280, 800)]:
            for lang in ["en", "pl"]:
                await run(b, w, h, lang)
        await b.close()
    print(f"\n{len(fails)} failed" if fails else "\nall ok")
    sys.exit(1 if fails else 0)
asyncio.run(main())
