//! Bridge to the native Liquid Glass tab bar (`ios/FlowTabBar.swift`, iOS 26+).
//!
//! The bar itself is a UIKit `UITabBar` drawn over the web view, so the system gives it the
//! Liquid Glass look. The Swift file is compiled into the Xcode app target next to this static
//! library, so the two sides find each other by C symbol name.

use std::sync::OnceLock;

use tauri::{AppHandle, Emitter};

static APP: OnceLock<AppHandle> = OnceLock::new();

unsafe extern "C" {
    fn flow_tabbar_install();
    fn flow_tabbar_select(index: i32);
    fn flow_tabbar_set_hidden(hidden: bool);
}

/// Called from Swift. `kind` 0: a tab was tapped (`value` is its index). `kind` 1: the bar's
/// height in points, so the pages can leave room for it.
#[unsafe(no_mangle)]
pub extern "C" fn flow_tab_event(kind: i32, value: f64) {
    let Some(app) = APP.get() else {
        return;
    };
    let result = match kind {
        0 => app.emit("flow:ios-tab", value as i32),
        1 => app.emit("flow:ios-tabbar-height", value),
        _ => Ok(()),
    };
    if let Err(error) = result {
        tracing::warn!(%error, "Could not forward a tab bar event");
    }
}

pub fn install(app: &AppHandle) {
    let _ = APP.set(app.clone());
    // SAFETY: plain C functions defined in FlowTabBar.swift; they hop to the main thread themselves.
    unsafe { flow_tabbar_install() };
}

pub fn select(index: i32) {
    // SAFETY: see `install`.
    unsafe { flow_tabbar_select(index) };
}

pub fn set_hidden(hidden: bool) {
    // SAFETY: see `install`.
    unsafe { flow_tabbar_set_hidden(hidden) };
}
