"""Optional independent DXF interoperability audit (pip install ezdxf==1.4.5)."""
import io
import ezdxf
import numpy as np
from mechfem import write_dxf,read_dxf


def main():
    doc=ezdxf.read(io.StringIO(write_dxf([[0,0],[2,0],[2,1]],[[0,1],[1,2]],unit='mm')))
    audit=doc.audit();assert not audit.errors and not audit.fixes and doc.units==4
    lines=list(doc.modelspace().query('LINE'));assert len(lines)==2
    assert tuple(lines[0].dxf.end)==(2000,0,0) and tuple(lines[1].dxf.end)==(2000,1000,0)
    original=ezdxf.new('R2000',units=4)
    original.modelspace().add_lwpolyline([(0,0),(1000,0),(1000,1000)],close=True)
    s=io.StringIO();original.write(s);r=read_dxf(s.getvalue())
    np.testing.assert_allclose(r['nodes'],[[0,0],[1,0],[1,1]]);assert r['elements']==[[0,1],[1,2],[2,0]]
    print('Independent ezdxf',ezdxf.__version__,'read/write audit passed.')


if __name__=='__main__':main()
