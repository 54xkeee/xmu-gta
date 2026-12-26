"""Siming campus, origin at Qunxian Gate. X north, Y west and Z up.
Drawings and extents in metres. Survey records use glTF eastings.
"""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.realpath(__file__)))
from campus import *

PLAN=json.loads((ROOT/'src/scene/simingCore.json').read_text())
GRADE=PLAN['levels']
LACQUER='SimingOxide'
CELADON='SimingCeladon'
VENT='CampusVent'
SIGN='SimingLettering'
METALWORK='SimingBronze'
LEAF='SimingPalm'
FACADE='20 · Historic stone arcades'
TOWERS='20 · Jiageng towers'
GATES='20 · Gateways'
LAKE='20 · Furong Lake'
LINKS={}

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



def winged_roof(b,w,d,h,rise,m=CELADON):
    """Swept hips, paired white ridges and peaked end ornaments."""
    u,v=w/2,d/2
    crest=u*.64
    def field(t,s,q):
        rim=(1-t)*abs(s)**9
        return ((u-(u-crest)*t)*s,q*v*(1-t),
                h+rise*(t*.56+.44*t*t)+rim*.65)
    for q in [-1,1]:
        for k in range(5):
            for j in range(20):
                pts=[field(k1*.2,j1*.1-1,q) for j1,k1 in [(j,k),(j+1,k),(j+1,k+1),(j,k+1)]]
                b.panel(m,pts if q<0 else pts[::-1],color=.88+.09*(j%2))
        for j in range(20):
            x,y,z=field(0,j*.1-1,q)
            X,Y,Z=field(0,(j+1)*.1-1,q)
            for height,thickness,mat in [(0,.16,CUT),(-.18,.22,LACQUER)]:
                b.bar(mat,(x,y,z+height),(X,Y,Z+height),.28,thickness)
        for s in [-1,1]:
            for j in range(10):
                a=field(j/10,s,q)
                c=field((j+1)/10,s,q)
                b.bar(PLASTER,a,c,.29,.24)
                p=(s*u,q*v*(1-j/10),h+.65*(1-j/10))
                r=(s*u,q*v*(.9-j/10),h+.65*(.9-j/10))
                pts=[p,r,c,a]
                if not j:pts=pts[:3]
                b.panel(m,pts if s*q<0 else pts[::-1],color=.91)
                b.bar(CUT,p,r,.22,.24)
            x,y,z=field(0,s,q)
            b.bar(PLASTER,(x,y,z),(x+s*.32,y+q*.29,z+.84),.24,.17)
    b.box(LACQUER,0,0,h-.36,w-.14,d-.14,.24)
    b.box(CUT,0,0,h-.63,w-.55,d-.55,.3)
    b.box(PLASTER,0,0,h+rise+.09,crest*2,.54,.27)
    for s in [-1,1]:
        x=s*crest
        for j in range(6):
            def tip(t):
                return x+s*2.39*t,0,h+rise+.11+.99*t*t*t
            b.bar(PLASTER,tip(j/6),tip((j+1)/6),.33,.24)
    for s in [-1,1]:
        for j in range(1,round(w/.65)):
            b.box(LACQUER,(j/round(w/.65)-.5)*w,s*(v-.83),h-.61,.18,1.29,.37,color=.81)


def arcade():
    b=Batch()
    b.box(STONE,0,.77,2.52,5,.48,5.08,color=.73)
    b.box(CUT,0,.43,.24,5,.28,.71)
    room(b,0,.21,.46,3.64,3.43)
    for i in range(5):
        rect(b,LACQUER,(i-2)*.91,.22,2.16,.087,.16,3.42)
    for z in [.49,2.78,3.34]:
        rect(b,LACQUER,0,.22,z,3.72,.16,.102)
    b.arch(STONE,0,2.18,1.78,2.19,-.61,.69,17,gap=.004)
    b.prism(CUT,[(-.13,3.89),(.13,3.89),(.25,4.43),(-.25,4.43)],-.97,.23)
    for s in [-1,1]:
        x=s*2.13
        b.box(MASON,x,-.11,.27,.63,1.76,.8)
        b.box(STONE,x,-.1,1.42,.48,1.6,1.59)
        b.lathe(PLASTER,x,-.96,[(.62,.23),(.85,.18),(.91,.126),(1.92,.126),(2.06,.19),(2.12,.19)],10)
        rect(b,CUT,x,.41,2.21,.64,1.58,.17)
        b.box(STONE,s*2.31,-.015,3.37,.39,1.72,2.35)
    b.box(STONE,0,-.04,4.58,5,1.71,.61)
    b.box(LACQUER,0,-.91,4.69,2.09,.18,.36)
    for x in [-.63,0,.63]:
        b.tube(CUT,(x,-1.03,4.69),(x,-1.1,4.69),.102,n=10)
    b.lathe(METALWORK,0,-.38,[(3.6,.12),(3.73,.22),(4.23,.08)],8)
    b.lathe(LIGHT,0,-.38,[(3.46,.105),(3.62,.136)],8)
    return b


