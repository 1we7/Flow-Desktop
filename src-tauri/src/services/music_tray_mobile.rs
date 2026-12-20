//! iOS has no system tray. Same surface as the desktop module, so the commands still compile and
//! the frontend simply sees `music_tray_supported() == false`.
#![allow(dead_code)]

use tauri::AppHandle;

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TrayLabels {
    pub play: String,
    pub pause: String,
    pub previous: String,
    pub next: String,
    pub show: String,
    pub continue_watching: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TrayUpdate {
    pub now_playing: String,
    pub has_track: bool,
    pub playing: bool,
    pub continue_watching: Option<String>,
    pub labels: TrayLabels,
}

#[derive(Default)]
pub struct MusicTray;

impl MusicTray {
    pub fn supported() -> bool {
        false
    }

    pub fn update(&self, _app: &AppHandle, _window: &str, _update: TrayUpdate) -> tauri::Result<()> {
        Ok(())
    }

    pub fn show_latest(&self, _app: &AppHandle) -> tauri::Result<()> {
        Ok(())
    }

    pub fn hide(&self, _app: &AppHandle) -> tauri::Result<()> {
        Ok(())
    }
}
