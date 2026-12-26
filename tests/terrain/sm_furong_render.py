'''Reopen the complete Furong corridor and residences on studio ground.'''
import bpy as b
import sys
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[2]
target=root/'.work/Furong'
target.mkdir(exist_ok=True,parents=True)
b.ops.wm.open_mainfile(filepath=str(root/'art/SM_FurongTunnel.blend'),load_ui=False,use_scripts=False)
scene=b.context.scene
assert sum(o.name.startswith('Bore_') for o in scene.objects)==64
for x,z,h,w,d in [(-191,-962,26.172,65,26),(-122,-1968,19.734,65,25),(-215,-590,8.64,64,150),(-57,-694,16.98,146,48),(79,-631,14.99,49,105),(-168,-747,16.89,106,27),(-227,-831,19.98,24,62),(-183,-890,22.09,72,36)]:
    b.ops.mesh.primitive_cube_add(size=1,location=(x,z,h-6))
    b.context.object.dimensions=(w,d,12)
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


views=[
 ('front',(-192.51,-946,29.25),(-191.4,-963,29.15),31),
 ('detail',(-187.3,-957,27.83),(-186.9,-963,27.98),30),
 ('oblique',(-325,-741,88),(-159,-718,18),30),
 ('rear',(-121,-1982,23.25),(-122,-1967,22.83),30)]
select=[]
for name,eye,at,lens in views:
    if select and name not in select:
        continue
    cam.location=eye
    cam.rotation_euler=(Vector(at)-Vector(eye)).to_track_quat('-Z','Y').to_euler()
    cam.data.type='PERSP' if lens else 'ORTHO'
    if lens:
        cam.data.lens=lens
    else:
        cam.data.ortho_scale=360
    scene.render.filepath=str(target / f'blender-{name}.png')
    b.ops.render.render(write_still=True)
    print('Rendered',name,flush=True)
