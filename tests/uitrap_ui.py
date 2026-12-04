"""UI trap monkey test: can a player ever get STUCK?
Seeded random taps / swipes / Android back / Esc from many starting screens, and after every step:
  - no JS errors;
  - something on screen can still be tapped (visible buttons aren't all covered by an overlay);
  - the screen isn't empty of buttons (unless a scene/fight is animating);
  - the page didn't reload / drop to the title by itself;
  - a running fight or scene keeps drawing (not frozen);
and at the end of each run a "way out" check: back / Esc / a close-like button must lead back to the game
(no modal, menu, talk, fight or overlay left) within a few steps, like a player trying to get out.
Each start screen's top layer is also scrolled through: every button must be reachable after scrolling to it.

Usage: python3 uitrap_ui.py PORT          (node serve.js PORT first)
  CONF=0,1,..  which configs (default all 6: 360/412/1280 wide x campaign off/on)
  STEPS=24 SEEDS=1 START=name-substring  VERBOSE=1
Screenshots of traps go to SHOTS (default /tmp/uitrap), never into the repo."""
import asyncio, os, sys, json, random, hashlib
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from roadfight import open_fight

PORT = sys.argv[1] if len(sys.argv) > 1 else "8895"
OUT = os.environ.get("SHOTS", "/tmp/uitrap"); os.makedirs(OUT, exist_ok=True)
STEPS = int(os.environ.get("STEPS", "24")); SEEDS = int(os.environ.get("SEEDS", "1"))
ONLY_START = os.environ.get("START", ""); VERBOSE = os.environ.get("VERBOSE") == "1"
CONFS = [(360, 800, False), (412, 915, True), (1280, 800, False), (412, 915, False), (360, 800, True), (1280, 800, True)]
PICK = [int(x) for x in os.environ.get("CONF", "").split(",") if x.strip()] or list(range(len(CONFS)))
SETUP = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "qa_setup.js")).read()

traps = []   # (config, start, seed, kind, detail, log)
def trap(cfg, start, seed, kind, detail, log):
    traps.append((cfg, start, seed, kind, detail, list(log[-12:])))
    print(f"TRAP [{cfg}] {start} seed {seed}: {kind} — {detail}", flush=True)
    for l in log[-8:]: print("      " + l, flush=True)

