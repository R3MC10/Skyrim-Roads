/* compdata.js: the new campaign's companions, as data (hidden behind CAMPAIGN2.on). [OURS]
   The real roster comes from the campaign design doc (CAMPAIGN2.md). These three SAMPLES prove every feature:
   recruit by quest / hidden in the world / rescue / rival first, banter of every kind, interjections, cross-player pairs,
   a personal saga with a unique ability and unique gear. Copy one to make a new companion.

   ---- COMPANION SHAPE (every text is { en, pl }; lists are lists of those) ----
   COMPDATA.add({
     id, name, short (first name used in banter), race, sex: "m"|"f", arch (followers2.js ARCH id), cap (level cap),
     hp, dmg, kit: [item ids], personality, humour: [lines],
     likes / hates: { tag: 1-2 }   (followerbonds.js TAGS: kind cruel theft brave careful pious magic daedra law crime
                                    killer empire storm beast greed nature), yes / no: [lines] (said on approve / disapprove),
     recruit: { how: "quest"|"hidden"|"rescue"|"rival", place, need?: cond (dialogue2.js), dlg: talk id, hint: text },
       quest  = the talk appears once `need` is true (a story flag);  hidden = at a wild place, found by going there;
       rescue = at a dungeon, after you clear it;  rival = meets you as a rival first (duel check in the talk).
     banter: { road, town, inn, camp, win, lose, loot, gold, kill: { undead|troll|bandit|beast|dragon|vampire|spriggan|
               falmer|dwemer|forsworn|demon: [...] }, weather: { snow|rain|storm|fog|clear: [...] }, place: { "Whiterun": [...] },
               choice: { tag: [...] } },
     interject: [{ tags: ["bribe"], talk?: "talk id", line, opt?: dialogue2 option }],   // they speak up in dialogue2 talks
     pairs: { otherCompanionId: [[myLine, theirReply], ...] },                          // co-op: companions talk to each other
     saga: { title, at: loyalty needed to open, stages: [{ kind: "go"|"clear"|"talk"|"loyal", place?, dlg?, n?, obj, text }],
             ability: { name, type: strike|volley|bleed|heal|guard, val, desc }, gear?: { id, item: D.ITEMS entry } },
     keepsake?: trinket id | { id: "tk_…", name, desc, value, pfx, on }   (a TRINKETS keepsake, given when the saga ends)
   });
   The bible's shape (CAMPAIGN2.md §15.3: archetype, recruit {quest|place+hidden|rescue|rivalFirst}, saga: [quest ids],
   ability {id, unlock}, keepsake, banter {road, places, jokes, pairs: {B: [{en, pl, reply}]}}, interject {talkId: line})
   goes through COMPANIONS.def(id, spec), which converts it to this. */
const COMPDATA = (() => {
  const LIST = [];
  const BY = {};
  function add(c) { LIST.push(c); BY[c.id] = c; return c; }
  const t = (en, pl) => ({ en, pl });
  /* no companions ship yet: the real roster comes with the design doc. The three feature samples
     (Grumpy Veteran, Funny Bard, Proud Rival) live in testsamples.js, which only the tests load. */


  return { LIST, BY, add, t };
})();
if (typeof module !== "undefined") module.exports = COMPDATA;
