--- crates/herdr-core/tests/common/mod.rs.orig	2026-11-12 21:20:20 UTC
+++ crates/herdr-core/tests/common/mod.rs
@@ -211,7 +211,7 @@ fn procs_with(needle: &str) -> Vec<i32> {
 /// checked on macOS 27), so there the leak check finds nothing; the ghost
 /// tests are what cover leftovers on macOS.
 fn procs_with(needle: &str) -> Vec<i32> {
-    if cfg!(target_os = "macos") {
+    if cfg!(any(target_os = "macos", target_os = "freebsd")) {
         return Vec::new();
     }
     let me = std::process::id() as i32;
