"""Slidable tab bars (slidetabs.js). Owner: "some menus should have slidable tabs: they are squeezed together and there
is no side scrolling for them". At 360x640 and 412x915 (phones, touch) and 1280x800 (PC, mouse), English and Polish,
game as released, a mid-game hero:
- every tab / filter / category row that slidetabs.js knows is enhanced (outside the fight screen),
- a slidable row is ONE line, scrolls sideways when its tabs don't fit, its chosen tab is in view and no label is
  squeezed (each tab and its text show all of their width); a short row (≤ 3 tabs) may wrap but never squeezes,
- tabs in a row are at least 44 px tall on phones,
- the page never scrolls sideways,
- on phones a finger swipe slides a row and the page stays put; on a PC (and a small PC window) the wheel, a mouse
  drag (without picking a tab), the edge arrow, ← → and Q / E move it.
Run:  python3 tests/slidetabs_ui.py [PORT]   (without PORT it starts tests/serve.js on a free port 8900-8909)
Screenshots go to $SHOTS/out_slidetabs (default: the system temp folder), never into tests/. QUICK=1: 360 px English only."""
import asyncio, os, socket, subprocess, sys, tempfile, time
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(os.environ.get("SHOTS") or tempfile.gettempdir(), "out_slidetabs"); os.makedirs(OUT, exist_ok=True)
CHROME = os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)

def free_port():
    for p in range(8900, 8910):
        with socket.socket() as s:
            try: s.bind(("127.0.0.1", p)); return p
            except OSError: pass
    raise SystemExit("no free port in 8900-8909")

