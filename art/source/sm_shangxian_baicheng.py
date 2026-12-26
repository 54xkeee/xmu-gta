"""Siming campus, origin at Qunxian Gate. X north, Y west and Z up.
Drawings and extents in metres. Survey records use glTF eastings.
"""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.realpath(__file__)))
from campus import *

PLAN=json.loads((ROOT/'src/scene/simingCoast.json').read_text())
GRADE=PLAN['levels']
LACQUER='SimingOxide'
CELADON='SimingCeladon'
VENT='CampusVent'
SIGN='SimingLettering'
METALWORK='SimingBronze'
LEAF='SimingPalm'
FACADE='21 · Jiannan Hall'
TOWERS='21 · Terrace wings'
GATES='21 · Baicheng'
LAKE='21 · Coast'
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



F=PLAN['field']
STONEWORK='21 · Shangxian terraces'
GAMES='21 · Yanwu'


def fluted():
    b=Batch()
    b.lathe(PLASTER,0,0,[(0,.71),(.33,.71),(.45,.58),(.71,.496),
                           (6.09,.427),(6.32,.55),(6.54,.66),(6.72,.66)],24)
    for i in range(20):
        a=i*pi/10
        c,s=cos(a),sin(a)
        b.tube(CUT,(.48*c,.48*s,.68),(.413*c,.413*s,6.16),.047,.041,6)
    b.box(STONE,0,0,6.79,1.44,1.44,.25)
    return b


def jiannan(X,E,A,L,D,z):
    T=local((X,-E,z),A)@local((0,-D/2,0))
    b=Batch()
    b.tr=T
    # Six stone columns face the centre of the pitch. Behind the freestanding
    # flutes, ashlar joints and an arch surround the fanlight.
    for j in range(6):
        linked('Flute',fluted,'Jiannan_Flute',FACADE,T@Vector(((j-2.5)*4.21,-3.25,.72)),A)
    for j in range(5):
        u=(j-2)*4.21
        for a in range(10):
            for k in [-1,1]:
                b.box(STONE,u+1.052*k,.164,.86+a*.686,2.098,.35,.679,color=.87+.035*((j+k+a)%4))
        if j==2:
            door(b,b,0,3.24,3.46,-.079,.72)
            b.arch(PLASTER,0,4.21,1.58,1.82,-.17,.36,n=17,gap=.005)
            b.tube(GLASS,(0,-.084,4.21),(0,-.15,4.21),1.58,n=28)
            for i in range(11):
                angle=i*pi/10
                b.bar(METAL,(0,-.16,4.21),(1.57*cos(angle),-.16,4.21+1.57*sin(angle)),.044,.044)
            b.tube(METAL,(0,-.1,6.52),(0,-.2,6.52),.51,n=18)
            b.tube(GLASS,(0,-.22,6.52),(0,-.25,6.52),.41,n=18)
        else:
            window(b,None,u,1.2,2.23,3.61,y=-.083,n=3,m=STONE)
            b.box(CUT,u,-.17,1.04,2.68,.64,.26)
        b.lathe(METALWORK,u,-2.47,[(5.81,.23),(6.13,.16),(7.53,.054)],10)
        b.lathe(LIGHT,u,-2.47,[(5.45,.124),(5.65,.21),(5.85,.18)],10)
    for h,w,d,m in [(7.64,23.36,5.2,CUT),(7.92,23.71,5.4,PLASTER),(8.23,24,5.76,CUT)]:
        b.box(m,0,-1.78,h,w,d,.31)
    for j in range(65):
        b.box(STONE,(j-32)*.36,-4.49,7.85,.19,.37,.31)
    b.box(STONE,0,-2.12,.27,23.4,5.37,.91)
    for j in range(4):
        b.box(CUT,0,-6.4+.2*j,.09*(j+1)-.17,8.6,3.2-.4*j,.18*(j+1)+.34)
    sign(b,0,0,-4.69,8.08,6.7,.68)
    for j in range(5):
        for k in range(2):
            p=T@Vector(((j-2)*4.4,-2.13,8.37+4.38*k))
            linked('Sash',shutter,'Jiannan_Sash',FACADE,p,A,(.88,1,1))
        for side in [-1,1]:
            u=(j-2)*4.4+2.06*side
            b.box(CUT,u,-1.01,12.68,.31,2.73,8.73)
        if j in (1,3):
            u=(j-2)*4.4
            b.box(PLASTER,u,-2.66,12.72,4.18,1.47,.19)
            for i in range(12):
                b.lathe(PLASTER,u+(.33*i-1.815),-3.31,[(12.76,.093),(13.16,.069),(13.49,.096)],7)
            b.box(PLASTER,u,-3.32,13.55,4.05,.2,.15)
    b.box(STONE,0,-1.04,12.73,21.97,1.14,8.74)
    b.tr=T@local((0,2.8,17.38))
    winged_roof(b,25.73,13.7,0,2.17,ROOF)
    b.finish('Jiannan_Portico',FACADE)


