"""From root, tools/slot blender -b -t 3 --disable-autoexec --python-exit-code 1
-P tests/arch/south_render.py. Optional: -- front detail oblique rear
"""
from pathlib import Path
import sys
import bpy as b
from mathutils import Vector

root = Path(__file__).resolve().parents[2]
output = root / '.work/south'
output.mkdir(parents=True, exist_ok=True)
b.ops.wm.open_mainfile(filepath=str(root / 'art/Campus.blend'),
                       load_ui=False, use_scripts=False)
scene = b.context.scene
with b.data.libraries.load(str(root / 'art/CampusWest.blend'), link=False) as (src, dst):
    dst.objects = src.objects
for ob in dst.objects:
    scene.collection.objects.link(ob)

# Orthographic planimetric units, with the actual terrace offsets from
# elevation(-43,-82), elevation(-53,-190) and elevation(-64,-264).
for ob in scene.objects:
    name = ob.name.removeprefix('Detail_')
    ob.location.z += -.773 if name.startswith('HMC') else (-1.278 if name.startswith('H') else -.52)
    assert ob.type == 'MESH' and ob.data.vertices and all(s.material for s in ob.material_slots)
for mat in b.data.materials:
    if not mat.name.startswith('Campus'):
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
    if mat.name.startswith('CampusInsignia'):
        color.inputs[1].default_value = (.19, .123, .09, 1)

for left, right, height in [(-800, 159, -.52), (159, 225, -.773), (225, 800, -1.278)]:
    b.ops.mesh.primitive_cube_add(location=(0, (left+right)/2, height-.36))
    floor = b.context.object
    floor.dimensions = (1700, right-left, 1)
    mat = b.data.materials.new('Studio paving')
    mat.diffuse_color = (.36, .37, .35, 1)
    floor.data.materials.append(mat)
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
scene.cycles.samples=4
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
    ('front',(19,87.5,7),(-33,87.5,10),16),
    ('detail',(-73,63,2.55),(-84,70,3.26),23),
    ('oblique',(132,44,190),(-74,250,7),0),
    ('rear',(-75,78,4.22),(-55,56.5,6.44),23),
]
select=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
for name,eye,at,lens in views:
    if select and name not in select:
        continue
    sun.rotation_euler=Vector((.65 if name=='rear' else -.61,.58,-1)).to_track_quat('-Z','Y').to_euler()
    cam.location=eye
    cam.rotation_euler=(Vector(at)-Vector(eye)).to_track_quat('-Z','Y').to_euler()
    cam.data.type='PERSP' if lens else 'ORTHO'
    if lens:
        cam.data.lens=lens
    else:
        cam.data.ortho_scale=203
    scene.render.filepath=str(output / f'blender-{name}.png')
    b.ops.render.render(write_still=True)
