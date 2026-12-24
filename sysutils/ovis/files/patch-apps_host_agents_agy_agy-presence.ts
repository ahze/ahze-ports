--- apps/host/agents/agy/agy-presence.ts.orig	2026-12-22 02:36:57 UTC
+++ apps/host/agents/agy/agy-presence.ts
@@ -1,5 +1,6 @@ import { basename, dirname } from "node:path";
 import { closeSync, constants, opendirSync, openSync, readFileSync, readlinkSync, statSync } from "node:fs";
 import { basename, dirname } from "node:path";
+import { dlopen, FFIType, ptr } from "bun:ffi";
 import { darwinStartTime } from "../../platform/darwin-process.ts";
 
 export const LOCK = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.lock$/i;
@@ -16,6 +17,10 @@ export function processIdentity(pid: number): { starte
     const micros = darwinStartTime(pid);
     return micros === null ? null : { started: `darwin:${micros}` };
   }
+  if (process.platform === "freebsd") {
+    const micros = freebsdStartTime(pid);
+    return micros === null ? null : { started: `freebsd:${micros}` };
+  }
   return null;
 }
 
@@ -26,6 +31,7 @@ export async function heldPaths(pid: number): Promise<
 /** An open but unconfirmed presence file proves neither a session nor an unused start screen. */
 export async function heldPaths(pid: number): Promise<string[] | null> {
   if (process.platform === "darwin") return darwinLocks(pid);
+  if (process.platform === "freebsd") return freebsdLocks(pid);
   if (process.platform !== "linux") return null;
   const dir = opendirSync(`/proc/${pid}/fd`);
   const paths: string[] = [];
@@ -99,6 +105,95 @@ export async function darwinLocks(pid: number, list = 
     const users = await list(["--", name]);
     if (users?.length !== 2 || users[0] !== owner || users[1] !== record || !darwinExclusive(name)) return null;
     paths.push(name);
+  }
+  return paths;
+}
+
+const FREEBSD_CTL_KERN = 1;
+const FREEBSD_KERN_PROC = 14;
+const FREEBSD_KERN_PROC_PID = 1;
+const FREEBSD_KERN_PROC_ARGS = 7;
+const FREEBSD_KINFO_PROC_SIZE = 1088;
+const FREEBSD_KI_START_OFFSET = 336;
+
+let freebsdLibc: ReturnType<typeof openFreeBsdLibc> | undefined;
+
+function openFreeBsdLibc() {
+  return dlopen("libc.so.7", {
+    sysctl: { args: [FFIType.ptr, FFIType.u32, FFIType.ptr, FFIType.ptr, FFIType.ptr, FFIType.u64], returns: FFIType.i32 },
+  }).symbols;
+}
+
+function freebsdStartTime(pid: number): bigint | null {
+  if (!Number.isSafeInteger(pid) || pid <= 0) return null;
+  if (process.arch !== "x64" && process.arch !== "arm64") return null;
+  try {
+    const symbols = freebsdLibc ??= openFreeBsdLibc();
+    const mib = new Int32Array([FREEBSD_CTL_KERN, FREEBSD_KERN_PROC, FREEBSD_KERN_PROC_PID, pid]);
+    const out = new Uint8Array(FREEBSD_KINFO_PROC_SIZE);
+    const size = new BigUint64Array([BigInt(out.byteLength)]);
+    if (symbols.sysctl(ptr(mib), 4, ptr(out), ptr(size), null, 0) !== 0) return null;
+    if (size[0]! < BigInt(FREEBSD_KI_START_OFFSET + 16)) return null;
+    const view = new DataView(out.buffer, out.byteOffset, out.byteLength);
+    const seconds = view.getBigInt64(FREEBSD_KI_START_OFFSET, true);
+    const micros = view.getBigInt64(FREEBSD_KI_START_OFFSET + 8, true);
+    return seconds > 0n && micros >= 0n && micros < 1_000_000n ? seconds * 1_000_000n + micros : null;
+  } catch {
+    return null;
+  }
+}
+
+export function freebsdArgv(pid: number): string[] | null {
+  if (!Number.isSafeInteger(pid) || pid <= 0) return null;
+  try {
+    const symbols = freebsdLibc ??= openFreeBsdLibc();
+    const mib = new Int32Array([FREEBSD_CTL_KERN, FREEBSD_KERN_PROC, FREEBSD_KERN_PROC_ARGS, pid]);
+    const out = new Uint8Array(65536);
+    const size = new BigUint64Array([BigInt(out.byteLength)]);
+    if (symbols.sysctl(ptr(mib), 4, ptr(out), ptr(size), null, 0) !== 0) return null;
+    const length = Number(size[0]!);
+    if (length <= 0) return null;
+    const argv = Buffer.from(out.buffer, out.byteOffset, length).toString("utf8").split("\0").filter(Boolean);
+    return argv.length > 0 ? argv : null;
+  } catch {
+    return null;
+  }
+}
+
+interface ProcstatFileEntry {
+  fd?: number | string;
+  fd_type?: string;
+  fd_flags?: string[];
+  path?: string;
+}
+
+export async function freebsdLocks(pid: number): Promise<string[] | null> {
+  const child = Bun.spawn(["/usr/bin/procstat", "--libxo", "json", "-f", String(pid)], {
+    env: process.env, stdin: "ignore", stdout: "pipe", stderr: "ignore", timeout: 3000,
+  });
+  const text = await new Response(child.stdout).text();
+  if (await child.exited !== 0 || text.length > 2 * 1024 * 1024) return null;
+  let files: ProcstatFileEntry[] | undefined;
+  try {
+    const parsed = JSON.parse(text) as { procstat?: { files?: Record<string, { files?: ProcstatFileEntry[] }> } };
+    files = parsed?.procstat?.files?.[String(pid)]?.files;
+  } catch {
+    return null;
+  }
+  if (!Array.isArray(files) || files.length > 4096) return null;
+  const paths: string[] = [];
+  for (const entry of files) {
+    if (typeof entry.fd !== "number") continue;
+    const path = typeof entry.path === "string" ? entry.path : "";
+    if (!presence(path)) continue;
+    if (entry.fd_type !== "vnode" || !Array.isArray(entry.fd_flags) || !entry.fd_flags.includes("lock_held")) return null;
+    try {
+      const file = statSync(path, { bigint: true });
+      if (!file.isFile() || file.nlink !== 1n || !darwinExclusive(path)) return null;
+    } catch {
+      return null;
+    }
+    paths.push(path);
   }
   return paths;
 }
