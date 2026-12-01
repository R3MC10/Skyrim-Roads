/* fakebrain.js: who the AI travellers are and what they want. [OURS] [fakeplay]
   The roster is fixed forever (same seed on every phone), so a traveller you met yesterday is the same person today:
   same name, race, home, habits. Everything else (when they play, where they go, their mood, this week's goal, the small
   stories they get into) comes from hashes of (traveller, day / session / step), never from Math.random or the fight's
   dice, so every phone works out the very same thing at the same moment without any server.
   FAKEBRAIN.roster()            → [{ id, name, race, sx, arch, home, clan, base, rate, join, hour }]
   FAKEBRAIN.level(f, t)          → their level now (they keep levelling as days go by)
   FAKEBRAIN.mood(f, t) / goal(f, t) → today's mood, this week's goal { k, label, need, have }
   FAKEBRAIN.sessions(f, day)     → today's play sessions [{ a, b }] in unix seconds
   FAKEBRAIN.nextStep(f, key, k, at, rng) → what they do next from a place: { kind: "idle"|"travel"|"dungeon", to?, secs }
   FAKEBRAIN.arc(f, t)            → today's little story (help with a troll, a lost ring…) or null
   FAKEBRAIN.decide(kind, f, rel, ctx) → yes/no for party invites, trades, mercy */
