--- crates/plannotator-tui-review/src/children.rs.orig	2026-11-26 15:10:09 UTC
+++ crates/plannotator-tui-review/src/children.rs
@@ -390,7 +390,7 @@ fn waits_on_terminal(group: u32) -> bool {
     #[cfg(unix)]
     {
         let Ok(out) = command("ps")
-            .args(["-A", "-o", "pgid=,stat="])
+            .args(["-A", "-o", "pgid=", "-o", "stat="])
             .stdin(Stdio::null())
             .stderr(Stdio::null())
             .output()
