"""Players must never get stuck when the game is interrupted.
For each case the game is put in the middle of something (a fight turn, a mini-game, a story scene, a story talk,
a skill check, a demon-gate run, a trip by road / ship / stair, a level-up pick, a queue of unlock cards, a trade
offer), then the app is closed abruptly (page reload, no extra save) or the phone sleeps / loses the network.
After it comes back: no page errors, nothing left half-open (a fight screen with no fight, a held fight, a scene or
talk overlay with nothing behind it), the save is sane (health, gold, quest items, story stage not lost or doubled),
and the player can carry on (the activity resumes or cleanly resets, and the main tabs still open).
Usage: python3 interrupts_ui.py PORT   (node serve.js PORT first)   ONLY=<case,case>  VW/VH for the window.
Screenshots (only on failure) go to SHOTS (default /tmp/interrupts), never into the repo."""
import asyncio, os, sys
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8896"
OUT = os.environ.get("SHOTS", "/tmp/interrupts"); os.makedirs(OUT, exist_ok=True)
ONLY = [x for x in os.environ.get("ONLY", "").split(",") if x]
VW, VH = int(os.environ.get("VW", "412")), int(os.environ.get("VH", "915"))
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)

HERO = """(nc) => { const S = window.__dbg.save(); if (S.intro) S.intro.done = true; S.level = 14; S.location = 'Whiterun'; [S.x, S.y] = WORLD.places.Whiterun;
  S.trip = null; S.dungeon = null; G.give(S, 'iron_sword'); G.give(S, 'potion_health', 5); S.gold = 500;
  if (typeof FEATLOCK !== 'undefined' && FEATLOCK.setShowAll) try { FEATLOCK.setShowAll(S, true); } catch (e) {}
  G.setHealth(S, G.maxHealth(S)); Store.save(S); return S.id; }"""

# what we compare across the interruption
SNAP = """() => { const S = window.__dbg.save(); if (!S) return null; const q = {}; for (const r of S.inv || []) q[r.item] = (q[r.item] || 0) + (r.qty || 1);
  const quest = Object.keys(q).filter((k) => D.ITEMS[k] && (D.ITEMS[k].quest || D.ITEMS[k].slot === 'quest'));
  const st = {}; for (const [k, v] of Object.entries(S.quests || {})) st[k] = v && (v.done ? 'done' : v.stage);
  return { id: S.id, gold: S.gold, level: S.level, hp: G.curHealth ? G.curHealth(S) : S.health, max: G.maxHealth(S), pend: S.pendingLevels || 0, perks: PERKS.pointsLeft(S),
    qitems: quest.map((k) => k + ':' + q[k]).sort(), stages: st, trip: S.trip ? S.trip.status : null, dun: !!S.dungeon, loc: S.location, scn: S.scn ? S.scn.id : null }; }"""

# anything left half-open or broken?
HEALTH = """() => { const S = window.__dbg && window.__dbg.save(); const bad = [];
  if (!S) return ['no save'];
  const tbf = document.getElementById('tbf');
  if (tbf && !(typeof TB !== 'undefined' && TB.session && TB.session())) { if (!tbf.querySelector('[data-tbx=done]')) bad.push('fight screen with no fight'); }
  if (typeof FIGHTHOLD !== 'undefined' && FIGHTHOLD.held() && !document.querySelector('.mg, .mgx, .tbtime:not(.hit), [class*=minigame]')) bad.push('fight held with no mini-game');
  if (typeof SCENES !== 'undefined' && SCENES.playing && !document.querySelector('.sc-root, #scenes, .scn, [class*=sc-]')) bad.push('scene playing with nothing on screen');
  if (typeof DIALOGUE2 !== 'undefined' && DIALOGUE2.isOpen() && !document.querySelector('#dlg2, .dlg2-box')) bad.push('talk open with nothing on screen');
  const n = (x) => typeof x === 'number' && isFinite(x);
  if (!n(S.gold) || S.gold < 0) bad.push('gold ' + S.gold);
  const hp = G.curHealth ? G.curHealth(S) : S.health; if (!n(hp) || hp < 0) bad.push('health ' + hp);
  if (S.trip && !['travel', 'event', 'encounter', 'rest', 'paused', 'stop', 'stopped', 'sail', 'camp', 'wait'].includes(S.trip.status)) bad.push('trip status ' + S.trip.status);
  if (S.trip && (S.trip.status === 'event' || S.trip.status === 'encounter') && !S.trip.event && !S.trip.encounter && !S.encounter) bad.push('trip waits on an event that is gone');
  if (S.dungeon && !S.dungeon.place) bad.push('dungeon with no place');
  return bad; }"""

