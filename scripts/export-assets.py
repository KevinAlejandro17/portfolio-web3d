"""Run: blender --background --python scripts/export-assets.py -- --output public/assets.
Original stylized assets; no downloaded meshes, fonts or textures required.
Blender units are metres, +Z up, front -Y. glTF export converts to +Y up.
"""
import argparse
import bpy
import hashlib
import json
import math
from pathlib import Path
import sys
import struct

args = argparse.ArgumentParser()
args.add_argument('--output', default='public/assets')
config = args.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
root = Path(config.output).resolve()
(root / 'models').mkdir(parents=True, exist_ok=True)
(root / 'textures').mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

def texture(name, pixel, size=64, data=True):
    image = bpy.data.images.new(name, width=size, height=size)
    image.colorspace_settings.name = 'Non-Color' if data else 'sRGB'
    image.pixels = [channel for y in range(size) for x in range(size) for channel in pixel(x / size, y / size)]
    image.filepath_raw = str(root / 'textures' / (name + '.png'))
    image.file_format = 'PNG'
    image.save()
    return image

maps = {
 'color': texture('stone-color', lambda u,v: (0.83+0.025*math.sin(u*math.tau*8)*math.sin(v*math.tau*8), 0.84, 0.77, 1), data=False),
 'roughness': texture('stone-roughness', lambda u,v: (0.7+0.08*math.sin(u*math.tau*4),)*3+(1,)),
 'metallic': texture('stone-metallic', lambda u,v: (0.06,0.06,0.06,1)),
 'normal': texture('stone-normal', lambda u,v: (0.5+0.03*math.sin(u*math.tau*8),0.5+0.03*math.cos(v*math.tau*8),0.998,1)),
 'occlusion': texture('stone-occlusion', lambda u,v: (0.9+0.1*math.sin(math.pi*u)*math.sin(math.pi*v),)*3+(1,)),
}

def matcap(u,v):
    x,y=(u-.5)*2,(v-.5)*2
    z=math.sqrt(max(0,1-x*x-y*y))
    light=max(0,-x*.3+y*.5+z*.8)
    shine=max(0,1-((x+.3)**2+(y-.4)**2)*6)**5
    return (min(1,.25+.55*light+.2*shine), min(1,.13+.43*light+.2*shine), min(1,.08+.32*light+.2*shine), 1)
texture('copper-matcap', matcap, 128, False)

def material(name, color, metal=0, rough=.65):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    bsdf=mat.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value=(*color,1)
    bsdf.inputs['Metallic'].default_value=metal
    bsdf.inputs['Roughness'].default_value=rough
    return mat

stone=material('Stone_PBR',(.8,.82,.76))
nodes,links=stone.node_tree.nodes,stone.node_tree.links
bsdf=nodes.get('Principled BSDF')
for key,socket in [('color','Base Color'),('roughness','Roughness'),('metallic','Metallic')]:
    node=nodes.new('ShaderNodeTexImage');node.image=maps[key]
    links.new(node.outputs['Color'],bsdf.inputs[socket])
node=nodes.new('ShaderNodeTexImage');node.image=maps['normal']
normal=nodes.new('ShaderNodeNormalMap');normal.inputs['Strength'].default_value=.35
links.new(node.outputs['Color'],normal.inputs['Color']);links.new(normal.outputs['Normal'],bsdf.inputs['Normal'])
group=bpy.data.node_groups.new('glTF Material Output','ShaderNodeTree')
group.interface.new_socket(name='Occlusion',in_out='INPUT',socket_type='NodeSocketFloat')
settings=nodes.new('ShaderNodeGroup');settings.node_tree=group
ao=nodes.new('ShaderNodeTexImage');ao.image=maps['occlusion']
links.new(ao.outputs['Color'],settings.inputs['Occlusion'])

green=material('Sage_PBR',(.23,.48,.37),.15,.42)
blue=material('Blue_PBR',(.27,.44,.68),.25,.35)
gold=material('Gold_PBR',(.76,.55,.18),.55,.32)
dark=material('Screen_PBR',(.035,.10,.13),.3,.25)
paper=material('Ivory_PBR',(.9,.91,.8),0,.7)
copper=material('Accent_Matcap',(.7,.37,.2),.25,.4)

def finish(obj,name,mat):
    obj.name=name;obj.data.materials.append(mat)
    return obj

def box(name, pos, size, mat, bevel=.06):
    bpy.ops.mesh.primitive_cube_add(size=1,location=pos)
    obj=bpy.context.object;obj.scale=size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bevel:
        mod=obj.modifiers.new('Soft edges','BEVEL');mod.width=bevel;mod.segments=2
        bpy.ops.object.modifier_apply(modifier=mod.name)
    return finish(obj,name,mat)

def sphere(name,pos,scale,mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,location=pos)
    obj=bpy.context.object;obj.scale=scale
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    for face in obj.data.polygons:face.use_smooth=True
    return finish(obj,name,mat)

def text(name,value,pos,size,mat):
    bpy.ops.object.text_add(location=pos,rotation=(math.pi/2,0,0))
    obj=bpy.context.object;obj.data.body=value;obj.data.size=size;obj.data.align_x='CENTER';obj.data.extrude=.008
    bpy.ops.object.convert(target='MESH')
    return finish(obj,name,mat)

