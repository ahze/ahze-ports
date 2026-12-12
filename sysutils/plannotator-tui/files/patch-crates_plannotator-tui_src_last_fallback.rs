--- crates/plannotator-tui/src/last/fallback.rs.orig	2026-11-26 15:10:09 UTC
+++ crates/plannotator-tui/src/last/fallback.rs
@@ -250,7 +250,7 @@ fn process_context(pid: Option<u32>) -> (u32, Vec<(u32
 #[cfg(unix)]
 fn process_table() -> Vec<(u32, u32)> {
     crate::program_resume::child("ps")
-        .args(["-eo", "pid=,ppid="])
+        .args(["-A", "-o", "pid=", "-o", "ppid="])
         .output()
         .ok()
         .filter(|output| output.status.success())
