# MechFEM 1.2.0 — Linux x86_64

- Shared operation registry and generated analysis console through the local
  loopback API / installable web interface.
- Offline planar analysis, local advanced calculations, existing project format
  and bilingual interface preserved.
- Private portable candidate passed real operation-catalogue/mesh and offline
  PWA shutdown, reload and reconnect tests. The cloud candidate requires
  GLIBC 2.38 symbols; final distribution builds must use the release workflow's
  Ubuntu 24.04 environment and report their own measured requirements.

The local server listens on loopback; a public or remote server deployment is
not claimed. See [Linux portable documentation](../docs/linux-portable.md).
