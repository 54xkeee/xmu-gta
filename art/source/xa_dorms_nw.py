"""Guoguang 14, 13-storey trial for the Xiangan hillside residences.

The drawing follows the H plan of OSM way 1326449474. The two wings
have one linked upper floor with balconies and courtyard galleries.
Local X east, Y north. Build from the repository root with tools/slot.
"""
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
from campus import MATERIALS, STONE, PLASTER, BRICK, CUT, METAL, ROOF, LIGHT, MASON, room

VENT, SAND = 'CampusVent', 'GuoguangStone'
SPAN, DEPTH, GAP = 43.6, 11, 8
BAY, BASE, FLOOR = SPAN/10, 4.54, 3.06
TOP = BASE + 12*FLOOR
rng = Random(145)
links = {}
origin = f.local((497.1,1599.3,0),-pi/2)


def place(tag, builder, x=0, y=0, z=0, angle=0, group='Guoguang14'):
    if tag not in links:
        o = builder().finish('G14_'+tag,group)
        links[tag] = o.data
    else:
        o = B.data.objects.new('G14_'+tag,links[tag])
        f.coll(group).objects.link(o)
    o.location = origin @ Vector((x,y,z))
    o.rotation_euler.z = -pi/2+angle


def glazing(b, x, y, z, w, h, n=2):
    room(b,x,y-.022,z,w,h,rng.uniform(.31,.9))
    for j in range(n+1):
        b.box(METAL,x+w*(j/n-.5),y-.064,z+h/2,.058,.075,h+.04)
    b.box(METAL,x,y-.059,z+h*.79,w,.085,.073)
    for level in (z,z+h):
        b.box(CUT,x,y-.095,level,w+.15,.245,.103)


def upper():
    b = f.Batch()
    b.box(PLASTER,0,5.26,FLOOR/2,SPAN,7.32,FLOOR)
    b.box(STONE,0,DEPTH/2,.065,SPAN,DEPTH,.13)
    for j in range(10):
        x = (j-4.5)*BAY
        b.box(PLASTER,x-BAY/2+.12,.82,FLOOR/2,.25,1.7,FLOOR)
        if j in (1,3,6,8):
            # Open loggias, split sliding door, drying bars, grey blades.
            glazing(b,x,1.6,.19,2.98,2.37,3)
            b.box(PLASTER,x,.19,.35,BAY,.36,.48)
            for k in range(-10,11):
                b.box(STONE,x+.19*k,.16,.88,.047,.07,.61)
            b.box(CUT,x,.16,1.21,BAY,.13,.086)
            for y in (.61,1.07):
                b.box(METAL,x,y,2.48,BAY,.034,.034)
            for k in range(5):
                b.box(VENT,x,.17,2.55+.105*k,BAY,.19,.04,(-.41,0,0))
        else:
            b.box(PLASTER,x,.995,FLOOR/2,BAY,1.36,FLOOR)
            for side in (-1,1):
                glazing(b,x+.672*side,.315,.9,.964,1.76,1)
                b.box(PLASTER,x+1.45*side,.211,FLOOR/2,.15,.26,FLOOR)
            b.box(STONE,x,.289,.41,2.73,.1,.66)
            b.box(PLASTER,x,.182,.809,2.84,.31,.143)
        # The screened side of the wing looks onto the courtyard.
        b.tr = f.local((x,8.92,0),pi)
        glazing(b,-.92,0,.16,1.13,2.28)
        glazing(b,.77,0,1.02,1.26,1.26)
        b.box(LIGHT,-.92,-.115,2.77,.46,.2,.094)
        b.box(PLASTER,-BAY/2+.12,-1.94,FLOOR/2,.24,.35,FLOOR)
        b.box(SAND,0,-1.93,.61,BAY,.22,1.07)
        b.box(CUT,0,-1.93,1.19,BAY,.31,.085)
        b.tr = None
    for side in (-1,1):
        b.box(PLASTER,side*(SPAN/2-.12),DEPTH/2,FLOOR/2,.276,DEPTH,FLOOR)
        b.tr = f.local((side*(SPAN/2+.018),DEPTH/2,0),side*pi/2)
        for x in (-2.32,2.32):
            glazing(b,x,0,.95,1.69,1.73)
            for s in (-1,1):
                b.box(PLASTER,x+1.08*s,-.064,FLOOR/2,.2,.23,FLOOR)
        b.box(STONE,0,-.04,.15,DEPTH,.11,.16)
        b.tr = None
    return b


def arch(b,x,y,pitch):
    # Stone spandrel with a true elliptical soffit, moulding and keystone.
    half = pitch/2-.41
    spring, rise = 2.49, 1.006
    def point(t,delta):
        return (x+(half+delta)*cos(t),spring+(rise+delta)*sin(t))
    outline = [point(pi*i/24,0) for i in range(25)]
    b.prism(SAND,outline+[(x-half,3.89),(x+half,3.89)],y,.55)
    for i in range(24):
        a,z = pi*i/24,pi*(i+1)/24
        b.prism(CUT,[point(a,0),point(z,0),point(z,.119),point(a,.119)],y,.71)
    b.prism(CUT,[(x-.136,3.43),(x+.136,3.43),(x+.197,3.78),(x-.197,3.78)],y,.82)


