"""Skill-up notices in the browser: win a fight that raises two skills and your level; the "X increased to N" notice
with its bar shows (levelup.js; skillup.js steps aside while levelup.js is up), on a phone and a PC; the fight result
no longer lists skill-ups and the follower line stays.
   node serve.js 8765 &
   python3 skillup_ui.py 8765            (screenshots go to out_skillup/)"""
import asyncio, sys, os
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out_skillup") + os.sep; os.makedirs(OUT, exist_ok=True)
CHROME = os.environ.get("CHROME") or next((p for p in ["/usr/bin/google-chrome", r"C:\Program Files\Google\Chrome\Application\chrome.exe"] if os.path.exists(p)), None)
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m)
    if not c: fails.append(m)

FIGHT = """(style) => { ART.setStyle && ART.setStyle(style); document.querySelectorAll('#modal').forEach(m=>m.remove());
  const S = window.__dbg.save(), t = G.now();
  for (const k of Object.keys(S.skills)) if (S.skills[k].lvl < 100) S.skills[k].xp = F.skillXpNeeded(k, S.skills[k].lvl) - 0.01;
  S.charXp = F.charXpNeeded(S.level) - 1;
  G.setHealth(S, G.maxHealth(S));
  const e = G.scaleEnemy({ name: 'Bandit', health: 30, damage: 1, tags: ['humanoid'], level: 1, danger: 'low', gold: [1, 5], text: '' }, 1);
  const f = new G.Fight(S, e, null, t); f.run({ t }); const skills = f.apply(t);
  skills.unshift('💬 Jenassa: "Good fight."');
  window.__dbg.fightResult({ text: 'You defeat the Bandit.', fight: f, gold: 3, loot: [], skills });
  return { won: f.won, skills }; }"""

# skillup.js steps aside while levelup.js is up (LEVELUP.live): levelup.js shows "X increased to N" (#lvln .lvn-skill)
STATE = """() => { const el = document.querySelector('#lvln .lvn'), r = el ? el.getBoundingClientRect() : null;
  return { text: el ? el.innerText : '', bar: !!(el && el.querySelector('.lvn-sb, .lvn-xb')), r: r && [r.left, r.top, r.right, r.bottom],
    modal: document.querySelector('#modal') ? document.querySelector('#modal').innerText : '', su: !!document.querySelector('#skillup.on'), live: LEVELUP.live, vw: innerWidth }; }"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({"executable_path": CHROME} if CHROME else {}), args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        errs = []
        pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(f"http://127.0.0.1:{PORT}/index.html?net=bc&notut&p=skup1"); await pg.wait_for_timeout(1800)
        await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", "Ewa"); await pg.click("#begin"); await pg.wait_for_timeout(1500)
        await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
        ok(await pg.evaluate("typeof SKILLUP !== 'undefined'"), "skillup.js loaded")
        for style, (w, h) in [("ink", (390, 844)), ("ink", (1920, 1080))]:
            await pg.set_viewport_size({"width": w, "height": h})
            r = await pg.evaluate(FIGHT, style)
            ok(r["won"], f"{style}: fight won")
            st = None
            for _ in range(40):   # the notice waits its turn in the message lane
                st = await pg.evaluate(STATE)
                if "increased to" in st["text"] or "wzrasta do" in st["text"]: break
                await pg.wait_for_timeout(200)
            ok(any(w in st["text"].lower() for w in ("increased to", "wzrasta do")), f"{style}: skill-up notice showing '{st['text'].strip()[:60]}'")
            ok(st["bar"], f"{style}: the notice has its bar")
            ok(st["r"] and abs((st["r"][0] + st["r"][2]) / 2 - st["vw"] / 2) < st["vw"] * 0.25, f"{style}: notice roughly centred {st['r']}")
            ok(st["live"] and not st["su"], f"{style}: one notice, not two (skillup.js steps aside for levelup.js)")
            ok("increased to" not in st["modal"] and "wzrasta do" not in st["modal"] and "Jenassa" in st["modal"], f"{style}: result keeps the follower line, no skill-up text")
            await pg.screenshot(path=OUT + f"toast_{style}_{w}.png")
            for _ in range(30):   # let the queue run out before the next size
                if not await pg.evaluate("!!document.querySelector('#lvln .lvn')"): break
                await pg.wait_for_timeout(500)
            await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
        ok(not errs, f"no page errors {errs[:3]}")
        await b.close()
    print("RESULT OK" if not fails else f"RESULT FAIL ({len(fails)})")
asyncio.run(main())
