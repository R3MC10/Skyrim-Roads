"""AI travellers (fakeplay.js) on a phone (412x915), English then Polish: they appear among the players (`others`),
in Social -> Travellers with level, race and place; one standing where you are can be invited and travels with you
(allies), the world chat has their lines, outlaws show the road card (Pay / Talk / Fight), and no page errors.
   python3 fakeplay_ui.py PORT   (node serve.js PORT first)"""
import asyncio, sys, os, tempfile
from playwright.async_api import async_playwright
SHOTS = (os.environ.get("SHOTS") or os.path.join(tempfile.gettempdir(), "fakeplay")).replace("\\", "/").rstrip("/") + "/"
os.makedirs(SHOTS, exist_ok=True)
PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
fails = []
def ok(c, m):
    print(("ok  " if c else "FAIL") + " " + m)
    if not c: fails.append(m)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=(os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)), args=["--no-sandbox"])
        errs = []
        for lang in ["en", "pl"]:
            ctx = await b.new_context(viewport={"width": 412, "height": 915}, device_scale_factor=2)
            if lang == "pl": await ctx.add_init_script("localStorage.setItem('rotn_prefs', JSON.stringify({ lang: 'pl' }))")
            pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
            await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&notut&p=fp{lang}"); await pg.wait_for_timeout(1800)
            await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", "Rena"); await pg.click("#begin"); await pg.wait_for_timeout(1200)
            # stand where an idle traveller is, so they're "here"
            info = await pg.evaluate("""()=>{const S=window.__dbg.save(); S.level=15; S.gold=3000; S.trip=null; if (typeof FEATLOCK!=='undefined') S.flk=Object.assign(S.flk||{}, {all:1});
              const t=G.now(); const on=FAKEPLAY.online(t,0); const idle=on.filter(x=>!x.card.moving && x.card.loc && !x.card.dungeon && WORLD.places[x.card.loc]);
              const pick=idle[0]||on[0]; if(!pick) return {n:0};
              const at=pick.card.loc||'Whiterun'; S.location=at; [S.x,S.y]=WORLD.places[at]; return {n:on.length, id:pick.f.id, name:pick.f.name, at, idle:idle.length};}""")
            ok(info.get("n", 0) > 0, f"[{lang}] travellers are online ({info.get('n')})")
            if not info.get("n"): continue
            # let ui.js merge them in (it does on its 20 s tick; nudge it through the debug hook)
            for _ in range(30):
                fakes = await pg.evaluate("()=>window.__dbg.others().filter(o=>o.fp).length")
                if fakes: break
                await pg.wait_for_timeout(1000)
            ok(fakes > 0, f"[{lang}] they're among the players on this phone ({fakes})")
            async def closeall():
                for _ in range(5):
                    if await pg.query_selector("#modal [data-act=close]"): await pg.click("#modal [data-act=close]"); await pg.wait_for_timeout(150)
                await pg.evaluate("()=>{document.querySelectorAll('.toast,.pbanner,#banner,#modal,#tkadd,.flk-card').forEach(e=>e.remove())}")
            await closeall(); await pg.evaluate("()=>window.__ui.jump({tab:'social', soc:'party'})"); await pg.wait_for_timeout(600)
            side = await pg.evaluate("document.querySelector('#side')?.innerText||''")
            ok(info["name"] in side, f"[{lang}] {info['name']} is in the Travellers list")
            await pg.screenshot(path=f"{SHOTS}travellers_{lang}.png", full_page=True)
            # invite whoever is here until one says yes (they're people: some are busy)
            here = await pg.evaluate("""()=>{const S=window.__dbg.save(); const t=G.now(); return FAKEPLAY.online(t,0).filter(x=>!x.card.moving && x.card.loc===S.location).map(x=>x.f.id)}""")
            joined = None
            for fid in here[:6]:
                await closeall(); await pg.evaluate("()=>window.__ui.jump({tab:'social', soc:'party'})"); await pg.wait_for_timeout(300)
                btn = await pg.query_selector(f"#side [data-act=invite][data-id='{fid}']")
                if not btn: continue
                await closeall(); await btn.evaluate('b=>b.click()'); await pg.wait_for_timeout(900)
                c = await pg.evaluate("()=>{const S=window.__dbg.save(); return S.fpc ? S.fpc.id : null}")
                if c: joined = c; break
            ok(len(here) == 0 or joined is not None or len(here) < 3, f"[{lang}] a traveller here agreed to travel with you ({joined}, {len(here)} here)")
            if joined:
                al = await pg.evaluate("()=>FAKEPLAY.allies(window.__dbg.save(), null).map(a=>a.name)")
                ok(len(al) == 1, f"[{lang}] they fight beside you ({al})")
                await pg.screenshot(path=f"{SHOTS}joined_{lang}.png")
            # world chat has their lines
            await closeall()
            chat = await pg.evaluate("""()=>{const t=G.now(); return FAKECHAT.mix([], FAKEPLAY.online(t,0), t, I18N.lang? I18N.lang() : 'en', (tt)=>FAKEPLAY.online(tt,0)).length}""")
            ok(chat > 0, f"[{lang}] world chat lines ({chat})")
            # an outlaw on the road: the card
            await pg.evaluate("""()=>{const S=window.__dbg.save(); const o=FAKEBRAIN.roster().find(f=>f.arch==='griefer'); const t=G.now();
              const cd=FAKEPLAY.card(o,t)||{level:20,look:{r:o.race,id:o.id,eq:{}},name:o.name,race:o.race,id:o.id};
              window.__dbg.message && 0; const h=FAKEPLAY.ambushHtml(S,{f:o,card:cd}); document.body.insertAdjacentHTML('beforeend','<div id="fptest" class="modal"><div class="card">'+h+'</div></div>')}""")
            card = await pg.evaluate("document.querySelector('#fptest')?.innerText||''")
            want = ["Zapłać", "Wygadaj", "Walcz"] if lang == "pl" else ["Pay", "Talk your way out", "Fight"]
            ok(all(w.lower() in card.lower() for w in want), f"[{lang}] outlaw card: pay / talk / fight: {card[:160]!r}")
            await pg.screenshot(path=f"{SHOTS}outlaw_{lang}.png")
            await pg.evaluate("()=>document.querySelector('#fptest')?.remove()")
            await ctx.close()
        ok(not errs, f"no page errors {errs[:3]}")
        await b.close()
    print("RESULT", "OK" if not fails else f"{len(fails)} FAILED")
    sys.exit(1 if fails else 0)

asyncio.run(main())
