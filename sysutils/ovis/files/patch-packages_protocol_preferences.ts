--- packages/protocol/preferences.ts.orig	2026-12-22 02:36:57 UTC
+++ packages/protocol/preferences.ts
@@ -14,6 +14,13 @@ export const SHARED_SETTING_KEYS = [
   "claudeLaunchModel", "claudeLaunchEffort", "codexLaunchModel", "codexLaunchEffort",
   "piApprovals", "agentPermissions", "agentModels",
   "restoreLostScreen",
+  "defaultView", "herdrPrefixKeys", "shortcutOverrides", "suggestionChip",
+  "density", "statusIndicators", "sidebarFilter", "sidebarContext", "foldHelpers", "sidebarAgentTree", "sidebarBackgroundWorkspaces",
+  "pcLoad", "agentGroups", "agentGroupSort",
+  "terminalFontSize", "terminalFontFamily", "terminalWheelSpeed", "paneClipboard", "terminalImages", "terminalAttachButton", "codexDrag",
+  "wrapCode", "editTextFiles", "reopenFileOnReturn", "diffStyle", "fileOpen", "filesPanel", "webLinks", "reuseExternalLinkTab",
+  "chatFontSize", "chatFontFamily", "fileFontSize", "fileFontBase", "uiFontSize", "uiFontFamily", "chatWidth", "enterSends",
+  "expandThinking", "foldWork", "composerArtifacts", "composerPasteSend", "composerBtw",
 ] as const;
 export type SharedSettingKey = (typeof SHARED_SETTING_KEYS)[number];
 
