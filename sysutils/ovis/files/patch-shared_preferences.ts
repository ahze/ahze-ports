--- shared/preferences.ts.orig	2026-12-04 22:55:00 UTC
+++ shared/preferences.ts
@@ -13,6 +13,13 @@ export const SHARED_SETTING_KEYS = [
   "usageGlance", "usageOrder", "usageHidden", "claudeLaunchMode", "codexLaunchMode",
   "claudeLaunchModel", "claudeLaunchEffort", "codexLaunchModel", "codexLaunchEffort", "agentBrowserTools",
   "builtInBrowser", "browserBlockedSites", "agentBrowser", "agentHarnessTool", "piApprovals", "agentPermissions", "agentModels",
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
