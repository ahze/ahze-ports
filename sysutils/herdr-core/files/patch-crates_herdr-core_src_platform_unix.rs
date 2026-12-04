--- crates/herdr-core/src/platform/unix.rs.orig	2026-12-02 21:30:00 UTC
+++ crates/herdr-core/src/platform/unix.rs
@@ -213,7 +213,7 @@ pub fn rename_noreplace(from: &Path, to: &Path) -> io:
     use std::os::unix::ffi::OsStrExt;
     let from = CString::new(from.as_os_str().as_bytes())?;
     let to = CString::new(to.as_os_str().as_bytes())?;
-    #[cfg(not(target_os = "macos"))]
+    #[cfg(not(any(target_os = "macos", target_os = "freebsd")))]
     let result = unsafe {
         libc::syscall(
             libc::SYS_renameat2,
@@ -224,6 +224,16 @@ pub fn rename_noreplace(from: &Path, to: &Path) -> io:
             libc::RENAME_NOREPLACE,
         )
     };
+    #[cfg(target_os = "freebsd")]
+    let result = unsafe {
+        libc::renameat2(
+            libc::AT_FDCWD,
+            from.as_ptr(),
+            libc::AT_FDCWD,
+            to.as_ptr(),
+            libc::RENAME_NOREPLACE,
+        )
+    };
     #[cfg(target_os = "macos")]
     let result = unsafe { libc::renamex_np(from.as_ptr(), to.as_ptr(), libc::RENAME_EXCL) };
     if result == 0 { Ok(()) } else { Err(io::Error::last_os_error()) }
@@ -412,7 +422,7 @@ fn socket_is_live(path: &Path, abstract_socket: bool)
     let length =
         (std::mem::offset_of!(libc::sockaddr_un, sun_path) + prefix + name.len() + usize::from(!abstract_socket))
             as libc::socklen_t;
-    #[cfg(target_os = "macos")]
+    #[cfg(any(target_os = "macos", target_os = "freebsd"))]
     {
         address.sun_len = length as u8;
     }
@@ -590,7 +600,8 @@ pub async fn exited(child: &mut tokio::process::Child)
     let _ = tokio::task::spawn_blocking(move || {
         loop {
             let mut info: libc::siginfo_t = unsafe { std::mem::zeroed() };
-            let done = unsafe { libc::waitid(libc::P_PID, pid, &mut info, libc::WEXITED | libc::WNOWAIT) } == 0;
+            let done =
+                unsafe { libc::waitid(libc::P_PID, pid as libc::id_t, &mut info, libc::WEXITED | libc::WNOWAIT) } == 0;
             if done || io::Error::last_os_error().raw_os_error() != Some(libc::EINTR) {
                 return;
             }
@@ -690,8 +701,21 @@ pub fn boot_id() -> io::Result<Option<String>> {
         }
         Ok(Some(value.into()))
     }
-    #[cfg(not(target_os = "macos"))]
+    #[cfg(target_os = "freebsd")]
     {
+        let mib = [libc::CTL_KERN, libc::KERN_BOOTTIME];
+        let mut tv: libc::timeval = unsafe { std::mem::zeroed() };
+        let mut size = std::mem::size_of::<libc::timeval>();
+        if unsafe { libc::sysctl(mib.as_ptr(), 2, (&raw mut tv).cast(), &mut size, std::ptr::null(), 0) } != 0 {
+            return Err(io::Error::last_os_error());
+        }
+        if tv.tv_sec <= 0 {
+            return Err(io::Error::other("boot identity is empty"));
+        }
+        Ok(Some(format!("{}.{:06}", tv.tv_sec, tv.tv_usec)))
+    }
+    #[cfg(not(any(target_os = "macos", target_os = "freebsd")))]
+    {
         let value = std::fs::read_to_string("/proc/sys/kernel/random/boot_id")?;
         let value = value.trim();
         if value.is_empty() {
@@ -836,7 +860,12 @@ impl Pty {
 
     /// The process group in the foreground (a shell's job), or -1.
     pub fn foreground(&self) -> i32 {
-        unsafe { libc::tcgetpgrp(self.master.as_raw_fd()) }
+        let fg = unsafe { libc::tcgetpgrp(self.master.as_raw_fd()) };
+        #[cfg(target_os = "freebsd")]
+        if fg >= 100_000 {
+            return -1;
+        }
+        fg
     }
 
     /// The program's group, plus whatever group is in the foreground.
@@ -845,7 +874,7 @@ impl Pty {
         // Read the foreground group before signaling the session leader: an
         // interactive shell handling SIGHUP reclaims the PTY via TIOCSPGRP
         // before exiting. Only the current foreground group is escalated.
-        let fg = unsafe { libc::tcgetpgrp(self.master.as_raw_fd()) };
+        let fg = self.foreground();
         if fg > 0 && fg != sid {
             self.signaled_foreground.store(fg, Ordering::Relaxed);
         }
@@ -870,7 +899,7 @@ impl Pty {
         // master reader sees EOF (`!still_open`) even while that stopped job
         // is still alive; still wake the foreground group we signaled.
         let candidates = if still_open {
-            [sid, unsafe { libc::tcgetpgrp(self.master.as_raw_fd()) }, signaled_fg]
+            [sid, self.foreground(), signaled_fg]
         } else {
             [0, 0, signaled_fg]
         };
