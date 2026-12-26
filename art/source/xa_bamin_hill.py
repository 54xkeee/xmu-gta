"""Bamin Garden, hillside labs and the driving range.
Run node tests/terrain/bamin_ground.mjs first so editable Blender meshes
use the same lake height, smoothed pads and tree contacts as the game.
Blender X north, Y west. Local building facades face south (-X).
"""
import json
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
from random import Random
from shutil import copy2
import sys
from time import time_ns

import bpy as B
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import fabricate as f
from campus import MATERIALS, STONE, PLASTER, BRICK, CUT, GLASS, METAL, ROOF, LIGHT, MASON, room

VENT, WOOD, BARK = 'CampusVent', 'Cedar', 'GardenBark'
LEAF, TIP, BLOOM, REED = 'CanopyGreen', 'CanopyTip', 'Scarlet', 'Reed'
PLUME, BILL, FOAM = 'Plumage', 'Vermilion', 'Wake'
TURF = 'RangeMat'
rng = Random(7512)
links, walls = {},[]
terrain = json.loads((f.ROOT/'.work/bamin-ground.json').read_text())
pads = terrain['pads']
south = -pi/2


def place(group,name,make,x,w,y,angle=south):
    if name not in links:
        o = make().finish(name,group)
        links[name] = o.data
    else:
        o = B.data.objects.new(name,links[name])
        f.coll(group).objects.link(o)
    o.location = (x,w,y)
    o.rotation_euler.z = angle


def wall(x,w,dx,dw,h):
    walls.append([round(v,4) for v in (x-dx/2,x+dx/2,-w-dw/2,-w+dw/2,h)])


def window(b,x,y,z,width,h,n=3):
    room(b,x,y-.025,z,width,h,rng.uniform(.33,.94))
    for j in range(n+1):
        b.box(METAL,x+width*(j/n-.5),y-.075,z+h/2,.069,.117,h+.04)
    b.box(CUT,x,y-.17,z,width+.16,.42,.136)
    b.box(METAL,x,y-.075,z+h*.76,width,.105,.079)


def engineering_floor(top):
    b=f.Batch()
    b.box(STONE,0,0,2.19,109.8,58,4.38)
    for side in (-1,1):
        b.tr=f.local((0,29*side,0),0 if side<0 else pi)
        for j in (-1,1):
            for k in range(5):
                x=j*(12.62+k*8.27)
                window(b,x,0,.79,7.38,3.23,4)
                b.box(PLASTER,x,-.41,.43,8.27,.91,.83)
                b.box(PLASTER,x-j*4.135,-.53,2.19,.74,1.22,4.38)
            if not top:
                b.box(BRICK,52.91*j,-.37,2.19,4.19,.99,4.38)
                b.box(BRICK,47.78*j,-.37,2.19,4.47,.99,4.38)
                window(b,j*50.42,0,.1,.85,4.18,1)
        # Stacked central screens continue through the entire atrium.
        for x in (-6.46,0,6.46):
            width=7.45 if not x else 3.6
            b.box(VENT,x,-.061,2.15,width,.21,3.77)
            for k in range(12):
                b.box(WOOD,x,-.32,.52+k*.303,width,.35,.125,(-.31,0,0))
        for x in (-4.11,4.11,-1.46,1.46):
            b.box(PLASTER,x,-.53,2.19,.34,1.19,4.38)
        b.box(PLASTER,0,-.48,.29,16.63,1.23,.68)
        if top:
            for x in (-49,49):
                window(b,x,0,.91,9.51,2.86,5)
        b.tr=f.local((54.9*side,0,0),side*pi/2)
        for k in range(8):
            x=(k-3.5)*7.25
            b.box(BRICK,x,-.17,2.19,4.78,.72,4.38)
            window(b,x+3.23,0,.28,1.62,3.78,2)
            b.box(CUT,x+3.23,-.32,.08,1.72,.79,.23)
    return b


