"""Reopen the packed-source stadium and render four unmodified model views.

Run from the project root via tools/slot, with Blender -b -t 3 --disable-autoexec
--python-exit-code 1 -P tests/terrain/sports_render.py. A temporary grass pad,
walks, sky, sun and camera are added for this session only.
"""
from math import cos, sin, pi, isfinite
from pathlib import Path
import sys
import bpy as b
from mathutils import Vector

root = Path(__file__).resolve().parents[2]
if not (root / 'art/SportsPhase1.blend').is_file():
    root = Path.cwd()
target = root / '.work/sports-render'
target.mkdir(parents=True, exist_ok=True)
sys.path.insert(0, str(root / 'art/source'))
import fabricate as f
import sports_stand as stand

b.ops.wm.open_mainfile(filepath=str(root / 'art/SportsPhase1.blend'),
                       load_ui=False, use_scripts=False)
scene = b.context.scene
assert scene.unit_settings.scale_length == 1
assert all(any(ob.name.startswith(label+'_') for ob in scene.objects)
           for label in ('STAND','OVAL','COURT','TENNIS'))
for ob in scene.objects:
    if ob.type != 'MESH':
        continue
    assert len(ob.data.vertices) and all(slot.material for slot in ob.material_slots)
    assert all(isfinite(v) for row in ob.matrix_world for v in row)
    assert ob.scale[:] == (1, 1, 1)
print('Reopened', len(scene.objects), 'objects,',len(b.data.meshes),'meshes', flush=True)

# The model is cut from two separate pads, so the studio plinth must leave
# the sunken lanes and all four down-ramps clear. No geometry is removed.
f.register({'ProofLawn':'98af80', 'ProofPaving':'d4d2c5', 'ProofJoint':'909183'})
ground = f.Batch()
def pad(x0,x1,y0,y1,mat='ProofLawn',z=-.04):
    ground.box(mat,(x0+x1)/2,(y0+y1)/2,z-.15,x1-x0,y1-y0,.30)

pad(-900,1100,-900,1100,z=-3.48)
pad(-900,1100,-900,34)
pad(-900,1100,172,1100)
pad(-900,35.805,34,172)
pad(240.195,1100,34,172)
starts=[35.805]+[x+1.78 for x in stand.RAMPS]
ends=[x-1.78 for x in stand.RAMPS]+[240.195]
for lo,hi in zip(starts,ends):
    pad(lo,hi,34,52,'ProofPaving')
for cx,sgn in ((95.805,-1),(180.195,1)):
    for side in (-1,1):
        for j in range(32):
            def corner(k):
                a=k*pi/64
                return (cx+sgn*60*cos(a),112+side*60*sin(a),-.04)
            v=[corner(j),(cx+sgn*60,112+side*60,-.04),corner(j+1)]
            ground.panel('ProofLawn',v if sgn*side>0 else v[::-1])
pad(35.805,240.195,21,34,'ProofPaving',-.015)
for i in range(68):
    pad(36+i*3,36.022+i*3,21,34,'ProofJoint',-.012)
pad(20,230,176,209,'ProofPaving',-.025)
pad(23,228,213,308,'ProofPaving',-.022)
ground.finish('Apron and turf','Studio')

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
sun.rotation_euler=Vector((.58,-.74,-1)).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add()
cam=scene.camera=b.context.object
cam.data.clip_start=.025
cam.data.clip_end=2200
cam.data.sensor_width=36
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
# A 45 degree plan bearing for the overall shot includes the entire west bank.
views = [
    ('front',(138,92,5.1),(138,53,1.34),32),
    ('detail',(133.63,63.2,-1.53),(135.36,56.11,-.25),24),
    ('oblique',(-207,-172,392),(133,168,0),0),
    ('rear',(77,15,7.2),(112,42,.70),29),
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
        cam.data.ortho_scale=389
    scene.render.filepath=str(target / f'blender-{name}.png')
    b.ops.render.render(write_still=True)
    print('Rendered',name,flush=True)
