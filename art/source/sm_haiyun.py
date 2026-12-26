"""Haiyun: repeated apartment fronts, teaching court and two skywalks.

Run node tests/terrain/haiyun_ground.mjs first to sample the Siming terrain.
Plan coordinates are X north, Z east. Blender uses X north, Y west.
In a building's local frame, the south facade looks toward negative Y.
"""
import json
from math import pi, sin, cos, hypot, atan2
from pathlib import Path
from random import Random
from shutil import copy2
import sys
from time import time_ns

import bpy as B
from mathutils import Vector

sys.path.insert(0,str(Path(__file__).resolve().parent))
import fabricate as f
from campus import MATERIALS, STONE, PLASTER, BRICK, CUT, METAL, ROOF, LIGHT, MASON, room

GREEN, VENT = 'HaiyunGreen','CampusVent'
LETTER, BLUE = 'HaiyunLetter','HaiyunBlue'
rng=Random(11028)
survey=json.loads((f.ROOT/'.work/haiyun-ground.json').read_text())
links={}


def place(site, name, make, offset=0):
    key=site['name']
    if name not in links:
        o=make().finish(key+'_'+name,key)
        links[name]=o.data
    else:
        o=B.data.objects.new(key+'_'+name,links[name])
        f.coll(key).objects.link(o)
    o.location=(site['x'],-site['z'],site['y']+offset)
    o.rotation_euler.z=-pi/2


def window(b,x,y,z,width,height,n=3):
    room(b,x,y-.02,z,width,height,rng.uniform(.24,.94))
    for i in range(n+1):
        b.box(METAL,x+width*(i/n-.5),y-.061,z+height/2,.066,.088,height+.033)
    b.box(METAL,x,y-.061,z+.72*height,width,.078,.066)
    b.box(CUT,x,y-.12,z,width+.12,.32,.106)


def balcony(b,x):
    # The projecting arc is built in plan. The metal section remains
    # open beside the sliding doors with the cooler tucked under the slab.
    def point(i):
        a=(i/10-.5)*1.16
        return Vector((x-.38+2.19*sin(a),-6.72+2.19*(1-cos(a)),.64))
    for j in range(10):
        p,q=point(j),point(j+1)
        m=(p+q)*.5
        a=atan2(q.y-p.y,q.x-p.x)
        b.box(PLASTER,*m,(q-p).length+.011,.13,1.045,(0,0,a))
        b.box(CUT,m.x,m.y,1.181,(q-p).length+.017,.18,.068,(0,0,a))
        b.box(STONE,m.x,(m.y-6.11)/2,.088,(q-p).length+.07,-m.y-5.87,.176)
    b.box(METAL,x+1.21,-6.36,.61,.92,.063,1.02)
    for j in range(5):
        b.box(CUT,x+1.21,-6.431,.26+j*.213,.92,.07,.052)
    b.box(STONE,x-1.24,-5.93,2.53,.776,.614,.633)
    for j in range(6):
        b.box(VENT,x-1.24,-6.254,2.34+.074*j,.68,.047,.036)


def residence(bays):
    b=f.Batch()
    width=3.6*bays
    b.box(BRICK,0,0,1.6,width,9.21,3.2)
    b.box(CUT,0,0,.084,width,12.64,.17)
    for i in range(bays):
        x=(i+.5-bays/2)*3.6
        window(b,x,-4.605,.26,2.58,2.43,3)
        b.box(PLASTER,x-1.68,-5.47,1.6,.218,1.95,3.2)
        balcony(b,x)
        b.tr=f.local((x,4.605,0),pi)
        window(b,-.8,0,.175,1.08,2.33,2)
        window(b,.58,0,.99,1.29,1.42,2)
        b.box(PLASTER,1.64,-1.52,1.6,.213,.34,3.2)
        b.box(PLASTER,0,-1.54,.621,3.6,.19,.917)
        b.box(CUT,0,-1.54,1.13,3.6,.26,.11)
        b.box(LIGHT,-.8,-.101,2.71,.53,.193,.116)
        b.tr=None
    for s in (-1,1):
        b.tr=f.local((s*width/2,0,0),s*pi/2)
        b.box(PLASTER,0,0,1.6,12.9,.28,3.2)
        for x in (-4.88,4.88):
            b.box(BRICK,x,-.083,1.6,1.15,.18,3.2)
        window(b,0,-.14,.98,1.867,1.7,3)
        b.box(CUT,0,-.12,.061,12.9,.2,.112)
        b.tr=None
    return b


