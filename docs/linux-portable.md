# MechFEM Linux x86_64 portable — 1.2.0

This is a portable local-browser/PWA host with Python and NumPy bundled.
No system Python installation or internet connection is necessary to run the
included numerical engine. A compatible contemporary glibc Linux x86_64
system and a browser are required. No administrator permissions or public
server are needed. No Windows, Android, macOS or ARM support is implied by
this particular archive. This is not a native toolkit GUI.

Extract the whole archive into a folder, leaving the executable and
`_internal` together. From that folder:

```sh
sha256sum -c SHA256SUMS
./Start-MechFEM.sh
```

Open the printed 127.0.0.1 URL if your browser does not open automatically.
Use `./Start-MechFEM.sh --no-browser` to print the URL only.
Press Ctrl+C to stop the local host. The offline shell can continue planar
work after the host stops; advanced Python analyses require it. Keep the
same port for local draft storage and offline cache. See the source's
local-web documentation for full capability limits.

The application also exposes the existing CLI without installing Python:

```sh
./Start-MechFEM.sh --cli validate examples/cantilever-tip-load.mfem
./Start-MechFEM.sh --cli solve examples/cantilever-tip-load.mfem
./Start-MechFEM.sh --cli verify
```

This is an unsigned portable build, not a certification or system installer. SHA-256 checks identify
accidental changes, not authenticity. The build host is x86_64 Debian with
glibc 2.41; compatibility with other Linux distributions has not been
established. B Nazanin and Times New Roman are not redistributed. The UI
uses those fonts if installed locally. Third-party notices are included;
see included notices and upstream licenses.

## Build recipe

On the target Linux build environment, install Python, NumPy and PyInstaller
(and binutils for the ELF report). The development build used Python
3.12.16, NumPy 2.5.5, PyInstaller 6.22.3 and hooks-contrib 2026.11.
From the source root, in that build environment:

```sh
python linux/build_portable.py --output /path/to/new-output-directory
```

The recipe builds the common UI once, includes its integrity manifest,
includes the available dependency license texts, and hashes the package.
The measured GLIBC symbol floor is recorded in ELF-REQUIREMENTS.json if
readelf is available. The recipe is not a guarantee of byte-identical frozen
executables across toolchains or of broad operating-system compatibility.

Version 1.1.0 additionally exposes `MechFEM --cli capabilities` and `MechFEM --cli analyze REQUEST.json`; the packaged executable was exercised with an empty environment and actual static example. The local PWA offline/reconnect test also passed with the new binary. The optional MCP SDK is deliberately excluded from the portable binary; install it in a Python environment using the [MCP guide](mcp.md).
