"""Jingxian Road / North frontage, College of Energy.
Blender 5, metres. Run from the xmu-east root with blender -b -t 4 -P art/source/campus.py.
X = north and Y = west. Facade drawings use local x = along, y = inside, z = above pavement.
See refs/arch/atlas.md for photo identifiers and approximations.
"""
import os, sys
sys.path.insert(0,os.path.dirname(os.path.realpath(__file__)))
from fabricate import *
from math import cos,sin,pi,hypot
from random import Random
import json

SOUTH_SITE=json.loads((ROOT/'src/scene/jingxianSouth.json').read_text())
LEAF='CampusLeaf'


STONE='CampusPearl';PLASTER='CampusPale';BRICK='CampusRed';CUT='CampusCut'
GLASS='CampusGlass';METAL='CampusAlu';ROOF='CampusTiles';LIGHT='CampusLamp'
MASON='CampusPiers';INSIGNIA='CampusInsignia'
MATERIALS={
 LEAF:('ffffff',.81),STONE:('b8b9b8',.75),PLASTER:('e5e4db',.77),BRICK:('994c39',.85),CUT:('c7bea9',.73),
 GLASS:('34495b',.164,.42), METAL:('2c353e',.36,.37),ROOF:('c85937',.68),
 INSIGNIA:('ffffff',.39,.3),LIGHT:('e7eded',.25,.12),MASON:('b5b2a6',.79)
}
def base():
 clean()
 register(MATERIALS)
def panel(b,m,x0,x1,z0,z1,y=0,c=1,c1=None,uv=None):
 if c1 is not None:c=[c,c,c1,c1]
 b.panel(m,[(x0,y,z0),(x1,y,z0),(x1,y,z1),(x0,y,z1)],uv=uv,color=c)
def rect(b,m,x,y,z,w,d,h,c=1):
 """A backed fillet. Four returns and front. Omit unseen rear face."""
 pts=[(x+a*w/2,y+d*(v-1),z+u*h/2) for u in (-1,1) for a,v in [(-1,0),(1,0),(1,1),(-1,1)]]
 b.add(m,pts,face6[:4]+face6[5:],c)
def ledge(b,m,x,y,z,w,d,h,c=1):
 b.box(m,x,y,z,w,d,h,color=c)
def strips(b,m,x,y,z,w,h,edge=.055,c=1):
 for sign in [-1,1]:
  rect(b,m,x+sign*w*.5,y,z,edge,.06,h,c)
  rect(b,m,x,y,z+sign*h*.5,w+edge,.06,edge,c)
def soffit(b,x0,x1,y0,y1,z,c=1,m=CUT):
 # Horizontal, visible from below
 b.panel(m,[(x0,y0,z),(x0,y1,z),(x1,y1,z),(x1,y0,z)],color=c)
def deck(b,x0,x1,y0,y1,z,c=1,m=CUT):
 b.panel(m,[(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)],color=c)
def room(b,x,y,z,w,h,c=None):
 # Each window has independent metric UV bounds. Its seed is stored in linear red.
 # Front faces only. A substrate and four real reveals behind contain the interior.
 seed=rng.uniform(.215,.99) if c is None else c
 panel(b,GLASS,x-w/2,x+w/2,z,z+h,y,seed,uv=[(0,0),(1,0),(1,1),(0,1)])
def reveal(b,m,x,y0,y1,z0,z1,left=True):
 # Left jamb normal +X, right jamb -X
 pts=[(x,y0,z0),(x,y1,z0),(x,y1,z1),(x,y0,z1)]
 a=[.8,.46,.39,.64]
 b.panel(m,pts if left else pts[::-1],color=a if left else a[::-1])
