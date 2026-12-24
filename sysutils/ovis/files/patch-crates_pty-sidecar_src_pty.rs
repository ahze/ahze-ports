--- crates/pty-sidecar/src/pty.rs.orig	2026-12-22 02:36:57 UTC
+++ crates/pty-sidecar/src/pty.rs
@@ -28,8 +28,11 @@ fn termios() -> libc::termios {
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
@@ -58,7 +61,7 @@ fn termios() -> libc::termios {
     cc[libc::VDISCARD] = 15;
     cc[libc::VMIN] = 1;
     cc[libc::VTIME] = 0;
-    #[cfg(target_os = "macos")]
+    #[cfg(any(target_os = "macos", target_os = "freebsd"))]
     {
         cc[libc::VDSUSP] = 25;
         cc[libc::VSTATUS] = 20;
