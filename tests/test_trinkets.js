// Trinkets (trinkets.js, new campaign, hidden behind campaign2.js): the switch, two slots, every event hook in a real
// turn-based fight, the PFX (always-on) part for fights, travel, crafting, talking and gathering, enchanting a
// trinket, the Trinket Lore perk, item card / compare / party card / equipment screen bits, Polish.
//   W=/path/to/game/ node test_trinkets.js   -> "trinkets ok (N checks)"
const fs = require("fs"), vm = require("vm"), path = require("path");
const W = process.env.W || path.join(__dirname, "../game/");
const c = { console, Math: Object.create(Math), Date, JSON, Float64Array, Float32Array, Uint8Array, Int32Array, Uint16Array, Int16Array, Object, Array, Set, Map, Proxy, Number, String, RegExp, process };
c.Math.random = Math.random;
c.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
c.NC2_FORCE = true;   // the new campaign on while scripts load (adds the perk)
vm.createContext(c);
for (const f of fs.readFileSync(W + "index.html", "utf8").match(/<script src="[^"]+"/g).map((m) => m.slice(13, -1)).flatMap((f) => (f === "compdata.js" ? [f, "testsamples.js"] : [f])))   // + the test-only samples
  if (fs.existsSync(W + f) && !/^(store|ui)\.js$/.test(f)) { try { vm.runInContext(fs.readFileSync(W + f, "utf8").replace(/^const (\w+) =/m, "var $1 ="), c, { filename: f }); } catch (e) { /* page-only module */ } }
const TBT = fs.readFileSync(path.join(__dirname, "test_tbfight.js"), "utf8");
vm.runInContext(TBT.slice(TBT.indexOf("const LEVELS"), TBT.indexOf("{ const TUNE")) + "; this.make = make;", c);
const { G, D, TB, PFX, PERKS, ENCH, TRINKETS: TK, CAMPAIGN2, ITEMCMP, DOLL } = c;
let n = 0, fails = 0;
const OK = (v, m) => { n++; if (!v) { fails++; console.log("FAIL", m); } };
const enc = (name, L) => G.scaleEnemy({ ...D.ENCOUNTERS.find((e) => e.name === name) }, L);
const foeName = (D.ENCOUNTERS.find((e) => /bandit/i.test(e.name) && !e.boss) || D.ENCOUNTERS[0]).name;
const hero = (L = 20) => { const s = c.make("warrior", L); s.id = "tk1"; s.name = "Tester"; s.health = G.maxHealth(s); return s; };
const wear = (s, id, hint) => { const rid = G.give(s, id, 1); return [rid, G.equip(s, rid, hint)]; };
const fight = (s, L = 20) => { const f = new G.Fight(s, enc(foeName, L)); f.allies = []; return f; };
const sess = (s, L = 20) => { const f = fight(s, L); const ss = new TB.Session(f, { trySneak: false, t: G.now() }); ss.begin(); return ss; };
const always = () => 0, never = () => 0.999;

// ---- 0. module and switch
OK(TK && CAMPAIGN2, "trinkets.js and campaign2.js load");
OK(TK.SAMPLES.length >= 12 && TK.SAMPLES.every((d) => D.ITEMS[d.id] && D.ITEMS[d.id].slot === "trinket"), "12 sample trinkets exist as items");
OK(new Set(TK.SAMPLES.map((d) => d.cat)).size === 4, "all four categories are used (artifact, trophy, keepsake, token)");
OK(G.SLOTS.includes("trinket"), "trinket is a wearable slot");
{
  c.NC2_FORCE = false;
  const s = hero(); const [, m] = wear(s, "tk_s_wolf_fang");
  OK(/can't be equipped/.test(m), "switch off: trinkets can't be worn");
  OK(TK.dollRow(s, {}, () => "x") === "", "switch off: no trinket slots on the equipment screen");
  OK(TK.pfx(s, null).length === 0 && TK.fire({ s, ehp: 10, hp: 10 }, "hit", {}, always) === "", "switch off: no effects");
  OK(Object.keys(TK.cardBits(s)).length === 0, "switch off: nothing on your card");
  OK(TK.detailLines(s, { item: "tk_s_wolf_fang" }).some((l) => /can't wear this yet/.test(l)), "switch off: the item card says so");
  c.NC2_FORCE = true;
}
OK(CAMPAIGN2.on({ dev: { nc2: true } }), "a save's dev flag turns it on");

// ---- 1. two slots
{
  const s = hero();
  const [a, m1] = wear(s, "tk_s_wolf_fang"), [b] = wear(s, "tk_s_bear_claw");
  const eq = G.loadout(s).equipment;
  OK(/^Equipped/.test(m1) && eq.trinket === a && eq.trinket2 === b, "first goes in slot 1, second in slot 2");
  const [c3] = wear(s, "tk_s_iron_ribbon");
  OK(eq.trinket === c3 && eq.trinket2 === b, "a third swaps the first");
  G.equip(s, b, "trinket");
  OK(eq.trinket === b && eq.trinket2 == null, "one trinket can't sit in both slots");
  G.unequip(s, "trinket");
  OK(eq.trinket == null, "take one off");
  OK(G.wornSlot(s, c3) == null, "worn slot is gone after swapping");
  const html = TK.dollRow(s, G.equipment(s), (S, sl) => `[${sl}]`);
  OK(/\[trinket\]/.test(html) && /\[trinket2\]/.test(html), "equipment screen shows both trinket slots");
  if (DOLL) {
    const p = DOLL.picker(s, "trinket2");
    OK(/two trinkets/.test(p), "the slot picker explains trinkets");
    OK(DOLL.candidates(s, "trinket").length >= 2, "picker lists your trinkets");
  }
  if (ITEMCMP) { const [x] = wear(s, "tk_s_mothers_locket"); const [y] = wear(s, "tk_s_road_badge"); const rid = G.give(s, "tk_s_hourglass", 1);
    const w = ITEMCMP.worn(s, G.invRow(s, rid)); OK(Array.isArray(w) && w.length === 1, "compare: a new trinket replaces the first slot when both are full"); }
}

// ---- 2. always-on effects (PFX) outside fights
{
  const s = hero(); const t0 = PFX.num(s, "travel"), a0 = PFX.num(s, "alch"), e0 = PFX.num(s, "enctalk"), g0 = PFX.num(s, "gyield");
  wear(s, "tk_s_road_badge"); wear(s, "tk_s_guild_seal");
  OK(PFX.num(s, "travel") > t0, "travel: Wayfarers' Badge makes you faster");
  OK(PFX.num(s, "enctalk") > e0, "talking: better odds in road talks");
  OK(PFX.num(s, "alch") > a0 && PFX.num(s, "temper") >= 1, "crafting: stronger potions, better forge improvements");
  OK(PFX.num(s, "gyield") > g0 && PFX.num(s, "prospect") >= 1, "gathering: more from veins and gathering");
  const items = TK.wornItems(s).map((i) => i.name);
  OK(items.length === 2, "two worn trinkets read");
  OK(TK.cardBits(s).trk.length === 2 && /✧/.test(TK.cardText(TK.cardBits(s))), "party card shows your trinkets");
  OK(TK.detailLines(s, { item: "tk_s_road_badge" }).some((l) => /faster travel/.test(l)), "item card explains the effect");
}

// ---- 3. fight events (unit, with the dice forced)
{
  const s = hero(); wear(s, "tk_s_bear_claw"); wear(s, "tk_s_wolf_fang");
  const f = fight(s); const e0 = f.ehp;
  let t = TK.fire(f, "hit", { a: "power_attack", power: 1, dealt: 40 }, always);
  OK(f.ehp <= e0 - 9 && /more damage/.test(t), "hit: Bear Claw adds damage on a power attack");
  OK((f.bleed || []).length >= 1 && /bleeds/.test(t), "hit: Fang makes the wound bleed");
  const e1 = f.ehp; TK.fire(f, "hit", { a: "attack", power: 0, dealt: 40 }, never);
  OK(f.ehp === e1, "hit: no power attack, no claw; a miss on the dice, no fang");
}
{
  const s = hero(); wear(s, "tk_s_ember_crown"); wear(s, "tk_s_last_breath");
  const f = fight(s); f.mp = 0;
  const t = TK.fire(f, "cast", { a: "spell:flames", school: "Destruction" }, always);
  OK(f.mp > 0 && /magicka/.test(t), "cast: Ember Circlet gives magicka back");
  OK(TK.fire(f, "cast", { a: "attack" }, always) === "", "cast: not on a blow");
  f.hp = 10; f.sp = 0; const k = TK.fire(f, "kill", {}, always);
  OK(f.hp > 10 && f.sp > 0 && /health/.test(k), "kill: Vial of Last Breath heals and refreshes");
  OK(PFX.sum(s, "out", f, { el: "fire" }) > PFX.sum(s, "out", f, { el: "frost" }), "PFX in fights: fire does more with the circlet");
}
{
  const s = hero(); wear(s, "tk_s_hourglass"); wear(s, "tk_s_mirror_eye");
  const f = fight(s); const ss = { f, myActs: 0 };
  let t = TK.fire(f, "turn", { sess: ss }, always);
  OK(ss.myActs === -1 && /AP/.test(t), "turn: Hourglass gives +1 AP");
  TK.fire(f, "turn", { sess: ss }, always);
  OK(ss.myActs === -1, "turn: only once a turn");
  f.stagger = false; t = TK.fire(f, "intent", {}, always);
  OK(f.stagger === true && /falters/.test(t), "intent: Mirror Eye spoils the foe's planned blow");
}
{
  const s = hero(); wear(s, "tk_s_iron_ribbon"); wear(s, "tk_s_mothers_locket");
  const f = fight(s); f.tbGuard = 0; f.sp = 0;
  TK.fire(f, "block", {}, always);
  OK(f.tbGuard > 0 && f.sp > 0, "block: Iron Ribbon adds guard and stamina");
  f.hp = 10; TK.fire(f, "heal", { kind: "heal" }, always);
  OK(f.hp > 10, "heal: Locket heals a little more");
}
{
  const s = hero(); wear(s, "tk_s_storm_sigil");
  const f = fight(s); const e0 = f.ehp;
  TK.fire(f, "area", {}, always);
  OK(f.ehp < e0, "area: Storm Sigil adds damage when an area attack lands");
  OK(PFX.sum(s, "splash", f, {}) >= 0.25, "area: Storm Sigil widens splash (PFX splash)");
}
{
  const s = hero(); wear(s, "tk_s_troll_heart");
  const f = fight(s); const mh = G.maxHealth(s); f.hp = mh * 0.3;
  const h0 = f.hp; TK.fire(f, "turn", { sess: { f, myActs: 0 } }, always);
  OK(f.hp > h0, "turn + condition: Troll Heart heals only below half health");
  f.hp = mh * 0.9; const h1 = f.hp; TK.fire(f, "turn", { sess: { f, myActs: 0 } }, always);
  OK(f.hp === h1, "...and not above it");
}

// ---- 4. the hooks are really wired into the turn-based fight (tbfight.js)
{
  const s = hero(); wear(s, "tk_s_wolf_fang"); wear(s, "tk_s_hourglass");
  const r0 = c.Math.random; c.Math.random = () => 0.001;   // every roll succeeds (the hit itself too)
  let ss; try { ss = sess(s); } finally { c.Math.random = r0; }
  let saw = { turn: false, hit: false };
  for (let i = 0; i < 40 && !ss.over; i++) {
    if (ss.cur?.id !== "me") { ss.advance && ss.advance(); continue; }
    c.Math.random = () => 0.001;
    let r; try { r = ss.act("attack"); } catch (e) { r = null; } finally { c.Math.random = r0; }
    const log = JSON.stringify(ss.log || ss.lines || "");
    if (/bleeds/.test(log) || (ss.f.bleed || []).length) saw.hit = true;
    if (/AP/.test(log) && /Hourglass|stands still/.test(log)) saw.turn = true;
    if (!r || r.err) break;
    if (saw.hit) break;
  }
  OK(saw.hit, "in a real fight: a landed blow fires the 'hit' trinket event");
  // turn event through beginTurn
  const ss2 = { f: fight(s), myActs: 0, emit() {} };
  c.Math.random = () => 0.001; try { TB.Session.prototype.beginTurn.call(Object.assign(Object.create(TB.Session.prototype), { f: ss2.f, emit: (who, t) => { ss2.said = t; } })); } finally { c.Math.random = r0; }
  OK(/stands still|AP/.test(ss2.said || ""), "beginTurn fires the 'turn' trinket event");
}

// ---- 5. enchanting a trinket
{
  const it = D.ITEMS.tk_s_wolf_fang;
  OK(ENCH.canBase(it), "a plain trinket can be enchanted");
  OK(ENCH.canTake(it, "health"), "jewellery effects fit trinkets");
  const id = "ench|tk_s_wolf_fang|health|20|0", e = D.ITEMS[id];
  OK(e && e.slot === "trinket" && e.aenchant && e.tfx && e.tfx.on.length, "an enchanted trinket keeps its trinket powers and gains the enchantment");
  OK(!ENCH.canBase(e), "only one enchantment per trinket");
  const s = hero(); const mh = G.maxHealth(s); wear(s, id);
  OK(G.maxHealth(s) >= mh + 20, "the enchantment works while worn (Fortify Health)");
}

// ---- 6. Trinket Lore (Enchanting perk, keeps old ids)
{
  OK(PERKS.BY_ID.trinket_lore && PERKS.BY_ID.trinket_lore.skill === "Enchanting", "Trinket Lore perk exists (campaign on)");
  OK(PERKS.BY_ID.enchanter && PERKS.BY_ID.soul_siphon, "old Enchanting perk ids untouched");
  const s = hero(); wear(s, "tk_s_road_badge"); const t1 = PFX.num(s, "travel");
  s.perks = s.perks || {}; s.perks.trinket_lore = 2; const t2 = PFX.num(s, "travel");
  OK(Math.abs(t2 - t1 * 1.4) < 0.02 || t2 > t1 * 1.3, "Trinket Lore rank 2: +40% to trinket numbers");
  OK(Math.abs(TK.lore(s) - 1.4) < 1e-9, "lore multiplier 1.4");
}

// ---- 7. data shape for content authors
{
  const d = TK.define({ id: "tk_test_x", name: "Test Thing", cat: "token", rank: 3, desc: "A test.", pfx: [["out", 0.1, {}]], on: [{ ev: "kill", do: { heal: 5 } }] });
  OK(d && D.ITEMS.tk_test_x === d && d.tfx.on[0].ev === "kill", "define() makes a trinket from data");
  OK(TK.describe(d).length === 2, "describe() turns the data into plain lines");
  OK(TK.EVENTS.length === 8, "8 fight events");
}

// ---- 8. Polish
{
  const src = fs.readFileSync(W + "i18n_trinkets.js", "utf8");
  OK(/"Trinket": |Trinket: "Talizman"/.test(src) && /Wiedza o talizmanach/.test(src), "Polish strings for trinkets and the perk");
  if (c.I18N && c.I18N.t) { c.I18N.lang = "pl"; }
}
console.log(fails ? `${fails} FAILED (${n} checks)` : `trinkets ok (${n} checks)`);
process.exit(fails ? 1 : 0);
