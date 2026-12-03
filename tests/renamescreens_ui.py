"""No old Skyrim names on the first screens a player sees (the new campaign is live: release_build.js), in Polish and in
English, on a phone (412x915, ?released&nosamples&intro, fresh storage = no save yet):
title (tap screen, main menu, Settings, How to Play, Patch Notes, Credits) -> New Character -> the cold open (all 3
pictures, captions read word by word as they appear) -> character creation (every tab) -> the escape intro (first rooms)
-> the in-game Guide (help). Fails on ANY old name from tests/test_rename.js EXTRA (Skyrim, Helgen, Whiterun...), on the
old Polish names (Biała Grań, Helgen...) and on lines that compare the game to Skyrim ("like in Skyrim", "jak w Skyrim").
Reads visible text, titles, aria-labels, placeholders and the page title.
   python3 renamescreens_ui.py PORT   (node serve.js PORT first; use a port in 8940-8949)"""
import asyncio, sys, os, re
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8940"
HERE = os.path.dirname(os.path.abspath(__file__))
fails = []
def ok(c, m):
    print(("ok  " if c else "FAIL") + " " + m)
    if not c: fails.append(m)

# the old names: test_rename.js EXTRA (one list for every test) + the old Polish names a player knew
src = open(os.path.join(HERE, "test_rename.js"), encoding="utf-8").read()
m = re.search(r"const EXTRA = \(([\s\S]*?)\)\.split\(\"\|\"\)", src)
EXTRA = "".join(re.findall(r'"([^"]*)"', m.group(1))).split("|")
PL_OLD = ["Biała Grań", "Białej Grani", "Białą Granią", "Samotnia", "Samotni", "Wichrowy Tron", "Wichrowego Tronu", "Rzeczna Puszcza",
          "Rzecznej Puszczy", "Pękninie", "Pęknina", "Markart", "Falkret", "Zimowa Twierdza", "Zimowej Twierdzy", "Gromowładni", "Gromowładnych"]
COMPARE = [r"like (in )?Sk\w+'s", r"\blike (in )?(Skyrim|Skarnvald)\b", r"\bas in (Skyrim|Skarnvald)\b", r"(Skyrim|Skarnvald)[- ]style",
           r"\bjak w (Skyrim|Skarnvald)", r"\bw stylu (Skyrim|Skarnvald)", r"Elder Scrolls", r"\bSkyUI\b"]
def rx_word(w):
    return re.compile(r"(?<![^\W\d_])" + re.escape(w) + r"(?![^\W\d_])")
OLD = [(w, rx_word(w)) for w in EXTRA + PL_OLD if len(w) > 2]
OLD += [(w.upper(), rx_word(w.upper())) for w in EXTRA + PL_OLD if len(w) > 3]   # menus in capitals (text-transform)
CMP = [re.compile(r, re.I) for r in COMPARE]

GRAB = """() => {
  const out = [document.title, document.body.innerText];
  for (const e of document.querySelectorAll('[title],[aria-label],[placeholder],[alt]'))
    for (const a of ['title','aria-label','placeholder','alt']) { const v = e.getAttribute(a); if (v) out.push(v); }
  return out.join('\\n');
}"""

def check(text, where, lang):
    bad = []
    for w, r in OLD:
        mm = r.search(text)
        if mm: bad.append(w + " … " + text[max(0, mm.start() - 40): mm.end() + 30].replace("\n", " "))
    for r in CMP:
        mm = r.search(text)
        if mm: bad.append("compares to the real game: " + text[max(0, mm.start() - 40): mm.end() + 30].replace("\n", " "))
    ok(not bad, f"[{lang}] {where}: no old names" + ("" if not bad else ": " + " | ".join(bad[:4])))

