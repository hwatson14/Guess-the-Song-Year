# Guess the Song Year

Private music timeline game using the existing 308-card QR deck or a fully virtual deck.

> This is a private app. The 308 card identities are verified; printed-year reconciliation continues naturally during play through the local Reveal correction control and remains non-blocking for deployment.

## Agent handoff

See [AGENTS.md](AGENTS.md), [current status and roadmap](docs/STATUS_AND_ROADMAP.md), and [data architecture](docs/DATA_ARCHITECTURE.md). The normalized JSON implementation supersedes the earlier v6/v10 recovery proposal.

## Current scope

- Six clearly labelled playable music modes (see the status table below)
- Two play styles: **Real cards** and **Virtual**
- 1–6 teams
- Adjustable 1950–2022 year range, saved with each match
- Virtual draws continue until all eligible songs have been used. Exhausted ranges keep scores. Fixed chart modes reshuffle.
- First to 10 cards or Unlimited
- Spotify Premium playback or YouTube fallback
- Browser/device Back unwinds nested game screens and modals; at a top-level screen it leaves the app normally
- Phone gameplay is composed to fit without vertical page scrolling at 375x667, 390x844 and 430x932
- Physical Reveal can save a corrected card year in this browser so future scans use it
- Match phase, current card/song and reveal state are persisted so Resume restores the current turn

### Timelines and bonus points

Both teams' timelines stay on the main game screen. Team 1 stays on the left and Team 2 on the right, with years ordered oldest to newest down each column. Larger team counts and long Unlimited games scroll within the board.

After placement is marked, the active team can claim **Bonus point +1** only if it named both the song title and artist correctly. This is an optional, manually judged award, once per card. Bonus points are separate from the card score and persist with Resume.

New games start each team with **2 bonus points**. Existing matches retain their balances.

- **1 bonus point:** skip the current card, see its title, artist and year, then tap **Next song** to continue the same team's turn.
- **Broken playback:** tap **Song not working? Skip free**, even with no bonus points. The skipped answer is shown, then **Next song** continues the same team's turn without changing its score or bonus balance. Playback-error recovery is also explicitly labelled free; if no song could be prepared, deal or scan another card directly.
- **1 bonus point:** attempt a steal before the answer is revealed. **Reveal** goes straight to the answer; **Steal** opens the optional challenge flow. Each opposing team can lock one different gap on the active team's timeline, in the order they called. Challengers cannot reuse the active placement or another challenge's gap. If the active team is wrong, the first correct challenger gets the card on their own timeline and one card toward victory. A correct active placement always keeps the card, including same-year ties. Every committed challenge spends its point, regardless of outcome.
- **5 bonus points:** reveal and add a separate unused year card, earning one card toward victory without spending the turn. The current hidden card stays unchanged.
- A failed bonus draw costs nothing. Provider-error recovery remains free.
- Physical placement now stays on Reveal for bonus claiming before Next Team. Collected physical years are retained in the app; physical starter cards not recorded in the app remain on the table.
- In Real cards, challengers put tokens on different gaps on the table and register their attempts before Reveal. After checking the active placement, check challengers' tokens in call order. The app records the first successful steal. Challenge choices, spending, skipped answers and results survive Resume.

### Song selection fairness

Virtual play gives every eligible song one chance in the draw, independent of how many printed cards have its year. The four release modes prefer unheard lead artists and then least-heard acts, avoiding immediate repeats when possible. Songs are equally likely within that eligible group, so the first draw is uniform across recordings. A song stays out once used. The two fixed charts shuffle their eligible years once per cycle. A five-point bonus excludes used songs and the current track. Starter years follow the song distribution without consuming a song.

Real cards keep the scanned year and any local correction. Within that year, sample an eligible lead artist uniformly and then one of their unused songs. A failed recording may be replaced only within its year. A pending virtual selection survives Resume by song ID.

Run `node scripts/audit_playlist_quality.mjs` for artist concentration and the historical review reconciliation. `verification/playlist-curation-review.json` preserves issues found before v19; the canonical reviewed corrections and retirements reside in `verification/playlist-curation-2026-11-02.json` and `verification/playlist-retirements-2026-11-02.json`.

### Mode status

| Mode | Status | Coverage | Meaning |
| --- | --- | ---: | --- |
| Greatest Hits | Beta | 73/73 years | All years selectable; canonical recording and pool-depth curation continues |
| Bangers | Preview | 65/73 years | 310 group singalongs for Australian parties. Playback audition pending. |
| Australian | Beta | 73/73 years | All years selectable; shallow pools and legacy evidence remain |
| Unexpected Years | Preview | 65/73 years | 200 songs with surprising release years |
| #1 US | Beta | 73/73 years | One fixed US chart leader per chart year |
| #1 Australia | Beta | 73/73 years | One fixed Australian chart leader per chart year |

