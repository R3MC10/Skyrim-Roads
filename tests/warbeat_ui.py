"""The Warbeat on the fight screen (warbeat.js + warbeat_ui.js), behind ?atb. Phone 360x640 and 412x915, PC 1280x800,
in English and Polish. A real road fight: your beat bar sits over the moves, every foe and follower has a slim bar,
moves line up in the beats and fire when the bar is full, a lined-up move taps out, Unleash fires early, Auto plays
your bar, the fight ends on its result card. Nothing scrolls sideways. Screenshots go to $OUT (default /tmp/wbui_out).
  node serve.js 8900 &   then   python3 warbeat_ui.py 8900"""
import asyncio, sys, os
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8900"
OUT = os.environ.get("OUT", "/tmp/wbui_out")   # screenshots stay out of the repo
os.makedirs(OUT, exist_ok=True)
SIZES = [tuple(map(int, s.split("x"))) for s in os.environ["SIZES"].split(",")] if os.environ.get("SIZES") else [(360, 640), (412, 915), (1280, 800)]
LANGS = os.environ.get("LANGS", "en,pl").split(",")
RM = os.environ.get("RM") == "1"   # reduce motion: no strokes, shakes or camera; short fades
fails = 0
def ok(c, msg):
    global fails
    if not c: fails += 1
    print(("ok   " if c else "FAIL ") + msg)

START = """()=>{ document.querySelectorAll('#modal').forEach(m=>m.remove());
  const S=window.__dbg.save(); S.level=20; for (const k of ['One-Handed','Destruction','Restoration']) S.skills[k].lvl=45;
  S.mpBonus=60; for (const id of ['flames','oakflesh','healing']) if (D.SPELLS[id] && !S.spells.includes(id)) S.spells.push(id);
  S.follower={id:'lydia',hp:TOWNS.followerMax(S,'lydia'),ts:G.now()}; G.give(S,'potion_health',2); S.dungeon=null; S.trip=null;
  S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; S.location=null; G.startTrip(S,'Riverwood',WORLD.places.Riverwood.slice(0,2));
  const d=ENC.byId.banditToll; S.trip.status='event'; S.trip.event={id:d.id,title:d.title,enc:true,...d.make(S,ENC.ctx(S))}; window.__dbg.openEvent(); }"""