def engineering_base():
    b=f.Batch()
    b.box(STONE,0,0,3.31,110,58,7.85)
    b.box(CUT,0,0,6.94,111.84,60.2,.64)
    b.box(MASON,0,0,.34,110.25,58.24,1.31)
    for side in (-1,1):
        b.tr=f.local((0,29*side,0),0 if side<0 else pi)
        for k in range(-6,7):
            x=k*8.23
            window(b,x,-.135,.17 if not k else .86,6.71,5.34,4)
            b.box(CUT,x-4.11,-.38,3.38,.94,1,6.85)
        b.tr=f.local((55*side,0,0),side*pi/2)
        for k in range(7):
            x=(k-3)*8.17
            window(b,x,-.145,1.18,5.74,4.75,4)
            b.box(STONE,x-3.82,-.319,3.38,1.11,.99,6.83)
    b.tr=None
    # Open central porte-cochere with two perforated red screens.
    b.box(PLASTER,0,-33.57,6.97,37.8,10.61,1.14)
    b.box(CUT,0,-33.44,6.32,36.28,10.28,.32)
    for side in (-1,1):
        for x in (9.62,17.91):
            b.box(STONE,x*side,-37.6,3.12,1.13,1.44,6.72)
        for j in range(15):
            b.box(BRICK,side*(10.27+.51*j),-37.49,3.1,.272,.45,6.22)
        for j in range(10):
            b.box(BRICK,side*13.73,-37.49,.39+.59*j,7.32,.55,.208)
        b.box(LIGHT,side*5.9,-34.17,6.1,.39,6.9,.17)
    return b


def engineering_roof():
    b=f.Batch()
    b.box(PLASTER,0,0,.11,113.9,61.23,.73)
    b.box(ROOF,0,0,.49,111.52,59.44,.22)
    for side in (-1,1):
        b.box(PLASTER,side*56.02,0,.62,.79,60.19,.58)
        b.box(PLASTER,0,side*29.97,.64,112.95,.78,.61)
    for x in (-48,0,48):
        b.box(STONE,x,24,1.4,8.65,9.3,2.21)
        b.box(CUT,x,24,2.61,9.71,10.2,.44)
        for j in range(5):
            b.box(VENT,x,19.06,.91+.32*j,5.71,.47,.13)
    return b


def lab_section():
    b=f.Batch()
    b.box(STONE,0,0,2.15,23.43,24,4.38)
    for side in (-1,1):
        for orientation in (0,1):
            b.tr=(f.local((side*11.715,0,0),side*pi/2) if orientation else
                  f.local((0,12*side,0),0 if side<0 else pi))
            for j in range(4):
                x=(j-1.5)*5.77
                window(b,x,0,.85,4.47,2.77)
                b.box(BRICK,x-2.68,-.27,2.19,.71,.73,4.38)
                b.box(VENT,x,-.11,3.94,4.42,.26,.38)
            b.box(CUT,0,-.37,.23,23.48,.88,.38)
    return b


def roof(width,depth,rise):
    b=f.Batch()
    reach=depth/2+.91
    angle=atan2(rise,reach)
    b.box(PLASTER,0,0,.07,width+1.9,depth+1.92,.42)
    for side in (-1,1):
        b.box(ROOF,0,side*reach/2,.32+rise*.5,width+1.75,hypot(reach,rise),.18,
              (-side*angle,0,0))
        for end in (-1,1):
            x=end*(width/2+.82)
            b.box(CUT,x,side*reach/2,.37+rise*.5,.23,hypot(reach,rise)+.14,.33,
                  (-side*angle,0,0))
        b.tr=f.local((side*(width/2+.52),0,.31),side*pi/2)
        b.prism(PLASTER,[(-reach,0),(reach,0),(0,rise)],0,.45)
        b.prism(VENT,[(-reach*.61,.11),(reach*.61,.11),(0,rise*.8)],-.24,.12)
        b.tr=None
    b.tube(ROOF,(-width/2-1.04,0,rise+.39),(width/2+1.04,0,rise+.39),.17,n=10)
    return b


