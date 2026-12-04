--- crates/herdr-core/tests/resume.rs.orig	2026-12-02 21:30:00 UTC
+++ crates/herdr-core/tests/resume.rs
@@ -176,7 +176,7 @@ fn can_resume() -> bool {
 }
 
 fn bash() -> &'static Path {
-    Path::new("/bin/bash")
+    Path::new(if cfg!(target_os = "freebsd") { "/usr/local/bin/bash" } else { "/bin/bash" })
 }
 
 #[test]
