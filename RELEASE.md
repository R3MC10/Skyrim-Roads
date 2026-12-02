# The new campaign — release record and runbook

## Status: RELEASED (2 Dec 2026, about 22:30 Europe/Berlin, build 243)

Remigiusz asked to release right away (it had been planned for Fri 4 Dec 18:00) and confirmed the **full wipe**: every character
starts fresh, players can **not** restore their old hero; owner-only emergency copies are kept. Friends lists, clans, the market
and leaderboards were **not** reset. His PC was off, so Railway wasn't touched: the release ships **inside the game build**.

| Piece | Where | Now |
|---|---|---|
| Release flag (primary) | `game/release_build.js` — `window.ROTN_RELEASE = { id: "nc2-r1", wipe: true, live: true, build: true }`, loaded before `campaign2.js` | **on** |
| Campaign switch | `game/campaign2.js` — on when `ROTN_RELEASE.live` (also `?nc2=1`, localStorage `rotn_nc2=1`, `S.dev.nc2`, `NC2_FORCE` in tests) | **on** |
| Release step (backup + fresh start) | `game/ncrelease.js` — config from the build flag; a server reply **without** `ncRelease` can't switch a build release off | **wipe on** |
| Server flag (secondary) | `server/src/app.js` — env `NC_RELEASE` (`nc2-r1:wipe` = wipe, `nc2-r1` = no wipe, unset = no server flag) | **unset** |
| Heads-up notice | `game/wipenotice.js` — **removed** after the release (its job is done) | gone |

What happens on a phone/PC at its first start on build 243+ (tested in `tests/test_ncwipe.js`, `test_ncrelease.js`, `test_ncrelease2.js`, `release_rehearsal.py`):
- A character made before the release (no `S.nc2rel` stamp) is **backed up first** into an owner-only copy on that device
  (localStorage `rotn_prerelease_nc2-r1`; not in the player's Restore list). If the backup doesn't stick, **nothing is wiped**.
- Then the slot is cleared, the device gets a **new character id** and its account link is cleared. The fresh hero uploads as a
  **new** account character on its first save; the old character stays on the account untouched.
- An old character pulled from the account later is **not loaded** ("can't be played anymore"); an owner-only copy is kept.
- **No player restore:** Settings → Restore hides copies taken before the release and refuses any old hero code.
- Heroes made after the release are stamped `S.nc2rel = "nc2-r1"` and are never wiped. The wipe happens once per device.
- It works **offline too** (the flag is in the build, not on the server).
- Older builds (before 243) keep playing the old campaign until they update; they can't party with updated players (`samever.js`).

## Rollback / emergency (owner only)

- **Campaign off again (rollback):** in `game/release_build.js` set `live: false, wipe: false` (or delete the file and its
  `<script>` tag in `index.html`) and ship an update. Devices turn the campaign off at their next start; new-campaign characters
  keep their saves and still load. Emergency for ONE device: `localStorage.rotn_nc2 = "0"` (campaign off there, never wipes).
- **Stop wiping but keep the campaign:** `release_build.js` → `wipe: false` (keep `live: true`), ship an update. Devices that already
  started fresh stay fresh; nobody else is wiped.
- **Bring one player's old hero back:** on that device (dev console / remote debugging):
  `const s = await NCRELEASE.undo(); NCRELEASE.keep(s); s.id = Store.uid; Store.save(s);` then reload.
  `keep` marks it so the wipe leaves it alone. Old characters are also still on the account (never deleted): the owner can export
  one from the database and give the player a backup code (restore it the same way, `NCRELEASE.keep` first).
  Old Firestore "shared" saves are in `data/users/<uid>/prerelease`.
- **Never** delete account characters, the devices' `rotn_prerelease_*` copies or the `prerelease` archive.

### The server switch (secondary, still works)

Builds 243+ also ask our server (`NCRELEASE.poll`, `/api/version?nc=2`) about 3 s after start and every 20 min. With the build flag
on, the server can only **add** to it (a reply with `ncRelease` wins), never switch it off. For a future release done from the server
instead of a build: set `NC_RELEASE=<id>:wipe` on Railway (service `skyrim-roads`) and redeploy; check
`/api/version?nc=2` shows `"ncRelease":{"id":"<id>","wipe":true}` (without `?nc=2` it must NOT show it — older builds never get it).

## Tests

- `node tests/test_ncwipe.js`, `test_ncrelease.js`, `test_ncrelease2.js`, `test_ncstory_full.js`, `test_server.js`
- `python3 tests/release_rehearsal.py [GPORT] [SPORT]` — the released build: old heroes (made with `?prerelease`) wiped once with
  an owner-only backup, offline too, Restore can't bring them back, new hero stamped and kept, brand-new player, owner undo, a server
  without the flag can't switch it off; plus the secondary server switch on the pre-release path (flag, stop wiping, rollback).
- Test-only opt-out: the test server (`tests/serve.js`) serves `release_build.js` empty when the page URL has `?prerelease`
  (or `PRERELEASE=1`), to play the game as it was before the release. Players never get this.
