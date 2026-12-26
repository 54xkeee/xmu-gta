"""Furong tunnel. Local +Y goes into the mountain, local +X across it.
The 64 barrel rings share one mesh. Every graphic is an original shape.
"""
import sys
from pathlib import Path
from math import sin,cos,pi,hypot,atan2
from random import Random
from shutil import copy2
from time import time_ns
import bpy as b
sys.path.insert(0,str(Path(__file__).resolve().parent))
import fabricate as f
from campus import MATERIALS,STONE,PLASTER,BRICK,CUT,GLASS,METAL,ROOF,LIGHT,MASON
from fabricate import Batch

GOLD,INK,JADE,RED='FurongGold','FurongInk','FurongFern','FurongRed'
f.clean()
f.register({**MATERIALS, GOLD:'edb537', INK:'144566', JADE:'568638',RED:'cf3226'})
rng=Random(1921)
X,Z=-191.4,962.8
length=hypot(69.4,1004.1)
angle=atan2(-69.4,-1004.1)
grade=(19.739-26.175)/length
step=length/64
def install(key,m,t,turn=0):
    if isinstance(m,Batch):
        ob=m.finish(key,'Furong')
    else:
        ob=b.data.objects.new(key,m)
        f.coll('Furong').objects.link(ob)
    ob.location=(X+69.4*t/length,-Z-1004.1*t/length,26.175+grade*t)
    ob.rotation_euler.z=angle+turn
    return ob.data

ring=Batch()
# Elliptical 8 m vault, 2 m straight spring wall and 2.5 m rise.
for i in range(24):
    a=pi*i/24
    A=pi*(i+1)/24
    p=(4*cos(a),2+2.5*sin(a))
    q=(4*cos(A),2+2.5*sin(A))
    ring.panel(CUT,[(p[0],0,p[1]),(p[0],step,p[1]),(q[0],step,q[1]),(q[0],0,q[1])][::-1])
    for y in [0,step/2]:
        ring.bar(STONE,(p[0]*.993,y,p[1]-.025),(q[0]*.993,y,q[1]-.025),.086,.09)
for s in [-1,1]:
    ring.box(PLASTER,s*4.1,step/2,1,.21,step,2.1)
    ring.box(INK,s*3.97,step/2,.17,.08,step,.34)
    ring.box(METAL,s*.39,step/2,4.3,.05,step,.05)
    ring.box(GOLD,s*3.65,step/2,.012,.078,step,.016)
    for j in range(4):
        ring.box(PLASTER,s*.11,step*(j+.5)/4,.011,.052,2,.018)
for y in [2,step/2+2]:
    ring.box(METAL,0,y,4.27,.63,2.45,.13)
    ring.box(LIGHT,0,y,4.18,.47,2.21,.07)
ring.box(STONE,0,step/2,-.085,8.13,step,.17)
# Shear across the whole section, including lights, kerbs and road markings.
ring.v=[(x,y,z+grade*y) for x,y,z in ring.v]
for i in range(64):
    ring=install(f'Bore_{i:02}',ring,i*step)
    mural=Batch()
    for s in [-1,1]:
        # Mountain / bay / rising sun. Vary ridge spacing and palette by bay.
        accent=[INK,BRICK,JADE][(i+s)%3]
        mural.box(accent,3.974*s,step/2,.53,.025,step-.68,.23)
        y=rng.uniform(3,11)
        mural.tube(GOLD,(3.953*s,y,1.34),(3.94*s,y,1.34),.43,n=20)
        for j in range(6):
            u=.74+j*2.35
            v=u+rng.uniform(.64,1.66)
            points=[(s*3.93,u,.62),(s*3.93,v,rng.uniform(.87,1.87)),(s*3.93,u+2.7,.62)]
            mural.panel(accent,points[::s])
        for j in range(4):
            u=1+j*3.4
            for side in [-1,1]:
                mural.bar(INK,(s*3.92,u,1.59),(s*3.92,u+side*.35,1.76),.036,.055)
    mural.v=[(x,y,z+grade*y) for x,y,z in mural.v]
    install(f'Waves_{i:02}',mural,i*step)