def window(b,detail,x,z,w,h,y=.25,n=4,m=PLASTER,depth=.27,frame=True):
 room(b,x,y,z,w,h)
 y0=y-depth
 for s in (-1,1):
  reveal(b,m,x+s*w*.5,y0,y,z,z+h,s<0)
 # Head casts a deeper shadow into the upper sash
 soffit(b,x-w/2,x+w/2,y0,y,z+h,.5,m);deck(b,x-w/2,x+w/2,y0,y,z,.75,m)
 if frame:strips(b,METAL,x,y+.005,z+h*.5,w-.05,h-.06,.076,.62)
 cross=z+h*.623
 rect(b,METAL,x,y,cross,w,.072,.078,.88)
 for j in range(1,n):
  h1=h if n<4 or j%2==0 else cross-z
  rect(b,METAL,x+w*(j/n-.5),y,z+h1*.5,.069,.066,h1,.84)
 if detail:
  # Slender outside slider rail and cooler face edge of the extrusion
  panel(detail,METAL,x-w*.5,x+w*.5,cross+.078,cross+.1,y-.024,.87)
  for j in range(2,n,2):
   xx=x+w*(j/n-.5)
   panel(detail,CUT,xx-.024,xx-.011,z+.07,z+h-.035,y-.067,.3)
def ground_pier(b,f,x,p):
 # Granite-faced base, stepped plinth, fluting recessed in twin vertical slots
 rect(b,STONE,x,.35,3.02,p,.48,6.04,.917)
 # The plinth descends below grade to meet a cambered service drive.
 rect(b,STONE,x,.19,-.274,p,.32,.567,.47)
 rect(b,STONE,x,-.117,.46,p+.09,.114,.92,.87)
 rect(b,CUT,x,-.107,.975,p+.136,.18,.10,1)
 rect(b,STONE,x,-.219,.11,p+.146,.075,.22,.52)
 rect(b,STONE,x,-.09,5.64,p+.14,.112,.42,.91)
 if f:
  for s in [-1,1]:
   xx=x+s*min(.253,p*.244)
   panel(f,STONE,xx-.095,xx+.095,1.64,4.72,-.137,.41,.57)
   panel(f,CUT,xx-.088,xx+.088,1.667,4.679,-.14,.7)
   f.panel(STONE,[(xx+.084,-.141,1.667),(xx+.11,-.159,1.667),(xx+.11,-.159,4.716),(xx+.084,-.141,4.716)],color=.97)
def arch(b,f,x,w,z=2.85,d=.4,bottom=1.03,portal=False,glaze=True):
 # True three-dimensional circular head, with a segmented granite archivolt and deep intrados.
 R=w/2;r=R-.139
 k=20 if f else 12
 y=0
 for j in range(k):
  a=pi*j/k;t=pi*(j+1)/k
  x0=x+R*cos(t);x1=x+R*cos(a)
  h0=z+R*sin(t);h1=z+R*sin(a)
  panelpts=[(x0,y,h0),(x1,y,h1),(x1,y,5.81),(x0,y,5.81)]
  b.panel(STONE,panelpts,color=[.84,.84,.9,.9])
  def p(angle,r0,y0):return (x+r0*cos(angle),y0,z+r0*sin(angle))
  # Extrados, face and intrados
  b.panel(CUT,[p(t,R,-.074),p(a,R,-.074),p(a,R,y+.02),p(t,R,y+.02)],color=.76)
  b.panel(STONE,[p(t,r,-.074),p(a,r,-.074),p(a,R,-.074),p(t,R,-.074)],color=rng.uniform(.88,1.05))
  b.panel(STONE,[p(t,r,-.074),p(t,r,d),p(a,r,d),p(a,r,-.074)],color=[.67,.32,.32,.67])
  if f and j:
   f.panel(CUT,[p(a,r,-.076),p(a-.005,r,-.076),p(a-.005,R,-.076),p(a,R,-.076)],color=.42)
 for s in (-1,1):
  xx=x+s*(R+r)*.5
  rect(b,STONE,xx,d,(z+bottom)*.5,R-r,d+.074,z-bottom,.91)
 if not portal:
  rect(b,BRICK,x,.38,.508,2*r,.123,1.024,.84)
  for sign in (-1,1):
   rect(b,STONE,x+sign*(R+r)*.5,.415,.471,R-r+.012,.49,1.064,.81)
   rect(b,CUT,x+sign*(R+r)*.5,.098,.127,R-r+.021,.194,.255,.61)
  rect(b,STONE,x,.389,-.31,2*R,.414,.632,.51)
  ledge(b,CUT,x,.117,bottom,2*r+.022,d+.13,.12,.96)
  rect(b,CUT,x,.29,.064,2*r,.093,.128,.5)
 else:deck(b,x-R,x+R,-.07,d,bottom+.008,.66)
 if glaze:
  room(b,x,d,bottom,2*r,z+r-bottom)
  # Real curved transom, narrow side rails and split vents
  for j in range(k):
   a=pi*j/k;t=pi*(j+1)/k
   b.panel(METAL,[p(t,r-.077,d-.02),p(a,r-.077,d-.02),p(a,r,d-.02),p(t,r,d-.02)],color=.56)
  cross=bottom+(1.92 if portal else .97)
  for z1 in (bottom+.055,cross,z):
   rect(b,METAL,x,d+.002,z1,2*r,.11,.095,.73)
  for j in range(9):
   dx=(r-.041)*(j/4-1)
   h=z+(math.sqrt(max(0,r*r-dx*dx))-.055 if j%2==0 else 0)-bottom
   rect(b,METAL,x+dx,d-.017,bottom+h*.5,.067 if j%2 else .082,.078,h,.8)
  if f:
   if portal:
    for s in (-1,1):
     f.tube(CUT,(x+s*.157,d-.181,bottom+.72),(x+s*.157,d-.181,bottom+1.62),.024,n=8)
     for zp in (bottom+.75,bottom+1.57):rect(f,METAL,x+s*.157,d,zp,.046,.18,.048)
    panel(f,PLASTER,x-r+.04,x+r-.04,bottom+1.13,bottom+1.21,d-.009,.68)
   for j in (1,3,5,7):
    xx=x+(r-.041)*(j*.25-1)
    panel(f,CUT,xx-.026,xx-.013,bottom+.066,z-.044,d-.098,.38)
   # Recessed latch and water bar
   rect(f,METAL,x,d-.09,bottom+.12,2*r,.032,.04,.73)
   for s in (-1,1):
    rect(f,METAL,x+s*r*.279,d-.097,bottom+.91,.045,.037,.16,.67)
