"""Reopen the complete district and check scale before four Cycles proofs.

Run in Blender through tools/slot. Neutral studio ground only. All pads use
the source datum. The game applies the road grade and paints the paths.
"""
from math import isfinite
from pathlib import Path
import sys

import bpy as b
from mathutils import Vector

root = Path(__file__).resolve().parents[2]
target = root / '.work/nanguang-render'
target.mkdir(parents=True, exist_ok=True)
sys.path.insert(0, str(root / 'art/source'))
import fabricate as f

b.ops.wm.open_mainfile(filepath=str(root / 'art/NanguangLife.blend'),
                       load_ui=False, use_scripts=False)
scene = b.context.scene
assert scene.unit_settings.scale_length == 1
assert all(any(ob.name.endswith('Residence'+str(i)) for ob in scene.objects)
           for i in range(1,9))
for ob in scene.objects:
    assert ob.type == 'MESH'
    assert len(ob.data.vertices) and all(slot.material for slot in ob.material_slots)
    assert all(isfinite(v) for row in ob.matrix_world for v in row)
    assert ob.scale[:] == (1, 1, 1)
print('Reopened', len(scene.objects), 'objects,',len(b.data.meshes),'meshes', flush=True)
# Mirror the engine's automatic glTF vertex-colour multiplication in
# Cycles. The optional atlas is drawn by the game's CanvasText code.
paint = b.data.materials['NanguangPaint'].node_tree
tones = paint.nodes.new('ShaderNodeVertexColor')
tones.layer_name = 'Tone'
paint.links.new(tones.outputs['Color'], paint.nodes['Principled BSDF'].inputs['Base Color'])
atlas = root / '.work/signs.png'
if atlas.exists():
    board = b.data.materials['NanguangSign'].node_tree
    labels = board.nodes.new('ShaderNodeTexImage')
    labels.image = b.data.images.load(str(atlas))
    board.links.new(labels.outputs['Color'], board.nodes['Principled BSDF'].inputs['Base Color'])

f.register({'Lawn':'82945c','Path':'c7c3b4','Clay':'935542'})
ground = f.Batch()
ground.box('Lawn',300,140,-.14,2000,2000,.24)
for x in (307,342,377):
    ground.box('Path',x,93 if x<377 else 64,-.106,6,186 if x<377 else 128,.2)
    for w in [21,32,86,97,150,161]:
        if x == 377 and w>128:
            continue
        ground.box('Clay',x,w,-.102,6,.12,.2)
ground.box('Path',312,241,-.109,42,126,.2)
ground.box('Path',365,298,-.106,34,50,.2)
ground.finish('Siting plane','Studio')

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
    ('front',(268,90,11.3),(311,90,9.2),23),
    ('detail',(305,96,2.1),(311,91,2.46),24),
    ('oblique',(110,-80,288),(334,154,0),0),
    ('rear',(337,60,7.5),(323,89,7.7),22),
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
        cam.data.ortho_scale=378
    scene.render.filepath=str(target / f'blender-{name}.png')
    b.ops.render.render(write_still=True)
    print('Rendered',name,flush=True)