def lower():
    b = f.Batch()
    pitch = SPAN/8
    b.box(SAND,0,DEPTH/2,4.12,SPAN+.33,DEPTH+.38,.83)
    for side in (-1,1):
        b.tr = f.local((0,DEPTH if side>0 else 0,0),0 if side<0 else pi)
        b.box(CUT,0,.024,3.821,SPAN+.65,.91,.18)
        b.box(CUT,0,-.061,4.43,SPAN+.93,1.15,.19)
        for j in range(9):
            x = (j-4)*pitch
            b.box(SAND,x,0,1.81,.827,.86,3.99)
            b.box(STONE,x,0,.265,.99,.998,.88)
            for h,w in ((.72,.915),(2.54,.95),(2.71,1.08)):
                b.box(CUT,x,0,h,w,w,.115)
            if j<8:
                arch(b,x+pitch/2,0,pitch)
                b.box(LIGHT,x+pitch/2,1.37,3.66,.71,.71,.105)
        b.tr = None
    for side in (-1,1):
        b.tr = f.local((side*SPAN/2,DEPTH/2,0),side*pi/2)
        for x in (-2.75,2.75):
            arch(b,x,0,5.5)
        b.box(SAND,0,0,1.81,.83,.88,4.02)
        b.box(CUT,0,0,2.64,1.05,1.08,.22)
        b.box(STONE,0,0,.25,.97,1,.83)
        b.tr = None
    # Glazed lobby set behind the open arches.
    b.box(STONE,0,5.5,1.67,9.9,5.8,4.03)
    for a in (0,pi):
        b.tr = f.local((0,8.4 if a else 2.6,0),a)
        for j in range(-1,2):
            glazing(b,j*3.06,0,.06 if not j else .64,2.74,3.02 if not j else 2.44,3)
        for j in (-1,1):
            b.box(CUT,j*.127,-.16,1.17,.047,.107,.58)
    return b


def bridge():
    b = f.Batch()
    b.box(PLASTER,0,0,FLOOR/2,16.8,8.1,FLOOR)
    for side in (-1,1):
        b.tr = f.local((side*8.4,0,0),side*pi/2)
        for x in (-2.37,0,2.37):
            glazing(b,x,0,.45,1.81,2.21)
            b.box(PLASTER,x-1.08,-.19,FLOOR/2,.25,.4,FLOOR)
        b.box(CUT,0,-.122,.18,7.68,.36,.18)
    return b


def deck():
    b = f.Batch()
    b.box(SAND,0,0,4.12,17,8.28,.83)
    for x in (-8.4,8.4):
        for y in (-3.47,3.47):
            b.box(SAND,x,y,1.63,.76,.76,4.27)
            b.box(STONE,x,y,.24,.89,.89,.91)
    return b


def roof():
    b = f.Batch()
    reach,rise = 6.26,2.97
    angle,length = atan2(rise,reach),hypot(rise,reach)
    b.box(CUT,0,5.5,.12,SPAN+.83,12.22,.33)
    b.box(PLASTER,0,5.5,.36,SPAN+1.45,12.65,.22)
    for s in (-1,1):
        b.box(ROOF,0,5.5+s*reach/2,.5+rise/2,SPAN+1.35,length,.22,(-s*angle,0,0))
        for i in range(151):
            x = (i-75)*.298
            b.box(ROOF,x,5.5+s*reach/2,.62+rise/2,.066,length,.08,(-s*angle,0,0))
        for end in (-1,1):
            x = end*(SPAN/2+.61)
            b.box(PLASTER,x,5.5+s*reach/2,.59+rise/2,.31,length+.22,.39,(-s*angle,0,0))
            b.bar(CUT,(x,5.5+s*1.32,rise+.17),(x+end*.44,5.5,rise+1.09),.19,.19)
    b.tube(ROOF,(-22.51,5.5,rise+.58),(22.51,5.5,rise+.58),.18,n=12)
    for side in (-1,1):
        b.tr = f.local((side*(SPAN/2+.34),5.5,.45),side*pi/2)
        b.prism(PLASTER,[(-reach,0),(reach,0),(0,rise)],0,.36)
        b.prism(VENT,[(-4.4,.31),(4.4,.31),(0,2.51)],-.26,.19)
        for j in range(13):
            b.box(METAL,0,-.39,.36+j*.15,8.63-j*.599,.25,.073,(-.34,0,0))
    return b


