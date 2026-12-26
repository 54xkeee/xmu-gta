"""Hemu and the west junction. The 3C elevations follow Fig. III C in the
university's 2014 building drawings. Four eight-metre bays, a 75-metre shed,
five north lights and X-braced screens behind projecting steel outriggers.
All silhouettes are modelled geometry, including the courtyard skylights.
"""
import os,sys
sys.path.insert(0,os.path.dirname(os.path.realpath(__file__)))
from campus import *

HALL='03 · Hemu C · 75 × 32'
COURT='01 · Hemu A & B'
SOUTH='04 · Energy · south courtyard'
WEST='07 · Qunxian Road'
SLATS='CampusVent'
ALLOY='CampusZinc'

def wrap(b,m,origin,angle,w,z,h,color):
 b.tr=local(origin,angle)
 panel(b,m,0,w,z,z+h,.2,color)
def face(b,m,x,y,z,w,h,c=.94):
 panel(b,m,x-w*.5,x+w*.5,z,z+h,y,c)
def ledgers(b,m,x,y,z,w,d,n,sep,h,c=1):
 for i in range(n):rect(b,m,x,y,z+i*sep,w,d,h,c)
def hmc_head(west=False):
 L=32
 pos=(-35,180,.14) if not west else (-110,212,.14)
 b,f,done=setpart('HMC_'+('South' if west else 'North'),pos,(-pi/2 if west else pi/2),HALL,not west)
 panel(b,STONE,-.42,32.42,-1.73,4.42,.701,.42,.76)
 panel(b,BRICK,-.34,32.34,4.42,12.44,.7,.71,.52)
 # Paired granite piers stand proud of a checkerboard of perforated service hatches
 for j in range(5):
  x=j*8
  rect(b,STONE,x,.8,2.266,2.323,1.08,4.572,.94)
  rect(b,CUT,x,.21,.39,2.494,.602,.729,.78)
  rect(b,CUT,x,.29,1.202,2.589,.704,.142,.92)
  rect(b,STONE,x,.31,1.015,2.473,.68,.238,.84)
  rect(b,STONE,x,.68,8.542,.63,1.078,8.031,.86)
  for side in (-1,1):
   xx=x+.584*side
   rect(b,CUT,xx,.7,8.6,.407,.971,8.188,.68)
   rect(b,METAL,x+side*.786,.4,8.57,.093,.887,7.636,.8)
   rect(b,STONE,x+side*.18,.31,2.59,.066,.645,2.532,.75)
   if f:
    for n in range(3):rect(f,CUT,xx,.256,11.59+n*.256,.586,.719,.121,.91)
  rect(b,CUT,x,.67,12.566,.973,1.25,.251,.77)
  for sign in [-1,1]:
   b.bar(PLASTER,(x,0,12.55),(x+sign*1.86,-.537,14.414),.146,.257,.91)
  b.bar(METAL,(x,-.31,12.39),(x,-3.405,13.514),.122,.151,.67)
  b.bar(CUT,(x,-.296,12.58),(x,-3.596,13.65),.151,.193,.86)
  if j<4:
   centre=x+4
   for q in range(4):
    for r in range(4):
     xx=centre+(q-1.5)*1.376
     y=.309
     m=SLATS if (r+q)%2==0 else METAL
     tone=.77 if m==METAL else rng.uniform(.72,.94)
     face(b,m,xx,y,.197+.923*r,1.347,.887,tone)
     if f:
      ledgers(f,ALLOY,xx,y+.002,.202+.923*r,1.358,.054,2,.881,.031,.64)
   if f:
    for q in range(5):rect(f,ALLOY,centre+(q-2)*1.376,.356,2.035,.035,.112,3.69,.92)
   rect(b,METAL,centre,.34,4.065,5.679,.424,.18,.88)
   rect(b,CUT,centre,.31,4.305,5.896,.335,.146,.71)
   # The upper facade is a deep red ventilation screen, not glazed offices.
   face(b,SLATS,centre,.182,4.936,6.781,6.993,(.99,.246,.116))
   for q in range(3):
    xx=centre+(q-1)*2.651
    rect(b,METAL,xx,.102,8.42,.127,.322,6.913,.96)
   ledgers(b,METAL,centre,.16,5.059,5.452,.318,3,3.309,.123,.95)
   for side in [-1,1]:
    for row in range(2):
     for sign in (-1,1):
      z=5.134+row*3.31
      x1=centre+side*1.315
      b.bar(ALLOY,(x1-sign*1.283,-.183,z),(x1+sign*1.283,-.183,z+3.158),.079,.112,.56)
   if f:
    for q in [-1,1]:rect(f,CUT,centre+q*1.314,.063,8.443,.046,.167,6.627,.78)
    ledgers(f,METAL,centre,.158,12.189,7.11,.286,4,.135,.067,.64)
   face(b,ALLOY,centre,.306,12.097,7.344,2.423,.56)
 rect(b,METAL,16,.611,4.497,34.305,1.053,.191,.74)
 rect(b,CUT,16,.629,4.669,34.165,1.151,.128,.91)
 rect(b,CUT,16,.3,12.959,33.107,.601,.234,.71)
 if f:
  ledgers(f,CUT,16,.267,13.217,32.035,.38,4,.276,.081,.72)
 rect(b,ALLOY,16,.165,14.47,34,.394,.373,.86)
 done()

