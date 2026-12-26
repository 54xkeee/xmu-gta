"""South Gate 1, Qunxian East Road and Tan Kah Kee Innovation Laboratory.
Run with Blender 5.2 at repository root. All dimensions in metres, X north,
Y west. Positions and vertical control are shared with the walking simulation.
"""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.realpath(__file__)))
from campus import *

SITE = json.loads((ROOT/'src/scene/southLab.json').read_text())
GRADE = SITE['grade']
ENTRY = '07 · South Gate 1'
ROAD = '07 · Qunxian East'
COURT = '07 · Innovation laboratories'
GREEN = 'SouthJade'
ENAMEL = 'SouthEnamel'
SIGN = 'SouthWayfinding'
PALM = 'SouthPalm'
VENT = 'CampusVent'
WHITE = rgb('f8f4df')
RED = rgb('c93224')
YELLOW = rgb('ffbd38')
LINKS = {}


def linked(key, factory, name, category, xyz, angle=0, scale=(1, 1, 1)):
    if key not in LINKS:
        obj = factory().finish(name, category)
        LINKS[key] = obj
    else:
        obj = LINKS[key].copy()
        coll(category).objects.link(obj)
        obj.name = name
    obj.location = xyz
    obj.rotation_euler.z = angle
    obj.scale = scale


def sign(b, row, x, y, z, w, h):
    a, d = row/8+.003, (row+1)/8-.003
    panel(b, SIGN, x-w/2, x+w/2, z-h/2, z+h/2, y, uv=[(0,a),(1,a),(1,d),(0,d)])


def bay(kind):
    """One linked, five-storey section. Standard width 6 m, inside +Y."""
    b = Batch()
    entry = kind == 'Lobby'
    end = kind == 'Stair'
    b.box(MASON, 0, .316, 2.07, 6, .38, 4.68, color=.85)
    b.box(BRICK, 0, .334, 12.5, 6, .36, 16.4, color=.92)
    for z,h,c in [(.18,.6,.62),(.54,.18,.93),(4.42,.42,.85),
                  (4.72,.12,.78),(20.28,.4,.82),(20.54,.16,.57)]:
        rect(b, CUT, 0, .2, z, 6, .42, h, c)
    for side in [-1, 1]:
        x = side*2.66
        rect(b, STONE, x, .16, 10.21, .67, .48, 20.48, .98)
        for z,h,d in [(.32,.74,.6),(.77,.15,.65),(3.78,.16,.59),(4.38,.36,.57),(20.16,.32,.67)]:
            rect(b, CUT, side*2.605, .1, z, .79, d, h, .96)
        rect(b, MASON, x, -.31, 12.36, .13, .034, 15.05, .65)
    if entry:
        door(b, b, 0, 4.28, h=3.22, y=-.28, z=.42)
        for s in [-1,1]:
            rect(b, STONE, s*2.24, .14, 2.1, .28, .68, 3.7)
        rect(b, CUT, 0, .12, 3.83, 4.49, .71, .32)
    else:
        window(b,None,0,.73,4.32,2.47,y=.094,n=4,m=STONE,depth=.32)
        # Segmental heads with individually dressed voussoirs and keystone.
        for i in range(13):
            a = (i-6.5)*.12
            pts = [(r*sin(t), .22+r*cos(t)) for t,r in [
                (a,3.1), (a,3.49), (a+.118,3.49), (a+.118,3.1)]]
            b.prism(CUT,pts,-.19,.48 if i==6 else .36,.8+(i%3)*.07)
        for s in [-1,1]:
            rect(b, STONE, s*2.26, .14, 1.64, .22, .52, 2.02)
        rect(b, MASON, 0, .13, .68, 4.68, .49, .15)
    for j in range(4):
        z = 4.88+3.83*j
        rect(b, CUT, 0, .19, z, 6, .36, .17, .89)
        w = 3.12 if end else 4.08
        window(b,None,0,z+.74,w,2.34,y=.105,n=4,depth=.25)
        rect(b, STONE, 0, .17, z+.61, w+.35, .46, .21)
        rect(b, PLASTER, 0, .18, z+3.21, w+.35, .45, .21, .9)
        for s in [-1,1]:
            rect(b, STONE, s*(w/2+.08), .18, z+1.9, .18, .36, 2.51, .86)
        if end:
            for s in [-1,1]:
                rect(b, VENT, s*2, .19, z+1.92, .44, .28, 2.68)
        if entry:
            rect(b, STONE, 0, -.12, z+.48, 4.6, .79, .23, .87)
            b.box(METAL, 0, -.81, z+1.44, 4.54, .071, .09)
            for i in range(15):
                b.box(METAL,(i-7)*.312,-.81,z+1,.047,.047,.88)
    return b


