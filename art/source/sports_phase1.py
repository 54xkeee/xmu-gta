"""Run in Blender via tools/slot, then run npm run pack -- sports-phase1.

The stand and track use relative metres on the upper stadium terrace.
The court banks have their own datum. Persist the contact schedule with
the geometry so a changed gate cannot silently keep an old wall.
"""
import json
import sys
from pathlib import Path
import bpy as B

sys.path.insert(0, str(Path(__file__).resolve().parent))
import fabricate as f
import sports_fields as field
import sports_stand as stand

f.clean()
stand.build()
field.build()
root = f.ROOT
(root / 'art/exports').mkdir(exist_ok=True)
path = root / 'art/SportsPhase1.blend'
if path.exists():
    from shutil import copy2
    from time import time_ns
    backup = root / '.work/sports-backup'
    backup.mkdir(parents=True, exist_ok=True)
    copy2(path, backup / f'{time_ns()}.blend')

schedule = {
    'aisles': stand.AISLES,
    'ramps': stand.RAMPS,
    'lightColumns': [x for *_, columns in field.BANKS for x in columns],
    'lightRows': field.LIGHT_ROWS,
    'walls': stand.walls() + field.walls(),
}
(root/'src/scene/sports.json').write_text(
    json.dumps(schedule, separators=(',', ':')).replace('],[', '],\n[')+'\n',
    encoding='utf-8')
# The factory workspace can store the machine's file browser directory
# even in an otherwise self-contained procedural scene.
B.context.scene.render.filepath = '//'
for screen in B.data.screens:
    for area in screen.areas:
        for space in area.spaces:
            if space.type == 'FILE_BROWSER' and space.params:
                space.params.directory = b'//'
B.ops.wm.save_as_mainfile(filepath=str(path), compress=True)
B.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
print('SportsPhase1', len(B.context.scene.objects), 'objects,', len(B.data.meshes), 'meshes')
f.export('SportsPhase1')