for t,rot,side in [(0,0,'West'),(length,pi,'East')]:
    m=Batch()
    m.box(STONE,0,.4,5.61,14,1.4,1.33)
    for sign in [-1,1]:
        m.box(STONE,sign*5.6,.4,2.47,2.87,1.4,4.95)
        m.box(BRICK,sign*4.105,-.36,1,.26,.24,2.03)
        # Two raised traffic signs, with tyres and crossed bars.
        x=sign*5.04
        m.box(METAL,x,-.75,.89,.074,.074,1.9)
        m.tube(RED,(x,-.83,1.9),(x,-.88,1.9),.43,n=36)
        m.tube(PLASTER,(x,-.88,1.9),(x,-.92,1.9),.35,n=36)
        for u in [-.145,.145]:
            m.tube(INK,(x+u,-.922,1.82),(x+u,-.94,1.82),.069,n=14)
        m.box(INK,x,-.94,1.93,.41,.034,.103)
        m.box(INK,x-.04,-.94,2.02,.23,.032,.1)
        m.bar(RED,(x-.265,-.98,2.16),(x+.265,-.98,1.63),.066,.038)
        for j in range(22):
            x=sign*(4.48+rng.random()*2.4)
            for k in range(rng.randrange(3,14)):
                m.sphere(JADE,x+.09*sin(k),-.38-rng.random()*.22,6.23-.235*k,.13,.087,.19,n=5,k=3)
    for j in range(32):
        a=j*pi/32
        A=(j+1)*pi/32
        x,z=4*cos(a),2+2.5*sin(a)
        u,v=4*cos(A),2+2.5*sin(A)
        m.prism(CUT,[(x,z),(u,v),(u,5.04),(x,5.04)],.43,1.37)
        m.bar(BRICK,(x,-.39,z),(u,-.39,v),.2,.21)
    for x in [-3,-1,1,3]:
        for k in range(6):
            m.box(GOLD if k%2 else METAL,x,-2.2,.07+.14*k,.16,.16,.14)
    m.box(CUT,0,.3,6.34,14.42,1.96,.24)
    install(side+'Portal',m,t,rot)
# Historical brick wings on deep stone plinths. Keep all four elevations.
for name,x,z,h,n,r,az in [('F1',-217,589,8.65,23,4,-pi/2),('F2',-57,694,17,25,4,0),
                           ('F3',79,631,15,19,4,-pi/2),('F4',-168,747,16.9,19,4,0),
                           ('F5',-227,831,20,13,4,-pi/2),('Dining',-183,890,22.1,12,3,0)]:
    w=n*4
    m=Batch()
    m.box(MASON,0,0,-4,w+.8,15.8,8.18)
    m.box(BRICK,0,0,1.8*r,w,14,3.6*r)
    for s in [-1,1]:
        for k in range(r):
            base=k*3.6
            for j in range(n):
                u=(j-(n-1)/2)*4
                m.box(GLASS,u,s*7.06,base+1.72,1.5,.14,2.05)
                for side in [-1,1]:
                    m.box(INK,u+side*.99,s*7.13,base+1.7,.42,.21,2.08)
                    for l in range(5):
                        m.box(METAL,u+side*.99,s*7.26,base+1.01+.36*l,.42,.072,.08)
                m.box(PLASTER,u,s*7.16,base+.64,2.53,.3,.14)
                if not k:
                    m.arch(CUT,u,2.04,1.32,1.55,s*7.57,.51,n=10)
                    m.box(STONE,u-1.46,s*7.57,1.04,.31,.57,2.08)
                else:
                    m.box(CUT,u,s*7.16,base+2.84,2.7,.44,.17)
            m.box(CUT,0,0,base+3.54,w+.35,14.67,.14)
            for y in [-3.4,0,3.4]:
                m.box(INK,s*(w/2+.07),y,base+1.82,.18,1.63,2.14)
        m.box(ROOF,0,s*4,3.6*r+1.28,w+2.2,8.45,.24,(-s*.29,0,0))
        m.box(PLASTER,0,s*7.98,3.6*r,w+2.4,.41,.44)
    m.tube(ROOF,(-w/2-1.5,0,3.6*r+2.54),(w/2+1.5,0,3.6*r+2.54),.25,n=10)
    ob=m.finish(name,'Residences')
    ob.location=(x,-z,h)
    ob.rotation_euler.z=az
