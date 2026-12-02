"""Demon gates on screen (nc_gates.js; new campaign, hidden behind CAMPAIGN2 — turned on here with ?nc2=1).
Usage: python gates_ui.py PORT        (serve with: node serve.js PORT)
Phone 412x915 in English and Polish, PC 1280x800: the gate's strip under the map, its marker and corruption on the map,
the sheet (anchor, Step through), stepping into the realm run, the rooms and the herald, closing it, claiming the reward;
and with the switch off: nothing shows. Screenshots: $GATES_OUT (default /tmp/gates)."""
import asyncio, sys, os
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8861"
OUT = os.environ.get("GATES_OUT", "/tmp/gates"); os.makedirs(OUT, exist_ok=True)
fails = []
def check(ok, msg):
    print(("ok   " if ok else "FAIL ") + msg)
    if not ok: fails.append(msg)

STRONG = """()=>{ const S=window.__dbg.save(); S.level=30; S.hpBonus=150;
  for (const k of Object.keys(S.skills)) S.skills[k].lvl=Math.max(S.skills[k].lvl,75);
  for (const it of ['dwarven_sword','dwarven_armor','dwarven_helmet','steel_boots','steel_gauntlets','steel_shield']) { const id=G.give(S,it); G.equip(S,id); }
  S.perks=Object.assign(S.perks||{}, {armsman:3, juggernaut:3, shield_wall:3});
  for (let i=0;i<6;i++) G.give(S,'potion_health'); G.setHealth(S,G.maxHealth(S)); }"""

async def nomodal(pg):
    quiet = 0
    for _ in range(20):
        n = await pg.evaluate("(()=>{ const n=document.querySelectorAll('#modal').length; document.querySelectorAll('#modal').forEach(m=>m.remove()); return n; })()")
        quiet = quiet + 1 if not n else 0
        if quiet >= 3: return
        await pg.wait_for_timeout(250)

