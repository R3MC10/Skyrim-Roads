/* combatmod.js: the combat mod. Dodge rolls, smarter and deadlier foes, injuries that linger. [OURS]
   Remigiusz (mod-style request): "dodge, smarter enemy AI, injuries". Our own design, nothing copied.

   1. DODGE ROLL (turn-based fights). A move on your action bar: 1 AP and some stamina. Until your next turn you're
      light on your feet: the next blow that comes at you has a chance to miss you completely ("Dodged!" floats up).
      The chance comes from your armour (heavy armour is slow, no armour is quick), your Acrobatics (and Light Armor
      skill in light armour) and perks: 10% to 70%. A failed roll is used up too. Good against a big blow you can see
      coming (a Crushing Blow, an Aimed Shot, a flank attack). Party fights: your phone sends your roll with your turn,
      the leader's phone rolls it when a blow comes at you, and everyone's log says so. Auto/Smart AI rolls before a
      big blow aimed at you. It sits in reactions.js's move list (REACT is wrapped below), so the action bar, the phone
      tray, tooltips and party phones all see it like Cover allies or Mark target.
   2. SMARTER FOES. New foe moves in foekit.js's kit (planned ahead like the rest, so the intent chips stay true):
      packs and bandits Circle you, then a Flank attack lands next move (x1.45); casters Step back out of reach of your
      blade; archers Take cover when hurt; fighters Bandage a wound when low; ordinary foes (not bosses, not elites) may
      Look for a way out when nearly beaten and run on their next move unless you hit them hard. Targets (foeintent.js):
      foes go for the most hurt of you and your friends, sly ones for the least armoured, a pack piles on whoever it
      already bit, and a boss in its last phase hunts the weakest. The chip says why ("The pack piles on Lydia").
      Bosses keep their phases (bossfight.js, nc_bossphases.js). One blow still takes at most 40% (tbfight.js).
   3. INJURIES. A big hit (a critical, a power attack, a Crushing Blow...) or being knocked below a quarter of your
      health can leave an injury: cracked ribs, a sprained wrist, a deep cut, a twisted knee, a concussion or a bad
      burn. At most one new injury a fight, three at once. Each gives a small lasting minus (through perkfx.js, as a
      source like trinkets) until treated: a night in a bed (inn, your house, any bed) heals them all; sleeping at a
      camp heals one (all with a tent and a fire); a healing potion treats a deep cut or a burn; a healing spell treats
      a light one, an Adept-or-better healing spell any one; a healer in town fixes them all for gold. Followers and
      horses only get knocked down, never injured. Shown on the hero page and the survival sheet (EN + PL).
   4. PERKS (old ids untouched): Tuck and Roll, Counter Roll (Acrobatics), Ready Feet (Light Armor), Thick-Skinned
      (Heavy Armor), Field Dressing (Restoration). Real effects, read here.
   Pure rules work in node (tests/test_combat_mod.js); heroHTML / sheetHTML build strings only. */