async def settle(pg):
    """tap through what pops up by itself (unlock cards, notices, scenes, a talk) like a player would"""
    for _ in range(30):
        if await pg.evaluate("typeof SCENES!=='undefined' && !!SCENES.playing"):
            sk = await pg.query_selector(".sc-skip")
            try:
                if sk: await sk.click(timeout=1500)
                else: await pg.evaluate("SCENES.stop()")
            except Exception: await pg.evaluate("SCENES.stop()")
            await pg.wait_for_timeout(350); continue
        if await pg.evaluate("typeof DIALOGUE2!=='undefined' && DIALOGUE2.isOpen()"):
            o = await pg.query_selector(".dlg2-o")
            try:
                if o: await o.click(timeout=1500)
                else: await pg.evaluate("DIALOGUE2.close()")
            except Exception: await pg.evaluate("DIALOGUE2.close()")
            await pg.wait_for_timeout(350); continue
        evs = await pg.query_selector_all("#modal [data-act=ev]")
        b = evs[-1] if evs else await pg.query_selector("#modal [data-act=close], #modal .btn.pri, #modal button, .rw-go, .flc-ok")   # a road event: the last choice is the safe one
        if b:
            try: await b.click(timeout=1500)
            except Exception: await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
            await pg.wait_for_timeout(300); continue
        return

async def can_play(pg, tag):
    """the main tabs open and the map is back: the player is not stuck"""
    good = True
    for tab in ("log", "hero", "map"):
        await settle(pg)   # a card that pops up a moment later (loot, level-up) is tapped through first, like a player would
        el = await pg.query_selector(f".tab[data-tab={tab}]")
        if not el: continue
        try: await el.click(timeout=3000)
        except Exception:
            bb = await el.bounding_box()
            what = await pg.evaluate("([x,y])=>{const e=document.elementFromPoint(x,y); const c=e&&e.closest('[id]'); return e?(e.tagName+'.'+String(e.className)+' in #'+(c?c.id:'')+' '+(e.innerText||'').slice(0,60)):'?';}", [bb['x']+bb['width']/2, bb['y']+bb['height']/2]) if bb else "?"
            good = False; print(f"note [{tag}] tab {tab} can't be tapped: covered by {what}", flush=True)
        await pg.wait_for_timeout(350)
    menu = await pg.query_selector(".iconbtn.snd, [data-act=menu]")
    if menu:
        try: await menu.click(timeout=2000); await pg.wait_for_timeout(400)
        except Exception: good = False; print(f"note [{tag}] menu button blocked", flush=True)
        await pg.evaluate("()=>{ try{ window.__ui && window.__ui.closeMenu && window.__ui.closeMenu(); }catch(e){} document.querySelectorAll('#sky').forEach(e=>e.remove()); }")
    return good

