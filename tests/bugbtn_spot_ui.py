"""bugbtn.js default spot: on every main screen the floating bug button keeps clear of buttons and headings
(it sat on 'Market' on the Area screen and on the map's place card). Phone 360x800 and 412x915.
Usage: python bugbtn_spot_ui.py PORT — prints RESULT OK."""
import asyncio, sys, os
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(__file__))
from bugbtn_ui import enter, CHROME
PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)
UNDER = """()=>{ const b=document.getElementById('bugbtn'); if(!b||b.classList.contains('bbhide')||b.classList.contains('bbcover')) return 'ok'; const r=b.getBoundingClientRect(); b.style.visibility='hidden';
  const hits=[]; for (const [fx,fy] of [[.5,.5],[.12,.12],[.88,.12],[.12,.88],[.88,.88]]) { const e=document.elementFromPoint(r.left+r.width*fx, r.top+r.height*fy);
    const c=e && e.closest && e.closest('button,a[href],input,select,textarea,[data-act],[role=button],#tabs [data-tab],h1,h2,h3,h4'); if (c && c.id!=='bugbtn') hits.push(c.tagName+'.'+(c.className||'')+'['+(c.dataset.act||c.dataset.tab||'')+'] '+(c.textContent||'').trim().slice(0,20)); }
  b.style.visibility=''; return hits.length ? hits.join(' | ') : 'ok'; }"""
async def main():
    async with async_playwright() as p:
        kw = {"executable_path": CHROME, "args": ["--no-sandbox"]} if CHROME and os.path.exists(CHROME) else {}
        b = await p.chromium.launch(**kw)
        for vw, vh in [(360, 800), (412, 915)]:
            ctx = await b.new_context(viewport={"width": vw, "height": vh}, device_scale_factor=2)
            await ctx.add_init_script("try{localStorage.setItem('rotn_prefs', JSON.stringify({obTips:false}));localStorage.setItem('rotn_showall','1');localStorage.removeItem('rotn_bugbtn')}catch(e){}")
            pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
            await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&notut&tb&p=bbs{vw}"); await pg.wait_for_selector(".press", timeout=60000); await pg.wait_for_timeout(800)
            await enter(pg)
            tabs = await pg.evaluate("[...document.querySelectorAll('#tabs [data-tab]')].filter(t=>t.offsetParent).map(t=>t.dataset.tab)")
            ok(len(tabs) >= 3, f"{vw}: tabs {tabs}")
            for t in tabs:
                await pg.evaluate(f"document.querySelector('#tabs [data-tab=\"{t}\"]').click()"); await pg.wait_for_timeout(1300)
                await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())"); await pg.wait_for_timeout(500)
                u = await pg.evaluate(UNDER); ok(u == "ok", f"{vw} {t}: button covers nothing ({u})")
            ok(not errs, f"{vw}: no page errors {errs[:2]}")
            await ctx.close()
        await b.close()
    print("RESULT", "OK" if not fails else f"{len(fails)} FAILED")
asyncio.run(main())
