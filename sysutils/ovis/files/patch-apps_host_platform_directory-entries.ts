--- apps/host/platform/directory-entries.ts.orig	2026-12-22 02:36:57 UTC
+++ apps/host/platform/directory-entries.ts
@@ -6,8 +6,9 @@ function openPosix() {
 
 function openPosix() {
   const mac = process.platform === "darwin";
+  const freebsd = process.platform === "freebsd";
   const readName = mac && process.arch === "x64" ? "readdir$INODE64" : "readdir";
-  const errnoName = mac ? "__error" : "__errno_location";
+  const errnoName = mac || freebsd ? "__error" : "__errno_location";
   const open = (library: string) => dlopen(library, {
     opendir: { args: [ptr], returns: ptr },
     closedir: { args: [ptr], returns: int },
@@ -16,16 +17,16 @@ function openPosix() {
   }).symbols;
   let api: ReturnType<typeof open>;
   try {
-    api = open(mac ? "/usr/lib/libSystem.B.dylib" : "libc.so.6");
+    api = open(mac ? "/usr/lib/libSystem.B.dylib" : freebsd ? "libc.so.7" : "libc.so.6");
   } catch (error) {
-    if (mac) throw error;
+    if (mac || freebsd) throw error;
     api = open("libc.so"); // musl
   }
   const read = api[readName];
   const errno = api[errnoName];
   if (!read || !errno) throw new Error("directory iteration is unavailable");
   // d_name follows the inode, offset, record length and type; Darwin also has d_namlen.
-  return { ...api, read, errno, nameOffset: mac ? 21 : 19 };
+  return { ...api, read, errno, nameOffset: mac ? 21 : freebsd ? 24 : 19 };
 }
 
 function openWindows() {
