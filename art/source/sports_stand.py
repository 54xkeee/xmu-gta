"""Phase I stadium, east straight. X north, Y west, Z=0 on the upper apron.

The approved study informs proportions, not an as-built survey. The stair
spacing, parking ramps and seat count are estimates for the playable section.
"""
from math import asin, atan, cos, sin, pi, hypot
import fabricate as f

AISLES = [round(92.1 + i*5.4, 2) for i in range(18)]
RAMPS = [83.5, 87.35, 188.65, 192.5]
STAND = 'Tribune | concrete and gates'
ROOF = 'Tribune | canopy'
SEATS = 'Tribune | chairs'
PARK = 'Tribune | parking'
PEARL, BRICK, CUT = 'CampusPearl', 'CampusRed', 'CampusCut'
LAMP, VENT, GLASS = 'CampusLamp', 'CampusVent', 'CampusGlass'
WHITE, STEEL, RAIL = 'GrandIvory', 'GrandSteel', 'GrandRail'
BLUE, SKY, AQUA = 'SeatBlue', 'SeatAzure', 'TierAqua'
NAVY, YELLOW = 'GrandNavy', 'GrandYellow'


def walls():
    """glTF bounds including railing thickness. Clear openings are 1.8 m."""
    data = []
    for i in range(19):
        left = AISLES[i-1]+.9 if i else 89.4
        right = AISLES[i]-.9 if i < 18 else 186.6
        data.append([left, right, -60.05, -52, 3.9])
        if 6 <= i <= 12:
            data.append([max(121.8,left), min(154.2,right), -52, -41.9, 6.8])
    for x in RAMPS:
        for dx in (-1.80, 1.80):
            data.append([x+dx-.1, x+dx+.1, -52.22, -35, 1.1])
        data.append([x-1.7, x+1.7, -52.22, -51.877, 3.2])
    return [[round(v,3) for v in row] for row in data]


def place(batch, name, collection, points):
    """Link in Blender, preserving shared mesh IDs for runtime batching."""
    first = batch.finish('STAND_'+name, collection)
    for i, p in enumerate(points):
        if i == 0:
            obj = first
        else:
            obj = first.copy()
            f.coll(collection).objects.link(obj)
        obj.location = p


def numbers(b, value, x, y, z, side, size=.31):
    # Draw the digits facing the viewer on each of the two opposite facades.
    s = str(value)
    bars = ((0, .44, .42, .085),(.22,.22,.085,.4),(.22,-.22,.085,.4),
            (0,-.44,.42,.085),(-.22,-.22,.085,.4),(-.22,.22,.085,.4),(0,0,.42,.085))
    for n, digit in enumerate(s):
        for i in ('012345','12','01643','01623','5612','05623','056432','012','0123456','012356')[int(digit)]:
            u, v, w, h = bars[int(i)]
            b.box(WHITE,x-side*(u+.74*(n-(len(s)-1)/2))*size,y,z+v*size,w*size,.012,h*size)


