"""New campaign final check (hidden behind ?nc2=1), played in the browser like a player where it matters:
  1. fresh hero: title -> New character -> cold open -> character creation -> (escape skipped: intro_ui.py plays it)
     -> the sealed letter in the Journal -> "Read it" -> Act I driven stage by stage with real clicks: talks through the
     story chip and the dialogue close-up (options clicked), fights from the Journal's talk button (auto-fight, Done),
     go/clear/flag stages by moving the hero / setting the flag as the walk would.
  2. jumps to the key beats of the later acts (Act III midpoint, Act VI finale -> ending -> epilogue -> credits), driving
     each stage the same way, and checks the flags, the scenes and the endgame card.
  3. an OLD save with the switch turned on afterwards loads and plays (no wipe while the release step is off);
     with the release step turned on (window.ROTN_RELEASE) the old hero is backed up, the game starts fresh, and the
     backup is listed in Restore.
Usage: python3 nc_final_ui.py PORT   (node serve.js PORT first)   ONLY=en|pl|old  VW=412 VH=915
Screenshots go to SHOTS (default /tmp/ncfinal), never into the repo."""
import asyncio, os, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from roadfight import open_fight, wait_my_turn

PORT = sys.argv[1] if len(sys.argv) > 1 else "8890"
OUT = os.environ.get("SHOTS", "/tmp/ncfinal"); os.makedirs(OUT, exist_ok=True)
ONLY = os.environ.get("ONLY", "")
VW, VH = int(os.environ.get("VW", "412")), int(os.environ.get("VH", "915"))
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)

_T = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "test_tbfight.js")).read()
MAKE = "(()=>{" + _T[_T.index("const LEVELS"):_T.index("{ const TUNE")] + "; window.__mk = make; })();"   # heroes geared like the balance sims
AUTO = "(()=>{const g=document.querySelector('#tbf .tbgrid')||document.querySelector('#tbf');const b=document.createElement('button');b.dataset.tbx='autoall';g.append(b);b.click()})()"

# what the current stage of a quest wants: {qid, stage, kind, place, label}
STAGE = r"""(qid)=>{ const S=window.__dbg.save(); const v=(S.quests||{})[qid]; if(!v) return {none:true}; if(v.done) return {done:true};
  const L=QUESTS.L[qid]; const st=L&&L.stages[v.stage]; const o=st&&st.obj||{}; const src=NCQ.DEFS[qid].stages[v.stage]||{}; const so=src.obj||{};
  let kind = so.dlg ? 'talk' : so.fight ? 'fight' : so.go ? 'go' : so.clear ? 'clear' : so.flag ? 'flag' : so.test ? 'test' : (o.dlg?'talk':'other');
  return { qid, stage:v.stage, n:L.stages.length, kind, place: so.talk||so.go||so.clear||o.talk||null, flag: so.flag||so.done||null, night: !!src.night, title: (st&&st.title)||'' }; }"""

MOVE = r"""(place)=>{ const S=window.__dbg.save(); S.trip=null; S.dungeon=null; S.encounter=null;
  const p=WORLD.places[place]; if(p){ S.location=place; S.x=p[0]; S.y=p[1]; }
  if (typeof NCREG!=='undefined' && NCREG.unlock) { for (const r of ['deepvault','lifts','farnorth','vaalheim']) try{NCREG.unlock(S,r)}catch(e){} }
  G.setHealth(S,G.maxHealth(S)); window.__ui.refresh(); return !!p; }"""

async def click(pg, el, tag, what):
    try: await el.click(timeout=4000); return True
    except Exception as e:
        print(f"note [{tag}] click {what} blocked: {str(e).splitlines()[0][:120]}", flush=True)
        try: await el.dispatch_event("click"); return True
        except Exception: return False

async def settle(pg, tag=""):
    """close what pops up by itself (unlock cards, quest cards, scenes) like a player tapping through it"""
    for _ in range(30):
        if await pg.evaluate("typeof SCENES!=='undefined' && !!SCENES.playing"):
            sk = await pg.query_selector(".sc-skip")
            if sk:
                try: await sk.click(timeout=1500)
                except Exception: await pg.evaluate("SCENES.stop()")
            else: await pg.evaluate("SCENES.stop()")
            await pg.wait_for_timeout(400); continue
        if await pg.query_selector("#tbf"): return "fight"
        if await pg.evaluate("typeof DIALOGUE2!=='undefined' && DIALOGUE2.isOpen()"): return "talk"
        b = await pg.query_selector("#modal [data-act=close], #modal .btn.pri, #modal button")
        if b:
            try: await b.click(timeout=1500)
            except Exception: await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
            await pg.wait_for_timeout(350); continue
        if await pg.query_selector("#sky"): await pg.evaluate("window.__ui.closeMenu()"); await pg.wait_for_timeout(300); continue
        return ""
    return ""

