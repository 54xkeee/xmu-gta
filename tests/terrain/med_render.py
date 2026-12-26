"""Reopen the submitted medical campus and render four Cycles proof views."""
from pathlib import Path
import sys
import json
import bpy as b
from mathutils import Vector

root = Path.cwd()
sys.path.insert(0,str(root/'art/source'))
import fabricate as f

target = root/'.work/med-render'
target.mkdir(exist_ok=True)
b.ops.wm.open_mainfile(filepath=str(root/'art/XA_MedBio.blend'),
                       load_ui=False, use_scripts=False)
scene = b.context.scene
assert scene.unit_settings.scale_length == 1
assert all(any(obj.name.startswith(prefix) for obj in scene.objects)
           for prefix in ('OBS_', 'AL_', 'ZJ_', 'HC_', 'SW_'))
f.register(dict(ProofLawn='87a26c',ProofRoad='84827e',ProofPaths='c1b8a2'))
profile=json.loads((root/'.work/med-proof.json').read_text())
for obj in scene.objects:
    obj.location.z+=profile['grades'][obj.name.split('_')[0]]
bch=f.Batch()
verts=profile['vertices']
n=profile['n']
faces=[(i,i+n,i+n+1,i+1) for i in range(len(verts)-n) if i%n!=n-1]
bch.add('ProofLawn',verts,faces)
bch.slots.extend(['ProofRoad','ProofPaths'])
bch.mi[:]=[profile['slots'][i] for i,_,_,_ in faces]
bch.finish('Hillside','Studio')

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
sun.rotation_euler=Vector((.78,.47,-1)).to_track_quat('-Z','Y').to_euler()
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
h=profile['grades']['OBS']
views = [
    ('front',(-96,1264.6,h+6.4),(-57,1264.6,h+7.4),36),
    ('detail',(-75,1268.5,h+2.96),(-62,1262,h+3.4),26),
    ('oblique',(-83,1237,h+23),(-57,1264,h+6.83),32),
    ('rear',(-18,1271,h+10),(-57,1265,h+7.45),36),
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