async def boot(ctx, tag, nc=False, errs=None):
    pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(f"{tag}: {e}"))
    url = f"http://localhost:{PORT}/index.html?net=bc&notut&tb&games&p=intr{tag}" + ("&nc2=1" if nc else "")
    await pg.goto(url); await pg.wait_for_selector(".press", timeout=30000); await pg.wait_for_timeout(500)
    await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(600)
    for _ in range(16):
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save && window.__dbg.save())"): break
        if await pg.query_selector("#nm"): await pg.fill("#nm", "Intr" + tag[:6])
        bg = await pg.query_selector("#begin")
        if bg:
            try: await bg.click(timeout=2000)
            except Exception: pass
        await pg.wait_for_timeout(500)
    await pg.evaluate("()=>{const S=window.__dbg.save(); if (typeof INTRO!=='undefined' && INTRO.active && INTRO.active(S)) INTRO.skip(S); if (typeof SCENES!=='undefined' && SCENES.playing) SCENES.stop(); document.querySelectorAll('#introx,#modal').forEach(e=>e.remove());}")
    await pg.evaluate(HERO, nc)
    await pg.reload(); await continue_game(pg)
    return pg, url

async def continue_game(pg):
    await pg.wait_for_selector(".press", timeout=30000); await pg.wait_for_timeout(400)
    await pg.click(".press"); await pg.wait_for_timeout(400)
    c = await pg.query_selector(".mi[data-t=continue]")
    if c: await c.click()
    for _ in range(30):
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save && window.__dbg.save())"): break
        await pg.wait_for_timeout(300)
    await pg.wait_for_timeout(1500)

async def interrupt(pg, how):
    if how == "close":
        await pg.reload(); await continue_game(pg)
    elif how == "sleep":
        await pg.evaluate("()=>{ Object.defineProperty(document,'hidden',{configurable:true,get:()=>true}); Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'hidden'}); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('pagehide')); }")
        cdp = await pg.context.new_cdp_session(pg)
        try: await cdp.send("Page.setWebLifecycleState", {"state": "frozen"})
        except Exception: pass
        await asyncio.sleep(4)
        try: await cdp.send("Page.setWebLifecycleState", {"state": "active"})
        except Exception: pass
        await pg.evaluate("()=>{ Object.defineProperty(document,'hidden',{configurable:true,get:()=>false}); Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'visible'}); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('pageshow')); window.dispatchEvent(new Event('focus')); }")
        await pg.wait_for_timeout(1500)
    elif how == "offline":
        await pg.context.set_offline(True)
        await pg.evaluate("()=>window.dispatchEvent(new Event('offline'))")
        await pg.wait_for_timeout(3000)
        await pg.context.set_offline(False)
        await pg.evaluate("()=>window.dispatchEvent(new Event('online'))")
        await pg.wait_for_timeout(2000)

AUTO = "(()=>{const g=document.querySelector('#tbf .tbgrid')||document.querySelector('#tbf'); if(!g) return; const x=document.createElement('button');x.dataset.tbx='autoall';g.append(x);x.click()})()"
async def finish_fight(pg, secs=90):
    """play the fight out like a player who taps Auto (and answers the mini-games), then Done"""
    for i in range(secs * 4):
        if not await pg.evaluate("!!document.getElementById('tbf')"): return True
        d = await pg.query_selector("#tbf [data-tbx=done]")
        if d:
            try: await d.click(timeout=2000)
            except Exception: await pg.evaluate("document.querySelector('#tbf [data-tbx=done]')?.click()")
            await pg.wait_for_timeout(500); continue
        if await pg.query_selector(".tbtime:not(.hit)"):
            await pg.evaluate("(()=>{const t=document.querySelector('.tbtime:not(.hit)'); if(!t) return; const r=t.getBoundingClientRect(); for (const ty of ['pointerdown','pointerup','click']) t.dispatchEvent(new PointerEvent(ty,{bubbles:true,clientX:r.x+r.width/2,clientY:r.y+r.height/2}));})()")
        elif i % 8 == 0:
            await pg.evaluate(AUTO)
        await pg.wait_for_timeout(250)
    return not await pg.evaluate("!!document.getElementById('tbf')")

