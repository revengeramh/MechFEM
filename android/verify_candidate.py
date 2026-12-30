"""Check build-produced APK assets and expected architectures, not runtime behavior."""
import argparse
import io
from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parents[1]


def canonical_source_stems():
    package = ROOT / "src/mechfem"
    return ("mobile_engine", *(
        "mechfem/" + p.relative_to(package).with_suffix("").as_posix()
        for p in sorted(package.rglob("*.py"))
    ))


def verify(apk, variant, generated=None):
    expected_abis = {"universal64": {"arm64-v8a", "x86_64"}, "legacy32": {"armeabi-v7a", "x86"}}[variant]
    generated = Path(generated or ROOT / "dist/Android/assets")
    with zipfile.ZipFile(apk) as archive:
        if archive.testzip() is not None:
            raise ValueError("APK archive integrity error")
        names = archive.namelist()
        if len(set(names)) != len(names):
            raise ValueError("Duplicate APK entries")
        assets = {"assets/" + p.relative_to(generated).as_posix():p for p in generated.rglob('*') if p.is_file()}
        if not assets or 'assets/ui/english.html' not in assets or 'assets/ui/studio.html' not in assets:
            raise ValueError("Generated resources not found")
        for entry, path in assets.items():
            if entry not in names or archive.read(entry) != path.read_bytes():
                raise ValueError(f"APK asset missing or changed: {entry}")
        abis = {name.split('/')[1] for name in names if name.startswith('lib/') and name.endswith('.so')}
        if abis != expected_abis:
            raise ValueError(f"Incorrect ABI set: {abis}; expected {expected_abis}")
        # Chaquopy's source archive is a ZIP inside the APK. Inspect the actual
        # bundled source/bytecode to confirm the common package and host adapter.
        source = 'assets/chaquopy/app.imy'
        if source not in names:
            raise ValueError("Chaquopy application source archive not found")
        with zipfile.ZipFile(io.BytesIO(archive.read(source))) as nested:
            entries = set(nested.namelist())
            for stem in canonical_source_stems():
                if not any(stem+suffix in entries for suffix in ('.py','.pyc')):
                    raise ValueError(f"Canonical source missing from APK: {stem}")
    return len(assets), sorted(abis)


if __name__ == '__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('apk',type=Path)
    p.add_argument('--variant',choices=['universal64','legacy32'],required=True)
    p.add_argument('--generated',type=Path)
    args=p.parse_args()
    count,abis=verify(args.apk,args.variant,args.generated)
    print(f"Verified {count} generated assets, shared Python source and ABIs {abis}; runtime/signature not verified")
