"""Blender 5.1  •  alpine coffee house, glTF in metres with the storefront facing +Z.
Run Blender in background with --factory-startup --python art/shop.py.
"""
from collections import defaultdict
from math import cos, sin, pi
from pathlib import Path
from random import Random
import bpy
import numpy as np
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
root = Path(__file__).resolve().parent.parent
seed = Random(1212)
rand = seed.uniform
tau = 2*pi
batches = defaultdict(lambda: [[], [], [], []])


def linear(color):
    return tuple((int(color[k:k+2], 16)/255)**2.2 for k in (0, 2, 4))


def tint(color, level):
    rgb = linear(color) if isinstance(color, str) else color
    return tuple(min(1, c*level) for c in rgb)


def vertex(p):
    x, z, h = p
    return Vector((x, -z, h))


def geom(mat, color, points, faces, uv=None, light=None):
    v, f, c, t = batches[mat]
    offset = len(v)
    v.extend(points)
    f.extend(tuple(i+offset for i in face) for face in faces)
    rgb = linear(color) if isinstance(color, str) else color
    c.extend([(*tint(rgb, l), 1) for l in light] if light else [(*rgb,1)]*len(points))
    if uv:
        t.extend(uv)
    elif mat=='Hearth':
        t.extend([(.5,.65)]*len(points))


def beam(a, b, width, depth, color, mat='Larch', up=(0,0,1)):
    a, b = vertex(a), vertex(b)
    t = b-a
    length = t.length
    t.normalize()
    ref = Vector(up)
    if abs(t.dot(ref))>.99:
        ref = Vector((0,1,0))
    u = ref.cross(t).normalized()*(width*.5)
    w = t.cross(u).normalized()*(depth*.5)
    ring = [-u-w, u-w, u+w, -u+w]
    v = [p+q for p in (a,b) for q in ring]
    f = [(3,2,1,0), (4,5,6,7)] + [(k,(k+1)%4,4+(k+1)%4,k+4) for k in range(4)]
    ov = rand(0,1)
    ou = rand(0,1)
    uv = [(ou+side*length*.53,ov+d*.58) for side in (0,1) for d in (0,width,width+depth,depth)]
    if mat=='Hearth':
        axis=0 if max(p.x for p in v)-min(p.x for p in v)>.2 else 1
        lo,hi=min(p[axis] for p in v),max(p[axis] for p in v)
        bot,top=min(p.z for p in v),max(p.z for p in v)
        uv=[((p[axis]-lo)/(hi-lo),(p.z-bot)/(top-bot)) for p in v]
    geom(mat, color, v, f, uv)


def box(x,z,h,w,d,y,color,mat='Larch'):
    if w >= max(d,y):
        beam((x-w/2,z,h),(x+w/2,z,h),d,y,color,mat)
    elif d>y:
        beam((x,z-d/2,h),(x,z+d/2,h),w,y,color,mat)
    else:
        beam((x,z,h-y/2),(x,z,h+y/2),w,d,color,mat)


def pole(a,b,r1,r2,color,mat='Paint',n=8):
    a,b=vertex(a),vertex(b)
    t=(b-a).normalized()
    ref=Vector((0,0,1)) if abs(t.z)<.99 else Vector((0,1,0))
    u=ref.cross(t).normalized()
    w=t.cross(u)
    ring=[cos(i*tau/n)*u+sin(i*tau/n)*w for i in range(n)]
    v=[p+r*s for p,r in ((a,r1),(b,max(.0002,r2))) for s in ring]
    f=[tuple(reversed(range(n))),tuple(range(n,n*2))]
    f.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
    geom(mat,color,v,f)


def col(x,z,h,r,s,y,c,m='Paint',n=8):
    pole((x,z,h),(x,z,h+y),r,s,c,m,n)


