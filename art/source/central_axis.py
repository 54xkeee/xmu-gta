"""Xiangan · Dewang Library, five academic courts, south forecourt and lake.
Coordinates in metres from the East Gate. X north, Y west, Z vertical.
"""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.realpath(__file__)))
from campus import *

SITE = json.loads((ROOT/'src/scene/centralAxis.json').read_text())
GRADE = SITE['grade']
LIB = '08 · Dewang Library'
GATE = '08 · South forecourt'
LAKE = '08 · Furong Lake'
SIGN = 'AxisLettering'
BRONZE = 'AxisBronze'
LEAF = 'AxisLeaf'
VENT = 'CampusVent'
LINKS = {}
STOREY = 4.08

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


def bay(key, floors, screen):
    """Five metre module with deep mullions, a sill and single stone blade."""
    b=Batch()
    library=key=='Library'
    for j in range(floors):
        h=j*STOREY
        m=STONE if library or j==0 else BRICK
        rect(b,m,0,.48,h+2.04,5,.23,4.08,.91)
        rect(b,PLASTER,0,.27,h+.38,5,.57,.32)
        rect(b,CUT,0,.25,h+.089,5,.49,.24,.71)
        if screen and j>=1:
            rect(b,VENT,0,.33,h+2.19,3.54,.29,2.74)
            for i in range(6):
                rect(b,METAL,0,.09,h+1.12+.41*i,3.62,.19,.082)
        else:
            window(b,None,0,h+.89,3.36,2.64,y=.203,n=3,m=STONE,depth=.36)
            rect(b,PLASTER,0,.28,h+.78,3.73,.52,.21,.96)
            rect(b,CUT,0,.25,h+3.66,3.77,.48,.19,.86)
            for s in [-1,1]:
                rect(b,STONE,s*1.78,.28,h+2.17,.19,.42,2.9)
        if j==0:
            rect(b,MASON,0,.24,.13,5,.69,.63,.78)
            for s in [-1,1]:
                rect(b,STONE,s*2.21,.32,2,.54,1,4.2)
        if j==floors-1:
            rect(b,PLASTER,0,.31,h+3.98,5,.64,.33,.96)
    for side in [-1,1]:
        h=floors*STOREY
        rect(b,PLASTER,side*2.28,.35,h/2,.44,.94,h,.94)
        rect(b,CUT,side*2.27,.21,h-.46,.46,1.03,.19)
        rect(b,MASON,side*2.31,-.59,h/2,.066,.04,h-.92,.73)
    return b


def building(i,key,l,r,a,b,n,bays):
    z=GRADE[key]
    L,D=b-a,r-l
    H=n*STOREY+.36
    name=key+'_'+str(i)
    category=LIB if key=='Library' else '08 · '+key
    shell=Batch()
    x,w=(l+r)/2,(a+b)/2
    shell.box(STONE,x,w,z+H/2-.01,D-.9,L-.9,H)
    shell.box(CUT,x,w,z-.08,D+.28,L+.28,.52,color=.7)
    shell.box(PLASTER,x,w,z+H-.37,D+1.56,L+1.56,.61)
    over=3.16 if i==0 else 2.48 if key=='Library' else 1.92
    # A second fascia carries a dark soffit and a heavy white edge. The
    # lifted stone end caps retain a distinct profile at the East Gate.
    shell.box(MASON,x,w,z+H-.33,D+2*over-.33,L+2*over-.33,.39,color=.72)
    shell.box(PLASTER,x,w,z+H-.16,D+2*over-.14,L+2*over-.14,.22)
    for s in [-1,1]:
        for t in [-1,1]:
            u=x+s*D/2;v=w+t*L/2
            shell.box(STONE,u,v,z+H/2,.98,.98,H)
            shell.box(MASON,u,v,z+.37,1.21,1.21,1.02)
            for j in range(2):
                shell.bar(CUT,(u+s*(over-1.3),v+t*(over-1.3),z+H+.7+.17*j),
                          (u+s*(over+.26),v+t*(over+.26),z+H+1.14+.22*j),.69,.24)
    shell.finish(name+'_Eaves',category)
    if min(L,D)>12 and abs(L-D)>8:
        if L>D:
            roof(name+'_Tiles',(r,a,z),pi/2,L,D,H,min(5.9,D*.163),over,False,category)
        else:
            roof(name+'_Tiles',(l,a,z),0,D,L,H,L*.163,over,False,category)
    else:
        cap=Batch()
        cap.box(ROOF,x,w,z+H+.04,D+over*2,L+over*2,.23)
        cap.finish(name+'_Cap',category)
    ends=max(2,round(D/5))
    for side,(X,Y,A,total,count) in enumerate([
            (l,b,-pi/2,L,bays),(r,a,pi/2,L,bays),
            (l,a,0,D,ends),(r,b,pi,D,ends)]):
        pitch=total/count
        for j in range(count):
            u=pitch*(j+.5)
            if side==0 and i==0 and abs(j-6)<=1:
                continue
            if i==0 and side>=2 and j in (1,2,ends-3,ends-2):
                screen=True
            else:
                screen=side>=2 and j==count//2
            point=X+u*cos(A),Y+u*sin(A),z
            code=('Dewang' if key=='Library' else 'Wing',n,screen)
            linked(code,lambda:bay(key,n,screen),name+'_Bay',category,point,A,(pitch/5,1,1))
    if i in [6,7,10,13,16]:
        entry(key,name,l,w,z,{6:1,7:2,10:3,13:4,16:5}[i],category)


