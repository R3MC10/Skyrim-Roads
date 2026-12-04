/* warbeat_roles.js: roles and banners for the Warbeat. [OURS] (warbeat stage 2) Design and terms: COMBAT2.md.
   Every fighter on your side holds a ROLE. A role changes what Auto / the AI does for that fighter and gives a bonus
   while it's held. Your group's roles together are a BANNER; you keep three and raise another one mid-fight in one
   tap (a short cut-in, 12 s of fight time before you can raise another, your line-up is cleared).
     Hewer     blows and power attacks           +10% damage with its blows (yours, or a follower's / pet's)
     Emberhand    fire, frost and shock spells      +10% damage with its damage spells (a follower's attacks)
     Bonesetter     heals, wards, potions             +15% to your healing (a follower plays healer)
     Shieldwall guard, shield bash, draws blows   -15% damage taken (a follower steps in front and takes 15% less)
     Hexweaver  fear, calm, paralysis, poisons    each move it lands knocks the foe's bar back 15% of a move
     Skald      armour spells, wards, shouts      everyone's bars on your side fill 8% faster
   Followers follow the banner through their tactics (followerai.js: Aggressive / Ranged / Healer / Defensive) and
   their bonus; pets and summons keep fighting their own way and only get the bonus. Party members (stage 4) will pick
   their own role within the leader's banner.
   Banners live on the hero (s.wbBan = { list: [{ id, roles: { me, <ally key>: role } }], cur }); three are made from
   your kit the first time: Wolf (attack), Bear (hold), Raven (mend and hinder). You rename nothing: roles are edited
   in the banner sheet (warbeat_ui.js) by tapping a role to cycle it.
   Role perks (real effects, new ids, the old ones untouched): Hewer's Edge / Weight / Draw (One-Handed, Two-Handed,
   Archery), Emberhand's Spark (Destruction), Bonesetter's Touch (Restoration), Shieldwall Stance (Blocking), Hexweaver's
   Knot (Illusion), Skald's Verse (Alteration). They only show in the perk trees with the new combat switched on.
   Pure (works in node: tests/test_warbeat_roles.js). */
