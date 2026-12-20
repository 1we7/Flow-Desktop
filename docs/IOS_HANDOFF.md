# iOS port: handoff (continue from branch `ios-finish`)

Prompt to give the next session:

> Continue the iOS port of Flow Desktop on branch `ios-finish` (repo 1we7/Flow-Desktop). Read `docs/IOS_HANDOFF.md`
> first. Do not restart anything; keep the implementations that are already correct. Finish the "Remaining" list,
> run the checks listed, and never claim something is validated if it was not run. Do not break desktop.
> Push small commits to `ios-finish`.

## Done (code written, only unit/type checks run; nothing tested on a device)
- Player: touch tap logic (first tap reveals, next toggles), 5 s hide delay on iOS, no hide on touch `pointerleave`,
  menus/scrub block auto-hide, ~44pt hit areas via `.touch-hit` (App.css) on control bar + seek bar.
- Safe areas: `--app-native-bar-inset` (set only by `IosTabBridge`) used by `.bottom-app-chrome` and
  `AnchoredPortalMenu`. Do NOT make `.bottom-app-chrome` read `--app-bottom-inset` (feedback loop on desktop, fixed here).
  `html.ios-tabbar-hidden` adds bottom safe padding on full-screen pages; `.ios-safe-pad` on the music full sheet.
- Settings: horizontal category strip on phones, rows wrap (`SettingItem`), 44px inputs/toggles/selects.
- `.touch-visible`: hover-only "more" buttons shown on iOS (VideoCard, PlaylistCard, ShortCard, MusicItemCard).
- Downloads: iOS stores in `Documents/Flow` (UIFileSharingEnabled), picker disabled, thumbnails in `Flow/Thumbnails`,
  "show in folder" opens Files via `shareddocuments://` (`commands/external.rs`), stale container paths re-rooted
  (`db/downloads.rs::rebase_into_documents`), `ios_files.rs` frees the Swift string via `flow_free_string`.

## Remaining / unverified
1. `cargo test --lib -- rebase_into_documents files_app_url downloads_live_in_a_flow_folder` never completed
   (rustc OOM-killed; use `cargo test -j 2`, nothing else running). Linux needs libgtk-3-dev libwebkit2gtk-4.1-dev.
2. Full `npx vitest run` OOMs here; run per-folder with `--maxWorkers=2`. Two failures seen
   (`titleFacts.test.ts`, `playlistEnrichment.test.ts`) were not investigated; check they fail on `main` too.
3. Nothing Swift/iOS was compiled (no Xcode): FlowTabBar safe-area anchoring, FlowFiles.swift, Liquid Glass, Files link.
   Verify with the Codemagic build and on a device.
4. Not done: music rows (AlbumTrackRow/MusicItemCard 686) action clusters are still hover-only; subtitle paths and
   `cover_path` are not re-rooted after a container change; PlayerContextMenu has no touch trigger on iOS.
5. Check other screens on a 390px viewport (Playwright + Chromium available) for overflow.