# ---------------------------------------------------------------- the moments to interrupt
FIGHT = """() => { document.querySelectorAll('#modal').forEach(m=>m.remove()); const S=window.__dbg.save(); G.setHealth(S,G.maxHealth(S)); S.dungeon=null;
  S.location=null; G.startTrip(S,'Riverwood',WORLD.places.Riverwood.slice(0,2));
  const d=ENC.byId.banditToll; S.trip.status='event'; S.trip.event={id:d.id,title:d.title,enc:true,...d.make(S,ENC.ctx(S))}; window.__dbg.openEvent(); }"""

async def open_fight(pg):
    await pg.evaluate(FIGHT); await pg.wait_for_timeout(800)
    await pg.evaluate("()=>{ if(!document.getElementById('tbf')) document.querySelector('#modal [data-act=ev][data-c=fight]')?.click(); }")
    for _ in range(40):
        if await pg.evaluate("!!document.querySelector('#tbf [data-tba=attack]:not([disabled])')"): return True
        await pg.wait_for_timeout(250)
    return await pg.evaluate("!!document.getElementById('tbf')")

async def case_fight_turn(pg):
    if not await open_fight(pg): return "no fight"
    await pg.evaluate("()=>{ const b=document.querySelector('#tbf [data-tba=attack]:not([disabled])'); b && b.click(); }")
    await pg.wait_for_timeout(250)   # mid turn: the attack is on its way
    return ""

async def case_minigame(pg):
    if not await open_fight(pg): return "no fight"
    await pg.evaluate("()=>{ const b=document.querySelector('#tbf [data-tba=attack]:not([disabled])'); b && b.click(); }")
    for _ in range(20):
        if await pg.evaluate("!!document.querySelector('.tbtime:not(.hit)') || (typeof FIGHTHOLD!=='undefined' && FIGHTHOLD.held())"): return ""
        await pg.wait_for_timeout(150)
    return ""   # mini-games may be off for this move: still a mid-turn interruption

async def case_travel(pg):
    await pg.evaluate("()=>{ const S=window.__dbg.save(); S.location=null; G.startTrip(S,'Riverwood',WORLD.places.Riverwood.slice(0,2)); window.__ui.refresh(); }")
    await pg.wait_for_timeout(1500); return ""

async def case_road_event(pg):
    await pg.evaluate("""()=>{ const S=window.__dbg.save(); S.location=null; G.startTrip(S,'Riverwood',WORLD.places.Riverwood.slice(0,2));
      const ids=Object.keys(ENC.byId); const d=ENC.byId[ids.find(k=>!/bandit|fight/i.test(k))||ids[0]]; S.trip.status='event'; S.trip.event={id:d.id,title:d.title,enc:true,...d.make(S,ENC.ctx(S))}; window.__dbg.openEvent(); }""")
    await pg.wait_for_timeout(800); return ""

async def case_levelup(pg):
    await pg.evaluate("()=>{ const S=window.__dbg.save(); S.pendingLevels=(S.pendingLevels||0)+1; Store.save(S); window.__ui.refresh(); }")
    el = await pg.query_selector(".tab[data-tab=hero]")
    if el: await el.click(); await pg.wait_for_timeout(600)
    b = await pg.query_selector("[data-act=lvl][data-a=health], [data-lvl=health], .lvlup [data-a=health]")
    if b:
        try: await b.click(timeout=2000)
        except Exception: pass
    await pg.wait_for_timeout(150)   # closed right after the pick
    return ""

async def case_trade(pg):
    await pg.evaluate("""()=>{ const S=window.__dbg.save(); if (typeof MP==='undefined' || !MP.offer) return;
      try { const o = MP.offer(S, { to: 'nobody', toName: 'Nobody', items: [], gold: 10 }); if (o && o.doc) Store.put('trades', o.id, o.doc); } catch(e) {} }""")
    await pg.wait_for_timeout(500); return ""

