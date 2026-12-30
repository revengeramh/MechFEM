"""Real SDK transport tests; optional on Python versions without the MCP extra."""
import asyncio,os,sys
from pathlib import Path
import pytest
mcp=pytest.importorskip('mcp')
from mechfem.mcp_server import create_server

ROOT=Path(__file__).resolve().parents[1]
BEAM=dict(kind='beam',nodes=[[0,0,3,0,0,0],[2,0,0,0,-10,0]],edges=[[0,1,0,0]],section=[200,100,8000,100])


def test_local_stdio_protocol():
    async def exercise():
        env={'PYTHONPATH':os.environ.get('PYTHONPATH',str(ROOT/'src')),'OPENBLAS_NUM_THREADS':'1','MPLCONFIGDIR':os.environ.get('MPLCONFIGDIR','/tmp/mpl-mechfem')}
        p=mcp.StdioServerParameters(command=sys.executable,args=['-m','mechfem','mcp'],cwd=str(ROOT),env=env)
        async with mcp.Client(p,read_timeout_seconds=20) as client:
            tools=(await client.list_tools()).tools
            assert {t.name for t in tools}=={'mechfem_capabilities','mechfem_validate_model','mechfem_analyze','mechfem_verify'}
            assert all(t.annotations.read_only_hint and not t.annotations.destructive_hint and not t.annotations.open_world_hint for t in tools)
            result=await client.call_tool('mechfem_capabilities'); assert not result.is_error
            assert len(result.structured_content['actions'])==23
            result=await client.call_tool('mechfem_validate_model',{'model':BEAM});assert result.structured_content['valid']
            result=await client.call_tool('mechfem_analyze',{'request':{'apiVersion':1,'action':'static','model':BEAM}})
            assert not result.is_error
            assert result.structured_content['result']['displacements'][1][1]==pytest.approx(-10000*2**3/(3*200e9*8e-5))
            result=await client.call_tool('mechfem_verify',{'case':'cantilever-tip'}); assert not result.is_error
            assert result.structured_content['result']['counts']['pass']==3
            result=await client.call_tool('mechfem_analyze',{'request':{'apiVersion':1,'action':'read_file','path':'/etc/passwd'}})
            assert result.is_error
    asyncio.run(exercise())


def test_new_operation_discovered_over_mcp():
    async def exercise():
        env = {
            "PYTHONPATH": os.environ.get("PYTHONPATH", str(ROOT / "src")),
            "OPENBLAS_NUM_THREADS": "1",
        }
        params = mcp.StdioServerParameters(
            command=sys.executable,
            args=[str(ROOT / "tests/registry_probe_host.py"), "--mcp"],
            cwd=str(ROOT),
            env=env,
        )
        async with mcp.Client(params, read_timeout_seconds=20) as client:
            caps = await client.call_tool("mechfem_capabilities")
            assert not caps.is_error
            assert "registry_probe" in caps.structured_content["actions"]
            result = await client.call_tool("mechfem_analyze", {
                "request": {"apiVersion": 1, "action": "registry_probe",
                            "force": 120, "area": 0.02}
            })
            assert not result.is_error
            assert result.structured_content["result"] == {"stress": 6000}

    asyncio.run(exercise())
