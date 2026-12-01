"""Fights must never freeze ("time stops": every animation and effect stuck).
Usage: python fightstuck_ui.py PORT   (FS_VW/FS_VH for the window, default 412x915)
Plays a real road fight with the mini-games on and opens/closes them every way a player can (play it, let it time out,
tap other buttons while it's up, the party rebuilds the screen mid-game, the app goes to the background and back,
the fight ends under it), and after each one checks the fight is alive: nothing held (FIGHTHOLD), no animation left at
speed 0, the scene canvas still changes."""
import asyncio, sys, os, random
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8800"
VW, VH = int(os.environ.get("FS_VW", "412")), int(os.environ.get("FS_VH", "915"))
fails = 0
def ok(c, m):
    global fails
    if not c: fails += 1
    print(("ok   " if c else "FAIL ") + m, flush=True)

ALIVE = """() => new Promise((res) => {
  const held = typeof FIGHTHOLD !== 'undefined' && FIGHTHOLD.held();
  const zero = document.getAnimations().filter((a) => a.playState === 'running' && a.playbackRate === 0 && !(a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('.tbtime'))).length;
  const run = document.getAnimations().filter((a) => a.playState === 'running' && a.playbackRate).length;
  const cvs = [...document.querySelectorAll('#tbf canvas')].filter((c) => c.width > 40 && c.height > 40 && c.isConnected);
  const sig = () => cvs.map((c) => { try { const g = c.getContext('2d'); if (!g) return 'gl'; const d = g.getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 4) h = (h * 31 + d[i] + d[i+1]) | 0; return h; } catch (e) { return 'x'; } }).join(',');
  const a = sig(); let frames = 0; const f = () => { frames++; if (frames < 40) requestAnimationFrame(f); }; requestAnimationFrame(f);
  setTimeout(() => res({ held, zero, run, moved: sig() !== a || !cvs.length, frames, game: !!document.querySelector('.tbtime:not(.hit)'), cvs: cvs.length }), 1500);
})"""