CLEAN = "document.querySelector('[data-obt=off]')?.click(); document.querySelectorAll('#obtip').forEach(e=>e.remove()); document.querySelectorAll('#tip').forEach(e=>{e.style.transition='none'; e.classList.remove('on');})"
WIDE = "document.scrollingElement.scrollWidth <= innerWidth + 1 && (()=>{const t=document.querySelector('#tbf'); return !t || t.scrollWidth <= t.clientWidth + 1})()"
INBOX = """(sel)=>{ const e=document.querySelector(sel); if(!e) return false; const r=e.getBoundingClientRect(); return r.width>0 && r.left>=-1 && r.right<=innerWidth+1 && r.top>=-1 && r.bottom<=innerHeight+1; }"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for lang in LANGS:
            for (w, h) in SIZES:
                tag = f"{lang}_{w}x{h}" + ("_rm" if RM else "")
                ctx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=1, has_touch=w < 900, reduced_motion="reduce" if RM else "no-preference")
                await ctx.add_init_script("try{const k='rotn_prefs';localStorage.setItem(k,JSON.stringify({...JSON.parse(localStorage.getItem(k)||'{}'),lang:'%s',tips:false,tbGames:false}))}catch(e){}" % lang)
                pg = await ctx.new_page(); pg.set_default_timeout(int(os.environ.get("PWTIMEOUT", "30000")))
                errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
                async def shot(n):   # a screenshot that takes too long on a busy machine is skipped, not a failure
                    try: await pg.screenshot(path=os.path.join(OUT, f"{tag}_{n}.png"), timeout=20000)
                    except Exception as e: print("   (no screenshot", n, str(e)[:60] + ")")
                async def tap(sel):   # a real tap; on a busy machine the screen may redraw under it: then a script click
                    await pg.evaluate(CLEAN)
                    try: await pg.click(sel, timeout=4000)
                    except Exception: await pg.evaluate("(s)=>document.querySelector(s)?.click()", sel)
                for _ in range(3):
                    await pg.goto(f"http://localhost:{PORT}/index.html?released&nosamples&atb&tb&net=bc&notut&p=wb{lang}{w}"); await pg.wait_for_timeout(1500)
                    if await pg.evaluate("typeof ENC!=='undefined' && typeof WBUI!=='undefined' && typeof WARBEAT!=='undefined'"): break
                await pg.wait_for_selector(".press"); await pg.click(".press"); await pg.wait_for_timeout(300); await pg.click(".mi[data-t=new]"); await pg.wait_for_selector("#nm"); await pg.fill("#nm", "Tester"); await pg.click("#begin"); await pg.wait_for_timeout(1200)
                await pg.evaluate(START); await pg.wait_for_timeout(300)
                await pg.click("#modal [data-act=ev][data-c=fight]"); await pg.wait_for_timeout(800); await pg.evaluate(CLEAN)
                ok(await pg.evaluate("!!document.querySelector('#tbf.wb') && !!TB.session?.wb"), f"{tag}: the fight runs on the Warbeat")
                # the first fight on the bar teaches it: four tips, one at a time, the clock waits while one is up
                await pg.wait_for_timeout(600)
                t1 = await pg.evaluate("(()=>{const t=document.getElementById('wbtut'); return t ? [t.textContent, WBUI.rate()] : null})()")
                ok(t1 is not None and t1[1] == 0, f"{tag}: the first tip shows and the clock waits {t1 and t1[0][:50]}")
                ok(t1 is not None and (("pasek rytmu" in t1[0]) if lang == "pl" else ("beat bar" in t1[0])), f"{tag}: it talks about the beat bar")
                if t1:
                    await shot("0_tip")
                    await pg.evaluate("document.querySelector('#wbtut [data-wbt=ok]')?.click()"); await pg.wait_for_timeout(200)
                    ok(await pg.evaluate("WBPACE.active && !!document.querySelector('#tbf .wbtutt')"), f"{tag}: the next tip points at a move")
                    await tap("#tbf [data-tba=attack]"); await pg.wait_for_timeout(250)
                    t3 = await pg.evaluate("document.getElementById('wbtut')?.textContent||''")
                    ok((("Uwolnij" in t3) or ("Wrogowie" in t3)) if lang == "pl" else (("Unleash" in t3) or ("Foes and friends" in t3)), f"{tag}: lining up a move moves the tips on ({t3[:40]})")
                    for _ in range(60):
                        if await pg.evaluate("TB.session.wb.log.some(x=>x.id==='me') || TB.session.done"): break
                        await pg.wait_for_timeout(200)
                    await pg.wait_for_timeout(300)
                    await pg.evaluate("document.querySelector('#wbtut [data-wbt=ok]')?.click()"); await pg.wait_for_timeout(200)
                    ok(await pg.evaluate("!WBPACE.active && !document.getElementById('wbtut') && window.__dbg.save().wbTut && window.__dbg.save().wbTut.bar===1"), f"{tag}: after the last tip they're done (kept on the hero)")
                ok(await pg.evaluate("document.querySelectorAll('#tbf .wbme .wbseg').length===3"), f"{tag}: your bar has 3 beats")
                ok(await pg.evaluate(INBOX, "#tbf .wbme"), f"{tag}: your bar is on screen")
                rows = await pg.evaluate("[...document.querySelectorAll('#tbf .wbboard .wbrow')].map(r=>r.className)")
                ok(any("foe" in r for r in rows) and any("hero" in r for r in rows), f"{tag}: foes and your follower have bars {rows}")
                lab = ""
                for _ in range(40):   # (moves may be playing out: the dock comes back after)
                    lab = await pg.evaluate("document.querySelector('#tbf [data-tba=end] b')?.textContent||''")
                    if lab or await pg.evaluate("TB.session.done"): break
                    await pg.wait_for_timeout(150)
                ok(lab == ("Uwolnij" if lang == "pl" else "Unleash"), f"{tag}: End turn is Unleash ({lab})")
                # the bars fill as fight time runs (unless your full bar is waiting for you: Calm)
                g0 = await pg.evaluate("TB.session.wb.t"); await pg.wait_for_timeout(700); g1 = await pg.evaluate("TB.session.wb.t")
                why = await pg.evaluate("JSON.stringify({rate: WBUI.rate(), waiting: TB.session.wb.waiting, busy: TB.busy, menu: !!(TB.ui && TB.ui.menu), timing: !!(TB.ui && TB.ui.timing), log: !!(TB.ui && TB.ui.logOpen), roster: !!(TB.ui && TB.ui.rosterOpen), tip: WBPACE.blocking, stop: WBFX.stopped(), hidden: document.hidden, done: TB.session.done})")
                ok(g1 > g0 or await pg.evaluate("TB.session.wb.waiting || TB.busy"), f"{tag}: fight time runs ({g0} → {g1}) {why if g1 <= g0 else ''}")
                await pg.evaluate("window.__wbt=0; window.__wbink=0; new MutationObserver((ms)=>{ for (const m of ms) for (const n of m.addedNodes) if (n.classList && n.classList.contains('wbt')) window.__wbt++; }).observe(document.body,{childList:true,subtree:true}); setInterval(()=>{ if (WBFX.live>0) window.__wbink++; }, 50)")
                await shot("1_start")
                # line up three blows, take one out, put it back
                for _ in range(3): await tap("#tbf [data-tba=attack]"); await pg.wait_for_timeout(120)
                n = await pg.evaluate("TB.session.wb.me.q.length")
                ok(n == 3 or await pg.evaluate("TB.session.wb.log.some(x=>x.id==='me')"), f"{tag}: three blows line up ({n})")
                await shot("2_lineup")
                if await pg.evaluate("!!document.querySelector('#tbf .wbq')"):
                    await tap("#tbf .wbq"); await pg.wait_for_timeout(150)
                    ok(await pg.evaluate("TB.session.wb.me.q.length") < n, f"{tag}: a lined-up blow taps out")
                    await tap("#tbf [data-tba=attack]")
                # wait for the bar to fire them
                fired = False
                for _ in range(80):
                    await pg.evaluate(CLEAN)
                    if await pg.evaluate("TB.session.wb.log.some(x=>x.id==='me') || TB.session.done"): fired = True; break
                    await pg.wait_for_timeout(200)
                ok(fired, f"{tag}: the full bar fires the line-up")
                ok(await pg.evaluate("TB.session.ev.some(e=>e.who==='me' && e.kind==='me')") or await pg.evaluate("TB.session.done"), f"{tag}: your blows land")
                await pg.wait_for_timeout(250)
                fx = await pg.evaluate("[window.__wbink, window.__wbt + document.querySelectorAll('#tbf .tbpop.wbt').length, !!document.querySelector('#wbfx canvas.wbink')]")
                if not RM: ok(fx[0] > 0 or await pg.evaluate("TB.session.done"), f"{tag}: blows land with ink strokes {fx}")
                ok(fx[1] > 0 or await pg.evaluate("TB.session.done"), f"{tag}: damage numbers get their flair {fx}")
                await pg.wait_for_timeout(350); await shot("3_fired")
                # Unleash early: wait for 1 beat, line up 1 blow, fire
                if not await pg.evaluate("TB.session.done"):
                    for _ in range(60):
                        if await pg.evaluate("TB.session.wb.me.g>=1 || TB.session.done"): break
                        await pg.wait_for_timeout(150)
                    k0 = await pg.evaluate("TB.session.wb.log.filter(x=>x.id==='me').length")
                    await tap("#tbf [data-tba=attack]"); await pg.wait_for_timeout(100)
                    await tap("#tbf [data-tba=end]"); await pg.wait_for_timeout(200)
                    ok(await pg.evaluate(f"TB.session.wb.log.filter(x=>x.id==='me').length > {k0} || TB.session.done"), f"{tag}: Unleash fires early")
                # strain: a gauge under the foe's health; a full gauge cracks it (cut-in, the gauge flashes, its bar stops)
                if not await pg.evaluate("TB.session.done"):
                    ok(await pg.evaluate("TB.session.wb.strain===true && document.querySelectorAll('#tbf .wbstr').length>=1"), f"{tag}: foes have a strain gauge")
                    ok(await pg.evaluate("!!document.querySelector('#tbf .tbu.foe .wbstr, #tbf .rfp .wbstr')"), f"{tag}: the gauge sits under the foe's health")
                    ink0 = await pg.evaluate("window.__wbink||0")
                    await pg.evaluate("(()=>{const d=TB.session.wb, x=WBSTRAIN.cur(d); if (x.crack>0) WBSTRAIN.mend(d,x); x.str=0.98; WBSTRAIN.hit(d,x,d.sess.ehpMax*0.05,'emberhand','spell:flames');})()")
                    await pg.wait_for_timeout(120)
                    lbl = await pg.evaluate("document.querySelector('#wbfx .wbcrackin b')?.textContent ?? null")
                    ok(lbl is not None, f"{tag}: a crack shows its cut-in")
                    ok(lbl == ("Pęknięty!" if lang == "pl" else "Cracked!"), f"{tag}: it says so ({lbl})")
                    ok(await pg.evaluate("!!document.querySelector('#tbf .wbstr.cracked')"), f"{tag}: the gauge flashes cracked")
                    await pg.wait_for_timeout(200)
                    hs = await pg.evaluate("[WBFX.stopped(), (window.__wbink||0) - %d, !!document.querySelector('#wbfx .wbcrackin.still')]" % ink0)
                    if RM: ok(not hs[0] and hs[1] == 0 and hs[2], f"{tag}: reduce motion: no hit-stop or strokes, a plain fade {hs}")
                    else: ok(hs[1] > 0, f"{tag}: the crack draws ink lines on the foe {hs}")
                    await shot("3a_crack")
                    await pg.wait_for_timeout(1100)
                # banners: raise the Bear banner (cut-in, roles change), open the sheet and change a role
                if not await pg.evaluate("TB.session.done"):
                    ok(await pg.evaluate("document.querySelectorAll('#tbf .wbban[data-wbx=ban]').length===3"), f"{tag}: three banners beside your bar")
                    await pg.evaluate("window.__wbcut=false; new MutationObserver((m,o)=>{ if(document.querySelector('#tbf .wbcut')){ window.__wbcut=true; o.disconnect(); } }).observe(document.body,{childList:true,subtree:true})")
                    await tap("#tbf .wbban[data-i='1']"); await pg.wait_for_timeout(250)
                    ok(await pg.evaluate("TB.session.done || (TB.session.wb.roles.bi===1 && TB.session.wb.roles.me==='shieldwall')"), f"{tag}: the Bear banner goes up (you: Shieldwall)")
                    cut = await pg.evaluate("window.__wbcut===true")
                    ok(cut or await pg.evaluate("TB.session.done"), f"{tag}: a cut-in shows the new roles")
                    if await pg.evaluate("!!document.querySelector('#tbf .wbcut')"): await shot("3b_banner")
                    await pg.wait_for_timeout(1200)
                    if not await pg.evaluate("TB.session.done"):
                        await tap("#tbf [data-wbx=sheet]"); await pg.wait_for_timeout(250)
                        ok(await pg.evaluate("!!document.querySelector('#tbf .wbsheet .wbtab')"), f"{tag}: the banner sheet opens")
                        ok(await pg.evaluate(INBOX, "#tbf .wbsheet .wbsheetin"), f"{tag}: the sheet fits the screen")
                        r0 = await pg.evaluate("TB.session.f.s.wbBan.list[2].roles.me")
                        await tap("#tbf .wbsheet [data-wbx=cyc][data-i='2'][data-key='me']"); await pg.wait_for_timeout(200)
                        r1 = await pg.evaluate("TB.session.f.s.wbBan.list[2].roles.me")
                        ok(r1 != r0, f"{tag}: tapping a role changes it ({r0} → {r1})")
                        await shot("3c_sheet")
                        await tap("#tbf [data-wbx=sheetx]"); await pg.wait_for_timeout(200)
                        ok(not await pg.evaluate("!!document.querySelector('#tbf .wbsheet')"), f"{tag}: the sheet closes")
                ok(await pg.evaluate(WIDE), f"{tag}: nothing scrolls sideways")
                # Auto plays the rest; the foe drops to 1 health
                if not await pg.evaluate("TB.session.done"):
                    await pg.evaluate(CLEAN)
                    await pg.evaluate(CLEAN); await pg.evaluate("document.querySelector('#tbf [data-wbx=auto]')?.click()"); await pg.wait_for_timeout(150)   # one script click: a toggle can't take a late real tap plus a fallback
                    for _ in range(10):
                        au = await pg.evaluate("[TB.session.wb.me.autoQ, !!document.querySelector('#tbf .wbme.auto'), TB.session.done]")
                        if au[1] or au[2]: break
                        await pg.wait_for_timeout(150)
                    ok(au[2] or (au[0] is True and au[1]), f"{tag}: Auto takes your next bar {au}")
                    await shot("4_auto")
                for _ in range(120):
                    if await pg.evaluate("!!TB.session?.done"): break
                    await pg.evaluate("(()=>{const s=TB.session; if(!s) return; s.f.ehp=Math.min(s.f.ehp,1); if(s.wb && s.wb.me && !s.wb.me.q.length) s.wb.me.autoQ=true; if (s.field) s.field.foes.forEach(x=>{x.hp=Math.min(x.hp,1)});})()")
                    await pg.evaluate(CLEAN); await pg.wait_for_timeout(250)
                ok(await pg.evaluate("!!TB.session?.done"), f"{tag}: the fight ends")
                card = False
                for _ in range(40):
                    if await pg.evaluate("!!document.querySelector('#tbf .c2res.on, #tbf .tbdone')"): card = True; break
                    await pg.wait_for_timeout(250)
                ok(card, f"{tag}: the way out shows")
                await shot("5_end")
                card = await pg.evaluate("(()=>{const c=document.querySelector('#tbf .c2res .c2rescard'); return c ? [c.dataset.wb||'', c.textContent] : null})()")
                ok(card is not None and card[0] == "1", f"{tag}: the result card shows the tally {card and card[1][:80]}")
                ok(card is not None and not any(w in card[1] for w in ["★", "Rank", "Grade", "Score", "Ocena", "Ranga", "Wynik"]), f"{tag}: no stars, grades, scores or ranks")
                await pg.evaluate(CLEAN)
                try: await pg.click("#tbf .tbdone", timeout=4000)
                except Exception: await pg.evaluate("document.querySelector('#tbf .tbdone')?.click()")
                await pg.wait_for_timeout(900)
                tl = await pg.evaluate("(()=>{const t=document.querySelector('#modal .wbtally'); return t ? t.textContent : ''})()")
                ok(("Czas walki" if lang == "pl" else "Fight time") in tl, f"{tag}: the rewards screen opens with the tally ({tl[:60]})")
                await shot("6_tally")
                ok(not errs, f"{tag}: no page errors {errs[:3]}")
                await ctx.close()
        await b.close()
    print("ALL OK" if not fails else f"{fails} FAILED")
    sys.exit(1 if fails else 0)
asyncio.run(main())