def ball(x,z,h,r,c,m='Paint',n=7,flat=1):
    v=[Vector((x,-z,h-r*flat))]
    for q in (-.69,0,.69):
        for i in range(n):
            v.append(Vector((x+r*cos(q)*cos(i*tau/n),-z+r*cos(q)*sin(i*tau/n),h+r*sin(q)*flat)))
    v.append(Vector((x,-z,h+r*flat)))
    f=[]
    for i in range(n):
        j=(i+1)%n
        f.extend([(0,j+1,i+1),(i+1+2*n,j+1+2*n,3*n+1)])
        for o in (1,n+1):
            f.append((i+o,j+o,j+n+o,i+n+o))
    geom(m,c,v,f)


def star(x,z,h,r,m='Gilding',c='ffd184'):
    v=[vertex((x,z+.05,h))]
    for i in range(12):
        a=tau*i/12
        rad=r if i%2==0 else r*.4
        v.append(vertex((x+sin(a)*rad,z,h+cos(a)*rad)))
    geom(m,c,v,[(0,(i+1)%12+1,i+1) for i in range(12)])


def label(text,x,z,h,size,width,face='Georgia Bold.ttf'):
    data=bpy.data.curves.new('Art lettering',type='FONT')
    path=Path('/System/Library/Fonts/Supplemental')/face
    if path.exists():
        data.font=bpy.data.fonts.load(str(path),check_existing=True)
    data.body=text
    data.align_x='CENTER'
    data.align_y='CENTER'
    data.size=size
    data.resolution_u=3
    data.space_character=1.14
    obj=bpy.data.objects.new('Lettering',data)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.update()
    mesh=obj.to_mesh()
    scale=width/obj.dimensions.x
    points=[vertex((x+p.co.x*scale,z,h+p.co.y*scale)) for p in mesh.vertices]
    geom('Letterpress','ffe4a1',points,[tuple(p.vertices) for p in mesh.polygons])
    obj.to_mesh_clear()
    bpy.data.objects.remove(obj,do_unlink=True)
    bpy.data.curves.remove(data)

walnut='5d3021'
dark='351e1b'
honey='b36a39'
oak='88442b'
pine='154538'
red='b52a29'
snow='f5f8ff'
brass='e4a457'
stone='857778'
cream='fbd9a4'
steel='262432'

# Foundation, broad entrance steps and weathered masonry.
box(0,0,.19,7.24,5.04,.38,'483e40','Paint')
for y in range(2):
    for i in range(13):
        for face in (-1,1):
            box((i-6)*.56,face*2.53,.104+.19*y,.55,.14,.177,tint(stone,rand(.66,1.13)),'Paint')
for s in (-1,1):
    for i in range(10):
        box(s*3.61,(i-4.5)*.51,.19,.14,.5,.34,tint(stone,rand(.7,1.2)),'Paint')
for i in range(3):
    z=3.23-i*.31
    box(0,z,.05+i*.095,2.35-i*.10,.33,.1,walnut)
    box(0,z,.109+i*.095,2.42-i*.1,.345,.032,honey)
    box(0,z+.175,.091+i*.095,2.4-i*.1,.015,.023,brass,'Gilding')
box(0,0,.335,7.26,5.22,.12,honey)
box(0,0,2.79,7.3,5.24,.2,dark)
box(0,-2.47,1.6,7.2,.15,2.36,walnut)

# The shop interior is actual open geometry, with a softly glowing back wall.
box(0,-1.7,1.6,7.02,.08,2.27,'e2924a','Hearth')
for i in range(17):
    box((i-8)*.427,-1.60,1.61,.028,.07,2.25,'8c4928','Paint')
for i in range(4):
    box(0,-1.4,.55+i*.45,6.95,.5,.078,'88462c','Paint')
    box(0,-1.16,.59+i*.45,6.95,.03,.016,brass,'Gilding')
for i in range(75):
    x=rand(-3.33,3.33)
    h=rand(.16,.3)
    y=1.045+seed.randrange(3)*.45
    c=seed.choice([pine,red,'f4b97c','682d20',steel])
    col(x,-1.38,y,.07,.07,h,c,'Paint',6)
    col(x,-1.38,y+h,.074,.045,.04,brass,'Gilding',6)
