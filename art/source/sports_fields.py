"""Track, infield and west courts, in metres relative to the two site pads.

The university sports department photos (tyjxb.xmu.edu.cn/info/1051/1523.htm)
inform the red lanes, striped pitch, basket supports, lamp clusters and colours.
Individual court counts and event positions are estimates within the plan bounds.
"""
from math import cos, sin, pi, asin, acos, sqrt, ceil
from fabricate import Batch, register

# World X points north. Site bounds use -Y for west in the running game.
CX, CY, HALF = 138, 112, 42.195
RADIUS, WIDTH, DECK = 36.5, 1.22, -3
PAD = .035
COLS = (227.5, 249.5, 271.5, 293.5)
LIGHT_ROWS = (238.5, 282.5)
BASKET = (44, 78)
VOLLEY = (106,)
TENNIS = (172.5, 207.5)
BANKS = (
    ('COURT', 26, 120, (29, 61, 92, 117)),
    ('TENNIS', 155, 225, (158, 190, 222)),
)
PAINT, FRAME, WIRE = 'FieldChalk', 'FieldSteel', 'FieldWire'
TRACK, GRASS, BLUE = 'FieldRubber', 'FieldTurf', 'FieldBlue'
PALETTE = {
    TRACK: 'ad493b', GRASS: '579349', BLUE: '235dae',
    'FieldApron': '914638', 'FieldKerb': 'dfd9c8', 'FieldDeepTurf': '41753d',
    'CourtSage': '518674', 'FieldSand': 'e3c699', 'FieldRim': 'ee5925',
    PAINT: 'fff9e8', WIRE: '456467', FRAME: ('256362', .48, .25),
    'FieldAlloy': ('96a3aa', .37, .45), 'CampusLamp': ('e7eded', .25, .12),
}


def edges(x0, x1):
    """End posts at both jambs. A three metre opening on each side."""
    for fixed, lo, hi, horizontal in (
            (216, x0, x1, True), (305, x0, x1, True),
            (x0, 216, 305, False), (x1, 216, 305, False)):
        mid = (lo+hi)/2
        for a, b in ((lo, mid-1.5), (mid+1.5, hi)):
            yield (a, fixed, b, fixed) if horizontal else (fixed, a, fixed, b)


def walls():
    """Matching glTF bounds. The two soccer goal mouths remain accessible."""
    out = []

    def block(x, y, w, d, h):
        out.append([round(v, 4) for v in (x-w/2, x+w/2, -y-d/2, -y+d/2, h)])

    for sign in (-1, 1):
        x = CX+sign*52.5
        for dy in (-3.72, 3.72):
            block(x+sign, CY+dy, 2.12, .12, 2.56)
        block(x+2*sign, CY, .10, 7.44, 2.56)
    block(199, 133, 6.5, 5.8, .8)
    for x in (195.35, 202.65):
        block(x, 130.35, .18, .20, 5.2)
    for _, x0, x1, lamps in BANKS:
        for a, b, c, d in edges(x0, x1):
            block((a+c)/2, (b+d)/2, c-a+.12, d-b+.12, 3.68)
        for x in lamps:
            for y in LIGHT_ROWS:
                block(x, y, .52, .52, 10.9)
    for y in COLS:
        for x in BASKET:
            for s in (-1, 1):
                block(x+s*15.25, y, 1.5, 1.26, 3.95)
        for x in VOLLEY:
            block(x, y, .16, 11.15, 2.56)
        for x in TENNIS:
            block(x, y, .15, 12.95, 1.13)
    return out


def stripe(b, m, x, y, z, dx, dy):
    b.panel(m, [(x+u*dx/2, y+v*dy/2, z)
                for u,v in ((-1,-1),(1,-1),(1,1),(-1,1))])


def border(b, x, y, z, dx, dy, width):
    for s in (-1, 1):
        stripe(b, PAINT, x+s*dx/2, y, z, width, dy+width)
        stripe(b, PAINT, x, y+s*dy/2, z, dx-width, width)


def arc(b, m, x, y, z, r, width, start=0, length=2*pi, steps=48):
    pts = []
    faces = []
    for i in range(steps+1):
        t = start+length*i/steps
        pts.extend((x+cos(t)*u, y+sin(t)*u, z) for u in (r-width/2, r+width/2))
        if i:
            k = i*2
            faces.append((k-2, k-1, k+1, k))
    b.add(m, pts, faces)


