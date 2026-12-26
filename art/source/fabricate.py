"""Studio modelling utilities. Each batch is a distinct mesh in the .blend, not a flattened scene.
Design coordinates: X right (north), Y ahead (west), Z vertical. All distances in metres.
"""
from mathutils import Vector, Matrix, Euler
from math import sin, cos, pi, atan2, sqrt, hypot
import bpy as B,bmesh, math, os, random
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
def clean():
 B.ops.wm.read_factory_settings(use_empty=True)
 B.context.scene.unit_settings.system='METRIC'
 B.context.scene.unit_settings.length_unit='METERS'
 B.context.preferences.filepaths.save_version=0
 try:
  B.context.scene.render.engine='BLENDER_EEVEE'
 except TypeError:
  # Blender 4.2–4.5 registers EEVEE under the transitional identifier.
  B.context.scene.render.engine='BLENDER_EEVEE_NEXT'
def rgb(s):
 if isinstance(s,(tuple,list)):return tuple(s)
 return tuple(((v/255+.055)/1.055)**2.4 if v>10 else v/3294.6 for v in bytes.fromhex(s))
def material(name,color,rough=.74,metal=0):
 m=B.data.materials.get(name)
 if m:return m
 m=B.data.materials.new(name)
 if not m.use_nodes:m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF')
 c=(*rgb(color),1)
 m.diffuse_color=c;m.roughness=rough;m.metallic=metal
 bs.inputs['Base Color'].default_value=c
 bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
 m.use_backface_culling=True
 return m
def register(d):
 for name,v in d.items():material(name,*(v if isinstance(v,tuple) else (v,)))
def coll(s):
 c=B.data.collections.get(s)
 if not c:
  c=B.data.collections.new(s)
  B.context.scene.collection.children.link(c)
 return c
def parent(name,collection,loc=(0,0,0)):
 ob=B.data.objects.new(name,None);ob.empty_display_size=.2
 ob.location=loc;coll(collection).objects.link(ob);return ob
def save(name):
 p=ROOT/'art'/f'{name}.blend'
 B.ops.wm.save_as_mainfile(filepath=str(p))
def export(name):
 p=ROOT/'art/exports'/f'{name}.glb'
 p.parent.mkdir(parents=True,exist_ok=True)
 B.ops.export_scene.gltf(filepath=str(p),export_format='GLB',export_apply=True,export_animations=False,export_yup=True,export_extras=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False)