def tank():
    b = f.Batch()
    b.box(PLASTER,0,0,.15,17.89,9.31,.44)
    b.box(STONE,0,0,1.42,8.61,6.19,2.61)
    b.box(CUT,0,0,2.74,9.12,6.68,.34)
    for side in (-1,1):
        b.tr = f.local((side*4.31,0,0),side*pi/2)
        for x in (-1.34,1.34):
            b.box(VENT,x,0,1.53,1.69,.14,1.38)
            for j in range(7):
                b.box(CUT,x,-.15,1.01+j*.17,1.73,.24,.059,(-.47,0,0))
    return b


def terrace():
    b = f.Batch()
    b.box(CUT,0,0,-.753,57,43,1.49)
    for side in (-1,1):
        b.box(STONE,0,side*21.46,-.646,57,.36,1.23)
        b.box(PLASTER,0,side*21.54,-.08,57.25,.49,.16)
        for i in range(-19,20):
            b.box(MASON,i*1.43,side*21.66,-.71,.022,.055,1.07)
        for j in range(1,9):
            height=1.44-j*.16
            b.box(STONE,0,side*(21.65+j*.36),-1.44+height/2,8.35,.38,height)
            b.box(CUT,0,side*(21.67+j*.36),-1.457+height,8.46,.39,.053)
        for x in (-4.1,4.1):
            for j in (0,4,8):
                z = -.16*j
                y = side*(21.54+j*.36)
                b.tube(METAL,(x,y,z-.16),(x,y,z+.95),.047,n=10)
            b.tube(METAL,(x,side*21.45,1.0),(x,side*24.68,-.442),.063,n=12)
        for x in (-14.35,14.35):
            b.box(CUT,x,side*18.36,.143,15.4,2.16,.3)
            b.box('Grass',x,side*18.36,.31,15.01,1.87,.09)
        for y in (16,20.19):
            b.box(MASON,0,side*y,.002,55,.15,.019)
        for x in (-25,25):
            b.box(BRICK,x,side*8,-.009,.29,22,.032)
    return b


def shrub():
    b=f.Batch()
    for i in range(16):
        x,y = rng.uniform(-.56,.56),rng.uniform(-.55,.55)
        z = .24+rng.random()*.42
        b.sphere('Leaf',x,y,z,.33,.32,.36,n=7,k=4,color=rng.uniform(.63,1))
        for _ in range(3):
            b.sphere('Flowers',x+rng.uniform(-.17,.17),y,z+.33,.109,.108,.103,n=5,k=3)
    return b


def fan_palm():
    b=f.Batch()
    b.lathe('Bark',0,0,[(-.08,.21),(.25,.159),(3.79,.11),(4.13,.17)],n=12)
    for i in range(22):
        a = i*2.4
        u,v = Vector((cos(a),sin(a),0)),Vector((-sin(a),cos(a),0))
        top = i/21
        length = 2.04-1.33*top**3
        def stem(t):
            return u*t*length+Vector((0,0,3.91+(1.34+top*1.16)*t-(2.16-top*1.46)*t*t))
        for j in range(1,13):
            p,q = stem((j-1)/12),stem(j/12)
            b.tube('Leaf',p,q,.028,.022,n=5,caps=False)
            for side in (-1,1):
                down = (.11+.24*sin(j*pi/13))
                tip = q+v*side*down+Vector((0,0,-.16-.14*j/12))+u*.14
                b.panel('Palm',[p,q,tip,tip-(q-p)*.34],color=.57+.37*top)
    return b


def build():
    f.clean()
    f.register({**MATERIALS,VENT:'56606b',SAND:'ccb798','Grass':'81994b',
                'Bark':'846253','Leaf':'476833','Palm':'81a045','Flowers':'c44261'})
    for y,a in ((-15,0),(15,pi)):
        place('Arcade',lower,0,y,0,a)
        for level in range(12):
            place('Rooms',upper,0,y,BASE+level*FLOOR,a)
        place('PitchedRoof',roof,0,y,TOP,a)
    place('Crossing',deck,-2.03)
    for i in range(12):
        place('Gallery',bridge,-2.03,0,BASE+i*FLOOR)
    place('RoofPlant',tank,-2.03,0,TOP)
    place('RetainingWall',terrace,group='Grade study')
    for side in (-1,1):
        for x in (-20,-10,10,20):
            place('FanPalm',fan_palm,x,side*18.36,.35,rng.random()*pi,group='Grade study')
        for j in range(11):
            for s in (-1,1):
                place('Flowerbed',shrub,s*(7.55+j*1.34),side*18.36,.344,
                      rng.random()*2*pi,group='Grade study')
    path=f.ROOT/'art/XA_DormsNW.blend'
    if path.exists():
        backup=f.ROOT/'.work/northwest-backup'
        backup.mkdir(parents=True,exist_ok=True)
        copy2(path,backup/f'{time_ns()}.blend')
    B.context.scene.render.filepath = '//'
    for screen in B.data.screens:
        for area in screen.areas:
            for space in area.spaces:
                if space.type=='FILE_BROWSER' and space.params:
                    space.params.directory = b'//'
    B.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
    B.ops.wm.open_mainfile(filepath=str(path),load_ui=False,use_scripts=False)


if __name__=='__main__':
    build()
