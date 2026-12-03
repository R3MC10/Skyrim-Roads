/* ASSETS: hand-made pictures dropped into the game folder replace the drawn-by-code art.
   Every file is optional: when it's missing the game keeps its own procedural art.
   Files sit flat next to index.html. For each key the game tries <name>.webp, then .png, then .jpg.

   Manifest (name — size — notes):
     title                    1080×1920  portrait key art for the title screen (phones, tall and square-ish windows)
     title-wide               1774×887   2:1 key art for landscape windows (titleart.js): warrior on the left rock, city
                                         right of centre, dragon, aurora. Optional title-wide-2x (3548×1774, a careful
                                         Lanczos upscale) for big or sharp screens; titleart.js picks it per window.
     bg-loading-1 … 4         1080×1920  loading / travel cards
     place-<slug>             1600×900   16:9 city & town backdrops
       slugs: whiterun solitude windhelm riften markarth falkreath morthal dawnstar winterhold riverwood ravenrock
     biome-<slug>             1600×900   16:9 backdrops for any other place / road scene of that kind
       slugs: tundra pineforest snowfield marsh reach rift hotsprings mountain coast ashlands cave nordruin dwemerruin falmercave
     foe-<slug>               1254×1254  transparent PNG, full body, feet at the bottom, facing right (any shape is drawn
                                         true to shape: foe-dragon is 1536×1024)
     foe-<slug>-<role>        1254×1254  the same foe painted for its fighting role (archer, mage): listed in FOE_ROLES below,
                                         foeKey(name, kind, arch) picks it first (foe-bandit-archer shoots, it has no axe)
       slugs: bandit banditchief draugr deathlord wolf bear sabrecat troll frosttroll giant mammoth spider skeever falmer
              centurion dwarvenspider spriggan hagraven vampire necromancer thalmor dragon icewraith flameatronach
              frostatronach stormatronach dremora chaurus mudcrab horker riekling ashspawn
     horse-<coat>-<pose>      ~1024 max  painted horses (horseart.js): transparent, side view facing right, saddled, no rider,
                                         hooves on the bottom edge, trimmed. poses stand gallop rear down (lying, head right).
                                         Have: grey, black and chestnut (all four),
                                         bay (stand). A missing coat borrows the grey picture, tinted;
                                         add new files to HORSEART.HAVE (and their seat point to META). WebP q88.
     rig-<who>-<set>-<part>   ~300-1100  painted fighter parts (rig.js; joints measured in rigdata.js): transparent, side view
                                         facing right, 2x Lanczos of the trimmed cut-outs, WebP q84. who: nordm nordf · set: leather
                                         iron steel (both nordm and nordf) · part: head torso pelvis uparm forearm hand-open hand-fist
                                         thigh shin foot leg-bent. A set is used once all 11 parts load; until then the ink figure stays.
     rig-head-<race><m|f>     ~430-650   painted heads for other races on the same bodies (rig.js; RIGDATA.HEADS): dunmer khajiit
                                         argonian imperial breton redguard altmer bosmer orc, m/f. Scaled so the neck is 110 px at 1x (like the Nord necks), trimmed, 2x, WebP q84.
                                         A missing one keeps the Nord head with a skin tint.
     rig-w-<pic>              ~200-460   painted weapons and shields the painted fighters hold (riggear.js; grip points in its
                                         PIV table): transparent, trimmed, WebP q86. Weapons lie flat, point right: sword
                                         sword-iron dagger greatsword axe battleaxe mace staff (360/330/200/460/320/440/330/460
                                         wide). bow bow-drawn arrow, shield shield-side shield-kite shield-kite-side (200-300 tall).
                                         Missing ones (warhammer spear club crossbow) use the shaded drawings.
     bust-<race> and bust-<race>-<sex>  512×512 painted race busts (bustart.js, avatar.js).
                                         Transparent, 3/4 facing right, plain linen tunic, bottom fade. The original asset
                                         keeps the race-only name; the second uses -m or -f. Drawn fallback while unavailable.
     npc-<name-slug>          256×256    painted NPC portraits (npcart.js): transparent, chest up, 3/4 view facing right, upper-left
                                         light, same painted look as bust-*.webp, WebP q85 (made at 512, shipped at 256). Named people
                                         first (npc-adrianne-avenicci), then generics npcg-<role>-<race>-<sex> (guard, merchant,
                                         innkeeper). Only the names in ASSETS.NPC below are asked for; the drawn face stays until it loads.
                                         Planned first batch (NPCART.PLAN): npc- adrianne-avenicci belethor farengar-secret-fire hulda
                                         arcadia balgruuf-the-greater proventus-avenicci alvor orgnar lucan-valerius beirand corpulus-vinius
                                         sybille-stentor sayma elisif-the-fair oengul-war-anvil elda-early-dawn wuunferth-the-unliving
                                         revyn-sadri ulfric-stormcloak balimund keerava wylandriah bersi-honey-hand laila-law-giver arngeir;
                                         npcg- guard-nord-m guard-nord-f merchant-nord-m merchant-nord-f innkeeper-nord-m innkeeper-nord-f.
     shop-<id>                1200×375   painted banners for town sections (shown above each shop's list)
       ids: general forge (also blacksmith) inn (also cook) alchemy wizard (also enchanter) market stables home hall
            fence arena mine — raw 3:2 paintings go through art/conv: crop the middle band, WebP q80
     fest-<id>                1600×600   8:3 painted headers for the festival and Grand Arena screens (tourneyui.js), WebP q85.
       ids: harvest olaf tourney derby hunt forgefire midwinter arena. The ink drawing stays as the fallback.
     gev-<scene>              1280×480   8:3 painted affliction scenes (afflictions.js PAINT → EVENTART.PAINTED), WebP q82: black-shrine
                                         draugr-altar dwemer-pipe arkay-temple werewolf-moon. Shown in road events and story popups
                                         (cover-fit into 360×150); the drawing stays until the file loads. (gev-<kind> are the Great Events.)
     raid-<card>              1280×480   8:3 painted event cards (eventcards.js), WebP q80, no text: dragon (a dragon over a town:
                                         raids, the great dragon assault, migrations), bandits (the siege, outlaw crises, bandits at
                                         your house), vampire (vampires at your house), giant (beast crises, frost trolls at your house),
                                         blizzard (the Long Winter crisis). Title under the painting; the old drawing until it loads.
     room-<type>-<theme>      1600×900   painted dungeon rooms (dunrooms.js), shown above the room text. WebP q80.
       types: fight elite trap treasure puzzle rest boss (mystery optional). themes: cave barrow dwemer mine forsworn
       vampire temple fort banditcamp thalmor giantcamp lair. Just drop a file in: a missing one borrows the closest
       theme's picture of that type (mine → cave, temple → barrow, fort → banditcamp …), then a related type
       (elite → fight, boss → elite), then the old drawing. Painted so far: cave, barrow, dwemer (all 7), mine (fight).
     bs-<scene>               2808×1290  painted battle-scene backdrops (floor at exactly 80%), all 21 scenes. WebP q80-88.
                                         With bsf-<strip> foreground strips and
     bsf-… bsp-…                         bsp-<prop> transparent props/lights; placed by bscdata.js, drawn by battlescene.js.
                                         Import a new scene pack with scripts/import_battlescenes.py <pack folder>
     map-world                2000×1400  hand-painted world map, exact 10:7, covering the world bounds edge to edge (x·width,
                                         y·height); replaces the procedural map ground (paintedmap.js). Reference to paint over:
                                         scripts/map_reference.py. Optional map-world-2x (3000×2100) for close zoom.
     mapt-<L>-<col>-<row>     512×512    zoom pyramid of map-world for close zoom (maptiles.js): level 1 = 4000×2800 (8×6 tiles),
                                         level 2 = 8000×5600 (16×11 tiles), edge tiles smaller, WebP q78. Cut (and upscaled with
                                         painted detail) from map-world by scripts/map_tiles.py; loaded only for the part in view.
     mg-mining-bg             2048×1152  painted mine wall for the mining mini-game (minegame.js), WebP q80. The stones are cut from
                                         its middle square (x 550-1450, y 110-1010, the iron vein); blurred behind them as the cave.
     ore-<iron|silver|gold|ebony> ~320   painted ore chunks, transparent, trimmed (minegame.js). Other ores borrow one, tinted.
     tool-pickaxe             768×356    painted pickaxe, transparent, trimmed, head on the right (minegame.js swings it).
     gfx-<effect>             strips     rendered combat effect sprites, drawn by gorefx2.js: frames side by side, transparent WebP.
                                         Liquids from scripts/make_blood.py: blood-burst-1/2 (10×256²), blood-burst-3 (12×256²),
                                         blood-spray (8×256²), blood-mist (8×192²), oil/green/ichor/sap-burst (10×192²); decal atlases
                                         4×2: blood-decals (384² cells), oil/green/ichor/sap-decals (192² cells); <liquid>-drops (4×2 of
                                         48², flying drops, head right); blood-drips (4×128×160, body stains). The rest from
                                         scripts/make_gfx.py: dust bonedust frost embers motes (10×192²), shock (8×192²), sparks (8×160²).
     mg-smithing-bg           2048×1152  painted smithy for the forging mini-game (smithgame.js): forge left, anvil centre, quench
                                         barrel right. WebP q80. Drawn fallback if missing.
     mg-smith-blade1 … 4      ~1170-1350 ×~125  blade stages (bar, rough, cooling, finished), transparent, tang left, tip right,
                                         trimmed, all cut from one sheet at the same scale (keep it). WebP q85.
     mg-smith-hammer, -tongs  785×278, 892×169  transparent tools, horizontal, head / jaws on the right. WebP q85.
     mg-fishing-bg            2048×1152  painted lake at dusk for the fishing mini-game (fishart.js), 16:9, WebP q82. Water wobble,
                                         glints, mist and weather are drawn over it; without it the ink lake stays.
     fish-<kind>              ~720 wide  painted fish, transparent, side view facing right, trimmed, WebP q86 (fishart.js SPR maps
       kinds: salmon trout perch pike goldcarp ghostfish     every game fish to one, some tinted; others keep the ink fish)
     fish-splash-<small|medium|big>  ~300-730  transparent splashes, pivot bottom centre (the water line); fish-ripple-1/2/3
                                         flat 4:1 rings, pivot centre. fishart.js plays them on the float (nibble, bite, catch).
     tool-fishing-rod         1400×71    painted rod, horizontal, tip on the right, trimmed; drawn in slices so it bends
     lock-<face>              720×720    painted lock faces for the lockpicking game (lockgame.js), transparent, keyhole centre
                                         at (0.5, 0.40): iron steel nordic dwemer noble. GPT art, trimmed, 1.5x Lanczos, WebP q86.
     tool-lockpick            933×80     the pick, horizontal, hook tip on the right; tool-tension-wrench 705×116, bend on the right.
                                         Missing files: lockgame.js draws the lock and tools in code.
     mg-lockpick-<chest|door>-bg 2048×1152  painted plates behind the lock (lockgame.js): oak chest front with an empty iron plate
                                         centred at (0.5, 0.54); oak door with a round iron plate at (0.5, 0.5). WebP q80.
     mg-hunting-bg            2048×1152  painted misty clearing for the hunting mini-game (huntart.js), layered for parallax. WebP q84.
     animal-<slug>            ~500-720   painted game animals for hunting (huntart.js): transparent, side view facing right,
                                         trimmed, WebP q88. slugs: deer elk fox hare (snow fox borrows the fox, bleached).
                                         Cut into body/head/ear/tail by huntart.js RIG; any other animal keeps the ink drawing.
     hunt-fg-branch-left/-right 745×773, 637x690  transparent overhanging branches, opaque on the corner they hang from
                                         (top-left / top-right); hunt-fg-grass 1536×556, grass along the bottom edge, stretched
                                         to the screen width. Drawn in front of the animals by huntart.js with a slow sway. WebP q80.
     longhouse-banner         2400×640   painted longhouse at dusk, the banner on top of the Company screen (longhouse.js), WebP q80
     longhouse-plate          2048×1152  the longhouse close up (Rooms tab). longhouse.js draws light overlays over it for every
                                         built room (window light, forge glow, trophies, banners, a stable lantern), placed in a
                                         1024×576 frame: keep the hall where it is if it's repainted. longhouse-plate-wide: spare,
                                         a calmer view of the same hall (not used yet).
     harvest-<kind>           256×256    painted plants for the harvest mini-game (harvestgame.js) and the map's plant markers,
                                         transparent, bottom-aligned, WebP q82: flower root fungus nirn berry egg. The
                                         mini-game knows where the berries and the egg sit in these pictures (BERRIES, EGG).
     lhgrow-<room>-<1|2|3>    ~250-580   painted room patches over longhouse-plate (longhouse.js GROW): transparent, cut from
                                         ChatGPT paint-overs of the plate at its own 2048 px scale, one fixed box per room
                                         (forge trophy plan library stables) so none overlap; only the highest level shows. WebP q80.
     art-<prince>             256×256    painted Daedric artifact icons (bargains.js), transparent, WebP q85:
                                         dagon azura nocturnal hircine boethiah meridia. The line glyph stays as the fallback.
     expedition-table         1920×1080  the Expedition Table backdrop (expedition.js), shown darkened behind the offers, WebP q80
     exp-<id>                 1280×480   8:3 offer thumbnails (expedition.js TPL): courier wolves relic caravan outlaw beast. No text.
     heist-<house>            2048×1152  painted night scene of each heist house (heistscene.js), lit window as the focus, calm
                                         dark yard in the bottom third for the choices. WebP q80. houses: battleborn
                                         shattershield erikur silverblood blackbriar (the ids in heists.js HOUSES)
     ui-panel                 1024×1024  tileable dark panel texture
     ui-parchment             1024×1024  tileable parchment texture
     ui-compass               1254×1254  transparent compass rose
     ui-compass-ring          1024×1024  the compass ring alone (stays still)
     ui-compass-star          1024×1024  the compass star alone (the part that moves)
     ui-frame-panel           480×480    9-slice panel frame: bronze knotwork corners (160 px each), plain rails, clear middle
     ui-frame-btn             450×450    9-slice button frame: squarer knotwork corners (150 px each)
     ui-divider               1266×158   knotwork divider under headings (star centrepiece, tapering lines)
     ui-knob-ring             128×128    slider knob, still part: the compass ring
     ui-knob-star             128×128    slider knob, spinning part: the compass star (same centre and scale as the ring)
     ui-compass3d             2240×2240  7x7 Blender renders of ui-compass tilted ±26° (scripts/compass3d.py)
     ui-nightsky              1080×1920  night sky for the skills (constellation) page
     ui-frame                 1024×1024  transparent 9-slice frame, 96px corners
     icon-<item-id>           256×256    optional painted item icons, transparent PNG, item id with - instead of _
       (e.g. icon-steel-sword, icon-iron-armor). Any missing icon keeps the drawn one. Worth painting first:
       armour sets (helmet/armor/gauntlets/boots/shield) hide leather iron steel chainmail elven dwarven ancient-nord
       stalhrim chitin bonemold forsworn guild nightingale shrouded; weapons iron/steel/elven/dwarven/ancient-nord/
       stalhrim/skyforge-steel swords, war axes, greatswords, battleaxes, daggers, maces, bows, crossbows, staffs.
       Painted so far: the heist loot and tools icon-hs-signet -compass -goblet -torc -brooch -papers -draught (WebP q85).

   API: ASSETS.img(key) → a loaded HTMLImageElement or null (asks for the file the first time).
        ASSETS.state(key) → "ok" | "loading" | "none" (asks for the file the first time).
        ASSETS.url(key) → its URL or "" · ASSETS.stateOf(key) → "loading" / "ok" / "none" · ASSETS.placeKey(name) · ASSETS.biomeKey(name) · ASSETS.foeKey(name, kind, arch)
        ASSETS.cover(g, img, w, h) draws an image to fill w×h. ASSETS.on(fn) runs fn when any picture arrives.
   Under browser automation nothing is fetched unless the URL has ?assets (keeps tests quiet).
   Quality (artfit.js, tests/art_quality_ui.py): pictures are cropped, never squashed, and never shown bigger than the
   file. A box bigger than the file shows the file at its own size; art_quality_ui.py lists those files with the size
   they need. A bigger copy can sit next to a file as <name>@2x.webp: add the name to HI below.
   Files still too small for big screens (with the size they need) are listed in art_gpt/REGEN_LIST.md. */
