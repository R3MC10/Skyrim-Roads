# Combat rework: the Warbeat (design)

Owner (3 Dec 2026): make the turn-based fights fast, big and fun to watch, with a time bar, roles you swap mid-fight,
a gauge that cracks foes open, and a cinematic look. All names here are **our own** and fit the north. Never name or
compare this to another game anywhere (code, UI, patch notes).

It is built on branch `claude/atb`, behind a switch: **Settings → Fights → New combat (beta)** (`wbOn`), or `?atb`
in the address (`?noatb` turns it off). The old turn-based fights keep working until this is finished and balanced.

## In one paragraph
Every fighter has a **beat bar** that fills over time. Your bar has **3 beats** (the old 3 AP). You **line up** moves
into the beats while it fills; when it's full they all go off, one after another. Foes, followers and summons act
whenever their own bar fills. Solo, the clock waits for you while you choose (**Focus**); in a party it runs for
everyone at once. Each fighter takes a **role**, and your group's roles together are a **banner**: you keep up to 3
banners and raise a different one mid-fight in one tap. Hits build up a foe's **strain**; when it's full the foe
**cracks**: it reels, takes much more damage and can be knocked down. Big moments get camera moves, ink flashes and
heavy numbers, and the fight ends on a plain **tally** of what happened and what you got (no stars, grades or ranks).

## 1. The beat bar (stage 1, done)
- Fight time moves in fixed ticks of 50 ms, so every phone and every frame rate gives the same fight.
- One old round = 6 s of fight time. In that time a hero fills a whole bar (3 beats), a follower or a summon acts
  once, and a foe makes the moves its old round gave it (1-3, more in a big party), each when its own bar fills.
  Every 6 s the old "end of round" still happens (stamina and magicka back, bleeding, statuses, stacks), so every
  system that counted rounds keeps working.
- Speed: each point of speed above or below 5 fills the bar 3% faster or slower (light armour, perks, haste, slow).
  Where you start comes from the initiative roll (1d4) and speed. Unseen (sneaking): your bar starts full.
  Ambush: the foe gets its free move first, as before.
- **Line-up**: tap moves to put them into your beats (a power attack or a big spell takes 2). Tap a lined-up move to
  take it out. When the bar is full, they fire through exactly the same rules as before (costs, perks, combos, caps,
  the 40% hit cap, minigame grades). Beats you don't use become guard (10% less damage a beat), as before.
- **Unleash** (the big seal where End turn was): fire what's lined up now with the beats filled so far. A shorter
  turn, sooner. One potion and one power attack a bar, and the "same move again costs more" rule last a whole bar
  however you split it, so splitting is never a trick.
- **Auto**: the AI (your role, from stage 2) plays your next bar.
- **Focus** (Settings → Fights → Fight pace): *Calm* (default): the clock stops while your bar is full and you
  haven't chosen, while Magic or Items is open, while a minigame is up and while moves play out. *Brisk*: the clock
  never stops; menus and minigames slow it to a third. Party fights are always live.
- **Stun and freeze**: the bar stops for as many of its turns as the stun holds and loses half of what it had
  ("The draugr's bar stops (1 turn)"), then it's braced for a turn (no stun-lock). Bosses and elites resist as the
  stun rules say (stun.js, when it lands). A **stagger** knocks a foe's bar back by 40% of a move.
- On screen: your bar sits over the move buttons (3 gold-ink segments, lined-up move icons inside them, a frost
  look when stopped). Each foe, follower and summon has a slim bar under its name; the old turn-order ribbon gives
  its place to them.

## 2. Roles and banners (stage 2)
Six roles. Each changes what Auto / the AI does for that fighter and gives a small bonus while it holds the role.

| Role | Does | Bonus while held |
|---|---|---|
| **Reaver** (striker) | weapon blows and power attacks at the foe in front | +10% weapon damage; strain falls slower on foes it hits |
| **Kindler** (elemental caster) | fire, frost, shock spells, mixing elements | +10% spell damage; raises strain much faster |
| **Mender** (healer) | heals, wards, potions on whoever is lowest | +15% healing; heals cost 10% less |
| **Shieldwall** (protector) | guard, cover allies, shield bash, draws blows | -15% damage taken; foes aim at it more |
| **Hexweaver** (weakener) | slows, weakens, poisons, fear, paralysis | its hexes last a turn longer |
| **Skald** (war-chanter) | buffs: armour spells, haste, courage, shouts | its buffs last a turn longer; +5% bar speed for the group |

- Your hero can take a role if its kit can do it (a role with nothing to do is greyed: no Mender without a heal).
  Followers and pets take roles from their kit. Every fighter has a default role.
- A **banner** is a set of roles for the whole group: you, each follower, your pet ("War banner": Reaver /
  Shieldwall / Reaver; "Mending banner": Mender / Shieldwall / Kindler...). You keep up to **3 banners** (Fights tab,
  or in a fight: long-press the banner). Three starter banners are made for you from your kit.
- **Raise a banner** mid-fight: one tap on the banner chip. A short cut-in shows the new roles (ink brush strokes and
  role sigils, about 1 s; skipped with reduce motion). Raising a banner costs nothing but has a 2-turn cooldown
  (12 s of fight time), and your lined-up moves are cleared (the new role plans afresh).
