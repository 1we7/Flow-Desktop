# Flow for iOS (fork of Flow Desktop)

iOS port of [Flow Desktop](https://github.com/Flow-Tube/Flow-Desktop) (Rust + Tauri 2 + React).
Same Rust backend and web UI, with a native **Liquid Glass tab bar** (Home / Shorts / Music / Subs / Library).
Minimum iOS **26**. Licensed GPL-3.0 like upstream; copyright A-EDev.

## Build (Codemagic) and install (Feather)

1. Create an app in Codemagic from this repo. It picks up `codemagic.yaml` (workflow `flow-ios-unsigned`).
2. Run the workflow. It produces `Flow-unsigned.ipa` and `build.log` as artifacts.
3. Open the IPA in **Feather** and sign/install it with your certificate or Apple ID.

No Apple Developer account is needed on Codemagic: the IPA is deliberately unsigned.

## What was changed from the desktop app

| Area | Change |
| --- | --- |
| `codemagic.yaml`, `scripts/ios/` | Generates the Xcode project (`tauri ios init`), adds the Swift tab bar, builds with `tauri ios build --no-sign`. |
| `ios/FlowTabBar.swift` | Native `UITabBar` over the web view (Liquid Glass on iOS 26 SDK), background audio session. |
| `src-tauri/src/ios_tabbar.rs`, `commands/ios_tabbar.rs` | C-symbol bridge Rust ⇄ Swift, and two commands. |
| `src/components/layout/IosTabBridge.tsx` | Tab taps navigate, route changes move the highlight, full-screen pages hide the bar. |
| `src-tauri/tauri.ios.conf.json`, `Info.ios.plist`, `capabilities/ios.json` | iOS 26 minimum, no updater, background audio, local-network access for sync. |
| `services/media_keys_mobile.rs`, `music_tray_mobile.rs` | No-op replacements for media keys and tray. |
| Cargo.toml / `lib.rs` | Updater, process plugin and `trash` are desktop-only. Pop-out player and extra windows return an error on iOS. |

## Not in this first version

- Discord Rich Presence (needs an OAuth login to Discord; the desktop IPC socket does not exist on iOS).
- Movies & TV (the QuickJS extension host is switched off for iOS builds by `scripts/ios/prepare.sh`).
- Pop-out player and multiple windows. In-app updater (use Feather / re-sign new IPAs).

## Known risks (first builds are expected to need fixes)

This port was written without being able to compile for iOS. If Codemagic fails, the error is in `build.log`;
fix it, or send it to whoever is helping you maintain the fork.

- Video codecs: iOS WebKit is limited with VP9/AV1/WebM. H.264/AAC/HLS should work.
- The hidden web views Flow Desktop opens to mint tokens (`api/innertube/core/hidden_webview.rs`) need extra windows, which iOS does not allow. Some videos may fail to play until that path is reworked.
- Liquid Glass on a plain `UITabBar` depends on the iOS 26 SDK; if it looks flat, the bar will be moved into a `UITabBarController`.