def curved_roof(width):
    # Swept green tiles and rising outer eaves at the four corners.
    b=f.Batch()
    b.box(PLASTER,0,0,.09,width+.86,13.67,.28)
    b.box(BRICK,0,0,.224,width+1.09,14.1,.14)
    extent=width/2+1.16
    for side in (-1,1):
        def point(x,t):
            lift=max(0,abs(x)-extent+2.64)/2.64
            z=.4+1.93*(1-t)**1.55+.83*lift**2*(.37+.63*t)
            return Vector((x,7.21*side*t,z))
        for i in range(48):
            x=extent*(i/24-1)
            u=x+extent/24
            for j in range(7):
                p,q=point(x,j/7),point(u,j/7)
                r,t=point(u,(j+1)/7),point(x,(j+1)/7)
                b.panel(GREEN,[p,q,r,t] if side>0 else [t,r,q,p])
                b.bar(GREEN,p,t,.062,.068)
            b.bar(GREEN,point(x,1),point(u,1),.133,.165)
            if side>0:b.bar(GREEN,point(x,0),point(u,0),.21,.24)
        for end in (-1,1):
            for j in range(7):
                p,q=point(end*extent,j/7),point(end*extent,(j+1)/7)
                b.bar(CUT,p,q,.17,.22)
            e=point(end*extent,1)
            b.bar(CUT,e,e+Vector((end*.46,side*.19,.49)),.129,.139)
            b.tr=f.local((end*(width/2+.46),0,.24),end*pi/2)
            outline=[(0,2.25)]+[(7.12*j/7*side,.234+1.925*(1-j/7)**1.55) for j in range(1,8)]
            b.prism(PLASTER,outline+[(side*7.12,0),(0,0)],0,.27)
            b.tr=None
    return b


def hall(length,depth):
    b=f.Batch()
    b.box(STONE,0,0,2.05,length,depth,4.1)
    for side in (-1,1):
        b.tr=f.local((0,side*depth/2,0),0 if side<0 else pi)
        count=round(length/5)
        pitch=length/count
        for i in range(count):
            x=(i+.5-count/2)*pitch
            if abs(x)>length*.362:
                b.box(BRICK,x,-.149,2.05,pitch-.18,.54,4.1)
                window(b,x,-.42,.52,.97,3.04,1)
            else:
                window(b,x,0,.47,pitch-.58,3.14,3)
                b.box(PLASTER,x-pitch/2,-.49,2.05,.32,1.26,4.1)
        b.box(CUT,0,-.35,.19,length+.59,.87,.396)
        b.tr=f.local((side*length/2,0,0),side*pi/2)
        for j in range(4):
            x=(j-1.5)*depth/4
            window(b,x,0,.6,depth*.172,3.04,3)
            b.box(BRICK,x-depth/8,-.15,2.05,depth*.057,.61,4.1)
        b.box(PLASTER,0,-.29,.17,depth,.69,.34)
    return b


def hall_roof(length,depth):
    b=f.Batch()
    b.box(PLASTER,0,0,.18,length+2,depth+2,.56)
    towers=3 if length>=60 else 2
    pitch=length/towers
    reach=depth/2+.43
    angle=atan2(3.92,reach)
    for i in range(towers):
        x=(i+.5-towers/2)*pitch
        for s in (-1,1):
            b.box(ROOF,x,s*reach/2,2.41,pitch-.87,hypot(reach,3.92),.22,(-s*angle,0,0))
            b.tr=f.local((x+s*(pitch/2-.58),0,.44),s*pi/2)
            b.prism(PLASTER,[(-reach,0),(reach,0),(0,3.92)],0,.38)
            b.prism(VENT,[(-reach*.7,.33),(reach*.7,.33),(0,3.27)],-.23,.19)
            b.tr=None
        b.tube(ROOF,(x-pitch/2+.23,0,4.43),(x+pitch/2-.23,0,4.43),.19,n=10)
    return b


def open_lobby(width,depth):
    # Number 10 has a student common area on the ground floor. A central
    # stair core carries the entrance. Both sides stay open to pedestrians.
    b=base(7.2,depth)
    b.box(PLASTER,0,0,3.734,width+.79,depth+.89,.28)
    b.box(MASON,0,0,-.117,width+.29,depth+.24,.29)
    for i in (-4,-2,2,4):
        x=i*3.48
        for y in (-5.79,0,5.79):
            b.box(PLASTER,x,y,1.83,.46,.46,3.92)
            b.box(CUT,x,y,.23,.66,.66,.52)
            b.box(STONE,x,y,3.47,.64,.64,.33)
        b.box(PLASTER,x,0,3.468,.456,depth,.29)
    for i in (-3,-1.5,1.5,3):
        for y in (-3,3):
            b.box(LIGHT,i*3.48,y,3.546,1.17,.2,.109)
    return b


