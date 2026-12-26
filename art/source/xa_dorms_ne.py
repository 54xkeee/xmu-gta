"""Xiangan NE. Blender X north / Y west. Centres, lengths and storeys
estimated from the OSM footprints documented in refs/来源.md. In a section
X runs along the eaves, Y points inward from the balcony and Z points up.
Run with Blender through tools/slot, then npm run pack -- xa-dorms-ne.
"""
import json
import sys
from math import pi, atan2, hypot
from pathlib import Path
from random import Random
from shutil import copy2
from time import time_ns

import bpy as B
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import fabricate as f
from campus import MATERIALS, STONE, PLASTER, BRICK, CUT, GLASS, METAL, ROOF, LIGHT, MASON, room

VENT = "CampusVent"
rng = Random(1952)
walls, pads = [], {}
links = {}
front = -pi / 2


def pad(key, bounds, point, transition):
    pads[key] = dict(bounds=bounds, sample=point, transition=transition)


def plot(key, north, west, angle=front):
    global site, rotation, origin
    site = key
    rotation = angle
    origin = f.local((north, west, 0), rotation)


def place(name, builder, x, flip=False):
    """The same three section meshes serve both apartment groups."""
    if name not in links:
        mesh = builder()
        obj = mesh.finish(site+'_'+name, site)
        links[name] = obj.data
    else:
        obj = B.data.objects.new(site+'_'+name, links[name])
        f.coll(site).objects.link(obj)
    obj.location = origin @ Vector((x, 0, 0))
    obj.rotation_euler.z = rotation + (pi if flip else 0)


def solid(x0, x1, y0, y1, h):
    # All walkable edges are orthogonal. Split the angled wing into thin
    # strips to stay within 12 cm of the facade at player height.
    corners = [origin @ Vector((x, y, 0)) for x, y in
               ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]
    xs, ys = [v.x for v in corners], [v.y for v in corners]
    if abs(rotation - front) < .001:
        walls.append([min(xs), max(xs), -max(ys), -min(ys), h])
    else:
        lo, hi = min(xs), max(xs)
        while lo < hi:
            end = min(hi, lo + .2)
            z = []
            for v, w in zip(corners, corners[1:]+corners[:1]):
                if min(v.x, w.x) <= (lo+end)/2 < max(v.x, w.x):
                    z.append(-v.y-(w.y-v.y)*((lo+end)/2-v.x)/(w.x-v.x))
            walls.append([lo, end, min(z), max(z), h])
            lo = end


PITCH = 3.7
BASE = 3.4
FLOOR = 3.15
EAVE = BASE + FLOOR*5
ANGLE = atan2(2.81, 7.29)
SLOPE = hypot(7.29, 2.81)


