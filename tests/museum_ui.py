"""The gear mod on a 360x640 phone, released build: the Hall of Finds (museum.js) in the city (Area -> Hall of Finds):
   wing chips with x/y, a collection bar, rows with Donate / Take back, a donation that leaves the pack and shows
   "On display", a full wing paying its reward, a party mate shown on a slot, nothing sticking out sideways; then the
   Items menu with the new gear (Gear of the North lines in the details) and the forge's new groups.
   usage: python3 museum_ui.py [port]   (shots in $SHOTS/, or the temp folder's out_museum/)"""
import asyncio, os, sys, tempfile
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8975"
CHROME = os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)
OUT = os.environ.get("SHOTS") or os.path.join(tempfile.gettempdir(), "out_museum"); os.makedirs(OUT, exist_ok=True)
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m)
    if not c: fails.append(m)

OVER = """()=>{const scroller=(e)=>{for(let a=e.parentElement;a;a=a.parentElement){const o=getComputedStyle(a).overflowX; if(o==='auto'||o==='scroll'||o==='hidden') return true;} return false;};
  const r=[...document.querySelectorAll('#side *, #sky *')].filter(e=>{const q=e.getBoundingClientRect(); return q.width>0 && q.height>0 && (q.right>innerWidth+1||q.left<-1) && getComputedStyle(e).position!=='fixed' && !scroller(e)}); return r.slice(0,4).map(e=>e.tagName+'.'+String(e.className).slice(0,40))}"""

CLEAR = """()=>{let n=0; for (const sel of ['[data-sc=skip]','.mh-hint .btn:not(.pri)','.mh-hint .btn']) for (const b of document.querySelectorAll(sel)) { try { b.click(); n++; } catch(e){} }
  document.querySelectorAll('#modal').forEach(m=>m.remove()); return n}"""

