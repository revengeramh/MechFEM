"""Verification of generated cross-platform assets and the shared engine."""
import hashlib
import importlib.util
import json
from pathlib import Path
import subprocess
import sys

import pytest
from mechfem import _bridge

ROOT = Path(__file__).resolve().parents[1]
MOBILE_SOURCE = ROOT / "android/app/src/main/python"


def load_module(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


@pytest.fixture(scope="module")
def composed(tmp_path_factory):
    destination = tmp_path_factory.mktemp("composed")
    desktop, mobile = destination / "desktop", destination / "mobile"
    subprocess.run([sys.executable, str(ROOT/"windows/compose.py"), "--output", str(desktop)], check=True)
    subprocess.run([sys.executable, str(ROOT/"android/compose.py"), "--output", str(mobile)], check=True)
    return desktop, mobile


def test_single_python_source_and_native_adapters():
    assert {p.name for p in MOBILE_SOURCE.glob("*.py")} == {"mobile_engine.py"}
    assert not (MOBILE_SOURCE / "mechfem").exists()
    assert (ROOT/"src/mechfem/_bridge.py").is_file()
    android_build = (ROOT/"android/app/build.gradle").read_text()
    assert "srcDir(rootProject.file('../src'))" in android_build
    assert "dependsOn(composeAndroidAssets)" in android_build


def test_composed_assets_have_shared_files(composed):
    desktop, mobile = composed
    base, phone = {p.name for p in desktop.iterdir()}, {p.name for p in (mobile/"ui").iterdir()}
    assert phone == base | {"android-mobile.css","android-mobile.js","android-bridge.js"}
    differences = {name for name in base if (desktop/name).read_bytes() != (mobile/"ui"/name).read_bytes()}
    assert differences == {"studio.html","english.html","appearance.js","desktop.js","help.js","help-data.js","photo.js"}
    assert (mobile/"LICENSE").read_bytes() == (ROOT/"LICENSE").read_bytes()
    assert not (ROOT/"android/app/src/main/assets/ui").exists()


def test_mobile_assets_are_deterministic(composed,tmp_path):
    _, mobile = composed
    second=tmp_path/"repeat"
    subprocess.run([sys.executable,str(ROOT/"android/compose.py"),"--output",str(second)],check=True)
    manifest=lambda folder:{str(p.relative_to(folder)):hashlib.sha256(p.read_bytes()).hexdigest() for p in folder.rglob('*') if p.is_file()}
    assert manifest(mobile)==manifest(second)


def test_generated_html_and_help_references(composed):
    import re
    _, mobile = composed
    ui=mobile/"ui"
    for name in ("studio.html","english.html"):
        text=(ui/name).read_text(encoding="utf-8")
        for source in re.findall(r'(?:src|href)="([^"#]+\.(?:js|css))"',text):
            assert (ui/source).is_file(),source
        for asset in ("android-mobile.css","android-bridge.js","android-mobile.js"):
            assert text.count(asset)==1
        assert text.index('src="android-bridge.js"') < text.index('src="appearance.js"')
    help_data=json.loads((ui/"help-data.js").read_text(encoding="utf-8").split('=',1)[1].rstrip()[:-1])
    assert set(help_data)=={"en","fa"}
    assert all(len(help_data[lang])>=30 for lang in help_data)
    assert help_data["en"][0]["title"].startswith("MechFEM for Android")
    assert "اندروید" in help_data["fa"][0]["title"]


@pytest.fixture(scope="module")
def adapters():
    return (load_module('test_windows_adapter',ROOT/'windows/engine.py'),
            load_module('test_android_adapter', MOBILE_SOURCE/'mobile_engine.py'))


def bridge_requests():
    planar={"kind":"beam","nodes":[[0,0,1,0,0,0],[3,0,0,0,-10,0],[6,0,2,0,0,0]],"edges":[[0,1,0,0],[1,2,0,0]],"section":[200,50,8000,100]}
    dyn={"model":planar,"rho":7850,"source":[1,1],"target":[1,1],"frequency":5,"duration":.25,"amplitude":1,"damping":2}
    spatial={"kind":"frame3","nodes":[[0]*9,[4,0,0,2,-3,-12,1,0,0]],"edges":[[0,1]],"fixed":[[1]*6,[0]*6],"section":[200,50,8000,6000,77,9000]}
    truss={"kind":"truss","nodes":[[0,0,1,0,0,0],[2,0,2,20,0,0]],"edges":[[0,1,0,0]],"section":[200,10,1,1]}
    return [dict(dyn, action=action) for action in ("modal","sweep","transient","abaqus_write")] + [
        dict(action="space",model=spatial),dict(action="space_modal",model=spatial,rho=7850,count=6),
        dict(action="buckle",divisions=16,axial=[-100],model=dict(kind="frame",nodes=[[0,0,1,0,0,0],[0,3,4,0,-100,0]],edges=[[0,1,0,0]],section=[200,240,8000,100])),
        dict(action="nonlinear_truss",model=truss,steps=4),
        dict(action="plate",a=1,b=1,E=200,nu=.3,t=10,q=1,nx=4,ny=4,boundary="simply_supported",loading="sine"),
        dict(action="shell",kind="folded",a=1,b=2,E=200,nu=.3,t=30,q=1,nx=2,ny=2,drill=.0001,angle=45),
        dict(action="dxf_write",unit="mm",nodes=[[0,0],[2,3]],elements=[[0,1]]),
    ]


@pytest.mark.parametrize("request_data",bridge_requests(),ids=lambda r:r['action'])
def test_native_adapters_match_shared_results(adapters,request_data):
    windows, android=adapters
    raw=json.dumps(request_data)
    expected=json.loads(_bridge.Engine().respond(raw))
    assert 'error' not in expected,expected
    assert json.loads(windows.Engine().respond(raw))==expected
    assert json.loads(android.respond(raw))==expected


def test_mobile_dxf_read_matches_windows(adapters):
    windows,android=adapters
    req=dict(action="dxf_write",unit="mm",nodes=[[0,0],[2,3]],elements=[[0,1]])
    text=json.loads(windows.Engine().respond(json.dumps(req)))["text"]
    query=json.dumps(dict(action="dxf_read",text=text,unit=None,ignore_unsupported=False))
    assert json.loads(android.respond(query))==json.loads(windows.Engine().respond(query))


def test_mobile_never_exposes_windows_vision(adapters):
    windows,android=adapters
    assert json.loads(android.respond('{"action":"vision"}'))=={"error":"invalid"}
    assert json.loads(_bridge.Engine().respond('{"action":"vision"}'))=={"error":"invalid"}
    assert json.loads(android.respond("{"))=={"error":"invalid"}
    assert json.loads(android.respond(" "*6_000_001))=={"error":"invalid"}


def test_apk_verifier_rejects_missing_shared_module(composed,tmp_path):
    import io,zipfile
    verifier=load_module('verify_candidate',ROOT/'android/verify_candidate.py')
    _, mobile=composed
    apk=tmp_path/'synthetic.apk'
    def make(include_bridge):
        with zipfile.ZipFile(apk,'w') as archive:
            for p in mobile.rglob('*'):
                if p.is_file(): archive.write(p,'assets/'+p.relative_to(mobile).as_posix())
            for abi in ('arm64-v8a','x86_64'):archive.writestr('lib/'+abi+'/python.so',b'unit-test-only')
            inner=io.BytesIO()
            with zipfile.ZipFile(inner,'w') as nested:
                for name in verifier.canonical_source_stems():
                    if not include_bridge and name == 'mechfem/core/registry': continue
                    nested.writestr(name+'.pyc',b'unit-test-only')
            archive.writestr('assets/chaquopy/app.imy',inner.getvalue())
    make(True)
    assert verifier.verify(apk,'universal64',mobile)[1]==['arm64-v8a','x86_64']
    make(False)
    with pytest.raises(ValueError,match='Canonical source missing'):
        verifier.verify(apk,'universal64',mobile)