def base(width,depth):
    b=f.Batch()
    b.box(BRICK,0,0,1.83,width,depth,4.32)
    b.box(MASON,0,0,.171,width+.21,depth+.24,.86)
    b.box(PLASTER,0,0,3.71,width+.79,depth+.89,.29)
    for side in (-1,1):
        b.tr=f.local((0,side*depth/2,0),0 if side<0 else pi)
        n=round(width/8)
        step=(width/2-3)/n
        for i in range(n):
            for s in (-1,1):
                x=s*(3+(i+.5)*step)
                window(b,x,-.16,.81,step*.753,2.14)
                b.box(PLASTER,x-s*step/2,-.19,1.84,.34,.45,4.17)
        window(b,0,-.14,.05,4.33,2.79,4)
        b.tr=f.local((side*width/2,0,0),side*pi/2)
        for j in (-1,1):
            window(b,j*depth/4,-.16,.8,depth*.33,2.3,4)
    b.tr=None
    for x in (-2.28,2.28):
        b.box(PLASTER,x,-depth/2-2.16,1.51,.42,.42,3.58)
    b.box(METAL,0,-depth/2-1.26,3.083,5.98,2.97,.241)
    b.box(LIGHT,0,-depth/2-1.65,2.92,2.76,.31,.107)
    return b


def label(index,depth):
    b=f.Batch()
    y=-depth/2-2.677
    b.box(BLUE,0,y,3.56,4.94,.191,.86)
    u,v=(index%2)*.5,(index//2)/12
    b.panel(LETTER,[(x,y-.11,z) for x,z in [(-2.39,3.19),(2.39,3.19),(2.39,3.92),(-2.39,3.92)]],
            [(u+.006,1-v-.081),(u+.494,1-v-.081),(u+.494,1-v-.002),(u+.006,1-v-.002)])
    return b


def skywalk(width):
    b=f.Batch()
    b.box(CUT,0,0,0,width,4.39,.43)
    b.box(PLASTER,0,0,3.88,width,4.41,.27)
    bays=round(width/4.1)
    for side in (-1,1):
        b.tr=f.local((0,side*1.86,0),0 if side<0 else pi)
        b.box(BRICK,0,0,.56,width,.25,.74)
        b.box(PLASTER,0,-.05,.967,width,.34,.22)
        for i in range(bays+1):
            b.box(PLASTER,(i/bays-.5)*width,0,1.91,.274,.37,3.78)
        b.box(LIGHT,0,.18,3.67,width-.5,.15,.092)
    return b


def build():
    f.clean()
    f.register({**MATERIALS,GREEN:'345d52',VENT:'596673',LETTER:'ffffff',BLUE:'184d79'})
    for i,site in enumerate(survey['sites']):
        L,D,n,k=site['width'],site['depth'],site['n'],site['bays']
        tag=str(L)
        if site['name']=='H10':
            place(site,'OpenLobby',lambda:open_lobby(L,D))
        else:
            place(site,'Lobby'+tag,lambda:base(L,D))
        place(site,'Plate'+str(i),lambda:label(i,D))
        for j in range(n-1):
            if k:
                place(site,'Residence'+tag,lambda:residence(k),3.87+j*3.2)
            else:
                place(site,'Studio'+tag,lambda:hall(L,D),3.87+j*4.1)
        if k:
            place(site,'Eaves'+tag,lambda:curved_roof(L),3.87+(n-1)*3.2)
        else:
            place(site,'Roof'+tag,lambda:hall_roof(L,D),3.87+(n-1)*4.1)
    for i,(a,b) in enumerate([(-758,-719),(-687,-628)]):
        obj=skywalk(b-a).finish('Passage_'+str(i),'Passage')
        obj.location=((a+b)/2,-2018,31.21)
    root=f.ROOT
    path=root/'art/SM_Haiyun.blend'
    (root/'art/exports').mkdir(exist_ok=True)
    if path.exists():
        backup=root/'.work/haiyun-backup'
        backup.mkdir(parents=True,exist_ok=True)
        copy2(path,backup/f'{time_ns()}.blend')
    B.context.scene.render.filepath='//'
    for screen in B.data.screens:
        for area in screen.areas:
            for space in area.spaces:
                if space.type=='FILE_BROWSER' and space.params:
                    space.params.directory=b'//'
    B.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
    B.ops.wm.open_mainfile(filepath=str(path),load_ui=False,use_scripts=False)
    f.export('SM_Haiyun')


if __name__=='__main__':
    build()