def steps():
    b = f.Batch()
    for i in range(20):
        y = 52+.4*i
        top = -.15*(i+1)
        b.box(PEARL,0,y+.2,top-.28,1.8,.4,.56)
        b.box(YELLOW,0,y+.362,top+.002,1.79,.044,.004)
    for x in (-.93,.93):
        for i in range(7):
            y = 52.08+1.29*i
            z = -.375*(y-52)
            b.box(STEEL,x,y,z+.34,.046,.052,1.13)
        b.tube(RAIL,(x,52,.41),(x,60,-2.59),.023,n=6)
        # A returned, rounded handrail ends at the last step.
        b.sweep(RAIL,[(x,52,.41),(x,51.94,.61),(x,51.96,.80),
                      (x,52,.91),(x,60,-2.09),(x,60.04,-2.19),
                      (x,60.04,-2.41),(x,60,-2.59)],.034,n=7)
    place(b,'Stair20',STAND,[(x,0,0) for x in AISLES])
    b = f.Batch()
    b.box(CUT,138,47,-.21,97.2,10,.42)
    b.box(CUT,138,60.5,-3.20,97.2,1,.40)
    for i,x in enumerate(AISLES):
        b.box(NAVY,x,51.52,.003,1.17,.70,.006)
        # Thin approach strips identify the first riser looking down.
        for r in range(3):
            b.box(YELLOW,x,51.32+.14*r,.007,.96,.038,.004)
        b.box(VENT,x,60.70,-2.998,1.12,.23,.006)
        if i not in range(6,12):
            pole = x + 1.314
            b.box(RAIL,pole,52.06,.47,.067,.067,1.24)
            b.box(NAVY,pole,52.06,1.12,.709,.102,.514)
            for side in (-1,1):
                numbers(b,i+1,pole,52.123 if side>0 else 51.997,1.12,side,.336)
    # Short drainage aprons close the crescent where the bowl meets a straight.
    for center,side in ((95.805,-1),(180.195,1)):
        def seam(t):
            angle = asin(6.405/51)*t
            return center+side*51*sin(angle),112-51*cos(angle)
        for j in range(6):
            u,v=seam(j/6),seam((j+1)/6)
            poly=[(*u,-3),(*v,-3),(v[0],61,-3)]
            if j:
                poly.append((u[0],61,-3))
            b.panel(CUT,poly if side<0 else poly[::-1])
    for x in [89.434,186.566]:
        for y in (52.12,53.53,54.93,56.35,57.77,59.24):
            b.box(RAIL,x,y,.385-.375*(y-52),.052,.069,1.1)
        for h in [.37,.65,.93]:
            b.tube(RAIL,(x,52,h),(x,59.80,h-2.925),.032,n=7)
    b.finish('STAND_Apron',STAND)


def chair(b,x,shade):
    # Sweep a continuous moulded shell from the lip up over the backrest.
    # Four points per section describe the shallow bowl and curled sides.
    path = [(.243,.369,.202),(.215,.421,.221),(-.078,.385,.22),
            (-.153,.410,.214),(-.19,.513,.208),(-.218,.716,.217),
            (-.24,.782,.193)]
    ring = []
    for i,(y,z,w) in enumerate(path):
        for s in (-1,-.53,.53,1):
            a = .038*s*s
            ring.append((x+s*w,y+(a if i>3 else 0),z+(a if i<5 else -.44*a)))
    # Front edge to rear, increasing X crosses decreasing Y toward -Z.
    top = [(j,j+4,j+5,j+1) for i in range(len(path)-1) for j in range(i*4,i*4+3)]
    count = len(ring)
    rim = [0,1,2,3]+list(range(7,count,4))+[count-2,count-3]+list(range(count-4,0,-4))
    bottom = [(xx,yy-(.022 if i>=12 else 0),zz-(.025 if i<16 else 0))
              for i,(xx,yy,zz) in enumerate(ring)]
    walls = [(i,j,j+count,i+count) for i,j in zip(rim,rim[1:]+rim[:1])]
    b.add(shade,ring+bottom,top+[tuple(j+count for j in q[::-1]) for q in top]+walls,smooth=True)


def seats():
    for count, centers in [(7,[94.8+5.4*i for i in range(17)]),(3,[90.3,185.7])]:
        w = 3.6 if count==7 else 1.8
        b = f.Batch()
        for i in range(10):
            y,top = 52.4+i*.8,-.15-.3*i
            b.box(CUT,0,y,top-.36,w,.8,.72)
            b.box(PEARL,0,y+.392,top-.032,w,.041,.048)
            b.box(STEEL,0,y,top+.323,w-.29,.131,.086)
            for side in [-1,1]:
                x = side*(w*.5-.41)
                b.box(STEEL,x,y,top+.15,.061,.132,.30)
                b.box(STEEL,x,y,top+.014,.114,.221,.028)
        for i in range(3):
            b.box(VENT,0,60.013,-2.974+i*.038,w*.42,.026,.024)
        place(b,'RakedBank'+str(count),STAND,[(x,0,0) for x in centers])
        # Group chairs by row rather than emitting an object per seat.
        for shade in (BLUE, SKY, AQUA):
            spots = []
            for x in centers:
                series = (BLUE, SKY) if abs(x-138)<16 else (AQUA, SKY)
                for i in range(10):
                    if shade == series[i in (2,3,7)]:
                        spots.append((x,52.4+i*.8,-.15-.3*i))
            if not spots:
                continue
            b = f.Batch()
            for j in range(count):
                chair(b,(j-(count-1)*.5)*.472,shade)
            place(b,'Row'+str(count)+shade,SEATS,spots)


