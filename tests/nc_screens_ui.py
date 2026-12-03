"""New-campaign screens (hidden behind ?nc2=1): visit every new screen at phone and PC sizes and check the layout.
Usage: python nc_screens_ui.py PORT          (serve with: node serve.js PORT)
       ONLY=360|412|1280 to run one size; SHOTS=/dir for screenshots (default /tmp/ncscreens, never in the repo)

For every screen it checks: no page errors, nothing wider than the screen, buttons on phones at least 40 px, no two
buttons on top of each other, no clipped button text, and the bug button not over a button.
Screens: map (gate strip, Remembering card), gate sheet, Journal tabs (story, tasks, lore, factions...), the story chip
and a talk close-up with a skill check, a scene (every shot kind), items (trinket slots + picker), magic (Ember card),
a fight bar with Ember powers, the follower/companion card, the jobs board, the Lodge, the enchanter, a new-region town,
the endgame card + realm sheet, the leaderboard tabs and the Menu hub."""
import asyncio, os, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(__file__))
from roadfight import open_fight

PORT = sys.argv[1] if len(sys.argv) > 1 else "8887"
OUT = os.environ.get("SHOTS", "/tmp/ncscreens"); os.makedirs(OUT, exist_ok=True)
ONLY = os.environ.get("ONLY", "")
fails, notes = [], []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m)
    if not c: fails.append(m)

# ---- layout audit run inside the page ------------------------------------------------------------------------------
AUDIT = r"""(sel)=>{
  const root = (sel && document.querySelector(sel)) || document.body, vw = innerWidth, vh = innerHeight, phone = vw < 600, out = [];
  const vis = (e) => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const cs = getComputedStyle(e);
    if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < 0.05) return false; return r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw; };
  const top = (e) => { const r = e.getBoundingClientRect(), x = Math.min(vw - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(vh - 1, Math.max(0, r.top + r.height / 2));
    const h = document.elementFromPoint(x, y); return !h || h === e || e.contains(h) || h.contains(e); };
  const name = (e) => (e.innerText || e.getAttribute('aria-label') || e.title || e.className || e.tagName).toString().replace(/\s+/g, ' ').trim().slice(0, 40);
  const Q = 'button,a[href],[data-act],[data-tba],[data-ncg],[data-ncr],[data-ncl],[data-ncj],[data-nce],[data-ncf],input:not([type=hidden]),select,.dlg2-o,[role=button]';
  const NC = /^(nc|dlg2|dl-|sc-|lh-|tk-|trink|ember|realm|gate)/i;
  const isNc = (e) => { for (let x = e; x && x !== document.body; x = x.parentElement) { if (x.id && NC.test(x.id)) return true; for (const c of x.classList || []) if (NC.test(c)) return true;
    for (const k in (x.dataset || {})) if (/^nc|^ncg|^ncr|^ncl|^ncj|^nce|^ncf/.test(k)) return true; if (x.dataset && /slot/.test(Object.keys(x.dataset).join()) && /trinket/.test(x.dataset.slot || '')) return true; } return false; };
  const scrollX = (e) => { for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) { const o = getComputedStyle(x).overflowX; if (o === 'auto' || o === 'scroll') return true; } return false; };
  let inter = [...root.querySelectorAll(Q)].filter(vis).filter((e) => !e.closest('#bugbtn,#bugbtnmenu,#nfhbtn,.ncside,.toast,#toasts,.pbanner,.tabbar-hide')).filter(top);
  inter = inter.filter((e) => !inter.some((o) => o !== e && o.contains(e) && o.matches('button,a[href]')));   // spans inside a button count as the button
  if (document.documentElement.scrollWidth > vw + 1) out.push('page wider than the screen (' + document.documentElement.scrollWidth + ' > ' + vw + ')');
  for (const e of inter) {
    const r = e.getBoundingClientRect();
    if (!isNc(e)) continue;
    if ((r.right > vw + 1 || r.left < -1) && !scrollX(e)) out.push('off screen: ' + name(e));
    if (phone && (r.height < 40 || r.width < 40) && !e.matches('input[type=checkbox],input[type=radio],a[href]') && top(e)) out.push('small tap target ' + Math.round(r.width) + 'x' + Math.round(r.height) + ': ' + name(e));
    if ((e.matches('button') || e.matches('[role=button]')) && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== 'visible' && getComputedStyle(e).textOverflow !== 'ellipsis') out.push('clipped text: ' + name(e));
  }
  for (let i = 0; i < inter.length; i++) for (let j = i + 1; j < inter.length; j++) {
    const a = inter[i], b = inter[j]; if (a.contains(b) || b.contains(a) || !(isNc(a) || isNc(b))) continue;
    if (getComputedStyle(a).position === 'sticky' || getComputedStyle(b).position === 'sticky') continue;   // a long window's Close stays in view: the list scrolls under it
    const r = a.getBoundingClientRect(), s = b.getBoundingClientRect();
    const w = Math.min(r.right, s.right) - Math.max(r.left, s.left), h = Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top);
    if (w > 4 && h > 4 && w * h > 0.25 * Math.min(r.width * r.height, s.width * s.height)) out.push('overlap: ' + name(a) + ' / ' + name(b));
  }
  const bb = document.getElementById('bugbtn');
  if (bb && vis(bb)) { const r = bb.getBoundingClientRect();
    for (const e of inter) { const s = e.getBoundingClientRect(); const w = Math.min(r.right, s.right) - Math.max(r.left, s.left), h = Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top);
      if (w > 6 && h > 6 && isNc(e)) out.push('bug button over: ' + name(e)); } }
  return [...new Set(out)].slice(0, 25);
}"""