async def start(p, vw, vh, lang="en", nc2=True):
    b = await p.chromium.launch(args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    ctx = await b.new_context(viewport={"width": vw, "height": vh}, device_scale_factor=2 if vw < 600 else 1, has_touch=True)
    pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    if lang == "pl": await pg.add_init_script('try { localStorage.setItem("rotn_prefs", JSON.stringify({ lang: "pl" })); } catch (e) {}')
    await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&notut&p=gates{lang}{vw}{'&nc2=1' if nc2 else ''}")
    await pg.wait_for_selector(".press"); await pg.wait_for_timeout(800)
    await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", "Warden"); await pg.click("#begin"); await pg.wait_for_timeout(1500)
    await nomodal(pg)
    await pg.evaluate("()=>{ if (typeof TABMENU!=='undefined' && TABMENU.closeHub) TABMENU.closeHub(); const t=document.querySelector('[data-tab=world]'); t && t.click(); scrollTo(0,0); }")
    await pg.wait_for_timeout(600)
    return b, pg, errs

async def to_gate(pg):
    """stand at the newest open gate; returns its id, site and stage name"""
    return await pg.evaluate("""()=>{ const S=window.__dbg.save(); if (S.dungeon) S.dungeon=null; S.trip=null; if (S.intro) S.intro.done=true;
      if (typeof FEATLOCK!=='undefined' && FEATLOCK.unlock) for (const f of ['town','skills','magic','social']) try { FEATLOCK.unlock(S,f); } catch(e) {}
      const L=GATES.live(S, G.now()).filter(x=>!x.st.closed).sort((a,b)=>a.st.tier-b.st.tier); if (!L.length) return null; const g=L[0].g;
      // the timetable runs on the real clock: when only outposts/fortresses are open (made for groups), a friend has already
      // fought there (their points come in like any player's), so this one solo run can finish it off
      // the timetable runs on the real clock: when only an outpost/fortress (made for groups) is open, this hero fought there
      // on an earlier run already, so this one run can finish it off
      if (L[0].st.tier > 0) window.__gprior = g.id;   // topped up at the boss room (below), so the herald's fall is what closes it
      S.location=g.site; [S.x,S.y]=WORLD.places[g.site]; return { id: g.id, site: g.site, name: GATES.nameOf(g, L[0].st.tier), realm: g.realm, tier: L[0].st.tier }; }""")

async def render_dun(pg):
    await pg.evaluate("""()=>{ const host=document.getElementById('dun')||document.querySelector('.panel')||document.body; const b=document.createElement('button'); b.dataset.act='dun'; b.style.display='none'; host.appendChild(b); b.click(); b.remove(); }""")
    await pg.wait_for_timeout(500)

async def run(p, vw, vh, lang):
    tag = f"{lang}_{vw}x{vh}"
    b, pg, errs = await start(p, vw, vh, lang)
    try:
        check(await pg.evaluate("CAMPAIGN2.on(window.__dbg.save())"), f"{tag}: the new campaign is on (?nc2=1)")
        await pg.evaluate(STRONG)
        g = await to_gate(pg)
        check(bool(g), f"{tag}: a demon gate is open somewhere ({g})")
        if not g: return
        await pg.wait_for_timeout(1800); await nomodal(pg)
        strip = await pg.evaluate("document.querySelector('#ncgates .ncg-strip')?.innerText||''")
        check(bool(strip), f"{tag}: the gate's strip shows under the map ({strip[:80]!r})")
        if lang == "pl": check("do zamknięcia" in strip and any(w in strip for w in ["Wyrwa", "Placówka", "Twierdza"]), f"{tag}: the strip is in Polish")
        else: check("to close" in strip and g["name"] in strip and strip.count(g["name"]) == 1, f"{tag}: the strip names the gate and its progress")
        # the map: marker + corruption ring, no errors while drawing
        await pg.evaluate("""(site)=>{ window.__dbg.setView(3.0, WORLD.places[site].slice(0,2)); }""", g["site"])
        await pg.wait_for_timeout(1200)
        tinted = await pg.evaluate("document.body.classList.contains('nc2-corrupt')")
        check(tinted, f"{tag}: standing in the corruption tints the map")
        await pg.screenshot(path=f"{OUT}/{tag}_1_map.png")
        # the sheet
        await nomodal(pg); await pg.click("#ncgates .ncg-strip .ncg-t"); await pg.wait_for_timeout(600)
        sheet = await pg.evaluate("document.querySelector('.ncgsheet')?.innerText||''")
        anchor_word = "kotwica" if lang == "pl" else "anchor"
        check(anchor_word in sheet.lower(), f"{tag}: the sheet tells the gate's anchor ({sheet[:90]!r})")
        await pg.screenshot(path=f"{OUT}/{tag}_2_sheet.png")
        await pg.evaluate("document.querySelector('.ncgsheet [data-ncg=enter]').click()"); await pg.wait_for_timeout(1200)
        inside = await pg.evaluate("(()=>{ const S=window.__dbg.save(); return S.dungeon && S.dungeon.gate ? { place: S.dungeon.place, theme: S.dungeon.theme, rows: S.dungeon.rows.length } : null; })()")
        check(bool(inside) and inside["theme"] == "gate_" + g["realm"], f"{tag}: Step through starts the realm run ({inside})")
        dun = await pg.evaluate("document.getElementById('dun')?.innerText||''")
        check(len(dun) > 20, f"{tag}: the dungeon screen shows ({dun[:60]!r})")
        await nomodal(pg)
        await pg.screenshot(path=f"{OUT}/{tag}_3_inside.png")
        # walk the run (the turn-by-turn fights are tested elsewhere; here every room is played through the same dungeon code)
        res = await pg.evaluate("""()=>{ const S=window.__dbg.save(), out={cleared:false, closed:null, boss:'', steps:0};
          for (let i=0;i<80 && S.dungeon && !S.dungeon.done;i++) { const d=S.dungeon; out.steps++;
            if (!d.room) { const ch=DUNGEONS.nextChoices(S); if (!ch.length) break; DUNGEONS.enterRoom(S, ch[0]);
              if (d.room && d.room.type==='boss') { out.boss=d.room.text;
                if (window.__gprior) { const g=GATES.byId(window.__gprior), st=GATES.state(g,S); S.ncg=S.ncg||{}; const m=S.ncg[g.id]=S.ncg[g.id]||{p:0,b:0,end:g.end}; m.p=Math.max(m.p||0, (st.need||0)-(st.total||0)+(m.p||0)-1); } }
              continue; }
            G.setHealth(S, G.maxHealth(S)); const r=d.room;
            const c = r.enemy ? 'fight' : r.type==='puzzle' ? 'set:'+r.order : r.type==='trap' ? 'walk' : r.type==='rest' ? 'rest' : 'skip';
            const x = DUNGEONS.act(S, c); if (x.cleared) out.cleared=true; if (x.gateClosed) out.closed=x.gateClosed.name; }
          return out; }""")
        check(res["cleared"] and "anchor" in res["boss"], f"{tag}: the herald guards the anchor and falls ({res['boss'][:70]!r})")
        check(bool(res["closed"]), f"{tag}: the gate collapses ({res['closed']})")
        await render_dun(pg); await nomodal(pg)
        await pg.screenshot(path=f"{OUT}/{tag}_4_closed.png")
        if await pg.evaluate("!!document.querySelector('#dun [data-act=dleave]')"): await pg.click("#dun [data-act=dleave]")
        else: await pg.evaluate("()=>{ const S=window.__dbg.save(); DUNGEONS.leave(S); }")
        await pg.wait_for_timeout(1200); await nomodal(pg)
        check(not await pg.evaluate("!!(document.getElementById('dun') && document.getElementById('dun').offsetParent)"), f"{tag}: back outside after the gate")
        await pg.evaluate("()=>{ const t=document.querySelector('[data-tab=world]'); t && t.click(); }")
        await pg.wait_for_timeout(1800); await nomodal(pg)
        claim = await pg.evaluate("!!document.querySelector('#ncgates [data-ncg=claim]')")
        check(claim, f"{tag}: the strip offers Claim")
        if claim:
            gold0 = await pg.evaluate("window.__dbg.save().gold")
            await pg.click("#ncgates [data-ncg=claim]"); await pg.wait_for_timeout(700)
            msg = await pg.evaluate("document.querySelector('#modal')?.innerText||''")
            gold1 = await pg.evaluate("window.__dbg.save().gold")
            share = "udział" if lang == "pl" else "share"
            check(gold1 > gold0 and share in msg.lower(), f"{tag}: claiming pays out ({gold1 - gold0} gold; {msg[:80]!r})")
            await pg.screenshot(path=f"{OUT}/{tag}_5_claim.png")
        check(not errs, f"{tag}: no page errors {errs[:3]}")
    finally:
        await b.close()

async def off(p):
    b, pg, errs = await start(p, 412, 915, "en", nc2=False)
    try:
        await pg.wait_for_timeout(1500)
        on = await pg.evaluate("CAMPAIGN2.on(window.__dbg.save())")
        html = await pg.evaluate("document.getElementById('ncgates')?.innerHTML||''")
        g = await to_gate(pg); await pg.wait_for_timeout(1500)
        html2 = await pg.evaluate("document.getElementById('ncgates')?.innerHTML||''")
        check(not on and not html and not html2, "switch off: no gates anywhere")
        check(not errs, f"switch off: no page errors {errs[:3]}")
    finally:
        await b.close()

async def main():
    async with async_playwright() as p:
        only = os.environ.get("ONLY", "")
        if not only or only == "phone": await run(p, 412, 915, "en")
        if not only or only == "pl": await run(p, 412, 915, "pl")
        if not only or only == "pc": await run(p, 1280, 800, "en")
        if not only or only == "off": await off(p)
    print("RESULT", "OK" if not fails else f"{len(fails)} FAILED")
    sys.exit(1 if fails else 0)
asyncio.run(main())