def oval(b, mat, inner, outer, z):
    for s in (-1, 1):
        stripe(b, mat, CX, CY+s*(inner+outer)/2, z, HALF*2, outer-inner)
        arc(b, mat, CX+s*HALF, CY, z, (inner+outer)/2, outer-inner,
            -s*pi/2, pi, 112)


def lanes(b):
    # The first lane's measurement line is 30 cm outside the kerb, others 20 cm.
    oval(b, TRACK, RADIUS, RADIUS+8*WIDTH, DECK)
    oval(b, "FieldApron", RADIUS+8*WIDTH, 51, DECK)
    # The terrace and drain use different arc subdivisions. Tuck a narrow
    # return below each joint so quantized edges cannot show the sky.
    for side in (-1, 1):
        arc(b, "FieldApron", CX+side*HALF, CY, DECK-.008, 51, .06,
            -side*pi/2, pi, 112)
    oval(b, 'FieldKerb', RADIUS-.14, RADIUS, DECK+.008)
    for i in range(1, 9):
        oval(b, PAINT, RADIUS+i*WIDTH-.05, RADIUS+i*WIDTH, DECK+.008)
    finish = CX+HALF
    stripe(b, PAINT, finish, CY-RADIUS-4*WIDTH, DECK+.010, .08, 8*WIDTH)
    # Paint the 400 m stagger marks and upright lane numbers as geometry.
    segments = ('bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg')
    for i, digit in enumerate(segments):
        r = RADIUS+(i+.5)*WIDTH
        if i:
            line = RADIUS+i*WIDTH+.2
            theta = 2*pi*(1-(RADIUS+.3)/line)-pi/2
            v = [(finish+cos(t)*u, CY+sin(t)*u, DECK+.010)
                 for u,t in ((r-.61,theta),(r+.61,theta),
                             (r+.61,theta+.055/line),(r-.61,theta+.055/line))]
            b.panel(PAINT, v)
        for label, dx, dy, w, h in (
                ('a',0,.39,.44,.09),('b',.22,.2,.084,.36),
                ('c',.22,-.2,.084,.36),('d',0,-.39,.44,.09),
                ('e',-.22,-.2,.084,.36),('f',-.22,.2,.084,.36),
                ('g',0,0,.44,.09)):
            if label in digit:
                stripe(b, PAINT, finish-.9+dy, CY-r-dx, DECK+.010, h, w)


def goal(b, sign):
    x = CX+sign*52.5
    rear = x+sign*2
    z = DECK
    for s in (-1, 1):
        y = CY+s*3.72
        b.tube(PAINT,(x,y,z),(x,y,z+2.5),.06,n=10)
        b.bar(PAINT,(x,y,z+.025),(rear,y,z+.025),.05,.05)
        b.bar(PAINT,(rear,y,z),(rear,y,z+1.88),.04,.04)
        b.bar(PAINT,(rear,y,z+1.88),(x,y,z+2.5),.04,.04)
        for j in range(1, 8):
            p = x+sign*j/4
            b.bar(PAINT,(p,y,z),(p,y,z+2.5-.62*j/8),.013,.013)
    b.tube(PAINT,(x,CY-3.72,z+2.5),(x,CY+3.72,z+2.5),.06,n=10)
    for i in range(-15,16):
        y = CY+i*.24
        b.bar(PAINT,(rear,y,z),(rear,y,z+1.88),.012,.012)
        b.bar(PAINT,(rear,y,z+1.88),(x,y,z+2.5),.012,.012)
    for j in range(1,9):
        h = z+j*.235
        b.bar(PAINT,(rear,CY-3.72,h),(rear,CY+3.72,h),.012,.012)
        for s in (-1,1):
            y = CY+s*3.72
            b.bar(PAINT,(rear,y,h),(x,y,h),.012,.012)


