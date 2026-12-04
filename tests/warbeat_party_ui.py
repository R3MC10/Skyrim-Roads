"""Warbeat party fights in real time on two phones (warbeat_party.js): Alfa leads with the new combat on (?atb), Beta is
in his party. Alfa's phone runs the clock; Beta's phone opens the same fight on bars (her own bar, everyone's slim bars,
her role chips within Alfa's banner). Beta lines up a blow while her bar fills; when the leader's clock fills it, her
phone plays it and Alfa's phone shows it under her name. Beta picks another role within the banner and the leader's
phone takes it. Both screens show the same foe health; the fight ends the same on both. English (PC leader, phone
member) and Polish (two phones). Screenshots go to $OUT (default /tmp/wbparty_out).
  node serve.js 8917 &   then   python3 warbeat_party_ui.py 8917"""
import asyncio, sys, os
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8917"
OUT = os.environ.get("OUT", "/tmp/wbparty_out") + os.sep; os.makedirs(OUT, exist_ok=True)
LANGS = os.environ.get("LANGS", "en,pl").split(",")
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m)
    if not c: fails.append(m)

HERE = """(o) => { const S = window.__dbg.save(); S.level = 20; S.hpBonus = 160; S.mpBonus = 80;
  for (const k of ['One-Handed','Destruction','Restoration','Athletics','Acrobatics','Block']) if (S.skills[k]) S.skills[k].lvl = 45;
  for (const id of ['flames','sparks','healing']) if (D.SPELLS[id] && !S.spells.includes(id)) S.spells.push(id);
  G.give(S, 'potion_health', 2); S.dungeon = null; S.trip = null; S.location = 'Whiterun'; [S.x, S.y] = WORLD.places.Whiterun.slice(0, 2);
  G.setHealth(S, G.maxHealth(S)); window.__dbg.publish(); }"""
FIGHT = """() => { document.querySelectorAll('#modal').forEach(m => m.remove()); const S = window.__dbg.save();
  S.location = null; G.startTrip(S, 'Riverwood', WORLD.places.Riverwood.slice(0, 2));
  const d = ENC.byId.banditToll; S.trip.status = 'event'; S.trip.event = { id: d.id, title: d.title, enc: true, ...d.make(S, ENC.ctx(S)) }; window.__dbg.openEvent(); }"""
CLEAN = "() => { document.querySelector('[data-obt=off]')?.click(); document.querySelectorAll('#obtip').forEach(e=>e.remove()); }"

