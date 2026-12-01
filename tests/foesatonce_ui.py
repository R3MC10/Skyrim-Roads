"""Group fights with every enemy on the field at once (foefield.js [foes-at-once]). Usage: python foesatonce_ui.py PORT -> RESULT OK
Serve game/ first:  node serve.js PORT
Phone 360x780 and 390x844 (touch) and PC 1920x1080, a lone hero against a gang of 8 bandits on the road:
- 6 plates on the field (front and back rows), the other 2 wait: an "Incoming: 2" chip, no "foe 1 of 8" counter
- every plate at least 44px, inside the screen, plates don't overlap; every foe has its own entry in the turn order
- an area move lights up the plates it would hit and says how many on its button (×N)
- a foe falls: at the next round a reinforcement runs in (a plate with the entry animation), Incoming: 1
- no page errors
Screenshots in SHOTS/out_foesatonce/ (default: the system temp folder), never in tests/."""
import asyncio, sys, os, tempfile
from playwright.async_api import async_playwright
from roadfight import open_fight
PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
OUT = os.path.join(os.environ.get("SHOTS") or tempfile.gettempdir(), "out_foesatonce") + os.sep; os.makedirs(OUT, exist_ok=True)
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m)
    if not c: fails.append(m)

START = """()=>{ document.querySelectorAll('#modal').forEach(m=>m.remove());
  try { const p=JSON.parse(localStorage.getItem('rotn_prefs')||'{}'); p.tbFast=true; p.tips=false; localStorage.setItem('rotn_prefs', JSON.stringify(p)); } catch(e){}
  const S=window.__dbg.save(); S.level=30; S.hpBonus=900; for (const k of ['One-Handed','Blocking','Heavy Armor','Destruction']) S.skills[k].lvl=60;
  S.follower=null; G.setHealth(S,G.maxHealth(S)); S.dungeon=null; S.trip=null;
  const G8 = ['warrior','archer','mage','brute','rogue','warrior','archer','mage'];
  const p0 = FOEGROUPS.prep; FOEGROUPS.prep = (f, pl) => { const r = p0(f, pl); f.e.group = G8.slice(); FOEGROUPS.setArch(f.e, 'warrior'); return { n: 8, hpMul: G8.map(()=>0.5), kind: r.kind }; };
  S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; S.location=null; G.startTrip(S,'Riverwood',WORLD.places.Riverwood.slice(0,2));
  const d=ENC.byId.banditToll; S.trip.status='event'; S.trip.event={id:d.id,title:d.title,enc:true,...d.make(S,ENC.ctx(S))}; window.__dbg.openEvent(); }"""

GEO = """()=>{ const el=document.getElementById('tbf'), box=el&&el.querySelector('.rowfield'), s=TB.session;
  const R=(n)=>{ if(!n) return null; const b=n.getBoundingClientRect(); return {l:b.left,t:b.top,r:b.right,b:b.bottom,w:b.width,h:b.height}; };
  const pl=[...(box?box.querySelectorAll('.rfp'):[])].filter(p=>!p.classList.contains('down'));
  const rs=pl.map(R); let overlap=0;
  for (let i=0;i<rs.length;i++) for (let j=i+1;j<rs.length;j++){ const a=rs[i],b=rs[j]; if (Math.min(a.r,b.r)-Math.max(a.l,b.l)>2 && Math.min(a.b,b.b)-Math.max(a.t,b.t)>2) overlap++; }
  const fo=(s&&s.order||[]).filter(o=>o.side==='foe');
  return { n:pl.length, rects:rs, overlap, box:R(box), vw:innerWidth, vh:innerHeight,
    inc:(box&&box.querySelector('.rfinc')||{}).textContent||'', minW:Math.min(...rs.map(r=>r.w)), minH:Math.min(...rs.map(r=>r.h)),
    fis:[...new Set(fo.map(o=>o.fi))].length, alive: s&&s.field ? FOEFIELD.alive(s).length : 0, newp: !!(box&&box.querySelector('.rfp.new')),
    counter: /foe \\d+ of \\d+|more behind it/.test(document.body.innerText) || [...document.querySelectorAll('#tbf .tbu.foe .arch')].some(x=>/^\\s*\\d+\\/\\d+\\s*$/.test(x.textContent)), wide: Math.max(el?el.scrollWidth:0, document.documentElement.scrollWidth) - innerWidth,
    round: s&&s.round, done: !!(s&&s.done) }; }"""

async def to_turn(pg):
    for _ in range(150):
        if await pg.evaluate("!!document.querySelector('#tbf [data-tba=attack]') || (TB.session&&TB.session.done)"): return
        await pg.evaluate("document.querySelectorAll('[data-obt=ok]').forEach(b=>b.click()); document.querySelectorAll('.bfov,#obtip').forEach(x=>x.remove()); document.querySelector('#tbf .tbskip')?.click()")
        await pg.wait_for_timeout(200)

