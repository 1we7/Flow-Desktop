// Native iOS file locations used by the Rust download resolver.
// Called from Rust by C symbol name; the caller frees the returned string.

import Foundation

@_cdecl("flow_documents_directory")
func flowDocumentsDirectory() -> UnsafeMutablePointer<CChar>? {
    guard let documents = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask).first else {
        return nil
    }
    return strdup(documents.path)
}

@_cdecl("flow_free_string")
func flowFreeString(_ pointer: UnsafeMutablePointer<CChar>?) {
    free(pointer)
}
