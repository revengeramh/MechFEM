"""Build a Linux portable local-web host (x86_64 only)."""
import argparse
import hashlib
import importlib.metadata as md
import json
from pathlib import Path
import platform
import re
import shutil
import subprocess
import sys
import sysconfig
import tempfile

import launch

ROOT = Path(__file__).resolve().parents[1]
NAME = "MechFEM"


def digest(path):
    with path.open("rb") as stream:
        h=hashlib.sha256()
        for chunk in iter(lambda:stream.read(1024*1024),b""):h.update(chunk)
        return h.hexdigest()


def copy_license(package, target):
    dist=md.distribution(package)
    candidates=[f for f in (dist.files or ()) if ".dist-info/licenses/" in str(f) or
                (".dist-info/" in str(f) and Path(f).name.lower().startswith(("license","copying","notice")))]
    if not candidates:
        raise ValueError(f"No license text found for {package}")
    for f in candidates:
        parts=Path(f).parts
        i=next(i for i,p in enumerate(parts) if p.endswith(".dist-info"))
        rel=Path(*parts[i+1:])
        dst=target/package/rel
        dst.parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(dist.locate_file(f),dst)


def elf_requirements(directory):
    """Report versioned GLIBC requirements; necessary, not sufficient, for compatibility."""
    paths={}
    if shutil.which("readelf"):
        for p in directory.rglob("*"):
            if not p.is_file():continue
            with p.open("rb") as stream:
                if stream.read(4)!=b"\x7fELF":continue
            out=subprocess.run(["readelf","--version-info",str(p)],capture_output=True,text=True,check=True).stdout
            needs=out.split("Version needs section",1)[-1] if "Version needs section" in out else ""
            values=re.findall(r"Name: GLIBC_(\d+(?:\.\d+)+)",needs)
            if values:paths[str(p.relative_to(directory))]=max(values,key=lambda v:tuple(map(int,v.split("."))))
    maximum=max(paths.values(),key=lambda v:tuple(map(int,v.split(".")))) if paths else None
    return {"max_required_glibc_symbol_version":maximum,"elf_files_with_glibc_requirements":len(paths),
            "requirements_by_file":paths,"tested_environment":platform.platform(),
            "scope":"Symbol inspection only; not a cross-distribution execution guarantee."}


def main(argv=None):
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output",type=Path,required=True,help="New output directory (must not exist)")
    parser.add_argument("--private", action="store_true", help="Mark a private development build; not a public release")
    args=parser.parse_args(argv)
    output=args.output.resolve()
    if platform.system()!="Linux" or platform.machine()!="x86_64":
        parser.error("This build recipe is only verified for Linux x86_64")
    if output.exists():
        parser.error("Output already exists; choose a fresh directory")
    with tempfile.TemporaryDirectory(prefix="mechfem-build-") as tmp:
        tmp=Path(tmp);ui=tmp/"ui";ui.mkdir()
        launch.compose(ui)
        manifest=tmp/"ui-integrity.json"
        manifest.write_text(json.dumps({p.name:digest(p) for p in sorted(ui.iterdir())},indent=2))
        command=[sys.executable,"-m","PyInstaller","--noconfirm","--clean","--onedir","--console",
                 "--name",NAME,"--paths",str(ROOT/"src"),
                 "--distpath",str(tmp/"dist"),"--workpath",str(tmp/"work"),"--specpath",str(tmp),
                 "--add-data",str(ui)+":ui","--add-data",str(manifest)+":.",
                 "--exclude-module","matplotlib","--exclude-module","scipy","--exclude-module","pandas",
                 "--exclude-module","pytest","--exclude-module","tkinter","--exclude-module","mcp",str(ROOT/"linux/launch.py")]
        subprocess.run(command,check=True)
        staged=tmp/"dist"/NAME
        licenses=staged/"licenses";licenses.mkdir()
        shutil.copyfile(ROOT/"LICENSE",licenses/"MechFEM-LICENSE.txt")
        python_license=Path(sysconfig.get_path("stdlib"))/"LICENSE.txt"
        if not python_license.is_file():
            raise ValueError("Python runtime license was not found")
        shutil.copyfile(python_license,licenses/"Python-LICENSE.txt")
        for pkg in ("numpy","pyinstaller"):
            copy_license(pkg,licenses)
        # Common bundled Linux shared-object notices from the build distribution.
        # Full public distribution attribution audit remains a release gate.
        system_docs=Path("/usr/share/doc")
        for pkg in ("libzstd1","zlib1g","liblzma5","libbz2-1.0","libffi8","libssl3t64","libexpat1","libuuid1","libgcc-s1","libstdc++6","libsqlite3-0","libncursesw6","libtinfo6"):
            copyright=system_docs/pkg/"copyright"
            if copyright.is_file():shutil.copyfile(copyright,licenses/(pkg+"-copyright.txt"))
        shutil.copytree(ROOT/"examples/projects",staged/"examples")
        shutil.copyfile(ROOT/"docs/linux-portable.md",staged/"README.md")
        elf=elf_requirements(staged)
        (staged/"ELF-REQUIREMENTS.json").write_text(json.dumps(elf,indent=2)+"\n")
        if elf["max_required_glibc_symbol_version"]:
            with (staged/"README.md").open("a",encoding="utf-8") as stream:
                stream.write("\nMeasured required GLIBC symbol version: "+elf["max_required_glibc_symbol_version"]+
                             ". This is a necessary condition, not a distribution support guarantee. See ELF-REQUIREMENTS.json.\n")
        shutil.copyfile(ROOT/"linux/Start-MechFEM.sh",staged/"Start-MechFEM.sh")
        (staged/"Start-MechFEM.sh").chmod(0o755)
        version = re.search(r'^version\s*=\s*"([^"]+)"\s*$', (ROOT/"pyproject.toml").read_text(encoding="utf-8"), re.MULTILINE).group(1)
        metadata={"snapshot":version + ("-architecture-private" if args.private else ""),"platform":platform.platform(),"machine":platform.machine(),
                  "python":platform.python_version(),"numpy":md.version("numpy"),
                  "pyinstaller":md.version("pyinstaller"),"libc":platform.libc_ver(),
                  "uiFiles":len(list(ui.iterdir())),"public":not args.private}
        (staged/"BUILD-INFO.json").write_text(json.dumps(metadata,indent=2)+"\n")
        if args.private:
            with (staged/"README.md").open("a",encoding="utf-8") as stream:
                stream.write("\n**PRIVATE TEST BUILD.** Not a public release or installer.\n")
        (staged/"SHA256SUMS").write_text("".join(
            digest(p)+"  "+str(p.relative_to(staged))+"\n"
            for p in sorted(staged.rglob("*")) if p.is_file() and p.name!="SHA256SUMS"))
        shutil.copytree(staged,output,symlinks=True)
    print(f"Portable package prepared: {output}",flush=True)
    return 0


if __name__=="__main__":
    sys.exit(main())
