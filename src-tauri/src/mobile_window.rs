//! iOS has a single full-screen window, so Tauri leaves out the desktop window calls (minimize,
//! always-on-top, title bar, icon). The shared code still makes them; here they do nothing.
//! Methods Tauri does have win over a trait method, so desktop builds never reach these.

use tauri::image::Image;
use tauri::{Runtime, WebviewWindow};

pub trait MobileWindow {
    fn unminimize(&self) -> tauri::Result<()>;
    fn set_always_on_top(&self, always_on_top: bool) -> tauri::Result<()>;
    fn set_decorations(&self, decorations: bool) -> tauri::Result<()>;
    fn set_icon(&self, icon: Image<'_>) -> tauri::Result<()>;
}

impl<R: Runtime> MobileWindow for WebviewWindow<R> {
    fn unminimize(&self) -> tauri::Result<()> {
        Ok(())
    }

    fn set_always_on_top(&self, _always_on_top: bool) -> tauri::Result<()> {
        Ok(())
    }

    fn set_decorations(&self, _decorations: bool) -> tauri::Result<()> {
        Ok(())
    }

    fn set_icon(&self, _icon: Image<'_>) -> tauri::Result<()> {
        Ok(())
    }
}
