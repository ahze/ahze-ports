--- crates/herdr-core/src/platform/unix.rs.orig	2026-11-12 21:20:20 UTC
+++ crates/herdr-core/src/platform/unix.rs
@@ -158,6 +158,6 @@ pub fn rename_noreplace(from: &Path, to: &Path) -> io:
     let from = CString::new(from.as_os_str().as_bytes())?;
     let to = CString::new(to.as_os_str().as_bytes())?;
-    #[cfg(not(target_os = "macos"))]
+    #[cfg(not(any(target_os = "macos", target_os = "freebsd")))]
     let result = unsafe {
         libc::syscall(
             libc::SYS_renameat2,
@@ -168,6 +168,16 @@ pub fn rename_noreplace(from: &Path, to: &Path) -> io:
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
@@ -325,7 +325,7 @@ fn socket_is_live(path: &Path, abstract_socket: bool) 
     let length =
         (std::mem::offset_of!(libc::sockaddr_un, sun_path) + prefix + name.len() + usize::from(!abstract_socket))
             as libc::socklen_t;
-    #[cfg(target_os = "macos")]
+    #[cfg(any(target_os = "macos", target_os = "freebsd"))]
     {
         address.sun_len = length as u8;
     }
@@ -503,7 +503,8 @@ pub async fn exited(child: &mut tokio::process::Child)
     let _ = tokio::task::spawn_blocking(move || {
         loop {
             let mut info: libc::siginfo_t = unsafe { std::mem::zeroed() };
-            let done = unsafe { libc::waitid(libc::P_PID, pid, &mut info, libc::WEXITED | libc::WNOWAIT) } == 0;
+            let done =
+                unsafe { libc::waitid(libc::P_PID, pid as libc::id_t, &mut info, libc::WEXITED | libc::WNOWAIT) } == 0;
             if done || io::Error::last_os_error().raw_os_error() != Some(libc::EINTR) {
                 return;
             }
@@ -603,8 +604,21 @@ pub fn boot_id() -> io::Result<Option<String>> {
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
@@ -744,14 +758,19 @@ impl Pty {
 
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
     pub fn signal(&self, pid: u32, signal: i32) {
+        let fg = self.foreground();
         unsafe {
             libc::killpg(pid as i32, signal);
-            let fg = libc::tcgetpgrp(self.master.as_raw_fd());
             if fg > 0 && fg != pid as i32 {
                 libc::killpg(fg, signal);
             }
