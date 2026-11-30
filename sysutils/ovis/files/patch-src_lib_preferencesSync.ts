--- src/lib/preferencesSync.ts.orig	2026-11-28 00:00:00 UTC
+++ src/lib/preferencesSync.ts
@@ -8,7 +8,7 @@ import { mirrorPalette, SHARED_SETTING_KEYS, type PreferencesChange, type Prefe
 import { ApiError, fetchPreferences, PreferencesConflictError, savePreferences } from "./api.ts";
 import { rebasePreferenceList } from "./preferencesList.ts";
 import { DEFAULT_THEME } from "./themes.ts";
-import { sanitizeSettings, sharedSettings, useSettings, type Settings } from "./settings.ts";
+import { DEFAULT_SETTINGS, sanitizeSettings, sharedSettings, useSettings, type Settings } from "./settings.ts";
 import { currentPaneMutes, setPaneMutes, subscribePaneMutes } from "./paneMutes.ts";
 import { currentSidebarPins, loadSharedPins, saveSharedPins, setSidebarPins, subscribeSidebarPins } from "./sidebarPins.ts";
 import { attachmentTabLabel, currentTabLabels, setTabLabels, subscribeTabLabels } from "./tabLabels.ts";
@@ -284,7 +284,13 @@ export function usePreferencesSync(enabled: boolean): PreferencesSync {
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
     const startedOver = kept !== null && (remote.revision < kept.revision || (kept.stateId !== undefined && remote.state_id !== undefined && remote.state_id !== kept.stateId));