def wing(i, key, x0, x1, w0, w1, count, face):
    L, D = w1-w0, x1-x0
    z = GRADE['TK3' if key=='TK3' else 'Labs']
    label = key+'_'+str(i)
    b = Batch()
    b.box(BRICK,(x0+x1)/2,(w0+w1)/2,z+10.29,D-.97,L-.97,20.76)
    b.box(PLASTER,(x0+x1)/2,(w0+w1)/2,z+20.62,D+.8,L+.8,.31,color=.87)
    b.box(STONE,(x0+x1)/2,(w0+w1)/2,z+.2,D+.41,L+.41,.69,color=.74)
    for s in [-1,1]:
        for q in [-1,1]:
            X,W=(x0 if s<0 else x1),(w0 if q<0 else w1)
            b.box(STONE,X,W,z+10.22,.8,.8,20.61)
            b.box(CUT,X,W,z+.39,1,1,1.08)
    b.finish(label+'_Core',COURT)
    ends = round(D/5.9)
    for side,(x,w,angle,n,length) in enumerate([
            (x1,w0,pi/2,count,L),(x0,w1,-pi/2,count,L),
            (x0,w0,0,ends,D),(x1,w1,pi,ends,D)]):
        step = length/n
        for j in range(n):
            off = step*(j+.5)
            pos = x+cos(angle)*off,w+sin(angle)*off,z
            kind = 'Stair' if side>=2 or j in (1,n-2) else 'Lab'
            if j==n//2 and face and side==(0 if face>0 else 1):
                kind='Lobby'
                portico(label,pos,angle,int(key[-1]))
            linked(kind, lambda:bay(kind),label+'_'+kind,COURT,pos,angle,(step/6,1,1))
    if L>D:
        roof(label+'_Ridge',(x1,w0,z),pi/2,L,D,20.78,D*.16,1.46,False,COURT)
    else:
        roof(label+'_Ridge',(x0,w0,z),0,D,L,20.78,L*.16,1.46,False,COURT)


def portico(label,pos,angle,row):
    b=Batch()
    b.tr=local(pos,angle)
    for i in range(3):
        y=-2.7+.4*i
        b.box(STONE,0,y/2,.14*i+.06,5.7,-y,.16,color=.89)
        b.box(CUT,0,y-.009,.14*i+.12,5.71,.035,.04)
    for s in [-1,1]:
        x=s*3.06
        b.box(MASON,x,-1.29,.28,.42,2.91,.8,color=.77)
        b.box(CUT,x,-1.29,.72,.45,2.91,.12)
        b.box(STONE,x,-1.96,2.55,.4,.44,3.67)
        b.box(LIGHT,x,-2.192,2.64,.14,.05,1.22)
        b.box(METAL,x,-1.38,1.44,.07,2.62,.08)
        for j in range(9):
            b.box(METAL,x,-.2-.3*j,1.1,.042,.042,.68)
    b.box(CUT,0,-1.29,4.25,7.32,3.25,.34)
    b.box(METAL,0,-1.3,4.59,7.47,3.42,.38)
    b.box(LIGHT,0,-2.45,4.05,4.62,.19,.09)
    sign(b,row,0,-3.02,4.43,5.9,.95)
    b.finish(label+'_Portico',COURT)


def gallery(i,key,x0,x1,w0,w1):
    b=Batch()
    length=x1-x0
    z=GRADE['TK3' if key=='TK3' else 'Labs']
    for k in range(4):
        sill=z+4.55+k*3.83
        b.box(CUT,(x0+x1)/2,(w0+w1)/2,sill,length,w1-w0+.39,.34)
        for s in [1,-1]:
            b.tr=local((x0 if s==1 else x1,w0 if s==1 else w1,sill),0 if s==1 else pi)
            n=max(2,round(length/2.7))
            for j in range(n):
                u=length/n
                room(b,(j+.5)*u,.02,.24,u,2.79)
                rect(b,METAL,j*u,.11,1.87,.13,.24,3.58)
            rect(b,STONE,length/2,.12,3.38,length,.24,.72)
            rect(b,METAL,length/2,.12,1.17,length,.2,.1)
            b.tr=None
    b.box(PLASTER,(x0+x1)/2,(w0+w1)/2,z+19.95,length,w1-w0+.52,.35)
    b.finish(key+'_Gallery'+str(i),COURT)


