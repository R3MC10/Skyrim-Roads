/* fakechat.js: what the AI travellers say in world chat. [OURS] [fakeplay]
   Short, natural lines like real people type them: lowercase, typos now and then, a bit of slang. Written in the language
   of the phone reading them (English or Polish), picked by hashes of (time slot, traveller), so every phone shows the same
   person saying the same thing at the same moment. They answer real players too: say hi, mention their name or ask
   something, and someone may answer a few seconds later (templates, no AI service).
   FAKECHAT.lines(online, from, to, lang) → chat docs { id, from, name, text, ch: "world", t, fp: 1 }
   FAKECHAT.replies(realDocs, online, now, lang) → their answers to real messages
   FAKECHAT.mix(docs, online, now, lang) → docs + both (what ui.js shows) */
var FAKECHAT = (() => {
  const B = () => FAKEBRAIN;
  const SLOT = 210;                     // a line may come every 3.5 minutes per… the whole world (busier with more people on)
  const pn = (x, lang) => (lang === "pl" && typeof I18N !== "undefined" && I18N.name ? I18N.name("place", x, x) : x);
  const LINES = {
    en: {
      any: ["anyone near {place}?", "lol the cart ride again", "{place} is so pretty at night", "who else is on rn", "brb food", "back", "this game is addictive ngl",
        "my horse just ran into a river", "anyone know where to sell pelts", "gg everyone", "lag or is it just me", "need arrows badly", "sweetroll anyone? :D", "ok one more dungeon then sleep"],
      helper: ["new players: sell your junk at the general store, it adds up", "if you're low lvl stay on the roads, the wilds bite", "tip: track a quest in the Journal and the compass shows the way",
        "anyone need help? i'm around {place}", "free iron ingots in {place}, ask me", "dont fight trolls without fire lol", "the Hall of the North gives free rest btw"],
      braggart: ["lvl {lvl} already ez", "just solo'd {dun} without a single potion", "who wants a duel? arena in {arena}", "my build is unbeatable rn", "first try {dun} lmao", "anyone above lvl {lvl}? didnt think so"],
      trader: ["WTS iron ingots, cheap", "buying pelts, any kind", "selling potions of healing, msg me", "WTB flawless garnet", "my stall in {place} has good stuff, check it", "trading leather for ore", "prices at {place} are insane today"],
      griefer: ["whoever is near {hold}... watch your back", "nice gold you got there", "roads at night are mine", "toll on the {hold} road, pay up :)", "dont travel alone lol", "bounty? what bounty"],
      roleplayer: ["*sharpens blade by the fire in {place}*", "the winds speak of a darkness in the north", "{place} inn has the best mead, i swear by Talos", "*bows* well met, travellers", "a bard sang of my deeds today. small deeds. still.", "the night is cold but the hearth is warm"],
      speedrunner: ["{dun} cleared in 4 min", "skip the side stuff, main quest first", "anyone know the fastest route to {place}?", "new pb on {dun}", "levelled twice in an hour", "carriages are slow, horse is life"],
      lfg: ["lf party for {dun}", "need 1 more for {dun}, anyone?", "group up at {place}?", "who wants to run {dun} with me"],
      goal: { house: "saving for a house in {where}... {have}/{need} gold", set: "still hunting the last piece of my set", level: "grinding levels today", gold: "almost rich lol", arena: "arena grind time", dragon: "anyone seen a dragon? i need one", help: "helped {have} people today", stall: "my stall sold {have} things this week", rob: "good week on the roads ;)", guild: "trying to get into a guild", dungeons: "{have} dungeons this week, going for {need}" },
      arc: { troll: "anyone near {place}? troll keeps smashing the farm, need help", ring: "lost my ring somewhere near {place}, reward if anyone finds it", escort: "need someone to walk with me to {place}, bandits everywhere", wolves: "wolves around {place} won't leave me alone, help?", duel: "who's brave enough for a duel near {place}? friendly, promise" },
      levelup: ["level {lvl}!! finally", "ding {lvl}", "{lvl} :)"],
      hi: ["hey", "hi {who}", "yo", "o/", "hey {who}!", "welcome"],
      thanks: ["np", "no problem", "anytime", "np :)"],
      yes: ["im in, where?", "sure, im near {place}", "maybe later, busy rn", "count me in"],
      where: ["try around {place}", "{place} i think", "no idea sorry", "check the map, its near {place}"],
      named: ["?", "what's up {who}", "yeah?", "here", "sup"],
      generic: ["lol", "true", "same", "haha", "nice", "rip"],
    },
    pl: {
      any: ["ktoś koło {place}?", "znowu ten wóz na początku xd", "{place} w nocy wygląda super", "kto jest online", "zw jem", "jestem", "ta gra wciąga serio",
        "mój koń wbiegł do rzeki", "gdzie się sprzedaje skóry?", "gg wszystkim", "laguje czy tylko mi?", "potrzebuję strzał", "ktoś chce słodką bułkę? :D", "jeszcze jeden loch i spać"],
      helper: ["nowi: sprzedawajcie rupiecie w sklepie, uzbiera się", "na niskim poziomie trzymajcie się dróg", "tip: śledź zadanie w Dzienniku, kompas pokaże drogę",
        "ktoś potrzebuje pomocy? jestem koło {place}", "mam darmowe sztabki żelaza w {place}, pisać", "na trolle tylko z ogniem xd", "Sala Północy daje darmowy odpoczynek btw"],
      braggart: ["już {lvl} poziom ez", "przeszedłem {dun} solo bez mikstur", "ktoś na pojedynek? arena, {arena}, czekam", "mój build jest nie do pobicia", "{dun} za pierwszym razem xd", "ktoś ma więcej niż {lvl}? tak myślałem"],
      trader: ["sprzedam sztabki żelaza tanio", "kupię skóry, jakiekolwiek", "sprzedaję mikstury leczenia, piszcie", "kupię bezbłędny granat", "na moim straganie w {place} są dobre rzeczy", "zamienię skórę na rudę", "ceny w {place} dziś kosmos"],
      griefer: ["kto jest koło {hold}... uważajcie", "ładne złoto masz", "drogi w nocy są moje", "myto na drodze, płacić :)", "nie podróżujcie sami xd", "list gończy? jaki list"],
      roleplayer: ["*ostrzy miecz przy ognisku w {place}*", "wiatry szepczą o ciemności na północy", "karczma w {place} ma najlepszy miód, na Talosa", "*kłania się* witajcie, wędrowcy", "bard śpiewał dziś o moich czynach. małych. ale jednak.", "noc zimna, ale ogień ciepły"],
      speedrunner: ["{dun} wyczyszczone w 4 min", "olejcie poboczne, najpierw główny", "najszybsza droga do {place}?", "nowy rekord w {dun}", "dwa poziomy w godzinę", "powozy wolne, koń to życie"],
      lfg: ["szukam drużyny do {dun}", "brakuje 1 osoby do {dun}, ktoś?", "zbiórka w {place}?", "kto idzie ze mną do {dun}"],
      goal: { house: "zbieram na dom w {where}... {have}/{need} złota", set: "dalej szukam ostatniej części zestawu", level: "dziś grind poziomów", gold: "prawie bogaty xd", arena: "czas na arenę", dragon: "ktoś widział smoka? potrzebuję jednego", help: "pomogłem dziś {have} osobom", stall: "mój stragan sprzedał {have} rzeczy w tym tygodniu", rob: "dobry tydzień na drogach ;)", guild: "próbuję dostać się do gildii", dungeons: "{have} lochów w tym tygodniu, celuję w {need}" },
      arc: { troll: "ktoś koło {place}? troll rozwala farmę, pomocy", ring: "zgubiłem pierścień gdzieś koło {place}, nagroda dla znalazcy", escort: "ktoś przejdzie ze mną do {place}? wszędzie bandyci", wolves: "wilki koło {place} nie dają mi spokoju, pomoże ktoś?", duel: "kto odważny na pojedynek koło {place}? przyjacielski, obiecuję" },
      levelup: ["poziom {lvl}!! nareszcie", "ding {lvl}", "{lvl} :)"],
      hi: ["hej", "siema {who}", "elo", "o/", "cześć {who}!", "witaj"],
      thanks: ["spoko", "nie ma sprawy", "luz", "spoko :)"],
      yes: ["wchodzę, gdzie?", "jasne, jestem koło {place}", "może później, teraz nie mogę", "piszę się"],
      where: ["spróbuj koło {place}", "chyba {place}", "nie wiem sorki", "zobacz na mapie, koło {place}"],
      named: ["?", "co tam {who}", "no?", "jestem", "siema"],
      generic: ["xd", "racja", "też", "haha", "nice", "rip"],
    },
  };
  /* new campaign (CAMPAIGN2 on): no dragons before the endgame, the escape instead of the cart, and a few lines about what
     players of the new campaign actually run into (gates, companions, the letter) — the rename layer gives the names */
  const NC = {
    en: {
      any: ["escaped that cell again on my alt lol", "who keeps leaving gates open near {place}", "my companion won't stop talking about the weather", "anyone else get a letter with no sender?",
        "the map reveal after the escape... wow", "brb food", "back", "lag or is it just me", "need arrows badly", "ok one more gate then sleep", "gg everyone"],
      helper: ["new players: track the quest in the Journal, the compass does the rest", "closing a gate early is easier than a fortress later, trust me", "talk to people with the ! bubble, they have work",
        "anyone need help? i'm around {place}", "sell your junk at the general store, it adds up", "low lvl? stay on the roads, the wilds bite"],
      roleplayer: ["*warms hands at a hearth in {place}*", "the hearths burn lower every night", "*bows* well met, travellers", "a bard sang of my deeds today. small deeds. still.", "the night is cold but the hearth is warm"],
      dragon: "anyone seen an open gate? need shards",
    },
    pl: {
      any: ["znowu uciekłem z tej celi na alcie xd", "kto zostawia otwarte bramy koło {place}", "mój towarzysz nie przestaje gadać o pogodzie", "ktoś jeszcze dostał list bez nadawcy?",
        "ta mapa po ucieczce... wow", "zw jem", "jestem", "laguje czy tylko mi?", "potrzebuję strzał", "jeszcze jedna brama i spać", "gg wszystkim"],
      helper: ["nowi: śledźcie zadanie w Dzienniku, kompas zrobi resztę", "zamknijcie bramę od razu, twierdza potem to masakra", "gadajcie z ludźmi z dymkiem !, mają robotę",
        "ktoś potrzebuje pomocy? jestem koło {place}", "sprzedawajcie rupiecie w sklepie, uzbiera się", "na niskim poziomie trzymajcie się dróg"],
      roleplayer: ["*grzeje dłonie przy palenisku w {place}*", "paleniska co noc grzeją słabiej", "*kłania się* witajcie, wędrowcy", "bard śpiewał dziś o moich czynach. małych. ale jednak.", "noc zimna, ale palenisko ciepłe"],
      dragon: "ktoś widział otwartą bramę? potrzebuję odłamków",
    },
  };
  const ncOn = () => { try { return typeof CAMPAIGN2 !== "undefined" && CAMPAIGN2.on(); } catch (e) { return false; } };
  const linesFor = (lang) => {
    const L = LINES[lang] || LINES.en; if (!ncOn()) return L;
    const n = NC[lang] || NC.en;
    return Object.assign({}, L, { any: n.any, helper: n.helper, roleplayer: n.roleplayer, goal: Object.assign({}, L.goal, { dragon: n.dragon }) });
  };
  const DUNS = ["Bleak Falls Barrow", "Embershard Mine", "Ustengrav", "Labyrinthian", "Saarthal", "Dustman's Cairn", "Blackreach", "Volunruud", "Bloated Man's Grotto", "Mzulft"];
  const HOLDS = ["Whiterun", "the Rift", "the Pale", "Eastmarch", "the Reach", "Falkreath", "Haafingar", "Hjaalmarch", "Winterhold"];
  const HOLDS_PL = ["Białej Grani", "Riftu", "Bladej", "Wschodniej Marchii", "Krańca", "Falkret", "Haafingaru", "Hjaalmarchu", "Zimowej Twierdzy"];
  function fill(tpl, v, lang) {
    return tpl.replace(/\{(\w+)\}/g, (_, k) => (k === "place" || k === "where" ? pn(v[k] || "Whiterun", lang) : k === "arena" ? v.arena : k === "dun" ? pn(v.dun, lang) : v[k] != null ? String(v[k]) : ""));
  }
  /* a typo now and then, like a real thumb on a phone */
  function humanize(s, u) {
    if (u < 0.1 && s.length > 8) { const i = 2 + Math.floor(u * 50) % (s.length - 4); return s.slice(0, i) + s[i + 1] + s[i] + s.slice(i + 2); }
    if (u > 0.85) return s.replace(/[.!]$/, "");
    return s;
  }
  /* one possible line for traveller f at time t */
  function lineFor(f, card, t, lang, slot) {
    const L = linesFor(lang), b = B(), U = b.U;
    const v = { place: card.loc || card.near || f.home, arena: pn("Windhelm", lang), lvl: card.level, dun: b.pick(DUNS, f.id, "dun", slot), hold: lang === "pl" ? b.pick(HOLDS_PL, f.id, "h", slot) : b.pick(HOLDS, f.id, "h", slot) };
    const arc = b.arc(f, t);
    const r = U(f.id, "say", slot);
    let tpl;
    if (arc && r < 0.25) { tpl = L.arc[arc.k]; v.place = card.loc || f.home; }
    else if (r < 0.4) { const g = b.goal(f, t); tpl = L.goal[g.k]; Object.assign(v, { where: g.where, have: g.have, need: g.need }); }
    else if (r < 0.52) tpl = b.pick(L.lfg, f.id, "lfg", slot);
    else if (r < 0.78) tpl = b.pick(L[f.arch] || L.any, f.id, "arch", slot);
    else tpl = b.pick(L.any, f.id, "any", slot);
    return humanize(fill(tpl, v, lang), U(f.id, "typo", slot));
  }
  /* online: [{ f, card }] of travellers on right now (same list on every phone) */
  /* [perf] a slot's line never changes once its minute has passed (same seed, same people on): kept, so the 3-hour
     window isn't worked out again every 20 s. The key includes how many real players are on (onlineAt.key). */
  const slotMemo = new Map();
  function lines(online, from, to, lang = "en", onlineAt) {
    const out = [], mk = onlineAt && onlineAt.key != null ? `|${lang}|${onlineAt.key}` : null;
    for (let s = Math.floor(from / SLOT); s <= Math.floor(to / SLOT); s++) {
      if (mk) {
        const k = s + mk;
        if (slotMemo.has(k)) { const d = slotMemo.get(k); if (d && d.t >= from && d.t <= to) out.push(d); continue; }
        const t = s * SLOT + Math.floor(B().U("chat-off", s) * SLOT * 0.8);
        if (t > to) continue;   // not typed yet: work it out when its time comes
        const one = lines(online, s * SLOT, (s + 1) * SLOT - 1, lang, (tt) => onlineAt(tt))[0] || null;
        if (inWarm) ST.warm++; else ST.sync++;
        if (slotMemo.size > 2000) slotMemo.clear();
        slotMemo.set(k, one); if (one && one.t >= from) out.push(one);
        continue;
      }
      const t = s * SLOT + Math.floor(B().U("chat-off", s) * SLOT * 0.8);
      if (t > to || t < from) continue;
      const who = onlineAt ? onlineAt(t) : online;
      if (!who.length) continue;
      const busy = Math.min(0.85, 0.25 + who.length * 0.05);          // more people on, more chatter
      if (B().U("chat?", s) > busy) continue;
      const pickd = who[Math.floor(B().U("chat-who", s) * who.length)];
      const f = pickd.f, card = pickd.card;
      if (B().mood(f, t) === "tired" && B().U("tired", s) < 0.6) continue;
      out.push({ id: `fpc-${s}-${f.id}`, from: f.id, name: card.name, text: lineFor(f, card, t, lang, s), ch: "world", t, fp: 1 });
    }
    return out;
  }
  const RX = {
    hi: /\b(hi|hey|hello|yo|hej|siema|cze[sś][cć]|elo|witam|witaj)\b/i,
    thanks: /\b(thanks|thx|ty|dzi[eę]ki|dzieki|dzk)\b/i,
    lfg: /\b(anyone|party|group|lf|kto[sś]|dru[zż]yn|ekip)/i,
    where: /\b(where|gdzie)\b/i,
  };
  function replies(realDocs, online, now, lang = "en") {
    const out = [], L = linesFor(lang), b = B();
    if (!online.length) return out;
    for (const d of realDocs) {
      if (!d || d.fp || d.ch !== "world" || typeof d.text !== "string" || now - d.t > 1800) continue;
      const txt = d.text, named = online.find((o) => txt.toLowerCase().includes(String(o.card.name).toLowerCase().split(" ")[0]));
      let kind = named ? "named" : RX.thanks.test(txt) ? "thanks" : RX.hi.test(txt) ? "hi" : RX.lfg.test(txt) ? "yes" : RX.where.test(txt) ? "where" : null;
      if (!kind) continue;
      const odds = named ? 0.9 : kind === "hi" ? 0.7 : kind === "yes" ? 0.6 : kind === "where" ? 0.65 : 0.35;
      if (b.U("rep?", d.id) > odds) continue;
      const who = named || online[Math.floor(b.U("rep-who", d.id) * online.length)];
      const t = d.t + 8 + Math.floor(b.U("rep-dt", d.id) * 50);
      if (t > now) continue;                                            // not typed yet
      const v = { who: String(d.name || "").split(" ")[0], place: who.card.loc || who.f.home };
      const tpl = b.pick(L[kind], d.id, "rep");
      out.push({ id: `fpr-${d.id}`, from: who.f.id, name: who.card.name, text: humanize(fill(tpl, v, lang), b.U("rtypo", d.id)), ch: "world", t, fp: 1 });
      if (b.U("rep2?", d.id) < 0.25 && online.length > 1) {             // sometimes a second person chimes in
        const w2 = online.find((o) => o !== who && b.U("rep2", d.id, o.f.id) < 0.5);
        if (w2 && t + 12 <= now) out.push({ id: `fpr2-${d.id}`, from: w2.f.id, name: w2.card.name, text: fill(b.pick(L.generic, d.id, "g"), v, lang), ch: "world", t: t + 12, fp: 1 });
      }
    }
    return out;
  }
  /* [firstuse] warm(now, lang, onlineAt, ms): works out the 3-hour window's lines a few slots at a time (ms of work at
     most) and says when they are all kept, so the chat's first fill after start-up can be done in idle time instead of
     in one go (~2 s on a slow phone: every traveller's day of walking between towns is worked out). ms 0: only asks. */
  const ST = { warm: 0, sync: 0 }; let inWarm = false;   // slots worked out in idle time / inside mix() (perf_budget_ui.py)
  const SPAN = 3 * 3600, clock = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
  function warm(now, lang = "en", onlineAt, ms = 8) {
    if (!onlineAt || onlineAt.key == null) return true;
    const mk = `|${lang}|${onlineAt.key}`, t0 = clock();
    for (let s = Math.floor((now - SPAN) / SLOT); s <= Math.floor(now / SLOT); s++) {
      if (slotMemo.has(s + mk)) continue;
      const t = s * SLOT + Math.floor(B().U("chat-off", s) * SLOT * 0.8);
      if (t > now) continue;   // not typed yet
      if (!ms || clock() - t0 > ms) return false;
      inWarm = true; try { lines(null, s * SLOT, (s + 1) * SLOT - 1, lang, onlineAt); } finally { inWarm = false; }   // keeps that slot's line (the same one mix() would make)
    }
    return true;
  }
  function mix(docs, online, now, lang, onlineAt) {
    const real = (docs || []).filter((d) => !d.fp);
    return [...real, ...lines(online, now - 3 * 3600, now, lang, onlineAt), ...replies(real, online, now, lang)];
  }
  return { lines, replies, mix, warm, stats: () => ({ ...ST }), lineFor, LINES, NC, SLOT };
})();
if (typeof module !== "undefined") module.exports = FAKECHAT;