def upper_pier(b,f,x,p):
 rect(b,PLASTER,x,.15,12.09,p,.327,12.1,1)
 # Paired pale ribs separated by exposed red slot
 rib=(p-.167)*.5
 rect(b,BRICK,x,-.15,12.1,.231,.053,12.08,.72)
 for s in (-1,1):
  xx=x+s*(rib*.5+.081)
  rect(b,PLASTER,xx,-.125,12.09,rib,.132,12.1,1)
  if f:
   for z in (9.41,10.22,13.65,14.38,17.8):
    panel(f,CUT,xx-rib*.5,xx+rib*.5,z,z+.029,-.259,.46)
 rect(b,CUT,x,.042,18.1,p+.08,.379,.18,.79)
def upper_bay(b,f,x,w,n=8):
 # Three distinct rows with glazed upper transom, aprons and drips
 top=6.03
 for i,z in enumerate((6.34,10.51,14.68)):
  h=2.64
  if i:
   panel(b,PLASTER,x-w*.5,x+w*.5,top,z-.63,-.014,.98,.84)
   panel(b,PLASTER,x-w*.5,x+w*.5,z-.63,z,-.013,.91,.67)
   for j in range(3 if n>4 else 1):
    r=w/(3 if n>4 else 1)
    xx=x-w/2+(j+.5)*r
    panel(b,BRICK,xx-r*.5+.065,xx+r*.5-.065,z-.542,z-.058,-.023,.94,.63)
  else:
   panel(b,PLASTER,x-w*.5,x+w*.5,top,z,-.014,.95)
  ledge(b,PLASTER,x,.092,z-.041,w+.032,.54,.129,1)
  window(b,f,x,z,w,h,.281,n,depth=.301)
  top=z+h
 panel(b,PLASTER,x-w*.5,x+w*.5,top,18.25,-.018,.92,.63)