async def run(b, lang):
    errs = []
    ctx = await b.new_context(viewport={"width": 412, "height": 915}, device_scale_factor=2, has_touch=True, locale="pl-PL" if lang == "pl" else "en-US")
    await ctx.add_init_script("if(!localStorage.getItem('rotn_prefs'))localStorage.setItem('rotn_prefs',JSON.stringify({lang:'%s'}));" % lang)
    pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(f"http://localhost:{PORT}/index.html?released&nosamples&intro&p=rn{lang}"); await pg.wait_for_timeout(2500)
    ok(await pg.evaluate("CAMPAIGN2.on() && WORLDNAMES.on()"), f"[{lang}] no save yet: the new campaign and the names are on (release_build.js)")
    check(await pg.evaluate(GRAB), "title screen", lang)
    await pg.evaluate("document.querySelector('.press').click()"); await pg.wait_for_timeout(700)
    check(await pg.evaluate(GRAB), "main menu", lang)
    for page in ["settings", "howto", "notes", "credits"]:
        if not await pg.query_selector(f".mi[data-t={page}]"): continue
        await pg.evaluate(f"document.querySelector('.mi[data-t={page}]').click()"); await pg.wait_for_timeout(700)
        check(await pg.evaluate(GRAB), f"title: {page}", lang)
        await pg.evaluate("document.querySelector('.page [data-t=menu]')?.click()"); await pg.wait_for_timeout(500)
    # the cold open: three pictures, captions a word at a time (every step of the typing is read)
    await pg.evaluate("document.querySelector('.mi[data-t=new]').click()")
    await pg.wait_for_selector("#ixcold", timeout=30000)
    caps = set(); shots = set()
    for _ in range(200):
        if not await pg.query_selector("#ixcold"): break
        c = await pg.evaluate("(document.querySelector('#ixcold .sc-cap')||{}).innerText||''")
        n = await pg.evaluate("(document.querySelector('#ixcold .ixc-n,#ixcold .sc-n')||{}).textContent||''")
        if c: caps.add(c)
        shots.add(n)
        await pg.wait_for_timeout(150)
    allcap = "\n".join(sorted(caps))
    ok(len(caps) > 5, f"[{lang}] the cold open captions were read ({len(caps)} steps)")
    check(allcap, "cold open captions", lang)
    ok(any(x in allcap for x in (["Hjelmund"] if lang == "en" else ["Hjelmund"])), f"[{lang}] the cold open names Hjelmund")
    # character creation: every tab
    await pg.wait_for_function("!!document.querySelector('#nm')", timeout=90000)
    await pg.wait_for_timeout(600)
    check(await pg.evaluate(GRAB), "character creation", lang)
    tabs = await pg.query_selector_all("[data-cgtab], .cg-tabs button, [role=tab]")
    for i in range(len(tabs)):
        tabs = await pg.query_selector_all("[data-cgtab], .cg-tabs button, [role=tab]")
        if i >= len(tabs): break
        try: await tabs[i].click(); await pg.wait_for_timeout(400)
        except Exception: continue
        check(await pg.evaluate(GRAB), f"character creation tab {i + 1}", lang)
    # the escape (the playable intro): its first rooms
    await pg.fill("#nm", "Asta"); await pg.evaluate("document.querySelector('#begin').click()"); await pg.wait_for_timeout(1600)
    for _ in range(30):
        if await pg.query_selector("#introx:not(.away)"): break
        bt = await pg.query_selector("#modal [data-act=close], #modal button")
        if bt: await bt.click()
        await pg.wait_for_timeout(600)
    if await pg.query_selector("#introx:not(.away)"):
        check(await pg.evaluate(GRAB), "escape: first room", lang)
        for _ in range(3):
            bt = await pg.query_selector("#introx [data-ix]:not([disabled])")
            if not bt: break
            try: await bt.click(); await pg.wait_for_timeout(900)
            except Exception: break
            check(await pg.evaluate(GRAB), "escape: next room", lang)
    else: ok(False, f"[{lang}] the escape intro opened")
    # help: the Guide ("your first hour in ...") drawn by the game
    html = await pg.evaluate("""() => { try { const d = document.createElement('div'); d.id = 'rnguide'; d.className = 'panel';
        d.innerHTML = window.__ui && __ui.guideHTML ? __ui.guideHTML() : ''; document.body.appendChild(d); return d.innerHTML.length; } catch (e) { return -1; } }""")
    await pg.wait_for_timeout(300)
    if html and html > 0: check(await pg.evaluate("document.querySelector('#rnguide').innerText"), "help: the Guide", lang)
    # the help lines as the page shows them (translator + renamer in this browser): the Guide's header and the tips
    help_txt = await pg.evaluate("""() => { const L = ["Your first hour in Skyrim, step by step. Steps tick off by themselves.", "A shared journey across Skyrim",
        "A shared Skyrim you travel in real time. Walking from Whiterun to Windhelm takes about ten minutes, and the road is rarely empty."];
      const d = document.createElement('p'); document.body.appendChild(d); const out = [];
      for (const l of L) { const t = I18N.lang() === 'pl' ? (I18N.tr(l) || l) : l; out.push(WORLDNAMES.rn(t)); } d.remove(); return out.join(' | '); }""")
    check(help_txt, "help and guide lines", lang)
    ok(not errs, f"[{lang}] no page errors: {errs[:2]}")
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for lang in ["pl", "en"]: await run(b, lang)
        await b.close()
    print("FAILED: %d" % len(fails) if fails else "renamescreens ok")
    sys.exit(1 if fails else 0)
asyncio.run(main())
