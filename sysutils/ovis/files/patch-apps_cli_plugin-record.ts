--- apps/cli/plugin-record.ts.orig	2026-12-22 02:36:57 UTC
+++ apps/cli/plugin-record.ts
@@ -64,7 +64,7 @@ function startedAfter(birth: string, time: number): bo
 
 function startedAfter(birth: string, time: number): boolean {
   if (process.platform === "win32") return Number(birth) > time;
-  if (process.platform === "darwin") {
+  if (process.platform === "darwin" || process.platform === "freebsd") {
     // `ps -o lstart` under TZ=UTC, to the second: "Wed Oct 21 17:41:40 2026"
     const [, month, day, clock, year] = birth.split(" ");
     return Date.parse(`${month} ${day} ${year} ${clock} UTC`) > time + 1000;
