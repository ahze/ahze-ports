--- crates/ghostty-vt/build.rs.orig	2026-12-02 21:30:00 UTC
+++ crates/ghostty-vt/build.rs
@@ -26,6 +26,7 @@ fn main() {
         .expect("expected .version in vendor/ghostty/build.zig.zon");
     println!("cargo:rustc-env=GHOSTTY_VERSION={version}");
     println!("cargo:rerun-if-env-changed=ZIG");
+    println!("cargo:rerun-if-env-changed=LIBGHOSTTY_VT_ZIG_SYSTEM_DIR");
 
     let (target, host) = (std::env::var("TARGET").unwrap(), std::env::var("HOST").unwrap());
     let windows = target.contains("windows");
@@ -44,6 +45,9 @@ fn main() {
     // Baseline CPU, never this machine's: hc is copied to other machines
     // (releases, `hc machine add`), whose CPUs may lack this one's features.
     build.current_dir(&src).args(["build", "-Demit-lib-vt", "-Doptimize=ReleaseFast", "-Dcpu=baseline"]);
+    if let Ok(system_dir) = std::env::var("LIBGHOSTTY_VT_ZIG_SYSTEM_DIR") {
+        build.arg("--system").arg(system_dir);
+    }
     if let Some(path) = clean_path {
         build.env("PATH", path);
     }
@@ -81,9 +85,14 @@ fn zig_target(triple: &str) -> String {
 /// `x86_64-linux-musl`, `aarch64-apple-darwin` -> `aarch64-macos`,
 /// `x86_64-pc-windows-msvc` -> `x86_64-windows-msvc`.
 fn zig_target(triple: &str) -> String {
-    let arch = triple.split('-').next().unwrap_or("native");
+    let arch = match triple.split('-').next().unwrap_or("native") {
+        "riscv64gc" => "riscv64",
+        other => other,
+    };
     let os = if triple.contains("apple") {
         "macos"
+    } else if triple.contains("freebsd") {
+        "freebsd"
     } else if triple.contains("windows") {
         "windows"
     } else {
