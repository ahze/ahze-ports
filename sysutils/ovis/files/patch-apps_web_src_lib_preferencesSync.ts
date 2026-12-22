--- apps/web/src/lib/preferencesSync.ts.orig	2026-12-16 04:55:00 UTC
+++ apps/web/src/lib/preferencesSync.ts
@@ -10,7 +10,7 @@ import { rebasePreferenceList } from "./preferencesLis
 import { rebasePreferenceList } from "./preferencesList.ts";
 import { DEFAULT_THEME } from "./themes.ts";
 import { sharedSettings } from "./settings.ts";
 import { useSettingsStore } from "./settingsSelectors.ts";
-import type { Settings } from "./settings-model.ts";
+import { DEFAULT_SETTINGS, type Settings } from "./settings-model.ts";
 import { sanitizeSettings } from "./settings-sanitize.ts";
 import { currentPaneMutes, setPaneMutes, subscribePaneMutes } from "./paneMutes.ts";
@@ -323,6 +323,12 @@ export function usePreferencesSync(enabled: boolean):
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
     if (restart || remote.state_id !== undefined) stateId.current = remote.state_id;
     const kept = stored.current;