const WBROLES = (() => {
  const has = (x) => typeof x !== "undefined";
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ORDER = ["hewer", "emberhand", "bonesetter", "shieldwall", "hexweaver", "skald"];
  const ROLES = {
    hewer: { name: "Hewer", what: "Blows and power attacks", tactic: "aggressive" },
    emberhand: { name: "Emberhand", what: "Fire, frost and shock spells", tactic: "ranged" },
    bonesetter: { name: "Bonesetter", what: "Heals, wards and potions", tactic: "healer" },
    shieldwall: { name: "Shieldwall", what: "Guard, shield bash, takes the blows", tactic: "defensive" },
    hexweaver: { name: "Hexweaver", what: "Fear, calm, paralysis and poison", tactic: "aggressive" },
    skald: { name: "Skald", what: "Armour spells, wards and shouts", tactic: "defensive" },
  };
  const CFG = {
    dmg: 0.10,          // Hewer blows / Emberhand spells
    heal: 0.15,         // Bonesetter
    taken: 0.15,        // Shieldwall
    knock: 0.15,        // Hexweaver: share of a foe's move knocked off its bar
    haste: 0.08,        // Skald: your side's bars
    cool: 12000,        // fight time between two banners
    foeHp: 1.10,        // foes in a bar fight are this much tougher: the role bonuses would end fights ~12% sooner (test_bal_sim_warbeat.js)
    perk: { dmg: 0.10, heal: 0.10, taken: 0.10, knock: 2, haste: 0.05, bonesetterBar: 0.10 },
  };
  /* spell kinds by role (spells from every module: data.js, spellsmod.js, magic2...) */
  const KIND = {
    emberhand: new Set(["damage", "dot", "cloak", "rune", "absorb", "chain", "aoe", "area"]),
    bonesetter: new Set(["heal", "regen", "healally", "ward", "allyward", "cure", "revive"]),
    hexweaver: new Set(["calm", "fear", "paralyze", "turn", "slow", "weaken", "curse", "silence", "frenzy", "fury", "drain"]),
    skald: new Set(["armor", "allyarmor", "buff", "haste", "courage", "bound", "summon", "reanimate"]),
  };
  const spellOf = (a) => { const [k, id] = String(a).split(":"); return (k === "spell" || k === "dual" || k === "scroll") && has(D) ? D.SPELLS[id] || null : null; };
  /* what kind of move this is, for the role bonuses */
  function moveRole(a) {
    a = String(a || "");
    if (a === "attack" || a === "power_attack" || a.startsWith("rx:")) return "hewer";
    if (a === "bash" || a === "block") return "shieldwall";
    if (a.startsWith("shout:") || a.startsWith("power:")) return "skald";
    if (a.startsWith("potion:health") || a.startsWith("potion:magicka") || a.startsWith("potion:stamina")) return "bonesetter";
    if (a.startsWith("poison") || a.startsWith("potion:poison")) return "hexweaver";
    const sp = spellOf(a); if (!sp) return null;
    for (const r of ["emberhand", "bonesetter", "hexweaver", "skald"]) if (KIND[r].has(sp.kind)) return r;
    return null;
  }

  // ------------------------------------------------------------------ perks (only with the new combat on)
  const PERK = [
    ["One-Handed", "wb_hewer_1h", "Hewer's Edge", 1, [35], ["armsman"], "New combat (beta): as a Hewer your one-handed blows do 10% more on top of the role's bonus, and a foe you hit keeps its strain 2 s longer. [OURS]", "hewer"],
    ["Two-Handed", "wb_hewer_2h", "Hewer's Weight", 1, [35], ["barbarian"], "New combat (beta): as a Hewer your two-handed blows do 10% more on top of the role's bonus, and a foe you hit keeps its strain 2 s longer. [OURS]", "hewer"],
    ["Archery", "wb_hewer_bow", "Hewer's Draw", 1, [35], ["overdraw"], "New combat (beta): as a Hewer your arrows do 10% more on top of the role's bonus, and a foe you hit keeps its strain 2 s longer. [OURS]", "hewer"],
    ["Destruction", "wb_emberhand", "Emberhand's Spark", 1, [30], ["apprentice_destruction"], "New combat (beta): as an Emberhand your damage spells do 10% more on top of the role's bonus and build strain 25% faster. [OURS]", "emberhand"],
    ["Restoration", "wb_bonesetter", "Bonesetter's Touch", 1, [30], ["apprentice_restoration"], "New combat (beta): as a Bonesetter your heals restore 10% more and your bar fills 10% faster. [OURS]", "bonesetter"],
    ["Blocking", "wb_shieldwall", "Shieldwall Stance", 1, [30], ["shield_wall"], "New combat (beta): as a Shieldwall you take a further 10% less damage, and your shield bash knocks a cracked foe down for 2 turns. [OURS]", "shieldwall"],
    ["Illusion", "wb_hexweaver", "Hexweaver's Knot", 1, [30], ["apprentice_illusion"], "New combat (beta): as a Hexweaver your moves knock a foe's bar back twice as far, and a cracked foe you hit stays cracked 1 s longer. [OURS]", "hexweaver"],
    ["Alteration", "wb_skald", "Skald's Verse", 1, [30], ["apprentice_alteration"], "New combat (beta): as a Skald your side's bars fill a further 5% faster, and every crack pushes your side's bars 10% on. [OURS]", "skald"],
  ];
  const SKILL_OF = { wb_hewer_1h: "One-Handed", wb_hewer_2h: "Two-Handed", wb_hewer_bow: "Archery" };
  let perksIn = false;
  function installPerks() {
    if (perksIn || !has(PERKS) || !PERKS.TREES) return false;
    for (const [sk, id, name, ranks, req, needs, desc] of PERK) {
      const tree = PERKS.TREES[sk];
      if (!tree || PERKS.BY_ID[id]) continue;
      tree.push([id, name, ranks, req, needs, desc]);
      PERKS.BY_ID[id] = { id, name, ranks, req, needs, desc, skill: sk };
    }
    perksIn = true; return true;
  }
  const rank = (s, id) => { try { return has(PERKS) && PERKS.BY_ID[id] ? PERKS.rank(s, id) || 0 : 0; } catch (e) { return 0; } };
  /* your perk for a role, given the move (the Hewer perks follow the weapon's skill) */
  function perkOf(s, role, f) {
    if (role === "hewer") { const sk = f && f.weapon && f.weapon.skill; return Object.entries(SKILL_OF).some(([id, k]) => k === sk && rank(s, id) > 0) ? 1 : 0; }
    const p = PERK.find((x) => x[7] === role); return p ? rank(s, p[1]) : 0;
  }

  // ------------------------------------------------------------------ what a fighter can do
  function heroMoves(s, f) {
    const out = new Set(["hewer", "shieldwall"]);
    for (const id of (s && s.spells) || []) { const r = moveRole("spell:" + id); if (r) out.add(r); }
    try { if (f && f.findPotion && f.findPotion("health")) out.add("bonesetter"); } catch (e) { /* no potions */ }
    if (s && s.shouts && Object.keys(s.shouts).length) out.add("skald");
    return out;
  }
  /* roles a fighter can hold: you from your kit; a follower from its spells and style; pets and summons fight */
  function canHold(who, s, f) {
    if (who === "me") return ORDER.filter((r) => heroMoves(s, f).has(r));
    const al = who;
    if (!al || al.pet || al.summon || al.fsum || !al.fai) return ["hewer", "shieldwall"];
    const sp = (al.spells || []).map((id) => moveRole("spell:" + id));
    const out = new Set(["hewer", "shieldwall"]);
    for (const r of sp) if (r) out.add(r);
    if (al.heals > 0) out.add("bonesetter");
    return ORDER.filter((r) => out.has(r));
  }
  const alKey = (al) => (al.fid ? "f:" + al.fid : al.pid ? "p:" + al.pid : al.pet || al.partyPet ? "pet" : "n:" + (al.name || "ally"));
  /* the role a fighter leans to by itself */
  function natural(who, s, f) {
    const can = canHold(who, s, f);
    if (who === "me") {
      let w = 0, m = 0;
      try { w = has(G) ? G.skill(s, (f && f.weapon && f.weapon.skill) || "One-Handed") : 0; m = has(G) ? G.skill(s, "Destruction") : 0; } catch (e) { /* skills */ }
      return can.includes("emberhand") && m > w ? "emberhand" : "hewer";
    }
    const t = who.tactic || "auto";
    if (t === "healer" && can.includes("bonesetter")) return "bonesetter";
    if (t === "defensive") return "shieldwall";
    if (t === "ranged" && can.includes("emberhand")) return "emberhand";
    return can.includes("emberhand") && (who.build === "mage" || who.arch === "mage") ? "emberhand" : "hewer";
  }

  // ------------------------------------------------------------------ banners
  const NAMES = { wolf: "Wolf banner", bear: "Bear banner", raven: "Raven banner" };
  function defaults(s, f, allies) {
    const me = natural("me", s, f), canMe = canHold("me", s, f);
    const pick = (can, ...want) => want.find((r) => can.includes(r)) || can[0];
    const mk = (id, fnMe, fnAl) => { const roles = { me: fnMe }; (allies || []).forEach((al, i) => { roles[alKey(al)] = fnAl(al, i); }); return { id, roles }; };
    return [
      mk("wolf", me, (al) => natural(al, s, f) === "emberhand" ? "emberhand" : pick(canHold(al, s, f), "hewer")),
      mk("bear", pick(canMe, "shieldwall"), (al, i) => (i === 0 ? "shieldwall" : pick(canHold(al, s, f), "bonesetter", "shieldwall"))),
      mk("raven", pick(canMe, "bonesetter", "hexweaver", "skald", "hewer"), (al) => pick(canHold(al, s, f), "bonesetter", "hexweaver", "skald", "hewer")),
    ];
  }
  /* the hero's banners, made the first time and filled in for followers they didn't know yet */
  function banners(s, f) {
    const allies = (f && f.allies) || [];
    if (!s.wbBan || !Array.isArray(s.wbBan.list) || !s.wbBan.list.length) s.wbBan = { list: defaults(s, f, allies), cur: 0 };
    const def = defaults(s, f, allies);
    s.wbBan.list.forEach((b, i) => {
      b.roles = b.roles || {};
      const d = def[i] || def[0];
      for (const [k, r] of Object.entries(d.roles)) if (!b.roles[k]) b.roles[k] = r;
    });
    s.wbBan.cur = clamp(s.wbBan.cur | 0, 0, s.wbBan.list.length - 1);
    return s.wbBan;
  }
  const nameOf = (b) => NAMES[b && b.id] || "Banner";
  /* change one fighter's role in a banner (the sheet): the next role it can hold */
  function cycle(s, f, bi, key) {
    const B = banners(s, f), b = B.list[bi]; if (!b) return null;
    const who = key === "me" ? "me" : (f.allies || []).find((al) => alKey(al) === key);
    const can = canHold(who || {}, s, f), i = can.indexOf(b.roles[key]);
    b.roles[key] = can[(i + 1) % can.length];
    return b.roles[key];
  }

  // ------------------------------------------------------------------ in a fight
  /* the roles held right now: { me: role, by: Map(ally → role) } */
  function held(d) { return d.roles || { me: "hewer", by: new Map() }; }
  function apply(d, bi, quiet) {
    const s = d.sess.f.s, f = d.sess.f, B = banners(s, f), b = B.list[bi]; if (!b) return false;
    B.cur = bi;
    const by = new Map();
    for (const al of f.allies) {
      const r = b.roles[alKey(al)] || natural(al, s, f);
      by.set(al, r);
      if (al.fai) { if (al._wbTac == null) al._wbTac = al.tactic || "auto"; al.tactic = ROLES[r].tactic; }
    }
    d.roles = { me: b.roles.me || natural("me", s, f), by, bi };
    d.rates();
    if (!quiet) {
      const ws = [`you ${ROLES[d.roles.me].name}`, ...f.allies.filter((al) => by.has(al) && !al.summon).slice(0, 4).map((al) => `${al.name} ${ROLES[by.get(al)].name}`)];
      d.sess.emit("me", `You raise the ${nameOf(b)}: ${ws.join(", ")}`, "tick", { wbBanner: b.id });
    }
    return true;
  }
  /* raise another banner mid-fight. Returns "" or why not. */
  function raise(d, bi) {
    if (d.done) return "The fight is over";
    if (d.bannersOpen === false) return "Banners come a little later";
    const B = banners(d.sess.f.s, d.sess.f);
    if (bi === (d.roles && d.roles.bi)) return "That banner is already up";
    if (d.banAt != null && d.t - d.banAt < CFG.cool) return "Not yet: the last banner went up a moment ago";
    if (!B.list[bi]) return "No such banner";
    apply(d, bi);
    d.banAt = d.t;
    if (d.me) { d.me.q.length = 0; d.me.autoQ = d.me.autoQ && true; }
    d.plan();
    d.fire("banner", { bi, id: B.list[bi].id });
    return "";
  }
  const coolLeft = (d) => (d.banAt == null ? 0 : Math.max(0, CFG.cool - (d.t - d.banAt)));
  const roleOfAlly = (d, al) => (d.roles && d.roles.by.get(al)) || null;
  const anyHolds = (d, r) => d.roles && (d.roles.me === r || [...d.roles.by.entries()].some(([al, x]) => x === r && !al.down && d.sess.f.allies.includes(al)));

  /* knock a foe's bar back (Hexweaver): the foe being aimed at */
  function knock(d, share) {
    const s = d.sess, fi = s.field && !s.field.view ? s.field.cur : null;
    const x = [...d.F.values()].find((y) => y.side === "foe" && (fi == null || y.fi === fi));
    if (x && !x.hold) { x.g = Math.max(0, x.g - share); x.knock = d.t; }
  }

  // ---- your Auto under a role: the role's move first, the Smart AI for the rest
  function bestSpell(sess, kinds, pred) {
    const f = sess.f; let best = null, bv = -1;
    for (const id of f.s.spells || []) {
      const sp = D.SPELLS[id]; if (!sp || !kinds.has(sp.kind)) continue;
      const a = "spell:" + id; if (!sess.canAfford(a) || (pred && !pred(sp))) continue;
      let v = sp.amount || 1; try { if (sp.kind === "damage") v = G.spellDamage(f.s, sp); } catch (e) { /* amount */ }
      if (v > bv) { bv = v; best = a; }
    }
    return best;
  }
  /* the role's own move right now, or null: let the Smart AI choose. Only ever replaces an attack, never the AI's
     heal, potion, guard or answer to a big attack (survival first) */
  function steer(sess, role, a0, k) {
    const f = sess.f, mh = has(G) ? G.maxHealth(f.s) : 100, hp = f.hp / Math.max(1, mh);
    const ok = (a) => (a && sess.canAfford(a) ? a : null);
    const offensive = a0 === "attack" || a0 === "power_attack" || moveRole(a0) === "emberhand";
    switch (role) {
      case "hewer": return offensive && moveRole(a0) === "emberhand" && hp > 0.5 ? ok(sess.myActs === 0 && "power_attack") || ok("attack") : null;
      case "emberhand": return offensive && moveRole(a0) === "hewer" ? bestSpell(sess, KIND.emberhand) : null;
      case "bonesetter": return hp < 0.75 && offensive ? bestSpell(sess, KIND.bonesetter, (sp) => sp.kind === "heal" || sp.kind === "regen") || ok("potion:health") : null;
      case "shieldwall": {
        const open = typeof STUN === "undefined" || !STUN.foeOpen || STUN.foeOpen(f);
        if (k === 0 && offensive && open && typeof SHIELDFX !== "undefined" && SHIELDFX.can && SHIELDFX.can(f) && ok("bash")) return "bash";
        return k >= 1 && offensive ? "hold" : null;   // one move, the rest becomes guard
      }
      case "hexweaver": return k === 0 && offensive && !(f.fearTurns > 0) && !(f.calmTurns > 0) && !(f.eParalyzed > 0) ? bestSpell(sess, KIND.hexweaver) : null;
      case "skald": return k === 0 && offensive && !(f.ward > 0) && !(f.armorBuff > 0) && !(f.armorTurns > 0) ? bestSpell(sess, KIND.skald, (sp) => sp.kind !== "summon" || !(f.summonTurns > 0)) : null;
    }
    return null;
  }
  /* play your bar under your role (Auto): the Smart AI's turn, steered by the role */
  function heroTurn(d) {
    const sess = d.sess, role = held(d).me;
    if (!sess.apSet) sess.beginTurn();
    const tok = sess.meTok; let k = 0;
    while (!sess.over && sess.meTok === tok && k < 6) {
      sess.f.aiPickWhy = "";
      let a = TB.aiPick(sess.f, "me");
      if (!sess.canAfford(a)) a = sess.fallback();
      if (typeof STRAT !== "undefined") a = STRAT.ai(sess, a);
      if (typeof REACT !== "undefined") a = REACT.ai(sess, a);
      if (sess.f.bf && typeof BOSSFIGHT !== "undefined") a = BOSSFIGHT.ai(sess, a);
      const r0 = steer(sess, role, a, k), why = r0 ? ROLES[role].name : sess.f.aiPickWhy;
      if (r0 === "hold") break;
      if (r0) a = r0;
      if (!a) break;
      if (a === "block" && sess.myActs > 0) break;
      if ((sess.used[a] || 0) >= 2 && sess.myActs >= 2) break;
      if (sess.field && typeof FOEFIELD !== "undefined") FOEFIELD.aiTarget(sess, a);
      const n0 = sess.ev.length, r = sess.act(a);
      sess.aiNote(n0, a, why);
      k++;
      if (!r || r.turn !== "me" || r.err) break;
    }
    if (sess.meTok === tok && !sess.over) sess.endTurn(true);
  }

  // ------------------------------------------------------------------ plug into every bar fight
  /* every foe of this fight gets k times its health (before the first blow) */
  function toughen(sess, k) {
    const f = sess.f;
    sess.ehpBase *= k; sess.ehpMax = Math.round(sess.ehpMax * k);
    f.ehp = Math.round(f.ehp * k); f.ehp0 = sess.ehpMax; if (f.e) f.e.tbHp = sess.ehpMax;
    if (sess.field && sess.field.foes) for (const x of sess.field.foes) { x.max = Math.round(x.max * k); x.hp = Math.round(x.hp * k); }
  }
  /* roles / banners open for this hero yet? (pacing: warbeat_pace.js, from level 4 / 6) */
  const opened = (s, k) => typeof WBPACE === "undefined" || WBPACE.open(s, k);
  function plug(d) {
    const sess = d.sess, f = sess.f, s = f.s;
    if (!s) return;
    if (!opened(s, "roles")) return;   // a new hero meets the bar first: no roles yet
    d.bannersOpen = opened(s, "banners");
    if (!f.e.player && !f.e.pool) toughen(sess, CFG.foeHp);   // another player or a raid dragon's shared health stay as they are
    apply(d, banners(s, f).cur, true);
    const mods0 = d.mods;
    d.mods = (x) => {
      let m = mods0 ? mods0(x) || 1 : 1;
      if (x.side === "hero" && anyHolds(d, "skald")) m *= 1 + CFG.haste + (held(d).me === "skald" ? CFG.perk.haste * perkOf(s, "skald", f) : 0);
      if (x.kind === "me" && held(d).me === "bonesetter") m *= 1 + CFG.perk.bonesetterBar * perkOf(s, "bonesetter", f);
      return m;
    };
    d.autoFn = () => heroTurn(d);
    // your moves: the role's bonus on what they did
    const act0 = sess.act.bind(sess);
    sess.act = (a, tgt, mult, grade) => {
      const role = held(d).me, mr = moveRole(a), e0 = f.ehp, h0 = f.hp, wave0 = sess.wave, fc0 = sess.field && sess.field.cur;
      const r = act0(a, tgt, mult, grade);
      if (!r || r.err) return r;
      const same = sess.wave === wave0 && (!sess.field || sess.field.cur === fc0);
      const dealt = same ? e0 - f.ehp : 0, healed = f.hp - h0;
      if (role === "hexweaver" && (dealt > 0 || mr === "hexweaver")) knock(d, CFG.knock * (perkOf(s, "hexweaver", f) ? CFG.perk.knock : 1));   // any move of a Hexweaver's that lands
      if (role !== mr) return r;
      if ((role === "hewer" || role === "emberhand") && dealt > 0 && f.ehp > 0) {
        const k = CFG.dmg + CFG.perk.dmg * perkOf(s, role, f);
        f.ehp -= dealt * k; sess.capFoe(e0);
      } else if (role === "bonesetter" && healed > 0) {
        const k = CFG.heal + CFG.perk.heal * perkOf(s, "bonesetter", f);
        f.hp = Math.min(G.maxHealth(s), f.hp + healed * k);
      }
      return r;
    };
    // a foe's move: a Shieldwall takes less (you, or a follower holding it)
    const foe0 = sess.foeAct.bind(sess);
    sess.foeAct = (prefix) => {
      const meWall = held(d).me === "shieldwall";
      const walls = f.allies.filter((al) => held(d).by.get(al) === "shieldwall");
      walls.forEach((al) => { al._wbRed = al.red; al.red = Math.min(0.85, (al.red || 0) + CFG.taken); });
      const h0 = f.hp;
      try { foe0(prefix); } finally { walls.forEach((al) => { al.red = al._wbRed; delete al._wbRed; }); }
      const loss = h0 - f.hp;
      if (meWall && loss > 0 && f.hp > 0) f.hp += loss * (CFG.taken + CFG.perk.taken * perkOf(s, "shieldwall", f));
    };
    // a follower's or pet's move: Hewer / Emberhand hit harder, a Hexweaver knocks the foe's bar back
    const ally0 = sess.allyMove.bind(sess);
    sess.allyMove = (al, move, timedOut) => {
      const role = held(d).by.get(al), e0 = f.ehp, wave0 = sess.wave, fc0 = sess.field && sess.field.cur;
      ally0(al, move, timedOut);
      const same = sess.wave === wave0 && (!sess.field || sess.field.cur === fc0), dealt = same ? e0 - f.ehp : 0;
      if ((role === "hewer" || role === "emberhand") && dealt > 0 && f.ehp > 0) { f.ehp -= dealt * CFG.dmg; sess.capFoe(e0); }
      if (role === "hexweaver" && dealt > 0) knock(d, CFG.knock);
    };
    // the fight ends: followers get their own tactics back
    d.on((kind) => { if (kind === "end") for (const al of f.allies.concat(f._downed || [])) if (al._wbTac != null) { al.tactic = al._wbTac; delete al._wbTac; } });
  }
  if (has(WARBEAT)) { WARBEAT.plug(plug); if (WARBEAT.on()) installPerks(); }

  return { ORDER, ROLES, CFG, KIND, PERK, moveRole, canHold, natural, alKey, defaults, banners, nameOf, cycle, apply, raise, coolLeft, held, steer, heroTurn, installPerks, perkOf, plug, toughen };
})();