def section(count, core, detail):
    """Two and three room bays, or a glazed two-bay stair tower.
    Keep the open ground floor and recessed balconies in the silhouette
    mesh. Trim, rods and individual railing pickets are camera-local.
    """
    b = f.Batch()
    length = count*PITCH
    if not detail:
        b.box(PLASTER, 0, 0, EAVE-.14, length, 14.6, .31)
        for side in (-1,1):
            b.box(ROOF, 0, side*3.645, EAVE+1.405, length,
                  SLOPE, .21, (-side*ANGLE,0,0))
        b.tube(ROOF, (-length/2,0,EAVE+2.89), (length/2,0,EAVE+2.89), .16, n=10)
    if core:
        if not detail:
            b.box(PLASTER, 0, 0, EAVE/2-.2, length, 13.52, EAVE+.4)
        for side in (-1,1):
            b.tr = f.local((0,side*6.76,0),0 if side<0 else pi)
            if not detail:
                b.box(CUT, 0, -.81, 2.97, 7.08, 1.85, .18)
                b.box(PLASTER, 0, -.91, 3.11, 6.74, 1.65, .13)
                room(b,0,-.03,0,4.19,2.94,.74)
            else:
                b.box(LIGHT, 0, -.84, 2.854, 2.45, .25, .07)
                for x in (-2.07,-1.04,0,1.04,2.07):
                    b.box(METAL, x, -.08, 1.43, .058, .1, 2.86)
                for x in (-.13,.13):
                    b.box(CUT, x, -.15, 1.16, .039, .09, .53)
                b.box(METAL, 0, -.08, 2.43, 4.19, .1, .075)
                for x in (-3.22,3.22):
                    b.box(BRICK, x, -.043, EAVE/2, .47, .096, EAVE)
                    b.box(STONE, x, -.085, .45, .62, .22, 1.24)
            for i in range(5):
                z = BASE + i*FLOOR
                if not detail:
                    room(b,0,-.03,z+.17,5.7,2.79,rng.uniform(.48,.84))
                    b.box(PLASTER,0,-.08,z,5.79,.21,.31)
                else:
                    for j in range(-3,4):
                        b.box(METAL,j*.95,-.082,z+1.52,.054,.092,2.84)
                    for h in (1.08,2.01):
                        b.box(METAL,0,-.078,z+h,5.74,.09,.05)
        return b
    if not detail:
        b.box(STONE, 0,0,(BASE+EAVE)/2, length,9.32,EAVE-BASE)
    for j in range(count):
        x = (j+.5-count/2)*PITCH
        if not detail:
            for y in (-5.91,5.91):
                b.box(PLASTER,x-PITCH/2,y,1.58,.46,.49,3.82)
                b.box(MASON,x-PITCH/2,y,.25,.62,.65,.84)
        else:
            b.box(LIGHT,x,0,3.19,.23,1.36,.09)
        for i in range(5):
            z = BASE+i*FLOOR
            if not detail:
                b.box(PLASTER,x-PITCH/2,-5.51,z+1.55,.21,1.94,3.16)
                b.box(PLASTER,x-PITCH/2,6.19,z+1.55,.23,.29,3.16)
                room(b,x,-4.692,z+.25,2.68,2.39,rng.uniform(.27,.97))
            else:
                # Balcony sliders, paired drying rods, baluster and tie.
                for dx in (-1.34,-.4,.41,1.34):
                    b.box(METAL,x+dx,-4.74,z+1.44,.058,.08,2.43)
                b.box(METAL,x,-4.74,z+2.17,2.68,.08,.059)
                for y in (-6.03,-5.66):
                    b.box(METAL,x,y,z+2.47,PITCH,.039,.039)
                for k in range(-7,8):
                    b.box(METAL,x+.22*k,-6.28,z+.68,.035,.043,.87)
                b.box(METAL,x,-6.28,z+.91,PITCH,.049,.038)
                b.box(METAL,x,-6.28,z+.26,PITCH,.061,.068)
            b.tr = f.local((x,4.66,z),pi)
            if not detail:
                room(b,-.92,-.039,.22,1.04,2.21,rng.uniform(.38,.83))
                room(b,.65,-.039,1.05,1.42,1.27,rng.uniform(.23,.91))
            else:
                # The corridor remains open along the full north face.
                b.box(BRICK,-1.48,-.082,1.36,.099,.14,2.55)
                b.box(METAL,.65,-.093,1.7,.061,.094,1.3)
                b.box(METAL,-.92,-.093,2.07,1.05,.094,.07)
                b.box(CUT,.65,-.16,1.04,1.64,.38,.09)
                b.box(VENT,.65,-.099,2.55,1.48,.18,.37)
                for k in range(4):
                    b.box(STONE,.65,-.23,2.42+k*.09,1.53,.16,.037,(-.42,0,0))
                b.box(LIGHT,-.92,-.13,2.64,.51,.16,.101)
            b.tr = None
    if not detail:
        for i in range(5):
            z = BASE+i*FLOOR
            b.box(PLASTER,0,0,z,length,13.05,.29)
            b.box(METAL,0,-6.28,z+1.13,length,.076,.084)
            b.box(BRICK,0,6.31,z+.55,length,.15,.83)
            b.box(PLASTER,0,6.31,z+1.01,length,.21,.123)
    return b


def gable():
    b = f.Batch()
    b.box(PLASTER,0,0,11.21,.24,12.86,15.72)
    b.tr = f.local((0,0,EAVE),pi/2)
    b.prism(PLASTER,[(-7,0),(7,0),(0,2.71)],0,.35)
    b.prism(VENT,[(-4.74,.27),(4.74,.27),(0,2.19)],-.21,.12)
    for j in range(10):
        b.box(METAL,0,-.32,.31+j*.17,9.18-j*.83,.21,.063,(-.35,0,0))
    b.tr = None
    for side in (-1,1):
        b.box(PLASTER,.18,side*3.645,EAVE+1.46,.45,SLOPE+.14,.39,(-side*ANGLE,0,0))
        b.bar(CUT,(.09,side*1.38,EAVE+2.33),(.46,0,EAVE+3.35),.19,.18)
    for i in range(5):
        b.box(CUT,.09,0,BASE+i*FLOOR,.23,13.06,.26)
    return b


def join():
    # Stair landing inside the elbow of Furong 4.
    b = f.Batch()
    b.box(PLASTER,0,0,9.51,13.41,12.83,19.6)
    b.box(ROOF,0,0,19.34,14.43,13.8,.22)
    for side in (-1,1):
        b.tr = f.local((0,side*6.415,0),0 if side<0 else pi)
        for j in range(6):
            z = .54+j*FLOOR
            room(b,1.31,-.044,z,4.98,2.43,.68)
            b.box(PLASTER,1.31,-.21,z,5.23,.62,.22)
            for k in range(5):
                b.box(METAL,1.31+(k-2)*1.24,-.091,z+1.23,.06,.088,2.46)
        b.box(BRICK,5.63,-.096,9.53,1.04,.22,19.43)
    return b