async def main():
    rnd = random.Random(5)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width": VW, "height": VH}, device_scale_factor=2, has_touch=True)
        pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        url = f"http://localhost:{PORT}/index.html?net=bc&notut&tb&games&p=fstuck"
        await pg.goto(url); await pg.wait_for_selector(".press")
        await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", "Stuck"); await pg.click("#begin"); await pg.wait_for_function("window.__dbg && window.__dbg.save()", timeout=20000)
        await pg.evaluate("""()=>{ const S=window.__dbg.save(); S.level=14; S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun;
          G.give(S,'iron_sword'); G.give(S,'potion_health',5); Store.save(S); }""")
        await pg.reload(); await pg.wait_for_selector(".press"); await pg.click(".press"); await pg.wait_for_timeout(500)
        await pg.click(".mi[data-t=continue]"); await pg.wait_for_timeout(2500)

        async def fight():
            await pg.evaluate("""()=>{ document.querySelectorAll('#modal').forEach(m=>m.remove()); const S=window.__dbg.save(); G.setHealth(S,G.maxHealth(S)); S.dungeon=null; S.trip=null;
              S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; S.location=null; G.startTrip(S,'Riverwood',WORLD.places.Riverwood.slice(0,2));
              const d=ENC.byId.banditToll; S.trip.status='event'; S.trip.event={id:d.id,title:d.title,enc:true,...d.make(S,ENC.ctx(S))}; window.__dbg.openEvent(); }""")
            await pg.wait_for_timeout(800)
            await pg.evaluate("()=>{ if(!document.getElementById('tbf')) document.querySelector('#modal [data-act=ev][data-c=fight]')?.click(); }")
            await pg.wait_for_timeout(2500)
            return await pg.evaluate("!!document.getElementById('tbf')")

        async def my_turn(ms=15000):
            for _ in range(ms // 250):
                if await pg.evaluate("!!document.querySelector('#tbf [data-tba=attack]:not([disabled])') && !document.querySelector('.tbtime:not(.hit)')"): return True
                if not await pg.evaluate("!!document.getElementById('tbf')"): return False
                await pg.wait_for_timeout(250)
            return False

        async def check(what):
            r = await pg.evaluate(ALIVE)
            alive = (not r["held"]) and r["zero"] == 0 and r["frames"] >= 20
            good = alive and (r["moved"] or r["game"])
            ok(good, f"{what}: fight still moving {r}")
            if not good and os.environ.get("FS_DEBUG"):
                n = what.split(":")[0].replace(" ", "_")
                await pg.screenshot(path=f"/tmp/fstuck_{n}.png")
                print(await pg.evaluate("""() => { const el=document.getElementById('tbf'); return JSON.stringify({ cls: el && el.className, btns: el ? [...el.querySelectorAll('[data-tba],[data-tbx]')].map(b=>(b.dataset.tba||b.dataset.tbx)+(b.disabled?'-':'')).join(' ') : null, held: FIGHTHOLD.held(), tb: document.querySelectorAll('.tbtime').length, scenes: document.querySelectorAll('.fscene').length, live: typeof FIGHTART!=='undefined' && FIGHTART.live ? FIGHTART.live() : null }); }"""))

        ok(await fight(), "the fight opens")
        ways = ["play", "timeout", "tapmenu", "rebuild", "background", "doubletap", "back"]
        for i in range(int(os.environ.get("FS_ROUNDS", "14"))):
            if not await pg.evaluate("!!document.getElementById('tbf')") or await pg.evaluate("!!document.querySelector('#tbf [data-tbx=done]')"):
                await pg.evaluate("document.querySelector('#tbf [data-tbx=done]')?.click()"); await pg.wait_for_timeout(1500)
                ok(await fight(), "a new fight opens")
            if not await my_turn(4000):
                await pg.evaluate("document.querySelector('#tbf [data-tba=end]:not([disabled])')?.click()")
                await my_turn(15000)
                await check(f"round {i}: after the foes' turn"); continue
            way = ways[i % len(ways)] if i < len(ways) else rnd.choice(ways)
            await pg.evaluate("document.querySelector('#tbf [data-tba=attack]:not([disabled])').click()")
            await pg.wait_for_timeout(300)
            up = await pg.evaluate("!!document.querySelector('.tbtime:not(.hit)')")
            if way == "play":
                await pg.wait_for_timeout(500); await pg.evaluate("(()=>{const e=document.querySelector('.tbtime:not(.hit)'); if(e){ e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); e.click(); }})()")
            elif way == "timeout":
                await pg.wait_for_timeout(6000)
            elif way == "tapmenu":
                await pg.evaluate("document.querySelector('#tbf [data-tbm=magic]')?.click()"); await pg.wait_for_timeout(400)
                await pg.evaluate("document.querySelector('#tbf .tbact.back')?.click()")
            elif way == "rebuild":
                await pg.evaluate("(()=>{ try { TBFIGHT && TBFIGHT.redraw && TBFIGHT.redraw(); } catch(e){} window.dispatchEvent(new Event('resize')); })()")
                await pg.set_viewport_size({"width": VH if VW < VH else VW, "height": VW if VW < VH else VH}); await pg.wait_for_timeout(500)
                await pg.set_viewport_size({"width": VW, "height": VH})
            elif way == "background":
                cdp = await ctx.new_cdp_session(pg)
                await cdp.send("Page.setWebLifecycleState", {"state": "frozen"}); await pg.wait_for_timeout(1500)
                await cdp.send("Page.setWebLifecycleState", {"state": "active"})
            elif way == "doubletap":
                await pg.evaluate("document.querySelector('#tbf [data-tba]:not([disabled])')?.click()")
            elif way == "back":
                await pg.keyboard.press("Escape")
            await pg.wait_for_timeout(4500)
            await my_turn(12000)
            await check(f"round {i} ({way}, game was {'up' if up else 'off'})")
        ok(not errs, f"no page errors {errs[:3]}")
        await b.close()
    print(f"{fails} FAILED" if fails else "all ok"); sys.exit(1 if fails else 0)
asyncio.run(main())