def hmc_eaves():
 # Sawtooth section and five roof monitors. The long axis points south.
 b,f,done=setpart('HMC_Roof',(-35,180,.14),pi/2,HALL,False)
 for k in range(5):
  y=15*k
  # Each bay has a low flat bay and a rising rear leanto, ending at the light
  # chassis. The cap follows the source's 0.3 m parapet offset.
  deck(b,-.71,32.71,y,y+7.5,14.52,.78,ALLOY)
  b.panel(ALLOY,[(-.71,y+7.5,14.52),(32.71,y+7.5,14.52),(32.71,y+15,16.751),(-.71,y+15,16.751)],color=.92)
  ledge(b,CUT,16,y+15,16.73,32.84,.192,.18,.85)
  b.panel(GLASS,[(-.5,y+15,14.28),(-.5,y+15,16.68),(32.5,y+15,16.68),(32.5,y+15,14.28)],uv=[(0,0),(0,1),(1,1),(1,0)],color=.42)
  for j in range(10):ledge(b,METAL,j*32/9,y+15,15.575,.106,.241,2.226,.62)
  for j in range(5):
   xx=2+7*j
   ledge(b,METAL,xx,y+3.8,14.616,1.4,1.433,.204,.72)
   b.tube(ALLOY,(xx,y+3.8,14.66),(xx,y+3.8,15.055),.56,.656,n=10)
   b.tube(METAL,(xx,y+3.8,15.056),(xx,y+3.8,15.19),.678,.69,n=10,color=.93)
   b.tube(ALLOY,(xx,y+3.8,15.18),(xx,y+3.8,15.522),.742,.182,n=10)
  for xx in (-.71,32.71):
   p=[(xx,y+7.5,14.45),(xx,y+15,14.45),(xx,y+15,16.75)]
   b.panel(ALLOY,p if xx>0 else p[::-1],color=.71)
   b.bar(CUT,(xx,y+7.37,14.62),(xx,y+15.08,16.87),.199,.146,.88)
 # Projecting eaves, sloping terracotta edge with thermal break and drip
 for k,(o,a,L) in enumerate([((0,0),0,32),((32,0),pi*.5,75),((32,75),pi,32),((0,75),-pi*.5,75)]):
  b.tr=local((-35,180,.14),pi/2)@local((*o,0),a)
  c=[(-3.7,-3.7,13.37),(L+3.7,-3.7,13.37),(L,0,14.68),(0,0,14.68)]
  b.panel(ROOF,c,uv=[(x,y) for x,y,z in c],color=.91)
  b.panel(CUT,[(x,y,z-.23) for x,y,z in c[::-1]],color=[.34,.34,.57,.57])
  ledge(b,PLASTER,L*.5,-3.7,13.21,L+7.46,.203,.334,.88)
  ledge(b,CUT,L*.5,-3.681,13.059,L+7.534,.329,.07,.95)
  for j in range(6):
   x=j*L/5
   b.bar(METAL,(x,-.25,12.348),(x,-3.601,12.995),.155,.149,.68)
  b.bar(PLASTER,(-3.85,-3.85,13.48),(.1,.1,14.788),.327,.151,.96)
 done()

