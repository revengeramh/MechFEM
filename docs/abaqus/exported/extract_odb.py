# Abaqus Python (also compatible with the 2023 Python 2.7 runtime).
from odbAccess import openOdb
import json
import sys

job=sys.argv[-1]
odb=openOdb(path=job+'.odb',readOnly=True)
f=odb.steps['LINEAR_STATIC'].frames[-1]
out={}
for name in ['U','RF','UR','RM']:
    if name in f.fieldOutputs:
        rows={}
        for value in f.fieldOutputs[name].values:
            rows[str(value.nodeLabel)]=[float(x) for x in value.data]
        out[name]=rows
odb.close()
print('MECHFEM_RESULT '+json.dumps(out,sort_keys=True))