def pavilion():
    # Six open concourses between seven glazed press and service rooms.
    b = f.Batch()
    b.box(PEARL,138,46.5,3.47,32.62,9.30,.24)
    for x in AISLES[6:12]:
        for y in [43.8,46.5,49.2]:
            b.box(LAMP,x,y,3.325,.92,.13,.05)
        for side in [-1,1]:
            b.box(PEARL,x+side*.991,46.5,1.68,.182,9.04,3.36)
            b.box(VENT,x+side*.993,46.5,1.32,.197,1.36,2.64)
        for s in (-1,1):
            y = 46.5+s*4.5
            b.box(CUT,x,y,3.03,1.8,.19,.64)
            b.box(NAVY,x,y+s*.108,3.035,1.74,.052,.54)
            numbers(b,AISLES.index(x)+1,x,y+s*.143,3.035,s,.385)
            for side in [-1,1]:
                b.box(STEEL,x+side*1.025,y+s*.169,2.03,.176,.139,.45)
                b.box(LAMP,x+side*1.025,y+s*.247,2.03,.132,.035,.38)
    for i in range(7):
        x=121.8+5.4*i
        # Set brickwork behind the door liners to avoid coplanar stripes.
        a,bx=max(x-1.77,121.8),min(x+1.77,154.2)
        c=(a+bx)*.5
        w=bx-a
        b.box(BRICK,c,46.5,1.675,w,9,3.35)
        for s in (-1,1):
            fy=46.5+s*4.5
            b.box(CUT,c,fy,.173,w,.24,.346)
            b.box(PEARL,x if 0<i<6 else x+(.165 if not i else -.165),fy,1.68,.33,.38,3.36)
            for z in (.79,2.56):
                b.box(PEARL,c,fy+s*.083,z,w,.16,.10)
            for dx in (-1,1):
                if (not i and dx<0) or (i==6 and dx>0):
                    continue
                mid=x+dx*.923
                for off in [-.351,.351]:
                    # Local UVs for the procedural interior shader.
                    x0,x1=mid+off-.35,mid+off+.35
                    p=[(x0,fy+s*.05,.84),(x1,fy+s*.05,.84),(x1,fy+s*.05,2.51),(x0,fy+s*.05,2.51)]
                    b.panel(GLASS,p if s<0 else (p[1],p[0],p[3],p[2]),uv=[(0,0),(1,0),(1,1),(0,1)],color=.58+.28*off)
                for off in [-.703,0,.703]:
                    b.box(STEEL,mid+off,fy+s*.085,1.68,.04,.067,1.72)
                b.box(STEEL,mid,fy+s*.085,2.175,1.45,.067,.044)
    for x,s in ((121.8,-1),(154.2,1)):
        for y in (44.5,48.5):
            b.box(VENT,x+s*.03,y,1.71,.08,3,1.63)
            for j in range(9):
                b.box(STEEL,x+s*.089,y,1.05+j*.166,.071,2.95,.054)
    b.finish('STAND_Club',STAND)


def nameplate(b, y, side):
    """Custom strokes for 一期运动场. Keep the same lettering in offline renders."""
    glyphs = [
        ['05 95'],
        ['10 17','40 47','01 51','13 43','15 45','07 57','18 09','38 49',
         '59 64 60 90 99 89','63 93','66 96'],
        ['00 11','03 13 17 08','17 39 99','40 80','24 94','54 37 87 76'],
        ['10 40','02 42','22 06 46 35','70 58 49','53 93 88 78'],
        ['03 33','10 18','09 37','40 90 44 94 89 79','64 47 36','84 68 59'],
    ]
    b.box(STEEL,138,y,4.12,4.63,.12,.953)
    b.box(NAVY,138,y+.076*side,4.12,4.54,.056,.86)
    for i,glyph in enumerate(glyphs):
        for stroke in glyph:
            pts = [(138-side*((i-2)*.80+.069*(int(u)-4.5)),y+.124*side,4.12-.069*(int(v)-4.5))
                   for u,v in stroke.split()]
            for a,c in zip(pts,pts[1:]):
                b.bar(WHITE,a,c,.039,.039)


