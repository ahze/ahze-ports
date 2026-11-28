--- crates/herdr-core/src/machines.rs.orig	2026-11-12 21:20:20 UTC
+++ crates/herdr-core/src/machines.rs
@@ -420,6 +420,7 @@ fn platform(uname: &str) -> String {
     let os = match words.next() {
         Some("Linux") => "linux",
         Some("Darwin") => "macos",
+        Some("FreeBSD") => "freebsd",
         Some(os) if os.starts_with("MINGW") || os.starts_with("MSYS") => "windows",
         other => other.unwrap_or("?"),
     };
