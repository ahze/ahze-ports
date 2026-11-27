--- crates/pty-sidecar/src/pty.rs.orig	2026-11-27 00:00:00 UTC
+++ crates/pty-sidecar/src/pty.rs
@@ -18,7 +18,11 @@ fn check(rc: libc::c_int) -> io::Result<libc::c_int> {
 /// node-pty 1.1.0's termios (src/unix/pty.cc), so a program sees the same line discipline under either host.
 fn termios() -> libc::termios {
     let mut term: libc::termios = unsafe { std::mem::zeroed() };
-    term.c_iflag = libc::ICRNL | libc::IXON | libc::IXANY | libc::IMAXBEL | libc::BRKINT | libc::IUTF8;
+    term.c_iflag = libc::ICRNL | libc::IXON | libc::IXANY | libc::IMAXBEL | libc::BRKINT;
+    #[cfg(not(target_os = "freebsd"))]
+    {
+        term.c_iflag |= libc::IUTF8;
+    }
     term.c_oflag = libc::OPOST | libc::ONLCR;
     term.c_cflag = libc::CREAD | libc::CS8 | libc::HUPCL;
     term.c_lflag = libc::ICANON | libc::ISIG | libc::IEXTEN | libc::ECHO | libc::ECHOE | libc::ECHOK | libc::ECHOKE | libc::ECHOCTL;
@@ -40,7 +44,7 @@ fn termios() -> libc::termios {
     cc[libc::VDISCARD] = 15;
     cc[libc::VMIN] = 1;
     cc[libc::VTIME] = 0;
-    #[cfg(target_os = "macos")]
+    #[cfg(any(target_os = "macos", target_os = "freebsd"))]
     {
         cc[libc::VDSUSP] = 25;
         cc[libc::VSTATUS] = 20;
