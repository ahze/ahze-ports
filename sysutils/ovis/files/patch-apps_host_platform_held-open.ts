--- apps/host/platform/held-open.ts.orig	2026-12-22 02:36:57 UTC
+++ apps/host/platform/held-open.ts
@@ -69,7 +69,7 @@ export function heldOpenPlatform(platform: NodeJS.Plat
 }
 
 export function heldOpenPlatform(platform: NodeJS.Platform): boolean {
-  return platform === "linux" || platform === "darwin" || platform === "win32";
+  return platform === "linux" || platform === "darwin" || platform === "freebsd" || platform === "win32";
 }
 
 /** The kernel the calls go to, as it is at load: a test that names another platform still runs on this one. */
@@ -89,6 +89,12 @@ export function openHeldDirectory(path: string, walk =
       return new DarwinHeld(openSync(path, DIRECTORY_FLAGS | DARWIN_O_EXEC), true);
     }
   }
+  if (KERNEL === "freebsd") {
+    try { return new FreeBsdHeld(openSync(path, DIRECTORY_FLAGS), walk); } catch (error) {
+      if (!walk) throw error;
+      return new FreeBsdHeld(openSync(path, DIRECTORY_FLAGS | FREEBSD_O_EXEC), true);
+    }
+  }
   return new LinuxHeld(openSync(path, walk ? WALK_FLAGS : DIRECTORY_FLAGS), walk);
 }
 
@@ -339,6 +345,169 @@ class DarwinHeld extends DescriptorHeld {
           return names;
         }
         const name = new CString(entry, DARWIN_DIRENT_NAME_OFFSET).toString();
