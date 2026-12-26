"""Reopen the complete district and check scale before four Cycles proofs.

Run in Blender through tools/slot. Sampled relief and water are added to the studio only.
"""
from math import isfinite
from pathlib import Path
import sys

import bpy as b
from mathutils import Vector

root = Path(__file__).resolve().parents[2]
target = root / '.work/bamin-render'
target.mkdir(parents=True, exist_ok=True)
sys.path.insert(0, str(root / 'art/source'))
import fabricate as f

b.ops.wm.open_mainfile(filepath=str(root / 'art/XA_BaminHill.blend'),
                       load_ui=False, use_scripts=False)
scene = b.context.scene
assert scene.unit_settings.scale_length == 1
assert sum(ob.name.startswith('Swan') for ob in scene.objects)==4
assert sum(ob.name.startswith('Tee') for ob in scene.objects)==30
assert sum(ob.name.startswith('Research') for ob in scene.objects)==8
for ob in scene.objects:
    assert ob.type == 'MESH'
    assert len(ob.data.vertices) and all(slot.material for slot in ob.material_slots)
    assert all(isfinite(v) for row in ob.matrix_world for v in row)
    assert ob.scale[:] == (1, 1, 1)
print('Reopened', len(scene.objects), 'objects,',len(b.data.meshes),'meshes', flush=True)
# Repeat the game's topography for the studio proof only. No terrain
# or duplicate lake surface is exported in the architecture GLB.
import json
survey=json.loads((root/'.work/bamin-ground.json').read_text())
f.register({'Lawn':'789755','Water':('428895',.23,.25),'Paving':'d6ceb9'})
def studio(name,points,faces,material):
    mesh=b.data.meshes.new(name)
    mesh.from_pydata(points,[],faces)
    mesh.materials.append(b.data.materials[material])
    o=b.data.objects.new(name,mesh)
    f.coll('Survey').objects.link(o)
grid=survey['grid']
n=len(grid[0])
vertices=[(550+2*i,554+2*j,z) for i,row in enumerate(grid) for j,z in enumerate(row)]
faces=[(k,k+n,k+n+1,k+1) for k in range(n*(len(grid)-1)) if k%n!=n-1]
studio('Surface',vertices,faces,'Lawn')
for water in survey['waters']:
    pts=[(x,w,water['level']) for x,w in water['points']]
    if sum(a*d-b*c for (a,b,_),(c,d,_) in zip(pts,pts[1:]+pts[:1]))<0:
        pts.reverse()
    studio('Water',pts,[tuple(range(len(pts)))],'Water')
batches=f.Batch()
for name,x,w,l,d in [('Engineering',755,951,85,120),('CompositeLab',839,975,61,77),
                     ('BaminYuan',1057,676,20,34),('Lakeside',911.5,786,9,18)]:
    batches.box('Paving',x,w,survey['pads'][name]-.036,l,d,.09)
batches.finish('Paving','Survey')
world = scene.world = b.data.worlds.new('Soft coastal daylight')
world.use_nodes = True
nodes, links = world.node_tree.nodes, world.node_tree.links
bg = nodes['Background']
bg.inputs['Strength'].default_value = .90
coords=nodes.new('ShaderNodeTexCoord')
sep=nodes.new('ShaderNodeSeparateXYZ')
gradient=nodes.new('ShaderNodeValToRGB')
gradient.color_ramp.elements[0].color=(.81,.88,.99,1)
gradient.color_ramp.elements[1].color=(.26,.53,.92,1)
gradient.color_ramp.elements[1].position=.5
links.new(coords.outputs['Generated'],sep.inputs[0])
links.new(sep.outputs['Z'],gradient.inputs[0])
links.new(gradient.outputs[0],bg.inputs['Color'])
b.ops.object.light_add(type='SUN', location=(75,150,90))
sun=b.context.object
sun.data.angle=.105
sun.data.energy=3.35
sun.data.color=(1,.89,.75)
sun.rotation_euler=Vector((.58,-.49,-1)).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add()
cam=scene.camera=b.context.object
cam.data.clip_start=.025
cam.data.clip_end=2200
cam.data.sensor_width=36
scene.render.engine='CYCLES'
scene.cycles.device='CPU'
scene.cycles.samples=2
scene.cycles.max_bounces=2
scene.cycles.use_denoising=True
scene.render.threads_mode='FIXED'
scene.render.threads=3
scene.render.resolution_x=960
scene.render.resolution_y=600
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGB'
scene.render.image_settings.compression=97
scene.render.use_stamp=False
scene.render.use_stamp_filename=False
scene.render.use_stamp_date=False
scene.view_settings.look='AgX - Medium High Contrast'
views = [
    ('front',(607,951,40.4),(754,951,36.9),32),
    ('detail',(944.25,786.95,14.79),(927.58,786.43,13.825),27),
    ('oblique',(554,594,464),(848,889,8),0),
    ('rear',(856,1068,67),(771,949,26),30),
    ('range',(642,1149,19.2),(628,1101,18.65),27)
]
select=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
for name,eye,at,lens in views:
    if select and name not in select:
        continue
    if name=='rear':
        sun.rotation_euler=Vector((-.54,-.36,-1)).to_track_quat('-Z','Y').to_euler()
    cam.location=eye
    cam.rotation_euler=(Vector(at)-Vector(eye)).to_track_quat('-Z','Y').to_euler()
    cam.data.type='PERSP' if lens else 'ORTHO'
    if lens:
        cam.data.lens=lens
    else:
        cam.data.ortho_scale=681
    scene.render.filepath=str(target / f'blender-{name}.png')
    b.ops.render.render(write_still=True)
    print('Rendered',name,flush=True)
