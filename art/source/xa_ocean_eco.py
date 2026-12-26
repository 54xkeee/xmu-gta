"""East campus courts. Run tests/terrain/ocean_profile.mjs before Blender."""
import json
import sys
from math import atan2, cos, sin, hypot, pi
from pathlib import Path
from shutil import copy2
from time import time_ns
from random import Random
import bpy as B

sys.path.insert(0, str(Path(__file__).resolve().parent))
import fabricate as f
from campus import base, roof, window, STONE, BRICK, PLASTER, MASON, METAL, LIGHT, CUT

root = f.ROOT
survey = json.loads((root/'.work/ocean-profile.json').read_text())
base()
f.register(dict(CampusVent='737c81', OceanSlate='293f49', OceanGold=('ffcd63',.37,.44),
                OceanBrass=('a59162',.46,.35), Canopy='537643', Bud='778f45'))
rand = Random(721)
courts = dict(NCD='南存钿楼', XP='希平楼', ZLQ='周隆泉楼', JQ='金泉楼')
walls, decks, gates, bank, paths = [], [], [], [], []
masters = {}


def place(x, y, a, u, v):
    return x+u*cos(a)-v*sin(a), y+u*sin(a)+v*cos(a)


def box_record(store, x, y, w, d, a, h):
    store.append([round(v,6) for v in (x,y,w,d,a,h)])


# Hand-drawn strokes on a ten-unit grid. No font embedding.
letters = {
    '南': '12-92 50-54 19-14-94-99-89 34-45 74-65 36-76 37-77 56-59',
    '存': '12-92 41-33-24-06 25-29 44-94-76-79-69 46-96',
    '钿': '21-03 13-43 14-44 16-46 34-39-48 52-92-99-59-52 55-95 72-79',
    '希': '21-82 81-52-23 14-94 43-35-07 56-59 27-26-86-89-79 26-29',
    '平': '11-91 51-59 23-34 83-74 16-96',
    '周': '19-26-21-91-99-89 33-83 51-55 35-85 46-76-78-48-46',
    '隆': '19-11-31-24-36-27 51-33 42-82-73-44 43-74-94 55-85 46-37 47-87 65-69 39-99',
    '泉': '41-32 22-82-85-25-22 24-84 16-46-37-19 55-59-49 55-77-99 96-77',
    '金': '14-33-51-72-94 34-74 56-59 16-96 26-38 86-78 19-99',
    '楼': '13-43 21-29 24-16-07 24-35 40-51 60-64 90-81 42-92 62-44 62-94 45-95 64-56-98 85-77-49',
}


def plaque(b, s, u, v, h):
    b.box('OceanSlate',u,v,h,6.6,.19,1.36)
    for sign in (-1,1):
        b.box('OceanBrass',u,v-.11,h+sign*.61,6.42,.04,.034)
    for i,ch in enumerate(s):
        x = u+(i-(len(s)-1)/2)*1.44
        for stroke in letters[ch].split():
            pts = [(x+(int(p[0])-5)*.117,v-.132,h+(5-int(p[1]))*.117)
                   for p in stroke.split('-')]
            for start,end in zip(pts,pts[1:]):
                b.bar('OceanGold',start,end,.083,.083)


def elevations(w,d):
    return ((0,0,w),(w,0,d),(w,d,w),(0,d,d))


