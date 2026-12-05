const __GAME = process.env.W || require("path").join(__dirname, "../game/");
// One-tap gathering (gather2.js): ore veins and deadwood on the map, walk-then-gather, regrowth, fog (spotted or near),
// skipped mini-games give the average harvest, auto-pick on by default and only on the route, tools, perks, save round-trip.
const fs = require("fs"), vm = require("vm");
const W = process.env.W || __GAME + "";
const c = { console, Math, Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy };
vm.createContext(c);
const files = ["data.js", "world.js", "terrain.js", "formulas.js", "perks.js", "perkfx.js", "powers.js", "engine.js", "events.js", "dungeons.js", "towns.js", "wevents.js", "enchanting.js", "quests.js", "smithing.js", "roam.js"];
if (fs.existsSync(W + "solworld.js")) files.push("solworld.js");
files.push("explore.js", "cooking.js", "gather.js", "mp.js", "harvest.js", "gatherui.js", "i18n_gather2.js", "gather2.js");
for (const f of files) vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c);
let fails = 0;
c.ok = (cond, msg) => { if (!cond) { fails++; console.log("FAIL", msg); } else console.log("ok  ", msg); };
vm.runInContext(`var ICONART = { item: (id) => "<i>" + id + "</i>" };`, c);
vm.runInContext(`
function hero(level=10){ const s=G.newSave("p"+Math.random(),"T","nord"); s.level=level; G.setHealth(s,G.maxHealth(s)); s.location=null; s.trip=null; return s; }
const N = GATHER2.nodes(), veins = N.filter(n=>n.kind==="vein"), wood = N.filter(n=>n.kind==="wood");
ok(veins.length > 40, "ore veins on the map: " + veins.length);
ok(wood.length > 35, "deadwood in the forests: " + wood.length);
ok(N.every(n => D.ITEMS[n.item]), "every node gives a real item");
ok(veins.every(n => [Terrain.T.ROCKY, Terrain.T.MOUNTAIN, Terrain.T.VOLCANIC].includes(Terrain.typeAtPos(n.pos))), "veins sit on rocky ground or mountainsides");
ok(wood.every(n => [Terrain.T.FOREST, Terrain.T.PINE, Terrain.T.AUTUMN].includes(Terrain.typeAtPos(n.pos))), "deadwood sits in forests");
ok(new Set(N.map(n=>n.id)).size === N.length && N.every(n => GATHER2.isOwn(n.id)), "ids unique and never clash with plant ids");
ok(veins.filter(n=>!WORLD.isSol(n.pos) && WORLD.holdAt(n.pos)==="The Reach").some(n=>n.item==="ore_silver"), "the Reach has silver veins");
ok(!GATHER2.games(), "gathering mini-games are skipped by default");
const T0 = 1e6;

// fog: unseen and far → not on the map; near → on the map; passing → spotted for good
{
  const s = hero(), v = veins[10];
  s.x = v.pos[0] + 0.3; s.y = v.pos[1]; if (!WORLD.onMap || true) {}
  ok(!GATHER2.marks(s, T0).some(m=>m.id===v.id), "a far vein you never passed isn't shown");
  s.x = v.pos[0] + 40/1000; s.y = v.pos[1];
  ok(GATHER2.marks(s, T0).some(m=>m.id===v.id), "standing near a vein shows it");
  s.x = v.pos[0]; s.y = v.pos[1]; GATHER.onStep(s, ()=>{}, T0);
  ok(GATHER2.st(s).seen[v.id], "passing a vein on the road spots it");
  s.x = v.pos[0] + 0.3; ok(GATHER2.marks(s, T0).some(m=>m.id===v.id && m.ripe), "a spotted vein stays on the map, ready");
}
// walk then gather: too far → walk; at it → one tap
{
  const s = hero(), v = veins[20];
  s.x = v.pos[0] + 0.1; s.y = v.pos[1];
  const far = GATHER.act(s, "gpick", v.id, T0); ok(far.err && /far/.test(far.err), "far away: too far, walk closer");
  const tg = GATHER2.target(s, "__gnode:" + v.id); ok(tg.pos && Math.hypot((tg.pos[0]-v.pos[0])*1000,(tg.pos[1]-v.pos[1])*700) < 30, "Walk here leads right to the vein");
  s.x = tg.pos[0]; s.y = tg.pos[1];
  const np = GATHER.act(s, "gpick", v.id, T0); ok(np.err && np.nopick, "no pickaxe: a one-line hint where to buy one");
  G.give(s, "pickaxe", 1);
  const ore0 = s.inv.filter(r=>r.item===v.item).reduce((a,r)=>a+r.qty,0);
  const r = GATHER.act(s, "gpick", v.id, T0); ok(r.ok && /^\\+\\d/.test(r.text), "one tap mines it: " + r.text);
  const ore1 = s.inv.filter(r=>r.item===v.item).reduce((a,r)=>a+r.qty,0); ok(ore1 - ore0 >= 1 && ore1 - ore0 <= 2, "1-2 ore from a wild vein");
  ok(s.inv.some(r=>/^pickaxe/.test(r.item)), "the pickaxe isn't used up");
  const again = GATHER.act(s, "gpick", v.id, T0 + 10); ok(again.err && /comes back/.test(again.err), "a mined vein needs time");
  ok(!GATHER2.marks(s, T0 + 10).find(m=>m.id===v.id).ripe, "it shows faded on the map while it grows back");
  ok(GATHER.act(s, "gpick", v.id, T0 + GATHER2.REGROW + 1).ok, "it comes back after an in-game day");
  const p = hero(); p.perks = { ...(p.perks||{}), prospector: 1 }; G.give(p, "pickaxe", 1); p.x = v.pos[0]; p.y = v.pos[1];
  // Compare identical rolls, not independent samples that can mask the exact perk bonus.
  let okBonus = true;
  for (let i = 0; i < 40; i++) {
    const roll = () => i % 2 === 0 ? 0.25 : 0.75;
    const t = T0 + (i + 5) * (GATHER2.REGROW + 1);
    const plain = GATHER2.take(s, v.id, t, roll), better = GATHER2.take(p, v.id, t, roll);
    okBonus = okBonus && plain.ok && better.ok && plain.n === (i % 2 === 0 ? 2 : 1) && better.n === plain.n + 1;
  }
  ok(okBonus, "Prospector: exactly one extra ore on each of 40 paired harvests");
}
// deadwood needs no tool
{
  const s = hero(), w = wood[5]; s.x = w.pos[0]; s.y = w.pos[1];
  const r = GATHER.act(s, "gpick", w.id, T0); ok(r.ok && s.inv.some(x=>x.item==="mat_firewood"), "deadwood: one tap, firewood, no tool");
}
// herbs: a tap is the average hand harvest (2 of a plant), Green Thumb doubles; Sure Hands sometimes perfect
{
  const n = GATHER.nodes().find(x=>x.ing==="ing_lavender") || GATHER.nodes().find(x=>!/nirnroot|pearl/.test(x.ing));
  const s = hero(); s.x = n.pos[0]; s.y = n.pos[1];
  const r = GATHER.act(s, "gpick", n.id, T0); ok(r.ok && r.n === 2 && r.grade === "good", "skipped mini-game = a good hand harvest: " + r.n);
  const g = hero(); g.perks = { ...(g.perks||{}), green_thumb: 1 }; g.x = n.pos[0]; g.y = n.pos[1];
  ok(GATHER.act(g, "gpick", n.id, T0).n === 4, "Green Thumb still doubles it");
  ok(!HARVEST.canQuick(s, n.ing), "no second Quick pick button while mini-games are skipped");
  const sh = hero(); sh.perks = { ...(sh.perks||{}), forager: 1, sure_hands: 1 }; let perfect = 0;
  for (let i = 0; i < 400; i++) if (GATHER2.skipGrade(sh) === "perfect") perfect++;
  ok(perfect > 60 && perfect < 140, "Sure Hands: about one skipped pick in four is perfect (" + perfect + "/400)");
  ok([...Array(50)].every(() => GATHER2.skipGrade(s) === "good"), "without it, always good");
}
// gather all: herbs + veins + wood in reach, one tap
{
  let spot = null;
  for (const v of veins) { const near = GATHER.around(v.pos, 40); if (near.length) { spot = { v, h: near[0] }; break; } }
  if (spot) {
    const s = hero(); G.give(s, "pickaxe", 1); s.x = spot.v.pos[0]; s.y = spot.v.pos[1];
    GATHER.st(s).seen[spot.h.id] = 1;
    const list = GATHER2.inReach(s, T0); ok(list.some(x=>x.kind==="vein") && list.some(x=>x.kind==="herb"), "in reach: a vein and a plant");
    const r = GATHER.act(s, "gpickall", null, T0); ok(r.ok && Object.keys(r.got).length >= 2, "Gather all takes both in one tap: " + r.text);
    ok(GATHER2.inReach(s, T0 + 1).length === 0, "then nothing is left in reach");
  } else ok(true, "(no vein next to a plant on this map)");
}
// auto-pick: on by default once per save, only what you pass, and it can be switched off for good
{
  const s = hero(); ok(GATHER.st(s).auto === true, "a new character picks plants as they pass");
  const old = hero(); old.gather = { seen:{}, picked:{}, beds:{}, got:{}, auto:false, forage:0 };
  ok(GATHER.st(old).auto === true, "an old save gets auto-pick switched on once");
  GATHER2.prefTap("gatherAuto", false, old); ok(GATHER.st(old).auto === false && GATHER.st(old).auto === false, "switched off, it stays off");
  const n = GATHER.nodes().find(x=>!/nirnroot|pearl/.test(x.ing)), far = GATHER.nodes().find(x=>Math.hypot((x.pos[0]-n.pos[0])*1000,(x.pos[1]-n.pos[1])*700) > 200);
  const a = hero(); a.x = n.pos[0]; a.y = n.pos[1];
  const logs = []; GATHER.onStep(a, (m)=>logs.push(m), T0);
  ok(GATHER.st(a).picked[n.id] && !GATHER.st(a).picked[far.id], "auto-pick takes the patch you walk past, not one far away");
  const toasts = []; GATHER2.mount({ toast: (t)=>toasts.push(t) }); GATHER2.note({ ing_lavender: 2 }); GATHER2.flush(true);
  ok(toasts.length === 1 && /Picked on the way/.test(toasts[0]), "a short summary toast of what you picked on the way");
  GATHER2.mount(null);
}
// the map card: Walk here when far, one-tap Gather when there
{
  const s = hero(), w = wood[9]; s.x = w.pos[0] + 0.05; s.y = w.pos[1];
  const ctx = { fmtMin: (m) => Math.round(m) + " min" }, base = { kind: "place" };
  const far = GATHER2.spec(s, "__gnode:" + w.id, ctx, base); ok(far && far.actions[0].data.act === "go" && far.actions[0].data.place === "__gnode:" + w.id, "far: the card offers Walk here");
  s.x = w.pos[0]; s.y = w.pos[1];
  const here = GATHER2.spec(s, "__gnode:" + w.id, ctx, base); ok(here.actions[0].data.act === "gpick" && here.actions[0].pri, "there: the card's one button gathers it");
  const tr = { k: 2000, ox: 0, oy: 0 }, hit = GATHER2.at(s, tr, 1, 1, w.pos[0] * 2000, w.pos[1] * 2000, 2);
  ok(hit && hit.id === w.id, "tapping the marker finds it");
  ok(!GATHER2.at(s, tr, 1, 1, w.pos[0] * 2000, w.pos[1] * 2000, 0.6), "too far zoomed out: markers aren't tappable (they aren't drawn)");
}
// herbs near you show on the map even before you've spotted them
{
  const n = GATHER.nodes()[50], s = hero(); s.x = n.pos[0] + 30/1000; s.y = n.pos[1];
  ok(GATHER.marks(s, T0).some(m=>m.id===n.id), "a plant right next to you shows on the map");
}
// a brand-new hero who hasn't reached gathering yet (unlocks.js / featlock.js) sees no markers
{
  const n = GATHER.nodes()[50], s = hero(); s.x = n.pos[0]; s.y = n.pos[1];
  globalThis.UNLOCKS = { get: (id) => id === "gathering" ? { id } : null, open: (st, id) => !!(st.unlocks && st.unlocks[id]) };
  ok(!GATHER.marks(s, T0).length && !GATHER2.marks(s, T0).length, "gathering still locked: no markers on the map");
  s.unlocks = { gathering: "story" };
  ok(GATHER.marks(s, T0).some(m=>m.id===n.id), "gathering opened: the markers show");
  delete globalThis.UNLOCKS;
}
// save round-trip
{
  const s = hero(), v = veins[3]; G.give(s, "pickaxe", 1); s.x = v.pos[0]; s.y = v.pos[1]; GATHER.act(s, "gpick", v.id, T0);
  const s2 = JSON.parse(JSON.stringify(s));
  ok(GATHER.act(s2, "gpick", v.id, T0 + 5).err, "a mined vein stays mined after save and load");
  ok(GATHER2.st(s2).seen[v.id], "spotted things stay spotted");
}
`, c);
console.log(fails ? `${fails} FAILED` : "all ok");
process.exit(fails ? 1 : 0);