CLEAN = "()=>{ if (typeof SCENES!=='undefined' && SCENES.playing) try{SCENES.stop()}catch(e){} document.querySelectorAll('#modal,.toast,.pbanner,#scene,#nc2card,#tkadd,#ncsidepick').forEach(e=>e.remove()); if (typeof DIALOGUE2!=='undefined') try{DIALOGUE2.close()}catch(e){} if (typeof MENUHUB!=='undefined') try{MENUHUB.close(true)}catch(e){} }"

SETUP = r"""(late)=>{ const S=window.__dbg.save(); S.dungeon=null; S.trip=null; S.encounter=null; if (S.intro) S.intro.done=true;
  try { const p=JSON.parse(localStorage.getItem('rotn_prefs')||'{}'); p.tbFast=true; p.tips=false; p.hints=false; localStorage.setItem('rotn_prefs', JSON.stringify(p)); } catch(e){}
  if (typeof FEATLOCK!=='undefined') try { FEATLOCK.setShowAll(true,S); } catch(e) {}
  S.level=Math.max(S.level,32); S.gold=50000; for (const k in S.skills) S.skills[k].lvl=Math.max(S.skills[k].lvl,70);
  S.nc2f=S.nc2f||{}; S.nc2f.midpoint=1; if (late) { S.nc2f.ending=1; S.nc2f.epilogue=1; }
  try { if (typeof NCEMBER!=='undefined') for (const id of Object.keys(NCEMBER.POWERS||{})) NCEMBER.unlock(S,id); } catch(e){}
  try { if (typeof NCREG!=='undefined') { NCREG.unlock(S,'deepvault'); NCREG.unlock(S,'vaalheim'); NCREG.unlock(S,'farnorth'); NCREG.setAct(S,4); } } catch(e){}
  try { if (typeof TRINKETS!=='undefined') { const ids=Object.keys(TRINKETS.DEFS||{}).slice(0,4); for (const id of ids) { if (G.give) G.give(S,id,1); else (S.inv=S.inv||[]).push({id:'tk'+id,item:id,qty:1}); } } } catch(e){}
  try { if (typeof NCFAC!=='undefined' && NCFAC.join) for (const f of Object.keys(NCFAC.FACTIONS||NCFAC.LIST||{}).slice(0,4)) NCFAC.join(S,f); } catch(e){}
  try { if (typeof NCSTORY!=='undefined' && NCSTORY.start) NCSTORY.start(S); } catch(e){}
  S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun.slice(0,2); G.setHealth(S,G.maxHealth(S)); return true; }"""