var FAKEBRAIN = (() => {
  const H = (s) => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const U = (...k) => H(k.join("|")) / 4294967296;                       // a number in [0,1) from a key
  const pick = (arr, ...k) => arr[Math.floor(U(...k) * arr.length) % arr.length];
  const DAY = 86400, WEEK = 7 * DAY;
  const SEED = "rotn-fp-1";

  /* names people actually type into a character screen: a mix of Skyrim-ish names, nicknames and a few gamer tags */
  const FIRST_M = ["Bjorn", "Torvald", "Hakon", "Ulf", "Sigvard", "Eirik", "Ragnar", "Kjell", "Arvid", "Leif", "Brand", "Gunnar", "Marek", "Kuba", "Wojtek", "Szymon", "Tomek", "Igor", "Bartek", "Darius", "Cassius", "Varro", "Jzargo", "Rhaen", "Talen", "Vilmar", "Oskar", "Dorn"];
  const FIRST_F = ["Astrid", "Ingrid", "Sigrun", "Freya", "Hilde", "Runa", "Kaja", "Ola", "Zuzia", "Lena", "Mira", "Saphira", "Lysa", "Nessa", "Iona", "Talia", "Brelyna", "Shara", "Vera", "Ylva"];
  const LAST = ["Frost-Eye", "Ironhand", "Stormborn", "the Quiet", "Wolfsbane", "Ashwalker", "Blackbriar", "Snow-Hair", "of Rorikstead", "Grey-Mane", "Oathkeeper", "Redbeard", "Halfhand", "Nightwalker", "Kowal", "Wilk", "Mróz", "Sokół"];
  const TAGS = ["xFrostbite", "DovahDave", "Skeever_King", "Lydia_Fan", "SweetRoll99", "KrolMarkartu", "NoArrowKnee", "zbojnik_pl", "Mudcrab420", "TheNerevar", "Ciri_ZPolski", "SneakyKhajiit", "BigAxeBjorn", "SlowHand", "Heimdall_", "Ogien_i_Lod"];
  const ARCH = ["helper", "braggart", "trader", "griefer", "roleplayer", "speedrunner"];
  const ARCH_W = [3, 2, 3, 1.5, 2, 1.5];
  const CLANS = [["WLK", "Wilki Północy"], ["NRD", "Northwind"], ["SKV", "Skeever Squad"], ["ASH", "Ashen Oath"]];
  const RACES = ["nord", "nord", "nord", "imperial", "breton", "redguard", "altmer", "bosmer", "dunmer", "orc", "khajiit", "argonian"];
  const HOMES = ["Whiterun", "Riverwood", "Solitude", "Windhelm", "Riften", "Markarth", "Falkreath", "Dawnstar", "Morthal", "Winterhold", "Rorikstead", "Ivarstead"];

  let ROSTER = null;
  function roster() {
    if (ROSTER) return ROSTER;
    const out = [], used = new Set();
    for (let i = 0; i < 110; i++) {
      const k = SEED + ":" + i, sx = U(k, "sx") < 0.4 ? "f" : "m";
      let name;
      for (let tries = 0; tries < 9 && (!name || used.has(name)); tries++) {
        const style = U(k, "style", tries);
        name = style < 0.22 ? pick(TAGS, k, "tag", tries) : style < 0.6 ? pick(sx === "f" ? FIRST_F : FIRST_M, k, "first", tries)
          : `${pick(sx === "f" ? FIRST_F : FIRST_M, k, "first", tries)} ${pick(LAST, k, "last", tries)}`;
      }
      if (used.has(name)) name = name.replace(/ .*/, "") + ["_", "", "."][i % 3] + (10 + Math.floor(U(k, "num") * 89));   // taken: like people do, add a number
      used.add(name);
      let w = U(k, "arch") * ARCH_W.reduce((a, b) => a + b, 0), arch = ARCH[0];
      for (let j = 0; j < ARCH.length; j++) { if (w < ARCH_W[j]) { arch = ARCH[j]; break; } w -= ARCH_W[j]; }
      const clanRoll = U(k, "clan");
      out.push({
        id: "fp" + H(k).toString(36).slice(0, 7), name, sx, arch,
        race: pick(RACES, k, "race"), home: pick(HOMES, k, "home"),
        clan: clanRoll < 0.45 ? CLANS[Math.floor(U(k, "clanpick") * CLANS.length)][0] : null,
        base: 1 + Math.floor(U(k, "base") * 16),                       // the level they had when they started
        rate: arch === "speedrunner" ? 0.7 : 0.08 + U(k, "rate") * 0.3,   // levels per day (slower as they go: level())
        join: 20730 + Math.floor(U(k, "join") * 70),                    // day they first played (unix day: mid-Oct 2026 … late Dec; latecomers keep arriving)
        hour: U(k, "owl") < 0.18 ? 9 + Math.floor(U(k, "hour") * 6) : U(k, "owl") > 0.85 ? 21 + Math.floor(U(k, "hour") * 3) : 17 + Math.floor(U(k, "hour") * 5),   // when they usually play (UTC hour; most in European evenings)
        mage: U(k, "mage") < (arch === "roleplayer" ? 0.45 : 0.25), archer: U(k, "bow") < 0.25,
      });
    }
    ROSTER = out;
    return out;
  }
  const byId = (id) => roster().find((f) => f.id === id) || null;
  const isFake = (id) => typeof id === "string" && id.startsWith("fp") && !!byId(id);

  function level(f, t) {
    const day = Math.floor(t / DAY), days = Math.max(0, day - f.join);
    return Math.max(1, Math.min(60, Math.floor(f.base + Math.pow(days, 0.85) * f.rate * 1.6)));
  }
  const MOODS = ["cheerful", "focused", "tired", "chatty", "grumpy", "bored"];
  const mood = (f, t) => pick(MOODS, f.id, "mood", Math.floor(t / (6 * 3600)));
  const GOALS = {
    helper: ["help", "house", "set"], braggart: ["level", "arena", "dragon"], trader: ["gold", "house", "stall"],
    griefer: ["rob", "arena", "gold"], roleplayer: ["house", "guild", "set"], speedrunner: ["level", "dungeons", "dragon"],
  };
  function goal(f, t) {
    const wk = Math.floor(t / WEEK), k = pick(GOALS[f.arch], f.id, "goal", wk);
    const into = (t - wk * WEEK) / WEEK;                                   // how far through the week
    const need = { help: 5, house: 5000, set: 5, level: 3, arena: 5, dragon: 1, gold: 10000, stall: 20, rob: 4, guild: 1, dungeons: 12 }[k];
    const pace = 0.6 + U(f.id, "pace", wk) * 0.7;
    const have = Math.min(need, Math.floor(need * Math.min(1, into * pace)));
    const where = pick(["Whiterun", "Solitude", "Windhelm", "Riften", "Markarth"], f.id, "gw", wk);
    return { k, need, have, done: have >= need, where };
  }

  /* play sessions: 0-3 a day around their usual hour; weekends a little longer */
  function sessions(f, day) {
    const out = [], dow = (day + 4) % 7, wkend = dow === 0 || dow === 6;
    const n = U(f.id, "nsess", day) < 0.18 ? 0 : U(f.id, "nsess2", day) < 0.55 ? 1 : U(f.id, "nsess3", day) < 0.7 ? 2 : 3;
    for (let i = 0; i < n; i++) {
      const h = f.hour + (i - 1) * 2.5 + (U(f.id, "sh", day, i) - 0.5) * 3;
      const a = day * DAY + Math.round(h * 3600 + U(f.id, "sm", day, i) * 1800);
      const len = (45 + U(f.id, "len", day, i) * (wkend ? 210 : 150)) * 60;
      if (out.length && a < out[out.length - 1].b + 900) continue;            // they don't overlap
      out.push({ a, b: a + len, i });
    }
    return out;
  }

  /* what they do next. `at` = { name, kind, pos } of where they stand; near = places they could walk to */
  function nextStep(f, key, k, at, near) {
    const r = U(f.id, key, k, "step"), town = at.kind === "city" || at.kind === "town";
    const restless = f.arch === "speedrunner" ? 0.85 : f.arch === "trader" ? 0.55 : f.arch === "roleplayer" ? 0.5 : 0.65;
    if (at.dungeon) return { kind: "travel", to: at.back || at.name, secs: 0 };   // came out of a dungeon: head back the way they came
    if (k === 0 || r > restless || !near.length) return { kind: "idle", secs: Math.round((town ? 6 : 3) * 60 + U(f.id, key, k, "idle") * (town ? 16 : 8) * 60) };
    const dungeons = near.filter((p) => p.kind === "dungeon" || p.kind === "fort"), towns = near.filter((p) => p.town || p.kind === "farm" || p.kind === "camp");
    const wantDungeon = (f.arch === "speedrunner" || f.arch === "braggart" || f.arch === "griefer") ? 0.55 : 0.35;
    if (town && dungeons.length && U(f.id, key, k, "dw") < wantDungeon) {
      const d = dungeons[Math.floor(U(f.id, key, k, "dp") * dungeons.length)];
      return { kind: "travel", to: d.name, then: "dungeon", secs: 0 };
    }
    const list = towns.length ? towns : near;
    return { kind: "travel", to: list[Math.floor(U(f.id, key, k, "tp") * list.length)].name, secs: 0 };
  }
  const dungeonSecs = (f, key, k) => Math.round((14 + U(f.id, key, k, "dun") * (f.arch === "speedrunner" ? 10 : 22)) * 60);

  /* small stories: a few travellers a day have one; you stumble into it if you're near them while it's on */
  const ARCS = ["troll", "ring", "escort", "wolves", "duel"];
  function arc(f, t) {
    const day = Math.floor(t / DAY);
    if (U(f.id, "arc?", day) > (f.arch === "roleplayer" || f.arch === "helper" ? 0.45 : 0.25)) return null;
    const k = pick(ARCS, f.id, "arc", day);
    return { k, day, id: `${f.id}:${day}:${k}`, betray: f.arch === "griefer" ? U(f.id, "betray", day) < 0.7 : U(f.id, "betray", day) < 0.08 };
  }

  /* decisions, from personality + how they feel about you (rel -100..100) */
  function decide(kind, f, rel, ctx = {}) {
    const r = U(f.id, kind, ctx.key || "", Math.floor((ctx.t || 0) / 600));
    if (kind === "invite") {
      if (ctx.busy) return false;
      const base = { helper: 0.85, roleplayer: 0.7, trader: 0.45, braggart: 0.5, speedrunner: 0.3, griefer: 0.25 }[f.arch];
      const lvl = ctx.myLevel && ctx.theirLevel ? Math.max(-0.25, Math.min(0.15, (ctx.myLevel - ctx.theirLevel) * 0.02)) : 0;
      return r < base + rel / 250 + lvl;
    }
    if (kind === "mercy") return r < 0.35 + rel / 150;                  // an outlaw who likes you lets you pass
    if (kind === "talkdown") return r < 0.25 + (ctx.speech || 0) / 160 + rel / 200;
    if (kind === "trade") return f.arch !== "griefer" || rel > 20 || r < 0.4;
    return r < 0.5;
  }
  const CLAN_NAMES = Object.fromEntries(CLANS);
  return { roster, byId, isFake, level, mood, goal, sessions, nextStep, dungeonSecs, arc, decide, U, H, pick, DAY, WEEK, CLAN_NAMES, ARCH };
})();
if (typeof module !== "undefined") module.exports = FAKEBRAIN;