box(0,-.24,.77,6.81,.6,.84,oak)
box(0,-.24,1.21,6.99,.8,.09,cream,'Paint')
for i in range(16):
    box((i-7.5)*.42,.073,.77,.38,.04,.72,tint(honey,rand(.6,1.15)))
# Countertop espresso machine, cup warmers, copper kettle and lidded jars.
for x in (-2.69,2.69):
    box(x,-.31,1.47,.772,.41,.398,red,'Paint')
    box(x,-.082,1.406,.656,.058,.264,steel,'Paint')
    box(x,-.313,1.689,.812,.47,.046,brass,'Gilding')
    box(x,-.093,1.312,.693,.302,.043,brass,'Gilding')
    for j in range(3):
        xx=x+(j-1)*.21
        col(xx,-.29,1.712,.088,.072,.128,cream,'Paint')
        col(xx,-.003,1.336,.059,.066,.098,cream,'Paint')
        col(xx,-.011,1.485,.032,.046,.084,brass,'Gilding')
    for s in (-1,1):
        pole((x+s*.22,-.099,1.614),(x+s*.22,-.044,1.614),.04,.036,cream,'Paint')
for i in range(7):
    x=(i-3)*.315
    h=rand(.19,.35)
    col(x,-.117,1.25,.125,.128,h,seed.choice([honey,red,walnut,pine]),'Paint')
    col(x,-.117,1.26+h,.131,.131,.041,brass,'Gilding')
    col(x,-.117,1.304+h,.056,.061,.043,oak,'Paint')
    box(x,.016,1.38,.106,.012,.095,cream,'Paint')

for x in (-2.4,0,2.4):
    col(x,0,2.02,.014,.014,.68,dark)
    col(x,0,1.89,.28,.095,.17,red)
    ball(x,0,1.86,.092,'fff0ba','Bulbs')
for x in (-2.08,2.08):
    z=1.45
    col(x,z,.35,.26,.038,.1,steel)
    col(x,z,.45,.045,.045,.56,brass,'Gilding')
    col(x,z,1.01,.53,.53,.075,honey,'Paint',18)
    for u in (-1,1):
        xx=x+u*.73
        for q in (-1,1):
            for j in (-1,1):
                col(xx+.155*q,z+.15*j,.37,.028,.022,.33,walnut)
        box(xx,z,.73,.42,.42,.085,red,'Paint')
        for q in (-1,1):
            col(xx+u*.18,z+q*.17,.7,.03,.03,.59,walnut)
        box(xx+u*.18,z,1.2,.055,.41,.17,oak)
        col(x+u*.22,z,1.09,.065,.076,.12,cream,'Paint')
    col(x,z,1.09,.045,.045,.16,red)
    ball(x,z,1.29,.03,'ffba52','Bulbs',5,1.6)
    # warm curtain valances
    for side in (-1,1):
        for j in range(3):
            box(x+side*(1.03+j*.087),2.32,1.55,.095,.07,2.25,tint(red,.65+.14*j),'Paint')

# Ground floor glazed shop front. Open transoms keep the displays legible at night.
for x in (-3.48,-.88,.88,3.48):
    box(x,2.49,1.56,.25,.28,2.48,walnut)
    for y,w in ((.48,.34),(.63,.29),(2.43,.29),(2.61,.4)):
        box(x,2.505,y,w,.34,.10,honey)
    box(x,2.642,1.56,.045,.02,1.58,honey)
    for y in (.75,2.36):
        star(x,2.66,y,.079)