async def case_scene(pg):
    sid = await pg.evaluate("(()=>{ const S=window.__dbg.save(); const id=SCENES.get('nc1_gate')?'nc1_gate':null; if(!id) return null; SCENES.play(id,{S,id}); return id; })()")
    if not sid: return "no story scene"
    await pg.wait_for_timeout(900)
    await pg.evaluate("()=>{ const n=document.querySelector('.sc-next, .sc-root'); n && n.click(); }")   # one shot further
    await pg.wait_for_timeout(500); return ""

async def case_talk(pg):
    r = await pg.evaluate("""()=>{ const S=window.__dbg.save(); S.location='Riverwood Folly'; [S.x,S.y]=WORLD.places['Riverwood Folly'].slice(0,2);
      if (!(S.quests||{}).nc_act1) NCSTORY.readLetter(S); const h=NCSTORY.talkHere(S); if (!h) return 'no talk here'; NCSTORY.openTalk(S, h.dlg); return ''; }""")
    if r: return r
    await pg.wait_for_timeout(700)
    o = await pg.query_selector(".dlg2-o")
    if o:
        try: await o.click(timeout=2000)
        except Exception: pass
    await pg.wait_for_timeout(300); return ""

async def case_check(pg):
    """a skill check is rolling (the dice) when the app closes"""
    r = await case_talk(pg)
    if r: return r
    for _ in range(12):
        c = await pg.query_selector(".dlg2-o.chk, .dlg2-o[data-check], .dlg2-o .chk")
        if c:
            try: await c.click(timeout=1500)
            except Exception: pass
            await pg.wait_for_timeout(150); return ""
        o = await pg.query_selector(".dlg2-o")
        if not o: break
        try: await o.click(timeout=1500)
        except Exception: break
        await pg.wait_for_timeout(350)
    return ""

async def case_gate(pg):
    r = await pg.evaluate("""()=>{ const S=window.__dbg.save(); if (typeof GATES==='undefined') return 'no gates'; const g=(GATES.active&&GATES.active())||[]; const gate=g[0];
      if (!gate) return 'no open gate'; const p=WORLD.places[gate.site]; if (p) { S.location=gate.site; S.x=p[0]; S.y=p[1]; }
      try { const res=GATES.enter(S, gate.id); if (res && res.err) return res.err; } catch(e) { return 'enter: '+e.message; }
      window.__ui.refresh(); return ''; }""")
    await pg.wait_for_timeout(800); return r

async def case_ship(pg):
    r = await pg.evaluate("""()=>{ const S=window.__dbg.save(); const to=WORLD.places['Raven Rock']?'Raven Rock':null; if(!to) return 'no ship';
      S.location='Windhelm'; [S.x,S.y]=WORLD.places.Windhelm; S.location=null; try { G.startTrip(S,to,WORLD.places[to].slice(0,2)); } catch(e) { return 'trip: '+e.message; }
      window.__ui.refresh(); return ''; }""")
    await pg.wait_for_timeout(1200); return r

async def case_stair(pg):
    r = await pg.evaluate("""()=>{ const S=window.__dbg.save(); if (typeof NCREG==='undefined') return 'no regions'; try { NCREG.unlock(S,'deepvault'); } catch(e) {}
      const name=Object.keys(WORLD.places).find(k=>/Deepvault|Vigil's Stair|Stair/i.test(k) && WORLD.places[k][1]>1.5) || Object.keys(WORLD.places).find(k=>WORLD.places[k][1]>3.6);
      if (!name) return 'no deepvault place'; S.location=null; try { G.startTrip(S,name,WORLD.places[name].slice(0,2)); } catch(e) { return 'trip: '+e.message; }
      window.__ui.refresh(); return ''; }""")
    await pg.wait_for_timeout(1200); return r

async def case_unlocks(pg):
    r = await pg.evaluate("""()=>{ const S=window.__dbg.save(); if (typeof FEATLOCK==='undefined') return 'no featlock';
      try { FEATLOCK.setShowAll && FEATLOCK.setShowAll(S,false); for (const f of ['town','skills','magic','social']) { if (S.feat) delete S.feat[f]; } } catch(e) {}
      for (const f of ['town','skills','magic','social']) try { FEATLOCK.unlock(S,f); } catch(e) {}
      return ''; }""")
    await pg.wait_for_timeout(600); return r