def soccer(b):
    # Straight alternating turf cuts with identical seams on both end curves.
    # Tile the two ends against the pitch. A separate rubber layer beneath the
    # grass causes depth fighting in the elevated camera at shallow angles.
    for s in (-1, 1):
        centre = CX+s*HALF
        pts = []
        faces = []
        for i in range(113):
            t = -s*pi/2+i*pi/112
            # The inner loop follows the corners of a 106 x 68.8 m rectangle.
            if i < 12:
                x,y = 10.805*i/12, -34.4
            elif i > 100:
                x,y = 10.805*(112-i)/12, 34.4
            else:
                x,y = 10.805, (i-56)*34.4/44
            pts.extend(((centre+s*x,CY+s*y,DECK),
                        (centre+cos(t)*RADIUS,CY+sin(t)*RADIUS,DECK)))
            if i:
                k = i*2
                faces.append((k-2,k-1,k+1,k))
        b.add(TRACK,pts,faces)
        stripe(b,TRACK,CX,CY+s*35.45,DECK,2*HALF,2.1)
    for i in range(16):
        stripe(b, GRASS if i%2 else 'FieldDeepTurf', CX+(i-7.5)*6.625, CY,
               DECK, 6.625, 68.8)
    z = DECK+.011
    border(b,CX,CY,z,105,68,.11)
    stripe(b,PAINT,CX,CY,z,.11,68)
    arc(b,PAINT,CX,CY,z,9.15,.11,steps=80)
    for s in (-1,1):
        end = CX+s*52.5
        dot = end-s*11
        for dx,dy in ((16.5,40.32),(5.5,18.32)):
            stripe(b,PAINT,end-s*dx,CY,z,.11,dy)
            for side in (-1,1):
                stripe(b,PAINT,end-s*dx/2,CY+side*dy/2,z,dx,.11)
        half_angle = acos(5.5/9.15)
        arc(b,PAINT,dot,CY,z,9.15,.11,(pi if s>0 else 0)-half_angle,2*half_angle,32)
        for side in (-1,1):
            arc(b,PAINT,end,CY+side*34,z,1,.10,(pi if s>0 else 0)
                - (pi/2 if s*side<0 else 0),pi/2,10)
        goal(b,s)
    for x in (CX-41.5, CX, CX+41.5):
        b.lathe(PAINT,x,CY,[(DECK-.005,.14),(z+.001,.14)],12)


def events(b):
    # Long jump, throwing circle and pole vault. These sit off the 8 racing lanes.
    z = DECK+.01
    for s in (-1,1):
        stripe(b,PAINT,132,160.7+s*.61,z,46,.05)
    stripe(b,PAINT,153.5,160.7,z,.2,1.22)
    stripe(b,'FieldSand',159.5,160.7,z,9,2.95)
    border(b,159.5,160.7,z+.003,9.06,3.01,.06)
    b.lathe('FieldKerb',77,CY,[(DECK,1.0675),(DECK+.006,1.0675)],40)
    arc(b, PAINT,77,CY,z,1.0675,.06)
    arc(b,PAINT,77,CY,z+.004,1.14,.145,pi-.57,1.14,20)
    for s in (-1, 1):
        t = pi+s*.3047
        pts = [(77+cos(a)*r, CY+sin(a)*r, z)
               for r,a in ((1.2,t-.02),(16,t-.0016),(16,t+.0016),(1.2,t+.02))]
        b.panel(PAINT,pts)
        stripe(b,PAINT,199+s*.61,110,z,.05,40)
        b.tube('FieldAlloy',(199+3.65*s,130.35,DECK),(199+3.65*s,130.35,DECK+5.2),.055,n=8)
    b.box(BLUE,199,133,DECK+.36,6.5,5.8,.72)
    b.box('FieldRim',199,133,DECK+.75,6.52,5.82,.06)
    b.bar(PAINT,(195.35,130.35,DECK+4.2),(202.65,130.35,DECK+4.2),.042,.042)
    stripe(b,'FieldAlloy',199,129.55,z,.54,.94)