for x in (-2.16,2.16):
    box(x,2.47,.591,2.44,.16,.48,oak)
    for i in range(8):
        box(x+(i-3.5)*.296,2.565,.595,.279,.055,.38,tint(honey,rand(.61,1.0)))
    for y in (.82,2.14,2.61):
        box(x,2.51,y,2.46,.14,.079,walnut)
        box(x,2.589,y+.031,2.4,.023,.018,brass,'Gilding')
    for i in range(1,6):
        xx=x+(i-3)*.4
        box(xx,2.508,2.37,.036,.11,.45,walnut)
    for xx in (x-.40,x+.40):
        box(xx,2.51,1.48,.049,.12,1.32,walnut)
    box(x,2.57,.81,2.49,.32,.083,honey)
    box(x,2.66,.866,2.45,.2,.048,snow,'Snow')
    for xx in (x-.8,x,x+.8):
        star(xx,2.59,2.26,.11,'Letterpress')
    # Three successive pendant lights in the window
    for i in range(3):
        xx=x+(i-1)*.8
        y=1.90-.11*(i==1)
        col(xx,2.02,y,.009,.009,2.77-y,brass,'Gilding',5)
        col(xx,2.02,y-.09,.132,.035,.106,brass,'Gilding')
        ball(xx,2.02,y-.115,.065,'ffda86','Bulbs')
    for xx in (x-.76,x+.76):
        col(xx,2.21,.85,.12,.12,.039,'d79a59','Paint')
        for j in range(3):
            ball(xx+.06*(j-1),2.21,.93,.062,'efaa51','Paint',6,.69)
    # Cabinet cornice and striped canvas sun blinds
    for i in range(13):
        xx=x+(i-6)*.19
        cloth=red if i%2==0 else 'ffe1af'
        beam((xx,2.535,2.737),(xx,3,2.442),.19,.046,cloth,'Paint')
        box(xx,3,2.404,.19,.04,.087,cloth,'Paint')
        ball(xx,3,2.36,.094,cloth,'Paint',6,.7)
    beam((x-1.265,3,2.44),(x+1.265,3,2.44),.075,.069,snow,'Snow')
# Framed pine green double doors with transom, glazed panels and kick plates
for side in (-1,1):
    x=side*.36
    box(x,2.485,1.47,.72,.135,2.24,pine)
    box(x,2.559,1.67,.57,.03,1.125,'ecab62','Hearth')
    for s in (-1,1):
        box(x+s*.297,2.59,1.68,.037,.04,1.19,honey)
        box(x+s*.28,2.569,.75,.022,.031,.49,brass,'Gilding')
    for y in (.51,1.0,1.08,2.27):
        box(x,2.576,y,.584,.035,.026,brass,'Gilding')
    for y in (1.43,1.83):
        box(x,2.583,y,.57,.043,.034,walnut)
    box(x,2.59,1.68,.033,.04,1.19,walnut)
    box(x,2.569,.44,.68,.04,.088,brass,'Gilding')
    box(side*.093,2.645,1.19,.037,.039,.32,brass,'Gilding')
    star(x,2.615,.761,.158)
box(0,2.58,2.42,1.47,.05,.23,red)
label('BIENVENUE',0,2.618,2.428,.2,1.04)