async def talk_through(pg, tag):
    """click through a dialogue close-up: pick options (first one, a check counts as a try) until it closes"""
    for i in range(40):
        if not await pg.evaluate("typeof DIALOGUE2!=='undefined' && DIALOGUE2.isOpen()"): return True
        o = await pg.query_selector(".dlg2-o")
        if o:
            try: await o.click(timeout=2000)
            except Exception: pass
        else:
            c = await pg.query_selector("#dlg2 [data-act], .dlg2-box button")
            if c:
                try: await c.click(timeout=2000)
                except Exception: pass
        await pg.wait_for_timeout(450)
    ok(False, f"[{tag}] a talk didn't close after 40 clicks")
    await pg.evaluate("DIALOGUE2.close()")
    return False

async def fight_through(pg, tag):
    await pg.evaluate(AUTO)
    for _ in range(360):
        await pg.wait_for_timeout(500)
        d = await pg.query_selector("#tbf [data-tbx=done]")
        if d:   # the result card keeps animating (Playwright never calls it 'stable'): tap it directly
            won = await pg.evaluate("!document.querySelector('#tbf .c2res.lose')")
            await pg.evaluate("document.querySelector('#tbf [data-tbx=done]').click()"); await pg.wait_for_timeout(700)
            if not won: print(f"   [{tag}] lost a fight, trying again", flush=True)
            return won
        if not await pg.query_selector("#tbf"): return True
    ok(False, f"[{tag}] fight didn't finish"); return False