def threshold(b,label,xx):
 # All doors meet the same 3 × 119 mm rise. Match the open bay to
 # the independently authored plan and fail early if its pitch moved.
 spec=SOUTH_SITE['landings'][label]
 point=b.tr@Vector((xx,0,0))
 assert hypot(point.x-spec['x'],point.y-spec['west'])<.001,label
 w=spec['width']
 steps(b,None,xx,w,3,1.86)
 for side in (-1,1):
  x=xx+side*w/2
  for y in (-1.66,-.24):
   b.tube(METAL,(x,y,.55),(x,y,1.44+.17*y),.032,n=8)
  b.tube(METAL,(x,-1.83,1.129),(x,-.05,1.432),.044,n=8)
 ledge(b,METAL,xx,-1.013,4.242,w*.67,.329,.089,.76)
 ledge(b,LIGHT,xx,-1.013,4.187,w*.63,.261,.031,.91)
 ledge(b,CUT,xx,-1.243,4.405,w+.84,3.172,.22,.91)
 for side in (-1,1):
  x=xx+side*w*.435
  b.bar(METAL,(x,-.04,5.37),(x,-2.57,4.521),.069,.069,.79)

def hmc_sides():
 # Long side rhythm on the aerial, 10 bays × 7.5 m on the published section.
 b,f,done=setpart('HMC_Wings',(-110,180,.14),0,HALL,False)
 for a,o in [(0,(-110,180,.14)),(pi,(-35,212,.14))]:
  b.tr=local(o,a)
  panel(b,STONE,0,75,-1.6,4.786,.44,.63,.87)
  panel(b,BRICK,0,75,4.78,14.553,.461,.91,.56)
  for i in range(11):
   x=i*7.5
   rect(b,STONE,x,.47,2.308,1.2,.737,4.78,.92)
   rect(b,CUT,x,.47,8.75,1.14,.667,8.311,.99)
   rect(b,CUT,x,.132,12.836,1.33,.642,.31,.69)
   if i<10:
    xx=x+3.75
    if i in (2,7):
     room(b,xx,.141,.357,5.223,3.756)
     strips(b,METAL,xx,.153,2.173,5.268,3.835,.122)
     for j in (-1,0,1):rect(b,METAL,xx+j*1.282,.122,2.19,.139,.161,3.82,.74)
     threshold(b,'HMC_'+('E' if a==0 else 'W')+('1' if i==2 else '2'),xx)
    else:
     room(b,xx,.303,.842,5.234,2.737)
     strips(b,METAL,xx,.29,2.208,5.224,2.711,.094)
     for j in (-2,-1,0,1,2):face(b,METAL,xx+j*.891,.258,.867,.065,2.721,.92)
     rect(b,PLASTER,xx,.48,.81,5.373,.563,.143,.91)
    for n in range(2):
     z=5.382+3.182*n
     room(b,xx,.309,z,5.916,2.16)
     for j in (-2,-1,0,1,2):face(b,METAL,xx+j*.986,.25,z,.083,2.16,.72)
     rect(b,CUT,xx,.448,z-.033,6.082,.734,.118,.91)
     face(b,METAL,xx,.247,z+1.463,5.901,.069,.79)
  for h in [4.638,11.825,12.812]:rect(b,METAL,37.5,.331,h,75.74,.736,.244,.79)
  for h in [4.45,12.991]:rect(b,CUT,37.5,.329,h,75.76,.849,.141,.87)
 done()

def reduced_lights(b,x,z,w,h,y=.35,n=4,frame=METAL,openings=True):
 # Limit small extrusions on walls >40m from the player. Returns and shadows
 # remain volumetric, planes only here for slim glazing bars.
 room(b,x,y,z,w,h)
 if openings:
  for sign in (-1,1):reveal(b,STONE,x+sign*w*.5,-.021,y,z,z+h,sign<0)
  soffit(b,x-w*.5,x+w*.5,-.018,y,z+h,.43,STONE)
  deck(b,x-w*.5,x+w*.5,-.018,y,z,.64)
 for j in range(1,n):
  face(b,frame,x+w*(j/n-.5),y-.047,z,.079,h,.82)
 face(b,frame,x,y-.054,z+h*.62,w,.085,.84)
