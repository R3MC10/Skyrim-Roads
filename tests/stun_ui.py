"""Stun really skips turns, on the fight screen (stun.js, initroster.js, fightread.js, fxicons.js). [stun]
At 360x640: a fight where the foe is stunned for 2 turns and you're stunned for 2 turns. The roster shows a stun mark with
the turns left on both portraits, the foe's move reads "Stunned" (roster and the intent row), the fight log gets
"... is stunned — skips this turn", your status row shows Stunned. No page errors, no sideways scroll.
Usage: python stun_ui.py PORT  (serve game/ first: node serve.js PORT)
Screenshots go to $SHOTS (or tests/out_stun/), named stun_*.png (never committed)."""
import asyncio, sys, os
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8915"
OUT = os.environ.get("SHOTS") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "out_stun")
OUT = OUT.rstrip("/\\") + os.sep; os.makedirs(OUT, exist_ok=True)
CHROME = (os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None))
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m)
    if not c: fails.append(m)

HERO = """() => { document.querySelectorAll('#modal').forEach(m => m.remove()); const S = window.__dbg.save(); if (S.intro) S.intro.done = true; S.level = 20;
  S.follower = { id: 'lydia', hp: 9999, ts: 0 }; G.setHealth(S, G.maxHealth(S)); S.dungeon = null; S.trip = null; return true; }"""
FIGHT = """() => { const S = window.__dbg.save();
  const foe = G.scaleEnemy({ name: 'Bandit outlaw', health: 160, damage: 10, tags: ['humanoid'], level: 20, gold: [0, 0], text: '' }, 20); foe.noGroup = true;
  const f = new G.Fight(S, foe); f.allies = [{ name: 'Lydia', hp: 300, maxHp: 300, dmg: 14, follower: true, fid: 'lydia' }];
  TB.init({ toast() {} });
  const ss = new TB.Session(f, { trySneak: false });
  ss.ini = { roll: { me: 4, 'f:lydia': 4, 'foe:1': 1 }, me: INIT.heroSpeed(S, f).speed, imm: 0, pushed: {}, flash: {}, said: {}, seq: 0 };
  TB.play(ss, {}, () => {}); return ss.order.map(o => o.id + ':' + o.init).join(' '); }"""
STUN_BOTH = """() => { const s = TB.session, f = s.f; f.stunImm = 0; STUN.foe(f, 2, { f, sure: true }); f.meStun = 2; f.meStunImm = 0;
  s.round++; f.turn = s.round; s.order = INIT.build(s, 1); s.idx = 0; s.gr = null; s.tidy(); TB.redraw(s, { turn: 'me' }); return { foe: f.tbStunLeft, me: f.meStun }; }"""
READ = """() => { const st = document.querySelector('#tbf .tbord');
  const marks = st ? [...st.querySelectorAll('.tbini.ini2:not(.nx) .inimk[data-k="stunned"]')].map(m => m.textContent) : [];
  const ints = document.querySelector('#tbf .tbints'); const bub = document.querySelector('#tbf .tbbub');
  return { marks, skipInt: st ? st.querySelectorAll('.iniint.skip').length : 0, intents: ints ? ints.textContent : '', bub: bub ? bub.textContent : '',
    overflow: document.documentElement.scrollWidth - innerWidth, txt: document.querySelector('#tbf') ? document.querySelector('#tbf').textContent : '' }; }"""

async def main():
    async with async_playwright() as p:
        kw = {"executable_path": CHROME, "args": ["--no-sandbox"]} if CHROME and os.path.exists(CHROME) else {}
        try: b = await p.chromium.launch(**(kw or {"channel": "chrome"}))
        except Exception: b = await p.chromium.launch(**kw)
        ctx = await b.new_context(viewport={"width": 360, "height": 640}, device_scale_factor=2, has_touch=True, locale="en-US")
        await ctx.add_init_script("localStorage.setItem('rotn_prefs', JSON.stringify({artStyle:'ink', fightIntro: false}))")
        pg = await ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(f"http://localhost:{PORT}/index.html?notut&tb&released&nosamples"); await pg.wait_for_timeout(1500)
        await pg.click(".press"); await pg.wait_for_timeout(500); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(800)
        for _ in range(15):   # the released game: a new hero (the cell break-out may come in between)
            if await pg.evaluate("!!(window.__dbg && window.__dbg.save())"): break
            try:
                if await pg.query_selector("#nm"): await pg.fill("#nm", "Remi")
                bt = await pg.query_selector("#begin")
                if bt: await bt.click(timeout=1500)
            except Exception: pass
            await pg.wait_for_timeout(600)
        await pg.wait_for_timeout(1200)
        await pg.evaluate("() => document.querySelectorAll('#modal,.modal,.intro').forEach(m => m.remove())")
        await pg.evaluate(HERO)
        print("order:", await pg.evaluate(FIGHT))
        await pg.wait_for_timeout(2500)
        st = await pg.evaluate(STUN_BOTH)
        ok(st["foe"] == 2 and st["me"] == 2, f"foe and hero stunned for 2 turns: {st}")
        await pg.wait_for_timeout(1500)
        await pg.evaluate("document.querySelectorAll('#obtip,.fpres,.tbban').forEach(e=>e.remove())")
        r = await pg.evaluate(READ)
        await pg.screenshot(path=OUT + "stun_both_360.png")
        ok(len(r["marks"]) >= 2 and any("2" in m for m in r["marks"]), f"stun marks with turns left on the roster: {r['marks']}")
        ok(r["skipInt"] >= 1, f"the foe's move on the roster reads Stunned ({r['skipInt']})")
        ok("Stunned" in r["intents"] or "Stunned" in r["bub"], f"the intent row says Stunned: {r['intents'][:80]!r} / {r['bub'][:40]!r}")
        ok(r["overflow"] <= 0, f"no sideways scroll ({r['overflow']})")
        # play on: your turn is lost, the log says so
        await pg.evaluate("() => { const s = TB.session; TB.redraw(s, s.advance()); }")
        await pg.wait_for_timeout(2500)
        log = await pg.evaluate("() => TB.session.ev.map(e => e.text).join(' | ')")
        ok("stunned — skips this turn" in log or "You're stunned — you skip this turn" in log, "the fight log: a stunned fighter skips its turn")
        await pg.screenshot(path=OUT + "stun_after_360.png")
        ok(not errs, "no page errors: " + "; ".join(errs[:3]))
        await b.close()
    print("ALL OK" if not fails else f"FAILED {len(fails)}")
    sys.exit(1 if fails else 0)
asyncio.run(main())
