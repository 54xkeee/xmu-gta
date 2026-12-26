"""From root, tools/slot blender -b -t 3 --disable-autoexec --python-exit-code 1
-P tests/arch/south_lab_render.py. Optional: -- front detail oblique rear
"""
from pathlib import Path
import sys
import bpy as b
from mathutils import Vector

root = Path(__file__).resolve().parents[2]
output = root / '.work/south-lab'
output.mkdir(parents=True, exist_ok=True)
b.ops.wm.open_mainfile(filepath=str(root / 'art/SouthLab.blend'),
                       load_ui=False, use_scripts=False)
scene = b.context.scene
for ob in scene.objects:
    assert ob.type == 'MESH' and ob.data.vertices and all(s.material for s in ob.material_slots)
for mat in b.data.materials:
    if not mat.name.startswith(('Campus','South')):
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
    if mat.name.startswith('SouthWayfinding'):
        color.inputs[1].default_value = (.19, .123, .09, 1)

# Neutral surround and an asphalt strip solely for studio lighting.
def ground(x,y,h,width,depth,color):
    b.ops.mesh.primitive_cube_add(location=(x,y,h-.5))
    floor=b.context.object
    floor.dimensions=(width,depth,1)
    mat=b.data.materials.new('Backdrop')
    mat.diffuse_color=(*color,1)
    floor.data.materials.append(mat)

ground(-265,92,-2.002,143,136,(.32,.36,.31))
ground(-169,92,-1.5011,48,136,(.29,.36,.30))
ground(-411,336.8,-3.31,91,10,(.114,.124,.137))
ground(-411,336.8,-3.32,91,16,(.36,.34,.31))
ground(-411,336.8,-3.36,1600,1600,(.22,.29,.18))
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
scene.cycles.samples=3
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
    ('front',(-374,93.5,15.1),(-307.4,93.5,10.55),21),
    ('detail',(-426,333.5,-1.77),(-419.4,336.86,-1.77),27),
    ('oblique',(-426,-49,172),(-236,94,5),0),
    ('rear',(-402,337,-.84),(-419.4,336.8,-1.8),31),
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
        cam.data.ortho_scale=227
    scene.render.filepath=str(output / f'blender-{name}.png')
    b.ops.render.render(write_still=True)
