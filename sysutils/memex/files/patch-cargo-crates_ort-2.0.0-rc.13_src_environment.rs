--- cargo-crates/ort-2.0.0-rc.13/src/environment.rs.orig	2026-11-28 09:22:19.669849000 -0500
+++ cargo-crates/ort-2.0.0-rc.13/src/environment.rs	2026-11-28 09:22:28.795736000 -0500
@@ -81,12 +81,12 @@
 // `CreateEnv` once throughout the lifetime of the process, *even if* the last env was `ReleaseEnv`'d. So once all
 // `Session`s fell out of scope, if you ever tried to create another one, you'd crash. Grand.
 #[cfg_attr(any(target_os = "linux", target_os = "android"), unsafe(link_section = ".text.exit"))]
-unsafe extern "C" fn release_env_on_exit(#[cfg(target_vendor = "apple")] _: *const ()) {
+unsafe extern "C" fn release_env_on_exit(#[cfg(any(target_vendor = "apple", target_os = "freebsd"))] _: *const ()) {
 	G_ENV.lock().take();
 }

 #[used]
-#[cfg(all(not(windows), not(target_vendor = "apple"), not(target_arch = "wasm32")))]
+#[cfg(all(not(windows), not(target_vendor = "apple"), not(target_os = "freebsd"), not(target_arch = "wasm32")))]
 #[unsafe(link_section = ".fini_array")]
 static _ON_EXIT: unsafe extern "C" fn() = release_env_on_exit;
 #[used]
@@ -107,7 +107,7 @@
 // to remove it I guess? So we have to set an atexit handler instead. But normal atexit doesn't work, we need to use
 // __cxa_atexit. And if you register it too early in the program (i.e. in __mod_init_func), it'll fire *after* C++
 // destructors. So we call this after we create the environment instead. This shit took years off my life.
-#[cfg(target_vendor = "apple")]
+#[cfg(any(target_vendor = "apple", target_os = "freebsd"))]
 fn register_atexit() {
 	unsafe extern "C" {
 		static __dso_handle: *const ();
@@ -157,7 +157,7 @@
 		let env = options.create_environment().map(Arc::new)?;
 		*env_lock = Some(Arc::clone(&env));

-		#[cfg(target_vendor = "apple")]
+		#[cfg(any(target_vendor = "apple", target_os = "freebsd"))]
 		register_atexit();

 		Ok(env)