START_FIGHT = """()=>{ document.querySelectorAll('#modal').forEach(m=>m.remove()); const S=window.__dbg.save(); S.follower=null; S.dungeon=null; S.trip=null;
  S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; S.location=null; G.startTrip(S,'Riverwood',WORLD.places.Riverwood.slice(0,2));
  const d=ENC.byId.banditToll; S.trip.status='event'; S.trip.event={id:d.id,title:d.title,enc:true,...d.make(S,ENC.ctx(S))}; window.__dbg.openEvent(); }"""


async def start(p, vw, vh, lang):
    b = await p.chromium.launch(args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    ctx = await b.new_context(viewport={"width": vw, "height": vh}, device_scale_factor=2 if vw < 600 else 1, has_touch=vw < 600)
    pg = await ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    # a returning player who already dismissed today's wipe notice (WIPENOTICE), so it doesn't cover every screen
    await pg.add_init_script('try { localStorage.setItem("rotn_wipenotice_seen", new Date(Date.now() + 3600e3).toISOString().slice(0, 10)); } catch (e) {}')
    if lang == "pl": await pg.add_init_script('try { localStorage.setItem("rotn_prefs", JSON.stringify({ lang: "pl" })); } catch (e) {}')
    await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&notut&tb&nc2=1&p=ncscr{lang}{vw}")
    await pg.wait_for_selector(".press"); await pg.wait_for_timeout(700)
    await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(500)
    await pg.evaluate("()=>{for (const el of document.querySelectorAll('input[type=checkbox]')) if (/escape|ucieczk/i.test((el.closest('label')||el.parentNode||{}).innerText||'')) el.checked=true;}")
    for _ in range(14):
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save && window.__dbg.save())"): break
        for sel in ["#nm", "#begin", "[data-cg=finish]", "[data-cg=next]", ".cg-begin"]:
            try:
                if sel == "#nm":
                    if await pg.query_selector("#nm"): await pg.fill("#nm", "Screens")
                    continue
                el = await pg.query_selector(sel)
                if el: await el.click(timeout=2000)
            except Exception: pass
        await pg.wait_for_timeout(500)
    await pg.evaluate("""()=>{const S=window.__dbg.save(); if (typeof INTRO!=='undefined' && INTRO.skip) try{INTRO.skip(S)}catch(e){} if (S.intro) S.intro.done=true;}""")
    await pg.wait_for_timeout(500)
    return b, pg, errs


async def settle(pg):
    """windows that pop up by themselves (unlock cards, 'quest added', story letters) are closed, so the screen under them is checked"""
    quiet = 0
    for _ in range(12):
        n = await pg.evaluate("(()=>{ if (typeof SCENES!=='undefined' && SCENES.playing) try{SCENES.stop()}catch(e){} const l=document.querySelectorAll('#modal,#tkadd,#nc2card,.toast,#scene'); l.forEach(e=>e.remove()); return l.length; })()")
        quiet = quiet + 1 if not n else 0
        if quiet >= 2: return
        await pg.wait_for_timeout(250)

async def shot(pg, tag, what, sel=None):
    await pg.wait_for_timeout(350)
    if not sel or sel in ("#tbf",): await settle(pg)
    issues = await pg.evaluate(AUDIT, sel)
    await pg.screenshot(path=f"{OUT}/{what}_{tag}.png")
    ok(not issues, f"[{tag}] {what}: layout" + ("" if not issues else " — " + " | ".join(issues)))
    return issues


async def go(pg, t, **kw):
    await pg.evaluate(CLEAN)
    if kw: await pg.evaluate("(o)=>__ui.jump(o)", dict(tab=t, **kw))
    else: await pg.evaluate("(t)=>__ui.go(t)", t)
    await pg.wait_for_timeout(600)


