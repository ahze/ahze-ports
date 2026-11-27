--- server/owner-guard.ts.orig	2026-11-27 00:00:00 UTC
+++ server/owner-guard.ts
@@ -30,20 +30,20 @@ export interface WindowsGuardCalls {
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
 const LOCKFILE_FAIL_IMMEDIATELY = 1, ERROR_LOCK_VIOLATION = 33;
 const INVALID_HANDLE = 0xffff_ffff_ffff_ffffn;

 const flockSymbol = { args: [FFIType.i32, FFIType.i32], returns: FFIType.i32 } as const;
 const errnoSymbol = { args: [], returns: FFIType.ptr } as const;
 function posixLibrary(path: string): Omit<PosixGuardCalls, "close"> {
-  const { symbols } = process.platform === "darwin"
+  const { symbols } = process.platform === "darwin" || process.platform === "freebsd"
     ? dlopen(path, { flock: flockSymbol, __error: errnoSymbol })
     : dlopen(path, { flock: flockSymbol, __errno_location: errnoSymbol });
   const location = "__error" in symbols ? symbols.__error : symbols.__errno_location;