async def clear(pg):
    for _ in range(8):
        n = await pg.evaluate(CLEAR)
        await pg.wait_for_timeout(500)
        if not n and not await pg.query_selector("[data-sc=skip]"): break

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({"executable_path": CHROME} if CHROME else {}), args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width": 360, "height": 640}, has_touch=True)
        await ctx.add_init_script("try{const p=JSON.parse(localStorage.getItem('rotn_prefs')||'{}');p.lang='en';p.locIntro='off';localStorage.setItem('rotn_prefs',JSON.stringify(p));}catch(e){}")
        pg = await ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        await pg.goto(f"http://localhost:{PORT}/index.html?notut&released&net=bc&p=museum"); await pg.wait_for_timeout(2500)
        await pg.click(".press"); await pg.wait_for_timeout(500); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(800)
        for _ in range(15):
            if await pg.evaluate("!!(window.__dbg && window.__dbg.save())"): break
            try:
                if await pg.query_selector("#nm"): await pg.fill("#nm", "Curator")
                bt = await pg.query_selector("#begin")
                if bt: await bt.click(timeout=1500)
            except Exception: pass
            await pg.wait_for_timeout(600)
        ok(await pg.evaluate("CAMPAIGN2.on()"), "released build: the new campaign is on")
        ok(await pg.evaluate("typeof GEARMOD!=='undefined' && GEARMOD.count()>=200 && typeof MUSEUM!=='undefined'"), "the gear mod is loaded (200+ pieces)")
        # a level 30 hero in the city with a few finds
        setup = await pg.evaluate("""()=>{const S=window.__dbg.save(); S.trip=null; S.dungeon=null; S.encounter=null; S.level=30; S.gold=100;
          S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; if(!S.discovered.includes('Whiterun')) S.discovered.push('Whiterun');
          const W=MUSEUM.wings(); for (const id of W[0].slots.slice(0,3)) G.give(S,id,1);
          for (const id of W[2].slots) G.give(S,id,1);
          for (const id of ['mg_copperclad_chest','mg_barrowborn_sword','mg_starwrought_head','mgu_shepherds_coat']) G.give(S,id,1);
          document.querySelectorAll('#modal').forEach(m=>m.remove()); window.__ui.refresh&&window.__ui.refresh(); return W.map(w=>w.id+':'+w.slots.length).join(' ');}""")
        ok("blades" in setup, f"set-up done ({setup})")
        # story popups and quest cards keep queuing on a new hero: keep them out of the way for this screen test
        await pg.evaluate("document.head.insertAdjacentHTML('beforeend','<style>#modal[data-nq],#tkadd,.mh-hint{display:none!important}</style>')")
        await pg.evaluate("window.__ui.jump({tab:'town', shop:'museum'})"); await pg.wait_for_timeout(800)
        await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
        side = await pg.evaluate("document.querySelector('#side')?.innerText||''")
        ok("weapons of renown" in side.lower() and "collection" in side.lower(), "the Hall of Finds opens with its wings " + repr(side[:120]))
        ok(await pg.evaluate("document.querySelectorAll('#side .mus-wings .chip').length") == 6, "six wing chips")
        ok(await pg.evaluate("!!document.querySelector('#side .mus-art')"), "the hall picture shows (painting or stand-in)")
        await clear(pg); await pg.screenshot(path=f"{OUT}/museum_hall.png")
        ok(await pg.evaluate(OVER) == [], f"nothing sticks out sideways {await pg.evaluate(OVER)}")
        # donate the first find
        first = await pg.evaluate("MUSEUM.wings()[0].slots[0]")
        btn = pg.locator(f"#side [data-act=museum][data-op=give][data-id='{first}']")
        ok(await btn.count() == 1, "a Donate button for a piece in the pack")
        if await btn.count():
            await pg.evaluate(f"document.querySelectorAll('#modal').forEach(m=>m.remove()); document.querySelector(\"#side [data-act=museum][data-op=give][data-id='{first}']\").click()"); await pg.wait_for_timeout(600)
            st = await pg.evaluate(f"(()=>{{const S=__dbg.save(); return {{shown: MUSEUM.shown(S,'{first}'), inPack: S.inv.some(r=>r.item==='{first}')}}}})()")
            ok(st["shown"] and not st["inPack"], f"donated: on display and out of the pack ({st})")
            row = await pg.evaluate(f"(()=>{{const b=document.querySelector(\"#side [data-op=back][data-id='{first}']\"); return b ? b.closest('.item').innerText : ''}})()")
            ok("on display" in row.lower(), "its row says On display and offers Take back " + repr(row[:80]))
            await clear(pg); await pg.evaluate("document.querySelector('#side .mus-list')?.scrollIntoView({block:'start'})"); await pg.screenshot(path=f"{OUT}/museum_donated.png")
        # the Jewels wing: fill it for its reward
        await pg.evaluate("document.querySelector(\"#side [data-act=museum][data-op=wing][data-id=jewels]\").click()"); await pg.wait_for_timeout(500)
        ok("jewels" in (await pg.evaluate("document.querySelector('#side .mus-h')?.innerText||''")).lower(), "the Jewels chip switches the wing")
        g0 = await pg.evaluate("__dbg.save().gold")
        for _ in range(12):
            done = await pg.evaluate("(()=>{document.querySelectorAll('#modal').forEach(m=>m.remove()); const b=document.querySelector('#side [data-act=museum][data-op=give]:not([disabled])'); if(!b) return true; b.click(); return false})()")
            if done: break
            await pg.wait_for_timeout(350)
        res = await pg.evaluate("(()=>{const S=__dbg.save(); return {gold:S.gold, titles:S.titles||[], w:S.museum.w}})()")
        ok(res["gold"] >= g0 + 600 and "Jewel-Warden" in res["titles"] and "jewels" in res["w"], f"a full wing pays gold and a title ({res['gold']-g0} gold, {res['titles']})")
        ok("wing complete" in (await pg.evaluate("document.querySelector('#side')?.innerText||''")).lower(), "the wing says it's complete")
        await clear(pg); await pg.screenshot(path=f"{OUT}/museum_wing_full.png")
        # a party mate's piece shows on its slot
        shown = await pg.evaluate("""(()=>{const W=MUSEUM.wings(), id=W.find(w=>w.id==='jewels').slots[0], bits=MUSEUM.cardBits({museum:{d:{[id]:1}}}).mus;
          const h=MUSEUM.townHTML(__dbg.save(), {party:{members:[{id:'mate'}]}, others:[{id:'mate', name:'Kacper', mus:bits}]}); return h.body.includes('Also shown by: Kacper')})()""")
        ok(shown, "a party member's donation shows on the slot")
        ok(await pg.evaluate(OVER) == [], f"after donating, still nothing sticks out {await pg.evaluate(OVER)}")
        # Polish: the screen in Polish words
        pl = await pg.evaluate("(()=>{const h=MUSEUM.townHTML(__dbg.save(),{}); return [I18N.PL['Hall of Finds'], I18N.PL['Weapons of Renown'], I18N.PL['Donate']].join('|')})()")
        ok(pl.count("|") == 2 and "Sala Znalezisk" in pl, "Polish words exist for the hall " + pl)

        # ---- the Items menu with the new gear
        await pg.evaluate("__ui.openMenu('items')"); await pg.wait_for_timeout(500)
        await pg.evaluate("document.querySelector('#sky .sky-cat[data-id=all]')?.click()"); await pg.wait_for_timeout(400)
        sky = await pg.evaluate("document.querySelector('#sky')?.innerText||''")
        ok("copperclad cuirass" in sky.lower() and "barrowborn sword" in sky.lower(), "the Items menu lists the new gear")
        eid = await pg.evaluate("String(__dbg.save().inv.find(r=>r.item==='mg_copperclad_chest').id)")
        sel = pg.locator(f"#sky [data-act=skysel][data-id='{eid}']")
        if await sel.count():
            await pg.evaluate(f"document.querySelectorAll('#modal').forEach(m=>m.remove()); document.querySelector(\"#sky [data-act=skysel][data-id='{eid}']\").click()"); await pg.wait_for_timeout(500)
        det = await pg.evaluate("(document.querySelector('#sky .sky-detail')?.innerText||'') + (document.querySelector('#modal')?.innerText||'')")
        ok("Gear of the North" in det and "Set (" in det, "the item details name its family and set bonus " + repr(det[:160]))
        await clear(pg); await pg.screenshot(path=f"{OUT}/museum_items_detail.png")
        ok(await pg.evaluate(OVER) == [], f"Items menu: nothing sticks out {await pg.evaluate(OVER)}")
        await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove()); window.__ui?.closeMenu?.()")
        # the forge's new groups
        await pg.evaluate("window.__ui.jump({tab:'town', shop:'forge'})"); await pg.wait_for_timeout(600)
        await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
        has = await pg.evaluate("!!document.querySelector('#side [data-act=fgroup][data-id=north1]')")
        ok(has, "the forge shows the North groups")
        if has:
            await pg.evaluate("document.querySelector('#side [data-act=fgroup][data-id=north2]').click()"); await pg.wait_for_timeout(500)
            ok("copperclad" in (await pg.evaluate("document.querySelector('#side')?.innerText||''")).lower(), "North: hold smiths lists Copperclad recipes")
            await clear(pg); await pg.screenshot(path=f"{OUT}/museum_forge.png")
        ok(not errs, f"no page errors {errs[:3]}")
        await ctx.close(); await b.close()
    print("screens in", OUT)
    if fails:
        print("FAIL"); [print(" -", f) for f in fails]; sys.exit(1)
    print("museum_ui: all good")

asyncio.run(main())
