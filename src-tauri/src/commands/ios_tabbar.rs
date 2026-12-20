//! Commands for the iOS native tab bar. They exist on every platform so the frontend can call them
//! without checking, and do nothing outside iOS.

/// Highlight a tab: 0 Home, 1 Shorts, 2 Music, 3 Subs, 4 Library.
#[tauri::command]
pub fn ios_tabbar_select(index: i32) {
    #[cfg(target_os = "ios")]
    crate::ios_tabbar::select(index);
    #[cfg(not(target_os = "ios"))]
    let _ = index;
}

/// Hide or show the bar (full-screen player, onboarding).
#[tauri::command]
pub fn ios_tabbar_hidden(hidden: bool) {
    #[cfg(target_os = "ios")]
    crate::ios_tabbar::set_hidden(hidden);
    #[cfg(not(target_os = "ios"))]
    let _ = hidden;
}
