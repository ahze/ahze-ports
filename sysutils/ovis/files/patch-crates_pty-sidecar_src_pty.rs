--- crates/pty-sidecar/src/pty.rs.orig	2026-12-16 21:25:00 UTC
+++ crates/pty-sidecar/src/pty.rs
@@ -19,8 +19,11 @@ fn check(rc: libc::c_int) -> io::Result<libc::c_int> {
 fn termios() -> libc::termios {
     // SAFETY: termios is plain C data, for which all zero bytes is a valid value
     let mut term: libc::termios = unsafe { std::mem::zeroed() };
-    term.c_iflag =
-        libc::ICRNL | libc::IXON | libc::IXANY | libc::IMAXBEL | libc::BRKINT | libc::IUTF8;
+    term.c_iflag = libc::ICRNL | libc::IXON | libc::IXANY | libc::IMAXBEL | libc::BRKINT;
+    #[cfg(not(target_os = "freebsd"))]
+    {
+        term.c_iflag |= libc::IUTF8;
+    }
     term.c_oflag = libc::OPOST | libc::ONLCR;
     term.c_cflag = libc::CREAD | libc::CS8 | libc::HUPCL;
     term.c_lflag = libc::ICANON
@@ -49,7 +53,7 @@ fn termios() -> libc::termios {
     cc[libc::VDISCARD] = 15;
     cc[libc::VMIN] = 1;
     cc[libc::VTIME] = 0;
-    #[cfg(target_os = "macos")]
+    #[cfg(any(target_os = "macos", target_os = "freebsd"))]
     {
         cc[libc::VDSUSP] = 25;
         cc[libc::VSTATUS] = 20;