async def drive(pg, qid, tag, max_stages=20, shots=True):
    """play the quest's stages like a player; returns the number of stages it moved"""
    moved, last, stuck = 0, None, 0
    for it in range(max_stages * 6):
        await settle(pg)
        st = await pg.evaluate(STAGE, qid)
        if st.get("done") or st.get("none"): return moved
        key = (st["stage"])
        if key != last:
            if last is not None: moved += 1
            last, stuck = key, 0
            if moved >= max_stages: return moved
            print(f"   [{tag}] {qid} stage {st['stage']+1}/{st['n']}: {st['kind']} {st['place'] or ''} — {st['title'][:50]}", flush=True)
            if shots: await pg.screenshot(path=f"{OUT}/{tag}_{qid}_{st['stage']:02d}.png")
        else:
            stuck += 1
            if stuck > 5:
                ok(False, f"[{tag}] {qid} stage {st['stage']} ({st['kind']} {st['place']}) didn't move"); return moved
        # night-only stages: a player waits for dark (the game clock is shared, so the test makes it dark for the check)
        await pg.evaluate("(n)=>{ if (!window.__isN0) window.__isN0=G.isNight; G.isNight = n ? (()=>true) : window.__isN0; }", bool(st["night"]))
        # a player arrives at each stage around its recommended level (balance pass): bring the hero there
        if not await pg.evaluate("!!window.__mk"): await pg.add_script_tag(content=MAKE)
        await pg.evaluate("""(a)=>{const [q,i]=a; const S=window.__dbg.save(); const r=(NCQ.DEFS[q].rec||[])[i]; if(!r || (S._gearL||0)>=r) { G.setHealth(S,G.maxHealth(S)); return; }
          const h=window.__mk('warrior', r); const keep=new Set(['id','name','quests','nc2','nc2f','intro','location','x','y','trip','dungeon','trackQ','companions','follower','journal','seen','dev','fac','ncfac','jobs','cleared','clearedEver','letters','diary','scn','scnSeen','race','sex','look','origin','nc2rel']);
          for (const k of Object.keys(h)) if (!keep.has(k)) S[k]=JSON.parse(JSON.stringify(h[k]));
          S._gearL=r; G.setHealth(S,G.maxHealth(S)); }""", [qid, st["stage"]])
        if st["kind"] in ("talk", "fight"):
            if st["place"]: await pg.evaluate(MOVE, st["place"])
            await pg.wait_for_timeout(400); await settle(pg)
            if st["kind"] == "talk":
                chip = await pg.query_selector("#nc2story")
                if chip and it % 2 == 0:
                    try: await chip.click(timeout=2000)
                    except Exception: pass
                else:   # the Journal's talk button
                    await pg.evaluate(f"window.__ui.jump && window.__ui.jump({{tab:'log', jtab:'main'}})"); await pg.wait_for_timeout(500)
                    b = await pg.query_selector(f"[data-act=qtalk][data-id={qid}]")
                    if not (b and await click(pg, b, tag, "journal talk")): await pg.evaluate(f"NCSTORY.talk(window.__dbg.save(), '{qid}')")
                await pg.wait_for_timeout(600)
                if await pg.evaluate("DIALOGUE2.isOpen()"): await talk_through(pg, tag)
            else:
                await pg.evaluate(f"window.__ui.jump && window.__ui.jump({{tab:'log', jtab:'main'}})"); await pg.wait_for_timeout(500)
                b = await pg.query_selector(f"[data-act=qtalk][data-id={qid}]")
                if not (b and await click(pg, b, tag, "journal fight")): await pg.evaluate(f"window.__ui.tbCall(()=>QUESTS.talk(window.__dbg.save(),'{qid}'), ()=>{{}})")
                await pg.wait_for_timeout(900)
                for _ in range(4):
                    s = await settle(pg)
                    if s == "fight": await fight_through(pg, tag)
                    elif s == "talk": await talk_through(pg, tag)
                    else: break
                # a lost fight: heal and try again (a player would)
                await pg.evaluate("()=>{const S=window.__dbg.save(); G.setHealth(S,G.maxHealth(S)); S.t=(S.t||0)+180;}")
        elif st["kind"] in ("go", "clear"):
            await pg.evaluate(MOVE, st["place"])
            if st["kind"] == "clear": await pg.evaluate(f"()=>{{const S=window.__dbg.save(); (S.cleared=S.cleared||{{}})['{st['place']}']=1; (S.clearedEver=S.clearedEver||{{}})['{st['place']}']=1; }}")
        elif st["flag"]:   # a flag stage: what the walk would do
            await pg.evaluate(f"()=>{{const S=window.__dbg.save(); (S.nc2f=S.nc2f||{{}})['{st['flag']}']=1;}}")
        else:   # a test stage (after the midpoint these ask you to remember): go to an inn and tap Retell on the Remembering card
            inn = await pg.evaluate("(()=>{const S=window.__dbg.save(); const r=(S.nc2&&S.nc2.rem&&S.nc2.rem.tales)||{}; return NCREM.sites().inns.find(n=>!r[n] && WORLD.places[n])||null;})()")
            if inn:
                await pg.evaluate(MOVE, inn); await pg.evaluate("window.__ui.go('map')"); await pg.wait_for_timeout(900); await settle(pg)
                bt = await pg.query_selector("[data-ncr=retell]")
                if bt:
                    await pg.screenshot(path=f"{OUT}/{tag}_remember_card.png")
                    await pg.evaluate("document.querySelector('[data-ncr=retell]').click()"); await pg.wait_for_timeout(900)
                    print(f"   [{tag}] retold the tale at {inn} on the Remembering card", flush=True)
                else:
                    print(f"note [{tag}] no Retell button on the map at {inn}; retelling through NCREM", flush=True)
                    await pg.evaluate(f"NCREM.retell(window.__dbg.save(), {inn!r})")
        await pg.evaluate("()=>{ const S=window.__dbg.save(); NCSTORY.after(S); }")
        await pg.wait_for_timeout(300)
    return moved

