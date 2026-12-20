//! iOS has no global media keys and no tray. Playback is controlled from the app itself and the
//! system's now-playing UI, so this keeps the desktop module's surface and does nothing.
#![allow(dead_code)]

use std::sync::Mutex;

use tauri::{AppHandle, Emitter};

pub const MEDIA_COMMAND_EVENT: &str = "flow:media-command";
pub const COMMAND_TOGGLE: &str = "toggle";
pub const COMMAND_NEXT: &str = "next";
pub const COMMAND_PREVIOUS: &str = "previous";

const MAIN_WINDOW: &str = "main";

/// The window that last started playing. There is only one window here.
#[derive(Default)]
pub struct PlaybackTarget(Mutex<Option<String>>);

pub fn watch_playback_claims(_app: &AppHandle) {}

pub fn playback_window(_app: &AppHandle) -> String {
    MAIN_WINDOW.to_owned()
}

pub fn send_media_command(app: &AppHandle, command: &str) {
    if let Err(error) = app.emit_to(MAIN_WINDOW, MEDIA_COMMAND_EVENT, command) {
        tracing::warn!(%error, "Could not send a media command to the player");
    }
}

pub fn keys_supported() -> bool {
    false
}

pub fn set_keys_enabled(_app: &AppHandle, _enabled: bool) -> Result<(), String> {
    Err("global media keys are not available on this device".to_string())
}
