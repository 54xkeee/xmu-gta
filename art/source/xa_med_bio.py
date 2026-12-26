"""Western research courts and ridge observatory. East Gate metres."""
from pathlib import Path
from math import sin, cos, pi, atan2, hypot
from time import time_ns
from shutil import copy2
import sys
import json
import bpy as B

sys.path.insert(0,str(Path(__file__).resolve().parent))
import fabricate as f
from campus import base, roof, window, room, STONE, PLASTER, BRICK, CUT, MASON, METAL, LIGHT, GLASS

base()
f.register(dict(CampusVent='859090',MedRose='c79881',MedPale='e3dfcf',
                MedMetal=('b3b9ba',.41,.51),MedDome=('efede7',.31,.26),
                MedGold=('f7cc76',.34,.38),MedSlate='253d4b',
                MedOrange='f7a445',MedBlue='5e9da7'))
walls,steps,entries,paths=[],[],[],[]
masters={}
labels={'OBS':'天文台','ZJ':'庄瑾楼','ZH':'曾辉楼','ZX':'曾宪梓楼',
        'YJ':'跃进楼','HC':'黄朝阳楼','AL':'爱礼楼','CZ':'成智楼',
        'CY':'成义楼','CW':'成伟楼','INT':'交流中心','KG':'幼儿园','SW':'南三门'}
origin=f.ROOT
hand={
    '天':'21-81 51-55-38-19 14-94 55-68-99',
    '文':'40-51 12-92 33-45-66-89 73-65-47-19',
    '台':'41-14-94 72-95 26-86-89-29-26',
    '庄':'40-51 92-22-27-19 35-95 61-69 39-99',
    '瑾':'12-32 22-27 14-34 18-37 41-91 50-52 80-82 43-93-95-45-43 47-97 49-99 65-69',
    '曾':'20-31 80-71 12-92-95-15-12 33-44 73-64 52-55 26-86-89-29-26 27-87',
    '辉':'21-25 01-13 41-33 04-44 14-09 34-38-47 52-51-91-92 53-93 71-56-96 75-79 57-97',
    '宪':'40-51 13-11-91-93 33-24 43-73 54-55 15-95 45-37-19 65-68-79-99-98',
    '梓':'13-43 21-29 24-16-07 24-35 60-71 42-92 53-64 83-74 45-95 65-69 47-97',
    '跃':'11-41-44-14-11 34-38 16-19 17-47 19-48 51-73 64-85-99 55-95 75-67-49',
    '进':'11-22 14-24-27-18 18-38-59-99 42-92 45-95 51-55-47 81-87',
    '黄':'12-92 30-33 70-73 14-94 24-84-87-27-24 26-86 54-57 38-19 78-99',
    '朝':'11-51 30-32 13-53-15-55-53 14-54 17-57 35-39 59-66-61-91-99-89 64-94 66-96',
    '阳':'19-11-41-24-46-37 52-92-99-59-52 55-95',
    '爱':'11-71-90 22-33 42-53 82-73 14-13-93-94 15-95 43-36-29 46-86-67-49 46-57-99',
    '礼':'21-32 13-43-24-06 25-29 25-46 61-68-79-99-97',
    '成':'19-24-22-92 24-44-47-37 50-63-86-99-97 84-67-49 71-81',
    '智':'21-12 21-51 13-53 31-33-15 33-54 61-91-94-64-61 26-86-89-29-26 27-87',
    '义':'40-52 12-33-55-77-99 82-73-55-37-19',
    '伟':'31-13-05 25-29 42-92 44-94 46-96-98-88 61-69',
    '交':'40-51 12-92 43-15 63-95 35-56-79-99 75-56-39-19',
    '流':'11-22 14-25 18-37 60-71 42-92 62-45-95 83-95 56-48-39 76-79 96-99',
    '中':'12-92-96-16-12 51-59',
    '心':'23-15-07 34-37-48-68-78-76 41-53 84-96',
    '幼':'31-13-33 42-17-47 36-48 53-93-99-89 71-76-59',
    '儿':'31-34-37-19 71-78-89-99-97',
    '园':'11-91-99-19-11 33-73 35-75 45-37 65-67-77',
    '南':'12-92 50-54 19-14-94-99-89 34-45 74-65 36-76 37-77 56-59',
    '三':'22-82 35-75 18-98',
    '门':'11-22 13-19 41-91-99-89',
    '楼':'13-43 21-29 24-16-07 24-35 40-51 60-64 90-81 42-92 62-44 62-94 45-95 64-56-98 85-77-49'
}