def typical(code,w,d):
    b = f.Batch()
    b.box(BRICK,w/2,d/2,1.984,w,d,3.994)
    for k,(x,y,length) in enumerate(elevations(w,d)):
        b.tr = f.local((x,y,0),k*pi/2)
        b.box(PLASTER,length/2,-.126,.13,length,.324,.22)
        b.box(CUT,length/2,-.105,3.75,length,.258,.087)
        for j in range(length//4):
            t = 4*j+2
            b.box(STONE,t-2,-.142,1.99,.45,.432,3.98)
            if k%2 and j==1:
                for i in range(5):
                    b.box('CampusVent',t+(i-2)*.51,-.175,1.99,.39,.32,2.48)
                continue
            if k%2:
                width=1.62
            else:
                width=dict(XP=3.11,JQ=2.65,ZLQ=3.25,NCD=2.96)[code]
            window(b,None,t,.88,width,2.49,-.045,4 if k%2==0 else 2,depth=.245)
            b.box(CUT,t,-.176,.826,width+.24,.422,.115)
            if code=='ZLQ':
                b.box(PLASTER,t,-.302,3.421,width+.13,.72,.135)
            if code=='XP' and j%4==1:
                b.box(PLASTER,t,-.51,.18,3.49,1.14,.21)
                for h in (.48,1.21):
                    b.box(METAL,t,-1.05,h,3.45,.045,.055)
                for i in range(10):
                    b.box(METAL,t+(.376*i-1.7),-1.05,.78,.046,.05,1.01)
    return b.finish(f'{code}_Typical{w}',courts[code])


def portal(b, code,x,y,a,mid):
    # Four risers of cut stone and a continuous platform behind the arches.
    def solid(u,v,w,d,h):
        box_record(walls,*place(x,y,a,u,v),w,d,a,h)
    def slab(v,d,h):
        b.box(CUT,mid,v,h/2-.125,12.52,d,h+.25)
        box_record(decks,*place(x,y,a,mid,v),12.52,d,a,h)
    for i in range(4):
        slab(-5.45+.385*(i+.5),.385,.145*(i+1))
    slab(-1.955,3.91,.58)
    gates.append([code,*[round(q,6) for q in (*place(x,y,a,mid,0),a)]])
    b.box(PLASTER,mid,-1.985,5.32,13.27,4.17,.34)
    b.box(CUT,mid,-1.945,5.56,13.45,4.31,.17)
    b.box(BRICK,mid,-3.83,5.83,13.12,.42,.47)
    b.box(PLASTER,mid,-3.83,6.08,13.27,.52,.11)
    for u in (-6,-2,2,6):
        t=mid+u
        b.box(STONE,t,-3.47,2.943,.58,.68,4.74)
        b.box(MASON,t,-3.47,.862,.77,.88,.621)
        b.box(CUT,t,-3.47,3.41,.71,.84,.19)
        solid(t,-3.47,.76,.87,5)
        for v in (-5.25,-4.12):
            h=.15 if v<-5 else .56
            b.tube(METAL,(t,v,h),(t,v,h+.92),.034,n=8)
        b.bar(METAL,(t,-5.26,1.07),(t,-4.1,1.48),.073,.082)
        solid(t,-4.7,.093,1.21,1.55)
    for t in (mid-4,mid,mid+4):
        b.arch(CUT,t,3.37,1.572,1.76,-3.48,.76,16)
        b.box(LIGHT,t,-1.924,5.117,1.92,.351,.087)
    plaque(b,courts[code],mid,-4.13,5.64)


def wing(code, name, x, y, w, floors, gate=False, a=pi/2):
    d = 16
    tag=code+'_'+name
    h=5.33+(floors-1)*3.97
    group=courts[code]
    box_record(walls,*place(x,y,a,w/2,d/2),w+.78,d+.78,a,h+3)
    b=f.Batch()
    tr=f.local((x,y,0),a)
    b.tr=tr
    b.box(BRICK,w/2,d/2,2.574,w,d,5.51)
    b.box(MASON,w/2,d/2,.17,w+.47,d+.47,.8)
    b.box(STONE,w/2,d/2,5.13,w+.68,d+.65,.37)
    waist=(w//8)*4+2
    for side,(u,v,length) in enumerate(elevations(w,d)):
        b.tr=tr@f.local((u,v,0),side*pi/2)
        for j in range(length//4):
            t=4*j+2
            b.box(STONE,t-2,-.2,2.5,.62,.51,5.21)
            b.box(CUT,t-2,-.194,.425,.79,.66,.98)
            b.box(PLASTER,t-2,-.19,4.73,.78,.61,.224)
            door=gate and not side and abs(t-waist)<=4
            window(b,None,t,.58 if door else 1.03,3.12,3.65 if door else 3.12,-.042,4,depth=.244)
            if door:
                for sign in (-1,1):
                    b.box('OceanBrass',t+sign*.145,-.161,1.78,.055,.076,.74)
            else:
                b.box(CUT,t,-.142,.97,3.41,.48,.144)
    if gate:
        b.tr=tr
        portal(b,code,x,y,a,waist)
    b.finish(tag,group)
    key=(code,w)
    for storey in range(floors-1):
        if key in masters:
            obj=masters[key].copy()
            f.coll(group).objects.link(obj)
        else:
            masters[key]=obj=typical(code,w,d)
        obj.location=(x,y,5.33+storey*3.97)
        obj.rotation_euler.z=a
    roof(tag+'Roof',(x,y,0),a,w,d,h,3.31,1.58,False,group)


def link(code,tag,x,y,t,u,upper=False):
    # Raised galleries leave the ground floor permeable. Upper crossings
    # step by one storey between the teaching courts and the laboratory.
    a=atan2(u-y,t-x)
    length=hypot(u-y,t-x)
    h=9.3 if upper else 5.33
    b=f.Batch()
    b.tr=f.local((x,y,0),a)
    b.box(STONE,length/2,0,h-.225,length,4.52,.45)
    b.box(CUT,length/2,0,h+3.44,length,4.66,.259)
    n=max(2,round(length/4.8))
    for s in (-1,1):
        v=s*1.94
        b.box(BRICK,length/2,v,h+.39,length,.19,.78)
        b.box(CUT,length/2,v,h+.86,length,.261,.14)
        for j in range(1,n):
            d=j*length/n
            b.box(STONE,d,v,h/2-.22,.455,.46,h+.16)
            b.box(PLASTER,d,v,h+1.83,.255,.275,3.12)
            b.box(CUT,d,v,.35,.73,.74,.98)
            box_record(walls,*place(x,y,a,d,v),.69,.73,a,h+3.6)
        for j in range(n):
            d=(j+.5)*length/n
            if s<0:
                window(b,None,d,h+.96,length/n-.265,2.43,v-.06,4,depth=.066)
            b.box(LIGHT,d,v*.6,h-.467,.984,.17,.063)
    paths.append([[x,-y],[t,-u]])
    b.finish(code+'_Bridge'+tag,courts[code])


def faculty():
    wing('NCD','East',-351,39,48,4)
    wing('NCD','Gate',-351,95,60,5,True)
    wing('NCD','Lab',-381,67,116,5)
    wing('NCD','Pond',-402,47,60,4)
    link('NCD','A',-366,78,-382,78)
    link('NCD','B',-366,144,-382,144,True)
    link('NCD','C',-396,98,-403,98)
    link('NCD','D',-359,86,-359,96)
    for code,y,w,first,spacing,floors in [('JQ',371,92,-37,41,5),('XP',193,76,-199,41,6)]:
        wing(code,'North',first,y,w,floors)
        wing(code,'Court',first-spacing,y+4,w-8,floors-1)
        last=first-spacing*2-16
        wing(code,'Gate',last,y+w,w,floors,True,-pi/2)
        for i in range(2):
            for j,v in enumerate([y+9,y+w-9]):
                x=first-i*spacing
                link(code,str(i)+str(j),x-15,v,x-spacing-1,v,(i+j)%2==1)
    # Lab C/D follows the bend in the local road. Tie the southern wing
    # to the mapped marine engineering laboratory at (-282, 389.1).
    a=pi/2+.117
    def point(u,v):
        return place(-276,347,a,u,v)
    wing('ZLQ','South',*point(0,0),120,5,False,a)
    wing('ZLQ','Pier',*point(0,-34),120,6,True,a)
    wing('ZLQ','North',*point(56,-69),64,5,False,a)
    for i,d in enumerate((9,64,111)):
        link('ZLQ',str(i),*point(d,-19),*point(d,1),i==1)
    for j,d in enumerate((84,111)):
        link('ZLQ','N'+str(j),*point(d,-54),*point(d,-33),j==0)


def crossing(q, name):
    """A closed, voussoired arch below each of the two existing road decks."""
    b=f.Batch()
    b.tr=f.local((q['x'],-q['z'],0),atan2(-q['dz'],q['dx']))
    length,width=q['length'],q['half']
    rows=q['sections']
    def level(x,y):
        j=min(len(rows)-2,max(0,int((len(rows)-1)*x/length)))
        p,l,r=rows[j]
        t,a,c=rows[j+1]
        u=(x-p)/(t-p)
        w=.5-y/(2*width)
        return (l+(a-l)*u)*(1-w)+(r+(c-r)*u)*w
    # Sides and barrel share the same spring line under a cambered deck.
    # Leave the running surface and abutment aprons to the terrain system.
    rise=level(length/2,0)-survey['water']-.37
    span=length-5.6
    for i in range(24):
        u,v=(i/24)*span+2.8,((i+1)/24)*span+2.8
        def arch(x):
            return level(x,0)-.596-rise*((x-length/2)*2/span)**2
        h,k=arch(u),arch(v)
        b.prism(MASON,[(u,h),(v,k),(v,level(v,0)-.16),(u,level(u,0)-.16)],0,width*2+.045)
        for side in (-1,1):
            b.prism(PLASTER,[(u,h-.08),(v,k-.08),(v,k+.23),(u,h+.23)],side*width,.24,
                    color=rand.uniform(.87,1.0))
    for u in (1.43,length-1.43):
        base=survey['water']-.73
        top=level(u,0)-.17
        b.box(MASON,u,0,(base+top)/2,2.91,width*2+.08,top-base)
        for s in (-1,1):
            b.lathe(STONE,u,s*width,[(base,.53),(base+.83,.53),(base+.93,.43),
                     (max(base+1,top-.35),.43),(top,.53)],12)
    # Diamond cut-outs are real openings with four chamfered stone corners.
    count=round(length/1.79)
    pitch=length/count
    for sign in (-1,1):
        y=sign*width
        for j in range(count+1):
            u=j*pitch
            h=level(u,y)
            b.box(PLASTER,u,y,h+.37,.232,.263,1.062)
            b.box(CUT,u,y,h+.897,.286,.29,.077)
            b.lathe(PLASTER,u,y,[(h+.94,.084),(h+.992,.128),(h+1.063,.017)],8)
            if not j:
                continue
            left=u-pitch
            for height,d,w in [(-.178,.33,.39),(.091,.18,.252),(.806,.15,.203)]:
                b.bar(PLASTER,(left,y,level(left,y)+height),(u,y,h+height),d,w)
            t=u-pitch/2
            z=level(t,y)+.45
            for side in (-1,1):
                for gap in (.29,.49):
                    b.box(PLASTER,t+side*gap,y,z,.071,.138,.594)
                x=t+side*.25
                for way in (-1,1):
                    r=z+way*.296
                    b.prism(PLASTER,[(x,z),(x,r),(t,r),(t,r-way*.073),
                                    (x-side*.084,z)],y,.151)
            for x in (left+.21,u-.21):
                b.box(PLASTER,x,y,level(x,y)+.45,.088,.156,.612)
    b.finish('DY_'+name,'东园溪')


def promenade():
    b=f.Batch()
    last=None
    for j,(x,y,h) in enumerate(survey['rail']):
        bank.append([round(x,5),round(-y,5)])
        b.box(STONE,x,y,h+.28,.165,.171,1.27)
        b.box(PLASTER,x,y,h+.918,.219,.216,.109)
        if j%7==2:
            b.box(LIGHT,x,y,h+.795,.205,.198,.105)
        if last:
            u,v,t=last
            w=hypot(x-u,y-v)
            a=atan2(y-v,x-u)
            box_record(walls,(u+x)/2,(v+y)/2,w+.14,.18,a,.99)
            for z in (.33,.71,.92):
                b.tube(METAL,(u,v,t+z),(x,y,h+z),.033,n=7)
            b.bar(CUT,(u,v,t-.065),(x,y,h-.065),.337,.248)
        last=(x,y,h)
    b.finish('DY_Walk','东园溪')


faculty()
crossing(survey['bridges'][0],'Boxue')
crossing(survey['bridges'][1],'Qunxian')
promenade()
path=root/'art/XA_OceanEco.blend'
(root/'art/exports').mkdir(exist_ok=True)
if path.exists():
    copy2(path,root/'.work'/f'XA_OceanEco-{time_ns()}.blend')
data=dict(walls=walls,decks=decks,gates=gates,bank=bank,
          paths=[[[round(t,5) for t in v] for v in p] for p in paths])
(root/'src/scene/ocean.json').write_text(
    json.dumps(data,separators=(',',':')).replace('],[','],\n[')+'\n')
B.context.scene.render.filepath='//'
for screen in B.data.screens:
    for area in screen.areas:
        for space in area.spaces:
            if space.type=='FILE_BROWSER' and space.params:
                space.params.directory=b'//'
B.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
B.ops.wm.open_mainfile(filepath=str(path),load_ui=False,use_scripts=False)
f.export('XA_OceanEco')
