"""Original four-stream sorting station. Front = -Y. Units in metres.

python3 tools/slot blender -b --factory-startup -t 3 --disable-autoexec --python-exit-code 1 -P art/source/props_sorting.py
Use -- render to reopen and photograph the saved asset.
"""
from pathlib import Path
from math import sin, cos, pi, radians
import sys
import bpy as B
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from fabricate import Batch, clean, register, ROOT

NAME = 'PropsSorting'
PAINT = ['Paper', 'Food', 'Battery', 'Residual']
CENTERS = [-.765, -.255, .255, .765]


def emblem(b, x, j):
    # White line art on enamel, clockwise from the label's left edge.
    def stroke(points, thick=.012):
        for (u,v),(s,t) in zip(points, points[1:]):
            b.tube('Ivory', (x+u,-.274,.46+v), (x+s,-.274,.46+t),
                   thick/2, n=6)
    if j == 0:
        for a in (0,2*pi/3,4*pi/3):
            def turn(u,v):
                return u*cos(a)-v*sin(a), u*sin(a)+v*cos(a)
            stroke([turn(*p) for p in [(-.07,-.011),(-.026,.067),(.002,.067),(.037,.007)]],.016)
            stroke([turn(*p) for p in [(.007,.012),(.037,.007),(.046,.036)]],.013)
    elif j == 1:
        stroke([(-.079,.011),(-.061,-.031),(-.025,-.057),(.025,-.057),(.061,-.031),(.079,.011),(-.079,.011)])
        stroke([(-.035,-.073),(.035,-.073)])
        stroke([(-.036,.026),(-.019,.062),(.012,.079),(.05,.076),(.035,.046),(.003,.027),(-.036,.026)])
    elif j == 2:
        stroke([(-.052,-.074),(-.052,.065),(.052,.065),(.052,-.074),(-.052,-.074)])
        stroke([(-.021,.082),(.021,.082)],.016)
        stroke([(.013,.044),(-.018,0),(.016,0),(-.013,-.048)])
    else:
        stroke([(-.056,.038),(-.043,-.069),(.043,-.069),(.056,.038)])
        stroke([(-.068,.046),(.068,.046)])
        stroke([(-.025,.05),(-.025,.07),(.025,.07),(.025,.05)])
        for u in [-.018,.018]:
            stroke([(u,.024),(u,-.049)],.008)


def model():
    clean()
    register(dict(Frame=('28444a',.43,.45), Edge=('9baeb0',.37,.64),
                  Liner='111d22', Ivory='fff9e3', Paper='1668a4', Food='21845b',
                  Battery='c33832', Residual='525966', Cedar='ab6947'))
    b=Batch()
    for x in [-.905,0,.905]:
        for y in [-.18,.18]:
            b.lathe('Liner',x,y,[(0,.045),(.016,.045),(.022,.034)],12)
            b.lathe('Edge',x,y,[(.022,.027),(.072,.027)],12)
    b.box('Frame',0,0,.094,2.075,.516,.064)
    b.box('Edge',0,0,.137,2.09,.53,.023)
    b.box('Frame',0,.242,.596,2.064,.032,.90)
    for side in [-1,1]:
        x=side*1.035
        b.box('Frame',x,0,.59,.03,.516,.90)
        for k in range(6):
            b.box('Cedar',x+side*.022,.08*(k-2.5),.578,.017,.069,.835)
        for y in (-.206,.206):
            b.box('Frame',x,y,1.127,.034,.043,.218)
    for j,(x,paint) in enumerate(zip(CENTERS,PAINT)):
        # Door, recessed chute with return lips and replaceable inner bin.
        b.box('Liner',x,.006,.493,.502,.432,.675)
        b.box('Frame',x,-.226,.439,.506,.049,.581)
        b.box(paint,x,-.258,.444,.479,.017,.548)
        for dx in [-.206,.206]:
            b.box('Ivory',x+dx,-.262,.444,.004,.012,.491)
        for z in [.199,.689]:
            b.box('Ivory',x,-.262,z,.416,.012,.004)
        emblem(b,x,j)
        for k in range(3):
            b.box('Liner',x,-.269,.234+.018*k,.129,.006,.008)
        b.tube('Edge',(x+.161,-.267,.622),(x+.161,-.28,.622),.016,n=10)
        b.box('Liner',x+.161,-.281,.622,.003,.004,.017)
        for z in [.281,.598]:
            b.lathe('Edge',x-.238,-.26,[(z,.009),(z+.059,.009)],8)
        for dx in [-.219,.219]:
            b.box('Frame',x+dx,0,.877,.07,.516,.291)
        b.box('Liner',x,.114,.893,.369,.19,.249)
        b.box('Liner',x,-.089,.813,.378,.31,.019,(radians(-13),0,0))
        b.box(paint,x,-.026,.778,.381,.447,.089)
        b.box('Edge',x,-.258,.796,.398,.035,.04)
        b.box(paint,x,-.008,1.001,.506,.512,.078)
        b.box('Ivory',x,-.267,1.006,.132,.009,.012)
        # Ventilated rear access panel and folded rain shield.
        b.box('Frame',x,.264,.578,.488,.019,.81)
        for k in range(5):
            b.box('Edge',x,.282,.77+.032*k,.321,.039,.01,(radians(-21),0,0))
        b.box(paint,x,.278,.32,.411,.012,.039)
    b.box('Frame',0,0,1.045,2.115,.552,.024)
    for x in [-.515,.515]:
        b.box('Frame',x,.206,1.126,.04,.04,.19)
    for y in [-.207,.207]:
        b.box('Frame',0,y,1.206-y*.078,2.121,.049,.052)
    b.box('Frame',0,0,1.252,2.231,.74,.052,(radians(-4.5),0,0))
    b.box('Edge',0,0,1.284,2.242,.755,.016,(radians(-4.5),0,0))
    b.box('Cedar',0,-.374,1.267,2.23,.016,.035)
    for x in [-1.04,-.52,0,.52,1.04]:
        b.box('Edge',x,0,1.301,.016,.751,.02,(radians(-4.5),0,0))
    ob=b.finish(NAME,'Street furniture',.003,1)
    assert abs(min(v[2] for v in b.v)) < 1e-7
    ob['license']='Project-original'
    B.context.scene.render.filepath='//../.work/'
    for screen in B.data.screens:
        for area in screen.areas:
            for space in area.spaces:
                if space.type == 'FILE_BROWSER' and space.params:
                    space.params.directory=b'//'
    target=ROOT/'art'/f'{NAME}.blend'
    if target.exists():
        import shutil,time
        (ROOT/'.work').mkdir(exist_ok=True)
        shutil.copy2(target, ROOT/'.work'/f'{NAME}-{time.time_ns()}.blend')
    B.ops.wm.save_as_mainfile(filepath=str(ROOT/'art'/f'{NAME}.blend'),compress=True)


