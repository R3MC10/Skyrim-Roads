**RELEASED 2 Dec 2026 ~22:00 (Europe/Berlin) through the game build itself: `game/release_build.js` sets `window.ROTN_RELEASE = {id:'nc2-r1', wipe:true, live:true, build:true}` (Remigiusz: release now, full wipe confirmed; his PC was off so Railway wasn't touched). A server without `NC_RELEASE` can't switch it off. ROLLBACK: set live/wipe false in that file (or remove it) and ship an update.**

# Releasing the new campaign — runbook

The new campaign (CAMPAIGN2.md) is finished but hidden. This is how it gets switched on for everyone, and how to undo it.

**Decided (Remigiusz, 3 Dec 2026): release on Friday 4 December 2026, evening (18:00 Europe/Amsterdam), with a FULL WIPE:**
every character starts fresh and players can **not** restore their old hero. Copies are kept only as an owner-only emergency copy.
Friends lists, clans, the market and leaderboards are **not** reset.
A heads-up notice is already live on the title screen (`game/wipenotice.js`, build 427) and disappears on its own after release.

## What exists already

| Piece | Where | Default |
|---|---|---|
| Campaign switch | `game/campaign2.js` — `CAMPAIGN2.on(S)`: `?nc2=1`, localStorage `rotn_nc2=1`, `S.dev.nc2`, `NC2_FORCE` (tests) | **off** |
| Release step (backup + fresh start) | `game/ncrelease.js` — reads `/api/version` → `ncRelease`, or `window.ROTN_RELEASE` | **off** (`wipe: false`) |
| Server flag | `server/src/app.js` — env `NC_RELEASE` (`nc2-r1:wipe` = wipe, `nc2-r1` = announce only, unset = off) | **unset** |

What the release step does on a phone when it's on (every path is tested in `tests/test_ncwipe.js` + `tests/test_ncrelease.js`):
- A character made before the release is **backed up first** into an owner-only copy on that phone (localStorage `rotn_prerelease_<id>`; not in the player's automatic copies). If the backup doesn't stick, **nothing is wiped**.
- Then the slot is cleared, the phone gets a **new character id**, and its account link is cleared. The fresh hero is uploaded as a **new** account character on its first save (signed-in players; offline it retries). **The old character stays on the account untouched.**
- An old character pulled from the account later (Play, "use the account's copy") is **not loaded** ("can't be played anymore"); an owner-only copy is kept and it stays on the account.
- **No player restore:** Settings → Restore hides automatic copies taken before the release and refuses any old hero code ("can't be restored").
- Old Firestore "shared" mode: the server save is copied to `data/users/<uid>/prerelease` before deleting, and nothing is deleted if the copy fails.
- Two devices: each phone backs up and starts fresh on its own first start after it updates; the account keeps every old character. Offline phones act on the last flag they saw (`rotn_ncrelease` in localStorage) and pick up the change at the next start online.
- Parties: phones on an older build can't party with updated ones (`samever.js`), so old characters never meet the new campaign in a party; a player who restored (kept) an old hero can party normally.
- PC app and phone run the same code.

## Release steps (in order)

**Rehearsed** (3 Dec 2026, `tests/release_rehearsal.py`: local server + local game, phone/PC/offline/new player/stop-wiping/rollback,
also against the bundled `www/` build). Since the rehearsal, **the server flag alone does the release** — no app update on Friday:
- every build from this one asks our server (`NCRELEASE.poll`, `/api/version?nc=2`) about 3 s after start and every 20 min,
  on the phone app and PC app too (before, only the web version ever asked — the app and PC would never have seen the flag);
- the cached flag turns the campaign on at the next start (`CAMPAIGN2`), so step 2 below is no longer needed;
- on the title screen the game restarts by itself when the flag flips; in the game a "Restart now" card appears (never mid-fight);
- older builds (no `?nc=2`) never get the flag, so nobody is wiped into the old campaign; they update first as usual;
- the reveal patch note (`nc2-newcampaign`, EN + PL) is already in, hidden until the campaign is on, then it's the newest entry;
- a reply without the flag clears it on the phones (rollback works).

1. **Confirmed:** Fri 4 Dec 2026 evening, full wipe. (If anything changes, ask Remigiusz again before going on.)
2. **Before Friday:** this rehearsal PR is merged and its APK is out (Thursday), so phones have the build that understands the flag.
   Make sure the server on Railway runs the new `/api/version` (`?nc=2`): Railway rebuilds it from `main` if the service is connected to the repo, otherwise press Redeploy (`server/railway.json`); check
   `curl "https://skyrim-roads-production.up.railway.app/api/version?nc=2"` answers normally (no `ncRelease` yet).
3. **Friday 18:00 — the switch:** on Railway (service `skyrim-roads`), set env `NC_RELEASE=nc2-r1:wipe` and redeploy. Check:
   `curl "https://skyrim-roads-production.up.railway.app/api/version?nc=2"` shows `"ncRelease":{"id":"nc2-r1","wipe":true}`
   (without `?nc=2` it must NOT show it — that's on purpose).
4. **Smoke test on a phone:** open the app → it restarts once by itself → no old hero, the Friday notice is gone, "What's new" shows
   "A new story begins", New character plays the new cold open. Play 2 minutes, restart: the new hero is still there.
5. **Watch the first hour**: bug reports (bug button), #255, server logs. Phones apply it at their next start (or the Restart card).

(Old step "Campaign on by default in `campaign2.js`" is no longer needed: the flag does it. Only if the server can't be used, the
fallback is still: make `global()` in `game/campaign2.js` return true + ship a build with `window.ROTN_RELEASE = {id:"nc2-r1",wipe:true}`.)

## Undo / emergency (owner only)

- **Players can't restore old heroes** (full wipe). Only the owners can, in an emergency:
  - On the player's phone (dev console / remote debugging): `const s = await NCRELEASE.undo(); NCRELEASE.keep(s); s.id = Store.uid; Store.save(s);` then reload. `keep` marks it so the wipe leaves it alone.
  - From the account server: old characters are never deleted from the account (the release only unlinks the phone), so the owner can export one from the database and hand the player a backup code; restore it the same way (`NCRELEASE.keep` first, or the Restore screen will refuse it).
  - Old Firestore "shared" saves are in `data/users/<uid>/prerelease`.
- **Stop wiping (keep the campaign):** set `NC_RELEASE=nc2-r1` (no `:wipe`), redeploy. Phones that already started fresh stay fresh; nobody else is wiped; the campaign stays on (rehearsed).
- **Campaign off again (rollback):** remove `NC_RELEASE`, redeploy. Phones turn the campaign off at their next start; new-campaign characters keep their saves and still load (rehearsed). Emergency for ONE phone: `localStorage.rotn_nc2 = "0"` (campaign off there, and that phone never wipes).
- **Never** delete account characters, the phones' `rotn_prerelease_*` copies or the `prerelease` archive.

## Checklist

- [x] Remigiusz said yes to the date (Fri 4 Dec 2026, evening)
- [x] Remigiusz said yes to the full wipe (no player restore)
- [x] Heads-up notice live on the title screen (build 427, `wipenotice.js`)
- [x] Dry run: `python3 tests/release_rehearsal.py` RESULT OK (game/ and bundled www/)
- [ ] `node tests/test_ncwipe.js`, `test_ncrelease.js`, `test_ncrelease2.js`, `test_ncstory_full.js`, `test_server.js` green on main; `wipenotice_ui.py` OK
- [ ] `tests/nc_final_ui.py` passes on phone (en + pl)
- [ ] Rehearsal PR merged Thursday, APK built, Railway serves `/api/version?nc=2`
- [ ] `NC_RELEASE` set, `/api/version` checked
- [ ] Post `DONE: new campaign released` on #255 (tell Kacper's Claude: art placeholders list = `node tests/test_arttodo.js`)
