# Registry architecture candidate: verification record

Private development candidate, 30 December 2026.
Baseline: published MechFEM 1.1.1 main commit
`ab06e674a7dde3c698a4f0b94bc7ef100baedc43`.

| Evidence | Observed result |
|---|---|
| Python pytest suite, including actual MCP 2.4.1 stdio transport | 567 passed |
| JavaScript numerical, project, and registry request tests | 46 passed |
| Actual Chromium desktop, mobile, Android-composed UI and offline PWA checks | 55 passed; 1 optional screenshot capture skipped |
| Baseline equivalence of complete v1 response envelopes | 24 exact comparisons covering all 23 shipped operations |
| Independent Python/JavaScript planar solver checks | 9 models matched |
| Archived Abaqus comparison | All four benchmark groups completed |
| Source formatter | 92 Python package files passed Ruff format check |
| Source hygiene | No exact duplicates or forbidden signing/build files |
| Fresh Python wheel, extracted outside source tree | 23 operations present; CLI and verification case passed |

Total automated functional tests: **668 passed, 0 failed**.
The skipped browser case produces optional presentation screenshots,
not a functional check.

The extension test adds only a temporary operation definition in the
core, then exercises it through Python, CLI, the actual loopback HTTP
host, Windows and Android Python adapters, actual MCP stdio protocol,
and a real browser using the same PWA and generated generic controls.
The test-only action is not registered in the shipping package.
All original 23 action metadata fields and sampled full JSON responses
match the baseline; no solver equations or tolerances were deliberately
changed. The new metadata describes fields for generic rendering.

The complete 1.1.1 source remains compatible with its old import paths,
project formats, numerical results and specialized UI controls. This
candidate is not published and deliberately retains the original
project version in its private source checkout. It is not a new
installed release.

## Remaining publication gates

Run the actual Windows installer build and verification, Android APK
build/signing and real-device installation, and native Linux portable
build/verification. Re-run the workflow on the intended release branch.
The browser suite tested composed desktop/mobile interfaces and the
local HTTP host in Chromium, not the native Windows WebView2 or a
physical Android ARM device. No public release or branch push has been
performed. Obtain the project owner's explicit approval before public
distribution.