async def run(b, lang, va, vb):
    tag = lang
    ctx = await b.new_context(viewport={"width": va[0], "height": va[1]}, device_scale_factor=1, has_touch=True)
    await ctx.add_init_script("localStorage.setItem('rotn_prefs', JSON.stringify({lang:'%s', tips:false, tbGames:false, wbOn:true}))" % lang)
    errs = []
    async def phone(t, name, vp):
        pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(t + " " + str(e))); pg.set_default_timeout(30000)
        await pg.set_viewport_size({"width": vp[0], "height": vp[1]})
        for _ in range(3):
            await pg.goto(f"http://localhost:{PORT}/index.html?released&nosamples&atb&net=bc&notut&tb&p=wbp{lang}{t}"); await pg.wait_for_timeout(1800)
            if await pg.evaluate("typeof WBPARTY!=='undefined' && typeof SHAREDFIGHT!=='undefined'"): break
        await pg.click(".press"); await pg.wait_for_timeout(300); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", name); await pg.click("#begin"); await pg.wait_for_timeout(1200)
        await pg.evaluate("() => document.querySelectorAll('#modal,.modal,.intro').forEach(m => m.remove())")
        return pg
    A = await phone("a", "Alfa", va); B = await phone("b", "Beta", vb)
    async def shot(pg, n):
        try: await pg.screenshot(path=OUT + f"{tag}_{n}.png", timeout=20000)
        except Exception as e: print("   (no screenshot", n, str(e)[:60] + ")")
    for pg in (A, B): await pg.evaluate(HERE, {})
    ida, idb = [await pg.evaluate("window.__dbg.save().id") for pg in (A, B)]
    await A.evaluate(f"() => Store.put('parties', 'wbp{lang}', {{ leader: '{ida}', leaderName: 'Alfa', members: [{{ id: '{ida}', name: 'Alfa' }}, {{ id: '{idb}', name: 'Beta' }}], invites: [], t: G.now() }})")
    seen = False
    for i in range(40):
        await (A if i % 2 else B).bring_to_front(); await A.wait_for_timeout(600)
        for pg in (A, B): await pg.evaluate("() => window.__dbg.publish()")
        seen = await A.evaluate("() => !!window.__dbg.party() && window.__dbg.others().some(o => o.name === 'Beta')") and await B.evaluate("() => !!window.__dbg.party() && window.__dbg.others().some(o => o.name === 'Alfa')")
        if seen: break
    ok(seen, f"{tag}: two phones in one party")
    await A.bring_to_front(); await A.evaluate(FIGHT); await A.wait_for_timeout(500)
    await A.click("#modal [data-act=ev][data-c=fight]"); await A.wait_for_timeout(900); await A.evaluate(CLEAN)
    ok(await A.evaluate("!!TB.session && !!TB.session.wb && TB.session.wb.party === true && TB.session.f.allies.some(a => a.pid && a.name === 'Beta')"), f"{tag}: Alfa's party fight runs on the Warbeat, Beta in it")
    ok(await A.evaluate("[...TB.session.wb.F.values()].some(x => x.kind === 'pl' && x.cap === 3)"), f"{tag}: Beta has a whole bar on the leader's clock")
    opened = False
    for _ in range(30):
        await B.wait_for_timeout(500)
        opened = await B.evaluate("!!SHAREDFIGHT.active && !!SHAREDFIGHT.active.wb && SHAREDFIGHT.active.wb.member === true && !!document.querySelector('#tbf.wb')")
        if opened: break
    ok(opened, f"{tag}: Beta's phone opens the fight on bars")
    await B.evaluate(CLEAN)
    ok(await B.evaluate("document.querySelectorAll('#tbf .wbme .wbseg').length === 3"), f"{tag}: Beta has her own 3-beat bar")
    ok(await B.evaluate("document.querySelectorAll('#tbf .wbboard .wbrow').length >= 2"), f"{tag}: and everyone's slim bars")
    chips = await B.evaluate("[...document.querySelectorAll('#tbf .wbbans.member [data-wbx=pick]')].map(b => b.dataset.r)")
    ok(len(chips) >= 1, f"{tag}: role chips within Alfa's banner {chips}")
    # bars move on Beta's screen between records
    g0 = await B.evaluate("SHAREDFIGHT.active.wb.t"); await B.wait_for_timeout(700); g1 = await B.evaluate("SHAREDFIGHT.active.wb.t")
    ok(g1 > g0, f"{tag}: the clock runs on Beta's phone ({g0} → {g1})")
    # Beta lines up a blow; when her bar fills her phone plays it and the leader shows it
    await B.bring_to_front()
    n0 = await A.evaluate("TB.session.ev.filter(e => e.by && /Beta/.test(e.name || '')).length")
    await B.evaluate(CLEAN)
    try: await B.click("#tbf [data-tba=attack]", timeout=4000)
    except Exception: await B.evaluate("document.querySelector('#tbf [data-tba=attack]')?.click()")
    await B.wait_for_timeout(200)
    q = await B.evaluate("SHAREDFIGHT.active.wb.me.q.length + SHAREDFIGHT.active.wb.log.length")
    ok(q >= 1, f"{tag}: Beta's blow lines up in her bar")
    await shot(B, "member_lineup")
    went = False
    for _ in range(60):
        await A.wait_for_timeout(300)
        if await A.evaluate(f"TB.session.done || TB.session.ev.filter(e => e.by && /Beta/.test(e.name || '')).length > {n0}"): went = True; break
    ok(went, f"{tag}: her move went when her bar filled and landed on the leader's phone")
    await shot(A, "leader_after")
    # the same foe health on both screens (after a record)
    same = False
    for _ in range(20):
        await A.wait_for_timeout(400)
        ea = await A.evaluate("TB.session.done ? -1 : Math.round(Math.max(0, TB.session.f.ehp))"); eb = await B.evaluate("SHAREDFIGHT.active ? Math.round(Math.max(0, SHAREDFIGHT.active.f.ehp)) : -1")
        if ea == eb or ea == -1: same = True; break
    ok(same, f"{tag}: both phones show the same foe health")
    # Beta picks another role; it reaches the leader with her next turn
    if not await A.evaluate("TB.session.done") and len(chips) >= 2:
        r0 = await B.evaluate("SHAREDFIGHT.active.wb.roles.me")
        other = [c for c in chips if c != r0][0]
        await B.evaluate(f"document.querySelector('#tbf .wbbans.member [data-r={other}]')?.click()"); await B.wait_for_timeout(200)
        ok(await B.evaluate("SHAREDFIGHT.active.wb.roles.me") == other, f"{tag}: Beta picks {other}")
        got = False
        for _ in range(60):
            await A.wait_for_timeout(300)
            if await A.evaluate(f"TB.session.done || TB.session.wb.pRoles['{idb}'] === '{other}'"): got = True; break
        ok(got, f"{tag}: the leader's phone takes her role from her turn")
    await shot(B, "member_bars")
    # the fight ends the same on both phones
    for _ in range(120):
        if await A.evaluate("!!TB.session?.done"): break
        await A.evaluate("(()=>{const s=TB.session; if(!s) return; s.f.ehp=Math.min(s.f.ehp,1); if (s.field) s.field.foes.forEach(x=>{x.hp=Math.min(x.hp,1)}); if(s.wb && s.wb.me && !s.wb.me.q.length) s.wb.me.autoQ=true;})()")
        await A.wait_for_timeout(250)
    ended = False
    for _ in range(40):
        if await B.evaluate("!SHAREDFIGHT.active || SHAREDFIGHT.active.done"): ended = True; break
        await B.wait_for_timeout(400)
    wa = await A.evaluate("!!TB.session?.f.won"); wb = await B.evaluate("SHAREDFIGHT.active ? !!SHAREDFIGHT.active.f.won : null")
    ok(ended and (wb is None or wa == wb), f"{tag}: the fight ends the same on both phones ({wa} / {wb})")
    await shot(B, "member_end")
    ok(not errs, f"{tag}: no page errors " + "; ".join(errs[:3]))
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--no-sandbox"])
        for lang in LANGS:
            if lang == "en": await run(b, "en", (1280, 800), (412, 915))
            else: await run(b, lang, (412, 915), (360, 640))
        await b.close()
    print("ALL OK" if not fails else f"{len(fails)} FAILED")
    sys.exit(1 if fails else 0)
asyncio.run(main())
