"""New campaign (hidden, ?nc2=1) in Polish on a phone (412x915): walks the new-campaign screens and lists any English
left on screen. Screens: map with the gate strip and Remembering card, Whiterun town, the jobs board, the Lodge, the Journal
(story letter, tasks, factions), a quest talk close-up, a scene, Items with trinket slots, Magic (Ember powers),
a Far-North town and the Deepvault, and the same steps in English must stay English (no Polish leaks).
   python3 nc_pl_ui.py PORT   (node serve.js PORT first)  -> "RESULT OK"; english lines go to /tmp/nc_pl_ui.txt"""
import asyncio, sys, os, re, tempfile
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
OUT = os.path.join(tempfile.gettempdir(), "nc_pl_ui.txt")
fails = []
def ok(c, m):
    print(("ok  " if c else "FAIL") + " " + m)
    if not c: fails.append(m)

EN = re.compile(r"\b(the|you|your|and|with|of|is|are|for|this|that|it|was|not|will|have|from|what|here|there|to)\b", re.I)
seen_pl, seen_en = set(), set()
PLCH = re.compile(r"[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]")
ALLOW = re.compile(r"ROADS of the NORTH|Roads of the North", re.I)
def english(line):
    if ALLOW.search(line) or PLCH.search(line): return False
    words = re.findall(r"[A-Za-z']+", line)
    return len(words) >= 3 and len(EN.findall(line)) >= 2

CLEAN = "document.querySelectorAll('#modal,.toast,.pbanner,#banner,.flk-card,.nc-unlock,#nc2card').forEach(e=>e.remove())"
SETUP = """(place)=>{ const S=window.__dbg.save(); if (typeof INTRO!=='undefined' && INTRO.skip) try{INTRO.skip(S)}catch(e){}
  if (S.intro) S.intro.done=true; S.dungeon=null; S.trip=null;
  if (typeof FEATLOCK!=='undefined' && FEATLOCK.showAll) try{FEATLOCK.showAll(S,true)}catch(e){}
  S.nc2f=S.nc2f||{}; S.nc2f.midpoint=1; S.level=30; S.gold=3000; S.location=place; [S.x,S.y]=WORLD.places[place];
  for (const i of ['tk_s_wolf_fang','tk_s_hourglass']) if (D.ITEMS[i] && !(S.inv||[]).some(r=>r.item===i)) G.give(S,i);
  return true; }"""
STEPS = [
  ("map", "Whiterun", "()=>{ if (typeof TABMENU!=='undefined' && TABMENU.closeHub) TABMENU.closeHub(); __ui.go('world'); }"),
  ("town", "Whiterun", "()=>__ui.jump({ tab: 'town' })"),
  ("jobs", "Whiterun", "()=>__ui.jump({ tab: 'town', shop: 'ncjobs' })"),
  ("lodge", "Kynesgrove", "()=>__ui.jump({ tab: 'town', shop: 'nclodge' })"),
  ("journal", "Whiterun", "()=>__ui.go('quests')"),
  ("talk", "Karthwasten", "()=>{ const S=window.__dbg.save(); NCSIDE.uiTick(S); document.getElementById('ncside')?.click(); }"),
  ("scene", "Whiterun", "()=>{ if (typeof DIALOGUE2!=='undefined') DIALOGUE2.close(); SCENES.demo && SCENES.demo(); }"),
  ("items", "Whiterun", "()=>{ if (typeof SCENES!=='undefined' && SCENES.playing) SCENES.stop(false); __ui.go('items'); }"),
  ("magic", "Whiterun", "()=>__ui.go('magic')"),
  ("farnorth", "Rimehaven", "()=>__ui.jump({ tab: 'town' })"),
  ("deepvault", "The Mushroom Throne", "()=>__ui.jump({ tab: 'town' })"),
]

async def run(b, lang):
    ctx = await b.new_context(viewport={"width": 412, "height": 915}, device_scale_factor=1)
    await ctx.add_init_script("localStorage.setItem('rotn_prefs', JSON.stringify({ lang: '%s' }))" % lang)
    pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&notut&nc2=1&p=ncpl{lang}"); await pg.wait_for_timeout(1800)
    await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(600)
    if await pg.query_selector("#nm"): await pg.fill("#nm", "Rena")
    for sel in ["#begin", "[data-act=cgbegin]"]:
        if await pg.query_selector(sel):
            try: await pg.click(sel, timeout=2000)
            except Exception: pass
    await pg.wait_for_timeout(1500)
    found, shown = {}, 0
    plshare = []
    for name, place, js in STEPS:
        try:
            await pg.evaluate(SETUP, place); await pg.evaluate(CLEAN)
            await pg.evaluate(js); await pg.wait_for_timeout(900); await pg.evaluate(CLEAN.replace(",#nc2card", ""))
            txt = await pg.evaluate("document.body.innerText")
        except Exception as e:
            ok(False, f"[{lang}] step {name} ran: {e}"); continue
        lines = [l.strip() for l in txt.split("\n") if l.strip()]
        shown += len(lines)
        if os.environ.get("DUMP"): print(f"--- {lang} {name}: " + " | ".join(lines[14:60])[:900])
        if lang == "pl": plshare.append((name, sum(1 for l in lines if PLCH.search(l)) / max(1, len(lines))))
        # Polish: a line the dictionary knows but that is still English on screen, or one that reads like English
        if lang == "pl":
            known = await pg.evaluate("(ls)=>ls.filter(l=>{ try { const t=I18N.tr(l); return t && t!==l && !/^[\\d\\s·:,./%+-]+$/.test(l); } catch(e) { return false } })", lines)
            for l in known: found.setdefault(l, name + " (has Polish, not applied)")
        else:
            seen_en.update(lines)
        for l in lines:
            if lang == "pl": seen_pl.add(l)
            if lang == "pl" and english(l): found.setdefault(l, name)
            if lang == "en" and PLCH.search(l) and not re.search(r"Polski|Sigrún|Sólrún", l): found.setdefault(l, name)
    await ctx.close()
    for n, sh in plshare: ok(sh > 0.2, f"[pl] {n} screen is in Polish ({sh:.0%} of lines with Polish letters)")
    return found, shown, errs

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=(os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)), args=["--no-sandbox"])
        res = {}
        for lang in ["pl", "en"]:
            found, shown, errs = await run(b, lang)
            res[lang] = found
            ok(shown > 200, f"[{lang}] the screens showed text ({shown} lines)")
            ok(not found, f"[{lang}] " + ("no English left on screen" if lang == "pl" else "no Polish leaks in English") + f": {len(found)}")
            ok(not errs, f"[{lang}] no page errors {errs[:2]}")
        await b.close()
    # review list: lines identical in both languages with two+ words (names stay, English words shouldn't)
    same = sorted(l for l in seen_pl & seen_en if len(re.findall(r"[A-Za-z]{3,}", l)) >= 2 and not PLCH.search(l))
    with open(OUT + ".same", "w") as f: f.write("\n".join(same))
    print("lines the same in both languages (review):", len(same), OUT + ".same")
    with open(OUT, "w") as f:
        for lang, found in res.items():
            for l, step in found.items(): f.write(f"{lang}\t{step}\t{l}\n")
    print("lines listed in", OUT)
    print("RESULT", "OK" if not fails else f"{len(fails)} FAILED")
    sys.exit(1 if fails else 0)
asyncio.run(main())
