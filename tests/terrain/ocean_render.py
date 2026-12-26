"""Reopen the submitted science courts and render four Cycles proof views."""
from pathlib import Path
import sys
import json
import bpy as b
from mathutils import Vector

root = Path.cwd()
sys.path.insert(0,str(root/'art/source'))
import fabricate as f

target = root/'.work/ocean-render'
target.mkdir(exist_ok=True)
b.ops.wm.open_mainfile(filepath=str(root/'art/XA_OceanEco.blend'),
                       load_ui=False, use_scripts=False)
scene = b.context.scene
assert scene.unit_settings.scale_length == 1
assert all(any(obj.name.startswith(prefix) for obj in scene.objects)
           for prefix in ('NCD_', 'XP_', 'ZLQ_', 'JQ_', 'DY_'))
f.register({'ProofLawn':'96a781','ProofWater':('478380',.24,.28),'ProofRoad':'92948d'})
profile=json.loads((root/'.work/dongyuan-proof.json').read_text())
for obj in scene.objects:
    obj.location.z+=profile['grades'].get(obj.name.split('_')[0],0)
bch=f.Batch()
verts=profile['samples']
n=profile['n']
faces=[(i,i+n,i+n+1,i+1) for i in range(len(verts)-n) if i%n!=n-1]
bch.add('ProofLawn',verts,faces)
bch.panel('ProofWater',profile['waterline'][::-1])
def xyz(point):
    x,h,z=point
    return x,-z,h
for rows in profile['spans']:
    for prev,row in zip(rows,rows[1:]):
        bch.panel('ProofRoad',[xyz(prev['left']),xyz(prev['right']),xyz(row['right']),xyz(row['left'])])
bch.mi[:len(faces)]=[2 if profile['roads'][i] else 0 for i,_,_,_ in faces]
bch.finish('Dongyuan terrain','Studio')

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
sun.rotation_euler=Vector((-.73,.45,-1)).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add()
cam=scene.camera=b.context.object
cam.data.clip_start=.025
cam.data.clip_end=2200
cam.data.sensor_width=36
scene.render.engine='CYCLES'
scene.cycles.device='CPU'
scene.cycles.samples=2
scene.cycles.max_bounces=3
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
    ('front',(-272,100,6),(-367,100,6.2),19),
    ('detail',(-191,490,4.45),(-173.6,508,-2.32),32),
    ('oblique',(-491,156,174),(-245,402,7),39),
    ('rear',(-518,116,16),(-371,116,6),24),
]
select=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
for name,eye,at,lens in views:
    if select and name not in select:
        continue
    cam.location=eye
    cam.rotation_euler=(Vector(at)-Vector(eye)).to_track_quat('-Z','Y').to_euler()
    cam.data.type='PERSP' if lens else 'ORTHO'
    if lens:
        cam.data.lens=lens
    else:
        cam.data.ortho_scale=193
    scene.render.filepath=str(target / f'blender-{name}.png')
    b.ops.render.render(write_still=True)
    print('Rendered',name,flush=True)