def regular_wall(b,L,bays,kind,entry=None,secondary=False):
 # Four stored floors, brickwork above a granite arcade. The side wing of #4
 # and the outlying laboratories have different structural pitches.
 H=18.16 if kind=='cream' else 17.42
 wall=PLASTER if kind=='cream' else BRICK
 c=.4 if secondary else .15
 pitch=L/bays
 panel(b,STONE,0,L,-3,4.86,.562,.5,.86)
 panel(b,wall,0,L,4.86,H,.537,.91,.68)
 # Split the granite plinth at the doorway. A continuous sill would run
 # 306 mm above the top tread, straight across the door leaves.
 gate=4 if entry=='E05R' else bays//2
 ends=[(-.0945,L+.0945)]
 if entry:
  centre=pitch*(gate+.5)
  half=SOUTH_SITE['landings'][entry]['width']*.5
  ends=[(-.0945,centre-half),(centre+half,L+.0945)]
 for left,right in ends:
  rect(b,STONE,(left+right)*.5,.5,.339,right-left,.782,.649,.71)
 rect(b,CUT,L*.5,.413,4.86,L+.37,.817,.196,1)
 for i in range(bays+1):
  x=pitch*i
  p=1.13 if kind=='cream' else 1.034
  rect(b,STONE,x,.494,2.45,p+.14,.791,4.818,.89)
  rect(b,PLASTER if kind=='cream' else STONE,x,.531,(H+4.86)*.5,p,.817,H-4.86,.96)
  if kind=='cream':face(b,BRICK,x,-.312,5.033,.135,H-5.288,.74)
  rect(b,CUT,x,.391,H-.477,p+.289,.914,.273,.84)
  if i==bays:continue
  xx=x+pitch/2
  if entry and i==gate:
   if kind=='cream':
    arch(b,None,xx,pitch-1.27,2.335,.35,.357,True)
   else:
    door(b,None,xx,pitch-1.58,4.02,.434,.357)
   for sign in (-1,1):
    x=xx+sign*.151
    b.tube(CUT,(x,.155,1.05),(x,.155,1.91),.022,n=7)
    for z in (1.08,1.88):
     ledge(b,METAL,x,.271,z,.048,.239,.046,.86)
   threshold(b,entry,xx)
  elif kind=='cream':
   span=pitch-1.27
   arch(b,None,xx,min(span,4.39),2.335,.35,1.011)
  else:
   span=pitch-1.521
   reduced_lights(b,xx,1.283,span,2.41,.347,5,openings=False)
   rect(b,CUT,xx,.437,1.199,span+.231,.617,.181,.97)
   face(b,STONE,xx,.34,.635,span+.411,.537,.92)
  pane=pitch-p-.18
  for j in range(3):
   z=5.353+j*(4.215 if kind=='cream' else 3.932)
   h=2.478
   reduced_lights(b,xx,z,pane,h,.287,6 if kind=='cream' else 5,openings=not secondary)
   rect(b,wall,xx,.487,z+h+.372,pane+.23,.608,.765,1)
   if j<2:
    z0=z+h+.747
    for k in range(3):
     face(b,BRICK,xx+pane*(k-1)/3,.09,z0,pane/3-.097,.571,.93)
   if not secondary:rect(b,CUT,xx,.407,z,pane+.062,.604,.141,.96)
 for k in (-.8,-.144):rect(b,CUT,L*.5,.311,H+k,L+.55,.824,.225,.81)
 rect(b,METAL,L*.5,.231,H+.126,L+.38,.412,.338,.51)

def endplate(b,W,kind,signature=False):
 if kind=='cream':
  regular_wall(b,W,4,kind,False,True)
  return
 H=17.42
 panel(b,STONE,-.338,W+.338,-3,4.84,.291,.52,.85)
 panel(b,BRICK,-.293,W+.293,4.84,H,.227,.88,.69)
 for x in (0,W*.343,W*.657,W):
  rect(b,STONE,x,.43,2.449,1.31,.748,4.891,.93)
  rect(b,STONE,x,.408,11.085,1.177,.729,12.52,.94)
  rect(b,CUT,x,.26,16.83,1.58,.75,.262,.84)
  face(b,BRICK,x,-.34,5.176,.126,11.46,.69)
 for x in (W*.1715,W*.8285):
  face(b,SLATS,x,.076,.713,W*.178,2.9,.69)
  rect(b,BRICK,x,.176,10.493,W*.223,.299,10.617,.91)
  rect(b,CUT,x,.288,15.867,W*.245,.57,.107,1)
 reduced_lights(b,W*.5,.634,W*.22,3.65,.128,3)
 for j in (0,1,2):reduced_lights(b,W*.5,5.182+3.951*j,W*.222,3.354,.11,4)
 for h in (4.765,16.759,17.269):rect(b,CUT,W*.5,.351,h,W+.94,.926,.292,.93)
 if signature:
  rect(b,METAL,W*.5,-.574,4.394,2.641,.093,.638,.73)
  inset(b,W*.5,-.675,4.394,2.614,.61,2)