def elevation_bay(n,concert,athletic):
    b=Batch()
    floor=5.64 if concert else (5.36 if athletic else 4.26)
    for j in range(n):
        h=floor*j
        b.box(STONE if j==0 or concert else BRICK,0,.43,h+floor/2,5,.47,floor)
        window(b,None,0,h+.98,3.28,floor-1.78,y=.17,n=4,m=STONE)
        for side in [-1,1]:
            rect(b,CUT,side*2.17,.21,h+floor/2,.63,.51,floor)
            rect(b,LACQUER,side*1.79,.23,h+floor/2,.26,.37,floor-1.57)
        rect(b,CUT,0,.23,h+.73,4.02,.53,.21)
        rect(b,PLASTER,0,.24,h+floor-.16,5,.61,.32)
    return b


def building(i,key,X,Z,A,L,D,n,count):
    z=GRADE[key]
    stadium=i>=5
    category=GAMES if stadium else TOWERS if i else FACADE
    height=(5.64 if not i else 5.36 if stadium else 4.26)*n+.61
    T=local((X,-Z,z),A)
    b=Batch()
    b.tr=T
    b.box(MASON,0,0,-.82,L+.2,D+.2,2.24,color=.67)
    b.box(STONE,0,0,height/2,L-1.2,D-1.24,height-.17)
    for s in [-1,1]:
        for q in [-1,1]:
            b.box(CUT,s*L/2,q*D/2,height/2,.84,.84,height)
    for side,(u,v,a,total,m) in enumerate([
            (-L/2,-D/2,0,L,count),(L/2,D/2,pi,L,count),
            (L/2,-D/2,pi/2,D,round(D/5)),(-L/2,D/2,-pi/2,D,round(D/5))]):
        span=total/m
        for j in range(m):
            if i==0 and side==0 and abs(j-4)<=2:continue
            pos=T@Vector((u+(j+.5)*span*cos(a),v+(j+.5)*span*sin(a),0))
            linked(('Bay',n,stadium,i==0),lambda:elevation_bay(n,i==0,stadium),
                   key+'_Bay',category,pos,A+a,(span/5,1,1))
    if i==0:
        jiannan(X,Z,A,L,D,z)
    else:
        b.tr=T@local((0,-D/2,0))
        b.box(STONE,0,-1.46,4.21,8.35,3.42,.54)
        b.box(PLASTER,0,-1.46,4.62,8.87,3.71,.31)
        for side in [-1,1]:
            b.box(CUT,3.24*side,-2.31,2.17,.61,.64,4.33)
            b.box(LIGHT,3.24*side,-2.66,2.61,.22,.09,.82)
        sign(b,i,0,-3.19,4.28,5.75,.64)
        door(b,b,0,4.16,3.18,-.24,.39)
        for j in range(3):
            d=2.81-j*.38
            b.box(STONE,0,-d/2,.065*(j+1)-.14,5.65,d,.13*(j+1)+.28)
    b.tr=T@local((0,0,height),pi/2 if D>L else 0)
    winged_roof(b,max(L,D)+3.69,min(L,D)+3.34,0,min(4.98,min(L,D)*.173),ROOF)
    b.finish(key+'_Hall',category)


def stand():
    b=Batch()
    b.tr=local((F['x'],-F['z'],F['h']),F['a'])
    # The long front follows the field; two quarter circles close it around
    # the ends of the track. Half-height treads break the 350 mm seating rise.
    r0=F['inner']
    def block(p,q,u,v,h,color):
        z=h-1.94
        pts=[(x,y,w) for w in [z,h] for x,y in [p,q,u,v]]
        b.add(STONE,pts,face6,color)
        # Vertical mortar joint set in from the tread lip.
        x,y=p
        b.bar(MASON,(x,y,h+.006),(*v,h+.006),.025,.014,.37)
    for j in range(F['rows']):
        r=r0+j*F['run']
        z=j*F['rise']
        for k in range(40):
            a=(k-20)*2.35
            c=a+2.35
            stair=k%10 in (9,0)
            m=2 if stair else 1
            for i in range(m):
                v=r+i*.8/m
                block((a,v),(c,v),(c,v+.8/m),(a,v+.8/m),z+.35*(i+1)/m,
                      .91 if stair else .73+.049*((k+3*j)%5))
            if not stair:
                b.box(CUT,a+1.175,r+.04,z+.32,2.324,.09,.074,color=.95)
        for s in [-1,1]:
            def turn(i,r):
                t=i*pi/64
                return s*(47+sin(t)*r),cos(t)*r
            for i in range(32):
                u,v=(i,i+1) if s>0 else (i+1,i)
                block(turn(u,r),turn(v,r),turn(v,r+.8),turn(u,r+.8),z+.35,.73+.054*((i+j)%5))
        for x in [-47,-23.5,0,23.5,47]:
            for s in [-1,1]:
                a=x+2.32*s
                if abs(a)>47:continue
                if j%3==0:
                    b.lathe(METALWORK,a,r+.25,[(z+.16,.094),(z+.39,.055),(z+1.21,.055)],8)
                for h in [.74,1.2]:
                    b.bar(METALWORK,(a,r,z+h),(a,r+.8,z+.35+h),.089,.089)
    b.finish('Shangxian_Stone',STONEWORK)