def crown(b,f,xx,ww,piers):
 # Line of dark ventilation louvres behind raised stone bracket caps
 rect(b,CUT,xx,.114,5.961,ww+.263,.435,.259,.91)
 rect(b,PLASTER,xx,-.27,6.115,ww+.326,.11,.107,1)
 rect(b,CUT,xx,.35,18.18,ww+.233,.711,.247,.87)
 rect(b,PLASTER,xx,.63,18.689,ww, .572,.926,.58)
 if f:
  for k in range(3):rect(f,METAL,xx,.12,18.452+k*.163,ww,.27,.084,.75)
 else:panel(b,METAL,xx-ww*.5,xx+ww*.5,18.435,18.82,.26,.55)
 for x,w in piers:
  rect(b,PLASTER,x,.39,18.71,w,.612,1,.67)
  rect(b,CUT,x,.3,18.84,w+.22,.65,.17,.75)
  rect(b,CUT,x,.26,19.11,w+.292,.79,.162,.5)

def door(b,f,x,w,h=3.1,y=2.52,z=.32):
 # Four leaves with push rails and handles under a glazed fixed light
 room(b,x,y,z,w,h)
 for p in range(5):
  rect(b,METAL,x+w*(p/4-.5),y,z+h*.5,.098,.149,h,.8)
 for p in [0,.79,1]:rect(b,METAL,x,y,z+p*h,w,.149,.108,.91)
 if f:
  rail=h*.415+z
  panel(f,PLASTER,x-w*.5,x+w*.5,rail,rail+.093,y-.009,.76)
  for sign in [-1,1]:
   for off in (-1,1):
    xp=x+w*.25*sign+off*.157
    f.tube(CUT,(xp,y-.202,z+.67),(xp,y-.202,z+1.66),.024,n=7)
    for zp in (z+.77,z+1.56):rect(f,METAL,xp,y,zp,.044,.209,.054)
    rect(f,METAL,x+w*.25*sign+off*w*.118,y-.008,z+.127,w*.208,.031,.099,.84)
def steps(b,f,x,w,n=3,front=1.72):
 width=.365
 for i in range(n):
  z=.119*(i+1)
  start=-front+i*width
  ledge(b,STONE,x,(start+3.2)*.5,z-.066,w,3.2-start,.132,.92)
  if i==0:ledge(b,STONE,x,(start+3.2)*.5,-.337,w,3.2-start,.659,.53)
  if f:
   ledge(f,CUT,x,start-.012,z-.015,w+.026,.056,.026,1.02)
   ledge(f,METAL,x,start+.054,z+.002,w-.1,.033,.005,.62)
 for s in (-1,1):
  ledge(b,STONE,x+s*w*.5,(-front+1.3)*.5,.054,.27,front+1.36,.898,.84)
  ledge(b,CUT,x+s*w*.5,(-front+1.3)*.5,.531,.342,front+1.43,.064,1)
  if f:
   for v in [-front+.25,.53]:
    f.tube(METAL,(x+s*w*.5,v,.56),(x+s*w*.5,v,1.375+v*.186),.033,n=8)
   f.tube(METAL,(x+s*w*.5,-front+.114,1.375+(-front+.114)*.186),(x+s*w*.5,.83,1.529),.045,n=8)
def inset(b,x,y,z,w,h,variant):
 u=.003;v=variant*.25+.002
 panel(b,INSIGNIA,x-w*.5,x+w*.5,z-h*.5,z+h*.5,y,1,uv=[(u,v),(1-u,v),(1-u,v+.246),(u,v+.246)])