face6=((3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7))
def shell(n):
 return [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
def R(e):
 return Euler(e,'XYZ').to_matrix()
def local(origin=(0,0,0),angle=0):
 return Matrix.Translation(origin)@Matrix.Rotation(angle,4,'Z')
class Batch:
 def __init__(self):
  self.v=[];self.f=[];self.mi=[];self.slots=[];self.c=[];self.sm=[];self.UV={};self.tr=None;self.tone=1.
 def add(self,m,v,f,color=None,smooth=False,uv=None):
  if m not in self.slots:self.slots.append(m)
  k=len(self.v);j=len(self.f)
  if self.tr is not None:v=[self.tr@Vector(q) for q in v]
  self.v.extend(v)
  self.f.extend([tuple(k+i for i in face) for face in f])
  self.mi.extend([self.slots.index(m)]*len(f))
  c=color if color is not None else self.tone
  if isinstance(c,list):self.c.extend(c)
  else:self.c.extend([c]*len(v))
  if smooth:self.sm.extend(range(j,j+len(f)))
  if uv is not None:
   for idx,u in enumerate(uv):self.UV[j+idx]=u
 def box(self,m,x,y,z,w,d,h,e=None,color=None):
  if min(w,d,h)<=0:raise ValueError((m,x,y,z,w,d,h))
  pts=[(a*w/2,b*d/2,c*h/2) for c in (-1,1) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]]
  if e is not None:
   mat=e if isinstance(e,Matrix) else R(e)
   pts=[mat@Vector(v) for v in pts]
  self.add(m,[(x+a,y+b,z+c) for a,b,c in pts],face6,color)
 def prism(self,m,poly,y,d,color=None):
  # X,Z outline, extrusion in Y. Ensure the front points towards -Y.
  if sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(poly,poly[1:]+poly[:1]))<0:poly=poly[::-1]
  n=len(poly)
  self.add(m,[(x,Y,z) for Y in (y-d/2,y+d/2) for x,z in poly],[tuple(range(n)),tuple(reversed(range(n,2*n)))]+[q[::-1] for q in shell(n)],color)
 def lathe(self,m,x,y,profile,n=32,color=None,smooth=True):
  # Zoned column or spindle. Each entry is (height, radius).
  pts=[];faces=[];uv=[]
  for j,(h,r) in enumerate(profile):
   pts.extend([(x+r*cos(i*2*pi/n),y+r*sin(i*2*pi/n),h) for i in range(n)])
   if j:
    k=(j-1)*n
    faces.extend([tuple(i+k for i in f) for f in shell(n)])
    h0,r0=profile[j-1];L=2*pi*max(r,profile[0][1],r0)
    uv.extend([[(i*L/n,h0),((i+1)*L/n,h0),((i+1)*L/n,h),(i*L/n,h)] for i in range(n)])
  self.add(m,pts,faces,color,smooth,uv)
  for j in [0,len(profile)-1]:
   v=pts[j*n:j*n+n]
   self.add(m,v,[tuple(range(n))[::(-1 if j==0 else 1)]],color)
 def tube(self,m,a,b,r,r2=None,n=10,color=None,smooth=True,caps=True):
  a=Vector(a);b=Vector(b);axis=b-a
  if axis.length<1e-6:return
  z=axis.normalized()
  x=z.cross(Vector((0,0,1) if abs(z.z)<.98 else (0,1,0))).normalized()
  y=z.cross(x)
  v=[o+rad*(cos(i*2*pi/n)*x+sin(i*2*pi/n)*y) for o,rad in [(a,r),(b,r2 if r2 is not None else r)] for i in range(n)]
  L=2*pi*r;h=axis.length
  self.add(m,v,shell(n),color,smooth,[[(i*L/n,0),((i+1)*L/n,0),((i+1)*L/n,h),(i*L/n,h)] for i in range(n)])
  if caps:self.add(m,v,[tuple(reversed(range(n))),tuple(range(n,2*n))],color)
 def bar(self,m,a,b,w,d,color=None):
  a=Vector(a);b=Vector(b);axis=b-a
  self.box(m,*((a+b)/2),w,d,axis.length,axis.to_track_quat('Z','Y').to_matrix(),color)
 def arch(self,m,x,z,r,R,y,d,n=24,start=0,arc=pi,gap=0,color=None):
  for i in range(n):
   a=start+arc*i/n+gap;b=start+arc*(i+1)/n-gap
   self.prism(m,[(x+cos(t)*k,z+sin(t)*k) for k,t in [(r,a),(R,a),(R,b),(r,b)]],y,d,color)
 def panel(self,m,pts,uv=None,color=None,smooth=False):
  self.add(m,pts,[tuple(range(len(pts)))],color,smooth,[uv] if uv else None)
 def sphere(self,m,x,y,z,w,d,h,n=14,k=8,e=None,color=None):
  M=R(e) if e else None
  pts=[];faces=[]
  for j in range(k+1):
   b=(j/k-.5)*pi
   for i in range(n):
    a=i*2*pi/n;v=(w*cos(b)*cos(a),d*cos(b)*sin(a),h*sin(b))
    if M:v=M@Vector(v)
    pts.append((v[0]+x,v[1]+y,v[2]+z))
   if j:
    for f in shell(n):
     faces.append(tuple((j-1)*n+i for i in (f[1:] if j==1 else f[:3] if j==k else f)))
  self.add(m,pts,faces,color,True)
 def sweep(self,m,points,radii,n=8,color=None,closed=False,smooth=True,aspect=1):
  points=list(map(Vector,points));pts=[];faces=[];uv=[];x=None;h=0
  N=len(points)
  for j,q in enumerate(points):
   z=(points[(j+1)%N if closed else min(N-1,j+1)]-points[j-1 if closed else max(0,j-1)]).normalized()
   if x is None:x=z.cross(Vector((0,0,1) if abs(z.z)<.95 else (1,0,0))).normalized()
   y=z.cross(x).normalized();x=y.cross(z).normalized()
   r=radii[j] if type(radii) in (list,tuple) else radii
   pts.extend(q+x*cos(2*pi*i/n)*r+y*sin(2*pi*i/n)*r*aspect for i in range(n))
   if j or closed:
    k=(j-1)*n;faces.extend(tuple((k+i)%(n*N) for i in f) for f in shell(n))
    H=h+(q-points[j-1]).length
    u=2*pi*(radii[0] if type(radii) in (list,tuple) else r)
    uv.extend([[(i*u/n,h),((i+1)*u/n,h),((i+1)*u/n,H),(i*u/n,H)] for i in range(n)])
    h=H
  self.add(m,pts,faces,color,smooth,uv)
 def finish(self,name,collection,bevel=0,segments=1,parent=None,uv=True):
  if not len(self.v):return None
  import numpy as np
  mesh=B.data.meshes.new(name)
  mesh.from_pydata(self.v,[],self.f);mesh.update()
  for n in self.slots:
   mat=B.data.materials.get(n)
   if not mat:raise Exception('unregistered: '+n)
   mesh.materials.append(mat)
  mesh.polygons.foreach_set('material_index',np.asarray(self.mi,dtype=np.int32))
  if self.sm:
   vals=np.zeros(len(mesh.polygons),dtype=bool);vals[self.sm]=True
   mesh.polygons.foreach_set('use_smooth',vals)
  if uv:
   layer=mesh.uv_layers.new(name='Metres')
   # Box projection is only used on planar faces. Turned stone and curved trims have continuous UVs.
   pos=np.array(self.v,dtype='f');norm=np.empty(3*len(mesh.polygons),dtype='f')
   mesh.polygons.foreach_get('normal',norm);norm=norm.reshape((-1,3))
   idx=np.empty(len(mesh.loops),dtype=np.int32);mesh.loops.foreach_get('vertex_index',idx)
   count=np.array([len(f) for f in self.f])
   side=np.repeat(np.abs(norm).argmax(axis=1),count)
   uvout=np.stack([np.where(side==0,pos[idx,1],pos[idx,0]),np.where(side==2,pos[idx,1],pos[idx,2])],axis=1)
   off=count.cumsum()-count
   for j,vs in self.UV.items():uvout[off[j]:off[j]+count[j]]=vs
   layer.data.foreach_set('uv',uvout.reshape(-1))
  if any(a!=1 for a in self.c):
   vcol=mesh.color_attributes.new(name='Tone',type='BYTE_COLOR',domain='POINT')
   vals=np.asarray([(*((v,v,v) if isinstance(v,(float,int)) else v),1) for v in self.c],dtype='f')
   vcol.data.foreach_set('color',vals.reshape(-1));mesh.color_attributes.active_color=vcol
  obj=B.data.objects.new(name,mesh);coll(collection).objects.link(obj)
  if parent is not None:obj.parent=parent
  if bevel:
   md=obj.modifiers.new("Hand-dressed edges","BEVEL");md.limit_method='ANGLE';md.angle_limit=.61;md.width=bevel
   md.segments=segments;md.harden_normals=True;md.use_clamp_overlap=True
  return obj
