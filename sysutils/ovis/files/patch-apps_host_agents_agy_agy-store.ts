--- apps/host/agents/agy/agy-store.ts.orig	2027-01-01 00:00:00 UTC
+++ apps/host/agents/agy/agy-store.ts
@@ -2,7 +2,7 @@ import { basename, dirname, join } from "node:path";
 import { lstatSync, realpathSync, statSync } from "node:fs";
 import { basename, dirname, join } from "node:path";
 import { verifiedAgyResume } from "./agy-resume-stream.ts";
-import { heldPaths, LOCK, processIdentity } from "./agy-presence.ts";
+import { freebsdArgv, heldPaths, LOCK, processIdentity } from "./agy-presence.ts";
 import type { HerdrPane } from "../../../../packages/protocol/protocol.ts";
 import { paneProcessInfo } from "../../herdr/client.ts";
 import { argvOf } from "../../platform/linux-process.ts";
@@ -162,7 +162,7 @@ export async function readAgyStore(pane: Pick<HerdrPan
 
 /** The store the pane's Agy holds locked now, read without counting as a visit (agyVisit): for a reader outside Chat. */
 export async function readAgyStore(pane: Pick<HerdrPane, "agent" | "pane_id">, socket?: string, unheld?: (process: string) => void, chat = false): Promise<AgyStore | null> {
-  if (pane.agent !== "agy" || (process.platform !== "linux" && process.platform !== "darwin")) return null;
+  if (pane.agent !== "agy" || (process.platform !== "linux" && process.platform !== "darwin" && process.platform !== "freebsd")) return null;
   try {
     const readOwner = () => agyPaneProcess(pane.pane_id, undefined, undefined, socket);
     const owner = await readOwner();
@@ -194,6 +194,7 @@ function agyProcessArgv(owner: { pid: number; argv?: s
 
 function agyProcessArgv(owner: { pid: number; argv?: string[] | null }): string[] | null {
   if (Array.isArray(owner.argv) && owner.argv.length > 0) return owner.argv;
+  if (process.platform === "freebsd") return freebsdArgv(owner.pid);
   const argv = argvOf(owner.pid)?.filter(Boolean);
   return argv?.length ? argv : null;
 }