+        if (name !== "." && name !== "..") names.push(name);
+      }
+    } finally {
+      symbols.closedir(dir);
+    }
+  }
+}
+
+const FREEBSD_O_CLOEXEC = 0x10_0000;
+const FREEBSD_O_EXEC = 0x4_0000;
+const FREEBSD_AT_SYMLINK_NOFOLLOW = 0x200;
+const FREEBSD_ENOENT = 2;
+const FREEBSD_ENOTDIR = 20;
+const FREEBSD_ELOOP = 62;
+const FREEBSD_EISDIR = 21;
+const FREEBSD_F_KINFO = 22;
+const FREEBSD_KINFO_FILE_SIZE = 1392;
+const FREEBSD_KF_PATH_OFFSET = 368;
+const FREEBSD_KF_PATH_SIZE = 1024;
+const FREEBSD_STATFS_SIZE = 2344;
+const FREEBSD_STATFS_FSID_OFFSET = 192;
+const FREEBSD_STATFS_MNTONNAME_OFFSET = 1320;
+const FREEBSD_STATFS_MNTONNAME_LEN = 1024;
+const FREEBSD_DIRENT_NAME_OFFSET = 24;
+const FREEBSD_STAT_SIZE = 224;
+
+function parseFreeBsdStatfs(buf: Buffer): string | null {
+  if (buf.byteLength < FREEBSD_STATFS_MNTONNAME_OFFSET + FREEBSD_STATFS_MNTONNAME_LEN) return null;
+  const fsid0 = buf.readInt32LE(FREEBSD_STATFS_FSID_OFFSET);
+  const fsid1 = buf.readInt32LE(FREEBSD_STATFS_FSID_OFFSET + 4);
+  const nul = buf.indexOf(0, FREEBSD_STATFS_MNTONNAME_OFFSET);
+  const end = nul >= FREEBSD_STATFS_MNTONNAME_OFFSET && nul < FREEBSD_STATFS_MNTONNAME_OFFSET + FREEBSD_STATFS_MNTONNAME_LEN
+    ? nul
+    : FREEBSD_STATFS_MNTONNAME_OFFSET + FREEBSD_STATFS_MNTONNAME_LEN;
+  const mntonname = buf.toString("utf8", FREEBSD_STATFS_MNTONNAME_OFFSET, end);
+  if (mntonname.length === 0) return null;
+  return `${fsid0}:${fsid1}:${mntonname}`;
+}
+
+let freebsdLibc: ReturnType<typeof openFreeBsdLibc> | undefined;
+
+function openFreeBsdLibc() {
+  const symbols = dlopen("libc.so.7", {
+    openat: { args: [FFIType.i32, FFIType.ptr, FFIType.i32], returns: FFIType.i32 },
+    fstatat: { args: [FFIType.i32, FFIType.ptr, FFIType.ptr, FFIType.i32], returns: FFIType.i32 },
+    fcntl: { args: [FFIType.i32, FFIType.i32, FFIType.ptr], returns: FFIType.i32 },
+    fstatfs: { args: [FFIType.i32, FFIType.ptr], returns: FFIType.i32 },
+    dup: { args: [FFIType.i32], returns: FFIType.i32 },
+    fdopendir: { args: [FFIType.i32], returns: FFIType.ptr },
+    readdir: { args: [FFIType.ptr], returns: FFIType.ptr },
+    closedir: { args: [FFIType.ptr], returns: FFIType.i32 },
+    __error: { args: [], returns: FFIType.ptr },
+  }).symbols;
+  return {
+    openat: symbols.openat,
+    fstatat: symbols.fstatat,
+    fcntl: symbols.fcntl,
+    fstatfs: symbols.fstatfs,
+    dup: symbols.dup,
+    fdopendir: symbols.fdopendir,
+    readdir: symbols.readdir,
+    closedir: symbols.closedir,
+    errno: symbols.__error,
+  };
+}
+
+function freebsdErrno(symbols: ReturnType<typeof openFreeBsdLibc>): number {
+  const ptrErr = symbols.errno();
+  if (ptrErr === null) return 0;
+  return new Int32Array(toArrayBuffer(ptrErr, 0, 4))[0] ?? 0;
+}
+
+/** FreeBSD: openat(2) opens through the held descriptor, fcntl(F_KINFO) names it, fstatfs(2) identifies its mount. */
+class FreeBsdHeld extends DescriptorHeld {
+  constructor(fd: number, private readonly walk = false) { super(fd); }
+  override stat(): HeldStat {
+    const symbols = freebsdLibc ??= openFreeBsdLibc();
+    const buf = Buffer.alloc(FREEBSD_STATFS_SIZE);
+    const mountId = symbols.fstatfs(this.fd, buf) === 0 ? parseFreeBsdStatfs(buf) : null;
+    return posixStatToHeld(fstatSync(this.fd, { bigint: true }), mountId);
+  }
+  path(): string | null {
+    const symbols = freebsdLibc ??= openFreeBsdLibc();
+    const kif = Buffer.alloc(FREEBSD_KINFO_FILE_SIZE);
+    kif.writeInt32LE(FREEBSD_KINFO_FILE_SIZE, 0);
+    if (symbols.fcntl(this.fd, FREEBSD_F_KINFO, kif) !== 0) return null;
+    const nul = kif.indexOf(0, FREEBSD_KF_PATH_OFFSET);
+    const end = nul >= FREEBSD_KF_PATH_OFFSET && nul < FREEBSD_KF_PATH_OFFSET + FREEBSD_KF_PATH_SIZE
+      ? nul
+      : FREEBSD_KF_PATH_OFFSET + FREEBSD_KF_PATH_SIZE;
+    const resolved = kif.toString("utf8", FREEBSD_KF_PATH_OFFSET, end);
+    return resolved.length > 0 ? resolved : null;
+  }
+  open(name: string, as: "directory" | "file", walkDir = this.walk): Held {
+    const symbols = freebsdLibc ??= openFreeBsdLibc();
+    const entry = Buffer.from(`${entryName(name)}\0`);
+    const directory = as === "directory";
+    let fd = symbols.openat(this.fd, entry, (directory ? DIRECTORY_FLAGS : FILE_FLAGS) | FREEBSD_O_CLOEXEC);
+    if (fd < 0 && directory && walkDir) fd = symbols.openat(this.fd, entry, DIRECTORY_FLAGS | FREEBSD_O_EXEC | FREEBSD_O_CLOEXEC);
+    if (fd < 0) {
+      const code = freebsdErrno(symbols);
+      const err = new Error(`openat refused ${name}`) as NodeJS.ErrnoException;
+      if (code === FREEBSD_ENOENT) err.code = "ENOENT";
+      else if (code === FREEBSD_ENOTDIR) err.code = "ENOTDIR";
+      else if (code === FREEBSD_ELOOP) err.code = "ELOOP";
+      else if (code === FREEBSD_EISDIR) err.code = "EISDIR";
+      throw err;
+    }
+    return new FreeBsdHeld(fd, directory && walkDir);
+  }
+  override statEntry(name: string): HeldStat | null {
+    const symbols = freebsdLibc ??= openFreeBsdLibc();
+    const entry = Buffer.from(`${entryName(name)}\0`);
+    const st = Buffer.alloc(FREEBSD_STAT_SIZE);
+    if (symbols.fstatat(this.fd, entry, st, FREEBSD_AT_SYMLINK_NOFOLLOW) !== 0) {
+      const code = freebsdErrno(symbols);
+      if (code === FREEBSD_ENOENT || code === FREEBSD_ENOTDIR) return null;
+      throw new Error(`fstatat refused ${name}`);
+    }
+    const dev = st.readBigUInt64LE(0);
+    const ino = st.readBigUInt64LE(8);
+    const links = Number(st.readBigUInt64LE(16));
+    const mode = st.readUInt16LE(24);
+    const kind = mode & 0o17_0000;
+    const uid = st.readUInt32LE(28);
+    const mtimeSec = st.readBigInt64LE(64);
+    const mtimeNsec = st.readBigInt64LE(72);
+    const mtimeNs = mtimeSec * 1_000_000_000n + mtimeNsec;
+    const size = Number(st.readBigInt64LE(112));
+    return {
+      identity: `${dev}:${ino}`,
+      device: String(dev),
+      mountId: null,
+      links,
+      file: kind === 0o10_0000,
+      directory: kind === 0o04_0000,
+      size,
+      mtimeMs: Number(mtimeSec) * 1000 + Number(mtimeNsec) / 1_000_000,
+      mtimeNs,
+      uid,
+    };
+  }
+  override listEntries(): string[] {
+    const symbols = freebsdLibc ??= openFreeBsdLibc();
+    const duped = symbols.dup(this.fd);
+    if (duped < 0) throw new Error("dup failed");
+    const dir = symbols.fdopendir(duped);
+    if (dir === null) {
+      closeSync(duped);
+      throw new Error("fdopendir failed");
+    }
+    const errnoPtr = symbols.errno();
+    const errnoCell = errnoPtr === null ? null : new Int32Array(toArrayBuffer(errnoPtr, 0, 4));
+    const names: string[] = [];
+    try {
+      for (;;) {
+        if (errnoCell !== null) errnoCell[0] = 0;
+        const entry = symbols.readdir(dir);
+        if (entry === null) {
+          if (errnoCell !== null && errnoCell[0] !== 0) throw new Error("readdir failed");
+          return names;
+        }
+        const name = new CString(entry, FREEBSD_DIRENT_NAME_OFFSET).toString();
         if (name !== "." && name !== "..") names.push(name);
       }
     } finally {