# Facade structural beams and warm lighting
for side in (-1,1):
    x=side*3.49
    for z in (-2.46,-.87,.76,2.45):
        box(x,z,1.53,.22,.21,2.38,walnut)
    for z in (-1.66,-.05,1.54):
        xx=side*3.59
        box(xx,z,1.5,.09,1.52,2.31,oak)
        box(xx+side*.061,z,1.66,.03,1.20,1.58,'eba258','Hearth')
        for i in (-1,0,1):
            box(xx+side*.08,z+i*.6,1.66,.072,.045,1.64,dark)
        for y in (.86,1.44,2.04,2.49):
            box(xx+side*.08,z,y,.079,1.28,.056,dark)
        box(xx+side*.105,z,.825,.27,1.46,.089,honey)
        box(xx+side*.14,z,.90,.235,1.47,.07,snow,'Snow')
    for y in (2.76,3.06,4.38):
        box(side*3.6,0,y,.185,5.21,.17,walnut)
    box(side*3.53,0,3.7,.10,4.95,1.38,'dbc3a2','Paint')
    for z in (-2.42,0,2.42):
        box(side*3.59,z,3.72,.21,.18,1.43,oak)
    for z in (-1.18,1.18):
        box(side*3.59,z,3.73,.05,1.12,.95,'e69d51','Hearth')
        for j in (-1,0,1):
            box(side*3.635,z+.57*j,3.73,.10,.055,.98,dark)
            box(side*3.635,z,3.73+.48*j,.10,1.15,.048,dark)
        for j in (-1,1):
            box(side*3.607,z+.785*j,3.73,.1,.36,1.025,pine)
            for y in (3.4,4.05):
                box(side*3.672,z+.785*j,y,.047,.36,.05,'476950','Paint')
        box(side*3.67,z,3.188,.24,1.415,.076,snow,'Snow')
    # shingles on front and rear walls
    for j in range(23):
        y=2.93+.165*j
        width=min(7.22,(6.785-y)*3.13+.14)
        box(0,side*2.429,y,width,.134,.161,tint(honey,rand(.70,1.03)))
    for y,w in ((2.75,7.66),(3.059,7.57),(4.528,7.42),(5.48,4.14)):
        box(0,2.55*side,y,w,.18,.157,walnut)
        box(0,2.65*side,y+.05,w,.05,.034,honey)
    for xx in (-3.48,-1.28,1.28,3.48):
        box(xx,2.524*side,3.78,.166,.185,1.43,walnut)
    for xx in (-1.28,0,1.28):
        y2=6.7-abs(xx)*.63
        box(xx,2.527*side,(4.5+y2)/2,.153,.203,y2-4.5,walnut)
    for sx in (-1,1):
        beam((0,2.54*side,4.58),(1.35*sx,2.54*side,5.5),.145,.122,walnut)
        beam((2.63*sx,2.54*side,4.59),(.1*sx,2.54*side,6.36),.143,.12,walnut)
        beam((0,2.54*side,6.63),(3.78*sx,2.54*side,4.25),.15,.2,walnut)
    for x in (-2.336,0,2.336):
        box(x,2.527*side,3.798,1.08,.123,1.2,dark)
        box(x,2.598*side,3.798,.946,.064,1.055,'eda657','Hearth')
        for j in (-1,0,1):
            box(x+.47*j,2.635*side,3.8,.054,.058,1.10,walnut)
            box(x,2.635*side,3.8+.523*j,.95,.06,.056,walnut)
        for j in (-1,1):
            xx=x+j*.767
            box(xx,2.556*side,3.8,.387,.094,1.172,pine)
            for i in range(8):
                box(xx,2.616*side,3.355+.126*i,.31,.04,.085,'315f4d','Paint')
            for y in (3.357,4.244):
                box(xx,2.64*side,y,.39,.059,.072,brass,'Gilding')
        box(x,2.655*side,3.2,1.244,.337,.094,walnut)
        box(x,2.706*side,3.259,1.217,.251,.065,snow,'Snow')
        if side>0:
            star(x,2.691,4.054,.112,'Letterpress')
            box(x,2.692,4.219,.009,.009,.197,brass,'Gilding')
    # rose window
    for z,r,c,m in [(2.67,.53,dark,'Paint'),(2.711,.466,brass,'Gilding'),(2.725,.427,'f8b653','Hearth')]:
        pole((0,2.57*side,5.134),(0,z*side,5.134),r,r,c,m,20)
    for j in range(8):
        a=j*tau/8
        beam((0,2.744*side,5.134),(.447*cos(a),2.744*side,5.134+.447*sin(a)),.048,.041,walnut)
star(0,2.793,5.134,.323,'Letterpress')

# Cantilevered upper balcony with diamond piercings and a claret enamel sign.
box(0,2.799,3.14,6.1,.813,.147,walnut)
for x in (-2.89,-1.12,1.12,2.89):
    beam((x,2.56,2.693),(x,3.13,3.09),.142,.141,honey)
for k in range(25):
    x=(k-12)*.24
    box(x,3.113,3.49,.062,.099,.57,walnut)
    for s in (-1,1):
        beam((x,3.118,3.68),(x+s*.105,3.118,3.494),.069,.068,oak)
        beam((x,3.118,3.31),(x+s*.105,3.118,3.494),.069,.068,oak)
