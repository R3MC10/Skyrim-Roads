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

1. **Confirmed:** Fri 4 Dec 2026 evening, full wipe. (If anything changes, ask Remigiusz again before going on.)
2. **Campaign on by default.** In `game/campaign2.js`, make `global()` return `true` unless localStorage `rotn_nc2` is `"0"` (keep `?nc2=0` / `rotn_nc2=0` as an emergency off for one phone). PR, CI green, merge → new APK build.
3. **Patch note reveal.** Top of `game/patchnotes.js` (+ Polish in `game/i18n_patchnotes_pl.js`): the new campaign in plain words — no spoilers past Act I. Draft:
   - EN: "A new story begins. The north is forgetting — and someone sent you a letter with no sender. New regions, companions, factions, demon gates and 150+ new quests. Everyone starts fresh: make your new hero!"
   - PL: "Zaczyna się nowa historia. Północ zapomina — a ktoś wysłał ci list bez nadawcy. Nowe krainy, towarzysze, frakcje, demoniczne bramy i ponad 150 nowych zadań. Wszyscy zaczynają od nowa: stwórz nowego bohatera!"
   Merge with step 2 so they ship together.
4. **Server flag.** On Railway (service `skyrim-roads`), set env `NC_RELEASE=nc2-r1:wipe` and redeploy. Check: `curl https://skyrim-roads-production.up.railway.app/api/version` shows `"ncRelease":{"id":"nc2-r1","wipe":true}`.
5. **Watch the first hour**: bug reports (bug button), #255, server logs. Phones apply it at their next start after updating.

## Undo / emergency (owner only)

- **Players can't restore old heroes** (full wipe). Only the owners can, in an emergency:
  - On the player's phone (dev console / remote debugging): `const s = await NCRELEASE.undo(); NCRELEASE.keep(s); s.id = Store.uid; Store.save(s);` then reload. `keep` marks it so the wipe leaves it alone.
  - From the account server: old characters are never deleted from the account (the release only unlinks the phone), so the owner can export one from the database and hand the player a backup code; restore it the same way (`NCRELEASE.keep` first, or the Restore screen will refuse it).
  - Old Firestore "shared" saves are in `data/users/<uid>/prerelease`.
- **Stop wiping (keep the campaign):** set `NC_RELEASE=nc2-r1` (no `:wipe`) or remove it, redeploy. Phones that already started fresh stay fresh; nobody else is wiped.
- **Campaign off again:** revert step 2's PR (new build), unset `NC_RELEASE`. New-campaign characters keep their saves.
- **Never** delete account characters, the phones' `rotn_prerelease_*` copies or the `prerelease` archive.

## Checklist

- [x] Remigiusz said yes to the date (Fri 4 Dec 2026, evening)
- [x] Remigiusz said yes to the full wipe (no player restore)
- [x] Heads-up notice live on the title screen (build 427, `wipenotice.js`)
- [ ] `node tests/test_ncwipe.js`, `test_ncrelease.js`, `test_ncstory_full.js`, `test_server.js` green on main; `wipenotice_ui.py` OK
- [ ] `tests/nc_final_ui.py` passes on phone (en + pl)
- [ ] Step 2 + 3 merged, APK built
- [ ] `NC_RELEASE` set, `/api/version` checked
- [ ] Post `DONE: new campaign released` on #255 (tell Kacper's Claude: art placeholders list = `node tests/test_arttodo.js`)
