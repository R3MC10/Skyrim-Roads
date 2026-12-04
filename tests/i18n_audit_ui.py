"""Polish translation audit, screen half. Plays with the language set to Polish, opens every screen it can reach through the
test hooks (__ui, __dbg, MENUS, encounters, events, menus, settings, guide, patch notes, fights) and collects English that
is still on screen: visible text, title/placeholder/aria-label, and text drawn on canvas. Then it merges what the static
scan found (node i18n_audit.js, run first if static.json is missing) into tests/out_i18n/untranslated.json, grouped by area.
Usage: node serve.js 8899 &  python3 i18n_audit_ui.py 8899
Exit code is 0 unless the page breaks (this is an audit, not a pass/fail test).
STRICT=1: the real thing a player gets. Serve the built app (node serve.js 8899 ../www, after node scripts/build.mjs) so the
bundle and the campaign (release_build.js) are on, play as a new player (no veteran show-all), and exit 1 on any English."""
import asyncio, sys, os, json, re, subprocess
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8899"
STRICT = os.environ.get("STRICT") == "1"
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
# Polish words without Polish letters ("Co to za ekran?", "Szybki start"): such a line isn't English
PLW = set("co za na nie jest tylko się z w i do od po o że jak ale czy tak już też tu tam ty mi cię twoje twój twoja wszystko porady szybki cichy imiona zostaje nosisz tobie to".split()) - {"to"}
# words that are English and never Polish: two of them in a line with Polish letters is a half-translated line
STRONG = set("""the and you your with from this that are have has will into under minute minutes hour hours waiting journal gold armor armour damage
 health worn unvisited rank perk perks taken needs need level quest quests about near gate closed grown set off for of is in at it be not can
 more all they them their there here what when where who how which was were been being would could should our we us he she his her him its
 than then only also just still every each other some any one two three four five day days night back out up down over again new old best
 better worse first last next fight foe foes attack defend shop sell buy town road travel place places open close show hide take give get
 makes make made keep keeps left right while before after until because without within around through enough nothing something anything""".split())
def strong_en(t):
    words = re.findall(r"[^\W\d_]+'?[^\W\d_]*", t.lower())
    return sum(1 for w in words if w in STRONG and w not in PLW)
def english(t):
    t = t.strip()
    if len(t) < 3 or not re.search(r"[A-Za-z]{2}", t): return False
    if PLCH.search(t): return STRICT and strong_en(t) >= 2   # half-translated: Polish with English bits in it
    words = re.findall(r"[^\W\d_]+'?[^\W\d_]*", t.lower())
    if any(w in PLW for w in words): return False
    return any(w in EN for w in words) or (STRICT and strong_en(t) >= 2)

COLLECT = r"""() => {
  const out = [];
  const vis = (e) => { if (!e) return false; const s = getComputedStyle(e); if (s.display === "none" || s.visibility === "hidden" || +s.opacity === 0) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const PLD = (typeof I18N !== "undefined" && I18N.PL) || {};
  let n; while ((n = w.nextNode())) { const t = n.nodeValue.trim(); const p = n.parentElement; if (t.length > 1 && p && !p.closest("script,style,#nm,input,textarea") && vis(p)) out.push([typeof PLD[t] === "string" && PLD[t] !== t && /[A-Za-z]{3}/.test(t) ? "known" : "text", t, (p.id || p.className || p.tagName).toString().slice(0, 40)]); }
  for (const e of document.querySelectorAll("[title],[placeholder],[aria-label]")) for (const a of ["title", "placeholder", "aria-label"]) { const v = e.getAttribute(a); if (v && v.trim().length > 1) out.push(["attr:" + a, v.trim(), (e.id || e.className || e.tagName).toString().slice(0, 40)]); }
  for (const t of (window.__cvSeen || [])) out.push(["canvas", t, "canvas"]);
  for (const t of (window.__txSeen || [])) out.push(["seen", t, "seen"]);
  window.__txSeen = [];
  window.__cvSeen = [];
  return out;
}"""
INIT = r"""
try { localStorage.setItem("rotn_prefs", JSON.stringify(Object.assign(JSON.parse(localStorage.getItem("rotn_prefs") || "{}"), { lang: "pl" }))); } catch (e) {}
window.__cvSeen = [];
window.__txSeen = [];
/* every text the page ever shows, read 400 ms after it appears (once Polish and the new names are on it): toasts, cards
   and log lines that are gone before the next look */
addEventListener("DOMContentLoaded", () => {
  const vis = (e) => { if (!e || !e.isConnected) return false; const st = getComputedStyle(e); if (st.display === "none" || st.visibility === "hidden" || +st.opacity === 0) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const take = (tn) => { const t = tn.nodeValue.trim(); const p = tn.parentElement; if (t.length > 1 && tn.isConnected && p && !p.closest("script,style,#nm,input,textarea") && vis(p) && window.__txSeen.length < 20000) window.__txSeen.push(t); };
  const look = (n) => setTimeout(() => { try { if (!n.isConnected) return; if (n.nodeType === 3) return take(n); const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT); let x; while ((x = w.nextNode())) take(x); } catch (e) {} }, 1200);
  new MutationObserver((ms) => { for (const m of ms) { if (m.type === "characterData") look(m.target); else for (const n of m.addedNodes) if ((n.nodeType === 3 || n.nodeType === 1) && !(n.closest && n.closest("script,style,svg"))) look(n); } })
    .observe(document.body, { childList: true, subtree: true, characterData: true });
});
addEventListener("load", () => {
  const C = CanvasRenderingContext2D.prototype;
  for (const k of ["fillText", "strokeText"]) { const f = C[k]; C[k] = function (t, ...a) { try { const x = typeof I18N !== "undefined" && I18N.canvas ? I18N.canvas(t) : t; if (typeof x === "string" && window.__cvSeen.length < 4000) window.__cvSeen.push(x.trim()); } catch (e) {} return f.call(this, t, ...a); }; }
});
"""

