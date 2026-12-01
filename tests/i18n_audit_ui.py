"""Polish translation audit, screen half. Plays with the language set to Polish, opens every screen it can reach through the
test hooks (__ui, __dbg, MENUS, encounters, events, menus, settings, guide, patch notes, fights) and collects English that
is still on screen: visible text, title/placeholder/aria-label, and text drawn on canvas. Then it merges what the static
scan found (node i18n_audit.js, run first if static.json is missing) into tests/out_i18n/untranslated.json, grouped by area.
Usage: node serve.js 8899 &  python3 i18n_audit_ui.py 8899
Exit code is 0 unless the page breaks (this is an audit, not a pass/fail test)."""
import asyncio, sys, os, json, re, subprocess
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8899"
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out_i18n")
os.makedirs(OUT, exist_ok=True)
SHOTS = os.path.join(OUT, "shots")
os.makedirs(SHOTS, exist_ok=True)

# English hints: a common English word, no Polish letters
EN = set("the and you your of to is in with for on at from this that it are be has have not can will more all get take open close "
         "back here there what when where who how one two three day days gold level health stamina magicka attack defend quest quests "
         "travel road town fight foe foes item items spell spells skill skills perk perks show hide new old next done start stop".split())
PLCH = re.compile(r"[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]")
def english(t):
    t = t.strip()
    if len(t) < 3 or not re.search(r"[A-Za-z]{2}", t) or PLCH.search(t): return False
    words = re.findall(r"[A-Za-z']+", t.lower())
    return any(w in EN for w in words)

COLLECT = r"""() => {
  const out = [];
  const vis = (e) => { if (!e) return false; const s = getComputedStyle(e); if (s.display === "none" || s.visibility === "hidden" || +s.opacity === 0) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n; while ((n = w.nextNode())) { const t = n.nodeValue.trim(); const p = n.parentElement; if (t.length > 1 && p && !p.closest("script,style") && vis(p)) out.push(["text", t, (p.id || p.className || p.tagName).toString().slice(0, 40)]); }
  for (const e of document.querySelectorAll("[title],[placeholder],[aria-label]")) for (const a of ["title", "placeholder", "aria-label"]) { const v = e.getAttribute(a); if (v && v.trim().length > 1) out.push(["attr:" + a, v.trim(), (e.id || e.className || e.tagName).toString().slice(0, 40)]); }
  for (const t of (window.__cvSeen || [])) out.push(["canvas", t, "canvas"]);
  window.__cvSeen = [];
  return out;
}"""
INIT = r"""
try { localStorage.setItem("rotn_prefs", JSON.stringify(Object.assign(JSON.parse(localStorage.getItem("rotn_prefs") || "{}"), { lang: "pl" }))); } catch (e) {}
window.__cvSeen = [];
addEventListener("load", () => {
  const C = CanvasRenderingContext2D.prototype;
  for (const k of ["fillText", "strokeText"]) { const f = C[k]; C[k] = function (t, ...a) { try { const x = typeof I18N !== "undefined" && I18N.canvas ? I18N.canvas(t) : t; if (typeof x === "string" && window.__cvSeen.length < 4000) window.__cvSeen.push(x.trim()); } catch (e) {} return f.call(this, t, ...a); }; }
});
"""

