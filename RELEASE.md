# Releasing the new campaign — runbook

The new campaign (CAMPAIGN2.md) is finished but hidden. This is how it gets switched on for everyone, and how to undo it.

**Rule: nothing below happens until Remigiusz has said yes to the release date AND, separately, yes to the wipe.**
He chose "wipe old characters" in the survey (v2-91), but it can't be taken back for players who don't restore, so he is asked again first.

## What exists already

| Piece | Where | Default |
|---|---|---|
| Campaign switch | `game/campaign2.js` — `CAMPAIGN2.on(S)`: `?nc2=1`, localStorage `rotn_nc2=1`, `S.dev.nc2`, `NC2_FORCE` (tests) | **off** |
| Release step (backup + fresh start) | `game/ncrelease.js` — reads `/api/version` → `ncRelease`, or `window.ROTN_RELEASE` | **off** (`wipe: false`) |
| Server flag | `server/src/app.js` — env `NC_RELEASE` (`nc2-r1:wipe` = wipe, `nc2-r1` = announce only, unset = off) | **unset** |

What the release step does on a phone when it's on (every path is tested in `tests/test_ncwipe.js` + `tests/test_ncrelease.js`):
- A character made before the release is **backed up first** (release backups list + the 3 automatic backups). If the backup doesn't stick, **nothing is wiped**.
- Then the slot is cleared, the phone gets a **new character id**, and its account link is cleared. The fresh hero is uploaded as a **new** account character on its first save (signed-in players; offline it retries). **The old character stays on the account untouched.**
- An old character pulled from the account later (Play, "use the account's copy") is **not loaded**: it goes to Settings → Restore → "before the new campaign", and stays on the account.
- Restoring any backup on purpose marks it **kept**: the wipe never takes it again (players who want their old hero can have it).
- Old Firestore "shared" mode: the server save is copied to `data/users/<uid>/prerelease` before deleting, and nothing is deleted if the copy fails.
- Two devices: each phone backs up and starts fresh on its own first start after it updates; the account keeps every old character. Offline phones act on the last flag they saw (`rotn_ncrelease` in localStorage) and pick up the change at the next start online.
- Parties: phones on an older build can't party with updated ones (`samever.js`), so old characters never meet the new campaign in a party; a player who restored (kept) an old hero can party normally.
- PC app and phone run the same code.

## Release steps (in order)

1. **Ask Remigiusz** (survey, multi-select): release date ✔, wipe ✔ (or "no wipe": skip step 4's `:wipe`).
2. **Campaign on by default.** In `game/campaign2.js`, make `global()` return `true` unless localStorage `rotn_nc2` is `"0"` (keep `?nc2=0` / `rotn_nc2=0` as an emergency off for one phone). PR, CI green, merge → new APK build.
3. **Patch note reveal.** Top of `game/patchnotes.js` (+ Polish in `game/i18n_patchnotes_pl.js`): the new campaign in plain words — no spoilers past Act I. Draft:
   - EN: "A new story begins. The north is forgetting — and someone sent you a letter with no sender. New regions, companions, factions, demon gates and 150+ new quests. Your old hero is safe in Settings → Restore."
   - PL: "Zaczyna się nowa historia. Północ zapomina — a ktoś wysłał ci list bez nadawcy. Nowe krainy, towarzysze, frakcje, demoniczne bramy i ponad 150 nowych zadań. Twoja dawna postać jest bezpieczna w Ustawienia → Przywróć."
   Merge with step 2 so they ship together.
4. **Server flag.** On Railway (service `skyrim-roads`), set env `NC_RELEASE=nc2-r1:wipe` and redeploy. Check: `curl https://skyrim-roads-production.up.railway.app/api/version` shows `"ncRelease":{"id":"nc2-r1","wipe":true}`.
5. **Watch the first hour**: bug reports (bug button), #255, server logs. Phones apply it at their next start after updating.

## Undo

- **One player wants their old hero:** Settings → Restore → the entry marked "before the new campaign" (or Account → Play it). It's kept from then on.
- **Stop wiping (keep the campaign):** set `NC_RELEASE=nc2-r1` (no `:wipe`) or remove it, redeploy. Phones that already started fresh stay fresh; nobody else is wiped.
- **Campaign off again:** revert step 2's PR (new build), set `NC_RELEASE` unset. Characters made in the new campaign keep their saves; old heroes can be restored as above.
- **Never** delete account characters or the `prerelease` archive on the server.

## Checklist

- [ ] Remigiusz said yes to the date
- [ ] Remigiusz said yes to the wipe (or chose no wipe)
- [ ] `node tests/test_ncwipe.js`, `test_ncrelease.js`, `test_ncstory_full.js`, `test_server.js` green on main
- [ ] `tests/nc_final_ui.py` passes on phone (en + pl)
- [ ] Step 2 + 3 merged, APK built
- [ ] `NC_RELEASE` set, `/api/version` checked
- [ ] Post `DONE: new campaign released` on #255 (tell Kacper's Claude: art placeholders list = `node tests/test_arttodo.js`)