def stair(b,f,x,w):
 # Double-height stone-lined reveal. Upper curtain wall crosses the landings
 h=5.34
 span=w-2.25
 for s in (-1,1):
  ground_pier(b,f,x+s*(span*.5+.56),1.13)
  reveal(b,STONE,x+s*span*.5,-.02,2.5,.02,h,s<0)
 soffit(b,x-span*.5,x+span*.5,-.08,2.52,h,.38,STONE)
 panel(b,STONE,x-w*.5,x+w*.5,h,6.27,-.018,.78,.84)
 steps(b,f,x,span-.29)
 door(b,f,x,span-.63,3.16,2.481,.357)
 if f:
  # Recessed number plate, reading lamp, card terminal and timber-framed name board
  rect(f,METAL,x,2.488,4.193,2.03,.083,.493,.67)
  inset(f,x,2.401,4.193,1.988,.462,0)
  rect(f,METAL,x,2.483,4.481,1.917,.19,.047,.83)
  rect(f,LIGHT,x,2.405,4.452,1.454,.088,.022,.74)
  for side in (-1,1):
   xx=x+side*(span*.5-.151)
   rect(f,METAL,xx,2.281,1.83,.159,.089,.233)
   panel(f,METAL,xx-.058,xx+.058,1.863,1.922,2.184,.32)
   panel(f,LIGHT,xx-.025,xx+.025,1.834,1.848,2.186,.61)
   for zi in range(3):
    for xi in range(3):
     rect(f,CUT,xx+.031*(xi-1),2.192,1.746+zi*.032,.024,.022,.026,.47)
   px=x+side*(span*.5+.56)
   rect(f,METAL,px,-.149,2.59,.393,.094,2.672,.529)
   # Physical inset brass fasteners
   for e in (-1,1):
    for j in (-1,1):f.tube(CUT,(px+e*.153,-.251,2.59+j*1.275),(px+e*.153,-.261,2.59+j*1.275),.014,n=6)
   panel(f,INSIGNIA,px-.174,px+.174,1.29,3.89,-.245,1,uv=[(.996,.251),(.996,.499),(.004,.499),(.004,.251)])
 for s in [-1,1]:
  rect(b,STONE,x+s*(span*.5-.14),2.68,2.83,.336,.38,5.28,.58)
  if f:ledge(f,LIGHT,x+s*1.71,1.64,h-.035,1.39,.167,.06,1)
 panel(b,STONE,x-span*.5,x+span*.5,3.43,h,2.487,.48,.24)
 rect(b,CUT,x,2.51,3.66,span,.169,.145,.84)
 r=w*.5-.72
 panel(b,PLASTER,x-w*.5,x+w*.5,6.16,6.45,0,.87)
 panel(b,PLASTER,x-w*.5,x+w*.5,17.38,18.18,0,.67,.5)
 for s in (-1,1):rect(b,PLASTER,x+s*(r+.36),.54,11.98,.73,.55,12.17,.94)
 for level in range(3):
  z=6.38+level*3.68
  window(b,None,x,z,2*r,3.64,.363,12,depth=.387)
  rect(b,PLASTER,x,.34,z,2*r,.499,.17,1)
  panel(b,METAL,x-r,x+r,z+.116,z+.355,.278,(.53,.71,.78))
 for sign in (-1,1):rect(b,PLASTER,x+sign*r/3,.321,11.89,.155,.469,11.13,1)
def setpart(label,origin,angle,category='05 · Energy · main wing',fine=True):
 b=Batch();f=Batch() if fine else None
 b.tr=local(origin,angle)
 if f:f.tr=b.tr
 def done():
  b.finish(label,category)
  if f:f.finish('Detail_'+label,category)
 return b,f,done

def north(label,origin,angle=pi/2,fine=True):
 b,f,done=setpart(label,origin,angle,fine=fine)
 # A grid, staircase, two linking modules, central loggia, mirrored return.
 types=['bay']*3+['stair']+['bay']*2+['loggia']*3+['bay']*2+['stair']+['bay']*3
 wid={'bay':5.78,'stair':10.05,'loggia':7.98}
 # Axial dimensions adjusted across the frontage, preserving the corner pier.
 offset=.58
 scale=(103-offset*2)/sum(wid[i] for i in types)
 piers=[]
 for j,k in enumerate(types):
  w=wid[k]*scale
  x=offset+w*.5;p=1.19 if k=='bay' else 1.328
  pp=1.19
  ground_pier(b,f,offset,pp);upper_pier(b,f,offset,pp)
  piers.append((offset,pp))
  if k=='stair':
   stair(b,f,x,w-pp)
  elif k=='loggia':
   span=w-pp
   # The double-height central arcade recedes further into the main stair
   arch(b,f,x,span,2.342,3.845,.238,True)
   deck(b,x-span*.5,x+span*.5,-.2,3.85,.24,.67)
   steps(b,f,x,span-.32,2,1.22)
   upper_bay(b,f,x,span,10)
   rect(b,PLASTER,x,.277,11.79,.152,.384,11.25,.89)
  else:
   arch(b,f,x,w-pp)
   rect(b,STONE,x,.14,5.645,w-pp,.209,.32,.86)
   upper_bay(b,f,x,w-pp,8)
  offset+=w
 ground_pier(b,f,offset,1.19);upper_pier(b,f,offset,1.19);piers.append((offset,1.19))
 crown(b,f,51.5,103,piers)
 done()
