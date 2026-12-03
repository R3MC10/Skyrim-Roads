"""Party play QA (3 Dec 2026), three phones in one browser (?net=bc): Alfa invites Beta and Ceta from their player cards and
they accept on the invite card; Ceta is on an older build first and the invite is refused with a "Different versions"
card; a shared turn-by-turn fight where Ceta's phone goes away after picking up her turn: the fight goes on without the
leader tapping Skip (she guards), and it ends the same for the two left. Usage: python3 partyqa_ui.py PORT -> RESULT OK"""
import asyncio, os, sys
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
OUT = (os.environ.get("SHOTS") or os.path.join(os.environ.get("TEMP", "/tmp"), "rotn_partyqa")).rstrip("/\\") + os.sep
os.makedirs(OUT, exist_ok=True)
results = []
def check(name, cond, extra=""):
    results.append(bool(cond)); print(("ok  " if cond else "FAIL"), name, extra, flush=True)

HERE = """() => { const S = window.__dbg.save(); S.level = 15; S.hpBonus = 400;
  for (const k of ['One-Handed','Destruction','Athletics','Acrobatics','Block']) if (S.skills[k]) S.skills[k].lvl = 35;
  S.dungeon = null; S.trip = null; S.location = 'Whiterun'; [S.x, S.y] = WORLD.places.Whiterun.slice(0, 2);
  G.setHealth(S, G.maxHealth(S)); document.querySelectorAll('#modal').forEach(m => m.remove()); window.__dbg.publish(); return S.id; }"""
TAP = """(a) => { const b = document.createElement('button'); b.dataset.act = a[0]; Object.assign(b.dataset, a[1] || {}); (document.querySelector('#side') || document.body).appendChild(b); b.click(); b.remove(); }"""
# a player who plays their own turns: attack, then end the turn
AUTO = """() => { if (window.__af) return; window.__af = setInterval(() => { const t = document.querySelector('#tbf'); if (!t) return;
  const end = t.querySelector('[data-tba=end]'); if (!end) return; const atk = t.querySelector('[data-tba=attack]:not([disabled])');
  if (atk) { atk.click(); setTimeout(() => t.querySelector('[data-tba=end]')?.click(), 300); } else end.click(); }, 900); }"""
FIGHT = """() => { document.querySelectorAll('#modal').forEach(m => m.remove()); const S = window.__dbg.save(); S.location = null; G.startTrip(S, 'Riverwood', WORLD.places.Riverwood.slice(0, 2));
  const d = ENC.byId.banditToll; S.trip.status = 'event'; S.trip.event = { id: d.id, title: d.title, enc: true, ...d.make(S, ENC.ctx(S)) }; window.__dbg.openEvent();
  setTimeout(() => document.querySelector('#modal [data-act=ev][data-c=fight]')?.click(), 600); }"""

