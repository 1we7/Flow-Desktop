//! Native access to the iOS app's Documents directory (`ios/FlowFiles.swift`).
//!
//! Tauri's path resolver uses the desktop backend on iOS, so `document_dir()` can fail when
//! `$HOME` is unset. The Swift side returns `NSDocumentDirectory` directly, which is also the
//! directory exposed to the Files app when `UIFileSharingEnabled` is set.

use std::ffi::CStr;
use std::os::raw::c_char;
use std::path::PathBuf;

unsafe extern "C" {
    fn flow_documents_directory() -> *mut c_char;
    fn flow_free_string(pointer: *mut c_char);
}

pub fn documents_directory() -> Option<PathBuf> {
    let pointer = unsafe { flow_documents_directory() };
    if pointer.is_null() {
        return None;
    }
    let path = unsafe { CStr::from_ptr(pointer) }.to_string_lossy().into_owned();
    // SAFETY: `pointer` came from `strdup` in Swift. It must go back to the C allocator, never to
    // Rust's (`CString::from_raw` would free it with the wrong one).
    unsafe { flow_free_string(pointer) };
    (!path.is_empty()).then(|| PathBuf::from(path))
}
