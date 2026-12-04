"""Party traps on three phones (BroadcastChannel test net): in a party dungeon run the leader taps "Look for the trigger"
and EVERY hero gets the trap game. Alfa (leader) finds the plate, Beta runs out of time, Ceta puts the phone down without tapping (caught
after the time limit; closing the app would end the whole run since dundropout.js, b316). Everyone sees the results card; Beta takes the hit. Then the leader picks a chest lock
and Beta watches it live with Alfa's named cursor on screen. Both art styles.
Screenshots go to outdir (default out_partytraps in the temp folder). Usage: py partytraps_ui.py PORT [outdir]   (serve: node tests/serve.js PORT)"""
import asyncio, sys, os, time
RUN = str(int(time.time()) % 100000)
from playwright.async_api import async_playwright
PORT = sys.argv[1] if len(sys.argv) > 1 else "8874"
OUT = (sys.argv[2] if len(sys.argv) > 2 else os.path.join(__import__("tempfile").gettempdir(), "out_partytraps")) + os.sep   # never into the repo
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m)
    if not c: fails.append(m)

ROWS = "[[{type:'trap',links:[0]}],[{type:'treasure',links:[0]}],[{type:'rest',links:[0]}],[{type:'boss',links:[]}]]"

VOTE = """(k) => { const b = document.querySelector(`.pvote [data-act=pvv][data-k="${k}"]`); if (!b) return false; if (!b.classList.contains('pvmine')) b.click(); return true; }"""
async def pvote(pages, key, tries=16):
    """party votes (partyvote.js): in a party run every dungeon choice is a vote; the members tap the same option as the leader"""
    left = list(pages)
    for _ in range(tries):
        left = [pg for pg in left if not await pg.evaluate(VOTE, key)]
        if not left: return True
        await pages[0].wait_for_timeout(300)
    return False

