"""Reopen the complete district and check scale before five Cycles proofs.

Run in Blender through tools/slot. Sampled relief and plaques are added to the studio only.
"""
from math import isfinite
from pathlib import Path
import sys

import bpy as b
from mathutils import Vector

root = Path(__file__).resolve().parents[2]
target = root / '.work/haiyun-render'
target.mkdir(parents=True, exist_ok=True)
sys.path.insert(0, str(root / 'art/source'))
import fabricate as f

b.ops.wm.open_mainfile(filepath=str(root / 'art/SM_Haiyun.blend'),
                       load_ui=False, use_scripts=False)
scene = b.context.scene
assert scene.unit_settings.scale_length == 1
assert all(any(o.name.startswith('H'+str(i)+('_OpenLobby' if i==10 else '_Lobby')) for o in scene.objects) for i in range(1,17))
assert sum(o.name.startswith('Passage_') for o in scene.objects)==2
for ob in scene.objects:
    assert ob.type == 'MESH'
    assert len(ob.data.vertices) and all(slot.material for slot in ob.material_slots)
    assert all(isfinite(v) for row in ob.matrix_world for v in row)
    assert ob.scale[:] == (1, 1, 1)
print('Reopened', len(scene.objects), 'objects,',len(b.data.meshes),'meshes', flush=True)
# Local terrain for preview only. The game uses the native Siming mesh.
import json
survey=json.loads((root/'.work/haiyun-ground.json').read_text())
f.register({'Lawn':'769357','Paving':'c8bfad'})
atlas=root/'.work/haiyun-labels.png'
if atlas.exists():
    nt=b.data.materials['HaiyunLetter'].node_tree
    label=nt.nodes.new('ShaderNodeTexImage')
    label.image=b.data.images.load(str(atlas))
    nt.links.new(label.outputs['Color'],nt.nodes['Principled BSDF'].inputs['Base Color'])
g=survey['grid']
n=len(g[0])
verts=[(-960+4*i,-1664-4*j,h) for i,row in enumerate(g) for j,h in enumerate(row)]
faces=[(k,k+1,k+n+1,k+n) for k in range(n*(len(g)-1)) if k%n!=n-1]
mesh=b.data.meshes.new('Slope')
mesh.from_pydata(verts,[],faces)
mesh.materials.append(b.data.materials['Lawn'])
o=b.data.objects.new('Slope',mesh)
f.coll('Studio').objects.link(o)
base=f.Batch()
for site in survey['sites']:
    base.box('Paving',site['x']-.7,-site['z'],site['y']-.038,site['depth']+6,site['width']+6,.091)
base.finish('Paths','Studio')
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
    ('front',(-32,-2008,23.5),(9,-2008,22.4),32),
    ('detail',(-8.5,-2012,17.6),(1,-2008,18.2),32),
    ('oblique',(-853,-2232,168),(-694,-1988,25),31),
    ('overview',(-128,-2226,183),(26,-2148,14),17),
    ('rear',(34,-2036,24),(8,-2008,22),26)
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