def entry(key,name,x,w,z,row,category):
    b=Batch()
    b.tr=local((x,w,z),-pi/2)
    for s in [-1,1]:
        b.box(STONE,s*3.14,-1.92,2.25,.6,.6,4.53)
        b.box(CUT,s*3.14,-1.92,.41,.81,.81,.9)
        b.box(LIGHT,s*3.14,-2.26,2.5,.15,.08,1.01)
    for j in range(3):
        d=2.91-j*.402
        b.box(CUT,0,-d/2,.14*j+.052,5.55,d,.176,color=.91)
    door(b,b,0,4.31,3.23,-.51,.42)
    b.box(MASON,0,-1.31,4.32,8,3.45,.64)
    b.box(PLASTER,0,-1.37,4.78,8.48,3.59,.28)
    sign(b,row,0,-3.05,4.31,5.38,.62)
    b.box(LIGHT,0,-2.41,3.94,4.1,.2,.13)
    b.finish(name+'_Doors',category)


def dewang():
    b=Batch()
    b.tr=local((-260,848,GRADE['Library']),-pi/2)
    # 30 x 144 mm on both sides, all top surfaces meet the terrace.
    b.box(MASON,0,-2.5,2.03,45,5.2,4.22)
    b.box(CUT,0,-2.6,4.21,46.4,5.5,.22)
    for side in [-1,1]:
        u=side*18.8
        for j in range(30):
            d=-15.1+j*.325
            b.box(STONE,u,d+.1625,.072*(j+1)-.06,6.8,.325,.144*(j+1)+.12,color=.89+.036*(j%2))
        for t in [-1,1]:
            for h,radius in [(.19,.16),(.97,.047)]:
                b.bar(CUT if h<.5 else BRONZE,(u+t*3.43,-15.14,h),(u+t*3.43,-5.33,h+4.32),radius,radius)
            for j in range(6):
                y=-15.01+j*1.926
                b.box(BRONZE,u+t*3.43,y,.57+j*.84,.072,.072,.98)
        for v in [2.76,8.3,11.61]:
            x=side*v
            b.lathe(STONE,x,-3.94,[(4.32,.88),(4.6,.88),(4.94,.69),(11.78,.65),(12.1,.84),(12.52,.87)],16)
            b.box(CUT,x,-3.94,12.48,1.88,1.88,.35)
        for j in range(6):
            x=side*(1.27+1.96*j)
            rect(b,STONE,x,.05,2,1.9,5.28,3.82,.93)
            rect(b,CUT,x,-5.23,2,1.62,.06,3.38,.86)
    for j in [-1,0,1]:
        window(b,None,j*4.65,4.38,4.29,7.76,.02,n=4)
        b.box(LIGHT,j*4.65,-2.4,12.5,3.18,.2,.12)
    door(b,b,0,4.37,4.14,-.17,4.32)
    b.box(STONE,0,-2.46,13.92,26.24,6.18,2.74)
    b.box(CUT,0,-2.42,15.64,26.63,6.29,.72)
    sign(b,0,0,-5.565,13.92,17.4,1.94)
    for j in range(13):
        rect(b,PLASTER,(j-6)*1.93,.16,17.36,1.93,5.48,2.82,.83)
        window(b,None,(j-6)*1.93,16.35,1.22,2.04,-5.38,n=1)
    b.box(CUT,0,-2.51,18.95,26.29,5.92,.4)
    for h in (19.28,30.27,34.92):
        rect(b,PLASTER,0,.27,h,14.2,1.26,.54)
    for x in [-6.87,6.87]:
        rect(b,CUT,x,.26,27.6,.81,1.48,17.49)
    window(b,None,0,19.51,12.49,10.39,-.16,n=9,depth=.64)
    window(b,None,0,30.59,12.49,3.88,-.16,n=9,depth=.64)
    b.prism(PLASTER,[(-6.58,33.1),(0,34.26),(6.58,33.1)],-.9,.87)
    b.finish('Dewang_Stairs',LIB)