def gate():
    x,w=SITE['gate']
    z=GRADE['Gate']
    b=Batch()
    b.tr=local((x,w,z),-pi/2)
    # Half-round splitter noses and battered concrete footing.
    for i in range(2):
        r=1.28-i*.04
        y=.06 if i else -.04
        outline=[(r*cos(j*pi/24),s*2.54+r*sin(j*pi/24)) for s,lo in [(1,0),(-1,24)] for j in range(lo,lo+25)]
        pts=[(u,v,h) for h in (y-.1,y+.1) for u,v in outline]
        n=len(outline)
        b.add(CUT,pts,[tuple(range(n,2*n)),*shell(n)],.75 if i==0 else 1)
    b.box(GREEN,0,0,.68,2.12,3.24,1.04)
    b.box(METAL,0,0,.29,2.17,3.29,.13)
    for h,a,d,m in [(2.74,.12,.03,GREEN),(2.81,.055,.07,ENAMEL),
                    (2.94,.22,.66,GREEN),(3.09,.13,.71,CUT),(3.18,.07,.67,GREEN)]:
        b.box(m,0,0,h,2.2+d*2,3.23+d*2,a,color=YELLOW if m==ENAMEL else 1)
    for s in [-1,1]:
        b.tr=local((x,w,z),-pi/2)
        b.box(LIGHT,s*1.45,0,2.82,.19,3.35,.037)
        b.box(METAL,s*1.038,0,1.79,.09,3.23,2.04)
        for q in [-1,1]:
            b.box(GREEN,s*1.04,q*1.59,1.58,.12,.12,2.79)
            b.box(CUT,s*1.09,q*1.64,1.58,.03,.03,2.79)
        b.tr=local((x-s*1.61,w,z),-pi/2*s)
        window(b,None,0,1.1,1.95,1.56,y=-.01,n=3,m=METAL,depth=.07)
        sign(b,0,0,-.04,.735,1.77,.49)
        # Barrier drive, sensor mast, red and green lenses and camera hood.
        b.box(GREEN,.82,-.53,.66,.48,.48,1)
        b.box(CUT,.82,-.53,1.17,.51,.51,.081)
        b.box(METAL,.82,-.78,.74,.36,.055,.68)
        for j in range(7):
            b.box(CUT,.82,-.818,.49+.052*j,.31,.035,.02)
        b.box(ENAMEL,.82,-.82,.959,.26,.036,.086,color=YELLOW)
        b.box(GREEN,.26,-1.07,.85,.43,.35,1.38)
        b.box(METAL,.26,-1.26,1.236,.402,.057,.62)
        for j,c in enumerate([rgb('19584a'),RED]):
            b.tube(ENAMEL,(.26,-1.3,1.09+j*.29),(.26,-1.33,1.09+j*.29),.104,n=16,color=c)
        b.lathe(GREEN,.48,-1.15,[(.16,.138),(.27,.138),(.29,.063),(2.08,.063)],14)
        b.box(ENAMEL,.48,-1.27,2.119,.235,.49,.22,color=WHITE)
        b.box(METAL,.48,-1.531,2.119,.194,.05,.175)
        for y,r,c in [(-1.566,.078,WHITE),(-1.598,.055,rgb('192e37'))]:
            b.tube(ENAMEL,(.48,y,2.12),(.48,y-.033,2.12),r,n=12,color=c)
        for j in range(15):
            b.box(ENAMEL,1.16+j*.222,-.54,1.032,.222,.102,.142,color=RED if j%2==0 else WHITE)
        b.tr=local((x,w-s*1.079,z),0 if s==1 else pi)
        window(b,None,0,1.05,3.05,1.61,y=-.011,n=5,m=METAL,depth=.076)
        for i in range(27):
            b.box(GREEN,(i-13)*.09,0,.64,.044,.05,.71,color=.79)
        b.box(VENT,-1.06,-.04,.64,.72,.08,.55)
        for j in range(7):
            b.box(CUT,-1.06,-.09,.43+j*.069,.61,.04,.018,color=.69)
    b.finish('Gate_Inspection',ENTRY)
    b=Batch()
    b.tr=local((x,w,z),-pi/2)
    for s in [-1,1]:
        for y in [-4.5,4.5]:
            b.lathe(GREEN,s*5.55,y,[(-.12,.12),(.04,.12),(.12,.083),(.87,.083),(.9,.062)],12)
            b.lathe(ENAMEL,s*5.55,y,[(.7,.087),(.78,.087)],12,color=WHITE)
        b.box(MASON,s*9.2,0,.63,3.4,.53,1.59)
        b.box(CUT,s*9.2,0,1.46,3.54,.64,.14)
        for a in [7.5,10.9]:
            b.box(STONE,s*a,0,.92,.72,.78,2.25)
            b.box(CUT,s*a,0,2.1,.86,.86,.18)
            b.box(MASON,s*a,0,.3,.82,.83,.73)
    b.finish('Gate_Bollards',ENTRY)


