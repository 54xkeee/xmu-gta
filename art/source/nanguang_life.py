"""Nanguang residences, Jingfeng dining hall and Phase I shops.

Blender X north / Y west. In a facade batch X points to the viewer's
right (east) and Y into the building. Buildings stand on separate pads
whose actual heights are sampled at runtime from the same roadGrade field.
Run through tools/slot, then npm run pack -- nanguang-life.
"""
import json
import sys
from math import pi, sin, cos, atan2, hypot
from pathlib import Path
from random import Random
from shutil import copy2
from time import time_ns

import bpy as B
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import fabricate as f
from campus import MATERIALS, STONE, PLASTER, BRICK, CUT, GLASS, METAL, ROOF, LIGHT, MASON, room

PAINT, SIGN = 'NanguangPaint', 'NanguangSign'
rng = Random(1952)
walls, stairs, pads = [], [], {}
links = {}
front = -pi / 2


def pad(key, bounds, point, transition):
    pads[key] = dict(bounds=bounds, sample=point, transition=transition)


def plot(key, north, west, angle=front):
    global site, rotation, origin
    site = key
    rotation = angle
    origin = f.local((north, west, 0), rotation)


def place(name, builder, offset=0):
    """Build each facade type once and link its mesh across all storeys."""
    if name not in links:
        mesh = builder()
        obj = mesh.finish(site+'_'+name, site)
        links[name] = obj.data
    else:
        obj = B.data.objects.new(site+'_'+name, links[name])
        f.coll(site).objects.link(obj)
    obj.location = origin @ Vector((0, 0, offset))
    obj.rotation_euler.z = rotation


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