async def new_hero(b, lang, tag):
    errs = []
    ctx = await b.new_context(viewport={"width": VW, "height": VH}, device_scale_factor=2 if VW < 600 else 1, has_touch=VW < 600)
    pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    if lang == "pl": await pg.add_init_script('try { localStorage.setItem("rotn_prefs", JSON.stringify({ lang: "pl", tbFast: true })); } catch (e) {}')
    else: await pg.add_init_script('try { localStorage.setItem("rotn_prefs", JSON.stringify({ tbFast: true })); } catch (e) {}')
    await pg.goto(f"http://localhost:{PORT}/index.html?flk&net=bc&intro&tb&nc2=1&p=ncfin{tag}")
    await pg.wait_for_selector(".press", timeout=30000); await pg.wait_for_timeout(800)
    await pg.click(".press"); await pg.click(".mi[data-t=new]")
    try:
        await pg.wait_for_selector("#ixcold", timeout=8000); ok(True, f"[{tag}] cold open plays")
        await pg.wait_for_timeout(1200); await pg.screenshot(path=f"{OUT}/{tag}_cold.png")
        await pg.click("#ixcold .sc-skip")
    except Exception: ok(False, f"[{tag}] cold open didn't show")
    await pg.wait_for_function("!!document.querySelector('#nm')", timeout=20000)
    await pg.screenshot(path=f"{OUT}/{tag}_chargen.png")
    await pg.fill("#nm", "Asta"); await pg.click("#begin"); await pg.wait_for_timeout(1500)
    for _ in range(30):
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save() && window.__dbg.save().intro)"): break
        await settle(pg); await pg.wait_for_timeout(400)
    # the escape itself is played by intro_ui.py: here a player who knows it taps "Skip the escape" twice
    for _ in range(20):
        if await pg.query_selector("#introx:not(.away) [data-ix=skip]"): break
        await settle(pg); await pg.wait_for_timeout(500)
    for _ in range(2):
        sk = await pg.query_selector("#introx [data-ix=skip]")
        if sk:
            try: await sk.click(timeout=3000)
            except Exception: pass
        await pg.wait_for_timeout(600)
    ok(await pg.evaluate("!!(window.__dbg.save().intro||{}).done"), f"[{tag}] 'Skip the escape' (two taps) ends the intro")
    await pg.wait_for_timeout(800); await settle(pg)
    return ctx, pg, errs

