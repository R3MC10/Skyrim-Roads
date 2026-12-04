/* The Hero screen's top, redesigned [OURS] [herotab]: your painted hero standing in a moody scene of where you are
   (the place's own painting, darkened, with drifting embers and a vignette), a compact stats card beside it (level
   and its progress, health / magicka / stamina, armour, damage, gold, carry weight) and below a hub of big tiles:
   Skills (the star sky), Items, Magic and Perks as the four big ones, Stats and Follower smaller. Each tile says what
   waits there (perk points to spend, carry weight, spells known...). Tiles only open the game's own screens
   (data-act="tabgo"); a screen that isn't unlocked yet (unlocks.js / FEATLOCK) has no tile.
   Words like "Magicka" go through the game's own naming (I18N for Polish, WORLDNAMES for the renamed lore words). */
const HEROHUB = (() => {
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pl = () => { try { return typeof I18N !== "undefined" && I18N.lang && I18N.lang() === "pl"; } catch { return false; } };
  const L = (en, p) => (pl() ? p : en);
  /* a game word as the game shows it now: Polish if you play in Polish, then the renamed lore word (esnames) */
  function word(en) {
    let t = en;
    try { if (pl() && typeof I18N !== "undefined" && I18N.tr) t = I18N.tr(en) || en; } catch { /* keep English */ }
    try { if (typeof WORLDNAMES !== "undefined" && WORLDNAMES.on && WORLDNAMES.on()) t = WORLDNAMES.rn(t); } catch { /* keep it */ }
    return t;
  }
  const opened = (S, id) => typeof MENUS === "undefined" || MENUS.opened(S, id);
  const pct = (v, n) => Math.round(Math.max(0, Math.min(1, n ? v / n : 0)) * 100);
  const ICO = {
    sky: '<path d="M5 18l4-6 5 3 5-9"/><circle cx="5" cy="18" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="14" cy="15" r="1.6"/><circle cx="19" cy="6" r="2"/>',
    items: '<path d="M6 8h12l-1 13H7z"/><path d="M9 8V6a3 3 0 016 0v2"/>',
    magic: '<path d="M12 3c2 3 5 5 5 9a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-8z"/>',
    perks: '<path d="M12 2.8l2.8 6.1 6.6.7-4.9 4.5 1.4 6.5L12 17.3l-5.9 3.3 1.4-6.5-4.9-4.5 6.6-.7z"/>',
    stats: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    follower: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19c.6-3.6 3-5.4 6-5.4s5.4 1.8 6 5.4"/><circle cx="17" cy="9" r="2.4"/><path d="M15.8 13.8c2.6.1 4.4 1.7 4.9 4.6"/>',
  };
  const ico = (k) => `<svg class="hh-i" viewBox="0 0 24 24" aria-hidden="true">${ICO[k] || ""}</svg>`;
  /* the tiles (pure: tested in node). [id (screen), label, sub line, badge, big] */
  function tiles(S) {
    const pts = typeof PERKS !== "undefined" ? PERKS.pointsLeft(S) : 0, out = [];
    const top = Object.keys(S.skills || {}).sort((a, b) => S.skills[b].lvl - S.skills[a].lvl)[0];
    const skillName = (k) => { try { return pl() && typeof I18N !== "undefined" ? (I18N.name ? I18N.name("skill", k, k) : I18N.tr(k)) || k : k; } catch { return k; } };
    out.push(["stars", L("Skills", "Umiejętności"), pts > 0 ? L(`The star sky · ${pts} to spend`, `Gwiezdne niebo · do wydania: ${pts}`) : top ? `${skillName(top)} ${S.skills[top].lvl}` : "", pts > 0 ? pts : 0, true]);
    let w = 0, cap = 0; try { w = Math.round(G.carried(S)); cap = Math.round(G.capacity(S)); } catch { /* no engine */ }
    out.push(["items", L("Items", "Przedmioty"), `${w}/${cap} · ${S.gold || 0} ${L("gold", "złota")}`, 0, true]);
    const sp = (S.spells || []).length;
    out.push(["magic", L("Magic", "Magia"), `${L(`${sp} spell${sp === 1 ? "" : "s"}`, `zaklęcia: ${sp}`)} · ${word("Magicka")} ${(() => { try { return G.maxMagicka(S); } catch { return "–"; } })()}`, 0, true]);
    if (opened(S, "perks")) out.push(["perks", L("Perks", "Atuty"), pts > 0 ? L(`${pts} point${pts === 1 ? "" : "s"} to spend`, `punkty do wydania: ${pts}`) : L("What you've learned", "Czego się nauczyłeś"), pts > 0 ? pts : 0, true]);
    out.push(["stats", L("Stats", "Statystyki"), L("Records, kills, crimes", "Rekordy, zabici, przestępstwa"), 0, false]);
    if (opened(S, "follower")) out.push(["follower", L("Follower", "Towarzysz"), S.follower ? L("Gear, orders, talk", "Ekwipunek, rozkazy, rozmowa") : L("No one with you", "Nikt ci nie towarzyszy"), 0, false]);
    return out;
  }
  function tilesHTML(S) {
    const t = tiles(S);
    const one = ([id, label, sub, badge, big]) => `<button class="hh-tile${big ? " big" : ""}" data-act="tabgo" data-id="${esc(id)}">${ico(id === "stars" ? "sky" : id)}<span class="hh-tl"><b>${esc(label)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</span>${badge ? `<i class="hh-badge num">${badge}</i>` : ""}</button>`;
    return `<div class="hh-hub" role="navigation" aria-label="${L("Hero", "Bohater")}"><div class="hh-big">${t.filter((x) => x[4]).map(one).join("")}</div><div class="hh-small">${t.filter((x) => !x[4]).map(one).join("")}</div></div>`;
  }
  /* the scene: the place's painting behind the painted hero */
  function scene(S, figure) {
    let bg = "";
    try { if (S.location && typeof PLACEART !== "undefined" && !S.trip) bg = PLACEART.scene(S.location, { indoor: !!S.dungeon }); } catch { bg = ""; }
    let em = ""; for (let i = 0; i < 9; i++) em += `<i style="left:${(8 + i * 10.5).toFixed(1)}%;animation-delay:${(i * 0.9 % 6).toFixed(1)}s;animation-duration:${(6 + (i * 7) % 5).toFixed(1)}s"></i>`;
    return `<div class="hh-scene${bg ? "" : " nobg"}"><div class="hh-bg" aria-hidden="true">${bg}</div><div class="hh-fog" aria-hidden="true"></div><div class="hh-em" aria-hidden="true">${em}</div><div class="hh-fig herobox">${figure}</div></div>`;
  }
  /* the compact stats card. ctx: { fp: {got, all}, race: {name, desc}, titles, armor, damage } */
  function stats(S, ctx = {}) {
    const need = (S.level + 3) * 25, xp = Math.max(0, Math.round(S.charXp || 0));
    let hp = 0, mh = 1, mm = 0, ms = 0, w = 0, cap = 0;
    try { hp = Math.round(G.curHealth(S)); mh = G.maxHealth(S); mm = G.maxMagicka(S); ms = G.maxStamina(S); w = Math.round(G.carried(S)); cap = Math.round(G.capacity(S)); } catch { /* no engine */ }
    const vit = (k, label, cur, max, cls) => `<div class="hh-v ${cls}"><span>${esc(label)}</span><b class="num">${cur === max ? max : `${cur}/${max}`}</b><i class="hh-vb"><i style="width:${pct(cur, max)}%"></i></i></div>`;
    return `<div class="hh-stats">
      <div class="hh-lvl"><span class="hh-ring" style="--p:${pct(xp, need)}"><b class="num">${S.level}</b></span><div><small>${L("Level", "Poziom")}</small><span class="num">${xp}/${need}</span></div></div>
      ${vit("h", word("Health"), hp, mh, "hp")}${vit("m", word("Magicka"), mm, mm, "mp")}${vit("s", word("Stamina"), ms, ms, "sp")}
      <div class="hh-chips">${ctx.armor != null ? `<span title="${L("Armor", "Pancerz")}">${L("Armor", "Pancerz")} <b class="num">${ctx.armor}</b></span>` : ""}${ctx.damage != null ? `<span>${L("Damage", "Obrażenia")} <b class="num">${ctx.damage}</b></span>` : ""}<span class="gold">${S.gold || 0} ${L("gold", "złota")}</span><span class="${w > cap ? "danger-high" : ""}">${L("Load", "Ciężar")} <b class="num">${w}/${cap}</b></span></div></div>`;
  }
  /* the whole card: ctx.figure (the hero's picture html), ctx.extra (anything ui.js adds under it: next level line, fight row...) */
  function card(S, ctx = {}) {
    const race = ctx.race || {};
    return `<div class="panel hh-card m2-hero"><div class="hh-top">${scene(S, ctx.figure || "")}<div class="hh-side">
      <h2 class="hh-name">${esc(S.name)}</h2>${(S.titles || []).length ? `<p class="sub hh-titles">${S.titles.map(esc).join(" · ")}</p>` : ""}
      <p class="sub hh-race"><bdi>${esc(race.name || "")}</bdi>${ctx.fp ? ` · ${L("Places", "Miejsca")} <b>${ctx.fp.got}</b>/${ctx.fp.all}` : ""}${S.horse ? ` · ${esc(S.horse.name)}` : ""}</p>
      ${stats(S, ctx)}</div></div>${tilesHTML(S)}${ctx.extra ? `<div class="hh-extra">${ctx.extra}</div>` : ""}</div>`;
  }
  return { word, tiles, tilesHTML, scene, stats, card };
})();