def sign(b, row, x, y, z, w, h):
    # A single 1024² atlas. Row 15 is the vertical canteen inscription.
    u, v = (row % 2)/2, (row//2)/8
    uv = [(u+.002, 1-v-.122), (u+.498, 1-v-.122),
          (u+.498, 1-v-.003), (u+.002, 1-v-.003)]
    b.box(METAL, x, y+.053, z, w+.07, .10, h+.07)
    b.panel(SIGN, [(x+dx*w, y, z+dz*h) for dx, dz in
                   ((-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5))],
            uv[3:]+uv[:3] if row == 15 else uv)


def window(b, x, y, z, w, h, n=2, trim=True, seed=None):
    room(b, x, y-.018, z, w, h, rng.uniform(.34, .96) if seed is None else seed)
    for i in range(n+1):
        b.box(METAL, x+w*(i/n-.5), y-.042, z+h/2, .055, .078, h+.04)
    b.box(METAL, x, y-.043, z+.72*h, w, .074, .06)
    if trim:
        for dz in (0,h):
            b.box(PLASTER, x, y-.09, z+dz, w+.22, .26, .114)


def roof(b, width, depth, height, pitch):
    # Two canted slabs, a rolled ridge, cappings and raised verge ends.
    run = depth/2+.71
    angle = atan2(pitch, run)
    b.box(PLASTER, 0, depth/2, height-.14, width+1.4, depth+1.4, .32)
    b.box(CUT, 0, depth/2, height-.39, width+.86, depth+.87, .16)
    for side in (-1,1):
        y = depth/2+side*run/2
        z = height+pitch/2
        b.box(ROOF, 0, y, z, width+1.14, hypot(run,pitch), .22, (-side*angle,0,0))
        for end in (-1,1):
            x = end*(width/2+.57)
            b.box(PLASTER, x, y, z+.04, .24, hypot(run,pitch)+.12, .37, (-side*angle,0,0))
            b.bar(CUT, (x, depth/2+side*1.25,height+pitch-.24),
                  (x+end*.39, depth/2, height+pitch+.42), .18, .18)
    b.tube(ROOF, (-width/2-.68, depth/2, height+pitch+.044),
           (width/2+.68, depth/2, height+pitch+.044), .19, n=10)
    original = b.tr
    for side in (-1,1):
        b.tr = f.local((side*(width/2-.23),depth/2,0),side*pi/2)
        if original is not None:
            b.tr = original @ b.tr
        b.prism(BRICK,[(-run,height),(run,height),(0,height+pitch)],0,.4)
        b.tr = original


def side_windows(b, width, depth, levels, spacing, count):
    for side in (-1,1):
        b.tr = f.local((side*width/2, depth/2, 0), side*pi/2)
        for i in range(levels):
            for j in range(count):
                window(b, (j+.5-count/2)*depth/count, 0, i*spacing+1.04,
                       depth/count*.53, spacing*.54)
        b.tr = None


def hall_base(n):
    b = f.Batch()
    w = n*2.8
    b.box(STONE, 0, 6, 1.68, w, 12, 3.96)
    b.box(MASON, 0, 6, .25, w+.15, 12.15, .54)
    for i in range(n):
        x = (i+.5-n/2)*2.8
        if abs(x)>2:
            window(b,x,0,.84,1.78,2.05)
        b.box(PLASTER, x-1.32, -.06, 2.04, .16, .13, 2.96)
    window(b,0,0,.42,4.1,2.77,4)
    for side in (-1,1):
        b.box(PAINT,side*.11,-.13,1.54,.058,.078,.78,color=f.rgb('d99345'))
        x = 2.38*side
        b.box(METAL,x,-.16,2.17,.29,.26,.63)
        b.box(LIGHT,x,-.32,2.17,.21,.076,.48)
        b.bar(METAL,(x,-.03,4.06),(x,-1.9,3.42),.065,.065)
        for y, z in ((-.65,.42),(-2.25,.14)):
            b.tube(METAL,(x,y,z),(x,y,z+.87),.046,n=8)
        b.tube(METAL,(x,-.59,1.30),(x,-2.32,1.00),.048,n=8)
        # Granite flower trough with clipped foliage on both sides of stairs.
        b.box(CUT,side*(w/4+1.5),-.59,.16,w/2-3.24,1.16,.41)
        for i in range(n-4):
            b.sphere(PAINT,side*(3.85+1.4*i),-.63,.47,.79,.51,rng.uniform(.29,.62),
                     n=7,k=4,color=f.rgb(rng.choice(['597635','779447','456229','6a8a48'])))
    for i, reach in enumerate((2.4,2,1.6)):
        b.box(CUT,0,-reach/2,.14*i+.07,4.9,reach,.14)
    b.box(METAL,0,-1.09,3.39,5.66,2.23,.18)
    b.box(LIGHT,0,-1.75,3.28,4.92,.081,.07)
    b.box(PLASTER,0,6,3.56,w+.54,12.5,.38)
    b.tr = f.local((0,12,0),pi)
    for i in range(n):
        window(b,(i+.5-n/2)*2.8,0,.87,1.82,1.91)
    b.tr = None
    side_windows(b,w,12,1,3.64,3)
    roof(b,w,12,19.83,1.97)
    return b


def laundry(b,x,z):
    if rng.random()>.35:
        return
    cloth = f.rgb(rng.choice(['fff5e8','6999be','eaab80','f8ebcc','344965','a0ceca']))
    x += rng.uniform(-.32,.32)
    b.tube(METAL,(x,.48,z+2.58),(x,.48,z+2.42),.018,n=5)
    b.prism(PAINT,[(x+u,z+2.44+v) for u,v in [
        (-.18,0),(-.45,-.17),(-.38,-.37),(-.26,-.30),(-.29,-.81),
        (.27,-.83),(.25,-.30),(.39,-.36),(.45,-.17),(.18,0),(0,-.08)]],
        .48,.039,cloth)


def upper(n):
    b = f.Batch()
    w = n*2.8
    b.box(STONE,0,6.06,1.59,w,8.8,3.21)
    b.box(PLASTER,0,6,.012,w+.18,12.28,.21)
    for i in range(n):
        x = (i+.5-n/2)*2.8
        b.box(PLASTER,x-1.4,.72,1.61,.21,1.86,3.22)
        if i%4 in (1,2):
            window(b,x,1.66,.16,1.72,2.37,trim=False)
            for z in (.23,1.12):
                b.box(BRICK,x,.05,z,2.71,.17,.145)
            for j in range(9):
                b.box(BRICK,x+(j-4)*.298,.046,.67,.107,.14,.81)
            b.box(METAL,x,.48,2.58,2.72,.045,.045)
            # Bracket, grille and condenser fan on the outward face.
            u = x+(.905 if i%4==2 else -.905)
            b.box(METAL,u,.97,1.19,.83,.63,.098)
            b.box(PLASTER,u,.96,1.54,.76,.52,.56)
            b.tube(METAL,(u,.71,1.54),(u,.669,1.54),.217,n=12)
            for j in range(5):
                b.box(STONE,u,.654,1.54+(j-2)*.073,.405,.024,.019)
        else:
            b.box(STONE,x,.89,1.62,2.79,1.79,3.05)
            window(b,x,0,.85,1.76,1.81)
            for j in range(rng.choice((0,1,2,4,7))):
                b.box(CUT,x,-.187,2.52-.132*j,1.81,.104,.102)
    b.box(PLASTER,w/2,.72,1.61,.21,1.86,3.22)
    b.tr = f.local((0,10.46,0),pi)
    for i in range(n):
        x = (i+.5-n/2)*2.8
        window(b,x,0,.14,1.25,2.26,trim=False)
        b.box(STONE,x-1.4,-1.37,1.61,.21,.26,3.22)
    b.box(PLASTER,0,-1.34,.54,w,.19,.96)
    b.box(BRICK,0,-1.34,1.09,w,.20,.13)
    b.tr = None
    for side in (-1,1):
        b.box(STONE,side*(w/2-.12),6,1.62,.24,12,3.11)
    side_windows(b,w,12,1,3.22,3)
    return b


def dorm(number, key, x, west, n):
    plot(key,x,west)
    w = 2.8*n
    place('Ground'+str(n),lambda:hall_base(n))
    for i in range(5):
        place('Upper'+str(n),lambda:upper(n),3.64+3.22*i)
    b = f.Batch()
    for j in range(5):
        for i in range(n):
            if i%4 in (1,2):
                laundry(b, (i+.5-n/2)*2.8,3.64+3.22*j)
    sign(b,number-1,0,-2.23,3.48,2.92,.72)
    place('Residence'+str(number),lambda:b)
    solid(-w/2-.13,w/2+.13,-.15,12.15,20)
    for side in (-1,1):
        solid(side*(w/2-.12),side*3.12,-1.18,0,.87)
        solid(side*2.32,side*2.44,-2.32,0,1.32)
    stairs.append([key,x,west])


def arcade(b, width, count, offset=0):
    for i in range(count+1):
        x = offset+(i/count-.5)*width
        b.box(PLASTER,x,.23,2.07,.52,.55,4.48)
        b.box(MASON,x,.23,.19,.64,.69,.56)
        b.box(CUT,x,.23,3.87,.66,.74,.38)
        solid(x-.32,x+.32,-.115,.575,4.32)
        if i<count:
            b.box(LIGHT,x+width/count/2,2.1,3.99,1.52,.28,.096)


def shops():
    plot('Market',290,279.6)
    b = f.Batch()
    b.box(STONE,0,11,1.9,43.2,14,4.42)
    b.box(CUT,0,9,4.24,43.85,18.39,.4)
    b.box(BRICK,0,9,6.46,43.2,17.8,4.22)
    solid(-21.6,21.6,3.74,18.1,9.2)
    arcade(b,43.2,6)
    for i, paint in enumerate(['236654','964f35','2e5771','b96527','408974','9b3238']):
        x = (i-2.5)*7.2
        window(b,x,4,.04,6.43,3.29,6,False,.823)
        for dx in (-.13,.13):
            b.box(CUT,x+dx,3.84,1.16,.059,.17,.69)
        for dx in (-1.55,1.55):
            window(b,x+dx,.10,5.18,2.48,2.42)
        # Individual projecting striped valances and lamp boxes.
        for j in range(13):
            color = f.rgb(paint if j%2==0 else 'f1d9ae')
            b.box(PAINT,x+(j-6)*.52,-.72,3.89,.52,1.17,.058,(.32,0,0),color)
            b.box(PAINT,x+(j-6)*.52,-1.27,3.59,.52,.06,.26,color=color)
        sign(b,8+i,x,-.34,4.31,5.36,.99)
    b.tr = f.local((0,18,0),pi)
    for i in range(12):
        x = (i-5.5)*3.6
        window(b,x,0,1,2.64,2.12)
        window(b,x,.10,5.18,2.64,2.42)
    b.tr = None
    # East gable, including return inside the covered walk.
    b.tr = f.local((21.6,9,0),pi/2)
    for j in range(5):
        for z in ([5.18] if j==0 else [1,5.18]):
            window(b, (j-2)*3.55, 0, z, 2.16, 2.14)
    b.tr = None
    roof(b,43.2,18,8.81,2.17)
    place('Shopfront',lambda:b)

    # West wing turns with Nanguang Road. A return lobby closes the wedge
    # between the two blocks. Its triangular footprint narrows to the south.
    plot('Market',290,301.2,-.75)
    wing = f.Batch()
    length, depth = 26, 11.5
    wing.box(BRICK,-length/2,depth/2,4.15,length,depth,8.89)
    solid(-length,0,0,depth,8.6)
    for side in (1,-1):
        wing.tr = f.local((-length/2,depth if side<0 else 0,0),pi if side<0 else 0)
        for j in range(7):
            x = (j-3)*3.58
            window(wing,x,0,.14 if j==3 else 1,2.85,3.21 if j==3 else 2.35)
            window(wing,x,0,5,2.78,2.32)
        wing.box(PLASTER,0,-.12,4.32,length+.4,.57,.48)
    wing.tr = f.local((-length,depth/2,0),-pi/2)
    for j in (-3.5,0,3.5):
        for z in (1,5):
            window(wing,j,0,z,2.41,2.36)
    wing.tr = f.local((-length/2,0,0))
    roof(wing,length,depth,8.81,1.56)
    wing.tr = None
    place('WestWing',lambda:wing)
    plot('Market',290,301.2)
    b = f.Batch()
    # Local X is east. The join spans 8.4 metres west and 7.8 north.
    b.box(STONE,-4.2,13,4.22,8.4,10,9)
    b.box(PLASTER,-4.2,13,8.88,8.72,10.45,.44)
    solid(-8.4,0,8,18,9)
    b.tr = f.local((-4.2,18,0),pi)
    for j in (-2.1,2.1):
        for z in (1,5):
            window(b,j,0,z,3.01,2.48)
    b.tr = None
    # Sloping party wall where the wing meets the tall stairwell.
    b.add(BRICK, [(x,y,z) for z in (-.21,8.72) for x,y in
                  ((0,0),(0,8.1),(-8.4,8.1))],
          [(2,1,0),(3,4,5)]+f.shell(3))
    for i in range(20):
        solid(-8.4*(i+1)/20,0,i*.405,(i+1)*.405,9)
    place('Return',lambda:b)


def dining():
    plot('Dining',319,234.5)
    b = f.Batch()
    b.box(STONE,0,31.8,1.98,66,55.6,4.41)
    solid(-33,33,3.89,59.71,15)
    b.box(PLASTER,0,29.8,4.23,66.51,60.14,.38)
    b.box(STONE,0,29.8,8.37,66,59.31,8.12)
    b.box(PLASTER,0,29.8,12.51,66.67,60.09,.34)
    arcade(b,66,12)
    for j in range(12):
        x = (j-5.5)*5.5
        window(b,x,4,.09,5.04,3.47,4,False,.828)
        # The front curtain wall spans two floors. Spandrel rails separate
        # its 2 x 4 vertical glass courses from the clerestory above.
        for k in range(2):
            window(b,x,.14,4.44+k*3.93,5.45,3.86,3,False)
    for side in (-1,1):
        x = side*11
        b.box(BRICK,x,-.24,6.68,6.18,1.67,13.81)
        b.box(PLASTER,x,-.24,13.64,6.74,2.08,.31)
        for j in range(3):
            window(b,x+side*.73,-1.08,.39+j*4,1.7,3.66)
        solid(x-3.09,x+3.09,-1.08,.6,14)
        b.box(CUT,x,-1.76,.25,6.42,1.47,.66)
        solid(x-3.21,x+3.21,-2.5,-1,.9)
        for j in range(10):
            b.sphere(PAINT,x+(j-4.5)*.61,-1.78,.74,.49,.61,.42,n=7,k=4,color=f.rgb('5f7f36'))
    sign(b,15,9.41,-1.22,8.91,1.22,5.06)
    # West/east service wings flank a raised, overhanging clerestory.
    for side in (-1,1):
        for j in range(35):
            b.box(PLASTER,side*(13.84+.54*j),.24,13.27,.17,.22,1.19)
        b.box(CUT,side*23.4,.24,13.9,19.26,.42,.22)
    b.box(PLASTER,0,29.8,14.04,27.6,59.45,3.02)
    b.box(PLASTER,0,29.8,15.66,31,63.8,.46)
    b.box(CUT,0,29.8,15.98,31.24,64.04,.22)
    for a in (0,pi):
        b.tr = f.local((0,59.6 if a else 0,0),a)
        for i in range(5):
            window(b,(i-2)*5.5,0,13.01,4.94,2.11,3,False)
    b.tr = None
    for side in (-1,1):
        b.tr = f.local((side*33,29.8,0),side*pi/2)
        for j in range(10):
            x = (j-4.5)*5.42+1.8
            for k in range(3):
                window(b,x,0,.78+k*4.12,4.61,3.16,4)
            b.box(BRICK,x-2.63,-.13,6.22,.58,.41,12.65)
        b.tr = f.local((side*13.8,29.8,0),side*pi/2)
        for j in range(9):
            window(b,(j-4)*6.4,0,13,5.74,2.11,4,False)
    b.tr = f.local((0,59.6,0),pi)
    for j in range(12):
        x = (j-5.5)*5.5
        for k in range(3):
            window(b,x,0,.78+k*4.12,4.76,3.16,4)
    b.tr = None
    place('Jingfeng',lambda:b)
    # Linked, welded bicycle hoops. Gaps at the ends and through centre.
    def hoop():
        m = f.Batch()
        for x in (-.38,.38):
            m.lathe(METAL,x,0,[(-.15,.092),(.03,.092),(.05,.04),(.75,.04)],8)
            m.tube(PAINT,(x,0,.44),(x,0,.61),.042,n=8,color=f.rgb('d54c32'))
        m.tube(METAL,(-.38,0,.75),(.38,0,.75),.041,n=8)
        return m
    for x in (354,361,368,375):
        for y in (275,297):
            plot('Dining',x,y)
            solid(-18.5,.5,-.12,.12,.81)
            for j in range(19):
                plot('Dining',x,y+j)
                place('Hoop',hoop)


def build():
    f.clean()
    f.register({**MATERIALS, PAINT:'ffffff', SIGN:'ffffff'})
    pad('South',[304,328,-184,0],[317,-85],10)
    pad('Middle',[340,364,-184,0],[352,-85],10)
    pad('North',[376,400,-128,0],[388,-85],10)
    pad('Dining',[314,384,-324,-196],[347,-235],6)
    # Follow the diagonal west wing. A rectangular pad here would
    # extend through the outer lane on Nanguang Road.
    pad('Market',[286,309,-306,-254],[289,-287],5)
    pad('MarketBend',[277,309,-319,-303],[289,-287],5)
    pad('MarketTip',[270,300,-328,-310],[289,-287],7)
    for i, (key,x,y,n) in enumerate([
            ('South',312,26.5,18), ('Middle',347,26.5,18), ('North',382,29.4,20),
            ('South',311,91,20), ('Middle',346,91,20), ('North',382,96.8,20),
            ('South',310,155.6,18), ('Middle',345,155.6,18)]):
        dorm(i+1,key,x,y,n)
    shops()
    dining()
    root = f.ROOT
    path = root/'art/NanguangLife.blend'
    (root/'art/exports').mkdir(exist_ok=True)
    if path.exists():
        backup = root/'.work/nanguang-backup'
        backup.mkdir(parents=True,exist_ok=True)
        copy2(path,backup/f'{time_ns()}.blend')
    schedule = dict(pads=pads, stairs=stairs,
                    walls=[[round(v,4) for v in wall] for wall in walls])
    (root/'src/scene/nanguang.json').write_text(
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
    f.export('NanguangLife')


if __name__=='__main__':
    build()