def wing(key, x, w, parts, angle=front):
    # 0 stands for the two-bay stair. Room sections never extend
    # individual walls into the open passages on the ground floor.
    plot(key,x,w,angle)
    half = sum(n or 2 for n in parts)*PITCH/2
    left = -half
    for n in parts:
        size = (n or 2)*PITCH
        mid = left+size/2
        for detail in (False,True):
            tag = ('Trim' if detail else 'Mass')+str(n)
            place(tag,lambda:section(n or 2,not n,detail),mid)
        if n:
            for j in range(n):
                centre = left+j*PITCH
                for y in (-5.91,5.91):
                    solid(centre-.31,centre+.31,y-.325,y+.325,EAVE)
        else:
            solid(left,left+size,-6.84,6.84,EAVE)
        left += size
    place('Gable',gable,half)
    place('Gable',gable,-half,True)
    # The first pier belongs to the next section. Cap the last one.
    def end_pier():
        b = f.Batch()
        for y in (-5.91,5.91):
            b.box(PLASTER,0,y,1.58,.46,.49,3.82)
            b.box(MASON,0,y,.25,.62,.65,.84)
        return b
    place('Piers',end_pier,half)
    for y in (-5.91,5.91):
        solid(half-.31,half+.31,y-.325,y+.325,EAVE)


def build():
    f.clean()
    f.register({**MATERIALS, VENT:'58646d'})
    modules = {
        12:[2,0,2,2,0,2], 14:[3,0,2,2,0,3],
        15:[3,0,2,3,0,3], 16:[3,0,2,2,2,0,3]
    }
    # One pad per residence. Tighten the north and eastern margins
    # beside the south bend of Nanqiang North Road.
    for key,x,w,n in [
        ('N1',450,34,16), ('N2',426,107,12), ('N3',462,107,12), ('N4',499,107,12),
        ('N5',426,167,15), ('N6',462,167,15), ('N7',499,168,15),
        ('N8',426,255,15), ('N9',462,255,15), ('N10',499,256,15),
        ('N11',425,322,15), ('N12',462,322,15), ('N13',498,322,15),
        ('F5',458,396,14), ('F6',494,397,14), ('F7',457,468,14),
        ('F8',494,468,14), ('F9',441,533,12), ('F10',478,539,16)
    ]:
        r = 23 if w==107 else round(n*PITCH/2+1.5)
        # Crop the southwest apron beside the lake without moving the
        # piers or flattening the pond bank.
        bounds = [434,449,-556,-509] if key=='F9' else [x-8,x+8,-w-r,-w+r]
        pad(key,bounds,[x,-w],2 if w==107 else 4)
        wing(key,x,w,modules[n])
    # Clip the southeast tip so that the sloping walk from Furong 3
    # can rise between the two foundations. All four share one datum.
    pad('F4',[409,427,-495,-418],[407,-444],8)
    pad('F4Bend',[399,416,-421,-397],[407,-444],4)
    pad('F4Joint',[402,419,-428,-415],[407,-444],5)
    pad('F4Tip',[390,406,-416.6,-405],[407,-444],4)
    wing('F4',418.8,463,modules[16])
    wing('F4',405.65,413.75,[3,0,3],atan2(-22.06,-19.74))
    plot('F4',418.8,427.24)
    place('Elbow',join,0)
    solid(-6.705,6.705,-6.415,6.415,EAVE)
    root = f.ROOT
    path = root/'art/XA_DormsNE.blend'
    (root/'art/exports').mkdir(exist_ok=True)
    if path.exists():
        backup = root/'.work/northeast-backup'
        backup.mkdir(parents=True,exist_ok=True)
        copy2(path,backup/f'{time_ns()}.blend')
    schedule = dict(pads=pads,
                    walls=[[round(v,4) for v in wall] for wall in walls])
    (root/'src/scene/northeast.json').write_text(
        json.dumps(schedule,separators=(',',':')).replace('],[','],\n[')+'\n',
        encoding='utf-8')
    B.context.scene.render.filepath = '//'
    for screen in B.data.screens:
        for area in screen.areas:
            for space in area.spaces:
                if space.type=='FILE_BROWSER' and space.params:
                    space.params.directory = b'//'
    B.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
    B.ops.wm.open_mainfile(filepath=str(path),load_ui=False,use_scripts=False)
    f.export('XA_DormsNE')


if __name__=='__main__':
    build()
