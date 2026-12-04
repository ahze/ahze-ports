--- crates/herdr-core/tests/login_environment.rs.orig	2026-12-02 21:30:00 UTC
+++ crates/herdr-core/tests/login_environment.rs
@@ -84,9 +84,13 @@ fn holder_recaptures_login_environment_after_a_crash()
     s.json(&["kill", &terminal]);
 }
 
+fn bash() -> &'static str {
+    if cfg!(target_os = "freebsd") { "/usr/local/bin/bash" } else { "/bin/bash" }
+}
+
 fn ssh_session(profile: &str) -> Session {
     let mut s = Session::new();
-    s.env.extend([("SSH_CONNECTION".into(), "test".into()), ("SHELL".into(), "/bin/bash".into())]);
+    s.env.extend([("SSH_CONNECTION".into(), "test".into()), ("SHELL".into(), bash().into())]);
     std::fs::write(s.root.join(".bash_profile"), profile).unwrap();
     s
 }
@@ -162,7 +166,7 @@ fn failing_login_profile_falls_back_and_logs_the_shell
     assert!(out.status.success(), "{out:?}");
     assert_eq!(out.stdout, b"caller");
     let log = std::fs::read_to_string(s.root.join("state/herdr-core/test/core.log")).unwrap();
-    assert!(log.contains("/bin/bash") && log.contains("17"), "{log}");
+    assert!(log.contains(bash()) && log.contains("17"), "{log}");
     assert!(!log.contains("private-profile-output"), "{log}");
 }
 
@@ -230,5 +234,5 @@ fn a_login_profile_cannot_block_machine_start_forever(
     assert_eq!(value(&s), "");
     assert!(start.elapsed() < std::time::Duration::from_secs(10));
     let log = std::fs::read_to_string(s.root.join("state/herdr-core/test/core.log")).unwrap();
-    assert!(log.contains("/bin/bash") && log.contains("exceeded 5 s"), "{log}");
+    assert!(log.contains(bash()) && log.contains("exceeded 5 s"), "{log}");
 }