def canopy():
    """Cantilevered steel Warren trusses, seams, purlins and recessed light bars."""
    b = f.Batch()
    def h(y):
        return 5.73+.078*(y-41)
    for y in (42.1,50.9):
        b.box(PEARL,0,y,4.44,.391,.42,1.71)
        b.box(RAIL,0,y,3.82,.47,.49,.18)
        b.box(STEEL,0,y,5.21,.51,.54,.19)
    b.bar(RAIL,(0,50.9,3.85),(0,56,h(56)-1.03),.176,.17)
    b.bar(RAIL,(0,42.1,3.88),(0,46,h(46)-1.03),.13,.14)
    for side in (-1,1):
        x=.175*side
        b.bar(WHITE,(x,41,h(41)),(x,60,h(60)),.104,.11)
        b.bar(WHITE,(x,41,h(41)-1),(x,60,h(60)-1),.098,.095)
        for j in range(20):
            y=41+j*.95
            b.bar(WHITE,(x,y,h(y)-(j%2)),(x,y+.95,h(y+.95)-(1-j%2)),.069,.07)
        for y in (41,60):
            b.bar(WHITE,(x,y,h(y)),(x,y,h(y)-1),.095,.09)
    for j in range(11):
        y=41+1.9*j
        b.box(RAIL,0,y,h(y)-.96,.42,.074,.079)
    place(b,'SteelTruss',ROOF,[(121.8+5.4*i,0,0) for i in range(7)])
    b = f.Batch()
    pitch=atan(.078)
    b.box(WHITE,138,50.5,h(50.5)+.268,33.84,19.94,.172,(pitch,0,0))
    for i in range(48):
        b.box(WHITE,121.55+i*.70,50.5,h(50.5)+.37,.056,19.89,.06,(pitch,0,0))
    for i in range(11):
        y=41+i*1.9
        b.box(RAIL,138,y,h(y)+.117,33.71,.11,.124)
    for y in (40.6,60.4):
        b.box(WHITE,138,y,h(y)+.20,33.90,.124,.435)
        b.box(RAIL,138,y+(.47 if y<50 else -.47),h(y)-.98,32.67,.090,.098)
    for y in (45,53.4,58.0):
        for x in (124.5,135.3,140.7,151.5):
            b.box(STEEL,x,y,h(y)+.065,2.12,.46,.134)
            b.box(LAMP,x,y,h(y)-.012,2.00,.344,.035)
    # The central cantilever brace crosses the sign at the column line.
    # Suspend it from two purlins in front of the brace, clear of the lights.
    for x in (136.34,139.66):
        b.bar(STEEL,(x,52.4,h(52.4)+.04),(x,54.3,h(54.3)+.04),.095,.095)
        b.bar(STEEL,(x,53.4,h(53.4)+.04),(x,53.4,4.54),.061,.061)
    for y,s in ((41.85,-1),(53.4,1)):
        nameplate(b,y,s)
    b.finish('STAND_Wing',ROOF)