# ---------- page-side helpers ----------
HELPERS = r"""
window.__ut = (() => {
  const SEL = 'button, [data-act], [data-tbx], [data-ix], [data-ncr], [data-tab], [role=button], a[href], input, select, textarea, .tab, .mi, .press, .dnode, .sc-skip, .dlg2-o, summary, label[for], [tabindex]:not([tabindex="-1"])';
  const SKIP = /delete|usu[nń]|wipe|reset|new character|nowa posta|log ?out|wyloguj|quit|wyjd[zź] z gry|to title|title screen|main menu|menu g[lł][oó]wne|ekran tytu|abandon|porzu[cć]|disband|rozwi[aą][zż]|leave clan|opu[sś][cć] klan|back ?up|kopi[aęe] zapas|restore|przywr[oó][cć]|sell all|sprzedaj wszystko|restart|uruchom ponownie|update now|zaktualizuj|aktualizuj teraz|install|zainstaluj|download|pobierz|\bsend\b|wy[sś]lij|polski|english|automatic|automatycznie|sign in|zaloguj|sign out|google|copy code|kopiuj kod|import|export|discord|github|privacy|prywatno/i;
  const vis = (e) => { const r = e.getBoundingClientRect(); if (r.width < 3 || r.height < 3) return false;
    if (r.bottom < 0 || r.right < 0 || r.top > innerHeight || r.left > innerWidth) return false;
    const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0 || s.pointerEvents === 'none') return false;
    if (e.closest('details:not([open])') && e.tagName !== 'SUMMARY') return false;
    return !e.disabled && e.getAttribute('aria-disabled') !== 'true'; };
  const label = (e) => ((e.innerText || e.value || e.title || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40) + (e.dataset.act ? ' [' + e.dataset.act + ']' : '') + (e.dataset.tbx ? ' {' + e.dataset.tbx + '}' : '') + (e.id ? ' #' + e.id : ''));
  const reach = (e) => { const r = e.getBoundingClientRect(); const x = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2));
    const t = document.elementFromPoint(x, y); return !!t && (t === e || e.contains(t) || t.contains(e) && t.closest(SEL) === e); };
  const IGNORE = '#bugbtn, #bugbtnmenu, #tkadd, .toast, #toast, .nf-toast';   // movable / passing things: not a wall
  const reachIgn = (e) => { if (reach(e)) return true; const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2;
    for (const t of document.elementsFromPoint(x, y)) { if (t.closest && t.closest(IGNORE)) continue; return t === e || e.contains(t); } return false; };
  const all = () => [...document.querySelectorAll(SEL)].filter(vis);
  const reachable = () => all().filter(reach);
  const safe = (e) => !SKIP.test(label(e) + ' ' + (e.dataset.c || '') + ' ' + (e.getAttribute('href') || '')) && !(e.tagName === 'A' && /^https?:/.test(e.getAttribute('href') || '')) && !(e.dataset && e.dataset.act === 'pref' && /lang/.test(e.dataset.k || ''));
  const S = () => (window.__dbg && window.__dbg.save && window.__dbg.save()) || null;
  const layers = () => ({
    title: !!document.querySelector('#title'), modal: document.querySelectorAll('#modal').length, sky: !!document.querySelector('#sky'),
    fight: !!document.querySelector('#tbf'), watch: !!document.querySelector('#tbwatch'), cg: !!document.querySelector('.cg-over') || (!S() && !!document.querySelector('#nm')),
    intro: !!document.querySelector('#introx:not(.away)'), talk: typeof DIALOGUE2 !== 'undefined' && DIALOGUE2.isOpen(),
    scene: typeof SCENES !== 'undefined' && !!SCENES.playing, hub: typeof MENUHUB !== 'undefined' && !!MENUHUB.isOpen,
    bug: typeof BUGREPORT !== 'undefined' && BUGREPORT.isOpen(), pause: typeof PAUSEM !== 'undefined' && PAUSEM.isOpen(),
    dun: !!document.querySelector('#dun'), mg: !!document.querySelector('#lockpick,#pickgame,#fishgame,#huntgame,#minegame,#smithgame,#craftgame,#xgame,#rct,#breach,#dwgame,.mg-over,#mgover,.cmg,.mcg'),
    lvl: !!document.querySelector('#lvlpick') || (typeof LEVELUP !== 'undefined' && !!LEVELUP.isOpen), hasS: !!S() });
  const isBase = () => { const l = layers(); if (l.title) return 'title';
    if (!l.hasS) return '';
    return !(l.modal || l.sky || l.fight || l.watch || l.cg || l.intro || l.talk || l.scene || l.hub || l.bug || l.pause || l.dun || l.mg || l.lvl) ? 'game' : ''; };
  const sig = () => { const l = layers(); const m = document.querySelector('#modal'); const top = topLayer();
    return JSON.stringify(l) + '|' + (m ? m.innerText.slice(0, 160) : '') + '|' + (top ? (top.id || top.getAttribute('class') || '').slice(0, 40) + top.innerText.length : '') + '|' + location.search; };
  const topLayer = () => { const pts = [[.5,.5],[.5,.25],[.5,.75],[.25,.5],[.75,.5]]; const votes = new Map();
    for (const [fx, fy] of pts) { let t = document.elementFromPoint(innerWidth * fx, innerHeight * fy); let top = null;
      for (let e = t; e && e !== document.body; e = e.parentElement) { const p = getComputedStyle(e).position; if (p === 'fixed' || p === 'absolute' && e.parentElement === document.body) top = e; }
      top = top || document.querySelector('#app') || document.body; votes.set(top, (votes.get(top) || 0) + 1); }
    let best = null, n = 0; for (const [e, v] of votes) if (v > n) { n = v; best = e; } return best; };
  const step = (kind, rnd) => {
    if (kind === 'tap') { const els = reachable().filter(safe); if (!els.length) return 'tap: nothing safe'; const e = els[Math.floor(rnd * els.length)]; const n = label(e); e.scrollIntoView({ block: 'nearest' }); (e.click ? e.click() : e.dispatchEvent(new MouseEvent('click', { bubbles: true }))); return 'tap ' + n; }
    if (kind === 'deep') { const top = topLayer() || document.body; const els = [...top.querySelectorAll(SEL)].filter((e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 2 && r.height > 2 && s.visibility !== 'hidden' && s.display !== 'none' && !e.disabled && safe(e); });
      if (!els.length) return 'deep: nothing'; const e = els[Math.floor(rnd * els.length)]; e.scrollIntoView({ block: 'center' }); const ok = reach(e); const n = label(e); if (ok) (e.click ? e.click() : e.dispatchEvent(new MouseEvent('click', { bubbles: true }))); return (ok ? 'deep-tap ' : 'deep-unreachable ') + n; }
    if (kind === 'back') { const r = window.__ui && window.__ui.back(); return 'back -> ' + r; }
    if (kind === 'scrolltop') { const sc = [...document.querySelectorAll('*')].filter((e) => e.scrollHeight > e.clientHeight + 20 && /(auto|scroll)/.test(getComputedStyle(e).overflowY)); for (const e of sc) e.scrollTop = rnd < .5 ? 0 : e.scrollHeight; return 'scroll ' + (rnd < .5 ? 'top' : 'bottom') + ' x' + sc.length; }
    return '?'; };
  const unreachableAfterScroll = () => { const top = topLayer(); if (!top) return [];
    const els = [...top.querySelectorAll('button, [data-act]')].filter((e) => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && s.display !== 'none' && s.visibility !== 'hidden' && !e.disabled && e.getAttribute('aria-disabled') !== 'true' && !e.closest('details:not([open])'); }).slice(0, 80);
    const lc = document.querySelector('#locs'); const locsOn = !!(lc && lc.querySelector('.ls') && lc.getBoundingClientRect().height > 200 && getComputedStyle(lc).display !== 'none');
    const bad = []; for (const e of els) { let good = false, inView = false, r = null;
      for (const blk of ['center', 'start', 'end', 'nearest']) { e.scrollIntoView({ block: blk }); r = e.getBoundingClientRect(); inView = r.top >= -1 && r.bottom <= innerHeight + 1; if (inView && reachIgn(e)) { good = true; break; } }
      if (!good && locsOn && !e.closest('#locs') && e.closest('#side')) continue;   // under the town's scene view (it has its own List button)
      if (!good) { const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); bad.push(label(e) + ' (covered by ' + (t ? (t.id ? '#' + t.id : (t.getAttribute('class')||'').slice(0, 30) || t.tagName) : 'nothing') + (inView ? '' : ', off-screen') + ')'); } }
    for (const e of document.querySelectorAll('*')) if (e.scrollTop) e.scrollTop = 0; return bad; };
  const canvasHash = () => { const c = [...document.querySelectorAll('#tbf canvas, .sc-over canvas, #scn canvas, canvas')].find((c) => c.width > 50 && c.getBoundingClientRect().width > 50); if (!c) return null;
    try { const x = c.getContext('2d'); if (!x) return 'gl'; const d = x.getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 997) h = (h * 31 + d[i]) | 0; return h; } catch (e) { return 'x'; } };
  const describe = () => { const top = topLayer(); const R = reachable(); return 'top=' + (top ? (top.id ? '#' + top.id : (top.getAttribute('class')||'').slice(0, 40)) : '-') + ' layers=' + JSON.stringify(layers()) + ' reachable=' + R.length + ' visible=' + all().length + ' e.g. ' + R.slice(0, 5).map(label).join(' | '); };
  const EXIT = /^(×|✕|✖|x|ok|okay|no|nie)$|\b(close|zamknij|back|wróć|wstecz|done|gotowe|continue|dalej|kontynuuj|leave|wyjdź|odejdź|move on|goodbye|ruszaj|cancel|anuluj|later|później|skip|pomiń|got it|rozumiem|flee|uciekaj|not now|nie teraz)\b|^[‹←]/i;
  const exitBtn = () => { const isX = (e) => EXIT.test((e.innerText || e.getAttribute('aria-label') || e.title || '').trim()) || /(^|[-_ ])(close|back|done|leave|skip|cancel|x)([-_ ]|$)/i.test((e.dataset.act || '') + ' ' + (e.getAttribute('class') || ''));
    const R = reachable().filter(safe); const hit = R.find(isX); if (hit) return hit;
    const top = topLayer(); if (!top) return null;   // a player scrolls down to find the way out
    for (const e of [...top.querySelectorAll(SEL)].filter((x) => safe(x) && !x.disabled && getComputedStyle(x).display !== 'none' && isX(x))) { e.scrollIntoView({ block: 'center' }); if (reach(e)) return e; }
    return null; };
  return { SEL, all, reachable, safe, layers, isBase, sig, step, unreachableAfterScroll, canvasHash, describe, exitBtn, topLayer, label };
})();"""