def shutter():
    b=Batch()
    b.box(STONE,0,.26,2.19,5,.36,4.38,color=.95)
    rect(b,CUT,0,.19,.15,5,.63,.3)
    window(b,None,0,.81,2.69,2.61,y=.025,n=4,m=STONE,depth=.24)
    for i in range(4):
        rect(b,LACQUER,0,-.05,.88+i*.81,2.72,.093,.064)
    for i in range(5):
        rect(b,LACQUER,(i-2)*.65,-.04,2.12,.075,.09,2.53)
    for s in [-1,1]:
        x=s*1.69
        rect(b,LACQUER,x,.13,2.125,.563,.31,2.67,.76)
        rect(b,VENT,x,-.18,2.12,.48,.042,2.48)
        for j in range(14):
            rect(b,LACQUER,x,-.213,.97+j*.178,.471,.066,.117)
        for j in range(5):
            rect(b,CUT,2.26*s,.19,.69+.78*j,.44,.17,.75,.89)
    rect(b,MASON,0,.24,.63,4.12,.58,.2)
    rect(b,PLASTER,0,.29,3.64,4.25,.64,.24)
    return b


def office(n,accent):
    b=Batch()
    for j in range(n):
        z=3.87*j
        rect(b,STONE if accent or j<2 else BRICK,0,.43,z+1.96,5,.25,3.91,.94)
        window(b,None,0,z+.64,3.49,2.66,y=.124,n=3,m=STONE)
        rect(b,CUT,0,.21,z+.48,4.25,.54,.23)
        rect(b,PLASTER,0,.29,z+3.68,5,.52,.22)
    for s in [-1,1]:
        rect(b,STONE,s*2.14,.42,1.94*n,.69,.94,3.89*n,.99)
        rect(b,CUT,s*2.16,-.52,1.94*n,.11,.041,3.79*n,.78)
    return b


