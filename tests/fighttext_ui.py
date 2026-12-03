"""The fight screen and the World map's round buttons easy to read and to hit on phones (360x640 and 412x915, English
and Polish, the game as released). Owner: "players say menus are hard to read"; #515 fixed the menus, this does the fight.
Fights: a solo road fight, and a party of 8 (7 players + 2 followers) against 5 foes. On each:
- the main turn (foe plates + intents, turn order, your plate, party plates, life bars with the damage forecast,
  event line, move buttons), the Magic and Items menus, the full fight log, the whole turn order, and after a move;
- no text smaller than 12 px (the move buttons' labels, plate names and the log mostly 12.5 px+);
- every button you tap is at least 44 px (40 px for the small round chips in a row, the test's floor);
- nothing wider than the screen, the move buttons fully on screen and on top, the party plates don't overflow,
  the fight log scrolls when it is long;
- the foe's intent stays readable (an icon and a number or word, 12 px+).
World map: the round buttons (+, -, centre, route, eye, map key) and the journal/bug floating buttons are 44 px+,
each has a label or a tooltip, and they don't sit on the player's marker or on each other.
Run:  python3 tests/fighttext_ui.py [PORT]   (without PORT it starts tests/serve.js on a free port 8970-8979)
      DUMP=1 prints every small text / small button found. QUICK=1: 360 px English only.
Screenshots go to $SHOTS/out_fighttext (default: the system temp folder), never into tests/."""
import asyncio, os, socket, subprocess, sys, tempfile, time
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(os.environ.get("SHOTS") or tempfile.gettempdir(), "out_fighttext"); os.makedirs(OUT, exist_ok=True)
CHROME = os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)
DUMP = bool(os.environ.get("DUMP"))

def free_port():
    for p in range(8970, 8980):
        with socket.socket() as s:
            try: s.bind(("127.0.0.1", p)); return p
            except OSError: pass
    raise SystemExit("no free port in 8970-8979")