def plaque(b,key,x,y,h,scale=1):
    b.box('MedSlate',x,y,h,6.28*scale,.198,1.31*scale)
    s=labels[key]
    for i,ch in enumerate(s):
        t=x+(i-(len(s)-1)/2)*1.35*scale
        for line in hand[ch].split():
            path=[(t+(int(q[0])-5)*.11*scale,y-.14,h+(5-int(q[1]))*.11*scale) for q in line.split('-')]
            for u,v in zip(path,path[1:]):
                b.bar('MedGold',u,v,.082*scale,.082*scale)


def xy(x,y,a,u,v):
    return x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a)


def record(store,key,x,y,w,d,a,h):
    store.append([key,*[round(k,6) for k in (x,y,w,d,a,h)]])


def stair(b,key,x,y,a,mid,front,w,n,start=0):
    # Tread contacts and physical geometry share each cap's transform.
    def tile(v,d,z):
        b.box(CUT,mid,v,z/2-.105,w,d,z+.21)
        record(steps,key,*xy(x,y,a,mid,v),w,d,a,z)
    for i in range(n):
        tile(front+.38*(i+.5),.38,start+.14*(1+i))
    end=front+.38*n
    return end,tile


def rails(b,key,x,y,a,mid,front,w,n,start=0):
    last=front+.38*n
    for sign in (-1,1):
        u=mid+sign*(w/2-.147)
        for i in (0,n//2,n-1):
            v=front+.38*(i+.5)
            h=start+.14*(i+1)
            b.tube('MedMetal',(u,v,h),(u,v,h+.96),.034,n=8)
        for h in (.62,.96):
            b.tube('MedMetal',(u,front+.19,start+.14+h),(u,last-.19,start+n*.14+h),.037)
        record(walls,key,*xy(x,y,a,u,(front+last)/2),.1,.38*n,a,start+n*.14+1)


def dome(b,x,y,z,r):
    b.lathe('MedPale',x,y,[(z-.18,r+.07),(z+r*.69,r+.07),(z+r*.71,r+.16),
                            (z+r*.79,r+.16),(z+r*.8,r+.06)],48)
    h=z+r*.96
    p=[(z+r*.75,r),(h,r)]
    for j in range(1,17):
        t=pi*j/32
        p.append((h+r*sin(t),max(.01,r*cos(t))))
    b.lathe('MedDome',x,y,p,64)
    b.lathe('MedMetal',x,y,[(h-.082,r+.057),(h+.042,r+.057)],64)
    for k in range(16):
        a=k*pi/8
        q=[(x+radius*cos(a),y+radius*sin(a),height) for height,radius in p[:-1]]
        b.sweep('MedMetal',q,.014 if r>2 else .01,n=5)
    for sign in (-1,1):
        q=[(x+sign*r*.205,y+r*.986*cos(j*pi/30),h+r*.986*sin(j*pi/30)) for j in range(31)]
        b.sweep('MedMetal',q,.058 if r>2 else .029,n=7)


def observatory():
    key='OBS'
    x,y,a=-62,1274.8,-pi/2
    b=f.Batch()
    matrix=f.local((x,y,0),a)
    b.tr=matrix
    def block(u,v,w,d,h):
        record(walls,key,*xy(x,y,a,u,v),w,d,a,h)
    # Main platform and staggered staircases, separated by a stone landing.
    w,d=20.6,9
    b.box(PLASTER,w/2,d/2,5.65,w,d,9.24)
    b.box(MASON,w/2,d/2,1.27,w+.24,d+.24,1.36)
    block(w/2,d/2,w+.42,d+.42,11.84)
    def slab(u,v,width,depth,z):
        b.box(STONE,u,v,z/2-.087,width,depth,z+.174)
        record(steps,key,*xy(x,y,a,u,v),width,depth,a,z)
    slab(10.3,3.28,26,17.42,.84)
    stair(b,key,x,y,a,10.3,-7.71,25.98,6)
    end,tile=stair(b,key,x,y,a,12.4,-4.9,6.36,8,.84)
    tile(end/2,-end,1.96)
    rails(b,key,x,y,a,12.4,-4.9,6.36,8,.84)
    entries.append([key,*xy(x,y,a,12.4,0),a])
    for sign in (-1,1):
        u=10.3+sign*12.89
        for j in range(9):
            b.tube('MedMetal',(u,-5.21+j*2,.83),(u,-5.21+j*2,1.82),.047)
        for h in (1.22,1.77):
            b.tube('MedMetal',(u,-5.21,h),(u,10.79,h),.036)
        block(u,2.79,.14,16.14,1.82)
    b.box('MedPale',12.4,-1.14,5.01,6.94,2.56,.246)
    window(b,None,12.4,1.96,5.86,3.02,-.081,6,depth=.14)
    window(b,None,12.4,5.55,5.86,3.22,-.081,6,depth=.16)
    plaque(b,key,12.4,-.173,9.52,.72)
    for side,(u,v,length,positions) in enumerate([(0,0,w,[2.36,6.34,18.1]),
             (w,0,d,[2.28,6.62]),(w,d,w,[2.36,6.34,10.3,18.93]),(0,d,d,[2.28,6.62])]):
        b.tr=matrix@f.local((u,v,0),side*pi/2)
        for t in positions:
            window(b,None,t,2.02,1.97,3.22,-.114,2,depth=.155)
            b.box('MedRose',t,-.115,5.58,1.99,.14,.56)
            window(b,None,t,5.99,1.97,1.95,-.114,2,depth=.155)
            arch=[(t+.994*cos(j*pi/20),7.94+.994*sin(j*pi/20)) for j in range(21)]
            b.prism(GLASS,arch,-.121,.036)
            b.arch('MedPale',t,7.94,.991,1.15,-.182,.23,20)
            for sign in (-1,1):
                b.box('MedPale',t+sign*1.29,-.128,5.92,.24,.24,8.12)
                b.box('MedRose',t+sign*1.29,-.256,5.92,.078,.04,7.28)
        b.box('MedPale',length/2,-.1,11.57,length+.18,.29,.22)
        for j in range(round(length/3.25)+1):
            b.box(PLASTER,j*length/round(length/3.25),-.098,11.01,.24,.26,1.21)
    b.tr=matrix
    b.box(CUT,w/2,d/2,10.31,w+.74,d+.74,.4)
    dome(b,15.11,4.96,10.49,4)
    dome(b,4.51,2.26,10.49,1.5)
    # Two glazed half-rings below the large telescope. Each curved bay
    # has its own room UVs, backing drum and full-height bronze mullion.
    cx,cy=14.52,8.85
    # Enclose the inner core too, for saves from before the district loaded.
    block(cx,cy,4.06,4.06,10.49)
    b.lathe(STONE,cx,cy,[(.84,2.96),(1.93,2.96),(2.02,2.82),
                          (9.26,2.82),(9.34,3.04),(10.42,3.04)],48)
    b.lathe('MedRose',cx,cy,[(5.35,2.931),(5.92,2.931)],48)
    for z in (1.96,5.35,5.94,9.21,10.43):
        b.lathe('MedPale',cx,cy,[(z-.054,3.08),(z+.062,3.08)],48)
    for j in range(12):
        a0=pi*(j+.5)/12
        b.tr=matrix@f.local((cx+2.864*cos(a0),cy+2.864*sin(a0),0),a0+pi/2)
        for h in (2.02,6.0):
            room(b,0,-.026,h,.76,3.25)
        b.box('MedMetal',-.376,-.078,5.58,.056,.121,7.18)
        if j%3==0:
            b.box(PLASTER,-.376,-.143,5.58,.151,.175,7.18)
        block(cx+2.64*cos(a0),cy+2.64*sin(a0),1.18,1.18,10.49)
    b.finish('OBS_Observatory',labels[key])


def stack(key,x,y,a,n,style):
    # A four-metre facade bay from the first sill to the attic. One
    # Blender mesh serves every copy, including the courtyard returns.
    tag=(n,style)
    if tag in masters:
        obj=masters[tag].copy()
        f.coll(labels[key]).objects.link(obj)
    else:
        b=f.Batch()
        for i in range(n-1):
            h=i*3.93
            b.box(PLASTER,0,-.13,h+.09,4,.34,.218)
            b.box(STONE,-1.86,-.157,h+1.967,.279,.449,3.934)
            if style==1:
                b.box('CampusVent',0,-.111,h+2.14,2.5,.12,2.28)
                for j in range(5):
                    b.box(CUT,(j-2)*.58,-.318,h+2.1,.108,.43,2.47)
            else:
                window(b,None,0,h+.85,2.81,2.54,-.069,3,depth=.214)
                b.box(CUT,0,-.202,h+.79,3.07,.476,.126)
                b.box(PLASTER,0,-.25,h+3.432,3.26,.64,.12)
        masters[tag]=obj=b.finish(key+'_Bay',labels[key])
    obj.name=key+'_Bay'
    obj.location=(x,y,4.78)
    obj.rotation_euler.z=a


def porch(b,key,x,y,a,mid):
    end,tile=stair(b,key,x,y,a,mid,-4.8,10.88,5)
    tile(end/2,-end,.7)
    rails(b,key,x,y,a,mid,-4.8,10.88,5)
    entries.append([key,*xy(x,y,a,mid,0),a])
    for u in (-5.01,-2,2,5.01):
        for z,w,h,m in [(2.53,.524,3.82,STONE),(1.05,.655,.787,CUT),(4.13,.72,.184,PLASTER)]:
            b.box(m,mid+u,-2.48,z,w,w,h)
        record(walls,key,*xy(x,y,a,mid+u,-2.48),.71,.71,a,5)
    b.box(PLASTER,mid,-1.644,4.46,11.96,3.382,.37)
    b.box(CUT,mid,-1.583,4.68,12.18,3.58,.15)
    for u in (-3.51,0,3.51):
        b.box(LIGHT,mid+u,-1.54,4.256,1.481,.29,.05)
    plaque(b,key,mid,-3.449,4.68,.92)


def hall(key,tag,X,Y,w,d,n,a=0,entry=True):
    # Centre references make all three rotated T plans independently
    # adjustable. The roof helper needs a local minimum corner.
    x,y=xy(X,Y,a,-w/2,-d/2)
    b=f.Batch()
    tr=f.local((x,y,0),a)
    b.tr=tr
    mid=w//8*4+2
    h=4.78+(n-1)*3.93
    body=BRICK if key!='KG' else 'MedPale'
    b.box(body,w/2,d/2,(h-.28)/2,w,d,h+.28)
    b.box(MASON,w/2,d/2,.17,w+.36,d+.36,1.04)
    b.box(STONE,w/2,d/2,4.54,w+.58,d+.58,.36)
    record(walls,key,X,Y,w+.71,d+.71,a,h+3)
    for k,(u,v,L) in enumerate([(0,0,w),(w,0,d),(w,d,w),(0,d,d)]):
        b.tr=tr@f.local((u,v,0),k*pi/2)
        for j in range(L//4):
            t=j*4+2
            door=entry and not k and abs(t-mid)<5
            b.box(STONE,t-2,-.137,2.174,.536,.46,4.685)
            b.box(CUT,t-2,-.2,.47,.673,.58,1.083)
            window(b,None,t,.7 if door else 1.13,2.89,3.38 if door else 2.83,-.077,4,depth=.237)
            if key=='KG':
                b.box('MedOrange' if j%2 else 'MedBlue',t,-.29,4.09,3.32,.875,.21)
            ox,oy=xy(x,y,a,u,v)
            sx,sy=xy(ox,oy,a+k*pi/2,t,0)
            stack(key,sx,sy,a+k*pi/2,n,int(k%2==1 and j==1))
    if entry:
        b.tr=tr
        porch(b,key,x,y,a,mid)
    b.finish(key+'_'+tag,labels[key])
    roof(key+'_'+tag+'Roof',(x,y,0),a,w,d,h,3.33,1.29,False,labels[key])


def skywalk(key,tag,x,y,u,v):
    a=atan2(v-y,u-x)
    d=hypot(u-x,v-y)
    b=f.Batch()
    b.tr=f.local((x,y,0),a)
    b.box(CUT,d/2,0,4.615,d,4.23,.38)
    b.box(PLASTER,d/2,0,8.265,d,4.52,.36)
    for s in (-1,1):
        b.box(BRICK,d/2,1.79*s,5.22,d,.27,.85)
        n=max(2,round(d/4))
        for j in range(1,n):
            t=j*d/n
            b.box(STONE,t,1.79*s,3.97,.37,.42,8.33)
            b.box(CUT,t,1.79*s,.354,.57,.55,.91)
            record(walls,key,*xy(x,y,a,t,1.79*s),.56,.55,a,8.52)
            b.box(LIGHT,t,1.17*s,4.4,.98,.13,.047)
    b.finish(key+'_Link'+tag,labels[key])
    paths.append([[x,-y],[u,-v]])


def medicine():
    # Medical teaching blocks. Each plan holds a street wing and a
    # perpendicular return, with the drum of the hill to its west.
    hall('AL','North',-151,1462,56,20,5,pi/2-.225)
    hall('AL','South',-213,1485,60,16,5,pi/2-.225,False)
    hall('AL','Clinic',-191,1452,32,16,4,-.225,False)
    skywalk('AL','A',-159,1450,-181,1455)
    for key,X,Y,a in [('CZ',-276,1469,-.118),('CY',-352,1486,.162),('CW',-419,1450,.403)]:
        hall(key,'Teaching',X,Y,48,20,5,a)
        x,y=xy(X,Y,a,0,32)
        hall(key,'Return',x,y,44,20,4,a+pi/2,False)
    hall('ZJ','North',18,1142,60,20,5,pi/2)
    hall('ZJ','Clinic',-15,1193,56,20,5,0,False)
    hall('ZJ','South',-49,1200,36,16,4,-pi/2,False)
    skywalk('ZJ','East',14,1170,14,1185)
    hall('ZH','Molecular',-79,1344,40,28,3,.236)
    hall('ZX','PublicHealth',-148,1324,64,20,5,1.34)
    hall('ZX','Return',-186,1333,64,20,5,1.34,False)
    skywalk('ZX','South',-151,1352,-181,1350)
    skywalk('ZX','North',-157,1300,-191,1300)
    hall('YJ','Stress',-200,1231,68,32,5,1.46)
    hall('HC','North',-337,1263,148,20,6,pi/2+.129,False)
    hall('HC','South',-381,1268,148,20,6,-pi/2+.129)
    hall('HC','Institute',-290,1309,64,28,5,pi/2+.129,False)
    hall('HC','Annex',-298,1225,52,20,5,pi/2+.129,False)
    for j,(x,y) in enumerate([(-327,1203),(-336,1267),(-345,1332)]):
        skywalk('HC',str(j),x-4,y,x-43,y)
    hall('INT','Conference',-541,1409,72,20,4,-pi/2+.141)
    hall('INT','Hotel',-483,1421,44,20,4,pi/2+.42,False)
    skywalk('INT','A',-485,1412,-535,1404)
    hall('KG','Garden',-553,1477,40,16,2,pi/2+.14)
    hall('KG','Nursery',-525,1489,32,16,2,pi/2+.14,False)
    skywalk('KG','Bridge',-547,1488,-531,1488)


def climb(profile):
    b=f.Batch()
    previous=None
    for j,(x,y,z) in enumerate(profile['posts']):
        if j%13==6:
            b.lathe(METAL,x,y,[(z-.3,.107),(z+.22,.107),(z+.295,.079),(z+2.53,.052)],8)
            b.lathe(LIGHT,x,y,[(z+2.53,.171),(z+2.91,.171)],10)
            b.lathe(METAL,x,y,[(z+2.91,.221),(z+3.11,.047)],10)
        else:
            b.tube(METAL,(x,y,z-.38),(x,y,z+.991),.045,n=8)
        if previous:
            u,v,h=previous
            for s in (.42,.96):
                b.tube('MedMetal',(x,y,z+s),(u,v,h+s),.037,n=8)
            record(walls,'OBS',(x+u)/2,(y+v)/2,hypot(x-u,y-v),.12,atan2(y-v,x-u),1.01)
        previous=(x,y,z)
    b.finish('OBS_Trail',labels['OBS'])


def south_gate():
    # The approach is angled. Keep a continuous road and both shoulders.
    b=f.Batch()
    x,y,a=-585,1329,-1.731
    b.tr=f.local((x,y,0),a)
    b.box(PLASTER,0,0,6.36,29.2,2.48,.71)
    b.box(CUT,0,0,6.83,29.75,2.84,.22)
    for sign in (-1,1):
        for t in (7.2,13.5):
            u=t*sign
            b.box(MASON,u,0,.06,1.92,2.58,2.38)
            b.box(BRICK,u,0,3.49,1.62,2.31,5.25)
            b.box(CUT,u,0,5.83,1.88,2.57,.56)
            b.box(PLASTER,u,-1.21,3.55,.76,.22,4.11)
            record(walls,'SW',*xy(x,y,a,u,0),1.91,2.57,a,7)
        b.box(LIGHT,10.36*sign,0,5.965,2,.3,.1)
        for j in range(9):
            u=sign*(14+j*1.1)
            b.box(MASON,u,0,.2,1.1,.45,2.42)
            b.box(PLASTER,u,0,1.44,1.1,.57,.14)
            b.box(METAL,u,0,2.06,.079,.069,1.14)
        b.box(METAL,sign*18.47,0,2.66,9.81,.079,.102)
        record(walls,'SW',*xy(x,y,a,18.47*sign,0),9.86,.59,a,2.71)
    plaque(b,'SW',0,-1.49,6.31)
    b.finish('SW_Arch',labels['SW'])
    roof('SW_Eaves',(*xy(x,y,a,-14.81,-1.35),0),a,29.62,2.7,6.96,1.071,.86,False,labels['SW'])


profile=json.loads((origin/'.work/med-profile.json').read_text())
observatory()
climb(profile)
medicine()
south_gate()
path=origin/'art/XA_MedBio.blend'
(origin/'art/exports').mkdir(exist_ok=True)
if path.exists():
    copy2(path,origin/'.work'/f'XA_MedBio-{time_ns()}.blend')
data=dict(walls=walls,steps=steps,entries=entries,paths=paths)
(origin/'src/scene/med.json').write_text(
    json.dumps(data,separators=(',',':')).replace('],[','],\n[')+'\n')
B.context.scene.render.filepath='//'
for screen in B.data.screens:
    for area in screen.areas:
        for space in area.spaces:
            if space.type=='FILE_BROWSER' and space.params:
                space.params.directory=b'//'
B.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
B.ops.wm.open_mainfile(filepath=str(path),load_ui=False,use_scripts=False)
f.export('XA_MedBio')
