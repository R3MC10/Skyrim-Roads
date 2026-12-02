"""The floating Report a bug button (bugbtn.js): shows on the title, the map and in a fight, doesn't cover the tab bar
or the fight's buttons, tap opens the report with the screen in it, drag moves it and the place survives a reload,
hold → Hide / Move to corner, Settings brings it back, hidden while a popup is open. Phone 360x800 and PC 1280x800.
Usage: python bugbtn_ui.py PORT — prints RESULT OK. Screenshots in /tmp/bugbtn/."""
import asyncio, sys, os
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
OUT = "/tmp/bugbtn/"; os.makedirs(OUT, exist_ok=True)
CHROME = os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)

BOX = "()=>{ const b=document.getElementById('bugbtn'); if(!b) return null; const cs=getComputedStyle(b); const r=b.getBoundingClientRect(); return {x:r.left,y:r.top,w:r.width,h:r.height,shown:cs.display!=='none'&&r.width>0}; }"
# what the button sits on: anything clickable under its box (button hidden for the check) other than plain panels
UNDER = """()=>{ const b=document.getElementById('bugbtn'); if(!b) return 'missing'; const r=b.getBoundingClientRect(); b.style.visibility='hidden';
  const hits=[]; for (const [fx,fy] of [[.5,.5],[.15,.5],[.85,.5],[.5,.15],[.5,.85]]) { const e=document.elementFromPoint(r.left+r.width*fx, r.top+r.height*fy);
    const c=e && e.closest && e.closest('button,a,[data-act],[data-tbm],[data-tba],[data-tab],input,select,textarea,.mi'); if (c) hits.push((c.id||'')+'.'+(c.className||'')+'['+(c.dataset.act||c.dataset.tab||c.dataset.tba||c.dataset.tbm||c.dataset.t||'')+']'); }
  b.style.visibility=''; return hits.length ? hits.join(' | ') : 'ok'; }"""
TABS = "()=>{ const t=document.getElementById('tabs'); const b=document.getElementById('bugbtn'); if(!t||!b||t.classList.contains('hide')) return 'no tabs'; const a=t.getBoundingClientRect(), c=b.getBoundingClientRect(); if (a.top < innerHeight/2) return 'no tabs'; return c.bottom<=a.top ? 'ok' : 'overlaps tab bar ('+c.bottom+' > '+a.top+')'; }"
CLEAR = "()=>{ document.querySelectorAll('#modal').forEach(m=>m.remove()); }"

async def drag(pg, x0, y0, x1, y1, touch):
    await pg.mouse.move(x0, y0); await pg.mouse.down()
    for i in range(1, 9): await pg.mouse.move(x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8); await pg.wait_for_timeout(16)
    await pg.mouse.up(); await pg.wait_for_timeout(150)

async def enter(pg):
    await pg.click(".press"); await pg.wait_for_timeout(600)
    if await pg.query_selector(".mi[data-t=continue]"): await pg.click(".mi[data-t=continue]")
    else:
        await pg.click(".mi[data-t=new]"); await pg.fill("#nm", "Bugtest"); await pg.click("#begin")
    await pg.wait_for_function("window.__dbg && __dbg.save && __dbg.save() && !document.querySelector('.press')", timeout=30000); await pg.wait_for_timeout(2500)
    await pg.evaluate(CLEAR); await pg.wait_for_timeout(300)

