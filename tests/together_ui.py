"""More to do with friends on screen (together.js, warband.js, hallplus.js): two or more phones in one party
(?net=bc), Social -> Together, the leader takes a bounty, everyone sees it, each phone picks a role and the others see
it (live), the leader charges, the party wins, every member takes their own share once. The company Hall and Vault tabs.
Usage: python3 together_ui.py PORT [N]   (serve game/ first: node serve.js PORT; N phones, default 2)"""
import asyncio, os, sys
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8966"
N = int(sys.argv[2]) if len(sys.argv) > 2 else 2
OUT = os.environ.get("OUT") or "/tmp/together_ui"
os.makedirs(OUT, exist_ok=True)
results = []
def check(name, cond, extra=""):
    results.append(bool(cond)); print(("ok  " if cond else "FAIL"), name, extra)

async def wait_for(pg, js, tries=24, gap=500):
    for _ in range(tries):
        try:
            if await pg.evaluate(js): return True
        except Exception: pass
        await pg.wait_for_timeout(gap)
    return False

NAMES = ["Alfa", "Beta", "Gamma", "Delta", "Echo", "Foxtrot", "Golf", "Hotel"]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None), args=["--no-sandbox"])
        errs = []
        ctx = await b.new_context(viewport={"width": 412, "height": 915}, device_scale_factor=1)
        async def phone(i):
            pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(NAMES[i] + " " + str(e)))
            url = f"http://localhost:{PORT}/index.html?net=bc&released&nosamples&notut&p=tg{N}{i}"
            await pg.goto(url, wait_until="domcontentloaded", timeout=120000); await wait_for(pg, "() => !!document.querySelector('.press')", 120)
            await pg.click(".press"); await pg.wait_for_timeout(500); await pg.click(".mi[data-t=new]"); await pg.wait_for_timeout(800)
            for _ in range(15):
                if await pg.evaluate("!!(window.__dbg && window.__dbg.save())"): break
                try:
                    if await pg.query_selector("#nm"): await pg.fill("#nm", NAMES[i])
                    bt = await pg.query_selector("#begin")
                    if bt: await bt.click(timeout=1500)
                except Exception: pass
                await pg.wait_for_timeout(600)
            await pg.evaluate("() => { const S = window.__dbg.save(); S.intro = { done: true }; S.level = 20; Store.save(S); }")
            await pg.wait_for_timeout(1200)
            await pg.goto(url, wait_until="domcontentloaded", timeout=120000); await wait_for(pg, "() => !!document.querySelector('.press')", 120)
            await pg.click(".press"); await pg.wait_for_timeout(500)
            await pg.click(".mi[data-t=continue]"); await pg.wait_for_timeout(3000)
            for _ in range(6):
                sk = await pg.query_selector(".sc-skip, [data-sc=skip]")
                if not sk: break
                try: await sk.click(timeout=1500)
                except Exception: pass
                await pg.wait_for_timeout(500)
            await pg.evaluate("() => document.querySelectorAll('#modal,.modal,.intro,.sc-over').forEach(m => m.remove())")
            return pg
        P = [await phone(i) for i in range(N)]
        here = """(pl) => { const S = window.__dbg.save(); S.intro = { done: true }; S.location = pl; [S.x, S.y] = WORLD.places[pl].slice(0, 2); S.trip = null; S.dungeon = null; S.level = 20; S.hpBonus = 100;
            for (const k of Object.keys(S.skills)) S.skills[k].lvl = Math.max(S.skills[k].lvl, 50); G.setHealth(S, G.maxHealth(S)); if (typeof FEATLOCK !== 'undefined') FEATLOCK.sync(S, true); window.__dbg.publish(); }"""
        for pg in P: await pg.evaluate(here, "Whiterun")
        ids = [await pg.evaluate("window.__dbg.save().id") for pg in P]
        mem = ",".join(f"{{ id: '{ids[i]}', name: '{NAMES[i]}' }}" for i in range(N))
        await P[0].evaluate(f"() => Store.put('parties', 'tgp{N}', {{ leader: '{ids[0]}', leaderName: 'Alfa', members: [{mem}], invites: [], t: G.now() }})")
        okp = True
        for i, pg in enumerate(P): okp = okp and await wait_for(pg, f"() => !!window.__dbg.party() && window.__dbg.others().filter(o => [{','.join(repr(x) for x in ids)}].includes(o.id)).length >= {N - 1}")
        check(f"{N} phones in one party", okp)
        opened = []
        for pg in P:
            await pg.evaluate("() => { TOGETHER._tab('warband'); TOGETHER.api.openSocial('together'); }"); await pg.wait_for_timeout(500)
            opened.append(await pg.evaluate("() => !!document.querySelector('#tg-root') && !!document.querySelector('[data-act=soctab][data-id=together]')"))
        check("Social -> Together opens on every phone", all(opened))
        board = await P[0].evaluate("() => [...document.querySelectorAll('#tg-root [data-tg=wbtake]')].length")
        check("the leader sees three bounties to take", board == 3, str(board))
        await P[0].screenshot(path=os.path.join(OUT, f"board_{N}.png"), full_page=False)
        nb = await P[1].evaluate("() => [...document.querySelectorAll('#tg-root [data-tg=wbtake]')].length")
        check("a member can't take one (no button)", nb == 0)
        # take the first; everyone goes to its place
        site = await P[0].evaluate("() => document.querySelector('#tg-root [data-tg=wbtake]').dataset.site")
        await P[0].evaluate("() => { document.querySelectorAll('#modal,.modal').forEach(m => m.remove()); document.querySelector('#tg-root [data-tg=wbtake]').click(); }")
        seen = True
        for pg in P: seen = seen and await wait_for(pg, "() => !!WARBAND.mine(window.__dbg.save())")
        check("every phone has the bounty", seen, site)
        for pg in P: await pg.evaluate(here, site)
        for pg in P: await pg.evaluate("() => TOGETHER.api.render()")
        ok_c = True
        for pg in P: ok_c = ok_c and await wait_for(pg, "() => !!document.querySelector('#tg-root .wb-card [data-tg=wbrole]')")
        check("the war council shows on every phone", ok_c)
        roles = ["guard", "striker", "mender", "breaker", "scout", "guard", "striker", "mender"]
        # everyone taps a role at nearly the same time
        await asyncio.gather(*[pg.evaluate(f"() => document.querySelector('#tg-root [data-tg=wbrole][data-id={roles[i]}]').click()") for i, pg in enumerate(P)])
        allr = True
        for pg in P:
            allr = allr and await wait_for(pg, f"() => {{ const r = WARBAND.mine(window.__dbg.save()); return r && [{','.join(repr(x) for x in ids)}].every((u, i) => r.roles[u] && r.roles[u].r === {roles!r}[i]); }}")
        check("every role picked at once shows on every phone", allr)
        for pg in P: await pg.evaluate("() => TOGETHER.api.render()")
        await P[1].wait_for_timeout(400)
        chips = await P[1].evaluate("() => document.querySelectorAll('#tg-root .wb-who').length")
        check("a member sees everyone here with their role", chips == N, str(chips))
        await P[1].screenshot(path=os.path.join(OUT, f"council_member_{N}.png"))
        await P[0].screenshot(path=os.path.join(OUT, f"council_leader_{N}.png"))
        go = await P[0].evaluate("() => { const b = document.querySelector('#tg-root [data-tg=wbgo]'); return b ? !b.disabled : null; }")
        check("the leader's Charge! is ready", go is True, str(go))
        # the fight itself is the normal fight screen: tap Charge, then settle it as a win on the leader's phone
        await P[0].evaluate("() => document.querySelector('#tg-root [data-tg=wbgo]').click()")
        tb = await wait_for(P[0], "() => (typeof TB !== 'undefined' && !!TB.open) || !!document.querySelector('#modal, #dft, .tb, #tbfight, .tbf')", 40)
        check("Charge! opens the fight", tb, "" if tb else await P[0].evaluate("() => JSON.stringify({ toast: document.querySelector('#toast')?.textContent, rec: WARBAND.mine(window.__dbg.save()), open: typeof TB !== 'undefined' && TB.open, en: typeof TB !== 'undefined' && TB.enabled && TB.enabled() }).slice(0, 600)"))
        await P[0].evaluate("""async () => { if (typeof TB !== 'undefined' && TB.open && TB.close) { try { TB.close(); } catch (e) {} }
            document.querySelectorAll('#modal,.modal,#tbf,#tb-root,#dft,#dfbar').forEach(m => m.remove());
            const S = window.__dbg.save(), r = WARBAND.mine(S); await TOGETHER.change(r.id, (d) => WARBAND.afterFight(d, { won: true, idx: 0, fought: d.members.map(m => m.id) })); }""")
        won = True
        for pg in P: won = won and await wait_for(pg, "() => { const r = WARBAND.mine(window.__dbg.save()); return r && r.state === 'won'; }")
        check("every phone hears the win", won)
        gold = []
        for i, pg in enumerate(P):
            await pg.evaluate("() => { document.querySelectorAll('#modal,.modal').forEach(m => m.remove()); TOGETHER.api.render(); }")
            await wait_for(pg, "() => !!document.querySelector('#tg-root [data-tg=wbclaim]')", 10)
            g0 = await pg.evaluate("window.__dbg.save().gold")
            await pg.evaluate("() => document.querySelector('#tg-root [data-tg=wbclaim]')?.click()"); await pg.wait_for_timeout(700)
            g1 = await pg.evaluate("window.__dbg.save().gold")
            await pg.evaluate("() => { document.querySelectorAll('#modal,.modal').forEach(m => m.remove()); TOGETHER.api.render(); }")
            again = await pg.evaluate("() => !!document.querySelector('#tg-root [data-tg=wbclaim]')")
            gold.append((g1 - g0, again))
        check("every member takes their own share once", all(g > 0 and not a for g, a in gold), str(gold))
        claims = await P[0].evaluate(f"() => {{ const r = TOGETHER.all('wb')[0]; return Object.keys(r.claims || {{}}).length; }}")
        check("all claims are on the shared record", await wait_for(P[0], f"() => Object.keys((TOGETHER.all('wb')[0] || {{}}).claims || {{}}).length === {N}"), str(claims))
        # the bigger hall: found a company, build the war table and the vault, open Hall and Vault
        await P[0].evaluate("""async () => { const S = window.__dbg.save(), L = LONGHOUSE; S.gold = 90000; S.location = 'Whiterun'; await L.found(S, 'Iron Wolves'); await L.deposit(S, 60000);
            for (const r of ['war', 'vault']) { const c = L.costOf(r, 1, 1, S); for (const [k, q] of Object.entries(c.m)) { G.give(S, k, q); await L.giveMat(S, k, q); } await L.build(S, r); }
            const id = G.give(S, 'gem_ruby', 2); await HALLPLUS.put(S, id, 2); }""")
        await P[0].evaluate("() => TOGETHER.api.openSocial('company')"); await P[0].wait_for_timeout(300)
        await P[0].evaluate("() => { document.querySelectorAll('#modal,.modal,#dft,#dfbar').forEach(m => m.remove()); LONGHOUSE._tab('hall'); TOGETHER.api.render(); }"); await P[0].wait_for_timeout(400)
        hall = await P[0].evaluate("() => document.querySelector('#lng-root .hp-hall')?.textContent || ''")
        check("the Hall tab shows the hall level and who brought what", "Hall level" in hall and "Alfa" in hall, hall[:80].replace("\n", " "))
        await P[0].screenshot(path=os.path.join(OUT, f"hall_{N}.png"))
        await P[0].evaluate("() => { document.querySelectorAll('#modal,.modal,#dft,#dfbar').forEach(m => m.remove()); LONGHOUSE._tab('vault'); TOGETHER.api.render(); }"); await P[0].wait_for_timeout(400)
        vault = await P[0].evaluate("() => document.querySelector('#lng-root')?.textContent || ''")
        check("the Vault tab lists the stash and its log", "Ruby" in vault and "Vault log" in vault, vault[:80].replace("\n", " "))
        await P[0].screenshot(path=os.path.join(OUT, f"vault_{N}.png"))
        # stage 2: a friendly spar between two phones, then a tournament for everyone
        for pg in P: await pg.evaluate(here, "Whiterun")
        for pg in P: await pg.evaluate("() => { document.querySelectorAll('#modal,.modal,#dft,#dfbar').forEach(m => m.remove()); TOGETHER._tab('spar'); TOGETHER.api.openSocial('together'); }")
        await P[1].wait_for_timeout(800)
        sb = await wait_for(P[1], f"() => !!document.querySelector('#tg-root [data-tg=spask][data-id=\"{ids[0]}\"]')")
        check("the Duels tab lists the friend standing here", sb)
        await P[1].evaluate(f"() => document.querySelector('#tg-root [data-tg=spask][data-id=\"{ids[0]}\"]').click()")
        inc = await wait_for(P[0], "() => { TOGETHER.api.render(); return !!document.querySelector('#tg-root [data-tg=spyes]'); }")
        check("the other phone gets the challenge", inc)
        await P[0].evaluate("() => document.querySelector('#tg-root [data-tg=spyes]').click()")
        w0 = await wait_for(P[0], "() => !!document.querySelector('#tg-root .sp-bout')")
        w1 = await wait_for(P[1], "() => { TOGETHER.api.render(); return !!document.querySelector('#tg-root .sp-bout'); }")
        same = await P[0].evaluate("() => document.querySelector('#tg-root .sp-bout .sub')?.textContent") == await P[1].evaluate("() => document.querySelector('#tg-root .sp-bout .sub')?.textContent")
        check("both phones watch the same bout", w0 and w1 and same)
        await P[0].screenshot(path=os.path.join(OUT, f"spar_{N}.png"))
        if N >= 4:
            await P[0].evaluate("() => { window.__dbg.save().gold = 500; document.querySelector('#tg-root [data-tg=spclose]')?.click(); }")
            await P[0].wait_for_timeout(300)
            await P[0].evaluate("() => { const f = document.querySelector('[data-spsel=fee]'); if (f) { f.value = '50'; f.dispatchEvent(new Event('change', { bubbles: true })); } document.querySelector('#tg-root [data-tg=sphost]').click(); }")
            for pg in P[1:]:
                await pg.evaluate("() => { window.__dbg.save().gold = 500; TOGETHER.api.render(); }")
                await wait_for(pg, "() => { TOGETHER.api.render(); return !!document.querySelector('#tg-root [data-tg=spjoin]'); }")
                await pg.evaluate("() => document.querySelector('#tg-root [data-tg=spjoin]')?.click()"); await pg.wait_for_timeout(300)
            full = await wait_for(P[0], f"() => {{ TOGETHER.api.render(); const d = TOGETHER.all('tourney')[0]; return d && SPAR.entrants(d).length === {N}; }}")
            check(f"all {N} join the tournament", full)
            await P[0].evaluate("() => document.querySelector('#tg-root [data-tg=spstart]')?.click()")
            for k in range(4):
                await wait_for(P[0], "() => { TOGETHER.api.render(); return !!document.querySelector('#tg-root [data-tg=spnext]') || TOGETHER.all('tourney')[0]?.state === 'done'; }")
                await P[0].evaluate("() => document.querySelector('#tg-root [data-tg=spnext]')?.click()"); await P[0].wait_for_timeout(300)
            champs = []
            for pg in P:
                await wait_for(pg, "() => { TOGETHER.api.render(); return TOGETHER.all('tourney')[0]?.state === 'done'; }")
                champs.append(await pg.evaluate("() => document.querySelector('#tg-root .sp-champ')?.textContent || ''"))
            check("every phone shows the same champion", champs[0] and all(c == champs[0] for c in champs), champs[0])
            await P[1].screenshot(path=os.path.join(OUT, f"bracket_{N}.png"))
            gsum0 = sum([await pg.evaluate("window.__dbg.save().gold") for pg in P])
            for pg in P:
                await pg.evaluate("() => { document.querySelectorAll('#modal,.modal').forEach(m => m.remove()); TOGETHER.api.render(); document.querySelector('#tg-root [data-tg=spclaim]')?.click(); }"); await pg.wait_for_timeout(600)
            gsum1 = sum([await pg.evaluate("window.__dbg.save().gold") for pg in P])
            check("prizes come only from the fees", gsum1 - gsum0 == 50 * N, f"{gsum0} -> {gsum1}")
        # stage 3: a dice table at the inn for everyone (taps, and keys on the host's phone)
        for pg in P: await pg.evaluate("() => { const S = window.__dbg.save(); S.gold = 300; document.querySelectorAll('#modal,.modal,#dft,#dfbar').forEach(m => m.remove()); TOGETHER._tab('tavern'); TOGETHER.api.openSocial('together'); }")
        await P[0].wait_for_timeout(500)
        await P[0].evaluate("() => { document.querySelector('#tg-root [data-tg=tvpick][data-id=dice]')?.click(); }"); await P[0].wait_for_timeout(300)
        await P[0].evaluate("() => { const f = document.querySelector('[data-tvsel=stake]'); if (f) { f.value = '25'; f.dispatchEvent(new Event('change', { bubbles: true })); } document.querySelector('#tg-root [data-tg=tvlay]').click(); }")
        for pg in P[1:]:
            await wait_for(pg, "() => { TOGETHER.api.render(); return !!document.querySelector('#tg-root [data-tg=tvsit]'); }")
            await pg.evaluate("() => document.querySelector('#tg-root [data-tg=tvsit]')?.click()"); await pg.wait_for_timeout(300)
        seated = await wait_for(P[0], f"() => {{ TOGETHER.api.render(); const d = TOGETHER.all('table')[0]; return d && TAVGAMES.seatIds(d).length === {N}; }}")
        check(f"all {N} sit at the dice table", seated)
        await P[0].evaluate("() => document.querySelector('#tg-root [data-tg=tvstart]')?.click()")
        for i, pg in enumerate(P):
            await wait_for(pg, "() => { TOGETHER.api.render(); return !!document.querySelector('#tg-root [data-tg=tvroll]'); }")
            if i == 0:
                await pg.keyboard.press("r"); await pg.wait_for_timeout(400); await pg.keyboard.press("1"); await pg.wait_for_timeout(300); await pg.keyboard.press("r"); await pg.wait_for_timeout(300); await pg.keyboard.press("k")
            else:
                await pg.evaluate("() => document.querySelector('#tg-root [data-tg=tvroll]').click()"); await pg.wait_for_timeout(400)
                await pg.evaluate("() => document.querySelector('#tg-root [data-tg=tvhold][data-i=\"2\"]')?.click()"); await pg.wait_for_timeout(300)
                await pg.evaluate("() => document.querySelector('#tg-root [data-tg=tvkeep]')?.click()")
            await pg.wait_for_timeout(300)
        keys = await P[0].evaluate("() => { const d = TOGETHER.all('table')[0], m = d.moves[window.__dbg.save().id]; return m && m.done && m.n === 2 && m.held[0] === 1; }")
        check("PC keys play the dice (R throw, 1 keep, K keep the hand)", keys)
        wins = []
        for pg in P:
            await wait_for(pg, "() => { TOGETHER.api.render(); return !!document.querySelector('#tg-root .sp-champ'); }")
            wins.append(await pg.evaluate("() => document.querySelector('#tg-root .sp-champ')?.textContent || ''"))
        check("every phone shows the same winner", wins[0] and all(w == wins[0] for w in wins), wins[0])
        await P[0].screenshot(path=os.path.join(OUT, f"dice_{N}.png"))
        g0 = sum([await pg.evaluate("window.__dbg.save().gold") for pg in P])
        for pg in P: await pg.evaluate("() => document.querySelector('#tg-root [data-tg=tvclaim]')?.click()"); await pg.wait_for_timeout(500)
        g1 = sum([await pg.evaluate("window.__dbg.save().gold") for pg in P])
        check("the pot is only the stakes", g1 - g0 == 25 * N, f"{g0} -> {g1}")
        # stage 4a: a trade run together
        for pg in P: await pg.evaluate(here, "Whiterun")
        for pg in P: await pg.evaluate("() => { const S = window.__dbg.save(); S.gold = 3000; document.querySelectorAll('#modal,.modal,#dft,#dfbar').forEach(m => m.remove()); TOGETHER._tab('convoy'); TOGETHER.api.openSocial('together'); }")
        await P[0].wait_for_timeout(400)
        await P[0].evaluate("() => document.querySelector('#tg-root [data-tg=cvstart]')?.click()")
        cv_all = True
        for i, pg in enumerate(P):
            cv_all = cv_all and await wait_for(pg, "() => { TOGETHER.api.render(); return !!document.querySelector('#tg-root [data-tg=cvrole]'); }")
        check("every phone gets the wagons", cv_all)
        roles4 = ["guard", "driver", "scout", "trader"]
        await asyncio.gather(*[pg.evaluate(f"() => document.querySelector('#tg-root [data-tg=cvrole][data-id={roles4[i % 4]}]').click()") for i, pg in enumerate(P)])
        for pg in P:
            await pg.wait_for_timeout(300); await pg.evaluate("() => TOGETHER.api.render()")
            await pg.evaluate("() => [...document.querySelectorAll('#tg-root [data-tg=cvload]')].pop()?.click()"); await pg.wait_for_timeout(300)
        loaded = await wait_for(P[0], f"() => {{ TOGETHER.api.render(); const d = CONVOY.mine(window.__dbg.save()); return d && Object.keys(d.by || {{}}).length === {N} && Object.keys(d.roles || {{}}).length === {N}; }}")
        check("everyone takes a job and loads crates", loaded)
        await P[0].screenshot(path=os.path.join(OUT, f"convoy_{N}.png"))
        await P[0].evaluate("() => document.querySelector('#tg-root [data-tg=cvroll]')?.click()")
        rolled = True
        for pg in P: rolled = rolled and await wait_for(pg, "() => CONVOY.mine(window.__dbg.save())?.state === 'rolling'")
        check("the wagons roll out on every phone", rolled)
        to = await P[0].evaluate("() => CONVOY.mine(window.__dbg.save()).to")
        for pg in P: await pg.evaluate(here, to)
        await P[0].evaluate("() => { TOGETHER.api.render(); document.querySelector('#tg-root [data-tg=cvsell]')?.click(); }")
        for _ in range(6):
            if await P[0].evaluate("() => CONVOY.mine(window.__dbg.save())?.state === 'sold'"): break
            await P[0].evaluate("() => document.querySelector('#dft [data-dft=retreat]')?.click()"); await P[0].wait_for_timeout(700)
        sold = await wait_for(P[0], "() => CONVOY.mine(window.__dbg.save())?.state === 'sold'")
        check("the leader unloads in " + to, sold)
        sells = []
        for pg in P:
            await pg.evaluate("() => { document.querySelectorAll('#modal,.modal,#dft,#dfbar').forEach(m => m.remove()); TOGETHER.api.render(); }")
            await wait_for(pg, "() => { TOGETHER.api.render(); return !!document.querySelector('#tg-root [data-tg=cvclaim]'); }")
            g0 = await pg.evaluate("window.__dbg.save().gold")
            await pg.evaluate("() => document.querySelector('#tg-root [data-tg=cvclaim]')?.click()"); await pg.wait_for_timeout(500)
            sells.append(await pg.evaluate("window.__dbg.save().gold") - g0)
        check("everyone sells their own crates", all(x > 0 for x in sells), str(sells))
        # stage 4b: a great event in town, everyone rallies, one shared bar
        for pg in P:
            await pg.evaluate("""() => { const S = window.__dbg.save(); const t = G.now(); const ev = { ...GREATEV.eventIn(Math.floor(t / GREATEV.BLOCK)), kind: 'siege', place: 'Whiterun', warn: t - 60, start: t, end: t + 3600, id: 'gev-test' };
                GREATEV.current = () => ev; RALLY._ev = ev; S.location = 'Whiterun'; [S.x, S.y] = WORLD.places.Whiterun.slice(0, 2); S.trip = null; window.__dbg.publish();
                document.querySelectorAll('#modal,.modal,#dft,#dfbar').forEach(m => m.remove()); TOGETHER._tab('rally'); TOGETHER.api.openSocial('together'); }""")
        await P[0].wait_for_timeout(500)
        await asyncio.gather(*[pg.evaluate("() => document.querySelector('#tg-root [data-tg=rlwork]')?.click()") for pg in P])
        same_bar = await wait_for(P[0], f"() => {{ TOGETHER.api.render(); return RALLY.bar(GREATEV.current()).n === {N}; }}")
        bars = [await pg.evaluate("() => RALLY.bar(GREATEV.current()).total") for pg in P]
        check("every helper fills one shared bar, the same on every phone", same_bar and len(set(bars)) == 1, str(bars))
        await P[0].screenshot(path=os.path.join(OUT, f"rally_{N}.png"))
        # Polish
        await P[1].evaluate("() => { const pr = JSON.parse(localStorage.getItem('rotn_prefs') || '{}'); pr.lang = 'pl'; localStorage.setItem('rotn_prefs', JSON.stringify(pr)); }")
        check("no page errors", not errs, "; ".join(errs[:3]))
        await b.close()
    bad = results.count(False)
    print(f"together_ui: {len(results) - bad}/{len(results)} ok")
    sys.exit(1 if bad else 0)
asyncio.run(main())
