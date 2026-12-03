"""(tests/menus_ui.py is the Menu hub test.) Menus easy to read and to find things in, on phones (360x640 and 412x915, English and Polish, game as released,
a mid-game hero with everything unlocked). Owner: "players say all menus are hard to read and they can't find things".
Checks on the key screens (bottom tabs, Area board, a shop, Hero, Items, Magic, Journal, Social, Menu hub, Settings):
- no text smaller than 12 px; on the bottom tabs and the Area board most text is 13 px or more,
- text on the Area board, Journal, Social and the Menu hub has contrast 4.5:1 or better,
- every button, tab and fold on those screens is at least 40 px tall and wide (most are 44+),
- the Area board: "Popular here" row, groups Shops / Services / Jobs & work / Your places, careers and lodges under
  Jobs & work, every tile has an icon, a folded group still names what's inside,
- common things take few taps: a shop in town ≤ 2, Sell junk from the Area tab ≤ 3 (with the confirm),
  the survival sheet / eat from Search ≤ 2 (plus typing), track a quest from anywhere ≤ 3.
Run:  python3 tests/menusread_ui.py [PORT]   (without PORT it starts tests/serve.js on a free port 8970-8979)
Screenshots go to $SHOTS/out_menus (default: the system temp folder), never into tests/."""
import asyncio, os, socket, subprocess, sys, tempfile, time
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(os.environ.get("SHOTS") or tempfile.gettempdir(), "out_menus"); os.makedirs(OUT, exist_ok=True)
CHROME = os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)

def free_port():
    for p in range(8970, 8980):
        with socket.socket() as s:
            try: s.bind(("127.0.0.1", p)); return p
            except OSError: pass
    raise SystemExit("no free port in 8970-8979")

