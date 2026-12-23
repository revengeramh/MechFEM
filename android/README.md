# MechFEM for Android 1.0.2

The mobile edition of MechFEM, with local, offline model solving, bilingual interface, touch-friendly sketch and result views, searchable full-screen guidance, project files, on-device English OCR and Android print/PDF support. The source snapshot is derived from the common Windows/Python 1.0.2 source; it contains the composed mobile assets and the exact common solver source for reproducibility.

## Install

[Official Android release](https://github.com/revengeramh/MechFEM/releases/tag/android-v1.0.2). Android 7.0+ (API 24), a maintained Android System WebView recommended.

- **universal64.apk**: ARM64 and x86-64 (modern phones/tablets and compatible emulators).
- **legacy32.apk**: ARMv7 and x86 (older 32-bit devices).

These are independently signed, equivalent-feature packages with the same application ID. Choose the architecture supported by the device. Neither APK is distributed through Google Play at present. Keep Play Protect enabled; if an explicit harmful-app warning appears, stop installation and report it. Check the release's SHA-256 digests.

Fonts: import your own licensed B Nazanin and Times New Roman TTF files from the in-app Fonts settings. Font files are not distributed. Windows installer updates and online vision are not supported on Android. The app has no INTERNET permission; explicit support links open external apps.

## Build from source

Requirements: JDK 17, Android SDK 35 + build tools 35.0.0, Gradle 8.10.2, Chaquopy 17.2.0. Install Python 3.13 for the 64-bit variant and Python 3.11 for the 32-bit variant. Set ANDROID_HOME / your SDK path, then from this directory:

```sh
gradle :app:assembleRelease
# Legacy devices:
gradle :app:assembleRelease -PmechfemLegacy=true
# Optional Python executable override:
gradle :app:assembleRelease -PmechfemPython=/absolute/path/to/python3.13
```

Builds are unsigned by default. Sign only with your own protected key; never commit credentials. The official distributed Android APKs are signed using the project's dedicated certificate. For modern and legacy variants the selected Python and NumPy versions differ (3.13/2.3.2 and 3.11/1.26.2); engineering code remains identical. Dependencies are downloaded from official repositories. Install debug builds only for development; debug packages cannot update the release app.

## Verification and scope

439 upstream Python tests passed on both supported host Python/NumPy configurations; 43 numerical Node tests passed. Mobile Chromium integration checked six display sizes, both languages, help and navigation, font import rendering, results and export, and used the real solver via a test bridge. An earlier candidate was tested on Honor 200 and the owner approved RC2. Native execution on all supported combinations has not been verified. APK signatures and archive/architecture checks are not Google approval. See [Validation](../VALIDATION.md) and [Theory](../docs/theory.md).

The solver is educational/research software, not a certified structural design tool. Use independent numerical verification, consistent units and applicable engineering standards before relying on a result.

Version 1.0.2 adds a pointwise longitudinal stress contour and a vertically accessible result workspace on phones and tablets, including landscape. The native APKs retain the existing application ID and release certificate.
