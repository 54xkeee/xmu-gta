"""From root, tools/slot blender -b -t 3 --disable-autoexec --python-exit-code 1
-P tests/arch/siming_core_render.py. Optional: -- front detail oblique rear
"""
from pathlib import Path
import sys
import bpy as b
from mathutils import Vector

root = Path(__file__).resolve().parents[2]
output = root / '.work/sm-qunxian-songen'
output.mkdir(parents=True, exist_ok=True)
b.ops.wm.open_mainfile(filepath=str(root / 'art/SM_QunxianSongen.blend'),
                       load_ui=False, use_scripts=False)
scene = b.context.scene
for ob in scene.objects:
    assert ob.type == 'MESH' and ob.data.vertices and all(s.material for s in ob.material_slots)
for mat in b.data.materials:
    if not mat.name.startswith(('Campus','Siming')):
        continue
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bs = nodes.get('Principled BSDF')
    tone = nodes.new('ShaderNodeVertexColor')
    tone.layer_name = 'Tone'
    color = nodes.new('ShaderNodeMixRGB')
    color.blend_type = 'MULTIPLY'
    color.inputs[0].default_value = 1
    color.inputs[1].default_value = bs.inputs['Base Color'].default_value
    links.new(tone.outputs[0], color.inputs[2])
    links.new(color.outputs[0], bs.inputs['Base Color'])
    if mat.name.startswith('CampusGlass'):
        bs.inputs['Roughness'].default_value = .21
    if mat.name.startswith('SimingLettering'):
        color.inputs[1].default_value = (.19, .123, .09, 1)

# Solid plinths and neutral surround solely for studio lighting.
def ground(x,y,h,width,depth,color):
    b.ops.mesh.primitive_cube_add(location=(x,y,h-10))
    floor=b.context.object
    floor.dimensions=(width,depth,20)
    mat=b.data.materials.new('Backdrop')
    mat.diffuse_color=(*color,1)
    floor.data.materials.append(mat)

import json
plan=json.loads((root/'src/scene/simingCore.json').read_text())
for key,x,z,a,L,D,*_ in plan['wings']:
    ground(x,-z,plan['levels'][key],L+8,D+8,(.34,.36,.34))
    b.context.object.rotation_euler.z=a
ground(-79.5,-174.5,plan['levels']['statue'],60,81,(.38,.38,.34))
b.context.object.rotation_euler.z=-2.02
ground(-67,-343,plan['levels']['square'],22,22,(.42,.43,.39))
ground(0,0,-.02,63,92,(.42,.42,.39))
ground(-63,-513,-.86,206,229,(.16,.32,.31))
ground(-47,-202,-.91,2200,2200,(.26,.32,.22))
world = scene.world = b.data.worlds.new('Daylight')
world.use_nodes = True
nodes, links = world.node_tree.nodes, world.node_tree.links
sky = nodes.new('ShaderNodeTexEnvironment')
sky.image = b.data.images.load(str(root/'public/materials/sky-day.webp'))
links.new(sky.outputs[0], nodes['Background'].inputs[0])
nodes['Background'].inputs[1].default_value = 1.15
b.ops.object.light_add(type='SUN', location=(75,150,90))
sun=b.context.object
sun.data.angle=.13
sun.data.energy=3.35
sun.data.color=(1,.91,.78)
b.ops.object.camera_add()
cam=scene.camera=b.context.object
cam.data.clip_start=.025
cam.data.clip_end=1800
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
    ('front',(-101,-163,10),(-51,-187,10),21),
    ('detail',(-72,-185,4.73),(-60,-188,6.19),24),
    ('oblique',(-162,-541,155),(31,-396,37),0),
    ('rear',(-29,-183,8),(-49,-199,10),23),
]
select=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
for name,eye,at,lens in views:
    if select and name not in select:
        continue
    sun.rotation_euler=Vector((-.65 if name=='rear' else .61,.58,-1)).to_track_quat('-Z','Y').to_euler()
    cam.location=eye
    cam.rotation_euler=(Vector(at)-Vector(eye)).to_track_quat('-Z','Y').to_euler()
    cam.data.type='PERSP' if lens else 'ORTHO'
    if lens:
        cam.data.lens=lens
    else:
        cam.data.ortho_scale=234
    scene.render.filepath=str(output / f'blender-{name}.png')
    b.ops.render.render(write_still=True)
