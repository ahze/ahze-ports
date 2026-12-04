--- src/lib/preferencesSync.ts.orig	2026-12-04 22:55:00 UTC
+++ src/lib/preferencesSync.ts
@@ -9,5 +9,5 @@ import { rebasePreferenceList } from "./preferencesLis
 import { rebasePreferenceList } from "./preferencesList.ts";
 import { DEFAULT_THEME } from "./themes.ts";
-import { sanitizeSettings, sharedSettings, useSettings, type Settings } from "./settings.ts";
+import { DEFAULT_SETTINGS, sanitizeSettings, sharedSettings, useSettings, type Settings } from "./settings.ts";
 import { currentPaneMutes, setPaneMutes, subscribePaneMutes } from "./paneMutes.ts";
 import { currentSidebarPins, loadSharedPins, saveSharedPins, setSidebarPins, subscribeSidebarPins } from "./sidebarPins.ts";
@@ -308,7 +308,13 @@ export function usePreferencesSync(enabled: boolean):
     if (before && !loadedRef.current && remote.revision <= before.revision) {
       for (const [key, value] of Object.entries(before.settings)) {
         if (same(local.settings[key as SharedSettingKey], value)) delete base.current.settings[key as SharedSettingKey];
       }
     }
+    if (!loadedRef.current) {
+      for (const key of SHARED_SETTING_KEYS) {
+        if (key === "palette" || key in remote.settings) continue;
+        if (!same(local.settings[key], DEFAULT_SETTINGS[key])) delete base.current.settings[key];
+      }
+    }
     revision.current = remote.revision;
     const kept = stored.current;