def academic(label,origin,L,W,kind,bays,collection,secondary=False):
 x,y,z=origin
 b,f,done=setpart(label+'_Court',origin,pi/2,collection,False)
 for angle,o,k,side in [(pi/2,origin,L,'north'),(0,(x-W,y,z),W,'east'),(pi,(x,y+L,z),W,'west'),(-pi/2,(x-W,y+L,z),L,'south')]:
  b.tr=local(o,angle)
  if side in ('north','south'):
   gate='south' if label=='E05R' else 'north'
   regular_wall(b,L,bays,kind,label if side==gate else None,secondary or side=='south')
  else:endplate(b,W,kind,label=='HMA' and side=='east')
 done()
 h=18.65 if kind=='cream' else 17.958
 roof(label+'_Ridge',origin,pi/2,L,W,h,3.784,1.913,False,collection)
 # Hemu uses a raised, gabled central ridge lantern of a different profile.
 if kind!='cream':
  b,f,done=setpart(label+'_Lantern',origin,pi/2,collection,False)
  y=W*.5
  for sign in (-1,1):
   edge=y+3.881*sign
   ledge(b,BRICK,L*.5,y+3.592*sign,h+3.368,L-19.991,.56,1.678,.88)
   v=[(8,edge,h+4.138),(L-8,edge,h+4.138),(L-8,y,h+5.921),(8,y,h+5.921)]
   if sign>0:v=v[::-1]
   b.panel(ROOF,v,uv=[(x,w) for x,w,z in v],color=.89)
   ledge(b,PLASTER,L*.5,edge,h+4.004,L-15.77,.24,.291,.96)
   for x in [8,L-8]:
    b.bar(PLASTER,(x,edge,h+4.19),(x,y,h+6.04),.211,.294,.98)
  ledge(b,CUT,L*.5,y,h+5.966,L-15.33,.41,.291,.96)
  for x in [8.09,L-8.09]:
   v=[(x,y-3.851,h+4.084),(x,y+3.851,h+4.084),(x,y,h+5.913)]
   b.panel(BRICK,v if x>L*.5 else v[::-1],color=.91)
   ledge(b,CUT,x,y,h+3.997,.33,7.983,.193,.96)
  done()

def fourth():
 # The U-shaped court seen in the Energy College aerial is linked by two
 # three-storey open corridors, not by a plain wall across the lawn.
 academic('E05R',(-59,104,.14),35,20,'cream',6,SOUTH,True)
 connector('E05R_Joining')
 academic('E04',(-84,36,.14),61,21,'cream',10,SOUTH,True)
 academic('E04_Side',(-112,36,.14),103,22,'cream',17,SOUTH,True)
 b,f,done=setpart('E04_Gallery',(-112,36,.14),0,SOUTH,False)
 panel(b,STONE,0,7,-1,5.09,.462,.58,.82)
 door(b,None,3.5,6.12,4.104,.337,.357)
 threshold(b,'E04_East',3.5)
 for i in range(3):
  reduced_lights(b,3.5,5.235+i*4.315,6.786,4.095,.151,9)
  rect(b,PLASTER,3.5,.169,5.227+i*4.3,7.17,.388,.197,.98)
  for j in [-1,1]:rect(b,PLASTER,3.5+j*1.133,.082,11.601,.161,.383,12.995,.91)
 for d in (0,1.63):ledge(b,PLASTER,3.5,8,17.12+d,7.32,16,.54,.91)
 done()
 roof('E04_EastRoof',(-134,36,.14),0,50,16,18.63,3.985,1.813,False,SOUTH)
 connector('E04_Backwalk')

def west():
 base()
 register({SLATS:('a99d86',.61,.26),ALLOY:('8d8b81',.38,.53)})
 hmc_head();hmc_head(True);hmc_eaves();hmc_sides()
 academic('HMA',(-35,238,.14),72,20,'red',9,COURT)
 academic('HMB',(-90,252,.14),58,20,'red',8,COURT,True)
 academic('HMS',(-127,192,.14),76,23,'red',10,COURT,True)
 connector('HMA_Bridge')
 planting('HMA')
 fourth()
 save_district('CampusWest')
if __name__=='__main__':west()