for y in (3.24,3.71):
    box(0,3.12,y,6.13,.146,.083,honey)
box(0,3.12,3.78,6.096,.168,.077,snow,'Snow')
for side in (-1,1):
    box(side*2.96,2.83,3.71,.124,.63,.089,walnut)
    box(side*2.96,2.83,3.78,.143,.61,.066,snow,'Snow')
    for z in (2.59,2.847,3.098):
        box(side*2.96,z,3.5,.14,.14,.68,walnut)
        ball(side*2.96,z,3.88,.104,snow,'Snow',7,.77)
box(0,3.07,2.919,4.019,.111,.59,walnut)
box(0,3.139,2.919,3.945,.057,.534,brass,'Gilding')
box(0,3.176,2.919,3.89,.035,.494,'791527','Paint')
box(0,3.121,3.238,4.084,.206,.073,snow,'Snow')
for x in (-1.75,1.75):
    star(x,3.202,2.916,.132,'Letterpress')
label('CAFÉ  NOËL',0,3.209,2.933,.46,2.973)
for x in (-3.485,-.862,.862,3.485):
    z=2.866
    box(x,2.706,2.223,.047,.387,.054,steel,'Paint')
    col(x,z,2.055,.014,.014,.177,steel)
    col(x,z,1.956,.157,.043,.111,steel,'Paint',4)
    col(x,z,1.716,.096,.129,.236,'ffbd51','Bulbs',4)
    col(x,z,1.666,.061,.132,.056,brass,'Gilding',4)
    for k in range(4):
        a=k*tau/4
        pole((x+.1*cos(a),z+.1*sin(a),1.714),(x+.137*cos(a),z+.137*sin(a),1.967),.012,.012,steel,'Paint',4)
# Snow blanket over broad eaves. Slightly irregular overhangs, snow lobes, gold trim.
for s in (-1,1):
    end=4.066*s
    beam((0,0,6.79),(end,0,4.185),6.15,.16,walnut)
    for z in (3.093,-3.093):
        beam((0,z,6.79),(end,z,4.185),.181,.26,oak)
        beam((0,z*1.033,6.719),(end,z*1.033,4.116),.047,.048,honey)
    for k in range(7):
        x=(k+.24)*.585*s
        y=6.603-abs(x)*.641
        box(x,0,y,.142,6.33,.17,dark)
        box(x,3.178,y,.118,.048,.142,honey)
    for k in range(47):
        t=k/46
        x=end*t
        h=6.605-2.605*t
        ball(x,3.235,h,.038,'ffd079' if k%4 else 'ff7040','Bulbs',5)
        if k%3==1:
            col(x,3.16,h-rand(.16,.283),.003,.039,.275,'cfe5ff','Snow',5)
    for k in range(28):
        z=(k-13.5)*.222
        ball(end,z,4.084,.044,'ffd490','Bulbs',5)
    verts=[]
    faces=[]
    nw,nd=17,27
    for i in range(nw):
        t=i/(nw-1)
        for j in range(nd):
            v=j/(nd-1)
            x=(4.13+rand(-.046,.046)*(t**3))*t*s
            z=(3.23+rand(-.052,.052))*2*(v-.5)
            y=7.068-abs(x)*.642+rand(-.026,.026)*t
            if i==nw-1 or j in (0,nd-1):
                y-=.083
            verts.append(vertex((x,z,y)))
            if i*j:
                p=i*nd+j
                face=(p,p-nd,p-nd-1,p-1)
                faces.append(face[::-1] if s>0 else face)
    for edge in ([i*nd for i in range(nw)],[(nw-1)*nd+i for i in range(nd)],[i*nd+nd-1 for i in reversed(range(nw))]):
        start=len(verts)
        for i,idx in enumerate(edge):
            verts.append(verts[idx]+Vector((0,0,-.204+rand(-.057,.014))))
            if i:
                face=(edge[i-1],start+i-1,start+i,idx)
                faces.append(face[::-1] if s>0 else face)
    geom('Snow',snow,verts,faces)
    for i in range(16):
        x=s*(i+.5)*.253
        ball(x,3.171,6.902-abs(x)*.642,.187,snow,'Snow',6,rand(.6,1.01))
        ball(s*4.012,(i-7.5)*.401,4.36,.233,snow,'Snow',6,rand(.55,.89))