AUTO = "(()=>{const g=document.querySelector('#tbf .tbgrid')||document.querySelector('#tbf');if(!g)return;const b=document.createElement('button');b.dataset.tbx='autoall';g.append(b);b.click()})()"

FIGHT_START = """()=>{ document.querySelectorAll('#modal').forEach(m=>m.remove());
  try { const p=JSON.parse(localStorage.getItem('rotn_prefs')||'{}'); p.tbFast=true; localStorage.setItem('rotn_prefs', JSON.stringify(p)); } catch(e){}
  const S=window.__dbg.save(); G.setHealth(S,G.maxHealth(S)); S.dungeon=null; S.trip=null; S.encounter=null;
  S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; S.location=null; G.startTrip(S,'Riverwood',WORLD.places.Riverwood.slice(0,2));
  const d=ENC.byId.banditToll; S.trip.status='event'; S.trip.event={id:d.id,title:d.title,enc:true,...d.make(S,ENC.ctx(S))}; window.__dbg.openEvent(); }"""

PLACE = """(n)=>{ const S=window.__dbg.save(); S.trip=null; S.dungeon=null; S.encounter=null; S.location=n; [S.x,S.y]=WORLD.places[n]; if(!S.discovered.includes(n)) S.discovered.push(n); G.setHealth(S,G.maxHealth(S)); }"""