# Civic halls and the stepped residential street share one campus plan.
import json
sites=json.loads((f.ROOT/'src/scene/furongSites.json').read_text())
linked={}
for name,x,z,h,n,r in sites['wings']:
    key=(n,r,name if r==3 else '')
    if key in linked:
        ob=b.data.objects.new(name,linked[key])
        f.coll('Hillside').objects.link(ob)
    else:
        w=n*3.9
        m=Batch()
        m.box(MASON,0,0,-2.88,w+.5,14.5,6)
        m.box(BRICK,0,0,1.7*r,w,13,3.4*r)
        for k in range(r):
            y=3.4*k
            m.box(CUT,0,0,y+3.3,w+.4,13.8,.2)
            for s in [-1,1]:
                for j in range(n):
                    u=(j-(n-1)*.5)*3.9
                    m.box(INK,u,6.55*s,y+1.74,2.62,.13,2.24)
                    m.box(GLASS,u,6.64*s,y+1.74,2.5,.14,2.08)
                    m.box(CUT,u,6.75*s,y+1.74,.08,.1,2.12)
                    m.box(PLASTER,u,6.81*s,y+2.94,3,.73,.16)
                    if r==6 and s>0:
                        m.box(CUT,u,7.06,y+.13,3.9,1.6,.21)
                        m.box(METAL,u,7.81,y+1.22,3.88,.08,.08)
                        for a in range(9):
                            m.box(METAL,u+(.42*a-1.68),7.81,y+.7,.045,.07,1)
                    elif r==3 and not k:
                        m.arch(STONE,u,1.96,1.49,1.79,s*7.53,.52,n=12)
                        m.box(STONE,u-1.8,s*7.53,.98,.32,.53,1.96)
                for v in [-3.6,0,3.6]:
                    m.box(INK,s*(w/2+.06),v,y+1.61,.16,1.8,2.2)
                    m.box(GLASS,s*(w/2+.16),v,y+1.61,.08,1.6,2)
        for s in [-1,1]:
            m.box(ROOF,0,s*3.92,3.4*r+1.2,w+1.96,8.25,.23,(-s*.29,0,0))
            m.box(PLASTER,0,s*7.84,3.4*r,w+2.13,.45,.43)
        m.tube(ROOF,(-w*.5-1.3,0,3.4*r+2.4),(w*.5+1.3,0,3.4*r+2.4),.24,n=10)
        if name=='Ziqin':
            for u in [-5.9,-2,2,5.9]:
                m.tube(STONE,(u,-8.9,0),(u,-8.9,10.24),.36,n=12)
            m.box(CUT,0,-8.23,10.32,13.45,3.9,.58)
            m.prism(BRICK,[(-6.65,10.61),(6.65,10.61),(0,13.18)],-10.1,.32)
        elif name in ['Qinye','Dongyuan']:
            m.box(JADE if name=='Qinye' else RED,0,-8,3.48,w,3.4,.22,(.15,0,0))
        ob=m.finish(name,'Hillside')
        linked[key]=ob.data
    ob.location=(x,-z,h)
    if r==6:ob.rotation_euler.z=-pi/2
# A second curved road tube. Use the same cross section at both ends of every joint.
axis=sites['axis']
m=Batch()
def pos(i,u,h):
    x,z,y=axis[i]
    a=axis[max(i-1,0)]
    c=axis[min(i+1,len(axis)-1)]
    dx,dz=c[0]-a[0],c[1]-a[1]
    l=hypot(dx,dz)
    return (x+u*dz/l,-z+u*dx/l,y+h)
for i in range(len(axis)-1):
    m.panel(MASON,[pos(i,-4,0),pos(i+1,-4,0),pos(i+1,4,0),pos(i,4,0)])
    for s in [-1,1]:
        m.bar(CUT,pos(i,s*3.75,.09),pos(i+1,s*3.75,.09),.45,.18)
        m.bar(GOLD,pos(i,s*.11,.026),pos(i+1,s*.11,.026),.075,.028)
    section=[(4,0)]+[(4*cos(j*pi/24),2.5+3.4*sin(j*pi/24)) for j in range(25)]+[(-4,0)]
    for (u,v),(w,t) in zip(section,section[1:]):
        m.panel(PLASTER,[pos(i,u,v),pos(i,w,t),pos(i+1,w,t),pos(i+1,u,v)])
        if i in [0,len(axis)-2]:
            k=0 if i==0 else i+1
            m.bar(CUT,pos(k,u,v),pos(k,w,t),1.16,1.18)
        m.bar(STONE,pos(i,u,v),pos(i,w,t),.16,.16)
    for dx in [-1.4,1.4]:
        m.bar(LIGHT,pos(i,dx,5.41),pos(i+1,dx,5.41),.12,.11)
m.finish('LingyunTunnel','Hillside')
# Trailhead with a tiled canopy, bench rail, a stone marker and slatted pergola.
m=Batch()
for i in range(7):
    for s in [-1,1]:
        m.box(INK,2*s,i*2,1.68,.19,.19,3.36)
        m.box(CUT,2*s,i*2,.22,.42,.42,.44)
    m.box(INK,0,i*2,3.38,5.1,.22,.22)
for j in range(11):
    m.box(ROOF,(j-5)*.46,6,3.56,.18,13,.17)
m.box(STONE,-1.68,6,.48,.58,10,.19)
m.box(MASON,3.47,0,1.36,1.57,.55,2.72)
m.box(CUT,3.47,0,2.79,1.76,.7,.15)
m.box(CUT,0,6,-1.92,9,15,4)
ob=m.finish('SiyuanTrail','Hillside')
ob.location=(3,-1000,42.48)
b.context.scene.render.filepath='//'
for screen in b.data.screens:
    for area in screen.areas:
        for sp in area.spaces:
            if sp.type=='FILE_BROWSER' and sp.params: sp.params.directory=b'//'
path=f.ROOT/'art/SM_FurongTunnel.blend'
if path.exists():copy2(path,f.ROOT/'.work'/f'Furong-{time_ns()}.blend')
b.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
b.ops.wm.open_mainfile(filepath=str(path),load_ui=False,use_scripts=False)
f.export('SM_FurongTunnel')