def basketball(b, x, y):
    # Two-tone surface with the key set in blue, as in the campus court photo.
    z = PAD+.009
    border(b,x,y,z,28,15,.056)
    stripe(b,PAINT,x,y,z,.055,15)
    arc(b,PAINT,x,y,z,1.8,.055)
    for s in (-1,1):
        end = x+s*14
        rim = end-s*1.575
        stripe(b,PAINT,end-s*5.8,y,z,.055,4.9)
        arc(b,PAINT,end-s*5.8,y,z,1.80,.055)
        ang = asin(6.60/6.75)
        arc(b,PAINT,rim,y,z,6.75,.055,(pi if s>0 else 0)-ang,ang*2,44)
        corner = 1.575+sqrt(6.75**2-6.6**2)
        for side in (-1,1):
            stripe(b,PAINT,end-s*2.90,y+side*2.45,z,5.8,.055)
            stripe(b,PAINT,end-s*corner/2,y+side*6.60,z,corner,.055)

        post = end+s*1.25
        back = end-s*1.2
        b.box(FRAME,post,y,PAD+.27,1.5,1.26,.54)
        b.box(BLUE,post-s*.37,y,PAD+1.02,.65,1,1.04)
        b.bar(FRAME,(post,y,PAD+.50),(post-s*.48,y,PAD+3.25),.23,.30)
        b.bar(FRAME,(post-s*.48,y,PAD+3.25),(back,y,PAD+3.25),.14,.14)
        for side in (-1,1):
            b.bar(FRAME,(post-s*.48,y,PAD+3.25),(back,y+side*.80,PAD+3.79),.056,.056)
        b.box('FieldKerb',back,y,PAD+3.425,.07,1.80,1.05)
        b.box(FRAME,back,y,PAD+2.91,.11,1.83,.09)
        for side in (-1,1):
            b.box(FRAME,back-s*.038,y+side*.295,PAD+3.275,.012,.042,.45)
            b.box(FRAME,back-s*.038,y,PAD+3.275+side*.204,.012,.59,.042)
        b.box('FieldRim',(back+rim)/2,y,PAD+3.03,.38,.104,.041)
        b.sweep('FieldRim',[(rim+.225*cos(j*pi/8),y+.225*sin(j*pi/8),PAD+3.05)
                           for j in range(16)],.014,n=5,closed=True)
        for j in range(8):
            t=j*pi/4
            b.bar(PAINT,(rim+.225*cos(t),y+.225*sin(t),PAD+3.05),
                  (rim+.13*cos(t+.35),y+.13*sin(t+.35),PAD+2.68),.014,.014)
        b.sweep(PAINT,[(rim+.13*cos(j*pi/4+.35),y+.13*sin(j*pi/4+.35),PAD+2.68)
                       for j in range(8)],.008,n=4,closed=True)


def net_court(b, x, y, tennis):
    z = PAD+.009
    if tennis:
        w, h, top, reach = 23.77, 10.97, 1.07, 6.4
        for side in (-1,1):
            stripe(b,PAINT,x,y+side*4.115,z,w,.05)
            stripe(b,PAINT,x+side*6.4,y,z,.05,8.23)
        stripe(b,PAINT,x,y,z,12.8,.05)
    else:
        w, h, top, reach = 18,9,2.43,5.5
        for side in (-1,1):
            stripe(b,PAINT,x+side*3,y,z,.055,h)
        stripe(b,PAINT,x,y,z,.05,h)
    border(b,x,y,z,w,h,.055)
    for s in (-1,1):
        b.tube(FRAME,(x,y+s*reach,PAD),(x,y+s*reach,PAD+top+.08),.057,n=8)
        if not tennis:
            b.tube(BLUE,(x,y+s*reach,PAD),(x,y+s*reach,PAD+1.47),.12,n=8)
    # Shallow parabolic cable sag with an individually modelled top tape.
    def height(u):
        return PAD+top-(1-u*u)*(.156 if tennis else .018)
    cloth = .82 if tennis else 1.
    for i in range(8):
        a, c = i/4-1, (i+1)/4-1
        for j in range(6):
            thick = .061 if j==0 else .012
            b.bar(PAINT if not j else WIRE,
                  (x,y+a*reach,height(a)-cloth*j/5),
                  (x,y+c*reach,height(c)-cloth*j/5),.014,thick)
    for i in range(-28,29):
        u = i/29
        b.box(WIRE,x,y+reach*u,height(u)-cloth/2,.012,.012,cloth)


def court_lights(b, x, y):
    b.box('FieldAlloy',x,y,PAD+.25,.52,.52,.5)
    b.tube('FieldAlloy',(x,y,PAD+.5),(x,y,PAD+10.4),.13,.065,n=10)
    b.box(FRAME,x,y,PAD+10.35,1.52,.14,.20)
    for side in (-1,1):
        for end in (-1,1):
            centre = x+side*.52
            b.box(FRAME,centre,y+end*.26,PAD+10.43,.47,.22,.61,(-end*.53,0,0))
            b.box('CampusLamp',centre,y+end*.368,PAD+10.37,.404,.055,.53,(-end*.53,0,0))