const ASSETS = (() => {
  const EXT = ["webp", "png", "jpg"];
  /* [artfit] pictures that also come as a bigger <name>@2x.webp (twice the size above): PCs and sharp screens load it.
     Add a name here when its @2x file is dropped in the game folder. */
  const HI = new Set([]);
  /* Pictures the game only guesses at: a painted icon for any item (icon-<item-id>) and the close-zoom map. Asking for
     every one of those made hundreds of failed downloads (3 tries each), so only the files listed here are fetched.
     When you drop in a new icon-*.webp (or map-world-2x.webp), add its name here; tests/test_qacore.js checks the list. */
  const PAINTED = new Set(["icon-hs-brooch", "icon-hs-compass", "icon-hs-draught", "icon-hs-goblet", "icon-hs-papers", "icon-hs-signet", "icon-hs-torc",
    "icon-ing-blue-flower", "icon-ing-fire-salts", "icon-ing-garlic", "icon-ing-lavender", "icon-ing-salt", "icon-ing-wheat",
    "icon-mat-dwarven", "icon-mat-firewood", "icon-mat-iron", "icon-mat-leather", "icon-mat-moonstone", "icon-mat-steel"]);
  /* [npcportraits] painted NPC portraits that are in the game folder (npcart.js only asks for these; the rest of
     NPCART.PLAN keeps the drawing). Add a name here when its file lands; tests/test_npcart.js checks each file exists. */
  const NPC = new Set([]);
  const guessed = (key) => /^(icon|tv)-/.test(key) || key === "map-world-2x";   // tv-*: travel-view layers (fpworld.js), fetched only once listed in PAINTED
  const wantHi = () => { try { return innerWidth >= 1100 || (devicePixelRatio || 1) > 1.5; } catch { return false; } };
  const state = new Map();   // key -> { st: "loading"|"ok"|"none", img, url }
  const subs = [];
  let auto = true;
  try { auto = !(navigator.webdriver && !/[?&]assets\b/.test(location.search)); } catch { /* ignore */ }
  try { if (/[?&]noassets\b/.test(location.search)) auto = false; } catch { /* ignore */ }
  let missing = {};
  try { missing = JSON.parse(sessionStorage.getItem("rotn_assets_missing") || "{}"); } catch { /* ignore */ }

  let pending = 0, flushT = 0, fullClear = false;
  function arrived() {
    clearTimeout(flushT);
    flushT = setTimeout(() => {   // one refresh for a burst of pictures
      /* [perfpass] only the pictures drawn while a file was still loading are made again (ART.url marks them); before,
         every arrival threw away every cached picture, so each re-render re-encoded the town painting (~1 s on a slow phone) */
      try { const all = fullClear; fullClear = false; ART.clear?.(all ? undefined : { waiting: true }); } catch { /* ignore */ }
      applyCss();
      for (const f of subs) { try { f(); } catch (e) { console.warn("asset hook", e); } }
      try { window.__ui?.refresh?.(); } catch { /* ignore */ }
    }, 120);
  }
  /* [perfpass] waits: how many times a picture was asked for while it was still on its way. ART.url compares it before
     and after a drawing, so a picture drawn with a stand-in is redrawn when the file lands, and the rest are kept. */
  let waits = 0;
  function load(key) {
    const had = state.get(key); if (had) { if (had.st === "loading") waits++; return had; }
    return fetchRec(key);
  }
  function fetchRec(key) {
    const rec = { st: "none", img: null, url: "" };
    state.set(key, rec);
    if (!auto || missing[key] || typeof Image === "undefined") return rec;   // no pictures outside a browser (node tests)
    if (guessed(key) && !PAINTED.has(key)) return rec;   // not painted yet: keep the drawn one, don't ask the server
    rec.st = "loading"; pending++;
    const hi = HI.has(key) && wantHi();
    const tryExt = (i) => {
      if (hi && i === -1) {   // a bigger copy for PCs and sharp screens: <name>@2x.webp (listed in HI)
        const im = new Image(), u = `${key}@2x.webp`;
        im.decoding = "async";
        im.onload = () => { rec.st = "ok"; rec.img = im; rec.url = u; pending--; arrived(); };
        im.onerror = () => tryExt(0);
        im.src = u; return;
      }
      if (i >= EXT.length) {
        rec.st = "none"; pending--;
        missing[key] = 1; try { sessionStorage.setItem("rotn_assets_missing", JSON.stringify(missing)); } catch { /* ignore */ }
        return;
      }
      const im = new Image(), u = `${key}.${EXT[i]}`;
      im.decoding = "async";
      im.onload = () => { rec.st = "ok"; rec.img = im; rec.url = u; pending--; arrived(); };
      im.onerror = () => tryExt(i + 1);
      im.src = u;
    };
    tryExt(hi ? -1 : 0);
    waits++;
    return rec;
  }
  const img = (key) => { if (!key) return null; const r = load(key); return r.st === "ok" ? r.img : null; };
  const url = (key) => { const r = load(key); return r.st === "ok" ? r.url : ""; };
  const stateOf = (key) => (key ? load(key).st : "none");
  /* tests and the coordinator can hand pictures in directly */
  function provide(key, src) {
    const rec = { st: "loading", img: null, url: "" }; state.set(key, rec);
    const im = new Image(); im.onload = () => { rec.st = "ok"; rec.img = im; rec.url = src; fullClear = true; arrived(); }; im.onerror = () => { rec.st = "none"; }; im.src = src;
  }
  const on = (f) => { subs.push(f); };
  const enable = (v = true) => { auto = v; fullClear = true; if (v) { for (const [k, r] of state) if (r.st === "none" && !missing[k]) state.delete(k); } };

  // ---- names
  const slug = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
  const PLACES = ["whiterun", "solitude", "windhelm", "riften", "markarth", "falkreath", "morthal", "dawnstar", "winterhold", "riverwood", "ravenrock"];
  function placeKey(name) { const s = slug(name); return PLACES.includes(s) ? "place-" + s : null; }
  /* the biome picture for any place, from its kind, theme, hold and ground */
  function biomeKey(name) {
    const P = (typeof WORLD !== "undefined" && WORLD.places[name]) || null; if (!P) return null;
    let theme = ""; try { theme = (typeof DUNGEONS !== "undefined" && DUNGEONS.info(name)?.theme) || (WORLD.placeThemes?.[name] || [])[0] || ""; } catch { /* ignore */ }
    const n = String(name).toLowerCase(), kind = (P[2] || "") + "";
    if (/^(cave|mine|lair|vampire)$/.test(theme)) return /falmer/.test(n) ? "biome-falmercave" : "biome-cave";
    if (/^(barrow|temple)$/.test(theme)) return "biome-nordruin";
    if (/^dwemer$/.test(theme)) return "biome-dwemerruin";
    const all = (n + " " + kind + " " + theme).toLowerCase();
    if (/falmer|blackreach|chaurus/.test(all)) return "biome-falmercave";
    if (/dwemer|dwarven|nchuand|mzulft|raldbthar|alftand|arkngthamz|kagrenzel|irkngthamz|bthardamz|mzinchaleft|dwem/.test(all)) return "biome-dwemerruin";
    if (/barrow|draugr|ruin|tomb|crypt|hall of|nordic|labyrinthian|dragonsreach|saarthal|volunruud|ustengrav/.test(all)) return "biome-nordruin";
    if (/cave|grotto|mine|den|cavern|hole|lair|pit/.test(all)) return "biome-cave";
    let x = 0.5, y = 0.5; try { x = P[0]; y = P[1]; } catch { /* ignore */ }
    if (typeof WORLD !== "undefined" && WORLD.isSol?.([x, y])) return "biome-ashlands";
    if (typeof NCART !== "undefined") { const b = NCART.biome([x, y]); if (b) return b; }   // [nc-regions] the new campaign's regions
    let ground = "";
    try { const T = WORLD.isSol?.([x, y]) ? null : (typeof Terrain !== "undefined" ? Terrain : null); if (T) ground = (T.NAMES[T.typeAtPos([x, y])] || "").toLowerCase(); } catch { /* ignore */ }
    if (/forest/.test(ground) && !/pine/.test(ground)) ground = "";
    if (/marsh|swamp/.test(ground)) return "biome-marsh";
    if (/hot|spring/.test(ground)) return "biome-hotsprings";
    if (/snow|glacier|ice/.test(ground)) return "biome-snowfield";
    if (/mountain|peak/.test(ground)) return "biome-mountain";
    if (/pine/.test(ground)) return "biome-pineforest";
    if (/coast|shore|sea|beach/.test(ground) || /coast|lighthouse|wreck|cove|shore/.test(n)) return "biome-coast";
    let hold = ""; try { hold = (typeof WORLD !== "undefined" && WORLD.holdAt ? WORLD.holdAt([x, y]) : "") + ""; } catch { /* ignore */ }
    hold = hold.toLowerCase();
    if (/reach/.test(hold)) return "biome-reach";
    if (/rift/.test(hold)) return "biome-rift";
    if (/hjaalmarch/.test(hold)) return "biome-marsh";
    if (/eastmarch/.test(hold)) return "biome-hotsprings";
    if (/winterhold|pale/.test(hold)) return "biome-snowfield";
    if (/falkreath|haafingar/.test(hold)) return "biome-pineforest";
    return "biome-tundra";
  }
  /* closest foe picture for a foe's name (preferred) or its drawing kind */
  const FOE_ALIAS = {};   // lower-case foe name → picture slug
  const FOE_RULES = [
    [/bandit (chief|boss|leader)|chief|marauder|highwayman/, "banditchief"], [/death ?lord|draugr (scourge|deathlord)|dragon priest/, "deathlord"],
    [/draugr|restless|skeleton|wight/, "draugr"], [/ice wraith|wraith/, "icewraith"], [/frost troll/, "frosttroll"], [/troll/, "troll"],
    [/sabre|saber|cat/, "sabrecat"], [/bear/, "bear"], [/wolf|hound|dog|werewolf/, "wolf"], [/mammoth/, "mammoth"], [/giant/, "giant"],
    [/dwarven spider|spider worker|sphere/, "dwarvenspider"], [/centurion/, "centurion"], [/frostbite|spider/, "spider"], [/skeever|rat/, "skeever"],
    [/chaurus/, "chaurus"], [/falmer/, "falmer"], [/spriggan/, "spriggan"], [/hagraven/, "hagraven"], [/vampire|thrall/, "vampire"],
    [/necromancer|conjurer|lich|mage|warlock|witch|cultist|sorcer/, "necromancer"], [/thalmor|justiciar/, "thalmor"], [/dragon|odahviing|alduin|miraak/, "dragon"],
    [/flame atronach/, "flameatronach"], [/frost atronach/, "frostatronach"], [/storm atronach/, "stormatronach"], [/dremora/, "dremora"],
    [/mudcrab|crab/, "mudcrab"], [/horker/, "horker"], [/riekling/, "riekling"], [/ash spawn|ash hopper/, "ashspawn"], [/bandit|forsworn|outlaw|thug|brigand|mercenar|assassin|guard/, "bandit"],
  ];
  const KIND = { bandit: "bandit", forsworn: "bandit", draugr: "draugr", skeleton: "draugr", vampire: "vampire", mage: "necromancer", hagraven: "hagraven", falmer: "falmer",
    lich: "deathlord", troll: "troll", giant: "giant", wolf: "wolf", bear: "bear", cat: "sabrecat", spider: "spider", skeever: "skeever", dragon: "dragon", mammoth: "mammoth",
    centurion: "centurion", sphere: "dwarvenspider", dspider: "dwarvenspider", crab: "mudcrab", wisp: "icewraith", atronach: "flameatronach", flame_atronach: "flameatronach",
    frost_atronach: "frostatronach", storm_atronach: "stormatronach", dremora: "dremora", beast: "bear" };
  /* [movepreview] foes painted for their role (foegroups.js archetypes): an archer holds a bow, a mage a staff and a
     spell. Only the pictures listed here are asked for; any other role keeps the foe's own picture. */
  const FOE_ROLES = new Set(["foe-bandit-archer", "foe-bandit-mage", "foe-forsworn-archer", "foe-draugr-archer"]);
  function foeKey(name, kind, arch) {
    const n = String(name || "").toLowerCase();
    let k = FOE_ALIAS[n] ? "foe-" + FOE_ALIAS[n] : null;   // [nc-foes] a new foe borrows a picture until its own is painted (nc_hollow.js)
    if (!k) for (const [re, s] of FOE_RULES) if (re.test(n)) { k = "foe-" + s; break; }
    if (!k) k = KIND[kind] ? "foe-" + KIND[kind] : null;
    const role = String(arch || "").toLowerCase();
    if (k && /^(archer|mage)$/.test(role)) {
      const tribe = /forsworn/.test(n) || kind === "forsworn" ? "foe-forsworn" : k;   // the Forsworn share the bandit picture, but have their own archer
      for (const c of [tribe + "-" + role, k + "-" + role]) if (FOE_ROLES.has(c)) return c;
    }
    return k;
  }

  // ---- drawing helpers
  function cover(g, im, w, h, fx = 0.5, fy = 0.5) {
    const r = Math.max(w / im.naturalWidth, h / im.naturalHeight), dw = im.naturalWidth * r, dh = im.naturalHeight * r;
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
    g.drawImage(im, (w - dw) * fx, (h - dh) * fy, dw, dh);
    if (typeof ART !== "undefined" && ART.noteSrc) ART.noteSrc(1 / r);   // the file's pixels per drawing unit: ART.url draws it no blurrier
  }
  /* UI textures go to CSS variables so the stylesheet picks them up */
  const CSS_KEYS = { "ui-panel": "--asset-panel", "ui-parchment": "--asset-parchment", "ui-compass": "--asset-compass", "ui-compass3d": "--asset-compass3d", "ui-compass-ring": "--asset-compass-ring", "ui-compass-star": "--asset-compass-star", "ui-frame-panel": "--asset-frame-panel", "ui-frame-btn": "--asset-frame-btn", "ui-divider": "--asset-divider", "ui-knob-ring": "--asset-knob-ring", "ui-knob-star": "--asset-knob-star", "ui-nightsky": "--asset-nightsky", "ui-frame": "--asset-frame", title: "--asset-title" };
  function applyCss() {
    try {
      const root = document.documentElement;
      for (const [k, v] of Object.entries(CSS_KEYS)) {
        const r = state.get(k);
        if (r && r.st === "ok") { root.style.setProperty(v, `url("${r.url}")`); root.classList.add("has-" + k); }
      }
    } catch { /* ignore */ }
  }
  function warmUi() { for (const k of Object.keys(CSS_KEYS)) load(k); }
  try { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", warmUi); else setTimeout(warmUi, 0); } catch { /* ignore */ }

  const loading = (i) => img(`bg-loading-${1 + (Math.abs(i | 0) % 4)}`);
  const status = () => [...state].map(([k, r]) => [k, r.st]);
  return { FOE_ALIAS, HI, PAINTED, FOE_ROLES, NPC, img, url, state: stateOf, stateOf, provide, on, enable, placeKey, biomeKey, foeKey, cover, loading, status, slug, CSS_KEYS, get pending() { return pending; }, get waits() { return waits; } };
})();