- Party (stage 4): the leader's banner sets a role for each member; a member can pick their own role within it
  (or take the suggestion). Followers always follow the banner.
- **Role perks** (perkfx.js, real effects, old perk ids kept): each tree gets a role perk that strengthens its role,
  e.g. One-Handed / Two-Handed: Reaver's edge; Destruction: Kindler's spark; Restoration: Mender's touch; Block /
  Heavy Armor: Shieldwall stance; Illusion / Alchemy: Hexweaver's knot; Speech / Alteration: Skald's verse.

## 3. Strain and cracking (stage 3)
- Every foe has a **strain** gauge (on its nameplate, under its health). Hits raise it; it slowly drains when no one
  hits it. Kindlers raise it fast (spells, mixed elements most), Reavers raise it a little but keep it from falling.
- When it's full the foe **cracks** for a few seconds: its bar stops, it takes much more damage (it starts at +50%
  and climbs as the chain of hits goes on, up to +150%), a power attack or shield bash knocks it down, and a
  channelled spell or a big attack it was winding up is broken. Then the gauge resets.
- Bosses have harder gauges (fill slower, crack shorter) and phase changes reset strain. The 40% hit cap stays: no
  one-shots, even on a cracked foe.
- Clear to read: the gauge glows as it fills, flashes when it cracks, and a crack lands with an ink-flash cut-in.

## 4. Party fights in real time (stage 4)
- Host-authoritative: the leader's phone runs the clock (the Session and the bars), as it already owns the fight.
  Members' phones line up moves on their own bar view and send them; the leader fires them when that member's bar
  is full. Members see the leader's bars through the fight record (sharedfight.js), smoothed between records.
- Latency: a member's moves are sent as soon as they're lined up, not at the moment the bar fills; the leader keeps
  them. A member who sent nothing when their bar is full: their role's Auto plays it after 3 s (Settings: Auto when
  idle / Just guard).
- Drops: an offline member's bar keeps filling and guards (the 90 s guard rule); the dropped-leader handover from
  PR #529 carries the clock state over (bar fills, line-ups, strain) to the next leader.
- Determinism tests: 2 and 8 simulated phones, the same fight from the same dice.

## 5. Cinematic look (stage 5)
- Camera: pans and zooms on the painted fight scene for big moves (fightcam.js modes: Cinematic / Calm / Off).
- Big animated attacks and spells with impact FX in our hand-drawn gold-ink style, hit-stop on heavy blows, damage
  numbers with flair (bigger, tilted, element-coloured, cracked foes in gold).
- Cut-ins: banner raised, foe cracked.
- **The tally** at the end: what happened and what you got. Fight time, damage dealt and taken, cracks, the
  biggest hit, then the rewards: loot, gold, XP, skill gains. No stars, grades, scores or ranks.
- Sound hooks for every new moment (sound pack).
- 60 fps on phones (tests/perf_budget_ui.py); reduce motion and Battery saver turn the camera and cut-ins down.

## 6. Mini-games as deft moves (with claude/mg_fight)
- The new mechanical mini-games (rune tracing, aim & position, parry angles, combos; mgcore.js) stay. When you line
  up a move that has one, you play it right then, **while your bar fills** (Focus slows the clock in Brisk, stops it
  in Calm). The grade rides with the move and counts when it fires.
- In real-time party fights they must be quick: if your bar fills while you're still playing, the move fires as a
  normal (Good) one. Auto never plays them.
- Stun (claude/stun): stun.js keeps counting stuns in turns; the bar turns that into "stopped for N of its turns".

## 7. Balance and pacing (stage 6)
- Sims compare the bar with the old turns: win rates, fight length (in old rounds), no one-shots, at levels
  5-40, solo and parties of 1-8 (tests/test_bal_sim_warbeat.js).
- New heroes meet it gradually: the bar first (with Calm), roles from level 4, banners from level 6, strain from
  level 8, Brisk always optional. One short "New:" card each (PACING.md).
- A short tutorial fight on the first bar fight.

## Terms (EN / PL)

| What | English | Polski |
|---|---|---|
| the whole system | Warbeat | Rytm bitwy |
| a fighter's time bar | beat bar | pasek rytmu |
| a segment of it | beat | takt |
| moves lined up in it | line-up / line up | szyk / ustaw w szyku |
| fire now | Unleash | Uwolnij |
| clock waits / slows while you choose | Focus | Skupienie |
| pace settings | Calm / Brisk | Spokojne / Żwawe |
| roles | role | rola |
| striker | Reaver | Rębacz |
| elemental caster | Kindler | Rozpalacz |
| healer | Mender | Znachor |
| protector | Shieldwall | Tarczownik |
| weakener | Hexweaver | Urocznik |
| war-chanter (buffer) | Skald | Skald |
| a set of roles for the group | banner | chorągiew |
| swap set mid-fight | raise a banner | podnieś chorągiew |
| foe's gauge | strain | napór |
| the gauge full | cracked | pęknięty |
| mini-games inside the bar | deft moves | zręczne ruchy |
| end-of-fight summary | tally | podsumowanie |
| bar stopped by a stun | the bar stops | pasek staje |