def end_wall(label,origin,angle=0,depth=22,fine=True):
 # Eastern gable end, three narrow punched lights in a broad plane of stucco.
 b,f,done=setpart(label,origin,angle,fine=fine)
 w=depth
 piers=[]
 side=(w-2*4.09-2.44)*.5
 for x0 in (.59,w-.59):
  ground_pier(b,f,x0,1.19);upper_pier(b,f,x0,1.19)
  piers.append((x0,1.19))
 centres=[w*.5+4.09*k for k in (-1,0,1)]
 for a,r in zip([1.173]+[c+1.22 for c in centres],[c-1.22 for c in centres]+[w-1.173]):
  panel(b,STONE,a,r,-.6,6,-.002,.64,1)
  rect(b,STONE,(a+r)*.5,.02,.47,r-a,.087,.94,.88)
  rect(b,CUT,(a+r)*.5,-.051,.988,r-a,.093,.106,1)
  panel(b,PLASTER,a,r,6.03,18.33,-.009,.95,.89)
  if f:
   for h in [9.42,10.23,13.59,14.41,17.76]:
    panel(f,CUT,a,r,h,h+.024,-.017,.57)
 for x in centres:
  panel(b,BRICK,x-1.22,x+1.22,-.6,1,.219,.59,.87)
  for sign in (-1,1):reveal(b,STONE,x+sign*1.218,-.002,.246,-.6,1,sign<0)
  ledge(b,CUT,x,.084,1.03,2.48,.417,.143,1)
  window(b,f,x,1.075,2.44,3.565,.29,4,STONE,.31)
  panel(b,STONE,x-1.22,x+1.22,4.64,6,0,.94,.79)
  rect(b,STONE,x,.012,4.789,2.52,.136,.159,.91)
  upper_bay(b,f,x,2.44,4)
 crown(b,f,w*.5,w,piers)
 done()
