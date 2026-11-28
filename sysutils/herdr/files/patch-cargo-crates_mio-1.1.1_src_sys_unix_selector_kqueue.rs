--- cargo-crates/mio-1.1.1/src/sys/unix/selector/kqueue.rs.orig	2026-11-07 14:21:08 UTC
+++ cargo-crates/mio-1.1.1/src/sys/unix/selector/kqueue.rs
@@ -728,7 +728,6 @@
             ))]
             libc::NOTE_EXIT_DETAIL,
             libc::NOTE_PDATAMASK,
-            libc::NOTE_PCTRLMASK,
             #[cfg(any(
                 target_os = "dragonfly",
                 target_os = "freebsd",
