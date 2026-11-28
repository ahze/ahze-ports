--- distribution/install.sh.orig	2026-11-12 21:20:20 UTC
+++ distribution/install.sh
@@ -22,6 +22,7 @@ case "$(uname -s)" in
 case "$(uname -s)" in
   Linux) os=linux ;;
   Darwin) os=macos ;;
+  FreeBSD) os=freebsd ;;
   *) fail "hc runs on Linux and macOS for now" ;;
 esac
 case "$(uname -m)" in
@@ -33,7 +34,8 @@ sha256() {
 
 sha256() {
   if command -v sha256sum >/dev/null 2>&1; then sha256sum "$1" | cut -d' ' -f1
-  else shasum -a 256 "$1" | cut -d' ' -f1; fi
+  elif command -v shasum >/dev/null 2>&1; then shasum -a 256 "$1" | cut -d' ' -f1
+  else /sbin/sha256 -q "$1"; fi
 }
 
 tmp=$(mktemp -d)