def labs():
    group='Engineering'
    y=pads[group]
    place(group,'Portico',engineering_base,754,951,y)
    wall(754,951,59,111,49.25)
    for j in (-1,1):
        wall(716.4,951+j*13.73,1.44,9.42,6.6)
    for i in range(9):
        place(group,'Crown' if i==8 else 'Research',lambda:engineering_floor(i==8),
              754,951,y+7+4.38*i)
    place(group,'PlantDeck',engineering_roof,754,951,y+46.42)
    group='CompositeLab'
    y=pads[group]
    for x,w,a in [(823,953,south),(823,976.43,south),(823,999.86,south),(847.45,953,0)]:
        for i in range(3):
            place(group,'Lab',lab_section,x,w,y+4.38*i,a)
        wall(x,w,24.56,24.56,16)
    place(group,'LabRoof',lambda:roof(70.38,24,3.3),823,976.43,y+13.14)
    place(group,'NorthWing',lambda:roof(23.13,24,3),847.45,953,y+13.14,0)


def ramp():
    # A 31 m grade against the lower campus wall, with a right-angle
    # landing across the last 11 m of the slope to the laboratory.
    b=f.Batch()
    delta=pads['CompositeLab']-pads['Engineering']
    b.tr=f.local((793,945,0),pi/2)
    b.prism(CUT,[(0,-.36),(31,-.36),(31,delta),(0,0)],-2,4)
    b.tr=None
    b.box(CUT,800.455,978,delta/2-.22,14.91,4,delta+.44)
    for x in (793,797):
        for i in range(16):
            y=945+31*i/15
            z=delta*i/15
            b.tube(METAL,(x,y,z-.06),(x,y,z+1.01),.061,n=8)
        b.tube(METAL,(x,945,1.01),(x,976,delta+1.01),.073,n=10)
        wall(x,960.5,.14,31,delta+1)
    for x,w,L in ((800.5,980,15),(802.5,976,11)):
        b.box(STONE,x,w,delta+.34,L,.18,.69)
        b.box(CUT,x,w,delta+.73,L,.29,.12)
        wall(x,w,L,.24,delta+.8)
    b.box(STONE,793,978,delta+.34,.18,4,.69)
    wall(793,978,.24,4,delta+.8)
    for y in (953,992):
        length=44 if y==953 else 22
        b.box(MASON,805,y,delta/2-.14,.62,length,delta+.53)
        b.box(CUT,805,y,delta+.24,.89,length,.31)
        for j in range(length//2):
            b.box(STONE,804.63,y+1+2*j,delta*.5,.21,.17,delta+.59)
        wall(805,y,1,length,delta+.39)
    return b


def pavilion():
    b=f.Batch()
    b.box(CUT,0,0,.117,14.61,4.83,.48)
    b.box(STONE,0,0,.394,14.83,5.08,.143)
    for side in (-1,1):
        for x in (-6.5,-2.25,2.25,6.5):
            y=side*2.14
            b.lathe(PLASTER,x,y,[(.46,.29),(.58,.29),(.73,.19),(3.58,.17),
                                 (3.69,.25),(3.89,.31)],n=12)
            for s in (-1,1):
                b.bar(WOOD,(x,y,3.18),(x+s*.68,y,3.95),.105,.135)
            wall(911.5-y,786+x,.53,.53,4.4)
        b.box(WOOD,0,side*2.14,3.91,14.86,.28,.25)
        for x in (-4.39,4.39):
            b.box(WOOD,x,side*2.07,.94,4,.46,.135)
            b.box(WOOD,x,side*2.24,1.48,4,.14,.133)
            for i in range(-6,7):
                b.box(WOOD,x+.298*i,side*2.23,1.16,.053,.067,.61)
            for p in (-1,1):
                b.box(WOOD,x+p*1.2,side*2.06,.71,.16,.32,.48)
            wall(911.5-side*2.11,786+x,.59,4,1.54)
    # Two equal risers to the 0.466 m platform.
    for side in (-1,1):
        for i in range(2):
            b.box(STONE,0,side*(2.77+.46*i),.0775*(2-i),4.01,.46,.155*(2-i))
    for i in range(-12,13):
        b.box(WOOD,i*.58,0,4.07,.086,5.34,.18)
    return b


def court():
    b=f.Batch()
    b.box(PLASTER,0,0,1.58,21.4,5.45,3.83)
    for side in (-1,1):
        b.tr=f.local((0,side*2.725,0),0 if side<0 else pi)
        for i in range(7):
            x=(i-3)*3
            window(b,x,0,.13 if i==3 else .76,2,2.92 if i==3 else 2.12)
            b.box(BRICK,x-1.39,-.15,1.57,.29,.41,3.93)
        b.tr=f.local((side*10.7,0,0),side*pi/2)
        window(b,0,0,.88,2.7,1.92,2)
    return b


def swan():
    b=f.Batch()
    b.sphere(PLUME,0,0,.114,.404,.214,.167,n=18,k=10)
    for side in (-1,1):
        b.sphere(PLUME,-.054,side*.132,.204,.315,.104,.132,n=14,k=7,e=(0,.28,0))
        for j in range(5):
            b.tube(PLUME,(-.1,side*.16,.23),(-.41+.024*j,side*(.1+.031*j),.339-.026*j),
                   .054,.007,n=8)
    neck=[(.18,0,.178),(.271,0,.251),(.319,0,.334),(.307,0,.44),
          (.271,0,.514),(.263,0,.604),(.313,0,.677),(.377,0,.703)]
    b.sweep(PLUME,list(map(Vector,neck)),[.104,.079,.063,.049,.047,.048,.053,.061],n=12)
    b.sphere(PLUME,.395,0,.702,.089,.064,.066)
    b.tube(BILL,(.438,0,.694),(.547,0,.657),.036,.019,n=10)
    for s in (-1,1):
        b.sphere(CUT,.423,s*.056,.715,.009,.008,.009,n=7,k=4)
    for r in (.38,.55,.72):
        pts=[(-.082+r*1.36*cos(j*pi/24),r*sin(j*pi/24),.012) for j in range(48)]
        b.sweep(FOAM,list(map(Vector,pts)),[.007]*48,n=4,closed=True)
    return b


def reeds():
    b=f.Batch()
    for i in range(36):
        x,y=rng.uniform(-.32,.32),rng.uniform(-.24,.24)
        h=rng.uniform(.69,1.34)
        b.tube(REED,(x,y,-.36),(1.43*x,y*1.26,h),.034,.006,n=5)
        if i%4==0:
            b.tube(WOOD,(1.43*x,y*1.26,h-.11),(1.48*x,y*1.32,h+.041),.024,n=6)
    return b


def boulder():
    b=f.Batch()
    b.sphere(STONE,0,0,.012,.68,.45,.432,n=9,k=5,e=(.18,-.23,0))
    return b


def tree(k):
    b=f.Batch()
    h=(4.66,5.87,7.91)[k]
    b.tube(BARK,(0,0,-1.62),(.15,0,h*.83),.201,.098,n=8)
    for i in range(8):
        a=i*2.39
        x,y,z=cos(a)*(h*.23),sin(a)*(h*.23),h*(.64+.046*i)
        b.tube(BARK,(.09,0,h*.37),(x,y,z),.116,.039,n=6)
        d=rng.uniform(.206,.286)*h
        b.sphere(LEAF if i<5 else TIP,x,y,z,d,d*.82,d*.72,n=8,k=4,e=(.19,.1,a))
        if k==0:
            b.sphere(BLOOM,x*1.13,y*1.14,z+.47,d*.8,d*.57,d*.38,n=7,k=4,e=(.04,.21,a))
    return b


def garden():
    y=pads['Lakeside']
    place('Lakeside','Pavilion',pavilion,911.5,786,y,pi/2)
    place('Lakeside','PavilionRoof',lambda:roof(14.71,4.75,1.14),911.5,786,y+4.1,pi/2)
    y=pads['BaminYuan']
    place('BaminYuan','Courtyard',court,1057,676,y)
    place('BaminYuan','CourtyardRoof',lambda:roof(21.4,5.45,1.3),1057,676,y+3.49)
    wall(1057,676,6,21.4,5)
    for x,w,a in [(935.4,786.8,.28),(937.5,788.9,-.6),(934.8,790.4,1.1),(939,787.2,2.4)]:
        place('Pond','Swan',swan,x,w,terrain['level'],a)
    shore=terrain['shore']
    for i,(x,w,y) in enumerate(shore):
        u,v,z=shore[i-1]
        length=hypot(u-x,v-w)
        n=max(1,round(length/1.22))
        for j in range(n):
            t=j/n
            a,b=x+(u-x)*t,w+(v-w)*t
            if j==0 and i%3:
                place('Pond','Reeds',reeds,a,b,terrain['level']+.091,rng.uniform(0,pi))
            else:
                place('Pond','ShoreStone',boulder,a,b,terrain['level']+.042,atan2(w-v,x-u))
    for i,(x,w,y) in enumerate(terrain['planting']):
        k=i%3
        place('Hillside','Tree'+str(k),lambda:tree(k),x,w,y,rng.uniform(0,2*pi))
        wall(x,w,.41,.41,5)


def stall():
    b=f.Batch()
    b.box(STONE,0,0,.005,3,6.21,.062)
    b.box(TURF,.16,1.35,.051,1.91,2.66,.035)
    b.lathe(PLASTER,-1.36,-1.84,[(-.25,.224),(.18,.224),(.31,.164),(3.85,.137)],n=12)
    b.box(VENT,-1.39,1.33,.53,.073,2.18,.97)
    for y in (.24,2.42):
        b.box(METAL,-1.39,y,.57,.09,.097,1.12)
    b.box(METAL,-1.39,1.33,1.12,.081,2.22,.093)
    b.bar(CUT,(-1.36,-1.85,2.86),(-1.36,1.32,3.96),.161,.14)
    b.box(PLASTER,0,0,3.97,3.095,7.53,.23,(.095,0,0))
    b.box(LIGHT,0,1.3,3.94,.25,1.76,.081,(.095,0,0))
    b.box(CUT,0,3.71,4.39,3.09,.16,.37)
    return b


def driving_range():
    group='Golf'
    for i in range(30):
        w=1096+(i-14.5)*3
        offset=.0025*(w-1096)**2
        x=621.2+offset
        a=south-atan2(.005*(w-1096),1)
        place(group,'Tee',stall,x,w,pads[group],a)
        # Preserve each aisle between the screens and rear colonnade.
        tr=f.local((x,w,0),a)
        p=tr @ Vector((-1.36,-1.84,0))
        wall(p.x,p.y,.46,.46,4)
        for j in (-1,0,1):
            p=tr @ Vector((-1.39,1.33+j*.73,0))
            wall(p.x,p.y,.76,.23,1.16)


def build():
    f.clean()
    f.register({**MATERIALS,VENT:'465361',WOOD:'ad5b32',BARK:'6d4733',
                LEAF:'446834',TIP:'70893d',BLOOM:'df5123',REED:'98a941',
                PLUME:'272935',BILL:'d7381f',FOAM:'b4dfe4',TURF:'21613f'})
    labs()
    place('Engineering','Ramp',ramp,0,0,pads['Engineering'],0)
    garden()
    driving_range()
    root=f.ROOT
    path=root/'art/XA_BaminHill.blend'
    (root/'art/exports').mkdir(exist_ok=True)
    if path.exists():
        backup=root/'.work/bamin-backup'
        backup.mkdir(parents=True,exist_ok=True)
        copy2(path,backup/f'{time_ns()}.blend')
    (root/'src/scene/bamin.json').write_text(
        json.dumps(dict(walls=walls),separators=(',',':')).replace('],[','],\n[')+'\n',
        encoding='utf-8')
    B.context.scene.render.filepath='//'
    for screen in B.data.screens:
        for area in screen.areas:
            for space in area.spaces:
                if space.type=='FILE_BROWSER' and space.params:
                    space.params.directory=b'//'
    B.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
    B.ops.wm.open_mainfile(filepath=str(path),load_ui=False,use_scripts=False)
    f.export('XA_BaminHill')


if __name__=='__main__':
    build()