def starts(nc2):
    st = [
        ("map", "window.__ui.go('map')"),
        ("town:Whiterun", f"({PLACE})('Whiterun'); window.__ui.go('town')"),
        ("town:Riften", f"({PLACE})('Riften'); window.__ui.go('town')"),
        ("travel", "(()=>{const S=window.__dbg.save(); S.trip=null; S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; S.location=null; G.startTrip(S,'Riverwood',WORLD.places.Riverwood.slice(0,2)); window.__ui.go('map'); window.__ui.refresh();})()"),
        ("encounter", FIGHT_START.replace("()=>{", "(()=>{", 1) + ")()"),
        ("fight", "FIGHT"),
        ("dungeon", f"({PLACE})('Bleak Falls Barrow'); window.__dbg.save().cleared={{}}; window.__ui.go('map'); window.__ui.refresh(); setTimeout(()=>{{document.querySelectorAll('#modal').forEach(m=>m.remove()); (document.querySelector('#side [data-act=enter], [data-act=enter]')||{{click(){{}}}}).click()}},300)"),
        ("menuhub", "MENUHUB.open()"),
        ("pause", "PAUSEM.open()"),
        ("settings", "window.__ui.settings()"),
        ("bugreport", "BUGREPORT.open()"),
        ("guide", "window.__ui.guide()"),
        ("notes", "window.__ui.notes()"),
        ("message", "window.__dbg.message('A test card', 'Something happened. Close me.')"),
    ]
    st += [("screen:" + s, f"window.__ui.go({json.dumps(s)})") for s in SCREENS]
    if nc2:
        st += [
            ("scene", "SCENES.demo()"),
            ("talk", "(()=>{const S=window.__dbg.save(); const id=Object.keys(DIALOGUE2.TALKS||{})[0]; if(id) DIALOGUE2.open(S,id);})()"),
            ("gate", "(()=>{const S=window.__dbg.save(); try{const g=(GATES.active(S)||[])[0]; if(g){ const p=g.place||g.at; if(p&&WORLD.places[p]){S.location=p;[S.x,S.y]=WORLD.places[p];} GATES.enter(S,g.id||g);} }catch(e){console.warn('gate start '+e)} window.__ui.refresh();})()"),
            ("letter", "(()=>{const S=window.__dbg.save(); try{NCSTORY.giveLetter(S)}catch(e){} window.__ui.jump({tab:'log', jtab:'misc'});})()"),
        ]
    return st

SCREENS = []

async def new_page(b, w, h, nc2, tag):
    touch = w < 800
    ctx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=1, has_touch=touch, is_mobile=touch)
    pg = await ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)[:240]))
    pg.on("console", lambda m: errs.append("console: " + m.text[:240]) if m.type == "error" and "favicon" not in m.text and "net::" not in m.text and "Failed to load resource" not in m.text else None)
    pg.on("dialog", lambda d: asyncio.ensure_future(d.dismiss()))
    await pg.add_init_script("try { localStorage.setItem('rotn_prefs', JSON.stringify({ tbFast: true, tips: false })); } catch (e) {}")
    await pg.goto(f"http://127.0.0.1:{PORT}/index.html?locscene&net=bc&notut{'&nc2=1' if nc2 else ''}&p=ut{tag}")
    await pg.wait_for_selector(".press", timeout=30000); await pg.wait_for_timeout(600)
    await pg.evaluate(HELPERS)
    return ctx, pg, errs

