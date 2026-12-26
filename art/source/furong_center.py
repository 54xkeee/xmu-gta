"""Blender via tools/slot. Heights are relative to each surveyed terrace."""
from math import pi, sin, cos
from pathlib import Path
from random import Random
from shutil import copy2
from time import time_ns
import json
import sys
import bpy as B

sys.path.insert(0, str(Path(__file__).resolve().parent))
import fabricate as f
from campus import base, roof, window, STONE, BRICK, PLASTER, MASON, METAL, LIGHT, CUT

base()
f.register(dict(Gold=('ffce62', .36, .32), Slate='262c32', Sea='186778',
                Rail=('465664', .33, .55), Shrub='487e38', Leaf='779845',
                CampusVent='89969d', Cotton='ecae84', Linen='69adbd'))
rand = Random(835)
hall = 'Student activity centre'
dorms = 'Furong residences'
walls, decks = [], []


def wall(x, y, w, d, h=16, angle=0):
    walls.append([round(k, 6) for k in (x, y, w, d, angle, h)])


def slab(b, x, y, w, d, top, material=STONE):
    b.box(material, x, y, top/2-.09, w, d, top+.18)
    decks.append([round(v, 4) for v in (x-w/2, x+w/2, y-d/2, y+d/2, top)])


# Hand-drawn strokes on a ten-unit grid, independent of system fonts.
letters = {
    '林': '13-53 31-39 34-25-16-07 34-46 53-93 71-79 74-66-58 74-86-98',
    '积': '11-30-40 13-43 30-39 34-25-17 34-46 51-91-95-55-51 66-48 86-99',
    '灿': '13-15 21-26-19 43-34 35-47 71-78 53-58-98-93',
    '楼': '13-43 21-29 24-16-07 24-35 40-51 60-64 90-81 42-92 62-44 62-94 45-95 64-56-98 85-77-49',
    '1': '24-51-58 28-88',
    '2': '23-41-71-83-74-28-88',
    '3': '21-71-83-64-44 64-85-87-68-28',
    '一': '15-95',
    '期': '12-52 21-26 41-46 23-43 25-45 16-56 27-19 47-58 59-66-61-91-99-89 63-93 66-96',
    '学': '10-21 40-51 80-62 14-12-92-94 34-74-55-59-49 16-96',
    '生': '21-13-04 23-93 51-59 26-86 19-99',
    '公': '41-33-15 61-73-95 54-28-88 66-89',
    '寓': '40-51 13-11-91-93 33-73-75-35-33 34-74 19-16-96-99-89 55-58 38-78 77-88',
    '站': '20-31 12-42 13-25 43-36 17-46 71-75 72-92 55-95-99-59-55',
}


def letter(b, s, x, y, z, size, material='Gold'):
    for stroke in letters[s].split():
        pts = [(x+(int(p[0])-5)*size/10, y, z+(5-int(p[1]))*size/10)
               for p in stroke.split('-')]
        for a, c in zip(pts, pts[1:]):
            b.bar(material, a, c, size*.078, size*.078)


def garden(b, x, y, length):
    b.box(MASON,x,y,.155,length,1,.34)
    wall(x,y,length,1,.76)
    for k in range(int(length*4)):
        b.sphere(rand.choice(('Shrub','Leaf')),x-length/2+.24+rand.random()*(length-.48),
                 y+rand.uniform(-.23,.23),.44,.42,.27,rand.uniform(.22,.46),6,4)


def wing(name,x,y,m,entrance=False):
    b = f.Batch()
    w,d = 48,m*4
    b.box(BRICK,x+w/2,y+d/2,6.52,w,d,13.38)
    b.box(MASON,x+w/2,y+d/2,.35,w+.23,d+.23,1)
    wall(x+w/2,y+d/2,w+.68,d+.68)
    for i,(X,Y,bays) in enumerate(((x,y,12),(x+w,y,m),(x+w,y+d,12),(x,y+d,m))):
        b.tr = f.local((X,Y,0),i*pi/2)
        for j in range(bays+1):
            b.box(STONE,4*j,-.12,6.56,.6,.47,13.2)
            b.box(CUT,4*j,-.17,.48,.72,.52,1.01)
        for level in range(3):
            bottom = level*4.16+.9
            b.box(PLASTER,2*bays,-.145,bottom-.07,bays*4,.32,.21)
            for j in range(bays):
                door = entrance and i == 0 and not level and 4 <= j < 8
                window(b,None,j*4+2,bottom+(.005 if door else .54),
                       3.27,3.55 if door else 3.02,-.046,4,depth=.19)
                if door:
                    for u in (1.84,2.16):
                        b.box('Rail',j*4+u,-.19,bottom+1.16,.042,.095,.65)
    b.finish('LIN_'+name,hall)
    roof('LIN_'+name+'Roof',(x,y,0),0,w,d,13.28,3.22,1.52,False,hall)