Coverage counts usable songs after the runtime filter. Catalogue v20 now contains 1,224 master song records across 1,854 active mode placements (including 310 Bangers memberships): 945 Greatest Hits (at least 12 per year), 253 Australian, 200 Unexpected Years, and 73 in each chart mode. Every stored active row is usable. A global identity/provider-ID regression check prevents the same master identity or provider recording ID from reappearing under multiple song records. Original cleanup records remain accounted for in the archive; the expansion ledger retains source recording metadata and withdrawn alias decisions. Run `node scripts/catalogue_summary.mjs` for runtime counts and `node scripts/song_database_report.mjs` for provider coverage.

The pre-Bangers v20 database had externally observed release-year evidence for 936 masters, with 234 unresolved. The Bangers additions include new source-linked candidates and do not imply complete recording-level verification. The 2026-11-02 correction pass independently reviewed 13 erroneous canonical release dates, added 20 sourced masters, reused four masters in Australian, and archived three non-song entries without losing their original records. The latest sweep confirmed 40 previously unresolved master years without changing any answer year automatically. Legacy release evidence and exact playback-recording verification remain incomplete, so status stays Beta/Preview.

No mode is currently labelled **Ready**. `data/modes.json` is the product source of truth for these labels and their explanations. A sparse mode never silently falls back to another mode: Virtual play deals only supported years, while Real cards report an unavailable year and let the player scan another card or change mode. Additional requested modes are declared as Building until their data and mechanics satisfy the release gate.

### Greatest Hits v20 (4 November 2026)

This playlist-focused curation adds **58** reviewed Greatest Hits memberships, bringing the mode to **944 songs across 1950–2022**. It creates **44** canonical songs and reuses **14** source-backed masters already present in Australian or Unexpected Years. Its independent historical benchmark is HITSTER UK, not an authority for original release years. Every promoted song has an individually recorded source and original-release evidence. **Spotify IDs are candidate links, not verified preferred recordings.** Other game modes and their original memberships are unchanged.

The curated decisions are in `verification/greatest-hits-v20-reviewed.json`; the ranked editorial top-150 remaining/original gap inventory with uncertainty flags is `verification/greatest-hits-v20-gap-priorities.json`. The reproducible migration is `scripts/migrations/apply-greatest-hits-v20.mjs`, and `scripts/test_greatest_hits_v20.mjs` protects the named songs, release years, and canonical reuse. Some famous tracks remain deliberately excluded pending original-versus-rerecording or title-credit review.

### Reviewed playlist curation (November 2026)

`verification/playlist-curation-2026-11-02.json` holds the individually sourced decisions. `verification/playlist-retirements-2026-11-02.json` preserves removed song and membership evidence. `scripts/migrations/2026-11-02-reviewed-playlists.mjs` documents the deterministic transformation, while `scripts/test_playlist_curation_20261102.mjs` blocks regressions. These edits **do not** imply that all older release years or exact provider recordings are verified; all existing Beta/Preview labels remain.

## Architecture

- `app-policy.js` - testable runtime policy for error classification, Back interception and timeline placement
- `PRODUCTION_CONTRACT.md` - authoritative integration requirements for runtime, cards and catalogue data
- `verification/` - physical-card identity audit, release/provider review ledgers and capture/import protocol

- `index.html` — minimal app shell
- `app.css` — consolidated visual system
- `engine.js` — card map plus Spotify/YouTube integrations
- `engine-v7.js` — status-aware multi-mode runtime guard and duplicate/variant filtering
- `app.js` — physical/virtual game state and UI
- `data/song-database.json` — authoritative master song records, central provider links and mode memberships
- `scripts/song_database.mjs build` — generate the runtime catalogue; CI rejects stale output
- `data/catalogue.json` — generated compatibility view consumed by the game
- `data/modes.json` — authoritative mode metadata, lifecycle status and year semantics
- `data/catalogue.schema.json` — static catalogue contract
- `scripts/validate_catalogue.py` / `scripts/validate_modes.py` — validate the status-aware catalogue contract
- `scripts/build_catalogue.py` — legacy catalogue builder; catalogue generation is not part of runtime gameplay

Each master song has an immutable ID, title, artist, a master `release.answerYear` for release-year gameplay, release evidence, and Spotify/YouTube links. Separate memberships tag it for release, chart, screen or alternate-playback modes according to the declared mode semantics. A verified preferred provider link applies across compatible memberships. Ordinary imported links are candidates until reviewed; metadata availability alone does not prove the exact recording. Missing IDs continue to use the existing search flow.

Provider and evidence maintenance commands:

- `python scripts/harden_release_evidence.py --write` researches unresolved master years conservatively. It can confirm the existing `release.answerYear`; earlier/ambiguous/low-confidence evidence goes to a review queue rather than changing gameplay truth.
- `python scripts/harden_provider_links.py --write` researches provider URLs tied directly to accepted MusicBrainz recordings. Automatic verification is restricted to recording-level `free streaming` / `streaming` relationships plus matching provider identity/version metadata.
- `node scripts/import_provider_candidates.mjs --write` imports candidate references and completed metadata observations.
- `node scripts/integrate_recording_links.mjs --write` checks MusicBrainz URL proposals against retained source responses before adding candidates.
- `node scripts/provider_review_report.mjs --write` writes missing links, differing credits and live/performance review flags to `verification/provider-review-queue.json`.
- `node scripts/song_database_report.mjs --write` refreshes aggregate coverage.

Transient metadata request failures preserve earlier observations. Bulk importers do not promote a candidate merely because metadata exists. Explicit reviewed decisions in `verification/provider-recording-decisions.json` remain supported through `node scripts/promote_reviewed_links.mjs --write`. The automated hardening path is narrower: it requires accepted master recording provenance, a playback-relevant MusicBrainz streaming relationship, exact year/recording compatibility, provider identity checks and no alternate-version flags. Audio-audition status remains explicit.

Spotify static catalogue IDs, cached IDs and searched tracks are all identity-checked before playback. The expected lead artist is compared against individual Spotify artist credits with a strong match floor; a mismatched static/cached candidate is discarded rather than trusted. Only a 404 is treated as a missing candidate; other Spotify API failures propagate as provider errors. Cached search results are also invalidated when the catalogue selects a different provider ID.

Spotify startup displays a pending state until the playback API reports the requested track playing on the selected device. Transfers wait for the target to become active before sending play. Confirmation also accepts Spotify's regional track relinking. Five bounded status reads allow startup to settle; paused playback, the previous song or a different device produces a recoverable error without consuming the card. Spotify requests time out and abort after 10 seconds per request, identifying whether sign-in, discovery, transfer, start or confirmation stalled. Restricted targets and zero Spotify device volume produce specific errors. This confirms reported player state, not physical audibility.

If an accepted direct-track request produces no confirmed playback, the engine retries once through that same recording's album using `context_uri` and an exact track URI offset. Existing resolved album metadata is reused; older saved games look it up from Spotify with `market=from_token`. A provider-declared regional equivalent is allowed, but unrelated tracks and unavailable recordings are rejected. The fallback must pass the same playback confirmation. Normal devices retain the direct single-track path. This targets [first-hand reports of accepted-but-silent requests on Spotify clients](https://community.spotify.com/forum/en/discussion/7552922/web-api-me-player-play-returns-204-but-does-not-start-playback-and-clears-current-playback-desktop); those reports do not establish the cause on any particular phone. Album-context playback can continue into the next album track if the song finishes; Reveal, Back, explicit Pause and End game retain their stop behaviour. No playlists or user queues are created or modified.

## Core invariant

For every played card, the selected song must come from the chosen mode's bucket for that card year. Runtime mode or year fallback is not permitted. Release-year modes use the canonical master answer year; the two #1 modes use chart year; future screen/alternate-playback modes follow their explicit declared semantics.

The existing catalogue still needs further human curation for canonical release-year quality and recognisability. Runtime filtering removes obvious remix/live/backing-track duplicates, but this is not a substitute for a fully curated canonical catalogue.

## Deployment

Run `node scripts/check.mjs` for the shared local/CI validation suite. GitHub Pages uses the same gate and publishes only the staged app assets, data and vendored libraries. A failed validation step prevents deployment. Research outputs and local browser logs are excluded from the deployed site.


### Bangers V4 preview (23 December 2026)

All 103 prior songs remain. The [selection ledger](verification/bangers-v4.json) adds 194 existing masters and 13 new ones. It resolves six prior holds and corrects Toploader to 2000. Five shared Greatest Hits answers move to their original release years. The Proclaimers cover the freed 1988 slot. Fixed charts, Australian and Unexpected Years retain their entries. The first-release year of the chosen recording governs play. Take on Me targets the 1985 hit recording. Exact playback audio still needs review.

The offline migration is `node scripts/migrations/apply-bangers-v4.mjs`. Check the master data and generated catalogue with `node scripts/check.mjs`.

### Historical Bangers V3 preview (15 November 2026)

The V3 Australian singalong proposal has 110 headliners. The original release played 102 sourced/reused canonical songs. Eight contested release years or recording variants were held outside gameplay (`verification/bangers-v3-implementation.json`). The mode adds 40 source-linked master songs and reuses 62 existing canonical masters, preserving all five original modes. Original-release years, not later chart peaks/remasters, determine the game answer. Provider audio has not yet been independently auditioned. Bangers is **Preview** until that is complete. Real-card scans on unsupported years do not fall back; Virtual deals supported card years.