async def ensure_helpers(pg):
    if not await pg.evaluate("!!window.__ut"): await pg.evaluate(HELPERS)

async def way_out(pg, cfg, start, seed, log):
    """try to get back to the game like a player: back, Esc, then a close-like button; fights: let them finish"""
    seen_sigs = []
    for i in range(22):
        await ensure_helpers(pg)
        base = await pg.evaluate("__ut.isBase()")
        if base: return base
        L = await pg.evaluate("__ut.layers()")
        if L["fight"]:
            d = await pg.query_selector("#tbf [data-tbx=done]")
            if d: await pg.evaluate("document.querySelector('#tbf [data-tbx=done]').click()"); log.append("way-out: fight Done")
            else: await pg.evaluate(AUTO); log.append("way-out: fight auto")
            for _ in range(80):
                await pg.wait_for_timeout(400)
                if not await pg.query_selector("#tbf") or await pg.query_selector("#tbf [data-tbx=done]"): break
            continue
        s0 = await pg.evaluate("__ut.sig()")
        if i % 3 == 0:
            r = await pg.evaluate("window.__ui && window.__ui.back()"); log.append(f"way-out: back -> {r}")
        elif i % 3 == 1:
            await pg.keyboard.press("Escape"); log.append("way-out: Esc")
        else:
            lbl = await pg.evaluate("(()=>{const e=__ut.exitBtn(); if(!e) return null; const n=__ut.label(e); (e.click?e.click():e.dispatchEvent(new MouseEvent('click',{bubbles:true}))); return n;})()")
            if lbl is None:   # no obvious exit: a player taps the first safe button on the top layer
                lbl = await pg.evaluate("(()=>{const t=__ut.topLayer(); const e=__ut.reachable().filter(__ut.safe).find(x=>!t||t.contains(x)); if(!e) return null; const n=__ut.label(e); (e.click?e.click():e.dispatchEvent(new MouseEvent('click',{bubbles:true}))); return 'poke '+n;})()")
            log.append(f"way-out: {lbl}")
        await pg.wait_for_timeout(450)
        s1 = await pg.evaluate("__ut.sig()") if await pg.evaluate("!!window.__ut") else "reloaded"
        seen_sigs.append(s0 == s1)
    desc = await pg.evaluate("__ut.describe()") if await pg.evaluate("!!window.__ut") else "no helpers"
    shot = f"{OUT}/trap_{cfg}_{start.replace(':', '_')}_{seed}.png"
    try: await pg.screenshot(path=shot)
    except Exception: pass
    trap(cfg, start, seed, "no way out", desc + f" (shot {shot})", log)
    return ""

async def to_base(pg):
    """hard reset between runs (not part of the check)"""
    await pg.evaluate("""()=>{ try{ if(typeof SCENES!=='undefined'&&SCENES.playing) SCENES.stop(); }catch(e){}
      try{ if(typeof DIALOGUE2!=='undefined') DIALOGUE2.close(); }catch(e){} try{ MENUHUB.close() }catch(e){} try{ PAUSEM.isOpen()&&PAUSEM.close() }catch(e){}
      try{ BUGREPORT.isOpen()&&BUGREPORT.close() }catch(e){} try{ LOCINTRO.close() }catch(e){} try{ MAPSHEET.isOpen()&&MAPSHEET.close() }catch(e){} try{ LOCSCREEN.closeSheet() }catch(e){}
      try{ if(typeof LEVELUP!=='undefined'&&LEVELUP.isOpen) LEVELUP.close() }catch(e){}
      try{ if(typeof TB!=='undefined'&&TB.open&&TB.flee) TB.flee() }catch(e){}
      document.querySelectorAll('#modal,.cg-over,#lockpick,#pickgame,#fishgame,#huntgame,#minegame,#smithgame,#craftgame,#xgame,#rct,#lvlpick,.mcg').forEach(e=>e.remove());
      try{ window.__ui.closeMenu() }catch(e){} const S=window.__dbg.save(); if(S){ S.dungeon=null; S.trip=null; S.encounter=null; G.setHealth(S,G.maxHealth(S)); S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; }
      try{ window.__ui.go('map') }catch(e){} }""")
    if await pg.query_selector("#tbf"):
        await pg.evaluate(AUTO)
        for _ in range(60):
            await pg.wait_for_timeout(400)
            if await pg.query_selector("#tbf [data-tbx=done]"): await pg.evaluate("document.querySelector('#tbf [data-tbx=done]').click()")
            if not await pg.query_selector("#tbf"): break
    await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
    await pg.wait_for_timeout(200)

