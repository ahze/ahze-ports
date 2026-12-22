--- packages/protocol/preferences.ts.orig	2026-12-16 04:55:00 UTC
+++ packages/protocol/preferences.ts
@@ -13,6 +13,13 @@ export const SHARED_SETTING_KEYS = [
   "usageGlance", "usageSort", "usageSource", "usageOrder", "usageHidden", "claudeLaunchMode", "codexLaunchMode",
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