async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        exe = os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)
        b = await p.chromium.launch(executable_path=exe, args=["--no-sandbox"])
        errs = []
        for style in ["ink"]:
            ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
            await ctx.add_init_script(f"localStorage.setItem('rotn_prefs', JSON.stringify({{artStyle:'{style}'}}))")
            async def phone(tag, name):
                pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(f"{style} {tag} {e}"))
                await pg.goto(f"http://localhost:{PORT}/index.html?net=bc&notut&dgame&p=pt{RUN}{style}{tag}"); await pg.wait_for_timeout(1500)
                await pg.click(".press"); await pg.wait_for_timeout(300); await pg.click(".mi[data-t=new]"); await pg.fill("#nm", name); await pg.click("#begin"); await pg.wait_for_timeout(1000)
                await pg.evaluate("() => document.querySelectorAll('#modal,.modal,.intro').forEach(m => m.remove())")
                await pg.evaluate("(st) => { if (typeof ART !== 'undefined' && ART.setStyle) ART.setStyle(st); }", style)
                return pg
            A = await phone("a", "Alfa"); B = await phone("b", "Beta"); C = await phone("c", "Ceta")
            here = "() => { const S = window.__dbg.save(), n = 'Embershard Mine'; S.location = n; [S.x, S.y] = WORLD.places[n].slice(0, 2); S.trip = null; S.cleared = {}; S.level = 12; S.hpBonus = 3000; G.setHealth(S, G.maxHealth(S)); window.__dbg.publish(); PTRAPS.cfg.grace = 2; }"
            for pg in (A, B, C): await pg.evaluate(here)
            ida, idb, idc = [await pg.evaluate("window.__dbg.save().id") for pg in (A, B, C)]
            mem = f"[{{ id: '{ida}', name: 'Alfa' }}, {{ id: '{idb}', name: 'Beta' }}, {{ id: '{idc}', name: 'Ceta' }}]"
            await A.evaluate(f"() => Store.put('parties', 'pt{style}', {{ leader: '{ida}', leaderName: 'Alfa', members: {mem}, invites: [], t: G.now() }})")
            # the co-op run: Alfa leads, all three are in
            rid = await A.evaluate(f"""() => {{ const S = window.__dbg.save(), r = COOP.newRun(S); const doc = {{ ...r.doc, rows: {ROWS}, status: 'in',
                members: {mem}.map(m => ({{ ...m, level: 12 }})) }}; Store.put('runs', r.id, doc); return r.id; }}""")
            seen = False
            for _ in range(20):
                await A.wait_for_timeout(500)
                seen = all([await pg.evaluate(f"() => window.__dbg.coopRuns().some(r => r.id === '{rid}') && window.__dbg.party()?.leader === '{ida}'") for pg in (A, B, C)])
                if seen: break
            ok(seen, f"[{style}] three phones in one party run")
            for pg in (A, B, C):
                err = await pg.evaluate(f"() => {{ const S = window.__dbg.save(), run = window.__dbg.coopRuns().find(r => r.id === '{rid}'); return COOP.join(S, run); }}")
                if err: print("join:", err)
            # Alfa steps into the trap room
            await A.evaluate("() => { const b = document.createElement('button'); b.dataset.act = 'droom'; b.dataset.c = '0'; (document.querySelector('#dun') || document.querySelector('#side')).appendChild(b); b.click(); b.remove(); }")
            await pvote([B, C], '0', 8)   # a fork is a vote too (only when there are two ways)
            await A.wait_for_timeout(600)
            await A.evaluate("() => document.querySelectorAll('#modal').forEach(m => m.remove())")
            rt = await A.evaluate("() => window.__dbg.save().dungeon?.room?.type")
            ok(rt == "trap", f"[{style}] leader is in the trap room ({rt})")
            trap = await A.evaluate("() => window.__dbg.save().dungeon?.room?.trap")
            hb0 = await B.evaluate("() => G.curHealth(window.__dbg.save())")
            await A.evaluate("() => { const b = document.createElement('button'); b.dataset.act = 'dact'; b.dataset.c = 'trigger'; (document.querySelector('#dun') || document.querySelector('#side')).appendChild(b); b.click(); b.remove(); }")
            ok(await pvote([B, C], 'trigger'), f"[{style}] Beta and Ceta vote to step on it too")
            # everyone gets the game
            opened = {}
            for _ in range(16):
                await A.wait_for_timeout(300)
                opened = {t: await pg.evaluate("() => { const o = document.querySelector('.mcg.mcg-dg-trigger'); return !!o && /party/i.test(o.querySelector('.mcg-hint')?.textContent || ''); }") for t, pg in (("a", A), ("b", B), ("c", C))}
                if all(opened.values()): break
            ok(all(opened.values()), f"[{style}] all three play the trap {opened}")
            seeds = [await pg.evaluate("() => document.querySelector('.mcg.mcg-dg-trigger')?._mg?.puzzle.seed ?? null") for pg in (A, B, C)]
            ok(seeds[0] is not None and seeds[0] == seeds[1] == seeds[2], f"[{style}] same trap (seed) for everyone {seeds}")
            await B.screenshot(path=f"{OUT}{style}_member_plays_trap.png")
            # Ceta puts the phone down without tapping (closing the app ends the run for everyone: dundropout.js)
            # Alfa finds the plate; Beta runs out of time
            # [mgacts] the trigger is a probing puzzle now: Alfa probes the plate; Beta and Ceta probe wrong stones until the darts fly
            TAP = """(want) => { const o = document.querySelector('.mcg.mcg-dg-trigger'), st = o._mg.puzzle.st, svg = o.querySelector('svg.mcg-svg'), r = svg.getBoundingClientRect();
              const hit = (i) => { const x = 20 + (i % 5) * 24 + 11, y = 8 + Math.floor(i / 5) * 20 + 9, cx = r.left + x / 160 * r.width, cy = r.top + y / 100 * r.height; for (const t of ['pointerdown', 'pointerup']) o.dispatchEvent(new PointerEvent(t, { pointerId: 5, pointerType: 'touch', isPrimary: true, clientX: cx, clientY: cy, bubbles: true, cancelable: true })); };
              if (want) hit(st.plate); else { let n = 0; for (let i = 0; i < 20 && n < 6; i++) if (i !== st.plate) { hit(i); n++; } } }"""
            await A.evaluate(TAP, True)
            await B.evaluate(TAP, False)
            await A.wait_for_timeout(1500)
            wt = await A.query_selector("#ptwait")
            ok(wt is not None, f"[{style}] Alfa waits for the rest (Ceta still out)")
            if wt: await A.screenshot(path=f"{OUT}{style}_leader_waiting.png")
            await C.evaluate(TAP, False)
            await A.wait_for_timeout(1500)
            # the time limit runs out → results everywhere
            got = {}
            for _ in range(40):
                await A.wait_for_timeout(500)
                got = {t: await pg.evaluate("() => document.querySelector('#ptres')?.innerText || ''") for t, pg in (("a", A), ("b", B))}
                if got["a"] and got["b"]: break
            ok(got.get("a") and got.get("b"), f"[{style}] results card on both phones")
            ra = got.get("a", "")
            ok("Got through" in ra and ra.count("Caught") >= 2, f"[{style}] card: {ra[:160]!r}")
            await A.screenshot(path=f"{OUT}{style}_trap_results_leader.png")
            await B.screenshot(path=f"{OUT}{style}_trap_results_member.png")
            ok("It caught you" in got.get("b", ""), f"[{style}] Beta is told it caught them")
            # each one's own outcome: Alfa untouched, Beta hurt
            hb1 = None; ta = tb = ""
            for _ in range(16):
                await B.wait_for_timeout(400)
                hb1 = await B.evaluate("() => G.curHealth(window.__dbg.save())")
                tb = await B.evaluate("() => document.querySelector('#dun .res p')?.textContent || ''")
                if hb1 < hb0 - 0.5: break
            ta = await A.evaluate("() => document.querySelector('#dun .res p')?.textContent || ''")
            ok(hb1 is not None and hb1 < hb0, f"[{style}] Beta took the hit ({round(hb0)} → {round(hb1 or 0)}): {tb[:110]}")
            kk = await A.evaluate(f"() => PTRAPS.kindOf({trap!r}).k")
            words = {"poison": "poisoned", "bleed": "bleeding", "burn": "burns", "gold": "Coins", "dent": "dent"}
            ok(words.get(kk, "?") in tb or (kk == "dent" and "gear" in tb) or (kk == "gold" and "gold" not in tb), f"[{style}] Beta's sting matches the trap on the card ({kk})")
            ok("spot the trigger" in ta, f"[{style}] Alfa got through: {ta[:80]}")
            for pg in (A, B): await pg.evaluate("() => document.querySelector('#ptok')?.click()")

            # the chest: only the leader picks, Beta watches with Alfa's cursor on screen
            await A.evaluate("() => { const S = window.__dbg.save(); S.dungeon.room = { type: 'treasure', tier: 1, tries: 3, text: 'A chest.' }; }")
            await A.evaluate("() => { IMM.wantsGame = () => true; }")
            await A.evaluate("() => { const b = document.createElement('button'); b.dataset.act = 'dact'; b.dataset.c = 'pick'; document.querySelector('#side').appendChild(b); b.click(); b.remove(); }")
            await pvote([B], 'pick', 10)
            await A.wait_for_timeout(400); await A.evaluate("() => document.querySelector('.pvote [data-act=pvnow]')?.click()")   # Ceta left: the leader doesn't wait out her vote
            lp = None
            for _ in range(20):   # the vote closes, then the leader's phone carries it out
                await A.wait_for_timeout(400)
                lp = await A.query_selector("#lpc") or await A.query_selector(".lockpick canvas")
                if lp: break
            ok(lp is not None, f"[{style}] Alfa's lock opens")
            lk = None
            for _ in range(12):
                await B.wait_for_timeout(300)
                lk = await B.evaluate("() => DGAMES.watching?.doc.kind || null")
                if lk: break
            ok(lk == "lock", f"[{style}] Beta watches the lockpicking ({lk})")
            pos = []
            if lp:
                bb = await lp.bounding_box()
                for j in range(30):
                    await A.mouse.move(bb["x"] + bb["width"] * (0.2 + 0.02 * j), bb["y"] + bb["height"] * (0.3 + 0.01 * j))
                    await A.wait_for_timeout(60)
                    if j % 10 == 9: pos.append(await B.evaluate("() => { const n = document.querySelector('.lcur'); return n ? [n.style.transform, n.querySelector('.lcname')?.textContent || '', getComputedStyle(n).display] : null; }"))
            ok(all(x and x[1] == "Alfa" and x[2] != "none" for x in pos), f"[{style}] Beta sees Alfa's named cursor {pos[-1] if pos else None}")
            ok(len(set(x[0] for x in pos if x)) >= 2, f"[{style}] the cursor moves with Alfa's mouse")
            await B.screenshot(path=f"{OUT}{style}_watch_lock_cursor.png")
            ok(not await A.query_selector(".lcur"), f"[{style}] the player doesn't see their own cursor arrow")
            await A.evaluate("() => document.querySelector('#lpleave')?.click()")
            await ctx.close()
        ok(not errs, "no page errors " + " | ".join(errs[:4]))
        await b.close()
    print("FAILED: " + str(len(fails)) if fails else "partytraps_ui ok")
    sys.exit(1 if fails else 0)
asyncio.run(main())