def roof(label,origin=(-33,36,.14),angle=pi/2,L=103,W=22,h=19.16,rise=3.83,over=2.167,fine=True,collection='05 · Energy · main wing'):
 b,f,done=setpart(label,origin,angle,collection,fine)
 # Curved hipped roof with shallow bellcast and lifted corner tips.
 # Four runs of roof tile UVs all travel uphill. Hip covers hide seam joins.
 D=W*.5+over
 e=h+.294
 def level(t):return e+rise*(.812*t+.188*t*t)
 def list_ring(t):
  d=t*D-over
  return [(d,d),(L-d,d),(L-d,W-d),(d,W-d)]
 def curve(x):return .17*max(0,1-x/3)**2
 def segment(k,t,u):
  a=list_ring(t)[k];r=list_ring(t)[(k+1)%4]
  length=hypot(r[0]-a[0],r[1]-a[1])
  return (a[0]+(r[0]-a[0])*u,a[1]+(r[1]-a[1])*u,level(t)+(1-t)**3*curve(length*min(u,1-u)))
 for k in range(4):
  wide=k%2==0
  length=(L if wide else W)+over*2
  # Normalized strips ease the curve into the body of the roof near the lifted tips
  U=[0,1/length,2.6/length,1-2.6/length,1-1/length,1]
  T=[i*.125 for i in range(9)]
  for a,r in zip(T,T[1:]):
   for p,q in zip(U,U[1:]):
    grid=[(a,p),(a,q),(r,q),(r,p)]
    if r==1 and not wide:grid=grid[:-1]
    vs=[segment(k,t,u) for t,u in grid]
    uv=[(pt[0] if wide else pt[1],t*D*1.04) for pt,(t,u) in zip(vs,grid)]
    b.panel(ROOF,vs,uv=uv,color=[.72 if i==0 and u==0 else .95 for i,(t,u) in enumerate(grid)])
  # Double concrete fascia, shadow strip and set-back bronze grille underneath
  for p,q in zip(U,U[1:]):
   v=segment(k,0,p);w=segment(k,0,q)
   for z1,z2,m,c,offset in [(-.057,.016,PLASTER,1,0),(-.112,-.057,CUT,.73,.015),(-.491,-.112,PLASTER,.93,.034),(-.53,-.491,CUT,.78,.062)]:
    def tr(a,z):
     return (a[0]+(0,-1,0,1)[k]*offset,a[1]+(1,0,-1,0)[k]*offset,a[2]+z)
    b.panel(m,[tr(v,z1),tr(w,z1),tr(w,z2),tr(v,z2)],color=c)
   inner=D*.18
   def off(a,d):
    return (a[0]+(0,-1,0,1)[k]*d,a[1]+(1,0,-1,0)[k]*d,a[2]-.518)
   b.panel(CUT,[off(v,.035),off(v,inner),off(w,inner),off(w,.035)],color=[.62,.31,.31,.62])
   if f:
    for j in range(9):
     d=j*.234+.168;v1=off(v,d);w1=off(w,d)
     f.bar(METAL,v1,w1,.062,.048,.86)
  # Two-tier white arris cap and rising ornamental end at the eave
  a=list_ring(0)[k]
  dx,dy=[(1,1),(-1,1),(-1,-1),(1,-1)][k]
  def p(t,z=0):
   u=max(0,t)
   return (a[0]+dx*t*D,a[1]+dy*t*D,level(u)+.17*(1-u)**3+.422*max(0,1-t*12)**2+z)
  K=[-.009,0,.025,.05,.075,.125,.25,.375,.5,.625,.75,.875,1]
  for a1,b1 in zip(K,K[1:]):
   b.bar(CUT,p(a1,.01),p(b1,.01),.394,.275,.95)
   b.bar(PLASTER,p(a1,.158),p(b1,.158),.496,.086,1)
  if f:
   for z,width in [(-.021,.033),(.056,.04)]:
    for sign in (-1,1):
     def fp(t):
      x1,y1,z1=p(t,z)
      return (x1+dy*sign*.142,y1-dx*sign*.142,z1)
     f.sweep(CUT,[fp(t) for t in K],width,n=5,color=.78)
  x0,y0,z0=p(-.009)
  b.box(PLASTER,x0,y0,z0+.179,.52,.201,.12,(0,0,atan2(-dx,dy)),color=1)
 # The ridge crest reaches the documented 23.96 m above grade
 def apex(s):
  return (s,W*.5,e+rise+.41*max(0,1-min(s-W*.5,L-W*.5-s)/3.96)**2)
 xs=[W*.5-.27,W*.5,W*.5+1,W*.5+2,W*.5+4,L-W*.5-4,L-W*.5-2,L-W*.5-1,L-W*.5,L-W*.5+.27]
 for x1,x2 in zip(xs,xs[1:]):
  a=apex(x1);d=apex(x2)
  b.bar(CUT,a,d,.455,.416,.91)
  b.bar(PLASTER,(*a[:2],a[2]+.205),(*d[:2],d[2]+.205),.535,.105,1)
 # Dark roof plane under the vent strip
 soffit(b,0,L,0,W,h-.018,.36)
 done()
