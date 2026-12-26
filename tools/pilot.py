"""Model, save, reopen, and render two proof frames, only. Run inside Blender."""
import os,sys,time,math,json
from pathlib import Path
import bpy as B
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(root/'art/source'),str(root/'tools')]
from fabricate import Batch,clean,save,register,export
from budget import metal
out=root/'.work/pilot';out.mkdir(parents=True,exist_ok=True)
args=sys.argv[sys.argv.index('--')+1:]
def mat_floor():
 register(dict(TerraceStone='b4b5b0',WarmJoints='7d776d',StoneBase='666a64'))
 tile=Batch();tile.box('TerraceStone',0,0,-.036,.597,.397,.072)
 obj=tile.finish('Paving sample', 'Pavement', .006,2)
 # Share a single dressed mesh rather than 1000 bevel modifiers.
 B.context.view_layer.objects.active=obj
 B.ops.object.modifier_apply(modifier=obj.modifiers[0].name)
 for x in range(-11,12):
  for y in range(-9,19):
   if x==y==0:continue
   copy=obj.copy(); B.data.collections['Pavement'].objects.link(copy)
   copy.location=(x*.6+.3*(y%2),y*.4,0)
 joint=Batch();joint.box("WarmJoints",0,3,-.099,130,130,.183)
 joint.finish("Mortar",'Pavement')
def model():
 clean()
 register(dict(Reflector=('f7f4e5',.27,.21),Sleeve=('b42522',.35,.49),Steel=('9c9d98',.24,.89),Weld=('616763',.45,.7),Nut=('878988',.27,.82)))
 # Corrosion-resistant inverted U bicycle stand, 60 mm tube with welded flange.
 rack=Batch();R=.157
 for k in [-1,1]:
  x=k*.398
  rack.lathe('Steel',x,0,[(.001,.096),(.014,.096),(.018,.091)],24)
  rack.lathe('Weld',x,0,[(.017,.046),(.022,.037),(.028,.033)],20)
  rack.lathe('Steel',x,0,[(.018,.032),(.67,.032)],24)
  for a in range(4):
   p=x+.071*math.cos(a*math.pi*.5+math.pi/4);q=.071*math.sin(a*math.pi*.5+math.pi/4)
   rack.lathe('Nut',p,q,[(.017,.013),(.021,.013),(.022,.011)],12)
   rack.lathe('Nut',p,q,[(.022,.01),(.035,.01),(.037,.008)],6,smooth=False)
  rack.lathe('Sleeve',x,0,[(.377,.0323),(.38,.033),(.59,.033),(.593,.0323)],24)
  for z in [.407,.497]:
   rack.lathe('Reflector',x,0,[(z,.03335),(z+.06,.03335)],24)
 pts=[]
 for k in [-1,1]:
  for j in range(10):
   a=math.pi/2*(j/9 if k<0 else 1-j/9)
   pts.append((k*(.398-R+R*math.cos(a)),0,.67+R*math.sin(a)))
 rack.sweep('Steel',pts,.032,24)
 rack.finish('Cycle hoop • 60 mm','Cycle rack')
 export('Hoop')
 for n in range(1,4):
  ob=B.data.objects['Cycle hoop • 60 mm'].copy()
  B.data.collections['Cycle rack'].objects.link(ob);ob.location.y=n*.935
 mat_floor()
 scene=B.context.scene
 sky=B.data.worlds.new('Sky');sky.use_nodes=True;scene.world=sky
 sky.node_tree.nodes['Background'].inputs[0].default_value=(.268,.364,.483,1)
 for i,(loc,power,size,col) in enumerate([((-2.8,1,5.6),1150,3.3,(1,.837,.68)),((2.5,-.5,3.4),435,2.2,(.85,.918,1)),((.12,4.25,1.74),335,1.18,(1,.94,.808))]):
  B.ops.object.light_add(type='AREA',location=loc)
  ob=B.context.object;ob.data.energy=power;ob.data.shape='DISK';ob.data.size=size;ob.data.color=col
  ob.rotation_euler=(Vector((0,1.4,.5))-ob.location).to_track_quat('-Z','Y').to_euler()
 B.ops.object.camera_add();scene.camera=B.context.object
 cam=scene.camera
 for frame,(pos,target,lens) in enumerate([((2.19,-2.44,1.36),(0,.873,.35),51),((-.11,-.812,.359),(.375,.014,.122),65)],1):
  cam.location=pos;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
  cam.data.lens=lens;cam.keyframe_insert('location',frame=frame);cam.keyframe_insert('rotation_euler',frame=frame);cam.data.keyframe_insert('lens',frame=frame)
 scene.frame_start=1;scene.frame_end=2;scene.frame_set(1)
 scene.render.engine='CYCLES';scene.cycles.samples=8;scene.cycles.max_bounces=3;scene.cycles.use_denoising=True
 scene.render.resolution_x=640;scene.render.resolution_y=400;scene.render.resolution_percentage=100
 scene.render.image_settings.file_format='PNG';scene.render.filepath='//../.work/pilot/'
 B.ops.wm.save_as_mainfile(filepath=str(root/'art/Calibration.blend'))
if 'model' in args:model()
B.ops.wm.open_mainfile(filepath=str(root/'art/Calibration.blend'),load_ui=False,use_scripts=False)
scene=B.context.scene
pref=B.context.preferences.addons['cycles'].preferences
devices=[]
try:
 pref.compute_device_type='METAL' if sys.platform=='darwin' else 'OPTIX'
 pref.refresh_devices()
 for dev in pref.devices:
  dev.use=dev.type==pref.compute_device_type
  if dev.use:devices.append(dev.name)
except (TypeError,RuntimeError):pass
scene.cycles.device='GPU' if devices and 'cpu' not in args else 'CPU'
if scene.cycles.use_denoising and not scene.cycles.denoiser:
 # Cycles exposes an empty enum when the selected denoiser is unavailable.
 print('PILOT: no matching denoiser; reporting non-denoised timings',flush=True)
 scene.cycles.use_denoising=False
scene.render.threads_mode='FIXED';scene.render.threads=3
# Blender otherwise embeds the absolute .blend path in PNG metadata.
scene.render.use_stamp_filename=False
gpu=metal()
print('PILOT',scene.cycles.device,devices,len(scene.objects),len(B.data.meshes),flush=True)
for n in [1,2]:
 if str(n) not in args:continue
 scene.frame_set(n)
 scene.render.filepath=str(out/f'{n}.png')
 start=time.monotonic()
 B.ops.render.render(write_still=True)
 result=dict(frame=n,engine=scene.render.engine,device=scene.cycles.device,devices=devices,seconds=round(time.monotonic()-start,3),metal_before=gpu,metal_after=metal(),objects=len(scene.objects),meshes=len(B.data.meshes))
 result['denoising']=scene.cycles.denoiser if scene.cycles.use_denoising else None
 (out/f'{n}.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));print('MEASURE',result,flush=True)
