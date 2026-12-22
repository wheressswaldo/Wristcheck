"""Bake the WebXR left hand and forearm in Blender's background mode."""
from pathlib import Path
import math, struct, json, bpy, bmesh
from mathutils import Vector, Matrix
from math import sin, cos, atan2, radians

folder=Path(__file__).resolve().parents[1]/'public'
raw=(folder/'left.glb').read_bytes()
size=struct.unpack_from('<I',raw,12)[0]
model=json.loads(raw[20:20+size])
def read(i,fmt):
    view=model['bufferViews'][model['accessors'][i]['bufferView']]
    start=28+size+view.get('byteOffset',0)
    return list(struct.iter_unpack('<'+fmt,raw[start:start+view['byteLength']]))
def remap(p):
    x,y,z=p
    return Vector((90-y*1000,z*1000-8,-x*1000-37))

bones=[remap(n['translation']) for n in model['nodes'][:25]]
verts=list(map(remap,read(0,'3f')))
indices=read(5,'3H')
weights=read(4,'4f')
ids=read(3,'4B')
def rotate(center,deg,axis):
    return Matrix.Translation(center) @ Matrix.Rotation(radians(deg),4,axis) @ Matrix.Translation(-center)
def pose(grip,loose):
    transforms=[Matrix.Identity(4) for _ in bones]
    for finger in range(4):
        base=finger*5
        pivot=bones[base+3]
        # Bring the spread XR rest pose into a relaxed finger fan before flexion.
        align=rotate(pivot,[-16,-13,-6,1][finger],'Z')
        m=Matrix.Identity(4)
        bends=([64-2*finger,74,31] if grip else [19-3*finger,23-3*finger,13-2*finger] if loose else [57-2*finger,64,28])
        for j,angle in enumerate(bends):
            m=m @ rotate(align @ bones[base+3-j],angle,'Y')
            transforms[base+3-j]=m @ align
        transforms[base]=m @ align
    thumb=rotate(bones[23],52 if grip else 32,'Z') @ rotate(bones[23],16 if grip else 6,'Y')
    transforms[22]=thumb
    transforms[21]=transforms[20]=thumb @ rotate(bones[21],26 if grip else 10,'Z')
    coords=[]
    border=[]
    for i,p in enumerate(verts):
        v=sum(((transforms[k] @ p)*w for k,w in zip(ids[i],weights[i])),Vector())
        # Bring the thumb pad into the palm and narrow the ulnar edge.
        v.y-=max(0,min(1,(p.x-55)/58))*max(0,p.y+4)*.105
        v.y+=max(0,-v.y-22)*.24
        v.z+=max(0,-v.z-17)*.32*max(0,min(1,(-p.y-20)/18))
        d=v.x-18-.35*v.z
        blend=max(0, min(1,d/54))
        t=atan2(v.z/19,v.y/26)
        if d<3:
            border.append(i)
            d=0
        v.x=16+d+.35*v.z*blend
        v.y=v.y*blend+(31.25+min(d,10)*.03)*cos(t)*(1-blend)
        v.z=v.z*blend+22.5*sin(t)*(1-blend)
        coords.append(v)
    faces=[f for f in indices if not all(i in border for i in f)]
    ring=sorted(set(tuple(round(a,3) for a in coords[i]) for i in border),key=lambda v:atan2(v[2],v[1]))
    print('wrist loop',len(ring))
    prev=[min(border,key=lambda i:(coords[i]-Vector(v)).length) for v in ring]
    for x in [11,5,0,-6,-12,-22,-36,-58,-94,-150,-225,-320,-480,-750]:
        cur=[]
        for _,y,z in ring:
            dilation=1+min(220,max(-x-10,0))*.003
            cur.append(len(coords))
            coords.append(Vector((x,y*dilation,z*dilation)))
        for i in range(len(cur)):
            faces.append((cur[i-1],cur[i],prev[i],prev[i-1]))
        prev=cur
    faces.append(tuple(reversed(prev)))
    mesh=bpy.data.meshes.new('arm')
    mesh.from_pydata(coords,[],faces)
    bm=bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.01)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    print('boundary edges',sum(e.is_boundary for e in bm.edges))
    bm.to_mesh(mesh)
    bm.free()
    obj=bpy.data.objects.new('Left hand',mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj
    obj.select_set(True)
    mod=obj.modifiers.new('Smooth','SUBSURF')
    mod.levels=2
    bpy.ops.object.modifier_apply(modifier=mod.name)
    for v in obj.data.vertices:
        v.co*=.001
    for f in obj.data.polygons:
        f.use_smooth=True
    name='grip' if grip else 'relaxed' if loose else 'curl'
    bpy.ops.export_scene.gltf(filepath=str(folder/(name+'.glb')),use_selection=True,export_yup=False,export_format='GLB')
    obj.select_set(False)
bpy.ops.object.select_all(action='DESELECT')
pose(False,True)
pose(False,False)
pose(True,False)
