"""Our own names on screen (WORLDNAMES, new campaign only). Walks the new-campaign screens of nc_screens_ui.py at
412x915 in English and Polish and, on every screen, reads all visible text and the map canvas labels and checks that no
old Skyrim name is left. Then, with the switch OFF, checks the old names are still shown (the live game is unchanged).
Usage: python rename_ui.py PORT     (node serve.js PORT)   SHOTS=/dir for screenshots (default /tmp/rename_ui)"""
import asyncio, os, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(__file__))
import nc_screens_ui as M

M.OUT = os.environ.get("SHOTS", "/tmp/rename_ui"); os.makedirs(M.OUT, exist_ok=True)
fails = []
def ok(c, m):
    print(("ok   " if c else "FAIL ") + m)
    if not c: fails.append(m)

# the old names, from the page's own table; words that are also ordinary words are skipped
SCAN = r"""()=>{
  if (typeof WORLDNAMES==='undefined') return ['no WORLDNAMES'];
  WORLDNAMES.init(); const pl = (typeof I18N!=='undefined' && I18N.lang && I18N.lang()==='pl');
  const old = new Set();
  for (const e of WORLDNAMES.list()) if (!e.oldEn.startsWith('#')) for (const x of e.oldEn.split('/')) if (x.length > 3 && /^[A-Z]/.test(x)) old.add(x);
  if (pl) for (const f of WORLDNAMES.PLF.keys()) if (f.length > 3 && /^\p{Lu}/u.test(f)) old.add(f);
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rx = new RegExp('(?<![\\p{L}\\p{N}_])(' + [...old].sort((a,b)=>b.length-a.length).map(esc).join('|') + ')(?![\\p{L}\\p{N}_])', 'u');
  const text = (document.body.innerText || '') + '\n' + [...document.querySelectorAll('[title],[aria-label],[placeholder]')].map(e => (e.title||'')+' '+(e.getAttribute('aria-label')||'')+' '+(e.placeholder||'')).join('\n');
  const out = [];
  for (const line of text.split('\n')) { const m = line.match(rx); if (m) out.push(m[1] + ' in: ' + line.trim().slice(0, 90)); }
  return [...new Set(out)].slice(0, 12);
}"""
# canvas text (map labels, fight scene): every fillText call is recorded after the rename hook
CANVAS = """()=>{ if (window.__cv) return; window.__cv=[]; const P=CanvasRenderingContext2D.prototype, f=P.fillText;
  P.fillText=function(t,...a){ try{ if (typeof t==='string' && t.length>2 && window.__cv.length<4000) window.__cv.push(t);}catch(e){} return f.call(this,t,...a); }; }"""
CVSCAN = r"""()=>{ WORLDNAMES.init(); const old=new Set(); for (const e of WORLDNAMES.list()) if (!e.oldEn.startsWith('#')) for (const x of e.oldEn.split('/')) if (x.length>3 && /^[A-Z]/.test(x)) old.add(x);
  const esc=(s)=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); const rx=new RegExp('(?<![\\p{L}])('+[...old].map(esc).join('|')+')(?![\\p{L}])','iu');
  const bad=[...new Set((window.__cv||[]).filter(t=>rx.test(t)))].slice(0,10); window.__cv=[]; return bad; }"""

orig_shot = M.shot
async def shot(pg, tag, what, sel=None):
    issues = await orig_shot(pg, tag, what, sel)
    left = await pg.evaluate(SCAN)
    ok(not left, f"[{tag}] {what}: no old names on screen" + ("" if not left else " — " + " | ".join(left)))
    try:
        if what == "map": ok(await pg.evaluate("(window.__cv||[]).length") > 5, f"[{tag}] map: canvas labels are recorded")
        cv = await pg.evaluate(CVSCAN)
        ok(not cv, f"[{tag}] {what}: no old names drawn on canvas" + ("" if not cv else " — " + " | ".join(cv)))
    except Exception: pass
    return issues
M.shot = shot
M.ok = lambda c, m: print(("ok   " if c else "note ") + m)          # layout is nc_screens_ui's job; here only names count

# the recorder must sit UNDER the rename and Polish canvas hooks, so it sees the final text: install it before the
# page's scripts by wrapping playwright so every new context gets it as an init script
class _Browser:
    def __init__(self, b): self._b = b
    def __getattr__(self, k): return getattr(self._b, k)
    async def new_context(self, **kw):
        ctx = await self._b.new_context(**kw); await ctx.add_init_script("(" + CANVAS + ")()"); return ctx
class _Chromium:
    def __init__(self, c): self._c = c
    async def launch(self, **kw): return _Browser(await self._c.launch(**kw))
class _P:
    def __init__(self, p): self.chromium = _Chromium(p.chromium)

async def off_check(p):
    """switch off: the live game still says Whiterun / Biała Grań"""
    for lang, want in (("en", "Whiterun"), ("pl", "Biała Grań")):
        b = await p.chromium.launch(args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width": 412, "height": 915}, device_scale_factor=2, has_touch=True)
        pg = await ctx.new_page()
        await pg.add_init_script('try { localStorage.setItem("rotn_wipenotice_seen", new Date(Date.now() + 3600e3).toISOString().slice(0, 10)); } catch (e) {}')
        if lang == "pl": await pg.add_init_script('try { localStorage.setItem("rotn_prefs", JSON.stringify({ lang: "pl" })); } catch (e) {}')
        await pg.goto(f"http://localhost:{M.PORT}/index.html?net=bc&notut&tb&p=rnoff{lang}")
        await pg.wait_for_function("typeof WORLDNAMES!=='undefined'")
        on = await pg.evaluate("WORLDNAMES.on()")
        ok(not on, f"[off {lang}] the rename layer is off without the campaign")
        r = await pg.evaluate(f"(()=>{{ const d=document.createElement('div'); d.textContent='{want}'; document.body.appendChild(d); return new Promise(res=>setTimeout(()=>res(d.textContent),300)); }})()")
        ok(r == want, f"[off {lang}] '{want}' stays '{r}'")
        await b.close()

async def main():
    async with async_playwright() as p:
        for lang in ("en", "pl"):
            await M.run(_P(p), 412, 915, lang)
        await off_check(p)
    print("RESULT", "OK" if not fails else f"{len(fails)} FAILED")
    sys.exit(1 if fails else 0)

if __name__ == "__main__":
    M.PORT = sys.argv[1] if len(sys.argv) > 1 else "8893"
    asyncio.run(main())