def fence(b, x0, x1):
    # Thin opaque crossed ribbons. No translucent full-height panels or alpha sorting.
    for a, v, c, w in edges(x0,x1):
        dx, dy = c-a, w-v
        count = ceil((dx+dy)/3.4)
        def point(t,h):
            return (a+dx*t,v+dy*t,PAD+h)
        for i in range(count+1):
            x,y,_ = point(i/count,0)
            if (x,y) in ((x0,216),(x1,216),(x0,305),(x1,305)) and dy:
                continue
            b.box(FRAME,x,y,PAD+1.825,.086,.086,3.65)
            b.box('FieldAlloy',x,y,PAD+.14,.12,.12,.28)
        for h in (.07,1.84,3.58):
            b.bar(FRAME,point(0,h),point(1,h),.052,.059)

        # A pair of opposing diagonals per diamond, clipped at jambs and rails.
        span = dx+dy
        for direction in (-1,1):
            for i in range(-5,ceil(span/.37)+5):
                origin = i*.37
                shift = direction*1.76
                lo,hi = sorted((-origin/shift,(span-origin)/shift))
                lo,hi = max(0,lo),min(1,hi)
                if hi-lo<.008:
                    continue
                pts = [point((origin+u*shift+offset)/span,.07+3.51*u)
                       for u,offset in ((lo,-.009),(lo,.009),(hi,.009),(hi,-.009))]
                b.panel(WIRE,pts)
                b.panel(WIRE,pts[::-1])


def floor(b, x0, x1, tennis):
    """Split the surface at every colour boundary, stepping around both keys."""
    # The foundation is closed on all sides with the playing surface as its lid.
    corners = [(x0,216),(x1,216),(x1,305),(x0,305)]
    for a,c in zip(corners,corners[1:]+corners[:1]):
        b.panel(BLUE,[(*a,PAD-.17),(*c,PAD-.17),(*c,PAD),(*a,PAD)])
    b.panel(BLUE,[(x,y,PAD-.17) for x,y in reversed(corners)])
    zones = []
    for y in COLS:
        if tennis:
            zones.extend((x,y,25.77,12.97,'CourtSage') for x in TENNIS)
        else:
            for x in BASKET:
                zones.append((x,y,30,17,'CourtSage'))
                for side in (-1,1):
                    zones.append((x+side*11.10,y,5.8,4.9,BLUE))
            for x in VOLLEY:
                zones.extend(((x,y,18,9,'FieldApron'),(x,y,6,9,'FieldRim')))
    xs = sorted({x0,x1} | {round(x+s*w/2,4) for x,y,w,h,m in zones for s in (-1,1)})
    ys = sorted({216,305} | {round(y+s*h/2,4) for x,y,w,h,m in zones for s in (-1,1)})
    for a,c in zip(xs,xs[1:]):
        for d,e in zip(ys,ys[1:]):
            u,v = (a+c)/2,(d+e)/2
            colour = next((m for x,y,w,h,m in reversed(zones)
                           if abs(x-u)<w/2 and abs(y-v)<h/2), BLUE)
            stripe(b,colour,u,v,PAD,c-a,e-d)


def build():
    register(PALETTE)
    b = Batch()
    lanes(b)
    soccer(b)
    events(b)
    b.finish('OVAL_TrackAndPitch', 'Field · track and pitch')
    for prefix, x0, x1, lamps in BANKS:
        b = Batch()
        floor(b,x0,x1,prefix=='TENNIS')
        for y in COLS:
            if prefix == 'COURT':
                for x in BASKET:
                    basketball(b,x,y)
                for x in VOLLEY:
                    net_court(b,x,y,False)
            else:
                for x in TENNIS:
                    net_court(b,x,y,True)
        for x in lamps:
            for y in LIGHT_ROWS:
                court_lights(b,x,y)
        b.finish(prefix+'_Surfaces', 'Field · courts')
        b = Batch()
        fence(b,x0,x1)
        b.finish(prefix+'_Perimeter', 'Field · courts')
