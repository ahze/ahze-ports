--- src/lib/preferencesSync.ts.orig	2026-12-11 23:35:00 UTC
+++ src/lib/preferencesSync.ts
@@ -8,7 +8,7 @@ import { ApiError, fetchPreferences, PreferencesConfli
 import { ApiError, fetchPreferences, PreferencesConflictError, savePreferences } from "./api.ts";
 import { rebasePreferenceList } from "./preferencesList.ts";
 import { DEFAULT_THEME } from "./themes.ts";
-import { sanitizeSettings, sharedSettings, useSettings, type Settings } from "./settings.ts";
+import { DEFAULT_SETTINGS, sanitizeSettings, sharedSettings, useSettings, type Settings } from "./settings.ts";
 import { currentPaneMutes, setPaneMutes, subscribePaneMutes } from "./paneMutes.ts";
 import { currentSidebarPins, loadSharedPins, saveSharedPins, setSidebarPins, subscribeSidebarPins } from "./sidebarPins.ts";
 import { attachmentTabLabel, currentTabLabels, setTabLabels, subscribeTabLabels } from "./tabLabels.ts";
@@ -322,6 +322,12 @@ export function usePreferencesSync(enabled: boolean):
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
     if (restart || remote.state_id !== undefined) stateId.current = remote.state_id;
     const kept = stored.current;