def photos():
    B.ops.wm.open_mainfile(filepath=str(ROOT/'art'/f'{NAME}.blend'),load_ui=False,use_scripts=False)
    sc=B.context.scene
    ob=B.data.objects[NAME]
    ev=ob.evaluated_get(B.context.evaluated_depsgraph_get())
    mesh=ev.to_mesh()
    print('Triangles:',sum(len(p.vertices)-2 for p in mesh.polygons))
    assert abs(min(v.co.z for v in mesh.vertices)) < 1e-6
    ev.to_mesh_clear()
    register(dict(Paving='bbb6ab',Joint='7e807e'))
    b=Batch()
    b.box('Joint',0,0,-.07,60,60,.11)
    for k in range(-14,15):
        for j in range(-16,17):
            b.box('Paving',(k+.5*(j%2))*.75,j*.5,-.01,.746,.496,.02)
    b.finish('Studio','Review only')
    sc.world=B.data.worlds.new('Outdoor')
    sc.world.color=(.52,.61,.74)
    for pos,power,size,tint in [((-2,-3,4),420,3,(1,.89,.74)),((3,1.5,3),320,2,(.79,.91,1))]:
        B.ops.object.light_add(type='AREA',location=pos)
        o=B.context.object
        o.rotation_euler=(Vector((0,0,.45))-o.location).to_track_quat('-Z','Y').to_euler()
        o.data.energy=power
        o.data.size=size
        o.data.color=tint
    B.ops.object.camera_add()
    cam=sc.camera=B.context.object
    sc.render.engine='CYCLES'
    sc.cycles.samples=6
    sc.cycles.use_denoising=True
    sc.cycles.max_bounces=3
    sc.render.resolution_x,sc.render.resolution_y,sc.render.resolution_percentage=960,600,100
    sc.render.use_stamp_filename=sc.render.use_stamp_date=False
    sc.render.image_settings.file_format='PNG'
    sc.render.image_settings.color_mode='RGB'
    out=ROOT/'docs/previews/props-sorting'
    out.mkdir(exist_ok=True,parents=True)
    for tag,loc,target,lens in [('front',(0,-4.27,1.34),(0,0,.65),55),
                               ('detail',(-1.7,-1.6,.32),(-.705,-.17,.261),49),
                               ('oblique',(3.06,-3.08,1.94),(0,0,.66),53),
                               ('rear',(-1.17,4.25,1.673),(0,0,.672),55)]:
        if 'detail-only' in sys.argv and tag!='detail':
            continue
        cam.location=loc
        cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
        cam.data.lens=lens
        sc.render.filepath=str(out/f'blender-{tag}.png')
        B.ops.render.render(write_still=True)


if __name__=='__main__':
    if 'render' in sys.argv:
        photos()
    else:
        model()