def ramps():
    # Four 15% approach ramps, ending at closed shutters. No underground map.
    b = f.Batch()
    length = hypot(17,2.55)
    slope = atan(.15)
    b.box('Driveway',0,43.5-.08*sin(slope),-1.275-.08*cos(slope),3.405,length,.16,(-slope,0,0))
    b.box('Driveway',0,34.5,-.09,3.80,1,.18)
    for dx in (-1.50,1.50):
        b.box(YELLOW,dx,34.5,.002,.08,1,.004)
    b.box(VENT,0,34.21,.002,2.81,.16,.004)
    for s in (-1,1):
        x = 1.8*s
        b.box(CUT,x,43.61,-1.254,.20,17.22,3.16)
        b.box(YELLOW,1.51*s,43.5,-1.272,.079,length,.010,(-atan(.15),0,0))
        b.box(RAIL,x,43.61,.34,.216,17.22,.056)
        b.box(RAIL,x,43.61,.82,.05,17.22,.06)
        for i in range(10):
            b.box(RAIL,x,35.08+i*1.89,.58,.05,.05,.53)
        for i in range(7):
            b.box(YELLOW,s*1.696,35.41+i*.59,.16,.012,.29,.184)
    b.box(PEARL,0,52.11,-1.10,3.40,.22,3.27)
    b.box(VENT,0,51.965,-1.247,3.36,.092,2.615)
    for i in range(16):
        b.box(STEEL,0,51.90,-2.49+.159*i,3.36,.046,.029)
    b.box(WHITE,0,50.11,.72,3.66,4.16,.162)
    for dx in [-1.772,1.772]:
        b.box(STEEL,dx,48.19,.499,.115,.13,.385)
        b.box(STEEL,dx,52.04,.499,.115,.13,.385)
    b.box(NAVY,0,48.09,.548,3.64,.155,.47)
    b.box(LAMP,0,49.41,.59,1.86,.16,.118)
    for i in range(6):
        b.box(YELLOW,0,36.8+i*2.0,-.15*(1.80+i*2.0)+.003,1.65,.095,.009,(-atan(.15),0,0))
    place(b,'Garage',PARK,[(x,0,0) for x in RAMPS])
    b = f.Batch()
    # The transverse forecourt meets the four drains at y=34. Keep the
    # pedestrian apron between the ramp walls clear of the lower deck.
    b.box('Driveway',138,30,-.09,116,8,.18)
    b.box(CUT,138,38,-.09,97.2,8,.18)
    for end in (81.6,89.25,186.75,194.4):
        b.box(YELLOW,end,33,.003,.09,2,.006)
    for j in range(28):
        b.box(WHITE,84+4*j,29.6,.003,2,.12,.006)
    for j in range(18):
        b.box(WHITE,92.1+5.4*j,34.44,.003,2.8,.16,.006)
    for i,x in enumerate(RAMPS):
        numbers(b,i+1,x+.34,47.998,.551,-1,.36)
        b.box(WHITE,x-.34,47.998,.55,.031,.012,.31)
        b.box(WHITE,x-.255,47.998,.699,.18,.012,.034)
        b.box(WHITE,x-.255,47.998,.546,.18,.012,.034)
        b.box(WHITE,x-.18,47.998,.626,.031,.012,.18)
        # Mark the three-metre threshold with an inward-facing chevron.
        for sign in (-1,1):
            b.bar(WHITE,(x+sign*.55,36,-.137),(x,36.58,-.224),.071,.012)
    b.finish('STAND_ParkingNos',PARK)


def terraces():
    """Other three sides. Clip the lower ends at the two vertical stand seams."""
    b = f.Batch()
    # Each row is a closed L-section. Inner riser to outer top in radial order.
    def segment(r,h,a,d):
        # a,d are two successive angular slices, each inner edge then outer.
        points = [(x,y,z) for z in (h-.41,h) for (x,y) in (a[0],a[1],d[1],d[0])]
        b.add(AQUA if r%3 else SKY,points,f.face6)
    for i in range(10):
        r=51+i*.9
        h=(i-9)*.3
        for x,s in ((95.805,-1),(180.195,1)):
            def pt(rad,t):
                alpha=asin(6.405/rad)
                angle=alpha+t*(pi-alpha)
                return (x+s*rad*sin(angle),112-rad*cos(angle))
            last = [pt(r,0),pt(r+.9,0)]
            for k in range(1,121):
                nxt = [pt(r,k/120),pt(r+.9,k/120)]
                if s>0:
                    segment(i,h,last,nxt)
                else:
                    segment(i,h,nxt,last)
                last = nxt
                if not k%15:
                    b.bar(PEARL,(*nxt[0],h+.002),(*nxt[1],h+.002),.032,.008)
        b.box(AQUA if i%3 else SKY,138,112+r+.45,h-.205,84.39,.9,.41)
        for x in (96,108,120,132,144,156,168,180):
            b.box(PEARL,x,112+r+.45,h+.002,.032,.89,.008)
    b.finish('STAND_Bowl',STAND)


def build():
    f.register({
        PEARL:'b8b9b8', BRICK:'994c39', CUT:'c7bea9', VENT:'414f56',
        LAMP:('fff3d0',.31), GLASS:('315063',.22,.35),
        WHITE:('f0f1ee',.61), RAIL:('aebbc6',.42,.38), STEEL:('596d7d',.53,.39),
        BLUE:('19529a',.44), SKY:('459fd1',.47), AQUA:('8abed4',.59),
        NAVY:'17354d', YELLOW:'f0b23d', 'Driveway':'696e73',
    })
    steps()
    seats()
    pavilion()
    canopy()
    ramps()
    terraces()
