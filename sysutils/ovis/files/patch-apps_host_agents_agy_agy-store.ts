--- apps/host/agents/agy/agy-store.ts.orig	2026-12-22 02:36:57 UTC
+++ apps/host/agents/agy/agy-store.ts
@@ -1,7 +1,7 @@ import { basename, dirname, join } from "node:path";
 /** Agy owns one presence lock for the conversation currently displayed in this process. */
 import { lstatSync, readFileSync, realpathSync, statSync } from "node:fs";
 import { basename, dirname, join } from "node:path";
-import { heldPaths, LOCK, processIdentity } from "./agy-presence.ts";
+import { freebsdArgv, heldPaths, LOCK, processIdentity } from "./agy-presence.ts";
 import type { HerdrPane } from "../../../../packages/protocol/protocol.ts";
 import { paneProcessInfo } from "../../herdr/client.ts";
 import { probeProcess } from "../../platform/process-owner.ts";
@@ -144,7 +144,7 @@ export async function readAgyStore(pane: Pick<HerdrPan
 
 /** The store the pane's Agy holds locked now, read without counting as a visit (agyVisit): for a reader outside Chat. */
 export async function readAgyStore(pane: Pick<HerdrPane, "agent" | "pane_id">, socket?: string): Promise<AgyStore | null> {
-  if (pane.agent !== "agy" || (process.platform !== "linux" && process.platform !== "darwin")) return null;
+  if (pane.agent !== "agy" || (process.platform !== "linux" && process.platform !== "darwin" && process.platform !== "freebsd")) return null;
   try {
     const readOwner = () => agyPaneProcess(pane.pane_id, undefined, undefined, socket);
     const owner = await readOwner();
@@ -169,6 +169,7 @@ function agyProcessArgv(owner: { pid: number; argv?: s
 
 function agyProcessArgv(owner: { pid: number; argv?: string[] | null }): string[] | null {
   if (Array.isArray(owner.argv) && owner.argv.length > 0) return owner.argv;
+  if (process.platform === "freebsd") return freebsdArgv(owner.pid);
   if (process.platform !== "linux") return null;
   try {
     const argv = readFileSync(`/proc/${owner.pid}/cmdline`, "utf8").split("\0").filter(Boolean);
@@ -222,7 +223,7 @@ export async function agyShown(pane: Pick<HerdrPane, "
  * process replaced during the read, or a platform whose locks are not read this way.
  */
 export async function agyShown(pane: Pick<HerdrPane, "agent" | "pane_id">): Promise<{ pid: number; started: string; session: string | null } | undefined> {
-  if (pane.agent !== "agy" || (process.platform !== "linux" && process.platform !== "darwin")) return undefined;
+  if (pane.agent !== "agy" || (process.platform !== "linux" && process.platform !== "darwin" && process.platform !== "freebsd")) return undefined;
   try {
     const owner = await agyPaneProcess(pane.pane_id);
     if (!owner) return undefined;
