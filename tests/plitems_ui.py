"""Polish items, descriptions and tooltips on screen (phone, 360x640). Plays in Polish with the new campaign on, makes a hero,
gives her a full pack (weapons and armour, some forge-improved, enchanted gear, potions, ingredients, food, books, tomes,
scrolls, trinkets) and at levels 5, 20 and 40 opens every menu screen, the shops of two towns (smith, alchemist, general
store, court wizard), and holds a finger on things that have a tooltip (inventory rows, perks, spells, skills). Collects
every visible line, title and tooltip, and flags English left in it.
Usage: node serve.js 8901 &  python3 plitems_ui.py 8901        (exit 1 when English is found)"""
import asyncio, sys, os, re, json
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8901"
DUMP = os.environ.get("DUMP")   # a file to write every flagged line to (not committed)
LEVELS = [int(x) for x in os.environ.get("LEVELS", "5,20,40").split(",")]
MAPS = {"places", "world", "map", "town"}   # canvas screens: no finger-holding tour there

PLCH = re.compile(r"[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]")
# English words that are never Polish: two in a line = English (or half-English) on screen
STRONG = set("""the and you your with from this that are have has will into under minute minutes hour hours waiting gold armor armour damage
 health worn rank perk perks taken needs need level quest quests about near closed for of is in at it be not can more all they them their
 there here what when where who how which was were been would could should our we us he she his her him its than then only also just still
 every each other some any one two three four five day days night back out up down over again new old best better worse first last next
 fight foe foes attack defend shop sell buy town road travel open close show hide take give get makes make keep keeps left right while
 before after until because without within around through enough nothing something anything sword shield bow dagger axe mace helmet boots
 gauntlets bracers potion poison scroll book ring necklace amulet iron steel leather hide elven glass ebony daedric stew soup roast salts
 spell spells skill skills weapon weapons heal heals healing magicka stamina carry weight value hits turns turn""".split())
PLW = set("co za na nie jest tylko się z w i do od po o że jak ale czy tak już też tu tam ty mi cię to a lub amulet".split())
def english(t):
    t = t.strip()
    if len(t) < 3 or not re.search(r"[A-Za-z]{2}", t): return False
    words = re.findall(r"[^\W\d_]+'?[^\W\d_]*", t.lower())
    n = sum(1 for w in words if w in STRONG and w not in PLW)
    if PLCH.search(t): return n >= 2   # Polish with English bits in it
    return n >= 1 and not any(w in PLW for w in words)

INIT = r"""
try { localStorage.setItem("rotn_prefs", JSON.stringify(Object.assign(JSON.parse(localStorage.getItem("rotn_prefs") || "{}"), { lang: "pl" }))); localStorage.setItem("rotn_nc2", "1"); } catch (e) {}
"""
COLLECT = r"""(sel) => {
  const out = [], root = sel ? document.querySelector(sel) : document.body; if (!root) return out;
  const vis = (e) => { if (!e) return false; const s = getComputedStyle(e); if (s.display === "none" || s.visibility === "hidden" || +s.opacity === 0) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { const t = n.nodeValue.trim(); const p = n.parentElement; if (t.length > 1 && p && !p.closest("script,style,input,textarea,[data-norename]") && vis(p)) out.push(t); }
  for (const e of root.querySelectorAll("[title],[aria-label]")) for (const a of ["title", "aria-label"]) { const v = e.getAttribute(a); if (v && v.trim().length > 1 && vis(e)) out.push(v.trim()); }
  return out;
}"""
# hold a finger on up to N things with a tooltip on the screen, read the tooltip box each time
TIPS = r"""async (n) => {
  const out = [], seen = new Set();
  const els = [...document.querySelectorAll("[data-tip],[data-tip-k],[data-id],[data-perk],[data-spell],[data-sk],[data-skill],.item,.row")].filter((e) => e.offsetParent !== null).slice(0, 400);
  for (const el of els) {
    if (out.length >= n) break;
    let h = null; try { h = TIP.find(el); } catch (e) { continue; }
    if (!h) continue; const key = h.k || h.t; if (!key || seen.has(key)) continue; seen.add(key);
    try { TIP.show(h); } catch (e) { continue; }
    await new Promise((r) => setTimeout(r, 260));
    const box = document.querySelector("#tip"); if (box) { const w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT); let x; while ((x = w.nextNode())) { const t = x.nodeValue.trim(); if (t.length > 1) out.push([key, t]); } }
    try { TIP.hide(); } catch (e) {}
  }
  return out;
}"""
FILL = r"""(lvl) => {
  const S = __dbg.save(); S.level = lvl; S.gold = 50000; S.sex = "f";
  for (const k of Object.keys(S.skills || {})) S.skills[k].lvl = Math.min(100, 10 + lvl * 2);
  S.inv = (S.inv || []).filter((r) => !r.plx);   // the last level's pack goes first: one pack at a time
  const ids = Object.keys(D.ITEMS), cat = {};
  const kind = (it) => it.slot === "weapon" ? "w" : (G.ARMOR_SLOTS || []).includes(it.slot) ? "a" : it.slot || it.type || "misc";
  for (const id of ids) { const it = D.ITEMS[id]; if (!it || !it.name) continue; const k = kind(it); (cat[k] ||= []).push(id); }
  let n = 0; const give = (id, extra) => { try { G.give(S, id, 1); const r = S.inv[S.inv.length - 1]; if (r && r.item === id) Object.assign(r, { plx: 1 }, extra || {}); n++; } catch (e) {} };
  const step = lvl >= 40 ? 1 : lvl >= 20 ? 2 : 4;
  for (const [k, list] of Object.entries(cat)) list.filter((_, i) => i % step === 0).slice(0, 30).forEach((id, i) => give(id, (k === "w" || k === "a") && i % 3 === 0 ? { tq: 1 + (i % 5) } : null));
  for (const e of Object.keys(ENCH.WEAPON).slice(0, 12)) give(`ench|iron_sword|${e}|10|500`);
  for (const e of Object.keys(ENCH.ARMOR).slice(0, 12)) give(`ench|iron_helmet|${e}|10|0`);
  S.spells = Object.keys(D.SPELLS).filter((k, i) => i % step === 0);
  return n;
}"""

