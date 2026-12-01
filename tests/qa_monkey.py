"""QA crawler (scratch): a level-25 hero, every screen, every visible button one level deep. Prints errors per click.
Usage: python3 qa_monkey.py PORT [W H] [towns...]"""
import asyncio, sys, os, json
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8792"
W, H = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (412, 915)
TOWNS = sys.argv[4:] or ["Whiterun"]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out_qa") + os.sep; os.makedirs(OUT, exist_ok=True)
SETUP = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "qa_setup.js")).read()
BTNS = r"""() => { const vis = (e) => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && !e.disabled; };
  const all = [...document.querySelectorAll('#modal button, #modal [data-act], #panel button, #panel [data-act], #sky button, .sheet button, #app button')].filter(vis);
  const seen = new Set(); const out = [];
  for (const e of all) { const k = (e.innerText || e.title || e.getAttribute('aria-label') || '').trim().slice(0, 40) + '|' + (e.dataset.act || '') + (e.id ? '#' + e.id : ''); if (seen.has(k)) continue; seen.add(k); out.push(k); }
  return out; }"""
CLICK = r"""(key) => { const vis = (e) => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && !e.disabled; };
  const all = [...document.querySelectorAll('#modal button, #modal [data-act], #panel button, #panel [data-act], #sky button, .sheet button, #app button')].filter(vis);
  for (const e of all) { const k = (e.innerText || e.title || e.getAttribute('aria-label') || '').trim().slice(0, 40) + '|' + (e.dataset.act || '') + (e.id ? '#' + e.id : ''); if (k === key) { e.click(); return true; } }
  return false; }"""
SKIP = ["|wipe", "AUTOMATIC|pref", "POLSKI|pref", "ENGLISH|pref", "Delete", "Usuń", "Restore", "Reset", "Log out", "Wyloguj", "Quit", "Title", "Main menu", "Abandon", "Disband", "Leave clan", "Back up", "Report", "New character", "Sell all", "Restart"]

async def main():
    async with async_playwright() as p:
        exe = os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)
        b = await (p.chromium.launch(executable_path=exe, args=["--no-sandbox"]) if exe else p.chromium.launch(args=["--no-sandbox"]))
        touch = W < 800
        ctx = await b.new_context(viewport={"width": W, "height": H}, device_scale_factor=1, has_touch=touch, is_mobile=touch)
        pg = await ctx.new_page(); errs = []; cur = ["start"]; last = ["start"]
        pg.on("pageerror", lambda e: errs.append((cur[0], "pageerror", str(e)[:300])))
        pg.on("console", lambda m: errs.append((cur[0], "console", m.text[:300])) if m.type == "error" else None)
        await pg.goto(f"http://127.0.0.1:{PORT}/index.html?net=bc&notut&p=qa{W}"); await pg.wait_for_timeout(2000)
        await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(400)
        await pg.fill("#nm", "Qa"); await pg.click("#begin"); await pg.wait_for_timeout(2500)
        await pg.evaluate("localStorage.setItem('rotn_prefs', JSON.stringify({...JSON.parse(localStorage.getItem('rotn_prefs')||'{}'), tips:false}))")
        await pg.evaluate(SETUP); await pg.evaluate("window.__qaMark=1")
        screens = await pg.evaluate("MENUS.GROUPS.flatMap(g=>g[3].map(s=>s[0]))")
        ctxs = [("screen:" + s, f"__ui.go({json.dumps(s)})") for s in screens]
        for t in TOWNS:
            ctxs.append((f"town:{t}", f"(()=>{{const S=__dbg.save(); S.trip=null; S.dungeon=null; S.location={json.dumps(t)}; [S.x,S.y]=WORLD.places[{json.dumps(t)}]; __ui.go('town')}})()"))
        async def reset(js):
            await pg.evaluate("try{if(typeof TB!=='undefined'&&TB.open){TB.flee&&TB.flee()}}catch(e){}; document.querySelectorAll('.cg-over,#fishgame,#huntgame,#minegame,#lockpick,#pickgame,#smithgame,#craftgame,#xgame,#rct').forEach(e=>e.remove())")
            if not await pg.evaluate("!!window.__qaMark"):
                errs.append((last[0], "reload", "page reloaded")); await pg.wait_for_selector(".press", timeout=20000); await pg.click(".press"); await pg.click(".mi[data-t=continue]"); await pg.wait_for_timeout(1500)
                await pg.evaluate("window.__qaMark=1")
            elif await pg.evaluate("!!document.querySelector('#title')"):
                errs.append((last[0], "title", "ended on the title screen")); await pg.click(".press"); await pg.click(".mi[data-t=continue]"); await pg.wait_for_timeout(1500)
            await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove()); try{__ui.closeMenu()}catch(e){}")
            await pg.evaluate(SETUP_KEEP)
            await pg.evaluate(js); await pg.wait_for_timeout(250)
        for name, js in ctxs:
            cur[0] = name
            try: await reset(js)
            except Exception as e: errs.append((name, "open", str(e)[:200])); continue
            await pg.screenshot(path=OUT + f"{W}_{name.replace(':', '_').replace('@', '')}.png")
            keys = await pg.evaluate(BTNS)
            for k in keys[:60]:
                if any(s.lower() in k.lower() for s in SKIP): continue
                cur[0] = f"{name} > {k}"
                try:
                    await reset(js)
                    last[0] = cur[0]; await pg.evaluate(CLICK, k); await pg.wait_for_timeout(300)
                    if not await pg.evaluate("!!window.__qaMark"): continue
                    sub = await pg.evaluate(BTNS)
                    for k2 in [x for x in sub if x not in keys][:12]:
                        if any(s.lower() in k2.lower() for s in SKIP): continue
                        cur[0] = f"{name} > {k} > {k2}"
                        last[0] = cur[0]; await pg.evaluate(CLICK, k2); await pg.wait_for_timeout(200)
                        if not await pg.evaluate("!!window.__qaMark"): break
                        if await pg.evaluate("typeof TB!=='undefined' && TB.open"):
                            await pg.evaluate("try{TB.flee&&TB.flee()}catch(e){}"); break
                except Exception as e: errs.append((cur[0], "step", str(e)[:200]))
        await b.close()
    seen = set()
    for c, kind, m in errs:
        key = (kind, m[:120])
        if key in seen: continue
        seen.add(key); print(f"[{kind}] {c}\n    {m}")
    print("TOTAL unique errors:", len(seen))
SETUP_KEEP = "(()=>{const S=__dbg.save(); if(S){S.gold=Math.max(S.gold,50000); G.setHealth&&G.setHealth(S,G.maxHealth(S));}})()"
asyncio.run(main())