# Stone chimney and flue
box(2.28,-1.545,5.873,.702,.665,2.007,'5d4340','Paint')
for k in range(10):
    for i in range(2):
        box(2.28+(i-.5)*.356,-1.545,5.533+k*.148,.34,.706,.135,tint('995441',rand(.62,1.25)),'Paint')
box(2.28,-1.545,6.966,.89,.85,.14,stone,'Paint')
box(2.28,-1.545,7.068,.936,.891,.125,snow,'Snow')
col(2.28,-1.545,7.131,.194,.194,.024,'352524')
# Swags of evergreen, clusters of copper and cranberry baubles
for i in range(67):
    t=i/66
    x=(t-.5)*5.86
    y=3.677-.302*abs(sin(t*3*pi))
    ball(x,3.22,y,.106,tint(pine,rand(.55,1.1)),'Paint',5)
    for j in (-1,1):
        pole((x,3.214,y),(x+rand(.054,.143),3.342,y+j*rand(.034,.123)),.062,.004,tint('23533c',rand(.7,1.25)),'Paint',4)
    if i%3==0:
        ball(x,3.367,y-.062,.061,red if i%2 else brass,'Gilding')
    else:
        ball(x,3.349,y,.031,'ffd16f','Bulbs',5)
for x in (-2.927,-.972,.972,2.927):
    for s in (-1,1):
        pole((x+s*.15,3.394,3.739),(x,3.381,3.663),.121,.042,red,'Paint',6)
        beam((x,3.361,3.662),(x+s*.102,3.361,3.446),.038,.091,red,'Paint')
    ball(x,3.429,3.668,.068,'e2412a','Paint')
# Small snow-dusted potted firs at the ends of the porch
for s in (-1,1):
    x=s*3.396
    z=2.984
    col(x,z,.015,.215,.306,.418,oak,'Paint',12)
    for y,r in ((.056,.24),(.345,.315)):
        col(x,z,y,r,r,.043,brass,'Gilding',12)
    for j in range(5):
        y=.465+j*.237
        r=.439-.061*j
        col(x,z,y,r,.014,.541,pine,'Paint',10)
        col(x,z,y+.119,r*.82,.008,.444,snow,'Snow',10)
        for k in range(6):
            a=tau*k/6+j*2.35
            ball(x+.96*r*cos(a),z+.96*r*sin(a),y+.043,.043,'ffd691','Bulbs',5)
    star(x,z+.08,1.995,.17,'Letterpress')