async def story(b, lang):
    tag = f"{lang}{VW}"
    ctx, pg, errs = await new_hero(b, lang, tag)
    ok(await pg.evaluate("CAMPAIGN2.on(window.__dbg.save())"), f"[{tag}] the new campaign is on (?nc2=1)")
    ok(await pg.evaluate("!(window.__dbg.save().quests||{}).mq01 || !window.__dbg.save().quests.mq01.stage"), f"[{tag}] the old main quest didn't start")
    # the letter
    for _ in range(20):
        if await pg.evaluate("NCSTORY.hasLetter(window.__dbg.save())"): break
        await pg.evaluate("()=>{const S=window.__dbg.save(); NCSTORY.after(S);}"); await pg.wait_for_timeout(400)
    ok(await pg.evaluate("NCSTORY.hasLetter(window.__dbg.save())"), f"[{tag}] a sealed letter is in the pack after the intro")
    await pg.evaluate("window.__ui.jump({tab:'log', jtab:'misc'})"); await pg.wait_for_timeout(800); await settle(pg)
    await pg.evaluate("window.__ui.jump({tab:'log', jtab:'misc'})"); await pg.wait_for_timeout(600)
    await pg.screenshot(path=f"{OUT}/{tag}_journal_letter.png")
    idx = await pg.evaluate("[...document.querySelectorAll('button')].findIndex(b=>/^(read it|przeczytaj)$/i.test(b.innerText.trim()))")
    ok(idx >= 0, f"[{tag}] the Journal shows the letter with a Read button")
    if idx >= 0:
        try: await pg.locator("button").nth(idx).click(timeout=4000)
        except Exception as e: ok(False, f"[{tag}] Read button click: {str(e)[:80]}"); await pg.evaluate("NCSTORY.readLetter(window.__dbg.save())")
    else: await pg.evaluate("NCSTORY.readLetter(window.__dbg.save())")
    await pg.wait_for_timeout(1200)
    sc = await pg.evaluate("typeof SCENES!=='undefined' && !!SCENES.playing")
    if sc: await pg.screenshot(path=f"{OUT}/{tag}_letter_scene.png")
    await settle(pg)
    mq = await pg.evaluate("NCSTORY.MAIN")
    ok(await pg.evaluate(f"!!(window.__dbg.save().quests||{{}})['{mq}']"), f"[{tag}] reading the letter starts the main story ({mq})")
    n1 = await drive(pg, mq, tag + "_a1", max_stages=16)
    ok(await pg.evaluate(f"!!(window.__dbg.save().quests['{mq}']||{{}}).done"), f"[{tag}] Act I played to its end ({n1} stages moved)")
    ok(await pg.evaluate("!!(window.__dbg.save().quests||{}).nc_act2"), f"[{tag}] Act II starts after Act I")
    # Act III: jump to a few stages before the midpoint
    await pg.evaluate("""()=>{const S=window.__dbg.save(); for (const q of ['nc_act2']) if (S.quests[q]) S.quests[q].done=true;
      if (!S.quests.nc_act3) NCQ.start(S,'nc_act3'); const n=QUESTS.L.nc_act3.stages.length; S.quests.nc_act3.stage=Math.max(0,n-4);
      S.level=Math.max(S.level,24); for (const k in S.skills) S.skills[k].lvl=Math.max(S.skills[k].lvl,55); NCSTORY.after(S);}""")
    await drive(pg, "nc_act3", tag + "_a3", max_stages=6)
    ok(await pg.evaluate("!!(window.__dbg.save().nc2f||{}).midpoint"), f"[{tag}] the midpoint happened (S.nc2f.midpoint)")
    # Act VI: jump to the finale and play through the ending and epilogue
    await pg.evaluate("""()=>{const S=window.__dbg.save(); for (const q of ['nc_act3','nc_act4','nc_act5']) { if (!S.quests[q]) NCQ.start(S,q); S.quests[q].done=true; }
      if (!S.quests.nc_act6) NCQ.start(S,'nc_act6'); const n=QUESTS.L.nc_act6.stages.length; S.quests.nc_act6.stage=Math.max(0,n-4);
      S.level=Math.max(S.level,45); for (const k in S.skills) S.skills[k].lvl=Math.max(S.skills[k].lvl,80); S.nc2.remembered=Math.max(S.nc2.remembered||0,40);
      if (typeof NCREG!=='undefined') try{NCREG.setAct(S,6)}catch(e){} NCSTORY.after(S);}""")
    await drive(pg, "nc_act6", tag + "_a6", max_stages=6)
    ok(await pg.evaluate("!!(window.__dbg.save().nc2f||{}).ending"), f"[{tag}] the ending happened (S.nc2f.ending)")
    epi = await pg.evaluate("Object.keys(NCQ.DEFS).find(k=>/epilog/i.test(k))||''")
    if epi:
        await drive(pg, epi, tag + "_epi", max_stages=6)
    ok(await pg.evaluate("!!(window.__dbg.save().nc2f||{}).epilogue"), f"[{tag}] the epilogue finished (S.nc2f.epilogue) via {epi or '?'}")
    await settle(pg); await pg.evaluate("window.__ui.go('map')"); await pg.wait_for_timeout(1200)
    await pg.screenshot(path=f"{OUT}/{tag}_endgame_map.png")
    eg = await pg.evaluate("typeof NCEND!=='undefined' && !!NCEND.unlocked(window.__dbg.save())")
    ok(eg, f"[{tag}] the endgame opens after the epilogue")
    # Ember power on the fight bar after the midpoint
    await settle(pg)
    up = await open_fight(pg, """()=>{const S=window.__dbg.save(); G.setHealth(S,G.maxHealth(S)); S.follower=null; S.dungeon=null; S.trip=null; S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; S.location=null;
      G.startTrip(S,'Riverwood',WORLD.places.Riverwood.slice(0,2)); const d=ENC.byId.banditToll; S.trip.status='event'; S.trip.event={id:d.id,title:d.title,enc:true,...d.make(S,ENC.ctx(S))}; window.__dbg.openEvent(); }""")
    ok(up, f"[{tag}] a road fight opens after the story")
    if up:
        await wait_my_turn(pg, 30000); await pg.wait_for_timeout(600)   # the bar only shows on your turn (bandits may go first)
        has = await pg.evaluate("[...document.querySelectorAll('#tbf [data-tba]')].some(b=>/ember:/.test(b.dataset.tba))")
        ok(has, f"[{tag}] Ember powers are on the fight bar")
        await pg.screenshot(path=f"{OUT}/{tag}_ember_fight.png")
        await fight_through(pg, tag)
    ok(not errs, f"[{tag}] no page errors" + ("" if not errs else ": " + " | ".join(errs[:4])))
    await ctx.close()