async def main():
    found = {}   # text -> {kind, screens:set}
    errs = []
    async with async_playwright() as p:
        exe = os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)
        b = await (p.chromium.launch(executable_path=exe, args=["--no-sandbox"]) if exe else p.chromium.launch(args=["--no-sandbox"]))
        ctx = await b.new_context(viewport={"width": 412, "height": 915}, device_scale_factor=1, has_touch=True, locale="pl-PL")
        await ctx.add_init_script(INIT)
        pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
        async def grab(screen):
            await pg.wait_for_timeout(350)
            try: items = await pg.evaluate(COLLECT)
            except Exception as e: errs.append(f"{screen}: {e}"[:160]); return
            for kind, t, where in items:
                if not english(t): continue
                e = found.setdefault(t, {"kind": kind, "screens": set(), "where": where})
                e["screens"].add(screen)
        async def step(screen, js):
            try:
                await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
                await pg.evaluate(js); await grab(screen)
            except Exception as e: errs.append(f"{screen}: {str(e)[:140]}")
        await pg.goto(f"http://127.0.0.1:{PORT}/index.html?net=bc&notut&p=i18naudit"); await pg.wait_for_timeout(1800)
        await grab("title")
        await pg.click(".press"); await pg.wait_for_timeout(300); await grab("title-menu")
        await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(500); await grab("chargen")
        await pg.fill("#nm", "Ola"); await pg.click("#begin"); await pg.wait_for_timeout(2500)
        await grab("start")
        await pg.evaluate("""()=>{const S=__dbg.save(); S.sex='f'; S.gold=900; S.level=12; S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; S.discovered.push('Whiterun','Riverwood','Solitude');
          for (const id of ['iron_sword','steel_sword','potion_health','tome_firebolt','iron_armor','hide_boots']) { try { G.give(S,id,2) } catch(e){} } }""")
        # every screen of every bottom tab
        screens = await pg.evaluate("MENUS.GROUPS.flatMap(g=>g[3].map(s=>s[0]))")
        for s in screens:
            await step("screen:" + s, f"__ui.go({json.dumps(s)})")
            if s in ("@items", "@magic"):
                cats = await pg.evaluate("[...document.querySelectorAll('#sky .sky-cat')].map(e=>e.dataset.id)")
                for cat in cats[:14]:
                    await step(f"screen:{s}/{cat}", f"document.querySelector('#sky .sky-cat[data-id=\"{cat}\"]')?.click()")
                await pg.evaluate("__ui.closeMenu()")
        await pg.screenshot(path=os.path.join(SHOTS, "last_screen.png"))
        # modals: settings, guide, patch notes, upcoming
        for name, js in [("settings", "__ui.settings()"), ("guide", "__ui.guide()"), ("patchnotes", "__ui.notes()")]:
            await step("modal:" + name, js)
        # road encounters and events (first ones of each list)
        n_enc = await pg.evaluate("(D.ENCOUNTERS||[]).length")
        for i in range(0, n_enc, max(1, n_enc // 40)):
            await step(f"encounter:{i}", f"__dbg.openEncounter({i})")
        n_ev = await pg.evaluate("(typeof EVENTS!=='undefined' && (EVENTS.LIST||EVENTS.EVENTS||[]).length) || 30")
        for i in range(0, min(n_ev, 60), 2):
            await step(f"event:{i}", f"__dbg.openEvent({i})")
        # messages and toasts the code shows often
        for t in ["You hit hard. One-Handed increased to 26", "You found 30 gold.", "Not enough gold."]:
            await step("toast", f"__dbg.toast({json.dumps(t)})")
        await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
        await step("map", "__ui.go('map')")
        await pg.screenshot(path=os.path.join(SHOTS, "map.png"))
        await b.close()
    # merge with the static scan
    st_path = os.path.join(OUT, "static.json")
    if not os.path.exists(st_path): subprocess.run(["node", os.path.join(HERE, "i18n_audit.js")], check=False)
    st = json.load(open(st_path)) if os.path.exists(st_path) else {"areas": {}}
    # screen text → area by the static hit with the same text (else by screen name)
    where_area = {}
    for area, A in st["areas"].items():
        for e in A["items"]: where_area.setdefault(e["text"], area)
    SCREEN_AREA = [("encounter", "npc_dialogue_encounters"), ("event", "npc_dialogue_encounters"), ("@magic", "magic_perks_skills"), ("stars", "magic_perks_skills"), ("perks", "magic_perks_skills"),
                   ("@items", "items"), ("log", "quests_story"), ("library", "books_lore"), ("map", "places_map"), ("places", "places_map"), ("town", "places_map"), ("world", "places_map"),
                   ("social", "party_social"), ("guide", "tips_help_patchnotes"), ("patchnotes", "tips_help_patchnotes"), ("ach", "party_social")]
    runtime = {}
    for t, e in found.items():
        scr = sorted(e["screens"])
        area = where_area.get(t) or next((a for k, a in SCREEN_AREA if any(k in s for s in scr)), "ui")
        runtime.setdefault(area, []).append({"text": t, "kind": e["kind"], "screens": scr[:6], "where": e["where"]})
    res = {"when": st.get("when"), "how": "static = string literals and data tables the translator has no Polish for (node i18n_audit.js); runtime = English seen on screen with Polish on (i18n_audit_ui.py)",
           "totals": {}, "areas": {}, "pageErrors": errs[:30], "static": {k: st.get(k) for k in ("filesScanned", "literalsChecked", "dataChecked")}}
    for area in sorted(set(st["areas"]) | set(runtime)):
        s_items = st["areas"].get(area, {"count": 0, "files": {}, "items": []})
        r_items = sorted(runtime.get(area, []), key=lambda x: x["text"])
        res["areas"][area] = {"static": s_items["count"], "runtime": len(r_items), "files": s_items["files"], "items": s_items["items"], "screen": r_items}
        res["totals"][area] = {"static": s_items["count"], "runtime": len(r_items)}
    json.dump(res, open(os.path.join(OUT, "untranslated.json"), "w"), ensure_ascii=False, indent=1)
    print("area".ljust(26), "static".rjust(7), "screen".rjust(7))
    for a, v in sorted(res["totals"].items(), key=lambda x: -x[1]["static"] - x[1]["runtime"]):
        print(a.ljust(26), str(v["static"]).rjust(7), str(v["runtime"]).rjust(7))
    print("page errors:", len(errs), errs[:5])
    print("wrote", os.path.join(OUT, "untranslated.json"))
asyncio.run(main())