def markings():
    b=Batch()
    x,w=SITE['gate']
    for s in [1,-1]:
        b.tr=local((x,w,GRADE['Gate']+.013),-pi/2*s)
        def paint(a,d,c,f,color):
            deck(b,a,c,d,f,0,color,ENAMEL)
        paint(4.53,-14,4.65,14,WHITE)
        paint(1.38,-2.74,1.5,2.74,YELLOW)
        paint(1.5,-3.46,4.53,-3.24,WHITE)
        paint(-.06,-14,.06,-9,YELLOW)
        for i in range(10):
            y=-3.91-.51*i
            b.bar(ENAMEL,(0,y,0),(.97-(i*.096),y-.46,0),.087,.005,YELLOW)
        for side in [-1,1]:
            b.bar(ENAMEL,(side*1.44,-2.74,0),(side*.07,-9,0),.114,.005,YELLOW)
        paint(2.76,-8.33,3.01,-5.99,WHITE)
        b.panel(ENAMEL,[(2.12,-5.99,0),(3.64,-5.99,0),(2.88,-4.61,0)],color=WHITE)
        if s==-1:
            for j in range(12):
                u=(j-6)*.73
                paint(u,-12.2,u+.37,-9.7,WHITE)
    b.finish('Gate_Markings',ENTRY)


def stop(i):
    x,w,angle=SITE['stops'][i]
    b=Batch()
    b.tr=local((x,w,GRADE['Stop'][i]),pi/2+angle)
    b.box(STONE,0,0,-.103,8.2,2.36,.38,color=.81)
    for s in [-1,1]:
        for k in [1,3.7]:
            b.box(GREEN,s*k,.74,1.53,.15,.16,3.1)
            b.box(MASON,s*k,.74,.24,.29,.27,.35)
            b.bar(GREEN,(s*k,.78,2.29),(s*k,-.96,2.95),.11,.1)
        for k in [1.53,3.18]:
            b.box(METAL,s*k,.24,.27,.1,.47,.42)
        for j in range(4):
            b.box(ENAMEL,s*2.35,.057+j*.135,.51,2.33,.106,.08,color=rgb('a06341'))
            b.box(ENAMEL,s*2.35,.537,.65+j*.112,2.33,.075,.082,color=rgb('955338'))
        window(b,None,s*2.35,1.05,2.52,1.58,y=.78,n=3,m=GREEN,depth=.12)
        b.box(LIGHT,s*2.4,-.37,2.887,2.21,.25,.052)
    b.box(GREEN,0,.77,1.43,1.85,.17,2.69)
    b.box(CUT,0,.67,1.47,1.56,.05,1.61)
    sign(b,6+i,0,.628,1.55,1.45,1.42)
    b.box(GREEN,0,0,3,8.5,2.65,.19)
    b.box(CUT,0,0,3.19,8.66,2.81,.17)
    b.box(GREEN,0,-1.31,3.14,8.71,.31,.53)
    sign(b,4+i,0,-1.48,3.14,4.2,.51)
    b.finish('Stop_'+str(i),ROAD)