async def old_save(b):
    tag = f"old{VW}"; errs = []
    ctx = await b.new_context(viewport={"width": VW, "height": VH}, device_scale_factor=2, has_touch=True)
    pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    # an old hero, made with the switch OFF, some progress
    await pg.goto(f"http://localhost:{PORT}/index.html?flk&net=bc&notut&tb&p=ncold")
    await pg.wait_for_selector(".press", timeout=30000); await pg.wait_for_timeout(700)
    await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(600)
    for _ in range(14):
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save && window.__dbg.save())"): break
        for sel in ["#nm", "#begin"]:
            el = await pg.query_selector(sel)
            try:
                if sel == "#nm" and el: await pg.fill("#nm", "Oldie")
                elif el: await el.click(timeout=2000)
            except Exception: pass
        await pg.wait_for_timeout(500)
    await pg.evaluate("""()=>{const S=window.__dbg.save(); if (S.intro) S.intro.done=true; S.level=18; S.gold=900; (S.quests=S.quests||{}); QUESTS.start && QUESTS.start(S,'mq01'); window.__ui.save && window.__ui.save(); }""")
    await pg.wait_for_timeout(800)
    await pg.evaluate("()=>{ window.__ui.save && window.__ui.save(); }"); await pg.wait_for_timeout(1500)
    name0 = await pg.evaluate("window.__dbg.save().name")
    # 1) same phone, the campaign switched on (release step OFF): the old hero loads and plays
    await pg.goto(f"http://localhost:{PORT}/index.html?flk&net=bc&notut&tb&nc2=1&p=ncold")
    await pg.wait_for_selector(".press", timeout=30000); await pg.wait_for_timeout(700)
    await pg.click(".press"); await pg.wait_for_timeout(500)
    c = await pg.query_selector(".mi[data-t=cont], .mi[data-t=continue], .mi[data-t=play]")
    if c: await c.click()
    await pg.wait_for_timeout(1800); await settle(pg)
    ok(await pg.evaluate("!!window.__dbg.save() && window.__dbg.save().name") == name0, f"[{tag}] old hero still there with the campaign on and the release step off")
    for t in ["map", "log", "char", "items"]:
        await pg.evaluate(f"window.__ui.go('{t}')"); await pg.wait_for_timeout(600); await settle(pg)
    await pg.screenshot(path=f"{OUT}/{tag}_old_on.png")
    ok(not errs, f"[{tag}] old save + switch on: no page errors" + ("" if not errs else ": " + " | ".join(errs[:4])))
    # 2) the release step turned on (as the server would): backup, start fresh, backup listed in Restore
    await pg.add_init_script('window.ROTN_RELEASE = { id: "nc2-test", wipe: true };')
    await pg.goto(f"http://localhost:{PORT}/index.html?flk&net=bc&notut&tb&nc2=1&p=ncold")
    await pg.wait_for_selector(".press", timeout=30000); await pg.wait_for_timeout(900)
    ok(await pg.evaluate("!window.__dbg || !window.__dbg.save()"), f"[{tag}] release on: the old hero is gone from the slot")
    bk = await pg.evaluate("NCRELEASE.backups().map(b=>b.name)")
    ok(name0 in bk, f"[{tag}] release on: the old hero is in the release backups ({bk})")
    back = await pg.evaluate("(async()=>{ const s=await NCRELEASE.undo(); return s && s.name; })()")
    ok(back == name0, f"[{tag}] release on: undo gives {name0} back")
    await pg.click(".press"); await pg.wait_for_timeout(500)
    ok(not await pg.query_selector(".wipenote"), f"[{tag}] release on: the 'big update on Friday' notice is gone")
    st_ = await pg.query_selector(".mi[data-t=settings], [data-t=settings]")
    if st_: await pg.evaluate("document.querySelector('.mi[data-t=settings], [data-t=settings]').click()"); await pg.wait_for_timeout(600)
    r = await pg.query_selector("[data-bk=openrestore]")
    if r:
        await pg.evaluate("document.querySelector('[data-bk=openrestore]').click()"); await pg.wait_for_timeout(700)
    if r:
        txt = await pg.evaluate("document.body.innerText")
        ok("before the new campaign" not in txt and name0 not in txt, f"[{tag}] full wipe: Restore does NOT offer the old hero (owner-only copy)")
        await pg.screenshot(path=f"{OUT}/{tag}_restore.png")
    else: ok(False, f"[{tag}] title Settings has 'Restore from a backup' when there's no character")
    ok(not errs, f"[{tag}] release step: no page errors" + ("" if not errs else ": " + " | ".join(errs[:4])))
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        for lang in ["en", "pl"]:
            if ONLY and ONLY != lang: continue
            try: await story(b, lang)
            except Exception as e: ok(False, f"[{lang}] crashed: {e}")
        if not ONLY or ONLY == "old":
            try: await old_save(b)
            except Exception as e: ok(False, f"[old] crashed: {e}")
        await b.close()
    print("RESULT", "OK" if not fails else f"{len(fails)} FAILED")
    sys.exit(1 if fails else 0)

asyncio.run(main())
