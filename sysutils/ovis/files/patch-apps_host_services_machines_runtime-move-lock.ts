--- apps/host/services/machines/runtime-move-lock.ts.orig	2026-12-16 04:55:00 UTC
+++ apps/host/services/machines/runtime-move-lock.ts
@@ -49,16 +49,17 @@ type Flock = { flock(fd: number, operation: number): n
 type Flock = { flock(fd: number, operation: number): number; errno(): number };
 const LOCK_EX = 2, LOCK_NB = 4;
 /** "would block": another holder has it (Linux EAGAIN, macOS EWOULDBLOCK) */
-const WOULD_BLOCK = process.platform === "darwin" ? 35 : 11;
+const WOULD_BLOCK = process.platform === "darwin" || process.platform === "freebsd" ? 35 : 11;
 /** O_CLOEXEC, which node:fs does not name (and Bun 1.4.2 does not add): a program a server starts never holds the lock on */
-const CLOEXEC = process.platform === "darwin" ? 0x0100_0000 : 0o2000000;
+const CLOEXEC = process.platform === "darwin" ? 0x0100_0000 : process.platform === "freebsd" ? 0x0010_0000 : 0o2000000;
 let flockCalls: Flock | null | undefined;
 function flockBinding(): Flock | null {
   if (flockCalls !== undefined) return flockCalls;
   flockCalls = null;
   const libraries = process.platform === "darwin" ? ["/usr/lib/libSystem.B.dylib"]
+    : process.platform === "freebsd" ? ["libc.so.7"]
     : ["libc.so.6", `libc.musl-${process.arch === "arm64" ? "aarch64" : "x86_64"}.so.1`];
-  const errnoAt = process.platform === "darwin" ? "__error" : "__errno_location";
+  const errnoAt = process.platform === "darwin" || process.platform === "freebsd" ? "__error" : "__errno_location";
   for (const library of libraries) {
     try {
       const { symbols } = dlopen(library, { flock: { args: [FFIType.i32, FFIType.i32], returns: FFIType.i32 }, [errnoAt]: { args: [], returns: FFIType.ptr } });
