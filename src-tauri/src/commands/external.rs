//! Opening links and folders outside Flow.
//!
//! The opener plugin starts `xdg-open` with Flow's own environment. Inside the
//! `AppImage` that environment points into the bundle: `PATH` finds the bundled
//! launcher first, and the loader paths hand host programs libraries built for
//! another distro (issue #141, as #74 was for the shell). The plugin starts the
//! launcher detached, so that failure never reached Flow and nothing opened.
//! There the host's own launcher runs through `host_tokio_command` and its exit
//! status is checked. Everywhere else the plugin is right.

use crate::errors::{AppError, AppResult, ErrorResponse};
use crate::security::validation::validate_external_url;
use std::path::Path;
use tauri::AppHandle;
use tauri_plugin_opener::OpenerExt;

/// Opens a web or mail link in the system's handler for it.
#[tauri::command]
pub async fn open_external(app: AppHandle, url: String) -> Result<(), ErrorResponse> {
    validate_external_url(&url).map_err(ErrorResponse::from)?;
    #[cfg(target_os = "linux")]
    if crate::appimage::in_appimage() {
        return host_open(url.trim()).await.map_err(ErrorResponse::from);
    }
    app.opener()
        .open_url(url.trim(), None::<&str>)
        .map_err(|error| AppError::Internal(format!("Could not open the link: {error}")).into())
}

/// The Files app link for a folder in this app's Documents. `shareddocuments://` is how iOS opens
/// Files at a given place; it needs the path percent-encoded. Only the unreserved characters and
/// `/` are kept as they are.
#[cfg_attr(not(target_os = "ios"), allow(dead_code))]
fn files_app_url(path: &Path) -> String {
    let mut url = String::from("shareddocuments://");
    for byte in path.to_string_lossy().bytes() {
        match byte {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' | b'/' => url.push(char::from(byte)),
            _ => url.push_str(&format!("%{byte:02X}")),
        }
    }
    url
}

/// There is no file manager to reveal anything in on iOS; the Files app shows what is in
/// `Documents/` (see `UIFileSharingEnabled`), and a `shareddocuments://` link opens it there.
#[cfg(target_os = "ios")]
fn open_in_files_app(app: &AppHandle, dir: &Path) -> AppResult<()> {
    app.opener()
        .open_url(files_app_url(dir), None::<&str>)
        .map_err(|error| AppError::Internal(format!("Could not open the Files app: {error}")))
}

/// Opens a folder in the file manager.
#[cfg_attr(not(target_os = "linux"), allow(clippy::unused_async))] // Awaits the host launcher on Linux.
pub async fn open_folder(app: &AppHandle, dir: &Path) -> AppResult<()> {
    #[cfg(target_os = "ios")]
    return open_in_files_app(app, dir);
    #[cfg(not(target_os = "ios"))]
    open_folder_on_desktop(app, dir).await
}

#[cfg(not(target_os = "ios"))]
#[cfg_attr(not(target_os = "linux"), allow(clippy::unused_async))]
async fn open_folder_on_desktop(app: &AppHandle, dir: &Path) -> AppResult<()> {
    #[cfg(target_os = "linux")]
    if crate::appimage::in_appimage() {
        return host_open(&dir.to_string_lossy()).await;
    }
    app.opener()
        .open_path(dir.to_string_lossy(), None::<&str>)
        .map_err(|error| AppError::Internal(format!("Could not open the folder: {error}")))
}

/// Shows a file in the file manager. On Linux this asks the file manager over
/// `D-Bus`, which works from the `AppImage` too; opening the folder is the fallback.
pub async fn reveal_file(app: &AppHandle, file: &Path) -> AppResult<()> {
    #[cfg(target_os = "ios")]
    return match file.parent() {
        Some(dir) => open_in_files_app(app, dir),
        None => Err(AppError::Internal("Could not show the file: it has no folder".into())),
    };
    #[cfg(not(target_os = "ios"))]
    match tauri_plugin_opener::reveal_item_in_dir(file) {
        Ok(()) => Ok(()),
        Err(error) => {
            let Some(dir) = file.parent() else {
                return Err(AppError::Internal(format!(
                    "Could not show the file: {error}"
                )));
            };
            tracing::warn!(error = %error, "revealing a file failed; opening its folder instead");
            open_folder(app, dir).await
        }
    }
}

/// The host's launchers, in the order tried: `xdg-open` picks the user's
/// handler on every desktop, and `gio open` covers hosts without it.
#[cfg(target_os = "linux")]
const HOST_LAUNCHERS: &[(&str, &[&str])] = &[("xdg-open", &[]), ("gio", &["open"])];

/// Some `xdg-open` fallbacks run the browser itself and only return when it
/// closes. One still running after this has started what it was asked to.
#[cfg(target_os = "linux")]
const LAUNCHER_WAIT: std::time::Duration = std::time::Duration::from_secs(10);

#[cfg(target_os = "linux")]
async fn host_open(target: &str) -> AppResult<()> {
    let mut failures = Vec::new();
    for (program, args) in HOST_LAUNCHERS {
        let spawned = crate::appimage::host_tokio_command(program)
            .args(*args)
            .arg(target)
            .stdin(std::process::Stdio::null())
            .stdout(std::process::Stdio::null())
            .stderr(std::process::Stdio::null())
            .spawn();
        let mut child = match spawned {
            Ok(child) => child,
            Err(error) => {
                failures.push(format!("{program}: {error}"));
                continue;
            }
        };
        match tokio::time::timeout(LAUNCHER_WAIT, child.wait()).await {
            Ok(Ok(status)) if status.success() => return Ok(()),
            Ok(Ok(status)) => failures.push(format!("{program} exited with {status}")),
            Ok(Err(error)) => failures.push(format!("{program}: {error}")),
            Err(_) => return Ok(()),
        }
    }
    let failures = failures.join("; ");
    tracing::warn!(failures = %failures, "no host launcher could open a link");
    Err(AppError::Internal(format!(
        "No program could open it ({failures})"
    )))
}

#[cfg(test)]
mod tests {
    use super::files_app_url;
    use std::path::Path;

    #[test]
    fn the_files_app_link_encodes_spaces_and_non_ascii_names() {
        assert_eq!(
            files_app_url(Path::new("/var/mobile/Containers/Data/Application/ABC/Documents/Flow")),
            "shareddocuments:///var/mobile/Containers/Data/Application/ABC/Documents/Flow"
        );
        assert_eq!(
            files_app_url(Path::new("/Documents/Flow/Café #1")),
            "shareddocuments:///Documents/Flow/Caf%C3%A9%20%231"
        );
    }
}
