"""From the repo root: blender -b --factory-startup -P scripts/ship.py"""
from math import cos, sin, tau
from pathlib import Path

import bpy
import bmesh

root = Path.cwd()
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0


def enamel(name, rgb, metal=.16, rough=.32, glow=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    color = tuple((c / 255)**2.2 for c in bytes.fromhex(rgb)) + (1,)
    mat.diffuse_color = color
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs['Base Color'].default_value = color
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Roughness'].default_value = rough
    if glow:
        shader.inputs['Emission Color'].default_value = color
        shader.inputs['Emission Strength'].default_value = glow
    return mat


cream = enamel("Porcelain", "fff2d8")
red = enamel("Vermilion", "f04416", .2, .27)
ink = enamel("Petrol", "153544", .42)
glass = enamel("Lagoon glass", "09728a", .54, .14)
gold = enamel("Brass", "ffb549", .57, .25)
light = enamel("Ion", "55faff", .1, .26, 2.4)


def part(name, verts, faces, mat, smooth=False, bevel=0):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(mat)
    if smooth:
        for poly in mesh.polygons:
            poly.use_smooth = len(poly.vertices) == 4
    if bevel:
        mod = obj.modifiers.new('Rolled edges', 'BEVEL')
        mod.width, mod.segments = bevel, 3
        obj.modifiers.new('Panel normals', 'WEIGHTED_NORMAL')
    return obj


# Sections along Blender +Y (glTF -Z). Each tuple is station, half-width,
# half-height, and vertical offset.
def loft(name, x, sections, mat, n=32):
    verts, faces = [], []
    for j, (y, w, h, z) in enumerate(sections):
        for i in range(n):
            t = tau*i/n
            verts.append((x+w*cos(t), y, z+h*sin(t)))
            if j:
                a, b = (j-1)*n+i, (j-1)*n+(i+1)%n
                faces.append((a, a+n, b+n, b))
    faces.extend([list(range(n)), list(range(len(verts)-n, len(verts)))])
    return part(name, verts, faces, mat, True)


def band(x, y, r, length, mat, name, z=0):
    loft(name, x, [(y-length/2, r*.96, r*.96, z), (y-length*.32, r, r, z),
                   (y+length*.32, r, r, z), (y+length/2, r*.96, r*.96, z)], mat)


def panel(name, side, outline, bottom, top, mat, bevel=.012, upright=False):
    verts = [(side*z, x, y) if upright else (side*x, y, z)
             for z in (bottom, top) for x, y in outline]
    n = len(outline)
    faces = [list(range(n)), list(range(n, 2*n))]
    faces += [(i, (i+1)%n, (i+1)%n+n, i+n) for i in range(n)]
    part(name, verts, faces, mat, bevel=bevel)


loft('Keel', 0, [(-.96,.16,.12,0),(-.78,.32,.22,0),(-.36,.45,.31,0),
     (.25,.46,.34,0),(.7,.38,.27,0),(1.1,.21,.15,0),(1.37,.025,.025,0)], ink)
loft('Fairing', 0, [(-.93,.18,.115,.045),(-.76,.34,.21,.05),(-.38,.47,.295,.05),
     (.16,.49,.34,.055),(.56,.434,.293,.05),(.94,.323,.215,.035),
     (1.21,.18,.115,.02),(1.37,.038,.03,0)], cream)
loft('Nose cap', 0, [(1.04,.283,.192,.03),(1.22,.19,.132,.018),
     (1.36,.092,.069,0),(1.405,.022,.022,0)], red)
loft('Cockpit gasket', 0, [(-.53,.13,.12,.239),(-.32,.329,.225,.25),
     (.1,.405,.26,.255),(.48,.368,.202,.242),(.87,.165,.075,.244)], ink)
loft('Bubble', 0, [(-.44,.153,.12,.318),(-.32,.272,.225,.316),(-.12,.346,.30,.31),
     (.12,.367,.324,.305),(.36,.347,.284,.292),(.58,.284,.197,.28),
     (.74,.205,.121,.265),(.84,.11,.058,.254)], glass)
loft('Canopy arch', 0, [(-.19,.336,.289,.316),(-.144,.35,.307,.312)], gold)
band(0,-.925,.16,.072,red,'Tail cap',.035)
band(0,-.969,.095,.025,light,'Beacon',.035)

for s in (-1,1):
    panel('Swept wing',s,[(.21,.72),(1.59,-.54),(1.61,-.82),(1.48,-.88),
          (.86,-.65),(.22,-.62)],-.095,.065,red,.053)
    panel('Wing inlay',s,[(1.09,-.13),(1.24,-.27),(1.31,-.799),(1.14,-.735)],
          .058,.076,cream,.006)
    panel('Wingtip',s,[(1.46,-.45),(1.585,-.56),(1.59,-.83),(1.49,-.84)],
          .05,.119,ink)
    panel('Position light',s,[(1.535,-.578),(1.57,-.604),(1.57,-.784),(1.535,-.784)],
          .115,.13,light,.005)
    x = s*.716
    loft('Nacelle',x,[(-.86,.256,.256,0),(-.62,.297,.297,0),(-.23,.306,.306,0),
         (.16,.271,.271,0),(.39,.194,.194,0)],red)
    band(x,.35,.222,.122,cream,'Intake lip')
    band(x,.42,.164,.035,ink,'Intake')
    band(x,.446,.079,.032,gold,'Spinner')
    band(x,-.55,.307,.133,cream,'Racing band')
    band(x,-.69,.301,.044,gold,'Service collar')
    band(x,-.872,.273,.235,ink,'Exhaust shroud')
    band(x,-.97,.254,.097,gold,'Nozzle lip')
    band(x,-1.02,.219,.041,ink,'Ceramic')
    band(x,-1.045,.17,.035,light,'Emitter')
    band(x,-1.066,.113,.023,glass,'Core')
    band(x,-1.082,.071,.019,light,'Ignition')
    panel('Stabilizer',s,[(-.84,.19),(-.967,.68),(-.82,.69),(-.21,.2)],
          .677,.755,red,.025,True)
    panel('Fin flash',s,[(-.943,.585),(-.963,.666),(-.822,.675),(-.723,.595)],
          .671,.761,cream,.009,True)

# Keep parts and modifiers in the source. Batch the runtime copy by material.
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/ship.blend'))
bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active = bpy.context.selected_objects[0]
bpy.ops.object.convert(target='MESH')
bpy.ops.object.join()
bpy.context.object.name = 'Skimmer'
bpy.ops.export_scene.gltf(filepath=str(root/'public/assets/models/ship.glb'),
                          export_texcoords=False, export_animations=False)