def linkways():
    """Covered high galleries leave the ground floor open."""
    b=Batch()
    for idx in [7,10,13,16]:
        for j in range(2):
            key,_,x0,a,c,_,_=SITE['blocks'][idx+j]
            _,x1,_,d,e,_,_=SITE['blocks'][idx+j+1]
            for w in [max(a,d)+4.4,min(c,e)-4.4]:
                z=GRADE[key]
                b.box(CUT,(x0+x1)/2,w,z+4.44,x1-x0,3.82,.37)
                b.box(PLASTER,(x0+x1)/2,w,z+7.82,x1-x0,4.36,.47)
                for s in [-1,1]:
                    b.tr=local((x0 if s>0 else x1,w-1.68*s,z+4.6),0 if s>0 else pi)
                    n=round((x1-x0)/3.2)
                    for k in range(n):
                        u=(x1-x0)/n
                        room(b,(k+.5)*u,0,.03,u,2.97)
                        rect(b,METAL,k*u,.12,1.5,.135,.23,3.14)
                    rect(b,STONE,(x1-x0)/2,.13,.21,x1-x0,.27,.46)
                    b.tr=None
    b.finish('Academic_Galleries',LIB)


def south_gate():
    b=Batch()
    x,w=SITE['gate']
    b.tr=local((x,w,GRADE['Gate']),-pi/2)
    for s in [-1,1]:
        for i in [6.55,14.6,21.8]:
            u=s*i
            b.box(MASON,u,0,.64,3.02,3.04,1.63)
            b.box(PLASTER,u,0,1.5,3.28,3.28,.35)
            b.box(STONE,u,0,5.1,2.31,2.31,7.15)
            b.box(CUT,u,0,8.87,2.65,2.65,.61)
            for t in [-1,1]:
                b.box(BRICK,u,t*1.154,5,.95,.16,6.31)
                b.box(LIGHT,u,t*1.27,5,.17,.08,5.47)
            if i==6.55:
                b.box(STONE,u,0,10.6,2.26,2.26,3.48)
                b.box(CUT,u,0,11.99,2.87,2.87,.57)
        b.box(STONE,s*14.19,0,9.07,17.12,2.88,.78)
        b.box(PLASTER,s*14.38,0,9.54,17.7,4.2,.33)
        b.box(ROOF,s*14.41,0,9.82,17.95,4.38,.28)
        b.box(CUT,s*14.41,0,10.08,18.26,4.54,.21)
        b.box(MASON,s*18.23,0,.67,5.43,1,1.46)
        for j in range(16):
            b.box(BRONZE,s*(15.7+j*.33),0,2.03,.086,.079,1.42)
        b.box(BRONZE,s*18.13,0,2.65,5.2,.18,.19)
    b.arch(STONE,0,4.93,5.27,5.95,0,2.36,n=25,gap=.001)
    b.box(PLASTER,0,0,11.48,16.24,2.9,2.37)
    for j in range(3):
        b.box(CUT,0,0,12.67+j*.19,16.54+j*.57,3.64+j*.61,.21,color=.87)
    for s in [-1,1]:
        b.tr=local((x,w,GRADE['Gate']),s*pi/2)
        b.box(BRONZE,0,-1.48,11.5,10.26,.23,1.92)
        sign(b,6,0,-1.61,11.5,9.85,1.79)
    b.finish('SouthGate_Arch',GATE)
    roof('SouthGate_Crown',(x-1.55,w+8.21,GRADE['Gate']),-pi/2,16.42,3.1,13.21,1.68,1.22,False,GATE)
    # A granite commemorative plinth with a bronze relief and layered fins.
    p=Batch()
    x,w=SITE['statue']
    p.tr=local((x,w,GRADE['Statue']),-pi/2)
    for i in range(4):
        p.box(CUT,0,0,.14*i+.04,6.43-.54*i,6.43-.54*i,.2)
    p.box(MASON,0,0,1.73,3.06,3.04,2.55)
    p.box(CUT,0,0,3.06,3.43,3.43,.22)
    p.box(BRONZE,0,-1.56,1.84,1.99,.13,1.26)
    for j in range(9):
        p.box(BRONZE,(j-4)*.28,0,4.24,.23,.89,2.51-.052*(j-4)**2)
    p.finish('Central_Memorial',GATE)