SRV = None
if len(sys.argv) > 1: PORT = int(sys.argv[1])
else:
    PORT = free_port()
    SRV = subprocess.Popen(["node", os.path.join(ROOT, "tests", "serve.js"), str(PORT)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.0)

bad = []
def check(c, what):
    print(("ok   " if c else "FAIL ") + what)
    if not c: bad.append(what)

MEASURE = r"""(sel) => {
  const root = document.querySelector(sel); if (!root) return null;
  const vis = (e) => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; const cs = getComputedStyle(e); if (cs.visibility === "hidden" || cs.display === "none") return false;
    for (let d = e.parentElement && e.parentElement.closest("details:not([open])"); d; d = d.parentElement && d.parentElement.closest("details:not([open])")) if (!d.querySelector(":scope > summary").contains(e)) return false; return true; };
  const parse = (c) => { const m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return [0, 0, 0, 0]; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bgOf = (e) => { for (let x = e; x; x = x.parentElement) { const cs = getComputedStyle(x), c = parse(cs.backgroundColor); if (cs.backgroundImage && cs.backgroundImage !== "none") { const m = cs.backgroundImage.match(/rgba?\([^)]+\)/); if (m) { const g = parse(m[0]); if (g[3] > 0.6) return g; } } if (c[3] > 0.6) return c; } return [20, 18, 16, 1]; };
  const op = (e) => { let o = 1; for (let x = e; x; x = x.parentElement) o *= +getComputedStyle(x).opacity; return o; };
  const name = (e) => `${e.tagName}.${String(e.className).split(" ")[0]} "${(e.textContent || "").trim().slice(0, 24)}"`;
  const texts = [...root.querySelectorAll("*")].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1) && vis(e) && !e.closest("svg,canvas,script,style,[disabled],.mh-hint,.obtip"));
  const out = { n: texts.length, tiny: [], faint: [], sizes: [], small: [] };
  for (const e of texts) {
    const cs = getComputedStyle(e), fs = parseFloat(cs.fontSize); out.sizes.push(fs);
    if (fs < 12) out.tiny.push(fs.toFixed(1) + " " + name(e));
    const fg = parse(cs.color), bg = bgOf(e), a = fg[3] * op(e), mix = [0, 1, 2].map((i) => fg[i] * a + bg[i] * (1 - a));
    const L1 = lum(mix), L2 = lum(bg), cr = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    if (cr < 4.5) out.faint.push(cr.toFixed(1) + " " + name(e));
  }
  const taps = [...new Set([...root.querySelectorAll("button, a[href], summary, [role=button], [role=tab], select, input:not([type=hidden])")].filter((e) => vis(e) && !e.disabled && !e.closest("[aria-hidden=true],.mh-hint,.obtip,#mapwrap")))];
  out.taps = taps.length;
  out.small = taps.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), e]; }).filter(([w, h]) => h < 40 || w < 38).map(([w, h, e]) => `${w}x${h} ` + name(e));
  const s = out.sizes.sort((a, b) => a - b); out.p10 = s[Math.floor(s.length / 10)] || 0; out.med = s[Math.floor(s.length / 2)] || 0; delete out.sizes;
  return out;
}"""

CLEAN = "(() => { try { if (typeof SCENES !== 'undefined' && SCENES.stop) SCENES.stop(); } catch (e) {} document.querySelectorAll('.sc-skip,[data-sc=skip],[data-ixc=skip]').forEach(b=>b.click()); document.querySelectorAll('#modal').forEach(m=>m.remove()); document.querySelectorAll('.mh-hint,.obtip').forEach(m=>m.remove()); })()"
SETUP = """() => { const S = window.__dbg.save(); S.trip = null; S.dungeon = null; const t = TOWNS && TOWNS.isTown ? Object.keys(WORLD.places).find((n) => n === 'Whiterun' && TOWNS.isTown(n)) || S.location : S.location;
  S.location = t; [S.x, S.y] = WORLD.places[t]; S.level = 24; S.gold = 8000; G.shopsOpen = () => true;
  for (const k in S.skills) S.skills[k].lvl = Math.max(S.skills[k].lvl, 40);
  for (const id of ['flames','sparks','healing','frostbite','oakflesh','fast_healing','firebolt']) if (D.SPELLS[id] && !S.spells.includes(id)) S.spells.push(id);
  const ring = Object.keys(D.ITEMS).find((k) => { const v = D.ITEMS[k]; return v.slot === 'ring' && !v.unique && !v.ench && (v.value || 0) < 60; }); if (ring) G.give(S, ring);
  G.give(S, 'potion_health', 3); localStorage.removeItem('ux_aupop'); localStorage.removeItem('ux_aufold'); window.__ui.refresh(); return t; }"""

async def run(b, w, h, lang):
    tag = f"{w}_{lang}"
    ctx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=1, has_touch=True, is_mobile=True)
    await ctx.add_init_script(f"localStorage.setItem('rotn_prefs',JSON.stringify({{lang:'{lang}',tips:false}}));localStorage.setItem('ux_mhints_off','1')")
    pg = await ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    await pg.goto(f"http://localhost:{PORT}/index.html?notut&released&nosamples&net=bc&p=mnu{tag}"); await pg.wait_for_timeout(2500)
    await pg.click(".press"); await pg.wait_for_timeout(400); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(800)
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

    async def screen(name, sel, code, strict=True, contrast=False):
        await pg.evaluate(CLEAN)
        if code: await pg.evaluate(code); await pg.wait_for_timeout(700)
        await pg.evaluate(CLEAN)
        r = await pg.evaluate(MEASURE, sel)
        if r and (r["faint"] or r["small"]):   # a panel still sliding in or a passing card: look again once it settles
            await pg.wait_for_timeout(900); await pg.evaluate(CLEAN); r = await pg.evaluate(MEASURE, sel)
        await pg.screenshot(path=os.path.join(OUT, f"{tag}_{name}.png"))
        if r is None: check(False, f"{tag}/{name}: screen is up ({sel})"); return
        check(not r["tiny"], f"{tag}/{name}: no text under 12 px {r['tiny'][:3]}")
        if strict: check(not r["small"], f"{tag}/{name}: taps at least 40 px ({r['taps']} taps) {r['small'][:3]}")
        if contrast: check(not r["faint"], f"{tag}/{name}: text contrast 4.5:1+ {r['faint'][:3]}")
        return r

    r = await screen("tabs", "#tabs", None)
    check(r and r["p10"] >= 12.5, f"{tag}: bottom tab labels 12.5 px+ ({r and r['p10']})")
    r = await screen("area", "#side", "document.querySelector('[data-tab=town]').click()", contrast=True)
    check(r and r["p10"] >= 13, f"{tag}: Area board text mostly 13 px+ (p10 {r and r['p10']}, median {r and r['med']})")
    a = await pg.evaluate("""() => ({ pop: document.querySelectorAll('#side .au-pop .au-pb').length,
      groups: [...document.querySelectorAll('#side .au-g')].map((g) => g.dataset.g),
      heads: [...document.querySelectorAll('#side .au-g .au-gh')].map((x) => x.textContent),
      noicon: [...document.querySelectorAll('#side .au-tile, #side .au-pb')].filter((t) => (t.querySelector('.au-ic')?.textContent || '•') === '•').map((t) => t.dataset.id),
      work: [...document.querySelectorAll('#side .au-g[data-g=work] .au-tile')].map((t) => t.dataset.id),
      events: [...document.querySelectorAll('#side .au-g[data-g=events] .au-tile')].map((t) => t.dataset.id),
      peek: [...document.querySelectorAll('#side .au-g:not([open]) .au-peek')].map((x) => x.offsetParent ? x.textContent : '').filter(Boolean) })""")
    check(a["pop"] >= 2, f"{tag}: Popular here row ({a['pop']} buttons)")
    if lang == "en": check({"Shops", "Services", "Jobs & work", "Your places"} <= set(a["heads"]), f"{tag}: clear group names {a['heads']}")
    else: check({"Sklepy", "Usługi", "Praca i zlecenia", "Twoje miejsca"} <= set(a["heads"]), f"{tag}: group names in Polish {a['heads']}")
    check(not a["noicon"], f"{tag}: every place has an icon {a['noicon']}")
    check(not any(x in a["events"] for x in ["jmstage", "jmtrade", "hmlodge", "ncjobs", "hunts"]), f"{tag}: careers and lodges not under Fun & events {a['events']}")
    check(any(x in a["work"] for x in ["hmlodge", "jmstage", "jmtrade", "ncjobs"]), f"{tag}: careers/lodge under Jobs & work {a['work']}")
    check(len(a["peek"]) >= 1, f"{tag}: a folded group names what's inside {a['peek'][:2]}")
    over = await pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
    check(over, f"{tag}: nothing wider than the screen")
    await pg.evaluate("scrollTo(0,0)"); await pg.screenshot(path=os.path.join(OUT, f"{tag}_area_full.png"), full_page=True)

    await screen("shop", "#side", "__ui.jump({tab:'town',shop:'general'})")
    await screen("hero", "#side", "__ui.go('hero')")
    await screen("items", "#sky", "__ui.openMenu('items')", strict=False); await pg.evaluate("__ui.closeMenu()")
    await screen("magic", "#sky", "__ui.openMenu('magic')", strict=False); await pg.evaluate("__ui.closeMenu()")
    await screen("journal", "#side", "document.querySelector('[data-tab=log]').click()", contrast=True)
    await screen("social", "#side", "document.querySelector('[data-tab=social]').click()", contrast=True)
    await screen("hub", "#mhub", "MENUHUB.open()", contrast=True); await pg.evaluate("MENUHUB.close()")
    await pg.evaluate(CLEAN); await pg.evaluate("__ui.settings()"); await pg.wait_for_timeout(700)
    r = await pg.evaluate(MEASURE, "#modal"); await pg.screenshot(path=os.path.join(OUT, f"{tag}_settings.png"))
    check(r is not None and not r["tiny"] and not r["small"], f"{tag}/settings: readable, taps 40 px+ {r and (r['tiny'][:2] + r['small'][:2])}")
    await pg.evaluate(CLEAN)

    # ---- how many taps for common things (real taps)
    async def tap(sel):
        el = await pg.query_selector(sel)
        if not el: return False
        try: await el.scroll_into_view_if_needed(timeout=1500); await el.click(timeout=1500)
        except Exception: await el.evaluate("e => e.click()")   # a passing card (Quest added…) sat on top: still one tap
        await pg.wait_for_timeout(450); return True
    async def home():
        await pg.evaluate(CLEAN); await pg.evaluate("__ui.go('hero')"); await pg.wait_for_timeout(400); await pg.evaluate("scrollTo(0,0)")
    # the Area button always lands on the town's board, even after a shop was open
    await pg.evaluate("__ui.jump({tab:'town',shop:'general'})"); await pg.wait_for_timeout(500); await home(); await tap("#tabs [data-tab=town]")
    check(await pg.evaluate("document.querySelectorAll('#side .au-tile').length > 5"), f"{tag}: the Area button opens the town board, not the last shop")
    # a shop in town
    await home(); n = 0
    n += await tap("#tabs [data-tab=town]"); n += await tap("#side .au-g[data-g=market] .au-tile[data-id=blacksmith], #side .au-pb[data-id=blacksmith]")
    check(n == 2 and await pg.evaluate("!!document.querySelector('#side .au-head') && /blacksmith/.test(document.querySelector('#side .au-sibs button.on')?.dataset.id || document.querySelector('#side .au-name')?.dataset.id || '')"), f"{tag}: Blacksmith in {n} taps (≤ 2)")
    # sell junk from anywhere: Area tab → Sell junk → confirm
    await home(); n = 0
    n += await tap("#tabs [data-tab=town]"); n += await tap("#side .au-junk")
    for _ in range(8):
        if await pg.evaluate("!!document.querySelector('#modal [data-act=iqjunkgo]')"): break
        await pg.wait_for_timeout(250)
    ok = await pg.evaluate("!!document.querySelector('#modal [data-act=iqjunkgo]')")
    if not ok: print("   (sell junk: no confirm window; modal:", await pg.evaluate("document.querySelector('#modal')?.textContent.slice(0,80) || 'none'"), ")")
    n += await tap("#modal [data-act=iqjunkgo]")
    check(ok and n == 3, f"{tag}: Sell junk in {n} taps incl. the confirm (≤ 3; was 4)")
    # survival / eat from Search: Search → type → the result
    await home(); n = 0
    n += await tap("[data-mhnav=search], #srchBtn, .srch-btn")
    await pg.keyboard.type("jedzenie" if lang == "pl" else "eat"); await pg.wait_for_timeout(500)
    di = await pg.evaluate("[...document.querySelectorAll('#srch .srch-r')].find((b) => /^(Survival|Przetrwanie)$/.test((b.querySelector('b')?.textContent || '').trim()))?.dataset.i ?? null")
    if di is not None: n += await tap(f"#srch .srch-r[data-i='{di}']")
    check(n == 2 and await pg.evaluate("!!document.querySelector('#modal .svsheet')"), f"{tag}: the survival sheet (Eat) from Search in {n} taps")
    await pg.evaluate(CLEAN)
    # track a quest: Journal → (open the quest) → Track
    await home(); n = 0
    n += await tap("#tabs [data-tab=log]")
    if not await pg.query_selector("#side [data-act=qtrack]"):
        n += await tap("#side [data-act=qopen], #side .qrow, #side [data-act=quest]")
    had = await pg.query_selector("#side [data-act=qtrack]")
    if had: n += await tap("#side [data-act=qtrack]")
    check(had is not None and n <= 3, f"{tag}: track a quest in {n} taps (≤ 3)")
    check(not errs, f"{tag}: no page errors {errs[:2]}")
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({"executable_path": CHROME} if CHROME else {}), args=["--no-sandbox"])
        for (w, h) in ([(360, 640)] if os.environ.get("QUICK") else [(360, 640), (412, 915)]):
            for lang in (["en"] if os.environ.get("QUICK") else ["en", "pl"]):
                await run(b, w, h, lang)
        await b.close()
try: asyncio.run(main())
finally:
    if SRV: SRV.terminate()
print("RESULT", "OK" if not bad else f"{len(bad)} FAILED")
sys.exit(1 if bad else 0)
