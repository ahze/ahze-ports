--- crates/herdr-core/src/foreground.rs.orig	2026-12-02 21:30:00 UTC
+++ crates/herdr-core/src/foreground.rs
@@ -156,6 +156,75 @@ pub fn procargs(pid: i32) -> Option<(Vec<String>, Vec<
     Some((argv, rest.to_vec()))
 }
 
+#[cfg(target_os = "freebsd")]
+pub(crate) fn sysctl_bytes(mib: &[libc::c_int]) -> Option<Vec<u8>> {
+    for _ in 0..4 {
+        let mut len: libc::size_t = 0;
+        if unsafe { libc::sysctl(mib.as_ptr(), mib.len() as _, std::ptr::null_mut(), &mut len, std::ptr::null(), 0) }
+            != 0
+        {
+            return None;
+        }
+        len += len / 8 + 64;
+        let mut buf = vec![0u8; len];
+        let rc = unsafe {
+            libc::sysctl(mib.as_ptr(), mib.len() as _, buf.as_mut_ptr().cast(), &mut len, std::ptr::null(), 0)
+        };
+        if rc == 0 {
+            buf.truncate(len);
+            return Some(buf);
+        }
+        if std::io::Error::last_os_error().raw_os_error() != Some(libc::ENOMEM) {
+            return None;
+        }
+    }
+    None
+}
+
+#[cfg(target_os = "freebsd")]
+pub(crate) fn process_cwd(pid: i32) -> Option<String> {
+    if pid <= 0 {
+        return None;
+    }
+    let cwd_buf = sysctl_bytes(&[libc::CTL_KERN, libc::KERN_PROC, libc::KERN_PROC_CWD, pid])?;
+    if cwd_buf.len() < std::mem::size_of::<libc::kinfo_file>() {
+        return None;
+    }
+    let kf: libc::kinfo_file = unsafe { std::ptr::read_unaligned(cwd_buf.as_ptr().cast()) };
+    let path: Vec<u8> = kf.kf_path.iter().take_while(|&&c| c != 0).map(|&c| c as u8).collect();
+    if path.is_empty() {
+        return None;
+    }
+    Some(String::from_utf8_lossy(&path).into_owned())
+}
+
+#[cfg(target_os = "freebsd")]
+pub fn about(pid: i32) -> Option<Foreground> {
+    if pid <= 0 {
+        return None;
+    }
+    let proc_buf = sysctl_bytes(&[libc::CTL_KERN, libc::KERN_PROC, libc::KERN_PROC_PID, pid])?;
+    if proc_buf.len() < std::mem::size_of::<libc::kinfo_proc>() {
+        return None;
+    }
+    let info: libc::kinfo_proc = unsafe { std::ptr::read_unaligned(proc_buf.as_ptr().cast()) };
+    if info.ki_structsize as usize != std::mem::size_of::<libc::kinfo_proc>()
+        || matches!(info.ki_stat, libc::SZOMB | libc::SIDL)
+    {
+        return None;
+    }
+    let comm: Vec<u8> = info.ki_comm.iter().take_while(|&&c| c != 0).map(|&c| c as u8).collect();
+    let name = String::from_utf8_lossy(&comm).into_owned();
+    let args_buf = sysctl_bytes(&[libc::CTL_KERN, libc::KERN_PROC, libc::KERN_PROC_ARGS, pid])?;
+    let argv = args_buf
+        .split(|&b| b == 0)
+        .filter(|a| !a.is_empty())
+        .map(|a| String::from_utf8_lossy(a).into_owned())
+        .collect();
+    let cwd = process_cwd(pid)?;
+    Some(Foreground { pid, name, argv, cwd })
+}
+
 fn shell_root(root: &Foreground) -> bool {
     // Command and script wrappers can share their foreground group with a live agent.
     if root.argv.iter().skip(1).any(|arg| {