async def main():
    found = {}   # text -> {kind, screens:set}
    cand = {}    # STRICT: every line with two+ Latin words and nothing Polish in it, for a human look (candidates.json)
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
                if STRICT and ((not PLCH.search(t) and re.search(r"[A-Za-z]{3,} [A-Za-z]{2,}", t) and not any(w in PLW for w in re.findall(r"[a-z']+", t.lower()))) or strong_en(t) >= 1): cand.setdefault(t, screen)
                if kind != "known" and not english(t): continue
                e = found.setdefault(t, {"kind": kind, "screens": set(), "where": where})
                e["screens"].add(screen)
        async def step(screen, js):
            try:
                await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
                await pg.evaluate(js); await grab(screen)
            except Exception as e: errs.append(f"{screen}: {str(e)[:140]}")
        await pg.goto(f"http://127.0.0.1:{PORT}/index.html?net=bc&notut&p=i18naudit" + ("&flk&released" if STRICT else "")); await pg.wait_for_timeout(1800)
        if STRICT:
            ok = await pg.evaluate("!!document.querySelector('script[src*=bundle]') && !!(window.ROTN_RELEASE && window.ROTN_RELEASE.live) && typeof CAMPAIGN2!=='undefined' && CAMPAIGN2.on() && typeof I18N!=='undefined' && Object.keys(I18N.PL).length>1000")
            if not ok: print("STRICT: not the bundled release build (serve ../www after node scripts/build.mjs)"); sys.exit(2)
        await grab("title")
        await pg.click(".press"); await pg.wait_for_timeout(300); await grab("title-menu")
        await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(500); await grab("chargen")
        # [pl-sweep] every chargen step, a few races, every origin and calling
        for tb in await pg.evaluate("[...document.querySelectorAll('[data-tab]')].map(e=>e.dataset.tab)"):
            await step("chargen:" + tb, f"document.querySelector('[data-tab=\"{tb}\"]')?.click()")
            for attr in ("origin", "calling", "race"):
                ids = await pg.evaluate(f"[...document.querySelectorAll('[data-{attr}]')].map(e=>e.dataset['{attr}'])")
                for i in ids[:12]:
                    await step(f"chargen:{tb}:{attr}:{i}", f"document.querySelector('[data-{attr}=\"{i}\"]')?.click()")
        await step("chargen:presets", "document.querySelector('[data-tab=race]')?.click()")
        await pg.evaluate("(()=>{document.querySelector('[data-tab=calling]')?.click(); document.querySelector('[data-calling]')?.click(); document.querySelector('[data-tab=origin]')?.click(); document.querySelector('[data-origin]')?.click(); document.querySelector('[data-tab=start]')?.click();})()"); await pg.wait_for_timeout(300)
        await pg.fill("#nm", "Ola"); await pg.evaluate("document.querySelector('#begin').click()"); await pg.wait_for_timeout(2500)
        # the opening a new player really sees (cold open, escape, letter, first steps): read, then press the main button
        for k in range(30 if STRICT else 0):
            await grab(f"opening:{k}")
            more = await pg.evaluate("""(()=>{ const vis=e=>e&&e.offsetParent!==null; const bs=[...document.querySelectorAll('#modal button, .cold button, [id*=intro] button, [class*=intro] button, [class*=cold] button, .btn.pri')].filter(vis);
                const b=bs.find(x=>/pri|next|go|ok/.test(x.className+x.id+(x.dataset.act||'')))||bs[0]; if(!b) return ''; const t=b.textContent.trim().slice(0,30); b.click(); return t; })()""")
            await pg.wait_for_timeout(900)
            if not more: break
        await pg.wait_for_function("window.__dbg && window.__dbg.save()", timeout=20000); await pg.wait_for_timeout(1500)
        # STRICT: play the first quest a little like a player (talk, fight, walk), so road toasts and quest cards show up
        for k in range(40 if STRICT else 0):
            await grab(f"play:{k}")
            await pg.evaluate("""(()=>{ const vis=e=>e&&e.offsetParent!==null&&e.getBoundingClientRect().width>0; const bs=[...document.querySelectorAll('button,.btn,[data-act]')].filter(vis);
               const pick = bs.find(b=>b.id==='qtalk') || bs.find(b=>/^(ev|tba|obt|dact)$/.test(b.dataset.act||'')) || bs.find(b=>/rozumiem|dalej|jasne|ok$|zamknij|weź|walcz|atak/i.test(b.textContent)) || bs.find(b=>/pri/.test(b.className));
               if (pick) pick.click(); document.querySelector('#tbf [data-tba=attack]:not([disabled])')?.click(); document.querySelector('#tbf [data-tba=end]:not([disabled])')?.click(); })()""")
            await pg.wait_for_timeout(1500)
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
        FULL = os.environ.get("FULL") == "1"   # [pl-sweep] FULL=1: every encounter and event, plus a walk through a dungeon
        for i in range(0, n_enc, 1 if FULL else max(1, n_enc // 40)):
            await step(f"encounter:{i}", f"__dbg.openEncounter({i})")
        n_ev = await pg.evaluate("(typeof EVENTS!=='undefined' && (EVENTS.LIST||EVENTS.EVENTS||[]).length) || 30")
        for i in range(0, n_ev if FULL else min(n_ev, 60), 1 if FULL else 2):
            await step(f"event:{i}", f"__dbg.openEvent({i})")
        # [pl-sweep] newer screens: Menu hub, towns' Area pages and their places, follower backpack + errands, Journal tabs,
        # unlock cards, belongings card, bug report, treasure chest, a fight (intents, plates, log), level-up toast, world tab
        await step("hub", "MENUHUB.open()")
        await step("hub:search", "(()=>{const i=document.querySelector('#mhub input'); if(i){i.value='kowal'; i.dispatchEvent(new Event('input',{bubbles:true}));}})()")
        await pg.evaluate("MENUHUB.close()")
        for town in ["Whiterun", "Riften", "Solitude", "Windhelm", "Markarth", "Riverwood", "Falkreath", "Dawnstar", "Winterhold", "Morthal"]:
            await step("town:" + town, f"(()=>{{const S=__dbg.save(); S.location='{town}'; [S.x,S.y]=WORLD.places['{town}']; S.discovered.push('{town}'); S.trip=null; __ui.go('town');}})()")
            secs = await pg.evaluate("[...document.querySelectorAll('#side [data-act=shop]')].map(e=>e.dataset.id).slice(0,16)")
            for sc in secs:
                await step(f"town:{town}:{sc}", f"(()=>{{__ui.go('town'); document.querySelector('#side [data-act=shop][data-id=\"{sc}\"]')?.click();}})()")
        await step("follower", "(()=>{const S=__dbg.save(); S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; S.follower={id:'lydia',hp:999,ts:G.now()}; try{FOL2.st(S)}catch(e){} G.give(S,'potion_health',4); G.give(S,'steel_sword',2); try{FERRAND.check(S)}catch(e){} __ui.go('follower');})()")
        for b in await pg.evaluate("[...document.querySelectorAll('#side [data-act]')].map(e=>e.dataset.act).filter((v,i,a)=>/^fe|bag|err/.test(v)&&a.indexOf(v)===i).slice(0,12)"):
            await step("follower:" + b, f"document.querySelector('#side [data-act=\"{b}\"]')?.click()")
        await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
        for jt in ["active", "misc", "done", "main", "side", "lessons"]:
            await step("journal:" + jt, f"(()=>{{__ui.go('quests'); const b=document.createElement('button'); b.dataset.act='jtab'; b.dataset.id='{jt}'; b.hidden=true; document.querySelector('#side')?.appendChild(b); b.click();}})()")
        for f in ["town", "skills", "magic", "social"]:
            await step("unlock:" + f, f"(()=>{{const S=__dbg.save(); try{{ if(S.flk) delete (S.flk.open||{{}})['{f}']; FEATLOCK.unlock(S,'{f}','test'); }}catch(e){{}} }})()")
        await step("belongings", "(()=>{const S=__dbg.save(); try{ if(typeof CGORIGIN!=='undefined'){ S.startKit=S.startKit||{items:[{item:'iron_sword',qty:1},{item:'potion_health',qty:2}],gold:50}; CGORIGIN.giveKit(S); } }catch(e){} })()")
        await step("bugreport", "(()=>{ try{ BUGREPORT.open() }catch(e){ try{ BUGBTN.openReport() }catch(e2){} } })()")
        await pg.evaluate("(()=>{ try{ BUGREPORT.close() }catch(e){} })()")
        await step("treasure", "(()=>{ const S=__dbg.save(); G.give(S,'map_tm1'); try{ const m=document.createElement('div'); m.id='modal'; m.innerHTML=TREASUREX.chestHTML ? TREASUREX.chestHTML(S,'tm1') : ''; document.body.appendChild(m);}catch(e){} })()")
        await step("treasure:prompt", "(()=>{ const S=__dbg.save(); try{ const m=document.createElement('div'); m.id='modal'; m.innerHTML=TREASUREX.promptHTML ? TREASUREX.promptHTML(S,'tm1') : ''; document.body.appendChild(m);}catch(e){} })()")
        await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
        if FULL:
            await step("dungeon", "(()=>{ const S=__dbg.save(); S.trip=null; S.location='Riverwood'; [S.x,S.y]=WORLD.places.Riverwood; DUNGEONS.enter(S); __ui.go('map'); })()")
            for k in range(8):
                await step(f"dungeon:room{k}", "(()=>{ document.querySelectorAll('#modal').forEach(m=>m.remove()); const b=document.createElement('button'); b.dataset.act='droom'; b.dataset.c='0'; (document.querySelector('#dun')||document.querySelector('#side'))?.appendChild(b); b.click(); })()")
                acts = await pg.evaluate("[...document.querySelectorAll('#dun [data-act=dact]')].map(e=>e.dataset.c)")
                if acts: await step(f"dungeon:act{k}", f"document.querySelector('#dun [data-act=dact][data-c=\"{acts[-1]}\"]')?.click()")
                await pg.evaluate("document.querySelectorAll('#dgame,#tbf,.mcg').forEach(e=>e.remove())")
            await pg.evaluate("(()=>{ const S=__dbg.save(); S.dungeon=null; document.querySelectorAll('#dun,#modal').forEach(e=>e.remove()); })()")
        await step("world", "__ui.go('world')")
        await step("hero", "__ui.go('hero')")
        # a fight: event card, fight screen, a few turns
        await step("fight:event", """(()=>{ const S=__dbg.save(); G.setHealth(S,G.maxHealth(S)); S.dungeon=null; S.trip=null; S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; S.location=null;
              G.give(S,'iron_sword'); G.startTrip(S,'Riverwood',WORLD.places.Riverwood.slice(0,2)); const d=ENC.byId.banditToll; S.trip.status='event'; S.trip.event={id:d.id,title:d.title,enc:true,...d.make(S,ENC.ctx(S))}; __dbg.openEvent(); })()""")
        await pg.evaluate("document.querySelector('#modal [data-act=ev][data-c=fight]')?.click()"); await pg.wait_for_timeout(2500)
        await grab("fight")
        for k in range(4):
            await step(f"fight:turn{k}", "(()=>{ document.querySelectorAll('[data-obt=ok]').forEach(b=>b.click()); document.querySelector('#tbf [data-tba=attack]:not([disabled])')?.click(); })()")
            await pg.wait_for_timeout(900)
            await step(f"fight:t{k}", "(()=>{ const e=document.querySelector('.tbtime:not(.hit)'); if(e){ e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); e.click(); } document.querySelector('#tbf [data-tba=end]:not([disabled])')?.click(); })()")
            await pg.wait_for_timeout(1200)
        await step("fight:magic", "document.querySelector('#tbf [data-tbm=magic]')?.click()")
        await step("fight:items", "(()=>{ document.querySelector('#tbf .tbact.back')?.click(); document.querySelector('#tbf [data-tbm=items]')?.click(); })()")
        await pg.evaluate("(()=>{ try{ TB.session && (TB.session.done=true); }catch(e){} document.querySelectorAll('#tbf,#modal').forEach(m=>m.remove()); const S=__dbg.save(); S.trip=null; })()")
        # messages and toasts the code shows often
        for t in ["You hit hard. One-Handed increased to 26", "You found 30 gold.", "Not enough gold.", "Heavy Armor increased to 31", "You gather Blue Mountain Flower ×2 (Green Thumb)."]:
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
    json.dump(sorted(found), open(os.path.join(OUT, "screen_english.json"), "w"), ensure_ascii=False, indent=1)
    if STRICT:
        json.dump(cand, open(os.path.join(OUT, "candidates.json"), "w"), ensure_ascii=False, indent=1)
        print("English on screen:", len(found))
        for t in sorted(found)[:60]: print("  ", repr(t[:100]), sorted(found[t]["screens"])[:2])
        if found: sys.exit(1)
asyncio.run(main())