def activity_centre():
    wing('North',157,372,3,True)
    wing('West',163,394,4)
    b = f.Batch()
    b.box(BRICK,189,389,5.15,12,10.1,10.5)
    b.box(STONE,189,389,10.45,13,10.3,.3)
    wall(189,389,12.5,10)
    for x,angle in ((195,pi/2),(183,-pi/2)):
        b.tr = f.local((x,389,0),angle)
        for row in range(2):
            for j in range(3):
                window(b,None,(j-1)*3,1.2+4.5*row,2.53,3,-.06)
    b.tr = None
    slab(b,158,383,108,54,.036,PLASTER)
    for x in range(108,211,4):
        b.box(CUT,x,363,.037,.082,14,.004)
    for y in range(358,371,4):
        b.box(CUT,158,y,.0375,108,.08,.006)
    for x in (122,151,163,199):
        garden(b,x,370.12,9)
    for x in (141,155,182,199):
        garden(b,x,358,8)
    b.box(STONE,157.5,371.68,6.57,2.52,.66,13.18)
    b.box('Slate',157.5,371.327,8.88,2.12,.09,8.12)
    for j,s in enumerate('林积灿楼'):
        letter(b,s,157.5,371.22,11.67-1.86*j,1.32)
    for x in (156.54,158.46):
        b.box('Gold',x,371.26,8.88,.028,.06,7.88)
    wall(157.5,371.6,2.6,.81)
    # Six 144 mm rises, 390 mm going, 2.86 m landing.
    for j in range(6):
        slab(b,181,366.8+.39*(j+.5),17.2,.39,.036+.144*(j+1))
    slab(b,181,370.57,17.2,2.86,.9)
    for x in (172.48,177,185,189.52):
        for j in (0,2,5):
            b.lathe('Rail',x,366.8+.39*(j+.5),[(.035+.144*j,.034),(1.1+.144*j,.034)],8)
        for h in (.68,1.1):
            b.tube('Rail',(x,366.995,h),(x,368.945,h+.72),.037)
        wall(x,367.97,.095,2.34,1.88)
    b.box(STONE,181,370.22,5.13,18.08,3.76,.43)
    for x in (172.7,176.94,181,185.06,189.3):
        b.box(STONE,x,369.65,2.92,.58,.61,4.15)
        wall(x,369.65,.58,.61,5)
    for x in (174.8,179,183,187.2):
        b.box(LIGHT,x,370.16,4.899,1.56,.19,.056)
    for z in (5.48,6.34):
        b.box(METAL,181,368.5,z,17.76,.06,.06)
    for j in range(89):
        b.box(METAL,172.2+.2*j,368.5,5.83,.032,.038,1.02)
    b.finish('LIN_Entry',hall)


def auditorium():
    b = f.Batch()
    x,y,r = 122,390,15.7
    b.lathe(BRICK,x,y,[(-.18,r),(11.72,r)],56)
    for h in (.36,3.72,10.48,11.73):
        b.lathe(PLASTER,x,y,[(h-.1,r+.13),(h+.1,r+.13)],56)
    b.lathe(STONE,x,y,[(11.76,r+.25),(12,r+.25),(12.16,13)],56)
    for j in range(28):
        a = 2*pi*j/28
        b.tr = f.local((x,y,0),a)
        b.box(CUT,0,-r,5.91,.23,.23,11.81)
        b.tr = f.local((x,y,0),a+pi/28)
        window(b,None,0,.96,2.06,2.32,-r-.02,2,depth=.08)
    b.tr = None
    # Narrow chords leave the space under the bridge accessible.
    for j in range(64):
        dx = (2*r/64)*(j-31.5)
        wall(x+dx,y,2*r/64,2*(r*r-max(0,abs(dx)-r/64)**2)**.5+.31)
    b.box(STONE,146,382,4.76,24,5.4,.68)
    for y in (379.65,384.35):
        for x in (139,155):
            b.box(STONE,x,y,2.22,.68,.68,4.5)
            wall(x,y,.68,.68,5)
        for z in (5.21,6.13):
            b.box('Rail',146,y,z,24,.06,.07)
        for j in range(121):
            b.box('Rail',134+j*.2,y,5.58,.033,.04,1.05)
    b.finish('LIN_Auditorium',hall)


def residence_floor(n):
    """A linked standard storey with recessed drying balconies and rear gallery."""
    w = n*4
    b = f.Batch()
    b.box(BRICK,0,0,1.59,w,9,3.16)
    b.box(PLASTER,0,0,.04,w+.06,12,.17)
    for side in (-1,1):
        b.tr = f.local(angle=pi if side==1 else 0)
        for i in range(n):
            x = (i+.5)*4-w/2
            window(b,None,x,.22,2.68,2.39,-4.54,3,depth=.09)
            if side<0:
                b.box(CUT,x-1.89,-5.24,1.58,.19,1.46,3.15)
                b.box('CampusVent',x+1.46,-5.71,1.6,.91,.12,2.96)
                b.box(METAL,x,-5.41,2.63,3.73,.04,.04)
                if i%3!=2:
                    b.box('Cotton' if i%2==0 else 'Linen',x-.5,-5.41,2.16,.74,.05,.94)
                b.box(PLASTER,x,-5.79,.46,4,.19,.71)
            else:
                b.box(STONE,x-1.86,-5.76,1.62,.23,.23,3.18)
            for j in range(12):
                b.box('Rail',x-1.91+j/3,-5.84,.61,.029,.031,1.06)
        b.box('Rail',0,-5.84,1.14,w,.065,.064)
        b.box('Rail',0,-5.84,.84,w,.035,.044)
        b.tr = f.local((w*side/2,0,0),side*pi/2)
        for j in (-1,1):
            window(b,None,j*2,.89,1.44,1.96,-.038,2)
            b.box(STONE,5.25*j,.05,1.6,1.5,.18,3.18)
    return b.finish('FR_Standard'+str(n),dorms)