CASES = [  # (name, setup, campaign on?, ways to interrupt)
    ("fight_turn", case_fight_turn, False, ["close", "sleep", "offline"]),
    ("minigame", case_minigame, False, ["close", "sleep"]),
    ("travel", case_travel, False, ["close", "sleep", "offline"]),
    ("road_event", case_road_event, False, ["close"]),
    ("levelup", case_levelup, False, ["close"]),
    ("trade", case_trade, False, ["close", "offline"]),
    ("ship", case_ship, False, ["close"]),
    ("unlock_cards", case_unlocks, True, ["close"]),
    ("scene", case_scene, True, ["close", "sleep"]),
    ("talk", case_talk, True, ["close", "offline"]),
    ("skill_check", case_check, True, ["close"]),
    ("gate", case_gate, True, ["close", "sleep"]),
    ("stair", case_stair, True, ["close"]),
    ("fight_turn_nc", case_fight_turn, True, ["close"]),
]

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        for name, setup, nc, ways in CASES:
            if ONLY and name not in ONLY: continue
            for how in ways:
                tag = f"{name}_{how}"
                ctx = await b.new_context(viewport={"width": VW, "height": VH}, device_scale_factor=1, has_touch=True)
                await ctx.add_init_script("localStorage.setItem('rotn_prefs', JSON.stringify({tbFast:true, tips:false}))")
                errs = []
                try:
                    pg, url = await boot(ctx, tag[:14], nc, errs)
                    await settle(pg)
                    why = await setup(pg)
                    if why:
                        print(f"skip {tag}: {why}", flush=True); await ctx.close(); continue
                    before = await pg.evaluate(SNAP)
                    await interrupt(pg, how)
                    await settle(pg)
                    # a fight that came back: play it out so the game can go on
                    if await pg.evaluate("!!document.getElementById('tbf')"):
                        fought = await finish_fight(pg)
                        ok(fought, f"{tag}: the fight that came back can be played to the end")
                        await settle(pg)
                    after = await pg.evaluate(SNAP)
                    bad = await pg.evaluate(HEALTH)
                    ok(not bad, f"{tag}: nothing half-open or broken {bad}")
                    if before and after:
                        ok(after["id"] == before["id"], f"{tag}: same hero after")
                        lost = [x for x in before["qitems"] if x not in after["qitems"]]
                        ok(not lost, f"{tag}: no quest item lost {lost}")
                        dup = after["level"] > before["level"] + 1 or (before["pend"] and after["pend"] == before["pend"] and after["max"] > before["max"])
                        ok(not dup, f"{tag}: a level-up is not paid twice ({before['pend']},{before['max']} -> {after['pend']},{after['max']})")
                        back = [k for k, v in before["stages"].items() if isinstance(v, int) and isinstance(after["stages"].get(k), int) and after["stages"][k] < v]
                        ok(not back, f"{tag}: no quest went backwards {back}")
                        ok(after["gold"] <= before["gold"] + 400, f"{tag}: no gold out of nowhere ({before['gold']} -> {after['gold']})")
                    ok(await can_play(pg, tag), f"{tag}: the player can carry on (tabs, menu)")
                    ok(not errs, f"{tag}: no page errors" + ("" if not errs else ": " + " | ".join(errs[:3])))
                    if fails and fails[-1].startswith(tag): await pg.screenshot(path=f"{OUT}/{tag}.png")
                except Exception as e:
                    ok(False, f"{tag}: crashed the test {str(e).splitlines()[0][:160]}")
                await ctx.close()
        await b.close()
    print("RESULT", "OK" if not fails else f"{len(fails)} FAILED")
    sys.exit(1 if fails else 0)

if __name__ == "__main__": asyncio.run(main())
