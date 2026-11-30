--- cargo-crates/usearch-2.22.0/include/usearch/index_plugins.hpp.orig	2026-11-28 14:15:00 UTC
+++ cargo-crates/usearch-2.22.0/include/usearch/index_plugins.hpp
@@ -854,6 +854,7 @@ class page_allocator_t {
 #if defined(USEARCH_DEFINED_WINDOWS)
         return (byte_t*)(::VirtualAlloc(NULL, count_bytes, MEM_COMMIT | MEM_RESERVE, PAGE_READWRITE));
 #else
-        return (byte_t*)mmap(NULL, count_bytes, PROT_WRITE | PROT_READ, MAP_PRIVATE | MAP_ANONYMOUS, 0, 0);
+        void* result = mmap(NULL, count_bytes, PROT_WRITE | PROT_READ, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
+        return result == MAP_FAILED ? nullptr : (byte_t*)result;
 #endif
     }