async def main():
    found = {}   # text -> set(screens)
    seen_n = 0
    errs = []
    async with async_playwright() as p:
        exe = os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)
        b = await (p.chromium.launch(executable_path=exe, args=["--no-sandbox"]) if exe else p.chromium.launch(args=["--no-sandbox"]))
        for lvl in LEVELS:   # a fresh page for each level (a huge pack runs this test box short of memory)
            ctx = await b.new_context(viewport={"width": 360, "height": 640}, device_scale_factor=1, has_touch=True, locale="pl-PL")
            await ctx.add_init_script(INIT)
            pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:160]))

            async def grab(screen):
                nonlocal seen_n
                await pg.wait_for_timeout(450)
                try: lines = await pg.evaluate(COLLECT, None)
                except Exception as e: errs.append(f"{screen}: {e}"[:160]); return
                for t in lines:
                    seen_n += 1
                    if english(t): found.setdefault(t, set()).add(screen)

            async def tips(screen, n=40):
                nonlocal seen_n
                try: got = await pg.evaluate(TIPS, n)
                except Exception as e: errs.append(f"tips {screen}: {e}"[:160]); return
                for key, t in got:
                    seen_n += 1
                    if english(t): found.setdefault(t, set()).add(f"{screen} tip {key}"[:80])

            async def step(name, js, tip=0):
                try:
                    await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
                    await pg.evaluate(js)
                except Exception as e: errs.append(f"{name}: {e}"[:160]); return
                await grab(name)
                if tip: await tips(name, tip)
                if DUMP: json.dump({t: sorted(v) for t, v in found.items()}, open(DUMP, "w"), ensure_ascii=False, indent=1)

            try:
                await pg.goto(f"http://127.0.0.1:{PORT}/index.html?released&nosamples&net=bc&notut&p=plitems{lvl}"); await pg.wait_for_timeout(2500)
                await pg.click(".press"); await pg.wait_for_timeout(400)
                await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(800)
                await pg.evaluate("(()=>{document.querySelector('[data-tab=calling]')?.click(); document.querySelector('[data-calling]')?.click(); document.querySelector('[data-tab=origin]')?.click(); document.querySelector('[data-origin]')?.click(); document.querySelector('[data-tab=start]')?.click();})()"); await pg.wait_for_timeout(300)
                await pg.fill("#nm", "Ola"); await pg.evaluate("document.querySelector('#begin').click()"); await pg.wait_for_timeout(3000)
                for k in range(30):   # through the opening scenes
                    more = await pg.evaluate("""(()=>{ const vis=e=>e&&e.offsetParent!==null; const bs=[...document.querySelectorAll('#modal button, .cold button, [id*=intro] button, [class*=intro] button, [class*=cold] button, .btn.pri')].filter(vis);
                        const b=bs.find(x=>/pri|next|go|ok|skip/.test(x.className+x.id+(x.dataset.act||'')))||bs[0]; if(!b) return ''; b.click(); return 'x'; })()""")
                    await pg.wait_for_timeout(700)
                    if not more: break
                await pg.wait_for_function("window.__dbg && window.__dbg.save()", timeout=30000); await pg.wait_for_timeout(1500)
                await pg.evaluate("(()=>{ try{ FEATLOCK.setShowAll && FEATLOCK.setShowAll(true) }catch(e){} })()")
                screens = await pg.evaluate("MENUS.GROUPS.flatMap(g=>g[3].map(s=>s[0]))")
                n = await pg.evaluate(FILL, lvl)
            except Exception as e:
                errs.append(f"start L{lvl}: {e}"[:160]); await ctx.close(); continue
            print(f"level {lvl}: {n} things in the pack", flush=True)
            for s in screens:
                await step(f"L{lvl}:{s}", f"__ui.go({json.dumps(s)})", tip=0 if s in MAPS else 30 if lvl == 40 or s in ("inv", "items", "magic", "perks", "skills") else 8)
                try: await pg.evaluate("__ui.closeMenu()")
                except Exception: pass
            for town in ("Whiterun", "Winterhold"):
                await step(f"L{lvl}:town:{town}", f"(()=>{{const S=__dbg.save(); S.trip=null; S.location='{town}'; [S.x,S.y]=WORLD.places['{town}']; S.discovered.push('{town}'); __ui.go('town');}})()")
                try: secs = await pg.evaluate("[...document.querySelectorAll('#side [data-act=shop]')].map(e=>e.dataset.id).slice(0,14)")
                except Exception as e: errs.append(f"town {town}: {e}"[:160]); continue
                for sc in secs:
                    await step(f"L{lvl}:town:{town}:{sc}", f"(()=>{{__ui.go('town'); document.querySelector('#side [data-act=shop][data-id=\"{sc}\"]')?.click();}})()", tip=25)
            await ctx.close()
        await b.close()
    print(f"plitems screen pass: {seen_n} lines read, {len(found)} English")
    for t in sorted(found)[:80]: print("  ", repr(t[:140]), sorted(found[t])[:2])
    if errs: print("page errors:", len(errs), errs[:5])
    crashed = any("crashed" in e for e in errs)
    sys.exit(1 if found else 2 if crashed else 0)
asyncio.run(main())