def lantern():
    b=Batch()
    b.lathe(MASON,0,0,[(-.64,.29),(.3,.29),(.4,.21)],10)
    b.lathe(BRONZE,0,0,[(.34,.16),(.61,.134),(3.87,.074),(4.21,.23)],10)
    b.lathe(LIGHT,0,0,[(4.21,.23),(4.87,.38)],8)
    b.lathe(BRONZE,0,0,[(4.87,.49),(4.95,.49),(5.18,.124),(5.31,.085)],8)
    for j in range(4):
        x=cos(j*pi/2)
        w=sin(j*pi/2)
        b.tube(BRONZE,(x*.23,w*.23,4.17),(x*.38,w*.38,4.91),.032,n=5)
    return b


def shore():
    b=Batch()
    for j,(x,w,z) in enumerate(SITE['Shore']):
        linked('Lantern',lantern,'Shore_Light',LAKE,(x,w,z))
        for i in [-1,1]:
            b.box(STONE,x,w+i*4,z+.14,.76,5.48,.82)
            b.box(CUT,x,w+i*4,z+.62,.94,5.58,.17)
            for k in range(9):
                b.sphere(LEAF,x,w+i*(1.72+k*.57),z+.91,.47,.49,.49+.048*(k%3),7,4,
                         color=.73+(j+k)%4*.082)
    b.finish('Lake_Promenades',LAKE)
    # Reuse the surveyed deck, corner posts and pedestrian physics. Add
    # coursed granite fascia and a series of bronze-inlaid stone spandrels.
    b=Batch()
    for i,(x,a,c) in enumerate(SITE['Bridge'][1:]):
        u,d,e=SITE['Bridge'][i]
        for side,low,high in [(1,d,a),(-1,e,c)]:
            w=728+side*2.715
            b.bar(CUT,(u,w,low-.23),(x,w,high-.23),.29,.43)
            b.bar(PLASTER,(u,w,low+.97),(x,w,high+.97),.17,.15)
            for j in range(4):
                t=(j+.5)/4
                b.box(STONE,u+(x-u)*t,w,low+(high-low)*t+.51,.097,.09,.87)
            if i%3==0:
                b.box(CUT,u,w,low+1.14,.37,.37,.28)
                b.box(LIGHT,u,w,low+1.34,.19,.19,.17)
                b.box(BRONZE,u,w,low+1.47,.32,.32,.11)
    b.finish('Lake_Balustrade',LAKE)


def save_district(name):
 # Preserve the previous editable scene, including any hand edits, and
 # never serialize a machine-local file browser directory into the .blend.
 from shutil import copy2
 from time import time_ns
 path=ROOT/'art'/f'{name}.blend'
 if path.exists():
  archive=ROOT/'.work/central-axis-backup'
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
    register({BRONZE:('66513e',.37,.49),SIGN:'ffffff',VENT:('374146',.48,.37),LEAF:'639042'})
    for i,block in enumerate(SITE['blocks']):
        building(i,*block)
    dewang()
    linkways()
    south_gate()
    shore()
    save_district('CentralAxis')


if __name__=='__main__':
    build()