def planting(plot):
 # Each linked bed includes fluted granite ends, clipped hedge, young tree
 # and its own local contact skirt. One vertex-colour material per planting.
 b=Batch()
 random=Random(722)
 def stone(x,y,z,w,d,h,c):
  b.box(LEAF,x,y,z,w,d,h,color=rgb(c))
 stone(0,0,.146,1.02,4.72,.352,'827b6d')
 stone(0,0,.31,1.09,4.81,.073,'bbb6a6')
 stone(0,0,.35,.88,4.58,.023,'463825')
 for i in range(6):
  for side in [-1,1]:
   stone(side*.516,(i-2.5)*.782,.173,.026,.75,.171,'a59e8e')
 for i in range(11):
  y=(i-5)*.4
  h=random.uniform(.21,.34)
  b.sphere(LEAF,random.uniform(-.08,.08),y,.53,.47,.45,h,7,4,color=rgb(random.choice(['587639','3d602d','507534'])))
 for i in range(46):
  y=random.uniform(-2.21,2.21)
  b.sphere(LEAF,random.uniform(-.36,.36),y,.742,.126,.19,.13,5,3,color=rgb(random.choice(['819849','668438','a8ac56'])))
 bark=rgb('665243')
 b.tube(LEAF,(0,0,.32),(.07,.02,2.37),.107,.071,n=8,color=bark)
 for j in range(7):
  a=2.4*j
  x,y=.56*cos(a),.92*sin(a)
  z=2.56+j*.187
  b.tube(LEAF,(.06,.02,1.7+j*.087),(x,y,z),.053,.022,n=6,color=bark)
  b.sphere(LEAF,x,y,z,.62,.76,.62,7,4,color=rgb(random.choice(['395227','446930','476f37'])))
  for side in [-1,1]:
   b.sphere(LEAF,x+side*.25,y+.14*side,z+.42,.47,.46,.35,6,3,color=rgb(random.choice(['699143','719c45','8da54c'])))
 spec=SOUTH_SITE['beds'][plot]
 mother=b.finish(plot+'_Planter','Plantings')
 for i,y in enumerate(spec['west']):
  ob=mother
  if i:
   ob=mother.copy()
   coll('Plantings').objects.link(ob)
  ob.name=plot+'_Planter_'+str(i)
  ob.location=(spec['x'],y,.14)
  ob.rotation_euler.z=pi*(i%2)

def connector(label):
 link=SOUTH_SITE['links'][label]
 origin=(link['x'],link['west'],.14)
 angle,L,d,n=0,link['length'],link['depth'],link['pairs']
 # Open-air pedestrian corridor linking the lab buildings to the south
 b,f,done=setpart(label,origin,angle,'05 · Connecting galleries',False)
 for i in range(n):
  x=.59+(L-1.18)*i/(n-1)
  for y in (.52,d-.52):
   ledge(b,STONE,x,y,2.699,1.025,1.034,5.398,.84)
   ledge(b,CUT,x,y,5.245,1.34,1.35,.23,.94)
   ledge(b,CUT,x,y,.43,1.19,1.18,.86,.75)
   ledge(b,PLASTER,x,y,9.34,.844,.858,8.071,.98)
 # Beams sit between the columns, with soffit fixtures above the passage.
 for i in range(n-1):
  length=(L-1.18)/(n-1)
  x=.59+length*(i+.5)
  for y in (.52,d-.52):
   ledge(b,STONE,x,y,5.189,length,.607,.494,.87)
   for sign in (-1,1):
    start=x+sign*(length*.5-.45)
    b.bar(CUT,(start,y,4.27),(start-sign*min(1.12,length*.3),y,5.02),.29,.314,.91)
   ledge(b,METAL,x,y,4.919,.834,.279,.063,.84)
   ledge(b,LIGHT,x,y,4.884,.773,.247,.019,.95)
  if length>4:
   for z in (5.61,9.41):
    for y in (0,d):
     for k in range(-3,4):
      ledge(b,METAL,x+k*length/8,y,z+.959,.06,.06,.133,.87)
 for z in (5.61,9.41,13.21):
  ledge(b,CUT,L*.5,d*.5,z-.032,L,d-.154,.38,.72)
  for y in (0,d):
   ledge(b,PLASTER,L*.5,y,z+.32,L,.257,1.049,.98)
   ledge(b,CUT,L*.5,y,z+.89,L,.365,.109,.93)
   if z<13:ledge(b,METAL,L*.5,y,z+1.01,L,.096,.071,.69)
 done()

def save_district(name):
 # Preserve the previous editable scene, including any hand edits, and
 # never serialize a machine-local file browser directory into the .blend.
 from shutil import copy2
 from time import time_ns
 path=ROOT/'art'/f'{name}.blend'
 if path.exists():
  archive=ROOT/'.work/jingxian-south-backup'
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
 north('E05_North',(-33,36,.14))
 end_wall('E05_East',(-55,36,.14))
 end_wall('E05_West',(-33,139,.14),pi)
 north('E05_Court',(-55,139,.14),-pi/2,False)
 roof('E05_Crest')
 connector('E05_Bridge')
 planting('E05')
 save_district('Campus')
rng=Random(63408)
if __name__=='__main__':build()
