--- apps/host/platform/owner-guard.ts.orig	2026-12-22 02:36:57 UTC
+++ apps/host/platform/owner-guard.ts
@@ -33,12 +33,12 @@ export const guardLibrary: { path: string; posix?(call
 }
 
 export const guardLibrary: { path: string; posix?(calls: PosixGuardCalls): PosixGuardCalls; windows?(calls: WindowsGuardCalls): WindowsGuardCalls } = {
-  path: process.platform === "darwin" ? "libSystem.B.dylib" : process.platform === "win32" ? "kernel32.dll" : "libc.so.6",
+  path: process.platform === "darwin" ? "libSystem.B.dylib" : process.platform === "freebsd" ? "libc.so.7" : process.platform === "win32" ? "kernel32.dll" : "libc.so.6",
 };
 
 const LOCK_SH = 1, LOCK_EX = 2, LOCK_NB = 4, LOCK_UN = 8, EINTR = 4;
 /** what flock sets when LOCK_NB finds the lock held (EWOULDBLOCK, which is EAGAIN) */
-const EWOULDBLOCK = process.platform === "darwin" ? 35 : 11;
+const EWOULDBLOCK = process.platform === "darwin" || process.platform === "freebsd" ? 35 : 11;
 const GENERIC_READ_WRITE = 0xc000_0000, FILE_SHARE_READ_WRITE = 3, OPEN_ALWAYS = 4, FILE_ATTRIBUTE_NORMAL = 0x80, LOCKFILE_EXCLUSIVE_LOCK = 2;
 /** opens a link itself, never what it points to, as O_NOFOLLOW does on POSIX: a link planted as a lock file locks nothing elsewhere */
 const FILE_FLAG_OPEN_REPARSE_POINT = 0x0020_0000;
@@ -54,7 +54,7 @@ function posixLibrary(path: string): Omit<PosixGuardCa
 const flockSymbol = { args: [FFIType.i32, FFIType.i32], returns: FFIType.i32 } as const;
 const errnoSymbol = { args: [], returns: FFIType.ptr } as const;
 function posixLibrary(path: string): Omit<PosixGuardCalls, "close"> {
-  const { symbols } = process.platform === "darwin"
+  const { symbols } = process.platform === "darwin" || process.platform === "freebsd"
     ? dlopen(path, { flock: flockSymbol, __error: errnoSymbol })
     : dlopen(path, { flock: flockSymbol, __errno_location: errnoSymbol });
   const location = "__error" in symbols ? symbols.__error : symbols.__errno_location;
