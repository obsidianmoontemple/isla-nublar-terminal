# Blender: render thumbnails of exact model geometry, not concept images.
import bpy, math, json, sys, os
from mathutils import Vector
src,out=sys.argv[sys.argv.index('--')+1:]
pack=json.load(open(src));os.makedirs(out,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=12;scene.cycles.use_denoising=False
scene.render.resolution_x=256;scene.render.resolution_y=192;scene.render.resolution_percentage=100
scene.world.color=(.34,.34,.34)
scene.view_settings.view_transform='AgX' if 'AgX' in [s.identifier for s in scene.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Standard'
mats={}
for k,(r,g,b,rough,metal,opacity) in pack['colors'].items():
    mat=bpy.data.materials.new(k);mat.use_nodes=True;n=mat.node_tree.nodes.get('Principled BSDF');n.inputs['Base Color'].default_value=(r,g,b,1);n.inputs['Roughness'].default_value=rough;n.inputs['Metallic'].default_value=metal
    if k=='glass':
        n.inputs['Alpha'].default_value=.65
    mats[k]=mat
def light(name,loc,energy,size):
    bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=energy;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
light('Key',(8,-7,14),2200,10);light('Fill',(-6,-2,8),850,8)
bpy.ops.object.light_add(type='SUN',location=(4,-6,11));bpy.context.object.rotation_euler=(Vector((0,0,0))-bpy.context.object.location).to_track_quat('-Z','Y').to_euler();bpy.context.object.data.energy=1.7;bpy.context.object.data.angle=.16
bpy.ops.mesh.primitive_plane_add(size=200);ground=bpy.context.object;ground.location.z=-.07
gm=bpy.data.materials.new('Sand backdrop');gm.diffuse_color=(.29,.34,.25,1);ground.data.materials.append(gm)
bpy.ops.object.camera_add();cam=bpy.context.object;cam.data.type='ORTHO';scene.camera=cam
for k,parts in pack['models'].items():
    objs=[];vertices=[]
    for material,p in parts:
        vs=[(p[i],-p[i+2],p[i+1]) for i in range(0,len(p),3)]
        mesh=bpy.data.meshes.new(k+material);mesh.from_pydata(vs,[],[(i,i+1,i+2) for i in range(0,len(vs),3)]);mesh.update()
        o=bpy.data.objects.new(k+material,mesh);scene.collection.objects.link(o);o.data.materials.append(mats[material]);objs.append(o);vertices+=vs
    lo=[min(v[i] for v in vertices) for i in range(3)];hi=[max(v[i] for v in vertices) for i in range(3)]
    center=Vector([(a+b)/2 for a,b in zip(lo,hi)]);dim=max(b-a for a,b in zip(lo,hi));cam.location=center+Vector((9,-10,7)).normalized()*max(20,dim*3);cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=dim*1.65
    scene.render.filepath=os.path.join(out,k+'.png');bpy.ops.render.render(write_still=True)
    for o in objs:
        mesh=o.data;bpy.data.objects.remove(o,do_unlink=True);bpy.data.meshes.remove(mesh)
# A second technical render combines the exact geometry and layout used in the read-only sample.
# Rendered in Blender, not a claim of a captured browser framebuffer.
import random
random.seed(188)
templates={}
def place(k,x,z,r=0,s=1,y=0):
    if k not in templates:
        templates[k]=[]
        for mat,p in pack['models'][k]:
            vs=[(p[i],-p[i+2],p[i+1]) for i in range(0,len(p),3)]
            mesh=bpy.data.meshes.new(k+mat);mesh.from_pydata(vs,[],[(i,i+1,i+2) for i in range(0,len(vs),3)]);mesh.update();mesh.materials.append(mats[mat]);templates[k].append(mesh)
    for mesh in templates[k]:
        o=bpy.data.objects.new(k,mesh);scene.collection.objects.link(o);o.location=(x,-z,y+.05);o.rotation_euler.z=math.radians(r);o.scale=(s,)*3
for p in pack['sample']:place(p['key'],p['x'],p['z'],p['r'])
for i in range(170):
    x,z=random.uniform(-24,104),random.uniform(-24,104)
    if 0<x<80 and 0<z<80:continue
    place('tree' if i%3 else 'palm',x,z,random.uniform(0,360),random.uniform(.7,1.5))
ground.location=(40,-40,-.06)
ground.data.materials[0].diffuse_color=(.16,.25,.11,1)
scene.render.resolution_x=960;scene.render.resolution_y=600;scene.cycles.samples=20
center=Vector((40,-40,0));cam.location=center+Vector((68,-85,94));cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=116
scene.render.filepath=os.path.join(out,'sample.png');bpy.ops.render.render(write_still=True)