async def main():
    async with async_playwright() as p:
        exe = os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)
        b = await p.chromium.launch(executable_path=exe, args=["--no-sandbox"]) if exe else await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 360, "height": 640})   # one context: ?net=bc talks over a BroadcastChannel
        await ctx.add_init_script("localStorage.setItem('rotn_prefs', JSON.stringify({artStyle:'ink'}))")
        errs = []
        async def phone(name):
            pg = await ctx.new_page(); pg.set_default_timeout(120000); pg.on("pageerror", lambda e: errs.append(name + " " + str(e)))
            await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&released&nosamples&notut&tb&p=pqa{name}", timeout=180000); await pg.wait_for_timeout(1800)
            await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", name); await pg.click("#begin"); await pg.wait_for_timeout(1400)
            return pg
        async def until(pg, js, n=40, ms=500):
            for _ in range(n):
                if await pg.evaluate(js): return True
                await pg.wait_for_timeout(ms)
            return False
        A = await phone("Alfa"); B = await phone("Beta"); C = await phone("Ceta")
        ids = [await pg.evaluate(HERE) for pg in (A, B, C)]
        for pg, v in ((A, 476), (B, 476), (C, 470)): await pg.evaluate(f"() => {{ SAMEVER.set({{ mine: {v} }}); window.__dbg.publish(); }}")
        check("everyone sees everyone", await until(A, f"() => ['{ids[1]}', '{ids[2]}'].every(id => window.__dbg.others().some(o => o.id === id && o.build))", 60))
        # 1. Ceta is on an older build: the invite is refused and says why
        await A.evaluate(TAP, ["invite", {"id": ids[2]}]); await A.wait_for_timeout(1500)
        card = await A.evaluate("() => document.body.innerText.includes('Different versions') || document.body.innerText.toUpperCase().includes('DIFFERENT VERSIONS')")
        check("an older build can't be invited, and the card says why", card and not await A.evaluate("() => !!window.__dbg.party()"))
        await A.screenshot(path=OUT + "partyqa_mismatch.png")
        await C.evaluate("() => { SAMEVER.set({ mine: 476 }); window.__dbg.publish(); }")
        await A.evaluate("() => [...document.querySelectorAll('button')].find(b => b.innerText.trim() === 'OK')?.click()")
        await until(A, f"() => window.__dbg.others().find(o => o.id === '{ids[2]}')?.build === 476", 40)
        # 2. invites from the leader, accepted on the invite card
        for i in (1, 2):
            await A.evaluate(TAP, ["invite", {"id": ids[i]}]); await A.wait_for_timeout(1200)
        for pg in (B, C):
            got = False
            for _ in range(30):
                await pg.evaluate("() => document.querySelectorAll('#modal').forEach(m => m.remove())")   # a story popup first: the invite card waits for it
                if await pg.evaluate("() => !!document.querySelector('.invcard [data-inv=yes]')"): got = True; break
                await pg.wait_for_timeout(500)
            check("the invite card shows up", got)
            if got: await pg.click(".invcard [data-inv=yes]")
        check("all three in Alfa's party", all([await until(pg, f"() => window.__dbg.party()?.members?.length === 3 && window.__dbg.party().leader === '{ids[0]}'", 40) for pg in (A, B, C)]))
        # 3. a shared fight; Ceta's phone goes away after picking up her turn
        for pg in (A, B, C): await pg.evaluate(HERE); await pg.evaluate(AUTO)
        await A.wait_for_timeout(2500); await A.bring_to_front(); await A.evaluate(FIGHT)
        check("the fight opens on all three phones", all([await until(pg, "() => !!document.querySelector('#tbf') && TB.open", 60) for pg in (A, B, C)]))
        await until(A, "() => (TB.session?.round || 0) >= 2", 120)
        # Ceta stops playing, then picks up her next turn and her phone goes away
        await C.evaluate("() => { clearInterval(window.__af); window.__af = 1; }")
        acked = await until(A, f"() => !!TB.session?.gr?.waits?.find(w => w.pid === '{ids[2]}' && !w.fin && w.ack)", 120)
        check("Ceta's phone picked up her turn", acked)
        await C.evaluate("() => { setTimeout(() => location.href = 'about:blank', 30); }")
        await A.wait_for_timeout(3000)
        # what three minutes of silence look like to the leader's phone: her card is old, nothing heard from her for 100 s
        await A.evaluate(f"""() => {{ const c = window.__dbg.others().find(o => o.id === '{ids[2]}'); if (c) c.updated = Date.now() - 4 * 60e3;
            const w = TB.session?.gr?.waits?.find(x => x.pid === '{ids[2]}' && !x.fin); if (w) {{ w.al.heardAt = Date.now() - 100e3; w.seen = Date.now() - 100e3; }} }}""")
        moved = await until(A, f"() => !TB.session || TB.session.done || !TB.session.gr?.waits?.find(x => x.pid === '{ids[2]}' && !x.fin)", 40)
        check("the fight goes on without the leader tapping Skip (Ceta guards)", moved,
              await A.evaluate("() => document.querySelector('#tbf .tbwait')?.innerText || ''"))
        await A.screenshot(path=OUT + "partyqa_after_drop.png")
        done = all([await until(pg, "() => !!document.querySelector('#tbf [data-tbx=done]')", 300, 600) for pg in (A, B)])
        check("the fight ends on Alfa's and Beta's phones", done)
        if done:
            wa = await A.evaluate("() => document.querySelector('#tbf [data-tbx=done]').innerText"); wb = await B.evaluate("() => document.querySelector('#tbf [data-tbx=done]').innerText")
            check("and the same way", wa == wb, f"{wa} / {wb}")
        check("no page errors", not errs, str(errs[:3]))
        await b.close()
    print("RESULT", "OK" if all(results) else "FAIL")
    if not all(results): sys.exit(1)
asyncio.run(main())
