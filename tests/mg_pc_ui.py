"""PC mini-games [mgpc] (mg_pc.js) in the browser at PC size. Usage: python mg_pc_ui.py PORT — prints RESULT OK.
Opens every PC twin (MINIGAME.PCREG) at 1280x800, plays it with the mouse and keys shown in its hint row, and checks it
ends with a grade, shows drawn key caps, and leaves no page errors. Screenshots go to /tmp/mgpc/.
Also checks Settings → Fights → Mini-game controls: PC / Phone switch which game MINIGAME.play builds."""
import asyncio, sys, os
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8801"
OUT = "/tmp/mgpc/"; os.makedirs(OUT, exist_ok=True)
CHROME = os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m)
    if not c: fails.append(m)

GAMES = [
    ("dagger", {"kind": "strike"}), ("dagger", {"kind": "power"}), ("sword", {"kind": "strike"}), ("axe", {"kind": "strike"}),
    ("mace", {"kind": "strike"}), ("greatsword", {"kind": "power"}), ("battleaxe", {"kind": "strike"}), ("warhammer", {"kind": "strike"}),
    ("spear", {"kind": "strike"}), ("bow", {"kind": "aim"}), ("crossbow", {"kind": "aim"}), ("fist", {"kind": "strike"}),
    ("dual", {"kind": "strike"}), ("guard", {"kind": "parry", "foe": "arrow"}), ("guard", {"kind": "parry", "foe": "blade"}),
    ("bash", {"kind": "parry", "shove": True}), ("shout", {"kind": "shout", "words": 2}), ("sneak", {"kind": "strike"}),
    ("destruction-fire", {"kind": "rune", "school": "Destruction"}), ("destruction-frost", {"kind": "rune", "school": "Destruction"}),
    ("destruction-shock", {"kind": "rune", "school": "Destruction"}), ("restoration", {"kind": "rune", "school": "Restoration"}),
    ("alteration", {"kind": "rune", "school": "Alteration"}), ("conjuration", {"kind": "rune", "school": "Conjuration"}),
    ("illusion", {"kind": "rune", "school": "Illusion"}), ("mysticism", {"kind": "rune", "school": "Mysticism"}),
    ("dualcast", {"kind": "rune", "school": "Destruction", "dual": True}), ("staff", {"kind": "rune", "school": "Conjuration", "staff": True}),
]
OPEN = """([id, g]) => { document.querySelectorAll('.tbtime').forEach(e => e.remove());
  g = Object.assign({ id, label: id }, g);
  const o = { icon: '', label: id.replace(/-/g, ' ') };
  const K = MINIGAME.KIT, R = MINIGAME.PCREG;
  const run = g.dual && R.dualcast ? R.dualcast : R[id];
  if (!run) return false;
  window.__mgr = null; run(document.body, g, o, 1, K).then((r) => { window.__mgr = r; }); return true; }"""
KEYMAP = {"Space": "Space", "Shift": "Shift", "Left": "ArrowLeft", "Right": "ArrowRight", "Up": "ArrowUp", "Down": "ArrowDown"}

async def play(pg, caps):
    el = await pg.query_selector(".tbtime svg")
    box = (await el.bounding_box() if el else None) or {"x": 500, "y": 300, "width": 300, "height": 300}
    cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    for _ in range(40):
        if await pg.evaluate("!!window.__mgr"): return caps
        for k in caps:
            if await pg.evaluate("!!window.__mgr"): return caps
            if k == "MOVE":
                await pg.mouse.move(cx - 20, cy - 10, steps=3); await pg.mouse.move(cx, cy, steps=3)
            elif k in ("LMB", "RMB"):
                await pg.mouse.move(cx, cy); await pg.mouse.down(button="left" if k == "LMB" else "right")
                await pg.wait_for_timeout(450 if k == "LMB" else 300); await pg.mouse.up(button="left" if k == "LMB" else "right")
            else:
                key = KEYMAP.get(k, k if len(k) != 1 else ("Digit" + k if k.isdigit() else "Key" + k))
                await pg.keyboard.down(key); await pg.wait_for_timeout(260 if k == "Space" else 40); await pg.keyboard.up(key)
            await pg.wait_for_timeout(80)
    await pg.wait_for_timeout(5000)
    return caps

async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path=CHROME) if CHROME else await p.chromium.launch()
        pg = await br.new_page(viewport={"width": 1280, "height": 800})
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(f"http://localhost:{PORT}/index.html?mgauto&mgpc=1", wait_until="load")
        await pg.wait_for_function("typeof MINIGAME !== 'undefined' && MINIGAME.PCREG && Object.keys(MINIGAME.PCREG).length > 20", timeout=60000)
        ok(await pg.evaluate("MINIGAME.pcOn()"), "PC games are on with ?mgpc=1")
        for i, (gid, g) in enumerate(GAMES):
            opened = await pg.evaluate(OPEN, [gid, g])
            ok(opened, f"{gid} {g.get('kind')}: PC twin opens")
            if not opened: continue
            caps = await pg.eval_on_selector_all(".tbtime .mgk", "els => els.map(e => e.dataset.k)")
            if i % 4 == 0: await pg.screenshot(path=f"{OUT}{i:02d}-{gid}.png")
            caps = await play(pg, caps)
            ok(len(caps) > 0, f"{gid}: shows key / mouse caps {caps}")
            await pg.wait_for_function("!!window.__mgr", timeout=15000)
            r = await pg.evaluate("window.__mgr && window.__mgr.cls")
            ok(r in ("perfect", "good", "poor"), f"{gid}: ends with a grade ({r})")
            ok(await pg.evaluate("typeof FIGHTHOLD === 'undefined' || !FIGHTHOLD.held()"), f"{gid}: the fight is let go afterwards")
        # Settings switch
        for v, want in (("phone", "phone"), ("pc", "pc"), ("auto", "auto")):
            await pg.evaluate(f"MINIGAME.pref('tbGamesCtl', '{v}')")
            ok(await pg.evaluate("MINIGAME.controls()") == want, f"Settings: Mini-game controls → {v}")
        await pg.evaluate("MINIGAME.pref('tbGamesCtl', 'phone')")
        ok(not await pg.evaluate("MINIGAME.pcOn()"), "Phone setting turns PC games off even with a mouse")
        await pg.evaluate("MINIGAME.pref('tbGamesCtl', 'auto')")
        ok(not errs, "no page errors" + (": " + "; ".join(errs[:3]) if errs else ""))
        await br.close()
    print("RESULT " + ("OK" if not fails else f"FAIL ({len(fails)})"))
    sys.exit(1 if fails else 0)
asyncio.run(main())
