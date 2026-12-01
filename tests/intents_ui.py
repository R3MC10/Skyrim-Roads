"""Enemy intents and damage previews (intentprev.js [intents-sts]). Usage: python intents_ui.py PORT -> RESULT OK
Serve game/ first:  node serve.js PORT
Phone 360x800 / 412x915 (touch) and PC 1280x800, a lone hero against a gang of 6 bandits on the road:
- every foe plate with a move left this round has an intent badge (icon + number or words), none wider than its plate
- the hero's health bar shows what's coming this round (red mark with a number)
- hold a move (Attack): the foe you aim at shows what it would lose (.ipd + number) on its own plate
- aim at another foe: the preview moves to that plate
- no page errors
Screenshots in SHOTS/out_intents/ (default: the system temp folder), never in tests/."""
import asyncio, sys, os, tempfile
from playwright.async_api import async_playwright
from roadfight import open_fight
PORT = sys.argv[1] if len(sys.argv) > 1 else "8765"
OUT = os.path.join(os.environ.get("SHOTS") or tempfile.gettempdir(), "out_intents") + os.sep; os.makedirs(OUT, exist_ok=True)
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m)
    if not c: fails.append(m)

START = """()=>{ document.querySelectorAll('#modal').forEach(m=>m.remove());
  try { const p=JSON.parse(localStorage.getItem('rotn_prefs')||'{}'); p.tbFast=true; p.tips=false; localStorage.setItem('rotn_prefs', JSON.stringify(p)); } catch(e){}
  const S=window.__dbg.save(); S.level=30; S.hpBonus=300; for (const k of ['One-Handed','Blocking','Heavy Armor','Destruction']) S.skills[k].lvl=60;
  S.follower=null; G.setHealth(S,G.maxHealth(S)); S.dungeon=null; S.trip=null;
  const G6 = ['warrior','archer','mage','brute','rogue','warrior'];
  const p0 = FOEGROUPS.prep; FOEGROUPS.prep = (f, pl) => { const r = p0(f, pl); f.e.group = G6.slice(); FOEGROUPS.setArch(f.e, 'warrior'); return { n: 6, hpMul: G6.map(()=>0.6), kind: r.kind }; };
  S.location='Whiterun'; [S.x,S.y]=WORLD.places.Whiterun; S.location=null; G.startTrip(S,'Riverwood',WORLD.places.Riverwood.slice(0,2));
  const d=ENC.byId.banditToll; S.trip.status='event'; S.trip.event={id:d.id,title:d.title,enc:true,...d.make(S,ENC.ctx(S))}; window.__dbg.openEvent(); }"""

LOOK = """()=>{ const el=document.getElementById('tbf'), s=TB.session;
  const pl=[...el.querySelectorAll('.rowfield .rfp[data-rf]')].filter(p=>!p.classList.contains('down'));
  const by={}; for (const it of INTENTPREV.all(s)) by[it.fi]=(by[it.fi]||0)+1;
  const want=pl.filter(p=>by[+p.dataset.rf]).length;
  const withBadge=pl.filter(p=>by[+p.dataset.rf] && p.querySelector('.ipv')).length;
  const tooWide=pl.filter(p=>{ const b=p.querySelector('.ipv'); if(!b) return false; const pb=p.getBoundingClientRect(), bb=b.getBoundingClientRect(); return bb.right>pb.right+1||bb.left<pb.left-1; }).length;
  const texts=pl.map(p=>(p.querySelector('.ipv')||{}).textContent||'').filter(Boolean);
  const me=el.querySelector('.tbu.me .tbbar.hp'); const inc=INTENTPREV.incoming(s).get(FOEINTENT.myKey(s));
  return { n:pl.length, want, withBadge, tooWide, texts, red: !!(me && (me.querySelector('.ipr, .tbfc.hit'))), inc: inc?inc.mid:0 }; }"""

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
    await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&notut&p=ip{w}&tb"); await pg.wait_for_timeout(1800)
    await pg.click(".press"); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", "Rowan"); await pg.click("#begin"); await pg.wait_for_timeout(1500)
    ok(await open_fight(pg, START), f"{tag}: the fight opens")
    await to_turn(pg)
    await pg.evaluate("document.querySelectorAll('.bfov,#obtip').forEach(x=>x.remove()); document.querySelectorAll('.tbtip').forEach(t=>t.classList.remove('on'))")
    await pg.wait_for_timeout(400)
    g = await pg.evaluate(LOOK)
    await pg.screenshot(path=OUT + f"intents_{tag}.png")
    ok(g["want"] >= 1 and g["withBadge"] == g["want"], f"{tag}: every foe with a move left wears an intent badge ({g['withBadge']}/{g['want']}): {g['texts'][:4]}")
    ok(g["tooWide"] == 0, f"{tag}: badges fit their plates ({g['tooWide']} too wide)")
    ok(g["inc"] <= 0 or g["red"], f"{tag}: your health bar shows what's coming ({g['inc']})")
    # hold Attack: the aimed plate shows its loss
    d = await pg.evaluate("""()=>{ const el=document.getElementById('tbf'), s=TB.session, b=el.querySelector('[data-tba=attack]');
      MOVEPREVIEW.show(b); const i=INTENTPREV.aimOf(s,'attack');
      const p=el.querySelector(`.rowfield .rfp[data-rf="${i}"]`);
      return { i, has: !!(p && p.querySelector('.ipd-n')), txt: p && (p.querySelector('.ipd-n')||{}).textContent || '' }; }""")
    await pg.screenshot(path=OUT + f"dealt_{tag}.png")
    ok(d["has"], f"{tag}: holding Attack shows the aimed foe's loss on its plate ('{d['txt']}', foe {d['i']})")
    # aim at another front foe: the preview follows
    m = await pg.evaluate("""()=>{ const el=document.getElementById('tbf'), s=TB.session, fd=s.field;
      const cur=INTENTPREV.aimOf(s,'attack'); const j=FOEFIELD.alive(s).find(x=>x.row==='front' && x.i!==cur && !x.wait);
      if (!j) return { skip:true };
      MOVEPREVIEW.clear(); FOEFIELD.target(s, j.i); TB.redraw ? TB.redraw() : null;
      const el2=document.getElementById('tbf'); MOVEPREVIEW.show(el2.querySelector('[data-tba=attack]'));
      const p=el2.querySelector(`.rowfield .rfp[data-rf="${j.i}"]`), old=el2.querySelector(`.rowfield .rfp[data-rf="${cur}"]`);
      return { j:j.i, now: !!(p&&p.querySelector('.ipd-n')), old: !!(old&&old.querySelector('.ipd-n')) }; }""")
    if m.get("skip"): ok(True, f"{tag}: (only one foe in front: retarget skipped)")
    else: ok(m["now"] and not m["old"], f"{tag}: aim at another foe: the preview moves to it ({m})")
    await pg.screenshot(path=OUT + f"retarget_{tag}.png")
    ok(not errs, f"{tag}: no page errors {errs[:2]}")
    await b.close()

async def main():
    async with async_playwright() as p:
        for w, h, t in ((360, 800, True), (412, 915, True), (1280, 800, False)):
            await run(p, w, h, t)
    print("RESULT", "OK" if not fails else f"{len(fails)} FAILED")

asyncio.run(main())
