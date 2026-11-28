--- scripts/plugin.ts.orig	2026-11-28 00:00:00 UTC
+++ scripts/plugin.ts
@@ -441,6 +441,6 @@ function startedAfter(birth: string, time: number): bo
 function startedAfter(birth: string, time: number): boolean {
   if (process.platform === "win32") return Number(birth) > time;
-  if (process.platform === "darwin") {
+  if (process.platform === "darwin" || process.platform === "freebsd") {
     // `ps -o lstart` under TZ=UTC, to the second: "Wed Oct 21 17:41:40 2026"
     const [, month, day, clock, year] = birth.split(" ");
     return Date.parse(`${month} ${day} ${year} ${clock} UTC`) > time + 1000;