const CMOD = (() => {
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const R = (v) => Math.round(v);
  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const isPl = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl"; } catch (e) { return false; } };
  const T = (x) => { if (x == null || x === "") return x; try { if (isPl()) { const r = I18N.tr(String(x)); if (r != null) return r; } } catch (e) { /* English */ } return x; };
  const fmt = (tpl, ...a) => T(tpl).replace(/\{(\d)\}/g, (m, i) => (a[+i] ?? ""));
  const psum = (s, k, f) => { try { return typeof PFX !== "undefined" && s ? PFX.sum(s, k, f || null, {}) || 0 : 0; } catch (e) { return 0; } };
  const h01 = (str) => { let h = 2166136261; for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return ((h >>> 0) % 100000) / 100000; };
  const now = () => (typeof G !== "undefined" && G.now ? G.now() : Date.now() / 1000);
  let off = false;     // tests compare fights with and without the mod
  let force = false;   // injuries happen in the real game (a page); tests switch them on here

  // ================================================================== 1. dodge roll
  const DG = { base: 0.35, min: 0.1, max: 0.7, sp: 18, heavy: -0.15, medium: -0.06, bare: 0.05 };
  const MOVE = "rx:dodge";
  /* your chance to roll clear of the next blow (0.1 – 0.7) */
  function chance(f) {
    const s = f && f.s; if (!s) return DG.base;
    let w = null; try { w = typeof PFX !== "undefined" ? PFX.worn(s, f) : null; } catch (e) { w = null; }
    let c = DG.base + Math.min(100, G.skill(s, "Acrobatics")) / 400;
    if (w && w.heavy) c += DG.heavy; else if (w && w.medium) c += DG.medium; else if (w && w.bare) c += DG.bare;
    if (w && w.light && !w.heavy) c += Math.min(100, G.skill(s, "Light Armor")) / 1000;
    c += psum(s, "cmdodge", f) + 0.5 * psum(s, "dodge", f);   // Tuck and Roll; half of your passive dodge perks (and a twisted knee's minus)
    return clamp(c, DG.min, DG.max);
  }
  const costSp = (f) => R(DG.sp * (1 - Math.min(0.5, psum(f && f.s, "cmdodgecost", f))));
  const formOn = (f) => !!(f && f.pw && (f.pw.beast || f.pw.lord));
  /* [pacing] the dodge roll is taught after your first fights; injuries come in with the first big hit (pacing.js) */
  const paced = (s, id, disc) => !s || typeof FEATLOCK === "undefined" || !FEATLOCK.gate || FEATLOCK.gate(s, id, disc ? { discover: true } : undefined);
  function can(f) {
    if (f && !paced(f.s, "cm_dodge")) return false;
    if (off || !f || !(f.ehp > 0) || formOn(f) || (f.mount && f.mount.up) || (typeof REACT !== "undefined" && REACT.off)) return false;
    return !(f.cmDodge > 0) && (f.sp || 0) >= costSp(f);
  }
  function why(f) {
    if (can(f)) return "";
    if (f && f.cmDodge > 0) return T("Already ready to roll");
    if (f && f.mount && f.mount.up) return T("Not on horseback");
    return T("Not enough stamina");
  }
  /* a big blow is coming (a wind-up or a take-aim is up, or the plan has one) */
  function bigComing(f) {
    const k = f && f.kit; if (!k) return false;
    if (k.windup && k.windup !== "run") return true;
    return (k.plan || []).some((p) => p && (p.id === "land" ? p.wind !== "run" : ["wind_up", "take_aim", "circle"].includes(p.id)));
  }
  const hurt = (f) => { try { return f.hp < 0.5 * G.maxHealth(f.s); } catch (e) { return false; } };
  function act(sess) {
    const f = sess.f, c = chance(f);
    f.cmDodge = c; f.cmDodgeN = 1;
    return fmt("You get light on your feet: {0}% to roll clear of the next blow at you", R(c * 100));
  }
  /* engine.js enemyTurnInner: a blow that would land on you. { ok, text } or null when you're not rolling */
  function tryDodge(f) {
    if (off || !f || !(f.cmDodge > 0)) return null;
    const ch = f.cmDodge, rf = !!f._cmReflex;
    f.cmDodgeN = (f.cmDodgeN || 1) - 1; if (f.cmDodgeN <= 0) f.cmDodge = 0;
    f._cmReflex = false;
    if (Math.random() < ch) {
      f.cmDodges = (f.cmDodges || 0) + 1;
      let x = rf ? " (quick reflexes: dodge roll)" : " (dodge roll)";
      const back = psum(f.s, "cmcounter", f);
      if (back > 0) { f.sp = Math.min(G.maxStamina(f.s), (f.sp || 0) + back); f.riposte = true; x += " (counter roll: riposte ready)"; }   // Counter Roll
      return { ok: true, text: x };
    }
    f._cmNote = rf ? "too slow to roll clear" : "the dodge roll comes too late";
    return { ok: false, text: "" };
  }
  /* coop.js hitAlly: a teammate who rolled on their own phone */
  function allyDodge(f, al) {
    if (off || !al || !(al.cmDodge > 0)) return "";
    const ch = al.cmDodge; al.cmDodge = 0;
    return Math.random() < ch ? `${al.name} rolls clear (dodge roll)` : "";
  }
  /* tbfight.js applyRemote: their turn says they rolled (sharedfight.js reply → dodge) */
  function fromMate(al, r) { if (al) al.cmDodge = r && r.dodge > 0 ? clamp(+r.dodge || 0, 0, DG.max) : 0; }
  /* Auto / the Smart AI: roll before a big blow comes at you, run it down when it tries to flee */
  function ai(sess, a) {
    const f = sess && sess.f; if (off || !f || !a) return a;
    const ok = (x) => { try { return sess.canAfford(x); } catch (e) { return false; } };
    if (f.kit && f.kit.windup === "run" && a !== "power_attack" && ok("power_attack")) return "power_attack";   // hit it hard before it runs
    let sp = 0; try { sp = f.sp / G.maxStamina(f.s); } catch (e) { sp = 0; }
    if (!(f.cmDodge > 0) && f.kit && f.kit.windup && f.kit.windup !== "run" && bigAtMe(sess) && sp > 0.4 && ok(MOVE) && (sess.myActs || 0) >= 1) return MOVE;   // the big blow lands this round: a blow first, then roll
    return a;
  }
  /* a big blow aimed at you this round (or the next, while you still act) */
  function bigAtMe(sess) {
    const f = sess.f; if (!bigComing(f)) return false;
    const ts = Array.isArray(f.foeTgts) ? f.foeTgts : [];
    if (!ts.length) return true;
    const me = sess.mirror ? "p:" + sess.me : "host";
    return ts.some((t) => t && t.k === me);
  }

  // ================================================================== 2. smarter foes
  const PACK = /wolf|hound|dog|sabre|werewolf|bandit|outlaw|thug|marauder|forsworn|mercenar|reaver|cutthroat|raider/i;
  const RUNNER = /bandit|outlaw|thug|marauder|cutpurse|thief|wolf|fox|hound|dog|skeever|mudcrab|deer|elk|goat|horker|spider|bear|sabre|forsworn|necromancer|apprentice|hunter|poacher/i;
  const HUMAN = /bandit|outlaw|thug|marauder|forsworn|soldier|legionnaire|stormcloak|imperial|guard|silver hand|mercenary|assassin|thief|cutpurse|warrior|reaver|vigilant|hunter|poacher/i;
  const melee = (f) => !!f && f.wt && !["bow", "crossbow", "staff"].includes(f.wt) && !(f.s && (f.s.spells || []).length > 3 && !f.weapon);
  const ehp0 = (f) => f.ehp0 || f.ehp || 1;
  function canFlee(f) {
    return !off && !!f.cmSolo && f.ehp > 0 && f.ehp < ehp0(f) * 0.2 && !(f.kit && f.kit.used && f.kit.used.flee);
  }
  /* the new moves, in foekit.js's shape (label, cooldown, weight, when, run) */
  const MOVES = {
    circle: { label: "Circle", cd: 4, w: 2, tele: true, wind: "flank", aim: true, run(f, et, n) { f.kit.windup = "flank"; return `${n} circles round you, looking for an opening. Dodge, guard or hit it hard!`; } },
    step_back: { label: "Step back", cd: 4, w: 2, buff: true, when: (f) => melee(f) && !(f.kit.evade > 0) && (f.turn || 0) % 3 === 1, run(f, et, n) { f.kit.evade = 0.5; return `${n} steps back out of reach (your next blow may miss)`; } },
    take_cover: { label: "Take cover", cd: 4, w: 2, buff: true, when: (f) => f.ehp < ehp0(f) * 0.6 && !(f.kit.evade > 0), run(f, et, n) { f.kit.evade = 0.45; return `${n} ducks behind cover (your next blow may miss)`; } },
    bandage: { label: "Bandage", cd: 99, w: 3, when: (f) => f.ehp < ehp0(f) * 0.35 && !(f.kit.used && f.kit.used.bandage) && (typeof FOECAP === "undefined" || FOECAP.canHeal(f)),
      run(f, et, n) { let h = R(ehp0(f) * 0.07); if (typeof FOECAP !== "undefined") h = FOECAP.heal(f, h); else f.ehp = Math.min(ehp0(f), f.ehp + h); return `${n} binds a wound: +${h}`; } },
    flee: { label: "Look for a way out", cd: 99, w: 1, tele: true, wind: "run", when: (f) => canFlee(f), run(f, et, n) { f.kit.windup = "run"; return `${n} backs away, looking for a way out. Hit it hard or it runs!`; } },
  };
  const WIND = {
    flank: { mul: 1.45, text: (n, t) => `${n} darts in from the side: ${t}` },
    run: { run(f, et, n) { if (!(f.ehp > 0)) return ""; f.endWon = true; f.cmFled = true; return `${n} breaks away and runs off! It got away.`; } },
  };
  /* what the intent chips show for them (fightread.js INTENT) */
  const INTENT = {
    circle: { label: "Circles you", tele: true, note: "a Flank attack comes next" },
    flank: { label: "Flank attack", mul: 1.45, big: true },
    step_back: { label: "Step back", buff: true, note: "your next blow may miss" },
    take_cover: { label: "Take cover", buff: true, note: "your next blow may miss" },
    bandage: { label: "Bandage", heal: 0.07 },
    flee: { label: "Looks for a way out", tele: true, note: "it runs next unless you hit it hard" },
    run: { label: "Runs away", buff: true, note: "the fight ends, no loot" },
  };
  /* which of the new moves a foe gets (foekit.js setup is wrapped below) */
  function tactics(f, k) {
    const e = f.e || {}, n = String(e.name || ""), tags = new Set(e.tags || []), ids = k.ids;
    if (off || e.player || e.ally || e.kind === "event" || e.teach || tags.has("dragon") || e.pool || e.priest) return;
    const add = (id) => { if (!ids.includes(id)) ids.push(id); };
    const caster = e.arch === "mage" || ids.includes("bolt"), archer = e.arch === "archer" || ids.includes("take_aim");
    if (PACK.test(n) && !/skeever/i.test(n)) add("circle");
    if (caster) add("step_back");
    if (archer) add("take_cover");
    if (!caster && (HUMAN.test(n) || ["warrior", "brute", "rogue"].includes(e.arch))) add("bandage");
    const plain = !e.boss && !e.qboss && !e.bossProf && !e.nc && !e.unique && !e.named && e.danger !== "high" && !tags.has("elite") && !tags.has("boss") && !tags.has("undead") && !tags.has("daedra");
    if (plain && RUNNER.test(n) && h01("flee|" + n + "|" + (e.level || 0)) < 0.5) add("flee");   // the same foe is always brave or always not
  }
  /* --- targets (foeintent.js roll): null = you, an ally, or undefined = keep the old roll. Sets f._cmWhy. */
  const liveT = (f) => (f.allies || []).filter((a) => a && !a.down && !(a.hp != null && a.hp <= 0) && !a.fsum && !a.summon && !a.summonOf);
  const fracOf = (f, a) => { try { if (!a) return Math.max(0, f.hp) / Math.max(1, G.maxHealth(f.s)); const m = a.hp0 || a.maxHp || 0; return m > 0 ? Math.max(0, a.hp) / m : 1; } catch (e) { return 1; } };
  function tgt(f, al, rnd = Math.random) {
    f._cmWhy = null;
    if (off || !f || !f.allies || !f.allies.length) return undefined;
    const tac = typeof DIFF !== "undefined" ? DIFF.tactics(f) : "normal";
    if (tac === "basic") return undefined;   // Story: plain targets
    const cands = [null, ...liveT(f)];
    if (cands.length < 2) return undefined;
    const last = !!(f.bf && f.bf.phase >= (f.bf.th || []).length);   // a boss in its last phase
    let w, wf = 0.5;
    for (const c of cands) { const v = fracOf(f, c); if (v < wf) { w = c; wf = v; } }
    if (w !== undefined && rnd() < (last ? 0.5 : 0.25)) { f._cmWhy = last ? "hunt" : "focus"; return w; }
    if (typeof STUN !== "undefined") {   // [stun] someone stunned can't guard or answer back: smarter foes pile on
      const dz = cands.filter((c) => STUN.helpless(f, c));
      if (dz.length && rnd() < 0.35) { f._cmWhy = "dazed"; return dz[0]; }
    }
    const sly = f.e && (f.e.arch === "rogue" || f.e.arch === "archer" || /assassin|thief|archer|hunter|vampire/i.test(f.e.name || ""));
    if (sly) {
      const soft = liveT(f).filter((a) => a.role === "healer" || a.role === "mage" || a.heals > 0 || a.caster);
      if (soft.length && rnd() < 0.2) { f._cmWhy = "soft"; return soft[0]; }
    }
    return undefined;
  }
  /* --- pack tactics (foeintent.js plan): a later blow this round goes for whoever the pack already went for */
  function pack(sess, out, i, d, rnd = Math.random) {
    const f = sess && sess.f; if (off || !f || i < 1 || !PACK.test(String(f.e && f.e.name || "")) || !(f.allies || []).length) return null;
    const prev = out.slice(0, i).reverse().find((x) => x && x.k && x.kind !== "row");
    if (!prev || prev.k === d.k || rnd() >= 0.5) return null;
    if (prev.k !== "host" && !liveT(f).some((a) => a.tbk === prev.k)) return null;
    return { ...prev, why: "pack", from: d.n };
  }
  const WHY = {
    focus: (d) => fmt("It goes for the most hurt: {0}", d.n),
    hunt: (d) => fmt("In its last stand it hunts the weakest: {0}", d.n),
    dazed: (d) => fmt("It goes for the stunned one: {0}", d.n),
    soft: (d) => fmt("It goes for the least armoured: {0}", d.n),
    pack: (d) => fmt("The pack piles on {0}", d.n),
  };

  // ================================================================== 3. injuries
  /* fx: perkfx.js keys and values (a lasting minus); minor: a healing potion or any healing spell treats it */
  const KINDS = {
    cracked_ribs: { name: "Cracked ribs", fx: [["in", 0.08, {}], ["regensp", -0.15, {}]], what: "Blows hurt you 8% more; stamina comes back 15% slower." },
    sprained_wrist: { name: "Sprained wrist", fx: [["out", -0.1, {}]], what: "Your blows do 10% less." },
    deep_cut: { name: "Deep cut", fx: [["in", 0.06, {}]], what: "The cut keeps opening: blows hurt you 6% more.", minor: true },
    twisted_knee: { name: "Twisted knee", fx: [["travel", -0.08, {}], ["dodge", -0.06, {}]], what: "You travel 8% slower and dodge less." },
    concussion: { name: "Concussion", fx: [["hit", -0.06, {}], ["regenmp", -0.2, {}]], what: "You hit 6% less often; magicka comes back 20% slower." },
    bad_burn: { name: "Bad burn", fx: [["in", 0.05, {}], ["regensp", -0.1, {}]], what: "Blows hurt you 5% more; stamina comes back 10% slower.", minor: true },
  };
  const MAX_INJ = 3;
  const live = () => force || typeof document !== "undefined";
  /* the injuries you have now (a bed slept in since heals them first) */
  function list(s) {
    if (!s || !Array.isArray(s.cmInj) || !s.cmInj.length) return [];
    check(s);
    return s.cmInj.filter((i) => i && KINDS[i.id]);
  }
  /* a bed anywhere (inn, your house, the hall...) sets s.rested: everything injured before it is healed. Names healed. */
  function check(s) {
    if (!s || !Array.isArray(s.cmInj) || !s.cmInj.length) return [];
    const r = s.rested || 0, gone = s.cmInj.filter((i) => r > (i.rd || 0) + 1);
    if (!gone.length) return [];
    s.cmInj = s.cmInj.filter((i) => !gone.includes(i));
    return gone.map((i) => (KINDS[i.id] || {}).name).filter(Boolean);
  }
  function give(s, id) {
    if (!s || !KINDS[id]) return false;
    const l = (s.cmInj = Array.isArray(s.cmInj) ? s.cmInj : []);
    if (l.length >= MAX_INJ || l.some((i) => i.id === id)) return false;
    l.push({ id, at: now(), rd: s.rested || 0 });
    return true;
  }
  /* treat: "minor" (a potion: deep cut / burn), "one" (any one, the worst first), "all". Returns the names treated. */
  const ORDER = ["cracked_ribs", "concussion", "twisted_knee", "sprained_wrist", "deep_cut", "bad_burn"];
  function treat(s, how) {
    const l = list(s); if (!l.length) return [];
    let pick = [];
    if (how === "all") pick = l.slice();
    else if (how === "minor") { const m = l.filter((i) => KINDS[i.id].minor); if (m.length) pick = [m[m.length - 1]]; }
    else { const srt = l.slice().sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id)); pick = [srt[0]]; }
    if (!pick.length) return [];
    s.cmInj = s.cmInj.filter((i) => !pick.includes(i));
    return pick.map((i) => KINDS[i.id].name);
  }
  /* perkfx.js reads this like a trinket: [key, value, condition] for every injury you carry */
  const NONE = [];
  function pfx(s) {
    if (off || !s || !Array.isArray(s.cmInj) || !s.cmInj.length) return NONE;
    const out = [];
    for (const i of list(s)) for (const x of KINDS[i.id].fx) out.push(x);
    return out;
  }
  /* which injury a blow leaves, from what the line says */
  function kindFor(t, rnd = Math.random) {
    const x = String(t || "");
    if (/huge blow|power attack|darts in from the side|crush|stomp|maul/i.test(x)) return rnd() < 0.6 ? "cracked_ribs" : "twisted_knee";
    if (/shield|FUS|knocked back|slams/i.test(x)) return "concussion";
    if (/casts|breathes|Firebolt|Ice Spike|Lightning|burn|frost|fire|shock|drains/i.test(x)) return "bad_burn";
    if (/claw|bite|pounce|blade|cut|slash|bleed|arrow|shot/i.test(x)) return "deep_cut";
    return ["sprained_wrist", "twisted_knee", "deep_cut", "cracked_ribs"][Math.floor(rnd() * 4)];
  }
  /* tbfight.js foeAct, after the blow and the 40% cap: a note for a failed roll, and maybe an injury */
  function afterFoe(sess, hpB, t) {
    const f = sess.f; let out = "";
    if (f._cmNote) { out += ` (${f._cmNote})`; f._cmNote = null; }
    if (f._cmReflex) { f._cmReflex = false; f.cmDodge = 0; }   // the big blow went elsewhere: the reflex is spent anyway
    if (off || sess.mirror || !live()) return out;
    const s = f.s, e = f.e || {};
    if (!s || f.cmInjGot || e.player || f.arena || sess.trash || (e.danger === "low" && !e.boss) || !(f.hp > 0)) return out;
    let mh = 100; try { mh = G.maxHealth(s); } catch (x) { /* keep 100 */ }
    const loss = hpB - f.hp; if (!(loss > 0)) return out;
    const crit = /\((critical|power attack|sneak attack|dual cast)\)/i.test(t) || /huge blow|aimed shot|darts in from the side/i.test(t) || loss >= 0.25 * mh;
    const low = hpB >= 0.25 * mh && f.hp < 0.25 * mh;
    if (!crit && !low) return out;
    const ch = Math.min(0.5, (crit ? 0.3 : 0) + (low ? 0.35 : 0)) * (1 - Math.min(0.9, psum(s, "cminjres", f))) * (typeof DIFF !== "undefined" && DIFF.tactics(f) === "basic" ? 0.5 : 1);
    if (Math.random() >= ch) return out;
    if (!paced(s, "cm_injury", true)) return out;
    const id = kindFor(t);
    if (!give(s, id)) return out;
    f.cmInjGot = id;
    return out + " · " + fmt("Injured: {0}! ({1} Until it's treated.)", T(KINDS[id].name), T(KINDS[id].what));
  }
  /* sharedfight.js: a teammate's phone sees the leader's line about a blow on them */
  function mirror(sess, e) {
    if (off || !sess || !e || e.kind !== "foe" || !live()) return;
    const me = sess.me, f = sess.f, s = f && f.s; if (!me || !s || f.cmInjGot) return;
    const d = e.hits && e.hits[me], hp = e.ph && e.ph[me];
    if (!(d > 0) || typeof hp !== "number") return;
    let mh = 100; try { mh = G.maxHealth(s); } catch (x) { /* keep 100 */ }
    const before = hp + d, t = e.text || "";
    const crit = /\((critical|power attack|sneak attack|dual cast)\)/i.test(t) || /huge blow|aimed shot|darts in from the side/i.test(t) || d >= 0.25 * mh;
    const low = before >= 0.25 * mh && hp < 0.25 * mh && hp > 0;
    if (!crit && !low) return;
    const ch = Math.min(0.5, (crit ? 0.3 : 0) + (low ? 0.35 : 0)) * (1 - Math.min(0.9, psum(s, "cminjres", f)));
    if (Math.random() >= ch) return;
    if (!paced(s, "cm_injury", true)) return;
    const id = kindFor(t); if (give(s, id)) { f.cmInjGot = id; try { sess.ev.push({ who: "me", kind: "tick", text: fmt("Injured: {0}! ({1} Until it's treated.)", T(KINDS[id].name), T(KINDS[id].what)), round: sess.round }); } catch (x) { /* the save has it */ } }
  }
  /* tbfight.js act, after your move: potions and healing spells treat injuries */
  function afterMove(sess, a, myBefore) {
    const f = sess && sess.f; if (off || !f || !f.s) return "";   // a teammate's phone treats its own hero too
    const s = f.s; if (!list(s).length) return "";
    const [k, arg] = String(a || "").split(":");
    let got = [];
    if (k === "potion" && arg === "health") got = treat(s, "minor");
    else if (k === "spell" || k === "dual" || k === "scroll") {
      const sp = typeof D !== "undefined" && (k === "scroll" ? D.SPELLS[(D.ITEMS[arg] || {}).spell] : D.SPELLS[arg]);
      if (sp && sp.kind === "heal") got = treat(s, strongHeal(s, sp, k === "scroll" ? (D.ITEMS[arg] || {}).spell : arg) ? "one" : "minor");
    }
    return got.length ? " · " + fmt("{0} treated", got.map(T).join(", ")) : "";
  }
  function strongHeal(s, sp, id) {
    if (psum(s, "cmtreat", null) > 0) return true;   // Field Dressing
    const lv = sp.level || (typeof TOMES !== "undefined" && TOMES.level ? TOMES.level(id) : "Novice");
    return ["Adept", "Expert", "Master"].includes(lv);
  }
  /* a healer in any town: everything mended for gold */
  const inTown = (s) => { try { return !!(s.location && !s.trip && !s.dungeon && ((G.shopTypes(s.location) || []).length || (typeof TOWNS !== "undefined" && TOWNS.INNS && TOWNS.INNS[s.location]))); } catch (e) { return false; } };
  const healerCost = (s) => list(s).length * (15 + 2 * Math.min(60, (s && s.level) || 1));
  function healer(s) {
    const n = list(s).length;
    if (!n) return T("You have no injuries.");
    if (!inTown(s)) return T("Healers work in towns.");
    const c = healerCost(s);
    if ((s.gold || 0) < c) return fmt("The healer wants {0} gold.", c);
    s.gold -= c;
    const got = treat(s, "all");
    return fmt("The healer sets, stitches and salves you ({0} gold): {1} treated.", c, got.map(T).join(", "));
  }
  /* sleeping at a camp (survival.js act "sleep"): one injury, or all of them with a tent and a fire (or Field Dressing) */
  function campSleep(s, full) { const got = treat(s, full || psum(s, "cmtreat", null) > 0 ? "all" : "one"); return got.length ? " " + fmt("Rest helps: {0} treated.", got.map(T).join(", ")) : ""; }
  const TREAT_TXT = "Treat it: a night in a bed (inn, your house), a camp sleep (a tent and a fire heal all), a healer in town, or a healing spell (Adept and up). A healing potion treats a deep cut or a burn.";
  function rowsHTML(s) {
    return list(s).map((i) => { const k = KINDS[i.id]; return `<div class="item cminj"><div class="t"><b>${esc(T(k.name))}</b><span>${esc(T(k.what))}${k.minor ? ` · ${esc(T("a healing potion treats it"))}` : ""}</span></div></div>`; }).join("");
  }
  function healBtn(s) {
    if (!inTown(s)) return "";
    const c = healerCost(s);
    return `<button class="btn sm" data-act="surv" data-k="cmheal" ${(s.gold || 0) >= c ? "" : "disabled"}>${esc(fmt("See a healer ({0} gold)", c))}</button>`;
  }
  /* the hero page (ui.js): a panel only while you carry an injury */
  function heroHTML(s) {
    if (off || !list(s).length) return "";
    return `<div class="panel cminjp"><h2>${esc(T("Injuries"))}</h2><div class="list">${rowsHTML(s)}</div><p class="sub">${esc(T(TREAT_TXT))}</p>${healBtn(s)}</div>`;
  }
  /* the survival sheet (survival.js infoHTML) */
  function sheetHTML(s) {
    if (off) return "";
    const l = list(s);
    if (!l.length) return `<p class="svinj sub">${esc(T("Injuries"))}: ${esc(T("none"))}</p>`;
    return `<div class="svinj"><b>${esc(T("Injuries"))}</b>${rowsHTML(s)}<p class="sub">${esc(T(TREAT_TXT))}</p>${healBtn(s)}</div>`;
  }
  /* a small chip on your own frame in a fight: ready to roll, and the injuries you carry */
  function chipsHTML(f) {
    if (off || !f) return "";
    const out = [];
    if (f.cmDodge > 0) out.push(`<i class="st me cmdg" data-tip="${esc(fmt("Ready to roll: {0}% to dodge the next blow at you.", R(f.cmDodge * 100)))}">» ${R(f.cmDodge * 100)}%</i>`);
    for (const i of list(f.s)) out.push(`<i class="st me cminj" data-tip="${esc(T(KINDS[i.id].name) + ": " + T(KINDS[i.id].what))}">✚̸ ${esc(T(KINDS[i.id].name))}</i>`);
    return out.join("");
  }

  // ================================================================== 4. perks
  // [skill, id, name, ranks, req, needs, description, fx]
  const PERKS_ADD = [
    ["Acrobatics", "cm_tuck_roll", "Tuck and Roll", 1, [25], ["sure_footed"], "Your dodge roll in a fight is 10% more likely to work and costs 30% less stamina. [OURS]", [["cmdodge", 0.1, {}], ["cmdodgecost", 0.3, {}]]],
    ["Acrobatics", "cm_counter_roll", "Counter Roll", 1, [50], ["cm_tuck_roll"], "When your dodge roll works you get 10 stamina back and your next blow is a riposte (+50%). [OURS]", [["cmcounter", 10, {}]]],
    ["Light Armor", "cm_ready_feet", "Ready Feet", 1, [40], ["agile_defender"], "Once a fight, when a big blow (a Crushing Blow, an Aimed Shot, a Flank attack) comes at you, you try a free dodge roll. [OURS]", [["cmreflex", 1, {}]]],
    ["Heavy Armor", "cm_thick_skinned", "Thick-Skinned", 1, [30], ["juggernaut"], "Half as likely to get an injury in a fight. [OURS]", [["cminjres", 0.5, {}]]],
    ["Restoration", "cm_field_dressing", "Field Dressing", 1, [20], ["novice_restoration"], "Any healing spell treats one injury, even cracked ribs, and a night at any camp heals them all. [OURS]", [["cmtreat", 1, {}]]],
  ];
  const ADDED = [];
  if (typeof PERKS !== "undefined" && typeof PFX !== "undefined") for (const [sk, id, name, ranks, req, needs, desc, fx] of PERKS_ADD) {
    const tree = PERKS.TREES[sk];
    if (!tree || PERKS.BY_ID[id] || !needs.every((x) => PERKS.BY_ID[x])) continue;
    tree.push([id, name, ranks, req, needs, desc]);
    PERKS.BY_ID[id] = { id, name, ranks, req, needs, desc, skill: sk };
    PFX.FX[id] = fx; ADDED.push(id);
  }

  // ================================================================== wiring (wrap the modules that are already loaded)
  if (typeof REACT !== "undefined" && !REACT._cmod) {
    REACT._cmod = true;
    const R0 = { cost: REACT.cost, can: REACT.can, why: REACT.why, moves: REACT.moves, act: REACT.act, tip: REACT.tip, worth: REACT.worth, ai: REACT.ai, beginTurn: REACT.beginTurn };
    if (!REACT.MOVES.includes(MOVE)) REACT.MOVES.push(MOVE);
    REACT.IC.dodge = "»";
    REACT.cost = (f, a) => (a === MOVE ? { sp: costSp(f) } : R0.cost(f, a));
    REACT.can = (f, a) => (a === MOVE ? can(f) : R0.can(f, a));
    REACT.why = (f, a) => (a === MOVE ? why(f) : R0.why(f, a));
    REACT.moves = (f) => { const m = R0.moves(f); if (!off && !REACT.off && f && !formOn(f) && !(f.mount && f.mount.up) && paced(f.s, "cm_dodge")) m.push([MOVE, "Dodge roll"]); return m; };
    REACT.act = (sess, a) => (a === MOVE ? act(sess) : R0.act(sess, a));
    REACT.tip = (f, a) => (a === MOVE ? fmt("Get ready to roll: until your next turn, the next blow at you has a {0}% chance to miss you completely. Heavy armour makes it harder, Acrobatics and light or no armour easier. Best before a big blow you can see coming.", R(chance(f) * 100)) : R0.tip(f, a));
    REACT.worth = (f, a) => (a === MOVE ? can(f) && (bigComing(f) || hurt(f)) : R0.worth ? R0.worth(f, a) : R0.can(f, a));
    REACT.ai = (sess, a) => ai(sess, R0.ai(sess, a));
    REACT.beginTurn = (f) => { if (f) { f.cmDodge = 0; f._cmReflex = false; } return R0.beginTurn(f); };   // the roll lasts until your next turn
  }
  if (typeof FOEKIT !== "undefined" && !FOEKIT._cmod) {
    FOEKIT._cmod = true;
    Object.assign(FOEKIT.MOVES, MOVES); Object.assign(FOEKIT.WIND, WIND);
    const setup0 = FOEKIT.setup, turn0 = FOEKIT.turn, chips0 = FOEKIT.chips;
    FOEKIT.setup = (f) => { const k = setup0(f); if (k) tactics(f, k); return k; };
    /* Ready Feet: a big blow is landing now and it comes at you: a free roll, once a fight */
    FOEKIT.turn = (f, et, rnd) => {
      const k = f && f.kit;
      if (!off && k && (k.windup === "smash" || k.windup === "aimed" || k.windup === "flank") && f.tgtNow === null && !(f.cmDodge > 0) && !f.cmReflexUsed && f.s && psum(f.s, "cmreflex", f) > 0) {
        f.cmReflexUsed = true; f.cmDodge = chance(f); f.cmDodgeN = 1; f._cmReflex = true;
      }
      return turn0(f, et, rnd);
    };
    FOEKIT.chips = (f) => {
      const out = chips0(f), k = f && f.kit;
      if (!k || (k.windup !== "flank" && k.windup !== "run")) return out;
      return out.map((c) => (c[0] === "windup" ? ["windup", c[1], k.windup === "run" ? T("Looking for a way out: it runs on its next move. Hit it hard to stop it.") : T("Circling: a Flank attack lands next move. Dodge, guard or hit it hard.")] : c));
    };
  }
  if (typeof FIGHTREAD !== "undefined" && FIGHTREAD.INTENT && !FIGHTREAD._cmod) {
    FIGHTREAD._cmod = true;
    const I = FIGHTREAD.INTENT;
    for (const [id, v] of Object.entries(INTENT)) if (!I[id]) I[id] = { ic: id === "flank" ? (I.smash || {}).ic || "" : id === "circle" ? (I.wind_up || {}).ic || "" : id === "bandage" ? (I.mend || {}).ic || "✚" : id === "step_back" || id === "take_cover" ? (I.shadowstep || {}).ic || "" : "»", ...v };
    const my0 = FIGHTREAD.myChips;
    FIGHTREAD.myChips = (f) => {
      const a = my0(f), b = chipsHTML(f);
      if (!b) return a;
      return a ? a.replace(/<\/div>$/, b + "</div>") : `<div class="tbst mine">${b}</div>`;
    };
  }
  /* the small effect icons on your hero in the phone fight (fxicons.js): ready to roll, and each injury */
  if (typeof FXICONS !== "undefined" && FXICONS.TYPES && FXICONS.item && !FXICONS._cmod) {
    FXICONS._cmod = true;
    FXICONS.TYPES.cm_dodge = ["»", "Ready to roll", true, (v) => fmt("Ready to roll: {0}% to dodge the next blow at you.", R(v.amt || 0))];
    FXICONS.TYPES.cm_injury = ["✚", "Injured", false, (v) => `${T(v.name || "")}: ${T(v.what || "")}`];
    const me0 = FXICONS.me;
    FXICONS.me = function (f) {
      const out = me0.apply(this, arguments) || [];
      if (off || !f) return out;
      if (f.cmDodge > 0) { const x = FXICONS.item("cm_dodge", { amt: f.cmDodge * 100 }, { id: "cm_dodge" }); if (x) out.push(x); }
      for (const i of list(f.s)) { const k = KINDS[i.id], x = FXICONS.item("cm_injury", { name: k.name, what: k.what }, { nm: k.name, id: "cm_inj_" + i.id }); if (x) out.push(x); }
      return out;
    };
  }
  if (typeof SURV !== "undefined" && !SURV._cmod) {
    SURV._cmod = true;
    const act0 = SURV.act;
    SURV.act = (s, k, ...rest) => {
      if (k === "cmheal") return healer(s);
      if (k !== "sleep" || !SURV.canSleep) return act0(s, k, ...rest);
      let c = null; try { c = SURV.canSleep(s); } catch (e) { c = null; }
      const r = act0(s, k, ...rest);
      return c && !c.err && typeof r === "string" ? r + campSleep(s, c.cap >= 100) : r;
    };
  }
  if (typeof TOWNS !== "undefined" && !TOWNS._cmod) {
    TOWNS._cmod = true;
    const bed = (fn) => (fn ? (s, ...a) => { const r = fn(s, ...a), got = check(s); return got.length && typeof r === "string" ? r + " " + fmt("A good night's sleep: {0} healed.", got.map(T).join(", ")) : r; } : fn);
    TOWNS.rentRoom = bed(TOWNS.rentRoom); TOWNS.sleepHome = bed(TOWNS.sleepHome);
    const drink0 = TOWNS.drink;
    if (drink0) TOWNS.drink = (s, rowId, ...a) => {
      let heal = false; try { const r = G.invRow(s, rowId), it = r && D.ITEMS[r.item]; heal = !!it && it.slot === "potion" && ((it.restore && it.restore[0] === "health") || (it.effects || []).some(([e]) => /restore health/i.test(e))); } catch (e) { heal = false; }
      const r = drink0(s, rowId, ...a);
      if (!heal || typeof r !== "string" || !/^You drink/.test(r)) return r;
      const got = treat(s, "minor"); return got.length ? r + " " + fmt("{0} treated", got.map(T).join(", ")) + "." : r;
    };
  }
  if (typeof G !== "undefined" && G.drinkPotion && !G._cmodDrink) {
    G._cmodDrink = true;
    const dp0 = G.drinkPotion;
    G.drinkPotion = (s, ...a) => { const r = dp0(s, ...a); if (typeof r !== "string" || /^No /.test(r)) return r; const got = treat(s, "minor"); return got.length ? r + " " + fmt("{0} treated", got.map(T).join(", ")) + "." : r; };
  }
  if (typeof FOEINTENT !== "undefined" && FOEINTENT.WHY) Object.assign(FOEINTENT.WHY, WHY);

  /* tbfight.js Session constructor: what kind of fight this is (a foe only runs from a one-on-one fight) */
  function setup(sess) {
    const f = sess && sess.f; if (!f) return;
    f.cmDodge = 0; f.cmInjGot = null; f.cmReflexUsed = false;
    f.cmSolo = !sess.field && (sess.waves || 1) <= 1 && !sess.players && !(f.e && (f.e.boss || f.e.pool));
  }

  return {
    DG, MOVE, KINDS, MOVES, WIND, INTENT, WHY, PERKS_ADD, ADDED, MAX_INJ,
    chance, costSp, can, why, act, tryDodge, allyDodge, fromMate, ai, bigComing, bigAtMe,
    tactics, canFlee, tgt, pack, setup,
    list, check, give, treat, pfx, kindFor, afterFoe, mirror, afterMove, healer, healerCost, campSleep, inTown,
    heroHTML, sheetHTML, chipsHTML,
    get off() { return off; }, set off(v) { off = !!v; }, get force() { return force; }, set force(v) { force = !!v; },
  };
})();
if (typeof module !== "undefined") module.exports = CMOD;