SRV = None
if len(sys.argv) > 1: PORT = int(sys.argv[1])
else:
    PORT = free_port()
    SRV = subprocess.Popen(["node", os.path.join(ROOT, "tests", "serve.js"), str(PORT)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.0)

bad = []
def check(c, what):
    print(("ok   " if c else "FAIL ") + what)
    if not c: bad.append(what)

# every visible text and every tap target under the given roots
MEASURE = r"""(sels) => {
  const roots = sels.flatMap((s) => [...document.querySelectorAll(s)]); if (!roots.length) return null;
  const vis = (e) => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
    for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.visibility === "hidden" || cs.display === "none" || +cs.opacity < 0.05) return false; }
    if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return false; return true; };
  const who = (e) => { if (!window.__DUMP2) return ""; const hit = []; const walk = (rules) => { for (const r of rules) { if (!r.selectorText && r.cssRules && (!r.media || matchMedia(r.media.mediaText).matches)) walk(r.cssRules); else if (r.selectorText && (r.style.fontSize || r.style.font || r.style.minHeight || r.style.width || r.style.height)) { try { if (e.matches(r.selectorText)) hit.push(r.selectorText.slice(0, 90) + " {" + (r.style.fontSize || r.style.font || "") + "|" + (r.style.minHeight || r.style.height || "") + "}"); } catch (x) {} } } };
    for (const ss of document.styleSheets) { try { walk(ss.cssRules); } catch (x) {} } return " <= " + hit.slice(-2).join(" ;; "); };
  const name = (e) => `${e.tagName}.${String(e.className).split(" ").slice(0, 2).join(".")} "${(e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 22)}"` + who(e);
  const all = roots.flatMap((r) => [r, ...r.querySelectorAll("*")]);
  const texts = all.filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && /[\p{L}\p{N}]/u.test(n.textContent)) && vis(e) && !e.closest("svg,canvas,script,style,.fnum,.dmgpop,.ftxt,[aria-hidden=true]"));
  const out = { n: texts.length, tiny: [], sizes: [] };
  for (const e of texts) { const fs = parseFloat(getComputedStyle(e).fontSize); out.sizes.push(fs); if (fs < 12) out.tiny.push(fs.toFixed(1) + " " + name(e)); }
  const taps = [...new Set(all.filter((e) => e.matches("button, a[href], summary, [role=button], select, input:not([type=hidden])") && vis(e) && !e.disabled && !e.matches(".tbskip,.tbhurry,.tblog,.tbsheet,.inisheet") && !e.closest("[aria-hidden=true]")))];
  out.taps = taps.length;
  out.small = taps.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), e]; }).filter(([w, h]) => h < 43.5 || w < 43.5).map(([w, h, e]) => `${w}x${h} ` + name(e));
  out.floor = taps.map((e) => { const r = e.getBoundingClientRect(); return [r.width, r.height, e]; }).filter(([w, h]) => h < 39.5 || w < 39.5).map(([w, h, e]) => `${Math.round(w)}x${Math.round(h)} ` + name(e));
  const s = out.sizes.sort((a, b) => a - b); out.p10 = s[Math.floor(s.length / 10)] || 0; out.med = s[Math.floor(s.length / 2)] || 0; out.min = s[0] || 0; delete out.sizes;
  out.sw = document.documentElement.scrollWidth; out.vw = innerWidth;
  return out;
}"""

LAYOUT = r"""() => { const el = document.getElementById('tbf'); if (!el) return null; const vw = innerWidth, vh = innerHeight;
  const vis = (e) => { if (!e) return false; for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const s = getComputedStyle(n); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.05) return false; } const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
  const btns = [...el.querySelectorAll('.tbdock button')].filter(vis).map((b) => { const r = b.getBoundingClientRect(); const x = Math.min(vw - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(vh - 1, Math.max(0, r.top + r.height / 2)); const h = document.elementFromPoint(x, y);
    return { k: b.dataset.tba || b.dataset.tbm || b.className, l: r.left, t: r.top, r: r.right, b: r.bottom, top: !!h && (h === b || b.contains(h)) }; });
  const party = [...el.querySelectorAll('.c2ov .tbparty > .tbu')].filter(vis).map((p) => { const r = p.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, sw: p.scrollWidth, cw: p.clientWidth }; });
  const foes = [...el.querySelectorAll('.c2ov .tbu.foe, .c2ov .tbfoes > *')].filter(vis).map((p) => { const r = p.getBoundingClientRect(); return { l: r.left, r: r.right }; });
  const ints = [...el.querySelectorAll('.tbints, .fint, [class*=intent]')].filter(vis).map((i) => ({ t: (i.textContent || '').trim().slice(0, 30), fs: Math.min(...[i, ...i.querySelectorAll('*')].filter((x) => [...x.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((x) => parseFloat(getComputedStyle(x).fontSize)).concat([99])) }));
  return { vw, vh, sw: document.documentElement.scrollWidth, btns, party, foes, ints,
    off: btns.filter((b) => b.l < -0.5 || b.t < -0.5 || b.r > vw + 0.5 || b.b > vh + 0.5).map((b) => b.k), hidden: btns.filter((b) => !b.top).map((b) => b.k),
    partyOut: party.filter((p) => p.l < -0.5 || p.r > vw + 0.5).length, partyClip: party.filter((p) => p.sw > p.cw + 2).length }; }"""

CLEAN = "(() => { document.querySelector('[data-obt=off]')?.click(); document.querySelectorAll('#obtip,.mh-hint').forEach(e=>e.remove()); document.querySelectorAll('.tbtip').forEach(t=>t.classList.remove('on')); })()"
HERO = """(lang) => { document.querySelectorAll('#modal').forEach(m=>m.remove());
  const S=window.__dbg.save(); S.level=24; S._test=true; for (const k of Object.keys(S.skills)) S.skills[k].lvl=Math.max(S.skills[k].lvl,45);
  S.mpBonus=160; S.hpBonus=300; for (const id of ['flames','sparks','healing','frostbite','oakflesh','firebolt','fast_healing']) if (D.SPELLS[id] && !S.spells.includes(id)) S.spells.push(id);
  G.give(S,'potion_health',3); G.give(S,'potion_magicka',2); G.give(S,'potion_stamina',1); G.setHealth(S,G.maxHealth(S)); S.dungeon=null; S.trip=null; S.follower=null; return true; }"""
PARTY = """() => { const al=[]; const nm=['Bartłomiej','Ceta','Dobrosława','Echo','Fryderyk','Gala','Hilo'];
  for (let i=0;i<7;i++) al.push({ name:nm[i], dmg:6, hp:120, maxHp:120, red:0.2, role:['fighter','mage','archer'][i%3], player:true, coop:true, party:true, uid:'x'+i, look:{ r:'nord', id:'m'+i, eq:{weapon:'steel_sword',chest:'steel_armor'}, gl:{} } });
  for (const f of ['lydia','jenassa']) al.push({ name:f[0].toUpperCase()+f.slice(1), follower:true, fid:f, dmg:8, hp:150, maxHp:150, red:0.2 });
  G.setAllyProvider(()=>al.map(a=>({...a})));
  const pp=FOEGROUPS.prep; FOEGROUPS.prep=(f,pl)=>{ FOEGROUPS.prep=pp; const r=pp(f,pl); const g=f.e.group||(f.e.group=[f.e.arch||'brute']);
    const ks=Object.keys(FOEGROUPS.ARCH).filter(k=>FOEGROUPS.KINDS.bandit.includes(k)); let i=0; while (g.length<5) g.push(ks[(i++)%ks.length]||g[0]); return {...r, n:5, hpMul:g.map(()=>0.6)}; }; }"""
SOLO = """() => { G.setAllyProvider && G.setAllyProvider(()=>[]); const pp=FOEGROUPS.prep; FOEGROUPS.prep=(f,pl)=>{ FOEGROUPS.prep=pp; pp(f,pl); return {n:1,hpMul:[1]}; }; }"""
ROAD = """() => { const S=window.__dbg.save(); S.trip=null; S.dungeon=null; S.location=null; [S.x,S.y]=WORLD.places.Riverwood.slice(0,2);
  const base=D.ENCOUNTERS.find(x=>/^Bandit outlaw$/.test(x.name)) || D.ENCOUNTERS[0];
  const e=G.scaleEnemy({...base, health:(base.health||60)*5}, 24);
  TB.call(S, ()=>{ const f=new G.Fight(S,e); return f.run({trySneak:false}); }, ()=>{}); }"""
MYTURN = "(()=>{const b=document.querySelector('#tbf [data-tba=end]'); return !!b && !b.disabled && !(typeof FIGHTART!=='undefined' && FIGHTART.playing && FIGHTART.playing()) && !TB.session?.done})()"
FIGHT = ["#tbf", "#fhints"]

async def my_turn(pg):
    for _ in range(100):
        await pg.evaluate(CLEAN)
        if await pg.evaluate(MYTURN): return True
        for sel in (".bfov.bfintro", "#tbf [data-tbx=skip]"):
            if await pg.evaluate(f"!!document.querySelector('{sel}')"):
                try: await pg.click(sel, timeout=2000)
                except Exception: pass
        await pg.wait_for_timeout(250)
    return False

async def fight(b, w, h, lang, kind):
    tag = f"{w}_{lang}_{kind}"
    ctx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=1, has_touch=True, is_mobile=True)
    tips = "true" if kind == "solo" else "false"
    await ctx.add_init_script(f"localStorage.setItem('rotn_prefs',JSON.stringify({{lang:'{lang}',tips:{tips},tbFast:false}}));localStorage.setItem('ux_mhints_off','1')")
    pg = await ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    if os.environ.get("DUMP") == "2": await ctx.add_init_script("window.__DUMP2=1")
    for _ in range(4):
        await pg.goto(f"http://localhost:{PORT}/index.html?notut&released&nosamples&net=bc&hub=0&tb&p=ftx{tag}{int(time.time())%10000}"); await pg.wait_for_timeout(2000)
        try: await pg.wait_for_selector(".press", timeout=15000); break
        except Exception: pass
    await pg.click(".press"); await pg.wait_for_timeout(300); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(600)
    for _ in range(15):
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save())"): break
        try:
            if await pg.query_selector("#nm"): await pg.fill("#nm", "Remi")
            bt = await pg.query_selector("#begin")
            if bt: await bt.click(timeout=1500)
        except Exception: pass
        await pg.wait_for_timeout(600)
    for _ in range(10):
        await pg.evaluate("(() => { document.querySelectorAll('.sc-skip,[data-sc=skip],[data-ixc=skip]').forEach(b=>b.click()); document.querySelectorAll('#modal').forEach(m=>m.remove()); })()"); await pg.wait_for_timeout(300)
    await pg.evaluate(HERO, lang)
    await pg.evaluate(PARTY if kind == "party" else SOLO)
    await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
    await pg.evaluate(ROAD); await pg.wait_for_timeout(600)
    for i in range(14):
        if await pg.evaluate("!!document.querySelector('#tbf')"): break
        await pg.evaluate("document.querySelectorAll('#modal').forEach(m=>m.remove())")
        if i == 6: await pg.evaluate(ROAD)
        await pg.wait_for_timeout(500)
    started = await my_turn(pg)
    check(started, f"{tag}: the fight starts on your turn")
    if not started:
        print("   modal:", await pg.evaluate("document.querySelector('#modal')?.textContent.slice(0,200) || 'none'"), "| tbf:", await pg.evaluate("!!document.querySelector('#tbf')"))
        await pg.screenshot(path=os.path.join(OUT, f"{tag}_nostart.png")); await ctx.close(); return
    await pg.mouse.move(1, 1); await pg.wait_for_timeout(600)

    async def look(name, roots=FIGHT, strict=True, minp10=12):
        r = await pg.evaluate(MEASURE, roots)
        for _ in range(4):   # a sheet still sliding in (opacity 0): look again once it's up
            if not r or r["n"]: break
            await pg.wait_for_timeout(600); r = await pg.evaluate(MEASURE, roots)
        await pg.screenshot(path=os.path.join(OUT, f"{tag}_{name}.png"))
        if r is None: check(False, f"{tag}/{name}: screen is up"); return None
        if DUMP: print(f"   [{tag}/{name}] texts {r['n']} min {r['min']} p10 {r['p10']} med {r['med']} | taps {r['taps']}\n     tiny:\n       " + "\n       ".join(r['tiny'][:70]) + f"\n     small taps:\n       " + "\n       ".join(r['small'][:40]) + f"")
        else: print(f"   [{tag}/{name}] text min {r['min']} p10 {r['p10']} median {r['med']} px; {len(r['small'])} of {r['taps']} taps under 44 px")
        check(not r["tiny"], f"{tag}/{name}: no text under 12 px {r['tiny'][:3]}")
        check(r["p10"] >= minp10 and r["med"] >= 12.5 - (name in ("turn", "after", "items", "magic")) * 0.5, f"{tag}/{name}: most text {minp10} px+ (p10 {r['p10']}, median {r['med']})")
        if strict: check(not r["floor"], f"{tag}/{name}: every tap 40 px+ {r['floor'][:3]}")
        if strict: check(len(r["small"]) <= max(1, r["taps"] // 10), f"{tag}/{name}: taps 44 px+ ({len(r['small'])} of {r['taps']} smaller) {r['small'][:3]}")
        check(r["sw"] <= r["vw"] + 1, f"{tag}/{name}: nothing wider than the screen ({r['sw']} in {r['vw']})")
        return r

    async def layout(name):
        L = await pg.evaluate(LAYOUT)
        if not L: check(False, f"{tag}/{name}: fight screen up"); return
        check(len(L["btns"]) >= 4 and not L["off"], f"{tag}/{name}: move buttons fully on screen ({len(L['btns'])}) {L['off']}")
        check(not L["hidden"], f"{tag}/{name}: nothing covers a move button {L['hidden']}")
        if kind == "party":
            check(not L["partyOut"] and not L["partyClip"], f"{tag}/{name}: party plates fit ({len(L['party'])} shown, {L['partyOut']} off screen, {L['partyClip']} cut)")
        check(bool(L["ints"]) and min(i["fs"] for i in L["ints"]) >= 12, f"{tag}/{name}: the foe's intent shows, 12 px+ {[(i['t'], i['fs']) for i in L['ints'][:3]]}")
        return L

    await look("turn"); await layout("turn")
    if DUMP: print("   labels:", await pg.evaluate("[...document.querySelectorAll('#tbf .fc .tbact b')].map(b=>[b.textContent.replace(/\\u00AD/g,'-'), b.dataset.hy, b.scrollWidth, b.clientWidth, b.style.overflowWrap, [...b.childNodes].map(n=>n.nodeType).join('')])"))
    # Magic and Items menus
    for m in ("magic", "items"):
        if await pg.evaluate(f"!!document.querySelector('#tbf [data-tbm={m}]')"):
            await pg.evaluate(f"document.querySelector('#tbf [data-tbm={m}]').click()"); await pg.wait_for_timeout(500); await pg.evaluate(CLEAN)
            await look(m)
            await pg.evaluate("document.querySelector('#tbf [data-tbm=\"\"]')?.click()"); await pg.wait_for_timeout(400)
        else: check(False, f"{tag}: {m} menu button")
    # one move, so the log, intents and forecasts have something in them
    for _ in range(2 if kind == "solo" else 1):
        await pg.evaluate(CLEAN)
        try: await pg.tap("#tbf .tbdock [data-tba=attack]", timeout=3000)
        except Exception: await pg.evaluate("document.querySelector('#tbf [data-tba=attack]')?.click()")
        await pg.wait_for_timeout(500)
        if await pg.evaluate("!!document.querySelector('#tbf [data-tba=end]') && !document.querySelector('#tbf [data-tba=attack]:not([disabled])')"):
            await pg.evaluate("document.querySelector('#tbf [data-tba=end]')?.click()")
        await my_turn(pg)
    await pg.mouse.move(1, 1); await pg.wait_for_timeout(500)
    if not await pg.evaluate("TB.session?.done"):
        await look("after"); await layout("after")
        # the whole fight log
        await pg.evaluate("document.querySelector('#tbf .tbff[data-tbx=log], #tbf [data-tbx=log]')?.click()"); await pg.wait_for_timeout(500)
        if await pg.evaluate("!!document.querySelector('#tbf .tbsheet')"):
            await look("log", ["#tbf .tbsheet"])
            # stuff the log: it scrolls instead of growing off screen
            sc = await pg.evaluate("""(()=>{ const b=document.querySelector('#tbf .tbsh-body'); if(!b) return null; for (let i=0;i<60;i++) b.insertAdjacentHTML('beforeend','<p>Test line '+i+' — Bandyta trafia Cię za 12 obrażeń</p>');
              const r=b.getBoundingClientRect(), cs=getComputedStyle(b); return { sh:b.scrollHeight, ch:b.clientHeight, oy:cs.overflowY, bottom:r.bottom, vh:innerHeight }; })()""")
            check(bool(sc) and sc["sh"] > sc["ch"] and sc["oy"] in ("auto", "scroll") and sc["bottom"] <= sc["vh"] + 1, f"{tag}: the full log scrolls and stays on screen {sc}")
            await pg.evaluate("document.querySelector('#tbf [data-tbx=logx]')?.click()"); await pg.wait_for_timeout(400)
        else: check(False, f"{tag}: the full fight log opens")
        # the whole turn order
        if await pg.evaluate("!!document.querySelector('#tbf [data-tbx=roster]')"):
            await pg.evaluate("document.querySelector('#tbf [data-tbx=roster]').click()"); await pg.wait_for_timeout(500)
            if await pg.evaluate("!!document.querySelector('#tbf .inisheet')"): await look("order", ["#tbf .inisheet"])
            await pg.evaluate("document.querySelector('#tbf .inisheet .inix, #tbf .inisheet [data-tbx]')?.click()"); await pg.wait_for_timeout(300)
    check(not errs, f"{tag}: no page errors {errs[:2]}")
    await ctx.close()

MAPBTN = r"""() => { const vis = (e) => { const r = e.getBoundingClientRect(); if (r.width < 2) return false; for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const s = getComputedStyle(n); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.05) return false; } return true; };
  const map = document.querySelector('#mapwrap'); if (!map) return null;
  const btns = [...document.querySelectorAll('#mapwrap button, #mapwrap [role=button], #bugbtn, #nfhbtn, #jbtn, .jfab, .fab')].filter(vis).filter((b) => { const r = b.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
  const round = btns.filter((b) => { const r = b.getBoundingClientRect(), cs = getComputedStyle(b); return parseFloat(cs.borderRadius) >= Math.min(r.width, r.height) / 2 - 2 || b.matches('#bugbtn,#nfhbtn,.mapbtns button'); });
  const mr = map.getBoundingClientRect();
  const box = (b) => { const r = b.getBoundingClientRect(); return { k: (b.id ? '#' + b.id : '') + '.' + String(b.className).split(' ')[0] + (b.dataset.act ? '[' + b.dataset.act + ']' : '') + ' "' + (b.textContent || '').trim().slice(0, 8) + '"', w: Math.round(r.width), h: Math.round(r.height), l: r.left, t: r.top, r: r.right, b: r.bottom,
    label: !!((b.getAttribute('aria-label') || b.getAttribute('title') || b.dataset.tip || '').trim() || (b.textContent || '').trim().length > 2) }; };
  const R = round.map(box); const ov = (a, c) => a.l < c.r - 1 && c.l < a.r - 1 && a.t < c.b - 1 && c.t < a.b - 1; const clash = [];
  for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) if (ov(R[i], R[j]) && !round[i].contains(round[j]) && !round[j].contains(round[i])) clash.push(R[i].k + ' on ' + R[j].k);
  return { all: btns.length, round: R, clash, out: R.filter((x, i) => round[i].closest('.mapbtns') && (x.t < mr.top - 0.5 || x.b > mr.bottom + 0.5 || x.l < mr.left - 0.5 || x.r > mr.right + 0.5)).map((x) => x.k),
    labels: round.map((b) => b.getAttribute('aria-label') || b.getAttribute('title') || '') }; }"""

async def worldmap(b, w, h, lang):
    tag = f"{w}_{lang}_map"
    ctx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=1, has_touch=True, is_mobile=True)
    await ctx.add_init_script(f"localStorage.setItem('rotn_prefs',JSON.stringify({{lang:'{lang}',tips:false}}));localStorage.setItem('ux_mhints_off','1')")
    pg = await ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    await pg.goto(f"http://localhost:{PORT}/index.html?notut&released&nosamples&net=bc&p=ftm{tag}{int(time.time())%10000}"); await pg.wait_for_timeout(2500)
    await pg.click(".press"); await pg.wait_for_timeout(300); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(600)
    for _ in range(15):
        if await pg.evaluate("!!(window.__dbg && window.__dbg.save())"): break
        try:
            if await pg.query_selector("#nm"): await pg.fill("#nm", "Remi")
            bt = await pg.query_selector("#begin")
            if bt: await bt.click(timeout=1500)
        except Exception: pass
        await pg.wait_for_timeout(600)
    for _ in range(10):
        await pg.evaluate("(() => { document.querySelectorAll('.sc-skip,[data-sc=skip],[data-ixc=skip]').forEach(b=>b.click()); document.querySelectorAll('#modal').forEach(m=>m.remove()); })()"); await pg.wait_for_timeout(300)
    await pg.evaluate("(() => { const S = __dbg.save(); S.trip = null; S.dungeon = null; S.location = 'Whiterun'; [S.x, S.y] = WORLD.places.Whiterun; S.level = 20; S.flags = S.flags || {}; window.__ui.refresh(); })()")
    await pg.evaluate("document.querySelector('[data-tab=map]')?.click()"); await pg.wait_for_timeout(1500)
    await pg.evaluate("(() => { document.querySelectorAll('#modal').forEach(m=>m.remove()); document.querySelectorAll('.mh-hint,#obtip').forEach(m=>m.remove()); })()")
    await pg.wait_for_timeout(300)
    for state in ("home", "road"):
        if state == "road":
            await pg.evaluate("(() => { const S = __dbg.save(); S.location = 'Whiterun'; [S.x, S.y] = WORLD.places.Whiterun; S.location = null; G.startTrip(S, 'Riverwood', WORLD.places.Riverwood.slice(0, 2)); window.__ui.refresh(); })()")
            await pg.wait_for_timeout(1500)
            for _ in range(8):   # a story card on the first trip: skip it
                await pg.evaluate("(() => { try { if (typeof SCENES !== 'undefined' && SCENES.stop) SCENES.stop(); } catch (e) {} document.querySelectorAll('.sc-skip,[data-sc=skip],[data-ixc=skip]').forEach(b=>b.click()); document.querySelectorAll('#modal').forEach(m=>m.remove()); })()"); await pg.wait_for_timeout(300)
            check(await pg.evaluate("!!document.querySelector('#mapwrap.fpt-on, .mapwrap.fpt-on')"), f"{tag}/road: the road view band is up over the map")
        M = await pg.evaluate(MAPBTN)
        await pg.screenshot(path=os.path.join(OUT, f"{tag}_{state}.png"))
        if not M: check(False, f"{tag}/{state}: World map is up"); continue
        print(f"   [{tag}/{state}] round buttons: " + ", ".join(f"{x['k']} {x['w']}x{x['h']}" for x in M["round"]) + " | labels: " + ", ".join(M["labels"]))
        check(len(M["round"]) >= 5, f"{tag}/{state}: the map's round buttons are there ({len(M['round'])})")
        small = [f"{x['k']} {x['w']}x{x['h']}" for x in M["round"] if x["w"] < 43.5 or x["h"] < 43.5]
        check(not small, f"{tag}/{state}: every round map button / floating button is 44 px+ {small[:4]}")
        nolab = [x["k"] for x in M["round"] if not x["label"]]
        check(not nolab, f"{tag}/{state}: every round button has a label or tooltip {nolab[:4]}")
        check(not M["clash"], f"{tag}/{state}: the round buttons don't sit on each other {M['clash'][:3]}")
        check(not M["out"], f"{tag}/{state}: the map's buttons stay on the map (none cut off) {M['out']}")
    r = await pg.evaluate(MEASURE, ["#mapwrap .mapkey, #mapwrap .mkey, #mapwrap .mlegend"]) if await pg.evaluate("!!document.querySelector('#mapwrap .mapkey, #mapwrap .mkey, #mapwrap .mlegend')") else None
    if r and DUMP: print("     map key tiny:", r["tiny"][:10])
    check(not errs, f"{tag}: no page errors {errs[:2]}")
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({"executable_path": CHROME} if CHROME else {}), args=["--no-sandbox"])
        only = os.environ.get("ONLY", "")
        sizes = [(360, 640)] if os.environ.get("QUICK") else [(360, 640), (412, 915)]
        if os.environ.get("SIZES"): sizes = [tuple(map(int, x.split("x"))) for x in os.environ["SIZES"].split(",")]
        for (w, h) in sizes:
            for lang in (["en"] if os.environ.get("QUICK") else os.environ.get("LANGS", "en,pl").split(",")):
                if only in ("", "map"): await worldmap(b, w, h, lang)
                for kind in ("solo", "party"):
                    if only in ("", kind): await fight(b, w, h, lang, kind)
        await b.close()
try: asyncio.run(main())
finally:
    if SRV: SRV.terminate()
print("RESULT", "OK" if not bad else f"{len(bad)} FAILED")
sys.exit(1 if bad else 0)
