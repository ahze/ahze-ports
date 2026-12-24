--- apps/web/src/lib/preferencesSync.ts.orig	2026-12-22 02:36:57 UTC
+++ apps/web/src/lib/preferencesSync.ts
@@ -11,7 +11,7 @@ import { useSettingsStore } from "./settingsSelectors.
 import { DEFAULT_THEME } from "./themes.ts";
 import { sharedSettings } from "./settings.ts";
 import { useSettingsStore } from "./settingsSelectors.ts";
-import type { Settings } from "./settings-model.ts";
+import { DEFAULT_SETTINGS, type Settings } from "./settings-model.ts";
 import { sanitizeSettings } from "./settings-sanitize.ts";
 import { currentPaneMutes, setPaneMutes, subscribePaneMutes } from "./paneMutes.ts";
 import { currentSidebarPins, loadSharedPins, saveSharedPins, setSidebarPins, subscribeSidebarPins } from "./sidebarPins.ts";
@@ -324,6 +324,12 @@ export function usePreferencesSync(enabled: boolean): 
     if (before && !loadedRef.current && remote.revision <= before.revision) {
       for (const [key, value] of Object.entries(before.settings)) {
         if (same(local.settings[key as SharedSettingKey], value)) delete base.current.settings[key as SharedSettingKey];
+      }
+    }
+    if (!loadedRef.current) {
+      for (const key of SHARED_SETTING_KEYS) {
+        if (key === "palette" || key in remote.settings) continue;
+        if (!same(local.settings[key], DEFAULT_SETTINGS[key])) delete base.current.settings[key];
       }
     }
     revision.current = remote.revision;
