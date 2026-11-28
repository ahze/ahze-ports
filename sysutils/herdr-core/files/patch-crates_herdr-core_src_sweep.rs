--- crates/herdr-core/src/sweep.rs.orig	2026-11-12 21:20:20 UTC
+++ crates/herdr-core/src/sweep.rs
@@ -52,6 +52,19 @@ fn now() -> u64 {
     (ns(libc::CLOCK_MONOTONIC).min(ns(libc::CLOCK_BOOTTIME)) * ticks / 1_000_000_000) as u64
 }
 
+/// FreeBSD, in microseconds since boot: process starts in `kinfo_proc.ki_start`
+/// are kept as `p_start + boottime`, so subtracting `kern.boottime` recovers
+/// the monotonic uptime clock (`microuptime`) with a small margin for rounding.
+#[cfg(target_os = "freebsd")]
+fn now() -> u64 {
+    let mut t: libc::timespec = unsafe { std::mem::zeroed() };
+    if unsafe { libc::clock_gettime(libc::CLOCK_MONOTONIC, &mut t) } == 0 {
+        ((t.tv_sec as u64) * 1_000_000 + (t.tv_nsec as u64) / 1_000).saturating_sub(100_000)
+    } else {
+        0
+    }
+}
+
 #[cfg(windows)]
 fn now() -> u64 {
     0
@@ -176,6 +189,49 @@ fn environ(pid: i32) -> Option<Vec<u8>> {
 #[cfg(target_os = "macos")]
 fn environ(pid: i32) -> Option<Vec<u8>> {
     crate::foreground::procargs(pid).map(|(_, env)| env)
+}
+
+#[cfg(target_os = "freebsd")]
+fn processes() -> Vec<(i32, i32, u64)> {
+    let boot_us = {
+        let mut tv: libc::timeval = unsafe { std::mem::zeroed() };
+        let mut len = std::mem::size_of::<libc::timeval>();
+        let mib = [libc::CTL_KERN, libc::KERN_BOOTTIME];
+        let ok = unsafe { libc::sysctl(mib.as_ptr(), 2, (&raw mut tv).cast(), &mut len, std::ptr::null(), 0) == 0 };
+        (ok && tv.tv_sec > 0).then(|| (tv.tv_sec as u64) * 1_000_000 + (tv.tv_usec as u64))
+    };
+    let Some(buf) = crate::foreground::sysctl_bytes(&[libc::CTL_KERN, libc::KERN_PROC, libc::KERN_PROC_PROC]) else {
+        return Vec::new();
+    };
+    let size = std::mem::size_of::<libc::kinfo_proc>();
+    buf.chunks_exact(size)
+        .filter_map(|chunk| {
+            let info: libc::kinfo_proc = unsafe { std::ptr::read_unaligned(chunk.as_ptr().cast()) };
+            if info.ki_structsize as usize != size
+                || info.ki_pid <= 0
+                || matches!(info.ki_stat, libc::SZOMB | libc::SIDL)
+            {
+                return None;
+            }
+            let started = match boot_us {
+                Some(b) if info.ki_start.tv_sec > 0 => {
+                    let start_us = (info.ki_start.tv_sec as u64) * 1_000_000 + (info.ki_start.tv_usec as u64);
+                    start_us.saturating_sub(b)
+                }
+                _ => u64::MAX,
+            };
+            Some((info.ki_pid, info.ki_ppid, started))
+        })
+        .collect()
+}
+
+#[cfg(target_os = "freebsd")]
+fn environ(pid: i32) -> Option<Vec<u8>> {
+    if pid <= 0 {
+        return None;
+    }
+    crate::foreground::sysctl_bytes(&[libc::CTL_KERN, libc::KERN_PROC, libc::KERN_PROC_ENV, pid])
+        .filter(|env| !env.is_empty())
 }
 
 #[cfg(all(test, unix))]
