--- apps/host/platform/process-owner.ts.orig	2026-12-16 04:55:00 UTC
+++ apps/host/platform/process-owner.ts
@@ -67,7 +67,7 @@ function birthValue(pid: number): Pick<ProcessBirth, "
       const boot = readFileSync("/proc/sys/kernel/random/boot_id", "utf8").trim();
       return ticks && boot ? { value: `${boot}:${ticks}` } : null;
     }
-    if (process.platform === "darwin") {
+    if (process.platform === "darwin" || process.platform === "freebsd") {
       const ps = Bun.spawnSync(["/bin/ps", "-o", "lstart=", "-p", String(pid)], {
         stdin: "ignore", stdout: "pipe", stderr: "ignore", timeout: 2000, env: { ...process.env, LC_ALL: "C", TZ: "UTC" },
       });
@@ -106,6 +106,7 @@ const BIRTH_FORMS: Record<string, (value: string) => b
 const BIRTH_FORMS: Record<string, (value: string) => boolean> = {
   linux: (value) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}:\d+$/.test(value),
   darwin: (value) => parseLstart(value) === value,
+  freebsd: (value) => parseLstart(value) === value,
   win32: (value) => /^\d+$/.test(value),
 };
 