def palm():
    b=Batch()
    profile=[(-.48,.24),(.26,.2),(4.72,.126),(5.71,.16),(6.18,.125)]
    b.lathe(PALM,0,0,profile,10,color=rgb('675444'))
    for i in range(14):
        h=3.62+i*.15
        b.lathe(PALM,0,0,[(h,.157),(h+.064,.165)],8,color=rgb('675745' if i%2 else '846854'))
    # Two staggered crowns with drooping, tapered pinnae.
    for j in range(16):
        b.tr=local((0,0,6+j*.019),j*2.4)
        up=j%3==1
        reach=1.76 if up else 2.44
        def point(t):
            return reach*t,0,(3.26 if up else 2.42)*t-2.54*t*t
        for k in range(4):
            b.tube(PALM,point(k/4),point((k+1)/4),.044-k*.009,.034-k*.009,4,color=rgb('687234'),caps=False)
        color=rgb(['365e30','638e3d','437333','4d812e'][j%4])
        for i in range(11):
            t=(i+1)/12
            x,_,z=point(t)
            for side in [1,-1]:
                d=.46*(1-.71*t*t)
                edge=(x+.23,d*side,z-.27+.18*t)
                pts=[(x-.027,0,z),point(t+.081),edge]
                b.add(PALM,pts,[(0,1,2),(2,1,0)],color=color)
    return b


def lamp():
    b=Batch()
    b.lathe(GREEN,0,0,[(-.36,.19),(.22,.19),(.56,.104),(6.03,.062)],10)
    b.sweep(GREEN,[(0,0,5.81),(0,0,6.23),(.3,0,6.51),(1.7,0,6.51)],.061,n=7)
    b.box(GREEN,1.88,0,6.51,1.23,.48,.128)
    b.box(LIGHT,1.96,0,6.43,.95,.39,.066)
    return b


def shrubs():
    b=Batch()
    b.box(CUT,0,0,.05,1.22,5.53,.32)
    b.box(MASON,0,0,.246,1.28,5.63,.087)
    for i in range(26):
        b.sphere(PALM,.22*(-1)**i,-2.5+i*.2,.425,.37,.365,.28+.04*(i%3),6,3,
                 color=rgb(['466325','5c8239','688c36'][i%3]))
    return b
def save_district(name):
 # Preserve the previous editable scene, including any hand edits, and
 # never serialize a machine-local file browser directory into the .blend.
 from shutil import copy2
 from time import time_ns
 path=ROOT/'art'/f'{name}.blend'
 if path.exists():
  archive=ROOT/'.work/south-lab-backup'
  archive.mkdir(exist_ok=True,parents=True)
  copy2(path,archive/f'{name}-{time_ns()}.blend')
 (ROOT/'art/exports').mkdir(exist_ok=True)
 B.context.scene.render.filepath='//'
 for screen in B.data.screens:
  for area in screen.areas:
   for space in area.spaces:
    if space.type=='FILE_BROWSER' and space.params:
     space.params.directory=b'//'
 B.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
 B.ops.wm.open_mainfile(filepath=str(path),load_ui=False,use_scripts=False)
 export(name)


def build():
    base()
    register({GREEN:('1f574d',.44,.2),ENAMEL:('ffffff',.53),PALM:'ffffff',
              SIGN:'ffffff',VENT:('313d42',.47,.36)})
    for i,row in enumerate(SITE['wings']):
        wing(i,*row)
    for i,row in enumerate(SITE['bridges']):
        gallery(i,*row)
    gate()
    markings()
    for i in range(2):
        stop(i)
    for j,(x,w,h,dx,dz) in enumerate(SITE['avenue']):
        f=.91+.21*(.5+.5*sin(j*91))
        linked('Palm',palm,'Palm_'+str(j),ROAD,(x,w,h),j*2.3,(f,f,f))
        if j%4<2:
            linked('Lamp',lamp,'Lamp_'+str(j),ROAD,(x+dz*2,w+dx*2,h),atan2(dx,dz))
    for i,(key,x0,x1,w0,w1,n,side) in enumerate(SITE['wings']):
        if not side or key=='TK3':
            continue
        for j in range(1,n-1):
            if abs(j-n//2)<=1:
                continue
            x=(x1 if side>0 else x0)+side*2.22
            w=w0+(j+.5)*(w1-w0)/n
            linked('Hedge',shrubs,key+'_Hedge',COURT,(x,w,GRADE['Labs']),scale=(1,(w1-w0)/n/5.95,1))
    save_district('SouthLab')


if __name__=='__main__':
    build()
