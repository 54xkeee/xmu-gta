"""Build the two runtime levels without rewriting the approved Blender master."""
from pathlib import Path
import sys
import bpy as B
sys.path.insert(0,str(Path(__file__).resolve().parent))
from fabricate import ROOT,Batch,export
from props_sorting import NAME,CENTERS,PAINT

B.ops.wm.open_mainfile(filepath=str(ROOT/'art'/(NAME+'.blend')),load_ui=False,use_scripts=False)
near=B.data.objects[NAME]
# Retain cut lettering and all six feet. The 3 mm presentation bevel can
# be removed before export without changing the footprint or silhouette.
near.modifiers.clear()
far=Batch()
far.box('Frame',0,0,.58,2.08,.51,1.02)
far.box('Cedar',0,0,1.264,2.24,.755,.062,(-.07854,0,0))
for x,c in zip(CENTERS,PAINT):
    far.box(c,x,-.26,.456,.482,.021,.61)
    far.box(c,x,-.26,.999,.49,.02,.082)
    far.box('Liner',x,-.26,.862,.365,.02,.164)
for x in [-1.035,1.035]:far.box('Frame',x,0,1.156,.04,.31,.18)
for x in [-.905,0,.905]:
    for y in [-.18,.18]:far.box('Liner',x,y,.039,.065,.062,.078)
far.finish('SortingFar','Runtime')
(ROOT/'art/exports').mkdir(exist_ok=True)
export(NAME)
