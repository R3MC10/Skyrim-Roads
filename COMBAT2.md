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

## 2. Roles and banners (stage 2, done)
Six roles. A role steers what Auto / the AI does for that fighter and gives a bonus while it's held. Auto under a
role is the Smart AI's turn, steered: the role only ever swaps an attack for its own kind of move, never the AI's
heal, potion, guard or answer to a big attack (survival first).

| Role | Auto / AI leans to | Bonus while held (real effects) |
|---|---|---|
| **Hewer** (striker) | blows and power attacks | +10% damage with its blows |
| **Emberhand** (elemental caster) | fire, frost and shock spells | +10% damage with its damage spells (strain: stage 3) |
| **Bonesetter** (healer) | heals below 75% health, wards, potions | +15% to its healing |
| **Shieldwall** (protector) | a shield bash, then keeps the rest of the bar as guard | -15% damage taken (a follower: steps in front, takes 15% less) |
| **Hexweaver** (weakener) | fear, calm, paralysis first | every move it lands knocks the foe's bar back 15% of a move |
| **Skald** (war-chanter) | armour spells, wards, summons, shouts first | everyone's bars on your side fill 8% faster |

- Your hero can take a role its kit can do (no Bonesetter without a heal or a potion). Followers take roles from their
  spells and style and play them through their tactics (Aggressive / Ranged / Healer / Defensive); their own tactic
  comes back after the fight. Pets and summons keep fighting their way and get the role's bonus.
- A **banner** is a set of roles for the whole group. You keep **3**, made from your kit the first time:
  **Wolf** (attack: Hewer or Emberhand), **Bear** (hold: you Shieldwall, the first follower Shieldwall, others Bonesetter),
  **Raven** (mend and hinder: Bonesetter / Hexweaver / Skald). In a fight the three banners sit under your bar (the role
  you hold in each is on it); ✎ opens the banner sheet: a row for you and each follower, a column per banner, tap a
  role to cycle it.
- **Raise a banner** mid-fight: one tap. A short ink cut-in names the banner and everyone's new role (a plain fade
  with reduce motion). Free, but 12 s of fight time before the next one, and your line-up is cleared.
- Party (stage 4): the leader's banner sets a role for each member; a member can pick their own role within it.
- **Role perks** (new ids, old ones untouched; in the trees only with the new combat on): Hewer's Edge (One-Handed),
  Hewer's Weight (Two-Handed), Hewer's Draw (Archery): +10% more as a Hewer with that weapon; Emberhand's Spark
  (Destruction): +10% more spell damage as an Emberhand; Bonesetter's Touch (Restoration): +10% healing and a 10% faster bar
  as a Bonesetter; Shieldwall Stance (Blocking): a further 10% less damage; Hexweaver's Knot (Illusion): twice the bar
  knock-back; Skald's Verse (Alteration): a further 5% faster bars.

## 3. Strain and cracking (stage 3, done)
- Every foe has a **strain** gauge (on its card or field plate, under its health; a slim one under its bar on the
  board). Every hit that lands raises it (a bit per hit plus the share of its health the hit took, at most 35% a hit);
  it drains (4% a second) when no one has hit it for 2 s.
- By role: an **Emberhand** fills it 1.9× as fast (another element than the last hit: 1.3× more); a **Hewer** fills it
  at the plain rate, but a Hewer's blow keeps it from draining for 4 s; a **shield bash** adds a chunk; Hexweaver 1×,
  Shieldwall 0.9×, Skald 0.8×, Bonesetter 0.7×. Followers, pets, summons and party members count with their role.
- When it's full the foe **cracks**: its bar stops, its wind-up / channelled spell / a boss's big attack coming is
  broken, it takes +50% damage climbing +10% a hit up to +150%, and a power attack or a shield bash **knocks it down**
  (once a crack: 1 turn of stun through stun.js, so bosses can shake it off). Then the gauge empties.
- In a party each blow fills it 1 / (1 + 0.35 × the other players) as much: 4 heroes crack a foe about twice as
  often as one, not four times (sims).
