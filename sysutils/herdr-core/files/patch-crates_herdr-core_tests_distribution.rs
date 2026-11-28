--- crates/herdr-core/tests/distribution.rs.orig	2026-11-12 21:20:20 UTC
+++ crates/herdr-core/tests/distribution.rs
@@ -678,7 +678,11 @@ fn a_machine_of_another_cpu_gets_the_released_build_fo
     odd.bin = odd.root.join("bin/herdr-core"); // no hc there yet
     std::fs::create_dir_all(odd.root.join("fakebin")).unwrap();
     let other = if std::env::consts::ARCH == "aarch64" { "x86_64" } else { "aarch64" };
-    let os = if std::env::consts::OS == "macos" { "Darwin" } else { "Linux" };
+    let os = match std::env::consts::OS {
+        "macos" => "Darwin",
+        "freebsd" => "FreeBSD",
+        _ => "Linux",
+    };
     let uname = odd.root.join("fakebin/uname");
     std::fs::write(&uname, format!("#!/bin/sh\necho '{os} {other}'\n")).unwrap();
     std::fs::set_permissions(&uname, std::os::unix::fs::PermissionsExt::from_mode(0o755)).unwrap();