def ramp():
    b=Batch()
    points=PLAN['ramp']
    for i,(x,z,h) in enumerate(points):
        a=points[max(0,i-1)]
        c=points[min(i+1,len(points)-1)]
        length=hypot(c[0]-a[0],c[1]-a[1])
        X=(c[1]-a[1])/length
        W=(c[0]-a[0])/length
        current=[(x+s*X,-z+s*W,h+d) for d in [-.44,0] for s in [-2,2]]
        for s in [-1,1]:
            u=x+s*1.87*X;v=-z+s*1.87*W
            b.lathe(METALWORK,u,v,[(h,.053),(h+1.22,.053)],6)
            if i%7==0:b.lathe(LIGHT,u,v,[(h+1.21,.096),(h+1.35,.096)],8)
        if i:
            p=prev+current
            b.add(CUT,p,[(2,6,7,3),(4,0,1,5),(0,4,6,2),(3,7,5,1)],.91)
            for s in [2,3]:
                u,v,y=prev[s]
                U,V,Y=current[s]
                for d in [.11,.57,1.21]:
                    b.bar(METALWORK,(u,v,y+d),(U,V,Y+d),.091,.087)
            if i%8==0 and (i<57 or i>82):
                b.lathe(MASON,x,-z,[(-6,.49),(h-.62,.42),(h-.34,.77)],10)
        prev=current
    b.finish('Baicheng_Promenade',GATES)


def coast():
    b=Batch()
    x,z,a=PLAN['gate']
    b.tr=local((x,-z,GRADE['gate']),a)
    for s in [-1,1]:
        b.box(STONE,s*8.51,0,3.39,2.38,2.68,7.62)
        b.box(CUT,s*8.51,0,.41,2.91,3.01,1.48)
        b.box(LIGHT,s*8.51,-1.38,4.36,.23,.13,3.62)
        b.box(BRICK,s*12.6,0,1.44,6.23,1.26,3.57)
        b.box(CUT,s*12.6,0,3.29,6.51,1.42,.25)
    b.box(PLASTER,0,0,7.41,20.43,3.31,1.51)
    sign(b,7,0,-1.67,7.49,7.3,1.09)
    winged_roof(b,21.83,5.03,8.77,1.76,ROOF)
    b.finish('Baicheng_Gate',GATES)
    b=Batch()
    x,z=PLAN['fort']
    b.tr=local((x,-z,GRADE['fort']),.24)
    for i in range(8):
        u=-45+12*i
        b.box(MASON,u,0,.25,12,3.74,13,color=.62+i%3*.09)
        for k in range(4):
            b.box(CUT,u+3*k-4.45,0,7.31,1.72,3.65,1.36,color=.68)
        if i in [0,4,7]:
            b.lathe(MASON,u,-2.6,[(-9,6.5),(2,5.9),(7.62,5.17),(8.08,5.52)],12)
            b.lathe(CUT,u,-2.6,[(8.08,5.8),(8.43,5.75)],12,color=.73)
    b.finish('Hulishan_SeaWall',LAKE)
    for i,(x,z) in enumerate(PLAN['shore']):
        linked('Palm',palm,'Baicheng_Palm',LAKE,(x,-z,GRADE['shore'][i]),1.5*i,(1.3,1.3,1.3))


def yanwu():
    b=Batch()
    x,z,a,L,D=PLAN['yanwu']
    b.tr=local((x,-z,GRADE['yanwu']),a)
    for i in range(5):
        b.box(STONE,0,D/2+1.88+i*.74,.15*i-.68,L*.61,.76,1.82+.31*i)
    for side in [-1,1]:
        for y in [-1,1]:
            u=side*L*.38;v=y*(D/2+2)
            b.lathe(METALWORK,u,v,[(-2,.21),(13,.09)],10)
            b.box(METAL,u,v,13.29,2.16,.43,1.07)
            for k in range(5):
                b.box(LIGHT,u+(k-2)*.41,v-y*.23,13.3,.32,.054,.93)
        u=side*L*.32
        for t in [-1,1]:
            b.tube(PLASTER,(u,t*3.66,0),(u,t*3.66,2.44),.085,n=8)
        b.tube(PLASTER,(u,-3.66,2.44),(u,3.66,2.44),.085,n=8)
    b.finish('Yanwu_Stand',GAMES)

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
  archive=ROOT/'.work/sm-shangxian-backup'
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
        building(i,*row)
    stand()
    ramp()
    coast()
    yanwu()
    save_district('SM_ShangxianBaicheng')


if __name__=='__main__':
    build()