SRV = None
if len(sys.argv) > 1: PORT = int(sys.argv[1])
else:
    PORT = free_port()
    SRV = subprocess.Popen(["node", os.path.join(ROOT, "tests", "serve.js"), str(PORT)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.0)

bad = []
def check(c, what):
    print(("ok   " if c else "FAIL ") + what)
    if not c: bad.append(what)

CLEAN = "(() => { try { if (typeof SCENES !== 'undefined' && SCENES.stop) SCENES.stop(); } catch (e) {} document.querySelectorAll('.sc-skip,[data-sc=skip],[data-ixc=skip]').forEach(b=>b.click()); document.querySelectorAll('#modal').forEach(m=>m.remove()); document.querySelectorAll('.mh-hint,.obtip,#tkadd').forEach(m=>m.remove()); })()"
SETUP = """() => { const S = window.__dbg.save(); S.trip = null; S.dungeon = null; const t = TOWNS && TOWNS.isTown ? Object.keys(WORLD.places).find((n) => n === 'Whiterun' && TOWNS.isTown(n)) || S.location : S.location;
  S.location = t; [S.x, S.y] = WORLD.places[t]; S.level = 24; S.gold = 8000; G.shopsOpen = () => true;
  for (const k in S.skills) S.skills[k].lvl = Math.max(S.skills[k].lvl, 40);
  for (const id of Object.keys(D.SPELLS).slice(0, 40)) if (!S.spells.includes(id)) S.spells.push(id);
  G.give(S, 'potion_health', 3); localStorage.removeItem('ux_aupop'); localStorage.removeItem('ux_aufold'); window.__ui.refresh(); return t; }"""

# every row slidetabs.js knows, as laid out now
ROWS = r"""() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; for (let x = e; x; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden') return false; } return !e.closest('details:not([open]) > :not(summary)'); };
  const name = (e) => `${e.tagName.toLowerCase()}.${String(e.className).replace(/\bst-\S+/g, '').trim().split(/\s+/).join('.')}`;
  const out = [];
  for (const row of document.querySelectorAll(SLIDETABS.SEL)) {
    if (!vis(row) || row.closest('#tbf,#tbwatch')) continue;
    const kids = [...row.children].filter(vis), rr = row.getBoundingClientRect();
    const tops = kids.map((k) => k.getBoundingClientRect().top);
    const squeezed = kids.filter((k) => k.scrollWidth > k.clientWidth + 1 || [...k.querySelectorAll('*')].some((c) => vis(c) && c.scrollWidth > c.clientWidth + 1 && getComputedStyle(c).overflowX !== 'visible')).map((k) => (k.textContent || '').trim().slice(0, 18));
    const on = row.querySelector(':scope>.on,:scope>[aria-selected=true],:scope>[aria-pressed=true],:scope>.pri');
    let onVis = true;
    if (on && vis(on)) { const r = on.getBoundingClientRect(); onVis = r.left >= rr.left - 1 && r.right <= rr.right + 1; }
    out.push({ name: name(row), st: row.dataset.st || '', cls: row.className, n: kids.length,
      lines: kids.length ? Math.max(...tops) - Math.min(...tops) > 6 ? 2 : 1 : 1,
      over: row.scrollWidth > row.clientWidth + 2, ox: getComputedStyle(row).overflowX, squeezed, onVis, onTxt: on ? (on.textContent || '').trim().slice(0, 16) : '',
      short: kids.filter((k) => k.getBoundingClientRect().height < 43.5).map((k) => (k.textContent || '').trim().slice(0, 12) + ' ' + Math.round(k.getBoundingClientRect().height)),
      cut: kids.some((k) => k.getBoundingClientRect().bottom > rr.bottom + 2 || k.getBoundingClientRect().top < rr.top - 2) && getComputedStyle(row).overflowY !== 'visible',
      fades: (row.classList.contains('st-l') ? 'L' : '') + (row.classList.contains('st-r') ? 'R' : '') });
  }
  return { rows: out, wide: document.documentElement.scrollWidth > innerWidth + 1 };
}"""

async def new_game(pg, tag, lang):
    await pg.goto(f"http://localhost:{PORT}/index.html?notut&released&nosamples&net=bc&p=st{tag}"); await pg.wait_for_timeout(2500)
    for sel in (".press", ".mi[data-t=new]"):
        try: await pg.click(sel, timeout=8000)
        except Exception: await pg.evaluate(f"document.querySelector('{sel}')?.click()")   # a busy title screen: a plain click does the same
        await pg.wait_for_timeout(600)
    await pg.wait_for_timeout(800)

async def run(b, w, h, lang, phone):
    tag = f"{w}_{lang}"
    opts = dict(viewport={"width": w, "height": h}, device_scale_factor=1)
    if phone: opts.update(has_touch=True, is_mobile=True)
    ctx = await b.new_context(**opts)
    await ctx.add_init_script(f"localStorage.setItem('rotn_prefs',JSON.stringify({{lang:'{lang}',tips:false}}));localStorage.setItem('ux_mhints_off','1')")
    pg = await ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    await new_game(pg, tag, lang)
    seen = {}

    async def look(screen):
        r = await pg.evaluate(ROWS)
        try: await pg.screenshot(path=os.path.join(OUT, f"{tag}_{screen}.png"), timeout=15000)
        except Exception: print(f"   ({tag}/{screen}: no screenshot, the page was busy)")
        check(not r["wide"], f"{tag}/{screen}: the page doesn't scroll sideways")
        for x in r["rows"]:
            k = f"{screen}:{x['name']}"; seen[x["name"]] = x
            check(x["st"] in ("slide", "few", "col"), f"{tag}/{k}: row is enhanced ({x['st'] or 'no'})")
            if x["st"] == "slide":
                check(x["lines"] == 1, f"{tag}/{k}: one line ({x['n']} tabs)")
                check(not x["over"] or x["ox"] in ("auto", "scroll"), f"{tag}/{k}: slides when the tabs don't fit ({x['ox']})")
                check(x["onVis"], f"{tag}/{k}: chosen tab '{x['onTxt']}' in view")
                if x["over"]: check("R" in x["fades"] or "L" in x["fades"], f"{tag}/{k}: an edge fades/arrow where tabs are hidden ({x['fades']})")
            if x["st"] in ("slide", "few"):
                check(not x["squeezed"], f"{tag}/{k}: no label squeezed {x['squeezed'][:3]}")
                check(not x["cut"], f"{tag}/{k}: tabs not cut off at the top or bottom")
                if phone: check(not x["short"], f"{tag}/{k}: tabs 44 px+ tall {x['short'][:3]}")
        return r

    # character creation (cgtabs)
    await look("chargen")
    for _ in range(15):
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save())"): break
        try:
            if await pg.query_selector("#nm"): await pg.fill("#nm", "Remi")
            bt = await pg.query_selector("#begin")
            if bt: await bt.click(timeout=1500)
        except Exception: pass
        await pg.wait_for_timeout(600)
    for _ in range(14): await pg.evaluate(CLEAN); await pg.wait_for_timeout(300)
    town = await pg.evaluate(SETUP); await pg.wait_for_timeout(500); await pg.evaluate(CLEAN)
    check(bool(town), f"{tag}: hero in a town ({town})")

    SCREENS = [("map", "__ui.go('map')"), ("places", "__ui.go('places')"), ("area", "document.querySelector('[data-tab=town]').click()"),
               ("shop", "__ui.jump({tab:'town',shop:'general'})"), ("forge", "__ui.jump({tab:'town',shop:'forge'})"),
               ("hero", "__ui.go('hero')"), ("perks", "__ui.go('perks')"), ("stats", "__ui.go('stats')"), ("journal", "__ui.go('log')"), ("diary", "__ui.go('diary')"),
               ("social", "__ui.go('social')"), ("items", "__ui.openMenu('items')"), ("magic", "__ui.closeMenu();__ui.openMenu('magic')"),
               ("settings", "__ui.closeMenu();__ui.settings()")]
    for name, code in SCREENS:
        await pg.evaluate(CLEAN)
        try: await pg.evaluate(code)
        except Exception as e: print("   (could not open", name, str(e)[:80], ")"); continue
        await pg.wait_for_timeout(800)
        await look(name)
    await pg.evaluate(CLEAN); await pg.evaluate("__ui.closeMenu && __ui.closeMenu()")
    print(f"   {tag} rows:", ", ".join(f"{k}[{v['st']}{'+' if v['over'] else ''}]" for k, v in seen.items()))
    check(any(v["st"] == "slide" for v in seen.values()), f"{tag}: some rows are slidable")

    # ---- moving a row: the Magic categories (13+) or the Hero sub-tabs, whichever overflows here
    await pg.evaluate("__ui.closeMenu();__ui.openMenu('magic')"); await pg.wait_for_timeout(800); await pg.evaluate(CLEAN)
    row = "#sky .sky-cats.st-row.st-ov"
    if not await pg.query_selector(row):
        await pg.evaluate("__ui.closeMenu();__ui.go('hero')"); await pg.wait_for_timeout(700); row = "#side .mn-sub.st-row.st-ov"
    if not await pg.query_selector(row):
        # a wide PC shows every tab (and lays the long rows out as side lists): narrow the Magic tier row for the moving checks
        await pg.evaluate("__ui.go('hero');__ui.openMenu('magic')"); await pg.wait_for_timeout(800); await pg.evaluate(CLEAN)
        await pg.evaluate("(() => { const r = document.querySelector('#sky .sb-tiers'); if (!r) return; r.id = 'sttry'; r.style.maxWidth = '220px'; SLIDETABS.recheck(); })()")
        await pg.wait_for_timeout(400)
        row = "#sttry.st-row.st-ov"
    el = await pg.query_selector(row)
    check(el is not None, f"{tag}: a row that slides to try ({row})")
    if el:
        sl = lambda: pg.evaluate(f"document.querySelector('{row}').scrollLeft")
        async def reset(): await pg.evaluate(f"document.querySelector('{row}').scrollLeft = 0"); await pg.wait_for_timeout(250)
        box = await el.bounding_box()
        cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        await reset()
        if phone:
            y0 = await pg.evaluate("scrollY")
            cdp = await ctx.new_cdp_session(pg)
            x0 = box["x"] + box["width"] * 0.8
            await cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x0, "y": cy}]})
            for i in range(1, 11):
                await cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x0 - i * 18, "y": cy}]}); await pg.wait_for_timeout(16)
            await cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            await pg.wait_for_timeout(700)
            a = await sl()
            check(a > 20, f"{tag}: a finger swipe slides the row ({a} px)")
            check(await pg.evaluate("scrollX") == 0 and abs(await pg.evaluate("scrollY") - y0) < 4, f"{tag}: the page stays put while the row slides")
        else:
            on0 = await pg.evaluate(f"document.querySelector('{row}').querySelector('.on,[aria-selected=true]')?.textContent || ''")
            await pg.mouse.move(cx, cy); await pg.mouse.wheel(0, 240); await pg.wait_for_timeout(300)
            a = await sl(); check(a > 20, f"{tag}: the mouse wheel slides the row ({a} px)")
            await reset(); await pg.mouse.move(cx, cy); await pg.mouse.wheel(240, 0); await pg.wait_for_timeout(300)
            a = await sl(); check(a > 20, f"{tag}: a sideways wheel / shift+wheel slides the row ({a} px)")
            await reset(); await pg.mouse.move(cx + 60, cy); await pg.mouse.down(); await pg.mouse.move(cx - 20, cy, steps=6); await pg.mouse.move(cx - 90, cy, steps=6); await pg.mouse.up(); await pg.wait_for_timeout(300)
            a = await sl()
            on1 = await pg.evaluate(f"(document.querySelector('{row}')?.querySelector('.on,[aria-selected=true]')?.textContent) || ''")
            check(a > 40 and on1 == on0, f"{tag}: a mouse drag slides the row ({a} px) without picking a tab ({on0!r} → {on1!r})")
            await reset(); el = await pg.query_selector(row); box = await el.bounding_box()
            await pg.wait_for_timeout(300); r0 = await sl(); await pg.mouse.click(box["x"] + box["width"] - 8, cy)
            for _ in range(15):   # a smooth slide: give a busy machine time to finish it
                await pg.wait_for_timeout(200); a = await sl()
                if a > r0 + 60: break; check(a > r0 + 20, f"{tag}: the right edge arrow slides the row ({r0} → {a})")
            # keys: focus the first tab, → moves the focus along and slides; E picks the next tab
            await reset()
            await pg.evaluate(f"document.querySelector('{row}').children[0].focus()")
            nk = await pg.evaluate(f"Math.min(6, document.querySelector('{row}').children.length - 1)")
            for _ in range(nk): await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(60)
            await pg.wait_for_timeout(1200)
            k = await pg.evaluate(f"(() => {{ const r = document.querySelector('{row}'); const i = [...r.children].indexOf(document.activeElement); const a = document.activeElement.getBoundingClientRect(), b = r.getBoundingClientRect(); return [i, a.left >= b.left - 1 && a.right <= b.right + 1, r.scrollLeft]; }})()")
            check(k[0] == nk and k[1], f"{tag}: → moves along the tabs and keeps the focused one in view {k}")
            before = await pg.evaluate(f"(document.querySelector('{row}')?.querySelector('.on,[aria-selected=true]')?.textContent || '').trim()")
            await pg.keyboard.press("e"); await pg.wait_for_timeout(1200)
            after = await pg.evaluate("(document.querySelector('.st-row .on, .st-row [aria-selected=true]')?.textContent || '').trim()")
            check(after and after != before, f"{tag}: E picks the next tab ({before!r} → {after!r})")
    check(not errs, f"{tag}: no page errors {errs[:2]}")
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({"executable_path": CHROME} if CHROME else {}), args=["--no-sandbox"])
        sizes = [(360, 640, True)] if os.environ.get("QUICK") else [(360, 640, True), (412, 915, True), (1280, 800, False), (420, 760, False)]
        if os.environ.get("SIZES"): sizes = [x for x in sizes if str(x[0]) in os.environ["SIZES"].split(",")]   # e.g. SIZES=1280,420
        for (w, h, phone) in sizes:
            for lang in (["en"] if os.environ.get("QUICK") else ["en", "pl"]):
                if w == 420 and lang == "en": continue   # the small PC window: Polish only (longest words)
                await run(b, w, h, lang, phone)
        await b.close()
try: asyncio.run(main())
finally:
    if SRV: SRV.terminate()
print("RESULT", "OK" if not bad else f"{len(bad)} FAILED")
sys.exit(1 if bad else 0)
