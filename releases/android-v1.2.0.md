# MechFEM 1.2.0 — Android

- The Android UI is composed from the shared source and discovers the core
  operation catalogue through the same analysis API as other platforms.
- Sketch supports two-finger pinch zoom with a moving midpoint. Pinching is a
  view-only operation even when drawing or splitting a member is active.
- Existing single-touch drawing, plus/minus buttons, load-table scrolling and
  collision-aware normal-stress labels are preserved.

Universal64: ARM64/x86_64. Legacy32: ARMv7/x86. Android 7.0+ with an updated
System WebView recommended; no Internet permission. Candidate code 12000.
Keep the existing 1.1.x production certificate for in-place upgrades; back up
projects before updating. Users of 1.0.2 or earlier must follow the one-time
signing migration. The unsigned candidate APKs are not installable updates.
Production signing and certificate verification are required before publication.

Verification: shared numerical/UI tests, emulated native core acceptance on
64-bit 16 KB and 32-bit 4 KB builds, and physical Honor 200 confirmation of
pinch zoom, load-case scrolling and normal-stress display in the private test
build. The final candidate archives and ABI/16 KB alignment were checked; the
physical test was not performed on every supported device or ABI.