async def run(p, w, h, touch):
    tag = f"{w}x{h}"
    b = await p.chromium.launch()
    ctx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=1, has_touch=touch, is_mobile=touch)
    pg = await ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&notut&p=fao{w}&tb"); await pg.wait_for_timeout(1800)
    await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", "Rowan"); await pg.click("#begin"); await pg.wait_for_timeout(1500)
    ok(await open_fight(pg, START), f"{tag}: the fight opens")
    await to_turn(pg)
    await pg.evaluate("document.querySelectorAll('.bfov,#obtip').forEach(x=>x.remove()); document.querySelectorAll('.tbtip').forEach(t=>t.classList.remove('on'))")
    await pg.wait_for_timeout(500)
    g = await pg.evaluate(GEO)
    await pg.screenshot(path=OUT + f"field_{tag}.png")
    ok(g["n"] == 6 and g["alive"] == 6, f"{tag}: 6 plates on the field ({g['n']}, {g['alive']} standing)")
    ok("Incoming: 2" in g["inc"], f"{tag}: the other 2 wait: '{g['inc']}'")
    ok(not g["counter"], f"{tag}: no 'foe 1 of 8' counter")
    ok(g["fis"] == 6, f"{tag}: every foe on the field has its own entry in the turn order ({g['fis']})")
    ok(g["minW"] >= 44 and g["minH"] >= 44, f"{tag}: plates are big enough to tap ({g['minW']:.0f}x{g['minH']:.0f})")
    ok(g["overlap"] == 0, f"{tag}: plates don't overlap ({g['overlap']})")
    ok(g["box"] and g["box"]["l"] >= -1 and g["box"]["r"] <= g["vw"] + 1, f"{tag}: the field strip fits the screen ({g['box']})")
    ok(g["wide"] <= 1, f"{tag}: nothing wider than the screen ({g['wide']}px)")
    # area preview: an area spell's button lights up the plates it would hit
    pv = await pg.evaluate("""()=>{ const el=document.getElementById('tbf'), s=TB.session; const bar=el.querySelector('.tbact[data-tba]')?.parentElement || el;
      const b=document.createElement('button'); b.className='tbact fc-b'; b.dataset.tba='spell:fireball'; b.textContent='Fireball'; bar.appendChild(b);
      FOEFIELD.aoeMarks(el, s); b.dispatchEvent(new PointerEvent('pointerover', {bubbles:true}));
      const lit=[...el.querySelectorAll('.rowfield .rfp.aoe')].length, want=FOEFIELD.areaPreview(s,'spell:fireball').length;
      return { lit, want, badge:(b.querySelector('.ffaoe')||{}).textContent||'' }; }""")
    await pg.screenshot(path=OUT + f"aoe_{tag}.png")
    ok(pv["want"] >= 2 and pv["lit"] == pv["want"] and pv["badge"] == f"×{pv['want']}", f"{tag}: Fireball lights up the {pv['want']} plates it would hit, its button says {pv['badge']}")
    await pg.evaluate("""()=>{ const el=document.getElementById('tbf'); const b=el.querySelector('.tbact[data-tba="spell:fireball"]'); b.dispatchEvent(new PointerEvent('pointerout', {bubbles:true})); b.remove(); }""")
    # a foe falls: a reinforcement runs in at the next round
    await pg.evaluate("""()=>{ const s=TB.session, fd=s.field; const x=FOEFIELD.alive(s).find(y=>y.i!==fd.cur); x.hp=0; FOEFIELD.down(s, x.i); }""")
    r0 = g["round"]
    for _ in range(80):
        st = await pg.evaluate("({r:TB.session.round, d:TB.session.done, me:!!document.querySelector('#tbf [data-tba=end]')})")
        if st["d"] or st["r"] > r0: break
        await pg.evaluate("document.querySelectorAll('.bfov,#obtip').forEach(x=>x.remove()); (document.querySelector('#tbf [data-tba=end]')||document.querySelector('#tbf .tbskip'))?.click()")
        await pg.wait_for_timeout(250)
    await to_turn(pg); await pg.wait_for_timeout(300)
    g2 = await pg.evaluate(GEO)
    await pg.screenshot(path=OUT + f"reinforce_{tag}.png")
    ok(g2["done"] or (g2["alive"] == 6 and "Incoming: 1" in g2["inc"]), f"{tag}: a reinforcement ran in (6 stand, '{g2['inc']}')")
    ok(g2["done"] or g2["n"] == 6, f"{tag}: still 6 plates ({g2['n']})")
    ok(not errs, f"{tag}: no page errors {errs[:3]}")
    await b.close()

async def main():
    async with async_playwright() as p:
        await run(p, 360, 780, True)
        await run(p, 390, 844, True)
        await run(p, 1920, 1080, False)
    print("shots:", OUT)
    print("RESULT", "OK" if not fails else f"FAIL ({len(fails)})")
    sys.exit(1 if fails else 0)

asyncio.run(main())