# Pack a seamless, anisotropic heartwood grain. Color variation and contact
# darkening live on the vertices to avoid an array of unique materials.
def grain():
    rng=np.random.default_rng(24)
    h,w=256,512
    y,x=np.mgrid[0:h,0:w]
    x=x*tau/w
    y=y*tau/h
    v=y+.024*np.sin(x+.6*np.sin(y*4))+.012*np.sin(3*x+np.sin(y*7))
    rings=.09*np.sin(v*24+.92*np.sin(12*v))+.057*np.sin(54*v+.9*np.sin(x))
    pores=np.repeat(rng.standard_normal((h,w//8)),8,axis=1)*.024
    base=np.clip(.862+rings+pores+rng.standard_normal((h,w))*.016,.52,1)
    tex=bpy.data.images.new('Larch growth rings',width=w,height=h,alpha=False)
    tex.pixels.foreach_set(np.stack([base,base,base,np.ones_like(base)],axis=2).astype(np.float32).ravel())
    tex.update()
    tex.pack()
    return tex

def window_light():
    # Painted lace curtains and warm indirect spill seen through the upper panes.
    rng=np.random.default_rng(51)
    h,w=256,256
    y,x=np.mgrid[0:h,0:w]
    t=(y+.5)/h
    u=np.abs((x+.5)/w-.5)*2
    center=np.exp(-((u/.52)**2+((t-.705)/.35)**2))
    falloff=(1-.45*u**2)*(.54+.40*t)
    glare=.32*np.exp(-((t-.76)/.08)**2-u*u*19)
    curtain=.95-.66*t**2-.10*np.exp(-t*12)
    shade=np.clip((u-curtain)*32,0,1)
    folds=.39+.14*np.sin(78*(u+curtain*.48))+.07*np.cos(23*u+9*t)
    lighting=falloff*(1+(folds-1)*shade)+.30*center+glare
    lighting += rng.standard_normal((h,w))*.019
    lighting*=np.clip(((1-u)*20),.54,1)*np.clip((1-t)*25,.55,1)
    diffuse=np.clip(lighting,0,1)
    rgba=np.stack([diffuse**.53,diffuse*.78,diffuse**1.7*.47,np.ones_like(t)],axis=2)
    tex=bpy.data.images.new('Curtain glow',width=w,height=h,alpha=False)
    tex.pixels.foreach_set(rgba.astype(np.float32).ravel())
    tex.update()
    tex.pack()
    return tex


for name, (verts, faces, colors, uv) in batches.items():
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    if name=='Snow':
        for polygon in mesh.polygons:
            polygon.use_smooth=True
        mesh.update()
    rgb=mesh.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='POINT')
    rgb.data.foreach_set('color',np.array(colors,dtype=np.float32).ravel())
    mat=bpy.data.materials.new(name)
    if not mat.node_tree:
        mat.use_nodes=True
    nodes=mat.node_tree.nodes
    link=mat.node_tree.links.new
    surface=nodes.get('Principled BSDF')
    surface.inputs['Roughness'].default_value=.32 if name=='Gilding' else .81
    surface.inputs['Metallic'].default_value=.56 if name=='Gilding' else .0
    pigment=nodes.new('ShaderNodeVertexColor')
    pigment.layer_name='Pigment'
    pigment.location=(-520,20)
    if name in ('Larch', 'Hearth'):
        layer=mesh.uv_layers.new(name='Grain')
        indices=np.empty(len(mesh.loops),dtype=np.int32)
        mesh.loops.foreach_get('vertex_index',indices)
        layer.data.foreach_set('uv',np.array(uv,dtype=np.float32)[indices].ravel())
        pattern=nodes.new('ShaderNodeTexImage')
        pattern.image=grain() if name=='Larch' else window_light()
        pattern.location=(-605,280)
        mix=nodes.new('ShaderNodeMixRGB')
        mix.blend_type='MULTIPLY'
        mix.inputs[0].default_value=1
        mix.location=(-233,194)
        link(pattern.outputs[0],mix.inputs[1])
        link(pigment.outputs[0],mix.inputs[2])
        link(mix.outputs[0],surface.inputs['Base Color'])
        if name=='Hearth':
            link(pattern.outputs[0],surface.inputs['Emission Color'])
            surface.inputs['Emission Strength'].default_value=1.4
    else:
        link(pigment.outputs[0],surface.inputs['Base Color'])
    glow={'Bulbs':((1,.489,.146,1),4.35),
          'Letterpress':((1,.569,.206,1),1.38)}.get(name)
    if glow:
        surface.inputs['Emission Color'].default_value=glow[0]
        surface.inputs['Emission Strength'].default_value=glow[1]
    mesh.materials.append(mat)
    bpy.context.collection.objects.link(bpy.data.objects.new(name,mesh))
    print(name,len(mesh.vertices),len(mesh.loop_triangles))

bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/shop.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(root/'public/cinema/chalet.glb'),export_format='GLB',
    export_animations=False,export_yup=True,export_vertex_color='ACTIVE',export_image_format='AUTO')