async def recover_page(pg, errs):
    """the page went to the title or reloaded: continue the hero"""
    for _ in range(3):
        if await pg.query_selector(".press"):
            await pg.click(".press"); await pg.wait_for_timeout(500)
        c = await pg.query_selector(".mi[data-t=continue]")
        if c: await c.click(); await pg.wait_for_timeout(1500)
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save())"): break
    await ensure_helpers(pg); await pg.evaluate("window.__utMark=1")

async def run(pg, errs, cfg, w, start, js, seed, steps, nc2):
    rnd = random.Random(f"{cfg}|{start}|{seed}")
    log = []; e0 = len(errs)
    await ensure_helpers(pg); await to_base(pg)
    try:
        if js == "FIGHT":
            okf = await open_fight(pg, FIGHT_START)
            if not okf: log.append("fight didn't open")
        else:
            await pg.evaluate(js)
    except Exception as e:
        log.append("start failed: " + str(e)[:160])
    await pg.wait_for_timeout(500)
    await ensure_helpers(pg)
    # every button on the start screen's top layer is reachable once scrolled to
    if seed == 0:
        bad = await pg.evaluate("__ut.unreachableAfterScroll()")
        if bad: await pg.wait_for_timeout(1200); bad = await pg.evaluate("__ut.unreachableAfterScroll()")   # a panel sliding in covers things for a moment
        if bad:
            shot = f"{OUT}/reach_{cfg}_{start.replace(':', '_')}.png"
            try: await pg.screenshot(path=shot)
            except Exception: pass
        if bad: trap(cfg, start, seed, "buttons can't be reached", "; ".join(bad[:6]) + (f" (+{len(bad)-6})" if len(bad) > 6 else ""), log)
    for i in range(steps):
        if not await pg.evaluate("!!window.__utMark"):
            trap(cfg, start, seed, "page reloaded", "the page reloaded by itself", log); await recover_page(pg, errs); return
        await ensure_helpers(pg)
        L = await pg.evaluate("__ut.layers()")
        r = rnd.random()
        if L["fight"] and r < 0.25:
            act = "fight auto"; await pg.evaluate(AUTO)
        elif r < 0.62: act = await pg.evaluate("(r)=>__ut.step('tap', r)", rnd.random())
        elif r < 0.72: act = await pg.evaluate("(r)=>__ut.step('deep', r)", rnd.random())
        elif r < 0.80:
            x, y = rnd.randrange(5, w - 5), rnd.randrange(5, (await pg.evaluate("innerHeight")) - 5)
            await pg.mouse.click(x, y); act = f"tap at {x},{y}"
        elif r < 0.86:
            act = await pg.evaluate("(r)=>__ut.step('scrolltop', r)", rnd.random())
            if w < 800:
                y0 = rnd.randrange(200, 600); await pg.mouse.move(w // 2, y0); await pg.mouse.down(); await pg.mouse.move(w // 2 + rnd.randrange(-150, 150), y0 - rnd.randrange(-250, 250), steps=4); await pg.mouse.up(); act += " + swipe"
        elif r < 0.95: act = await pg.evaluate("(r)=>__ut.step('back', r)", rnd.random())
        else: await pg.keyboard.press("Escape"); act = "Esc"
        log.append(f"{i:02d} {act}")
        if VERBOSE: print(f"   [{cfg}] {start}#{seed} {log[-1]}", flush=True)
        await pg.wait_for_timeout(rnd.choice([180, 260, 400]))
        if len(errs) > e0:
            for e in errs[e0:]: trap(cfg, start, seed, "JS error", e, log)
            e0 = len(errs)
        if not await pg.evaluate("!!window.__utMark"):
            if await pg.query_selector("#title, .press"):
                trap(cfg, start, seed, "dropped to title", "the game left to the title screen / reloaded", log)
            await recover_page(pg, errs); return
        await ensure_helpers(pg)
        st = await pg.evaluate("(()=>{const L=__ut.layers(); return {L, v:__ut.all().length, r:__ut.reachable().length};})()")
        L = st["L"]
        if st["v"] > 0 and st["r"] == 0:
            await pg.wait_for_timeout(900)   # a closing animation can cover everything for a moment
            st = await pg.evaluate("(()=>({v:__ut.all().length, r:__ut.reachable().length}))()")
            if st["v"] > 0 and st["r"] == 0:   # a "tap anywhere to go on" overlay is fine if a tap on it does something
                s0 = await pg.evaluate("__ut.sig()"); await pg.mouse.click(w // 2, (await pg.evaluate("innerHeight")) // 2); await pg.wait_for_timeout(700)
                if await pg.evaluate("!!window.__utMark") and await pg.evaluate("!!window.__ut") and await pg.evaluate("__ut.sig()") != s0:
                    log.append(f"{i:02d}+ tap-anywhere overlay closed by a tap"); continue
                trap(cfg, start, seed, "everything covered", await pg.evaluate("__ut.describe()"), log)
                await way_out(pg, cfg, start, seed, log); return
        if st["v"] == 0 and not (L["scene"] or L["fight"]):
            await pg.wait_for_timeout(1500)
            if await pg.evaluate("__ut.all().length") == 0:
                trap(cfg, start, seed, "no buttons at all", await pg.evaluate("__ut.describe()"), log)
                await way_out(pg, cfg, start, seed, log); return
        if L["fight"] and i % 6 == 5:   # the fight scene keeps drawing (frozen-time bug)
            h0 = await pg.evaluate("__ut.canvasHash()"); await pg.wait_for_timeout(1300); h1 = await pg.evaluate("__ut.canvasHash()")
            if h0 is not None and h0 == h1 and h0 not in ("gl", "x") and await pg.query_selector("#tbf") and not await pg.query_selector("#tbf [data-tbx=done]") and not await pg.query_selector("#modal"):
                trap(cfg, start, seed, "fight frozen", "the fight scene didn't change in 1.3 s", log)
    res = await way_out(pg, cfg, start, seed, log)
    print(f"   [{cfg}] {start}#{seed}: {steps} steps, way out -> {res or 'NONE'}", flush=True)
    if res == "title":
        log.append("way-out ended on the title"); await recover_page(pg, errs)

async def make_hero(pg, tag):
    await pg.click(".press"); await pg.wait_for_timeout(300)
    await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(500)
    for _ in range(40):
        if await pg.query_selector("#nm"): break
        sk = await pg.query_selector(".sc-skip, #ixcold .sc-skip")
        if sk:
            try: await sk.click(timeout=1000)
            except Exception: pass
        await pg.wait_for_timeout(300)
    await pg.fill("#nm", "Trap"); await pg.click("#begin"); await pg.wait_for_timeout(2000)
    for _ in range(25):
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save())"): break
        await pg.wait_for_timeout(300)
    await ensure_helpers(pg)

async def regressions(pg, cfg, w):
    """the traps this test found, checked directly"""
    await to_base(pg)
    # 1) a long window keeps its Close button on screen (Herbalist's notes: Close used to sit below 100+ rows)
    await pg.evaluate("window.__ui.go('town')"); await pg.wait_for_timeout(600)
    opened = await pg.evaluate("(()=>{ const b=document.querySelector('[data-act=gnotes]'); if(!b) return false; b.click(); return true; })()")
    if opened:
        await pg.wait_for_timeout(500)
        vis = await pg.evaluate("(()=>{ const c=document.querySelector('#modal [data-act=close]'); if(!c) return 'no close'; const r=c.getBoundingClientRect(); return r.bottom<=innerHeight+1 && r.top>=0 && (document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)||{}).closest?.('[data-act=close]')===c ? 'ok' : 'off-screen at '+Math.round(r.top); })()")
        if vis != "ok": trap(cfg, "regress:notes", 0, "Close not in view", vis, [])
        await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
    # 2) the bug button moves off content scrolled under it (Items menu: it sat on the category tabs)
    await to_base(pg); await pg.evaluate("window.__ui.go('@items')"); await pg.wait_for_timeout(700)
    await pg.evaluate("(()=>{ for (const e of document.querySelectorAll('#sky, #sky *')) if (e.scrollHeight > e.clientHeight + 20) { e.scrollTop = 40; e.scrollTop = 0; } })()")
    await pg.wait_for_timeout(2200)
    over = await pg.evaluate("""(()=>{ const bb=document.getElementById('bugbtn'); if(!bb||!bb.getClientRects().length) return null; const a=bb.getBoundingClientRect();
      return [...document.querySelectorAll('#sky button, #sky [data-act]')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>2 && r.right>a.left+4 && r.left<a.right-4 && r.bottom>a.top+4 && r.top<a.bottom-4;}).map(e=>(e.innerText||e.dataset.act||'').trim().slice(0,30)); })()""")
    if over: trap(cfg, "regress:bugbtn", 0, "bug button on a button", ", ".join(over[:4]), [])
    # 3) PC: the map's "in reach" card stays over the map, clear of Hunt / Sneak and the side panel
    if w >= 900:
        await to_base(pg); await pg.evaluate("window.__ui.go('places')"); await pg.wait_for_timeout(2200)
        bad = await pg.evaluate("""(()=>{ const g=document.querySelector('#gnear'); if(!g||!g.innerHTML.trim()) return null; const a=g.getBoundingClientRect(); const out=[];
          for (const sel of ['.mapbtns', '#side']) { const e=document.querySelector(sel); if(!e) continue; const r=e.getBoundingClientRect(); if (r.width && r.right>a.left+2 && r.left<a.right-2 && r.bottom>a.top+2 && r.top<a.bottom-2) out.push(sel); } return out; })()""")
        if bad: await pg.screenshot(path=f"{OUT}/regress_gnear_{cfg}.png"); bad = bad and await pg.evaluate("(()=>{const g=document.querySelector('#gnear'); return g.getAttribute('style')+' '+JSON.stringify(g.getBoundingClientRect())})()")
        if bad: trap(cfg, "regress:gnear", 0, "map card overlaps", ", ".join(bad), [])
    await to_base(pg)

async def config(b, ci):
    w, h, nc2 = CONFS[ci]; cfg = f"{w}{'nc' if nc2 else ''}"
    print(f"== config {cfg}", flush=True)
    ctx, pg, errs = await new_page(b, w, h, nc2, cfg)
    # 1) title + character creation, monkeyed (a fresh player poking around before the game starts)
    log = []
    for i in range(10):
        act = await pg.evaluate("(r)=>__ut.step('tap', r)", random.Random(f"{cfg}title{i}").random())
        log.append(f"title {i:02d} {act}"); await pg.wait_for_timeout(350); await ensure_helpers(pg)
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save())"): break
    if errs: [trap(cfg, "title", 0, "JS error", e, log) for e in errs]; errs.clear()
    # back to a clean title, then a real hero
    await pg.goto(f"http://127.0.0.1:{PORT}/index.html?locscene&net=bc&notut{'&nc2=1' if nc2 else ''}&p=ut{cfg}b"); await pg.wait_for_selector(".press", timeout=30000)
    await pg.wait_for_timeout(500); await make_hero(pg, cfg)
    # 2) a FRESH hero (features still locked, campaign cards) for a few runs
    await pg.evaluate("window.__utMark=1")
    for name, js in [("fresh:map", "window.__ui.go('map')"), ("fresh:hub", "MENUHUB.open()"), ("fresh:journal", "window.__ui.jump({tab:'log'})")]:
        if ONLY_START and ONLY_START not in name: continue
        await run(pg, errs, cfg, w, name, js, 0, STEPS, nc2)
    # 3) an old, levelled hero with everything open: every screen
    await pg.evaluate(SETUP)
    global SCREENS
    SCREENS = await pg.evaluate("(()=>{try{return MENUS.GROUPS.flatMap(g=>g[3].map(s=>s[0]))}catch(e){return []}})()")
    try: await regressions(pg, cfg, w)
    except Exception as e: trap(cfg, "regressions", 0, "test error", str(e).splitlines()[0][:200], [])
    for name, js in starts(nc2):
        if ONLY_START and ONLY_START not in name: continue
        for seed in range(SEEDS):
            try: await run(pg, errs, cfg, w, name, js, seed, STEPS, nc2)
            except Exception as e:
                trap(cfg, name, seed, "test error", str(e).splitlines()[0][:200], [])
                try:
                    if not await pg.evaluate("!!(window.__dbg && window.__dbg.save())"): await recover_page(pg, errs)
                except Exception: pass
    await ctx.close()

async def main():
    async with async_playwright() as p:
        exe = os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)
        b = await (p.chromium.launch(executable_path=exe, args=["--no-sandbox"]) if exe else p.chromium.launch(args=["--no-sandbox"]))
        for ci in PICK: await config(b, ci)
        await b.close()
    print(f"\n{len(traps)} trap(s)")
    kinds = {}
    for t in traps: kinds[t[3]] = kinds.get(t[3], 0) + 1
    for k, n in kinds.items(): print(f"  {k}: {n}")
    print("RESULT " + ("OK" if not traps else "TRAPS"))
    sys.exit(1 if traps else 0)

asyncio.run(main())