masters = {}


def residence(index,x,y,a,n,number=True):
    w = 4*n
    c,s = cos(a),sin(a)
    if n not in masters:
        masters[n] = residence_floor(n)
    master = masters[n]
    for level in range(1,6):
        if level==1 and master.location.z==0:
            obj = master
        else:
            obj = master.copy()
            f.coll(dorms).objects.link(obj)
        obj.location = (x,y,3.2*level)
        obj.rotation_euler.z = a
    origin = (x-c*w/2+s*6,y-s*w/2-c*6,0)
    if w>20:
        roof('FR_Roof'+index,origin,a,w,12,19.22,2.56,1.1,False,dorms)
    b = f.Batch()
    b.tr = f.local((x,y,0),a)
    b.box(MASON,0,0,1.5,w,9,3.3)
    wall(x,y,w+.32,9.4,21,a)
    if w<=20:
        b.box(PLASTER,0,0,19.35,w+1.5,13.5,.52)
    for side in (-1,1):
        b.tr = f.local((x,y,0),a+(pi if side==1 else 0))
        for j in range(n):
            u = (j+.5)*4-w/2
            window(b,None,u,.04 if abs(u)<2.1 else .73,2.68,
                   2.69 if abs(u)<2.1 else 1.95,-4.56,3,depth=.12)
            t = (u-1.81)*(-side)
            b.box(STONE,u-1.81,-5.71,1.52,.34,.38,3.36)
            wall(x+c*t-s*side*5.71,y+s*t+c*side*5.71,.34,.38,3.28,a)
        b.box(LIGHT,0,-5.46,3.034,2.47,.16,.058)
        if number:
            b.tr = f.local((x+c*side*w/2,y+s*side*w/2,0),a+side*pi/2)
            b.box('Sea',0,-.14,10.1,2.28,.19,3.2)
            letter(b,index,0,-.34,10.1,1.97,'CampusLamp')
    b.finish('FR_Hall'+index,dorms)


def bus_stop():
    b = f.Batch()
    x,y,a = 267.08,363.52,pi+.67
    b.tr = f.local((x,y,0),a)
    for t in (-1,1):
        b.lathe('Rail',t,0,[(-.11,.13),(.13,.13),(.17,.066),(2.45,.066)],12)
        wall(x+t*cos(a),y+t*sin(a),.24,.24,2.45)
    wall(x,y,2.4,.18,2.68,a)
    b.box('Sea',0,0,2.34,2.4,.16,.65)
    b.box('Rail',0,0,1.22,2,.13,1.53)
    b.box(PLASTER,0,-.078,1.22,1.93,.06,1.42)
    b.box(LIGHT,0,-.13,2.67,2.4,.15,.048)
    for j,ch in enumerate('一期学生公寓站'):
        letter(b,ch,(j-3)*.318,-.106,2.31,.27,'CampusLamp')
    for z in (.9,1.47):
        b.box('Sea',0,-.116,z,1.74,.023,.03)
        for j in range(8):
            b.box('Sea',j*.236-.824,-.123,z+.064,.037,.025,.12)
    b.box('Sea',1.72,0,.44,.51,.49,1.02)
    b.box('Slate',1.72,-.25,.81,.42,.03,.185)
    b.box('Rail',1.72,0,.953,.57,.54,.065)
    wall(x+1.72*cos(a),y+1.72*sin(a),.52,.52,1,a)
    b.finish('BUS_Stop','Qunxian Road')


activity_centre()
auditorium()
residence('1',334.8,389.5,.83,15)
residence('2',362.95,364.8,.83,15)
residence('3',380.9,467,pi/2,13)
residence('Elbow',374.3,434.3,.83,4,False)
bus_stop()
root = f.ROOT
(root/'art/exports').mkdir(exist_ok=True)
path = root/'art/FurongCenter.blend'
if path.exists():
    copy2(path,root/'.work'/f'FurongCenter-{time_ns()}.blend')
(root/'src/scene/furong.json').write_text(
    json.dumps(dict(walls=walls,decks=decks),separators=(',',':')).replace('],[','],\n[')+'\n')
B.context.scene.render.filepath = '//'
for screen in B.data.screens:
    for area in screen.areas:
        for space in area.spaces:
            if space.type=='FILE_BROWSER' and space.params:
                space.params.directory = b'//'
B.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
B.ops.wm.open_mainfile(filepath=str(path),load_ui=False,use_scripts=False)
f.export('FurongCenter')