async def main():
    async with async_playwright() as p:
        kw = {"executable_path": CHROME, "args": ["--no-sandbox"]} if CHROME and os.path.exists(CHROME) else {}
        b = await p.chromium.launch(**kw)
        for vw, vh, tag in [(360, 800, "phone"), (1280, 800, "pc")]:
            ctx = await b.new_context(viewport={"width": vw, "height": vh}, device_scale_factor=2 if tag == "phone" else 1)
            errs = []
            await ctx.add_init_script("try{localStorage.setItem('rotn_prefs', JSON.stringify({obTips:false}));localStorage.setItem('rotn_showall','1')}catch(e){}")   # no "New:" unlock cards over the map
            pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
            url = f"http://localhost:{PORT}/index.html?net=bc&notut&tb&p=bb{tag}"
            await pg.goto(url); await pg.wait_for_selector(".press", timeout=60000); await pg.wait_for_timeout(800)
            r = await pg.evaluate(BOX); ok(bool(r and r["shown"]), f"{tag}: shows on the title screen ({r})")
            await pg.screenshot(path=f"{OUT}{tag}_title.png")
            await enter(pg)
            r = await pg.evaluate(BOX); ok(bool(r and r["shown"]), f"{tag}: shows on the map ({r})")
            ok(r and r["w"] >= 36 and r["h"] >= 36, f"{tag}: big enough to tap ({r and r['w']})")
            t = await pg.evaluate(TABS); ok(t in ("ok", "no tabs"), f"{tag}: above the tab bar ({t})")
            u = await pg.evaluate(UNDER); ok(u == "ok", f"{tag}: covers no button on the map ({u})")
            await pg.screenshot(path=f"{OUT}{tag}_map.png")
            # tap → report with the screen in it
            await pg.mouse.click(r["x"] + r["w"] / 2, r["y"] + r["h"] / 2); await pg.wait_for_timeout(400)
            ok(await pg.locator("#bugrep").count() == 1, f"{tag}: tap opens the report")
            c = await pg.evaluate("(document.getElementById('brctx')||{}).textContent||''")
            ok(c.startswith("Screen:") or c.startswith("Ekran:"), f"{tag}: report names the screen ({c!r})")
            r2 = await pg.evaluate(BOX); ok(r2 and not r2["shown"], f"{tag}: button hides while the report is open")
            await pg.screenshot(path=f"{OUT}{tag}_report.png")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(300)
            r2 = await pg.evaluate(BOX); ok(r2 and r2["shown"], f"{tag}: back after closing the report")
            # drag to the right side, middle height → snaps right, survives a reload
            await drag(pg, r["x"] + r["w"] / 2, r["y"] + r["h"] / 2, vw * 0.8, vh * 0.75, tag == "phone")
            ok(await pg.locator("#bugrep").count() == 0, f"{tag}: a drag doesn't open the report")
            r3 = await pg.evaluate(BOX); ok(r3 and r3["x"] + r3["w"] >= vw - 12, f"{tag}: snaps to the right side ({r3})")
            ok(r3 and abs(r3["y"] - r["y"]) > 60, f"{tag}: moved ({r['y']} -> {r3['y']})")
            await pg.reload(); await pg.wait_for_selector(".press", timeout=60000); await pg.wait_for_timeout(800)
            r4 = await pg.evaluate(BOX); ok(r4 and r4["x"] + r4["w"] >= vw - 12 and abs(r4["y"] - r3["y"]) < 60, f"{tag}: place kept after reload ({r4})")
            # turning the phone / resizing keeps it on screen
            await pg.set_viewport_size({"width": vh, "height": vw}); await pg.wait_for_timeout(300)
            r5 = await pg.evaluate(BOX); ok(r5 and 0 <= r5["x"] and r5["x"] + r5["w"] <= vh and 0 <= r5["y"] and r5["y"] + r5["h"] <= vw, f"{tag}: on screen after turning ({r5})")
            await pg.set_viewport_size({"width": vw, "height": vh}); await pg.wait_for_timeout(300)
            await enter(pg)
            # hold → menu → Move to corner
            r = await pg.evaluate(BOX)
            await pg.mouse.move(r["x"] + r["w"] / 2, r["y"] + r["h"] / 2); await pg.mouse.down(); await pg.wait_for_timeout(800); await pg.mouse.up(); await pg.wait_for_timeout(200)
            ok(await pg.locator("#bugbtnmenu").count() == 1, f"{tag}: hold opens the small menu")
            ok(await pg.locator("#bugrep").count() == 0, f"{tag}: hold doesn't open the report")
            await pg.screenshot(path=f"{OUT}{tag}_menu.png")
            await pg.click("#bugbtnmenu [data-bbm=corner]"); await pg.wait_for_timeout(200)
            r6 = await pg.evaluate(BOX); ok(r6 and r6["x"] < 20, f"{tag}: Move to corner puts it back on the left ({r6})")
            # hold → Hide
            hit = await pg.evaluate("(r)=>{ const e=document.elementFromPoint(r.x+r.w/2,r.y+r.h/2); return e&&e.closest('#bugbtn')?'ok':(e&&(e.id+'.'+e.className)); }", r6)
            ok(hit == "ok", f"{tag}: nothing on top of the button ({hit})")
            await pg.mouse.move(r6["x"] + r6["w"] / 2, r6["y"] + r6["h"] / 2); await pg.mouse.down(); await pg.wait_for_timeout(800); await pg.mouse.up(); await pg.wait_for_timeout(200)
            await pg.click("#bugbtnmenu [data-bbm=hide]"); await pg.wait_for_timeout(200)
            r7 = await pg.evaluate(BOX); ok(r7 is None or not r7["shown"], f"{tag}: Hide hides it")
            # Settings → Bug report button: Show
            await pg.evaluate("window.__ui.settings()")
            await pg.wait_for_timeout(300)
            await pg.evaluate("()=>{ const b=document.querySelector('[data-act=pref][data-k=bugBtn]'); const d=b&&b.closest('details'); if(d) d.open=true; }")   # Settings fold into sections (menus redesign)
            sh = pg.locator("[data-act=pref][data-k=bugBtn][data-v=true]")
            try: await sh.wait_for(timeout=5000)
            except Exception: pass
            ok(await sh.count() == 1, f"{tag}: Settings has the Bug report button row")
            if await sh.count():
                await sh.scroll_into_view_if_needed(); await sh.click(); await pg.wait_for_timeout(300)
                r8 = await pg.evaluate(BOX)
                cover = await pg.evaluate("BUGBTN.popupOpen()")
                ok(r8 and (not r8["shown"]) == cover, f"{tag}: hidden while the settings window is open ({cover})")
                await pg.evaluate(CLEAR); await pg.wait_for_timeout(300)
                r8 = await pg.evaluate(BOX); ok(r8 and r8["shown"], f"{tag}: Settings → Show brings it back")
            # a fight: it shows and covers none of the fight's buttons
            await pg.evaluate("""()=>{ const S=window.__dbg.save(); try{ if(typeof CGORIGIN!=="undefined") CGORIGIN.giveKit(S); }catch(e){} document.querySelectorAll('#modal').forEach(m=>m.remove()); S.level=12; G.setHealth(S,G.maxHealth(S)); S.dungeon=null; S.trip=null;
              S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; S.location=null; G.startTrip(S,'Riverwood',WORLD.places.Riverwood.slice(0,2));
              const d=ENC.byId.banditToll; S.trip.status='event'; S.trip.event={id:d.id,title:d.title,enc:true,...d.make(S,ENC.ctx(S))}; window.__dbg.openEvent(); }""")
            await pg.wait_for_timeout(600)
            if not await pg.query_selector("#tbf"):
                f = pg.locator("#modal [data-act=ev][data-c=fight]")
                if await f.count(): await f.first.click()
            try:
                await pg.wait_for_selector("#tbf", timeout=30000); await pg.wait_for_timeout(4000)   # the button re-checks its spot every 3 s on busy screens (ncperf)
                r9 = await pg.evaluate(BOX); ok(r9 and r9["shown"], f"{tag}: shows in a fight ({r9})")
                u = await pg.evaluate(UNDER); ok(u == "ok", f"{tag}: covers no fight button ({u})")
                await pg.screenshot(path=f"{OUT}{tag}_fight.png")
                await pg.mouse.click(r9["x"] + r9["w"] / 2, r9["y"] + r9["h"] / 2); await pg.wait_for_timeout(400)
                top = await pg.evaluate("(()=>{ const b=document.querySelector('#bugrep #brtitle'); if(!b) return 'missing'; const r=b.getBoundingClientRect(); const h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2); return h===b?'ok':'covered by '+(h&&(h.id||h.className)); })()")
                ok(top == "ok", f"{tag}: report opens above the fight ({top})")
                c = await pg.evaluate("(document.getElementById('brctx')||{}).textContent||''")
                ok("fight" in c, f"{tag}: report says it's a fight ({c!r})")
                await pg.keyboard.press("Escape")
            except Exception as e:
                await pg.screenshot(path=f"{OUT}{tag}_nofight.png")
                info = await pg.evaluate("(()=>{ const m=document.getElementById('modal'); return (m? m.innerText.slice(0,300):'no modal')+' | trip '+JSON.stringify((__dbg.save().trip||{}).status) })()")
                ok(False, f"{tag}: fight didn't start ({str(e)[:80]}) {info}")
            ok(not errs, f"{tag}: no page errors {errs[:3]}")
            await ctx.close()
        await b.close()
    print("RESULT", "OK" if not fails else f"FAIL ({len(fails)})")
    sys.exit(1 if fails else 0)

if __name__ == "__main__":
    asyncio.run(main())
