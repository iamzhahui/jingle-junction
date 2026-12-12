"""Shared colour and geometry tools. Metres, -Y forward, +Z up, sRGB pigments."""
from math import sin,cos,tau,pi
from mathutils import Vector,Euler
from collections import defaultdict

data=defaultdict(lambda:[[],[],[],[]])
part='spine'

def bind(name):
    global part
    part=name

def mesh(verts,faces,color,mat='cloth',smooth=True):
    v,f,c,s=data[(part,mat)]
    start=len(v)
    v.extend(tuple(p) for p in verts)
    if isinstance(color,(tuple,list)):
        if len(color)!=len(verts): raise ValueError((len(color),len(verts)))
        c.extend(color)
    else: c.extend([color]*len(verts))
    for face in faces:
        f.append(tuple(start+i for i in face))
        s.append(smooth)

def ball(center,radii,color,mat='cloth',seg=16,rings=10,rot=(0,0,0)):
    x,y,z=(radii,)*3 if isinstance(radii,(float,int)) else radii
    m=Euler(rot).to_matrix()
    origin=Vector(center)
    verts=[origin+m@Vector((0,0,-z))]
    faces=[]
    for i in range(1,rings):
        t=pi*i/rings
        for j in range(seg):
            a=tau*j/seg
            verts.append(origin+m@Vector((x*cos(a)*sin(t),y*sin(a)*sin(t),-z*cos(t))))
            p=(i-1)*seg+1
            u=p+j
            w=p+(j+1)%seg
            if i==1: faces.append((0,w,u))
            else: faces.append((u-seg,w-seg,w,u))
            if i==rings-1:faces.append((u,w,(rings-1)*seg+1))
    verts.append(origin+m@Vector((0,0,z)))
    mesh(verts,faces,color,mat)

def tube(points,radius,color,mat='cloth',sides=7):
    pts=[Vector(p) for p in points]
    if len(pts)<2:return
    if isinstance(radius,(int,float)): radius=[radius]*len(pts)
    v,f=[],[]
    a=Vector((1,0,0))
    for i,p in enumerate(pts):
        t=pts[min(len(pts)-1,i+1)]-pts[max(0,i-1)]
        if t.length<1e-8:t=Vector((0,0,1))
        t.normalize()
        a=t.orthogonal().normalized() if not i else (a-t*t.dot(a)).normalized()
        if a.length<.5:a=t.orthogonal().normalized()
        b=t.cross(a)
        for j in range(sides):
            angle=tau*j/sides
            v.append(p+(cos(angle)*a+sin(angle)*b)*max(1e-6,radius[i]))
            if i:
                m=i*sides+j
                n=i*sides+(j+1)%sides
                f.append((m-sides,n-sides,n,m))
    for j in range(1,sides-1):
        f.extend([(0,j+1,j),(len(v)-sides,len(v)-sides+j,len(v)-sides+j+1)])
    mesh(v,f,color,mat)

def realize():
    import bpy
    import numpy as np
    made=[]
    for (bone,mat),(v,f,c,s) in data.items():
        name=bone+'__'+mat
        geo=bpy.data.meshes.new(name)
        geo.from_pydata(v,[],f)
        geo.polygons.foreach_set('use_smooth',np.array(s,dtype=np.bool_))
        geo.update()
        rgb=geo.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='POINT')
        a=np.asarray(c,dtype=np.uint32)
        arr=np.column_stack(((a>>16)&255,(a>>8)&255,a&255,np.full(len(c),255)))
        rgb.data.foreach_set('color_srgb',(arr/255.).astype('float32').ravel())
        paint=bpy.data.materials.get(mat)
        if not paint:
            paint=bpy.data.materials.new(mat)
            paint.use_nodes=True
            nodes=paint.node_tree.nodes
            glyph=nodes.new("ShaderNodeVertexColor")
            glyph.layer_name='Pigment'
            glyph.location=(-370,165)
            bsdf=nodes.get('Principled BSDF')
            bsdf.inputs['Roughness'].default_value={'skin':.66,'metal':.35,'eye':.27,'shine':.22}.get(mat,.83)
            bsdf.inputs['Metallic'].default_value=.42 if mat=='metal' else 0
            paint.node_tree.links.new(glyph.outputs[0],bsdf.inputs['Base Color'])
        geo.materials.append(paint)
        obj=bpy.data.objects.new(name,geo)
        obj['joint']=bone
        obj['surface']=mat
        bpy.context.collection.objects.link(obj)
        made.append(obj)
    data.clear()
    return made
