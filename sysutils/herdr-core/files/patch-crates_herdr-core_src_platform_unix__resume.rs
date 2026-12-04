--- crates/herdr-core/src/platform/unix_resume.rs.orig	2026-12-02 21:30:00 UTC
+++ crates/herdr-core/src/platform/unix_resume.rs
@@ -96,6 +96,60 @@ pub(crate) fn resume_process(pid: u32) -> ProcessState
     })
 }
 
+#[cfg(target_os = "freebsd")]
+pub(crate) fn resume_process(pid: u32) -> ProcessState {
+    let Ok(raw_pid) = i32::try_from(pid) else { return ProcessState::Unknown };
+    if raw_pid <= 0 {
+        return ProcessState::Gone;
+    }
+    let mib = [libc::CTL_KERN, libc::KERN_PROC, libc::KERN_PROC_PID, raw_pid];
+    let mut info: libc::kinfo_proc = unsafe { std::mem::zeroed() };
+    let mut len = std::mem::size_of::<libc::kinfo_proc>();
+    let rc = unsafe { libc::sysctl(mib.as_ptr(), 4, (&raw mut info).cast(), &mut len, std::ptr::null(), 0) };
+    if rc != 0 {
+        return if io::Error::last_os_error().raw_os_error() == Some(libc::ESRCH) {
+            // Respect security.bsd.see_other_uids: if kill(0) sees it (or EPERM), do not treat as Gone.
+            if unsafe { libc::kill(raw_pid, 0) } != 0
+                && io::Error::last_os_error().raw_os_error() == Some(libc::ESRCH)
+            {
+                ProcessState::Gone
+            } else {
+                ProcessState::Unknown
+            }
+        } else {
+            ProcessState::Unknown
+        };
+    }
+    if len == 0 {
+        return ProcessState::Gone;
+    }
+    if len < std::mem::size_of::<libc::kinfo_proc>()
+        || info.ki_structsize as usize != std::mem::size_of::<libc::kinfo_proc>()
+    {
+        return ProcessState::Unknown;
+    }
+    if matches!(info.ki_stat, libc::SZOMB | libc::SIDL) {
+        return ProcessState::Gone;
+    }
+    let mut boot: libc::timeval = unsafe { std::mem::zeroed() };
+    let mut boot_len = std::mem::size_of::<libc::timeval>();
+    let boot_mib = [libc::CTL_KERN, libc::KERN_BOOTTIME];
+    if unsafe { libc::sysctl(boot_mib.as_ptr(), 2, (&raw mut boot).cast(), &mut boot_len, std::ptr::null(), 0) } != 0
+        || boot.tv_sec <= 0
+        || info.ki_start.tv_sec < 0
+        || info.ki_start.tv_usec < 0
+    {
+        return ProcessState::Unknown;
+    }
+    let boot_us = (boot.tv_sec as u64) * 1_000_000 + (boot.tv_usec as u64);
+    let start_us = (info.ki_start.tv_sec as u64) * 1_000_000 + (info.ki_start.tv_usec as u64);
+    ProcessState::Alive(ResumeProcess {
+        identity: Identity { pid, start: start_us.saturating_sub(boot_us) },
+        parent: u32::try_from(info.ki_ppid).unwrap_or(0),
+        user: info.ki_uid.to_string(),
+    })
+}
+
 pub(crate) fn resume_shell(shell: &[String], helper: &Path, file: &Path, first: bool) -> Option<Vec<String>> {
     let exe = shell.first()?;
     let name = Path::new(exe).file_name()?.to_str()?;