- Regular foes crack for 5 s; elites fill at 0.9× and crack 4 s; bosses fill at 0.8× and crack 3 s, and a boss
  changing phase shakes off half its strain (a crack ends). The 40% hit cap stays: no one-shots, even cracked.
- Foes in fights with strain have +12% health on top of the roles' +10% (bosses, which crack rarely, don't; sims, stage 6).
- Role perks got strain effects: Hewer's Edge / Weight / Draw (a foe you hit keeps its strain 2 s longer),
  Emberhand's Spark (spells build strain 25% faster), Shieldwall Stance (a bash knocks a cracked foe down 2 turns),
  Hexweaver's Knot (a cracked foe you hit stays cracked 1 s longer, once a crack), Skald's Verse (every crack pushes
  your side's bars 10% on).
- On screen: the gauge glows when nearly full, flashes when cracked (and shows the time left), and a crack lands with an
  ink cut-in ("Cracked!" + the foe's name, a heavy sound); a knock-down gets a stamp. Reduce motion: a plain fade.

## 4. Party fights in real time (stage 4, done)
- Host-authoritative: the leader's phone runs the one clock (its Drive). Every real player has a whole bar (3 beats)
  on it, filled from their speed. When a player's bar is full, their turn opens in the fight record (`turns`, as the
  shared turns did) and the bar is spent at once: the rest of the fight goes on while their answer travels. Their
  phone plays the turn with their own kit and sends it back (sharedfight.js reply → Session.applyRemote).
- Members line up moves on their own phone while their bar fills. When the leader's record says their bar is full,
  the phone plays the line-up at once. Nothing lined up: after 3 s their role's Auto plays it (Settings → Fights →
  In a party, when I'm idle: Auto plays / Just guard). Unleash on a member's phone fires an open turn at once.
- Every record carries every bar (`wb`: fill, speed, holds, strain, cracks, roles) a few times a second; member
  phones move the bars on smoothly between records (small differences eased in, big ones snap).
- Latency: the clock never waits. Only that player's next bar holds when it's full and their last turn hasn't come
  back yet (picked up: it waits, up to the old 90 s offline rule; never picked up: offline now or 12 s → they guard
  that one and their bar goes on). After 2 lost turns in a row their bar stops holding at all (just guards).
- Roles: the leader's banner gives each member a role; a member picks their own within the banner's kind (Wolf:
  Hewer / Emberhand; Bear: Shieldwall / Bonesetter / Hewer; Raven: Bonesetter / Hexweaver / Skald). The pick rides with
  their turns, so the leader's phone applies Shieldwall, Skald and strain for it; the damage / healing bonus is applied
  on their own phone (their own moves).
- Mini-games in party fights are quick: they get the time left in your bar (1.2-6 s) and a signal; if the bar fills
  first, the move goes as a normal (Good) one (mgcore.js's quick / limit / signal when it lands).
- Dropped leader (#529): the member who takes over carries the clock on: their own bar and line-up, everyone's bars by
  player, the foes' strain and cracks, the banner (sharedfight.js handOver → carry.wb → the new leader's Drive).
- Old phones without the Warbeat still see the turns in the record and answer them the old way (no timer: the leader's
  clock only holds that player's bar).
- Tests: tests/test_warbeat_party.js (2 and 8 simulated phones, good / slow / lossy networks, an idle player, a phone
  offline 2 minutes, the leader's phone dying; same dice + network = the exact same fight), tests/warbeat_party_ui.py
  (two real browser phones, EN and PL).

## 5. Cinematic look (stage 5, done)
- One fixed layer over the fight screen (`#wbfx`, never takes a tap, never wiped by a redraw), driven by the Drive's
  events (warbeat_fx.js).
- Big animated moves in gold ink on one canvas: a brush slash for a blow, two crossing strokes for a power attack or a
  bash, a fire swirl, frost shards, a shock bolt from you to the foe, rising motes for heals, a ward ring; an ink impact
  ring with droplets. A foe's blow on you: a dark red slash. Cracked foes: everything in bright gold.
- **Hit-stop**: heavy blows (a power attack, a hit over 12% of the foe's health, a knock-down, a crack, a blow over 15%
  of your health) hold the fight clock ~0.1 s and shake the scene a moment.
- **Camera** (fightcam.js): it leans in on a crack ("brk"), a heavy blow and a knock-down ("heavy") and looks at your
  side when a banner goes up. Fight camera Off / Calm in Settings and reduce motion are respected.
- **Numbers with flair**: fightnums.js still places them; on the bar they're tilted, bigger with the share of health
  they took (×1.2 from 6%, ×1.5 from 12%), and gold on a cracked foe.
- Cut-ins: "Cracked!" (ink cracks + the foe's name), "Knocked down!" stamp, the banner cut-in (stage 2).
- **The tally**: the result card shows the fight time and plain numbers (damage dealt and taken, biggest hit, cracks,
  knock-downs, banners raised); the rewards screen opens with the same "How it went" block above what you got (loot,
  gold, skills: the existing reward list). No stars, grades, scores or ranks.
- Sounds (the sound pack): crack (heavy hit + clang), knock-down, heavy blow, banner (confirm), the tally.
- Cost: the canvas draws only while something plays (≤ 40 pieces; ≤ 1.5× pixel ratio; no blur), bars are found once
  per redraw and written only when they change (nothing at all while the clock waits), full redraws of the fight
  screen are drawn together at most ~4.5 a second. Reduce motion: no strokes, shakes or camera moves, short fades;
  Battery saver: no strokes or shakes. tests/warbeat_perf_ui.py (and perf_budget_ui.py's wb_* keys) measure it on an
  Android-sized phone against the old fight in the same browser.

## 6. Mini-games as deft moves (with claude/mg_fight)
- The new mechanical mini-games (rune tracing, aim & position, parry angles, combos; mgcore.js) stay. When you line
  up a move that has one, you play it right then, **while your bar fills** (Focus slows the clock in Brisk, stops it
  in Calm). The grade rides with the move and counts when it fires.
- In real-time party fights they must be quick: if your bar fills while you're still playing, the move fires as a
  normal (Good) one. Auto never plays them.
- Stun (claude/stun): stun.js keeps counting stuns in turns; the bar turns that into "stopped for N of its turns".

## 7. Balance and pacing (stage 6)
- Sims compare the bar with the old turns: win rates, fight length (in old rounds), no one-shots, at levels 5 / 20 /
  40, solo, with AI teammates, and parties of 4 and 8 real players (tests/test_bal_sim_warbeat.js; numbers in PR #540).
- Pacing (warbeat_pace.js, FEATLOCK): with the switch on, a new hero meets the bar first (Calm), roles from level 4,
  banners from level 6, strain from level 8, one "New:" card each (EN + PL). Before roles there are no role bonuses and
  no role-sized foe health; before banners your role shows as a single chip. Old saves and Show all features: all at
  once. The cards only come with the new combat switched on.
- Tutorial: the first fight on the bar shows four short tips pinned to what they talk about (your bar, a move, Unleash,
  the other bars). Tips you only read hold the clock; "try it" tips (line up a move, fire the bar) move on when you do
  it. Later the first fight with roles / banners / strain shows one tip each. Kept on the hero (S.wbTut), Skip ends them.

## Terms (EN / PL)
Chosen so they don't clash with words the game already uses (the foe roles Mender and Shieldwarden, whose Polish is
"Tarczownik"; the Reaver perk style and foe; the Kindler faction rank).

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
| striker | Hewer | Rębacz |
| elemental caster | Emberhand | Rozpalacz |
| healer | Bonesetter | Znachor |
| protector | Shieldwall | Ściana Tarcz |
| weakener | Hexweaver | Urocznik |
| war-chanter (buffer) | Skald | Skald |
| a set of roles for the group | banner | chorągiew |
| swap set mid-fight | raise a banner | podnieś chorągiew |
| foe's gauge | strain | napór |
| the gauge full | cracked | pęknięty |
| mini-games inside the bar | deft moves | zręczne ruchy |
| end-of-fight summary | tally | podsumowanie |
| bar stopped by a stun | the bar stops | pasek staje |