def hall(index,label,X,E,A,L,D,n,N):
    z=GRADE[label]
    old=index<7 or label=='Museum'
    c=FACADE if old else TOWERS
    h=(4.89+4.38*(n-1) if old else n*3.87)+.71
    b=Batch()
    T=local((X,-E,z),A)
    b.tr=T
    b.box(MASON,0,0,-.48,L+.26,D+.26,1.51,color=.68)
    b.box(STONE,0,0,h*.5-.18,L-1.97,D-1.97,h-.04)
    for x in [-L/2,L/2]:
        for y in [-D/2,D/2]:
            b.box(CUT,x,y,h/2,.61,.61,h)
    for side,(u,v,angle,W,total) in enumerate([
            (-L/2,-D/2,0,L,N),(L/2,D/2,pi,L,N),
            (L/2,-D/2,pi/2,D,max(3,round(D/5))),(-L/2,D/2,-pi/2,D,max(3,round(D/5)))]):
        width=W/total
        for j in range(total):
            x=u+cos(angle)*width*(j+.5)
            y=v+sin(angle)*width*(j+.5)
            if old:
                linked('Arc',arcade,label+'_Arc',c,T@Vector((x,y,0)),A+angle,(width/5,1,1))
                for k in range(n-1):
                    linked('Shutter',shutter,label+'_Shutter',c,T@Vector((x,y,4.89+4.38*k)),A+angle,(width/5,1,1))
            else:
                accent=j in [0,total-1,total//2]
                linked((n,accent),lambda:office(n,accent),label+'_Office',c,T@Vector((x,y,0)),A+angle,(width/5,1,1))
    b.tr=T@local((0,-D/2,0))
    for j in range(3):
        d=2.88-j*.39
        b.box(STONE,0,-d/2,.132*j+.066,5.44,d,.132)
    if old:
        sign(b,0 if label=='Qunxian' else 1,0,-1.021,4.61,3.24,.51)
    else:
        b.box(CUT,0,-1.24,4.43,8.42,3.69,.73)
        b.box(PLASTER,0,-1.25,4.93,8.77,3.81,.35)
        b.box(LIGHT,0,-2.58,4.01,4.93,.21,.16)
        sign(b,2 if label=='Songen' else 3 if label=='Art' else 1,0,-3.104,4.48,5.1,.72)
        for s in [-1,1]:
            b.box(STONE,s*3.14,-2.34,2.18,.55,.61,4.36)
        door(b,b,0,4.29,3.19,-.38,.396)
    b.tr=T@local((0,0,h))
    w,d=max(L,D),min(L,D)
    if D>L:b.tr=T@local((0,0,h),pi/2)
    winged_roof(b,w+3.25,d+3.18,0,min(4.7,d*.173),CELADON if old else ROOF)
    if label in ['Qunxian','Tongan','Jimei','Songen','Art']:
        # A raised central attic with timber lattice on all four sides.
        a=min(L*.47,21.5)
        r=min(d*.7,14)
        for q in [-1,1]:
            b.tr=T@local((0,-r/2*q,h),0 if q>0 else pi)
            b.box(LACQUER,0,.25,2.37,a,.5,4.74)
            for j in range(7):
                u=a*((j+.5)/7-.5)
                window(b,None,u,1.31,a/7-.34,2.71,-.037,n=3,m=LACQUER)
            b.tr=T@local((q*a/2,0,h),pi/2*q)
            b.box(STONE,0,.25,2.33,r,.5,4.66)
            for j in range(3):
                window(b,None,(j-1)*r/3,1.33,r/3-.48,2.46,-.052,n=3,m=LACQUER)
        b.tr=T@local((0,0,h))
        winged_roof(b,a+3.12,r+2.93,5.29,2.06,CELADON if old else ROOF)
    b.finish(label+'_Masonry',c)


def gateway(i):
    x,z,a=PLAN['gate'][i]
    h=GRADE['gate'][i]
    b=Batch()
    b.tr=local((x,-z,h),a)
    for s in [-1,1]:
        u=s*10.52
        b.box(MASON,u,0,.21,3.69,4.64,1.52)
        b.box(BRICK,u,0,3.44,3.08,4.02,5.37)
        b.box(CUT,u,0,6.12,3.49,4.46,.48)
        for d in [-1,1]:
            b.box(STONE,u+1.38*d,0,3.42,.46,4.24,5.23)
            b.box(CUT,u,d*2.04,3.48,1.95,.23,3.73)
            b.box(LACQUER,u,d*2.195,3.48,1.46,.121,3.21)
            for j in range(4):
                b.box(LIGHT,u,d*2.261,2.53+j*.63,.64,.051,.14)
        b.box(STONE,u,0,7.51,3.03,3.53,2.86)
        b.box(CUT,u,0,8.92,3.42,4.32,.53)
        b.box(PLASTER,u,0,9.49,3.84,4.69,.57)
        b.box(ROOF,u,0,9.87,4.22,5.07,.22)
        b.box(LIGHT,u,0,10.11,3.36,4.21,.21)
    b.box(CUT,0,0,8.21,19.54,3.44,1.79)
    b.box(PLASTER,0,0,9.36,20.51,4.34,.45)
    for j in range(21):
        b.box(LACQUER,j*.84-8.4,0,7.08,.41,3.81,.59)
    winged_roof(b,22.63,5.9,10.32,1.73,ROOF)
    for s in [-1,1]:
        b.tr=local((x,-z,h),a+(0 if s==1 else pi))
        b.box(METALWORK,0,-1.75,8.26,9.75,.18,1.82)
        sign(b,4+i,0,-1.86,8.26,9.41,1.67)
    b.finish('Gate_'+str(i),GATES)


def monument():
    x,z=PLAN['statue']
    b=Batch()
    b.tr=local((x,-z,GRADE['statue']),-2.02)
    for i in range(3):
        b.box(CUT,0,0,.11+i*.19,6.43-i*.92,5.95-i*.83,.31)
    b.box(MASON,0,0,1.61,2.16,1.84,2.31)
    b.box(CUT,0,0,2.86,2.47,2.09,.27)
    b.box(METALWORK,0,-.95,1.55,1.04,.07,1.54)
    # Original, simplified bronze figure in a long coat.
    for s in [-1,1]:
        b.box(METALWORK,s*.27,-.08,3.12,.25,.61,.24)
        b.tube(METALWORK,(s*.28,0,3.23),(s*.19,0,4.38),.147,.19,9)
        b.tube(METALWORK,(s*.48,0,5.38),(s*.6,-.08,4.88),.17,.14,10)
        b.tube(METALWORK,(s*.6,-.08,4.88),(s*.13,-.4,4.69),.15,.115,9)
        b.sphere(METALWORK,s*.116,-.403,4.67,.121,.089,.125,9,5)
    b.lathe(METALWORK,0,0,[(3.54,.52),(4.75,.39),(5.36,.49),(5.57,.18),(5.71,.17)],12)
    b.sphere(METALWORK,0,-.04,5.87,.24,.23,.34,14,9)
    b.sphere(METALWORK,0,-.242,5.83,.062,.074,.083,7,4)
    b.finish('Qunxian_Bronze',FACADE)
    x,z=PLAN['square']
    b=Batch()
    b.tr=local((x,-z,GRADE['square']),-.418)
    for side in [-1,1]:
        b.box(CUT,side*3.47,0,.03,5.5,1.29,.98)
        b.box(METALWORK,side*3.47,0,.62,5.64,1.33,.29)
    b.box(MASON,0,0,1.68,2.32,1.51,4.25)
    for s in [-1,1]:
        b.tr=local((x,-z,GRADE['square']),-.418+(0 if s==1 else pi))
        sign(b,6,0,-.782,2.64,2.03,.57)
    b.finish('Luxun_Square',FACADE)


def crossing():
    b=Batch()
    x,start,end=PLAN['crossing']
    # A continuous low camber: each mesh segment is matched by the
    # walking interpolator. Granite voussoirs close the five arch faces.
    for j in range(5):
        u=start+13*j
        for s in [-1,1]:
            b.tr=local((x+2*s,-u-6.5,-3.68+.77*sin((j+.5)*pi/5)-.84*(j+.5)/5),pi/2)
            b.arch(STONE,0,0,3.26,3.89,0,.39,n=19,gap=.002)
        b.tr=None
    for i in range(26):
        a=start+i*2.5
        def height(j):
            return .64+.77*sin(j*pi/26)-.84*j/26
        y=height(i);v=height(i+1)
        b.bar(CUT,(x,-a,y-.16),(x,-a-2.5,v-.16),4.12,.32)
        for s in [-1,1]:
            X=x+s*1.94
            b.box(STONE,X,-a,y+.53,.24,.25,1.26)
            b.box(CUT,X,-a,y+1.19,.34,.34,.15)
            for h in [.13,.91]:
                b.bar(STONE,(X,-a,y+h),(X,-a-2.5,v+h),.17,.16)
            for k in range(4):
                b.box(CUT,X,-a-.5-k*.5,y+.51,.079,.08,.71)
            if i%4==0:
                b.box(LIGHT,X,-a,y+1.35,.21,.21,.18)
        if i%5==0:
            b.box(MASON,x,-a,y-2.24,4.12,.92,4.27)
    b.lathe(STONE,-76,-505,[(-2.46,4.9),(-.21,4.9),(-.2,4.78)],20)
    b.tr=local((-76,-505,-.2),0)
    for s in [-1,1]:
        for d in [-1,1]:
            b.lathe(LACQUER,s*1.96,d*1.87,[(0,.156),(3.24,.156)],10)
            b.lathe(STONE,s*1.96,d*1.87,[(0,.25),(.47,.25)],10)
    winged_roof(b,6.3,5.47,3.89,1.28)
    b.box(LIGHT,0,0,3.06,1.04,.97,.15)
    b.finish('Furong_Arches',LAKE)

def palm():
    b=Batch()
    profile=[(-.48,.24),(.26,.2),(4.72,.126),(5.71,.16),(6.18,.125)]
    b.lathe(LEAF,0,0,profile,10,color=rgb('675444'))
    for i in range(14):
        h=3.62+i*.15
        b.lathe(LEAF,0,0,[(h,.157),(h+.064,.165)],8,color=rgb('675745' if i%2 else '846854'))
    # Two staggered crowns with drooping, tapered pinnae.
    for j in range(16):
        b.tr=local((0,0,6+j*.019),j*2.4)
        up=j%3==1
        reach=1.76 if up else 2.44
        def point(t):
            return reach*t,0,(3.26 if up else 2.42)*t-2.54*t*t
        for k in range(4):
            b.tube(LEAF,point(k/4),point((k+1)/4),.044-k*.009,.034-k*.009,4,color=rgb('687234'),caps=False)
        color=rgb(['365e30','638e3d','437333','4d812e'][j%4])
        for i in range(11):
            t=(i+1)/12
            x,_,z=point(t)
            for side in [1,-1]:
                d=.46*(1-.71*t*t)
                edge=(x+.23,d*side,z-.27+.18*t)
                pts=[(x-.027,0,z),point(t+.081),edge]
                b.add(LEAF,pts,[(0,1,2),(2,1,0)],color=color)
    return b


def save_district(name):
 # Preserve the previous editable scene, including any hand edits, and
 # never serialize a machine-local file browser directory into the .blend.
 from shutil import copy2
 from time import time_ns
 path=ROOT/'art'/f'{name}.blend'
 if path.exists():
  archive=ROOT/'.work/sm-qunxian-backup'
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
    register({LACQUER:('85432e',.48),CELADON:('2c6860',.38),VENT:('47241f',.57),
              SIGN:'ffffff',METALWORK:('514631',.46,.53),LEAF:'ffffff'})
    for i,row in enumerate(PLAN['wings']):
        hall(i,*row)
    gateway(0)
    gateway(1)
    monument()
    crossing()
    for i,(x,z) in enumerate(PLAN['palms']):
        factor=1.15+.17*sin(i*21)
        linked('Palm',palm,'Lake_Palm',LAKE,(x,-z,GRADE['palms'][i]),i*4.68,(factor,factor,factor))
    save_district('SM_QunxianSongen')


if __name__=='__main__':
    build()
