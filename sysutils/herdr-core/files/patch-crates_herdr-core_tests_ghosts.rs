--- crates/herdr-core/tests/ghosts.rs.orig	2026-11-12 21:20:20 UTC
+++ crates/herdr-core/tests/ghosts.rs
@@ -31,6 +31,16 @@ fn running(pid: i64) -> bool {
 
 /// Alive and not a zombie.
 fn running(pid: i64) -> bool {
+    #[cfg(target_os = "freebsd")]
+    {
+        let mib = [libc::CTL_KERN, libc::KERN_PROC, libc::KERN_PROC_PID, pid as libc::c_int];
+        let mut info: libc::kinfo_proc = unsafe { std::mem::zeroed() };
+        let mut len = std::mem::size_of::<libc::kinfo_proc>();
+        let ok =
+            unsafe { libc::sysctl(mib.as_ptr(), 4, (&raw mut info).cast(), &mut len, std::ptr::null(), 0) == 0 };
+        return ok && len == std::mem::size_of::<libc::kinfo_proc>() && info.ki_stat != libc::SZOMB;
+    }
+    #[cfg(not(target_os = "freebsd"))]
     match std::fs::read_to_string(format!("/proc/{pid}/stat")) {
         Ok(stat) => !stat.rsplit(')').next().unwrap_or("").trim_start().starts_with('Z'),
         Err(_) => cfg!(target_os = "macos") && pid_alive(pid),