async def run(p, vw, vh, lang="en"):
    tag = f"{lang}{vw}x{vh}"
    b, pg, errs = await start(p, vw, vh, lang)
    try:
        ok(await pg.evaluate("CAMPAIGN2.on(window.__dbg.save())"), f"[{tag}] the new campaign is on")
        await pg.evaluate(SETUP, False)
        # map with the campaign strips
        await go(pg, "map"); await pg.evaluate("scrollTo(0,0)")
        await shot(pg, tag, "map")
        # gate sheet
        await settle(pg)
        if await pg.evaluate("!!document.querySelector('#ncgates .ncg-strip .ncg-t')"):
            await pg.evaluate("document.querySelector('#ncgates .ncg-strip .ncg-t').click()"); await pg.wait_for_timeout(500)
            await shot(pg, tag, "gatesheet", ".ncgsheet")
        # the Remembering card
        site = await pg.evaluate("(()=>{ try { return NCREM.sites().murals[0]; } catch(e) { return null; } })()")
        if site:
            await pg.evaluate("(n)=>{ const S=window.__dbg.save(); S.location=n; [S.x,S.y]=WORLD.places[n].slice(0,2); }", site)
            await go(pg, "map"); await pg.wait_for_timeout(900)
            await shot(pg, tag, "remember")
            if await pg.evaluate("!!document.querySelector('#ncrem [data-ncr=restore]')"):
                await pg.evaluate("document.querySelector('#ncrem [data-ncr=restore]').click()"); await pg.wait_for_timeout(500)
                await shot(pg, tag, "restoregame", "#modal" if await pg.evaluate("!!document.querySelector('#modal')") else None)
            await pg.evaluate("(()=>{ const S=window.__dbg.save(); S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun.slice(0,2); })()")
        # Journal: every tab
        await go(pg, "log")
        tabs = await pg.evaluate("[...document.querySelectorAll('[data-act=jtab]')].map(b=>b.dataset.id)")
        for jt in tabs:
            await pg.evaluate("(id)=>{ const b=document.querySelector(`[data-act=jtab][data-id='${id}']`); b && b.click(); scrollTo(0,0); }", jt); await pg.wait_for_timeout(450)
            await shot(pg, tag, f"journal-{jt}")
        # story chip + talk close-up
        await go(pg, "map")
        chip = await pg.evaluate("(()=>{ const c=document.querySelector('#ncstory, #ncside, .ncs-chip, [data-act=ncstalk]'); if (!c) return ''; c.click(); return c.id||c.className; })()")
        await pg.wait_for_timeout(600)
        if await pg.evaluate("!!document.querySelector('#ncsidepick')"):   # several people want a word here: pick the first
            await shot(pg, tag, "sidepick", "#ncsidepick")
            await pg.evaluate("document.querySelector('#ncsidepick [data-ncsp]')?.click()"); await pg.wait_for_timeout(600)
        if not await pg.evaluate("!!document.querySelector('#dlg2')"):
            await pg.evaluate("""()=>{ try { const ids=Object.keys((DIALOGUE2.all&&DIALOGUE2.all())||DIALOGUE2.TALKS||{}); const id=ids.find(i=>/^nc1_/.test(i))||ids[0]; if (id) DIALOGUE2.open(window.__dbg.save(), id); } catch(e){} }""")
            await pg.wait_for_timeout(600)
        if await pg.evaluate("!!document.querySelector('#dlg2')"):
            await shot(pg, tag, "talk", "#dlg2")
        else: notes.append(f"[{tag}] no talk could be opened (chip: {chip or 'none'})")
        await pg.evaluate(CLEAN)
        # a scene (all shot kinds)
        await pg.evaluate("SCENES.demo()"); await pg.wait_for_timeout(1600)
        for k in range(5):
            await shot(pg, tag, f"scene{k}", "#scene")
            if not await pg.evaluate("!!document.querySelector('#scene')"): break
            await pg.mouse.click(vw // 2, vh // 2); await pg.wait_for_timeout(1500)
        await pg.evaluate(CLEAN)
        # items: trinket slots + picker
        await go(pg, "items")   # opens the Items menu (#sky) on its Worn page, where the trinket slots are
        await shot(pg, tag, "items")
        has_tk = await pg.evaluate("!!document.querySelector('[data-act=dollslot][data-slot^=trinket]')")
        ok(has_tk, f"[{tag}] trinket slots show on the Worn page")
        if has_tk:
            await pg.evaluate("document.querySelector('[data-act=dollslot][data-slot^=trinket]').click()"); await pg.wait_for_timeout(500)
            await shot(pg, tag, "trinketpicker", "#modal")
        # magic: Ember entries
        await go(pg, "magic"); await shot(pg, tag, "magic")
        em = await pg.evaluate("(()=>{ const b=[...document.querySelectorAll('[data-act]')].find(e=>/ember/i.test(e.dataset.id||e.dataset.sp||e.dataset.k||'')); if (b) { b.click(); return true; } return false; })()")
        if em: await pg.wait_for_timeout(500); await shot(pg, tag, "embercard", "#modal" if await pg.evaluate("!!document.querySelector('#modal')") else None)
        # companion / follower
        await go(pg, "follower"); await shot(pg, tag, "follower")
        # town: jobs board, Lodge, enchanter
        for shop in ["ncjobs", "enchanter", "smith"]:
            await go(pg, "town", shop=shop); await shot(pg, tag, f"town-{shop}")
        await pg.evaluate("(()=>{ const S=window.__dbg.save(); S.location='Kynesgrove'; [S.x,S.y]=WORLD.places.Kynesgrove.slice(0,2); })()")
        await go(pg, "town", shop="nclodge"); await shot(pg, tag, "lodge")
        # a new-region town
        town = await pg.evaluate("(()=>{ const n=Object.keys(WORLD.places).find(n=>{ try { return WORLD.regionOf(WORLD.places[n])==='farnorth' && G.shopTypes(n).length; } catch(e){ return false; } }); return n||''; })()")
        if town:
            await pg.evaluate("(n)=>{ const S=window.__dbg.save(); S.location=n; [S.x,S.y]=WORLD.places[n].slice(0,2); if(!S.discovered.includes(n)) S.discovered.push(n); }", town)
            await go(pg, "town"); await shot(pg, tag, "regiontown")
        # Menu hub
        await pg.evaluate("(()=>{ const S=window.__dbg.save(); S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun.slice(0,2); })()")
        await pg.evaluate(CLEAN); await pg.evaluate("MENUHUB.open()"); await pg.wait_for_timeout(600)
        await shot(pg, tag, "menuhub")
        await pg.evaluate(CLEAN)
        # endgame (late state) + leaderboard
        await pg.evaluate(SETUP, True)
        await go(pg, "map"); await pg.evaluate("scrollTo(0,0)"); await shot(pg, tag, "endgame-map")
        sheet = await pg.evaluate("(()=>{ const b=document.querySelector('#ncend [data-nce=realms]'); if (b) { b.click(); return true; } return false; })()")
        if sheet: await pg.wait_for_timeout(600); await shot(pg, tag, "endgame-sheet", "#modal")
        await go(pg, "social", soc="ladder"); await shot(pg, tag, "ladder")
        # a fight with Ember powers
        await pg.evaluate(CLEAN)
        if await open_fight(pg, START_FIGHT):
            await pg.wait_for_timeout(1200)
            await shot(pg, tag, "fight", "#tbf")
            ok(await pg.evaluate("!!document.querySelector('#tbf [data-tba^=\"ember:\"]')"), f"[{tag}] Ember powers are on the fight bar")
        else: notes.append(f"[{tag}] fight did not open")
        ok(not errs, f"[{tag}] no page errors" + ("" if not errs else ": " + " | ".join(errs[:4])))
    finally:
        await b.close()


async def main():
    sizes = [(360, 800, "en"), (412, 915, "pl"), (1280, 800, "en")]
    if ONLY: sizes = [s for s in sizes if str(s[0]) == ONLY]
    async with async_playwright() as p:
        for vw, vh, lang in sizes:
            await run(p, vw, vh, lang)
    for n in notes: print("note " + n)
    print("RESULT", "OK" if not fails else f"{len(fails)} FAILED")
    sys.exit(1 if fails else 0)

if __name__ == "__main__":
    asyncio.run(main())