records=[]
def clean_static_glb(file):
    # Blender emits tangents/UVs for solid-color materials too. Remove those
    # attributes and compact their now-unused accessors/buffer views.
    raw=file.read_bytes();length=struct.unpack_from('<I',raw,12)[0]
    doc=json.loads(raw[20:20+length]);binary=raw[28+length:]
    assert not doc.get('skins') and not doc.get('animations')
    primitives=[p for mesh in doc['meshes'] for p in mesh['primitives']]
    for primitive in primitives:
        mat=doc['materials'][primitive['material']]
        if not mat.get('normalTexture'):primitive['attributes'].pop('TANGENT',None)
        if mat['name'] != 'Stone_PBR':primitive['attributes'].pop('TEXCOORD_0',None)
    used=sorted({a for p in primitives for a in list(p['attributes'].values())+[p['indices']]})
    indices={old:new for new,old in enumerate(used)}
    doc['accessors']=[doc['accessors'][a] for a in used]
    for p in primitives:
        p['attributes']={key:indices[value] for key,value in p['attributes'].items()}
        p['indices']=indices[p['indices']]
    used_views=sorted({a['bufferView'] for a in doc['accessors']}|{image['bufferView'] for image in doc.get('images',[])})
    views={old:new for new,old in enumerate(used_views)};packed=bytearray();new_views=[]
    for i in used_views:
        view=dict(doc['bufferViews'][i]);offset=view.get('byteOffset',0)
        packed.extend(b'\x00'*((-len(packed))%4));view['byteOffset']=len(packed)
        packed.extend(binary[offset:offset+view['byteLength']]);new_views.append(view)
    for a in doc['accessors']:a['bufferView']=views[a['bufferView']]
    for image in doc.get('images',[]):image['bufferView']=views[image['bufferView']]
    doc['bufferViews']=new_views;doc['buffers'][0]['byteLength']=len(packed)
    text=json.dumps(doc,separators=(',',':')).encode();text+=b' '*((-len(text))%4)
    packed.extend(b'\x00'*((-len(packed))%4))
    file.write_bytes(struct.pack('<III',0x46546c67,2,28+len(text)+len(packed))+struct.pack('<II',len(text),0x4e4f534a)+text+struct.pack('<II',len(packed),0x004e4942)+packed)

def export(id,build):
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    build()
    bpy.ops.object.select_all(action='SELECT')
    for obj in bpy.context.selected_objects:
        if obj.type=='MESH':
            bpy.context.view_layer.objects.active=obj
            bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    triangles=sum(sum(len(p.vertices)-2 for p in obj.data.polygons) for obj in bpy.context.selected_objects if obj.type=='MESH')
    file=root/'models'/(id+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(file),export_format='GLB',use_selection=True,export_yup=True,export_apply=True,export_texcoords=True,export_normals=True,export_tangents=True,export_materials='EXPORT',export_extras=True,export_cameras=False,export_lights=False)
    clean_static_glb(file)
    records.append({'id':id,'file':'models/'+id+'.glb','bytes':file.stat().st_size,'triangles':triangles,'sha256':hashlib.sha256(file.read_bytes()).hexdigest(),'compression':'none','units':'metres','up':'+Y','front':'+Z'})

def avatar():
    box('avatar_plinth',(0,0,.12),(1.8,1.6,.24),stone)
    for x in [-.25,.25]:
        box('boot',(x,-.1,.38),(.35,.65,.3),dark)
        box('leg',(x,0,.7),(.3,.4,.5),green)
    box('suit',(0,0,1.28),(.9,.55,.9),stone,.14)
    for x in [-.64,.64]:box('arm',(x,0,1.25),(.3,.4,.8),green,.12)
    sphere('helmet',(0,0,2.08),(.6,.52,.58),green)
    sphere('visor',(0,-.43,2.08),(.43,.13,.29),dark)
    text('initials','KA',(0,-.3,1.17),.27,green)

def gallery():
    box('gallery_plinth',(0,0,.12),(3.1,2.1,.24),stone)
    for x,z,angle in [(-.8,1.45,.12),(.85,1.1,-.12)]:
        box('stand_post',(x,0,.65),(.18,.22,1),gold)
        body=box('display_frame',(x,0,z),(1.25,.22,.9),blue);body.rotation_euler[2]=angle
        face=box('display_screen',(x,-.13,z),(1.05,.04,.68),dark,.02);face.rotation_euler[2]=angle
        for j in range(3):box('screen_line',(x-.2+j*.18,-.16,z-.12),(.09,.03,.18+j*.08),paper,.01)
    text('portfolio_title','PORTFOLIO',(0,-1.06,.13),.21,blue)

def skills():
    box('skills_plinth',(0,0,.12),(2.6,1.9,.24),stone)
    bpy.ops.mesh.primitive_torus_add(major_segments=32,minor_segments=12,location=(0,0,1.35),rotation=(math.pi/2,0,0),major_radius=.8,minor_radius=.2)
    finish(bpy.context.object,'knowledge_ring',copper)
    box('ring_support',(0,0,.45),(.6,.5,.6),gold)
    sphere('knowledge_core',(0,0,1.35),(.3,.3,.3),blue)

def contact():
    box('contact_plinth',(0,0,.12),(2.6,2,.24),stone)
    box('mail_post',(0,.15,.65),(.28,.28,.95),gold)
    box('mail_box',(0,0,1.3),(1.9,.9,1.05),gold,.12)
    box('envelope',(0,-.47,1.3),(1.38,.04,.66),paper,.02)
    for x,a in [(-.3,-.5),(.3,.5)]:
        edge=box('envelope_fold',(x,-.51,1.33),(.72,.02,.035),dark,.005);edge.rotation_euler[1]=a

for id,build in [('avatar',avatar),('gallery',gallery),('skills',skills),('contact',contact)]:export(id,build)
(root/'manifest.json').write_text(json.dumps({'generator':'Blender '+bpy.app.version_string,'license':'Original project assets; see LICENSE.txt','assets':records},indent=2)+'\n')
print('ASSET_MANIFEST '+json.dumps(records))
