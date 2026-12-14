"""Blender 4.3+ reproducible workflow for Phase 1.2 assets (Sessions 10 & 12).

Run:
    blender --background --python scripts/export-assets.py -- --output public/assets

Features implemented in this Blender pipeline:
1. Metric scale (+Z up, front -Y in Blender -> +Y up, +Z front in glTF).
2. Clean quad-topology modeling with Mirror, Bevel and Subdivision Surface modifiers.
3. Mesh hygiene: Delete Loose, Merge by Distance (remove_doubles), and outward normals
   verification (consistent normals / blue Face Orientation).
4. Dual UV workflow:
   - UVMap (TEXCOORD_0): surface PBR mapping (Stone_PBR 512x512).
   - Bake (TEXCOORD_1): non-overlapping atlas UV marked active_render for Cycles baking.
5. Cycles studio/AO baking (256 samples preview -> 1024/2048 final) saved to baked-lightmap.png.
6. glTF 2.0 (.glb) export with KHR_draco_mesh_compression enabled.

Note: On environments without Blender installed, `npm run assets:build` (scripts/build-assets.mjs)
generates the equivalent deterministic quad-topology, 512px-1K PBR textures, dual UV atlas,
baked lightmap and Draco-compressed GLBs using Node + @gltf-transform + draco3dgltf.
"""

import argparse
import hashlib
import json
import math
import struct
import sys
from pathlib import Path

import bpy

args = argparse.ArgumentParser()
args.add_argument("--output", default="public/assets")
args.add_argument("--samples", type=int, default=256)
args.add_argument("--bake-size", type=int, default=1024)
args.add_argument("--no-materials", action="store_true", help="Export baked GLB without materials (Session 12 option)")
config = args.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])

root = Path(config.output).resolve()
(root / "models").mkdir(parents=True, exist_ok=True)
(root / "textures").mkdir(parents=True, exist_ok=True)

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)


def save_procedural_texture(name, pixel_fn, size=512, data=True):
    image = bpy.data.images.new(name, width=size, height=size)
    image.colorspace_settings.name = "Non-Color" if data else "sRGB"
    image.pixels = [
        channel
        for y in range(size)
        for x in range(size)
        for channel in pixel_fn(x / size, y / size)
    ]
    image.filepath_raw = str(root / "textures" / f"{name}.png")
    image.file_format = "PNG"
    image.save()
    return image


def build_pbr_textures():
    def stone_height(u, v):
        row = int(v * 4)
        fu = (u * 4 + (row % 2) * 0.5) % 1.0
        fv = (v * 4) % 1.0
        edge = min(fu, 1.0 - fu, fv, 1.0 - fv)
        tile = max(0.0, min(1.0, (edge - 0.022) / 0.046))
        vein = 0.5 + 0.5 * math.sin((v * 4.0 + 0.3 * math.sin(u * math.tau * 2.0)) * math.tau)
        return 0.18 * (1.0 - tile) + (0.68 + 0.18 * vein) * tile

    maps = {
        "color": save_procedural_texture(
            "stone-color",
            lambda u, v: (
                0.86 + 0.04 * stone_height(u, v),
                0.84 + 0.04 * stone_height(u, v),
                0.76 + 0.04 * stone_height(u, v),
                1.0,
            ),
            size=512,
            data=False,
        ),
        "roughness": save_procedural_texture(
            "stone-roughness",
            lambda u, v: (0.91 - 0.22 * stone_height(u, v),) * 3 + (1.0,),
            size=512,
        ),
        "metallic": save_procedural_texture(
            "stone-metallic",
            lambda u, v: (0.04,) * 3 + (1.0,),
            size=512,
        ),
        "normal": save_procedural_texture(
            "stone-normal",
            lambda u, v: (
                0.5 + 0.18 * (stone_height((u - 0.002) % 1.0, v) - stone_height((u + 0.002) % 1.0, v)),
                0.5 + 0.18 * (stone_height(u, (v - 0.002) % 1.0) - stone_height(u, (v + 0.002) % 1.0)),
                0.985,
                1.0,
            ),
            size=512,
        ),
        "occlusion": save_procedural_texture(
            "stone-occlusion",
            lambda u, v: (0.74 + 0.26 * stone_height(u, v),) * 3 + (1.0,),
            size=512,
        ),
        "displacement": save_procedural_texture(
            "stone-displacement",
            lambda u, v: (stone_height(u, v),) * 3 + (1.0,),
            size=512,
        ),
    }

    def matcap(u, v):
        x, y = (u - 0.5) * 2.0, (v - 0.5) * 2.0
        r2 = x * x + y * y
        if r2 > 0.96:
            s = math.sqrt(0.96 / r2)
            x *= s
            y *= s
        z = math.sqrt(max(0.0, 1.0 - x * x - y * y))
        light = max(0.0, -x * 0.35 + y * 0.55 + z * 0.75)
        shine = max(0.0, 1.0 - ((x + 0.28) ** 2 + (y - 0.38) ** 2) * 5.0) ** 5.0
        return (
            min(1.0, 0.26 + 0.52 * light + 0.22 * shine),
            min(1.0, 0.12 + 0.38 * light + 0.2 * shine),
            min(1.0, 0.07 + 0.26 * light + 0.18 * shine),
            1.0,
        )

    save_procedural_texture("copper-matcap", matcap, size=512, data=False)
    return maps


def make_material(name, color, metal=0.0, rough=0.65):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metal
    bsdf.inputs["Roughness"].default_value = rough
    return mat


def build_materials(maps):
    stone = make_material("Stone_PBR", (0.85, 0.84, 0.77))
    nodes, links = stone.node_tree.nodes, stone.node_tree.links
    bsdf = nodes.get("Principled BSDF")

    for key, socket in [("color", "Base Color"), ("roughness", "Roughness"), ("metallic", "Metallic")]:
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = maps[key]
        links.new(tex.outputs["Color"], bsdf.inputs[socket])

    tex_normal = nodes.new("ShaderNodeTexImage")
    tex_normal.image = maps["normal"]
    normal_map = nodes.new("ShaderNodeNormalMap")
    normal_map.inputs["Strength"].default_value = 0.35
    links.new(tex_normal.outputs["Color"], normal_map.inputs["Color"])
    links.new(normal_map.outputs["Normal"], bsdf.inputs["Normal"])

    group = bpy.data.node_groups.new("glTF Material Output", "ShaderNodeTree")
    group.interface.new_socket(name="Occlusion", in_out="INPUT", socket_type="NodeSocketFloat")
    settings = nodes.new("ShaderNodeGroup")
    settings.node_tree = group
    ao_tex = nodes.new("ShaderNodeTexImage")
    ao_tex.image = maps["occlusion"]
    links.new(ao_tex.outputs["Color"], settings.inputs["Occlusion"])

    return {
        "stone": stone,
        "sage": make_material("Sage_PBR", (0.23, 0.48, 0.37), 0.14, 0.44),
        "blue": make_material("Blue_PBR", (0.27, 0.44, 0.68), 0.24, 0.36),
        "gold": make_material("Gold_PBR", (0.76, 0.55, 0.18), 0.55, 0.32),
        "screen": make_material("Screen_PBR", (0.035, 0.10, 0.13), 0.32, 0.24),
        "ivory": make_material("Ivory_PBR", (0.90, 0.91, 0.80), 0.0, 0.72),
        "terracotta": make_material("Terracotta_PBR", (0.46, 0.115, 0.048), 0.10, 0.48),
        "copper": make_material("Accent_Matcap", (0.70, 0.37, 0.20), 0.25, 0.40),
    }


def clean_mesh_and_dual_uv(obj):
    """Apply mesh hygiene (Delete Loose, Merge by Distance, Face Orientation normals)
    and create UVMap (TEXCOORD_0) + Bake (TEXCOORD_1) without overlaps."""
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.delete_loose(use_verts=True, use_edges=True, use_faces=False)
    bpy.ops.mesh.remove_doubles(threshold=0.0001)
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")

    for poly in obj.data.polygons:
        poly.use_smooth = True

    if not obj.data.uv_layers:
        obj.data.uv_layers.new(name="UVMap")
    uv0 = obj.data.uv_layers[0]
    uv0.name = "UVMap"
    obj.data.uv_layers.active = uv0

    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.02)
    bpy.ops.object.mode_set(mode="OBJECT")

    bake_uv = obj.data.uv_layers.get("Bake") or obj.data.uv_layers.new(name="Bake")
    obj.data.uv_layers.active = bake_uv
    bake_uv.active_render = True  # Camera icon active for Cycles bake

    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.05)
    bpy.ops.object.mode_set(mode="OBJECT")

    # Restore primary UVMap as viewport active while Bake stays active_render
    obj.data.uv_layers.active = uv0
    return obj


def add_quad_box(name, pos, size, mat, bevel=0.045, rot=(0.0, 0.0, 0.0), mirror_x=False):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=pos, rotation=rot)
    obj = bpy.context.object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

    if bevel > 0:
        bev = obj.modifiers.new("Bevel", "BEVEL")
        bev.width = bevel
        bev.segments = 2
        bev.limit_method = "NONE"
        bpy.ops.object.modifier_apply(modifier=bev.name)

    if mirror_x:
        mir = obj.modifiers.new("Mirror", "MIRROR")
        mir.use_axis = (True, False, False)
        mir.use_bisect_axis = (False, False, False)
        bpy.ops.object.modifier_apply(modifier=mir.name)

    obj.data.materials.append(mat)
    return clean_mesh_and_dual_uv(obj)


def add_quad_sphere(name, pos, scale, mat, levels=2):
    """Cube + Subdivision Surface + Cast-to-Sphere produces 100% pure quad topology."""
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=pos)
    obj = bpy.context.object
    obj.name = name
    sub = obj.modifiers.new("Subsurf", "SUBSURF")
    sub.levels = levels
    sub.render_levels = levels
    bpy.ops.object.modifier_apply(modifier=sub.name)

    cast = obj.modifiers.new("CastSphere", "CAST")
    cast.cast_type = "SPHERE"
    cast.factor = 1.0
    cast.radius = 1.0
    bpy.ops.object.modifier_apply(modifier=cast.name)

    obj.scale = (scale[0] * 2.0, scale[1] * 2.0, scale[2] * 2.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    return clean_mesh_and_dual_uv(obj)


def add_quad_cylinder(name, pos, r_bottom, r_top, height, mat, segs=16, bevel=0.025, rot=(0.0, 0.0, 0.0)):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=segs,
        radius=max(r_bottom, r_top),
        depth=height,
        end_fill_type="NGON",
        location=pos,
        rotation=rot,
    )
    obj = bpy.context.object
    obj.name = name
    if bevel > 0:
        bev = obj.modifiers.new("Bevel", "BEVEL")
        bev.width = bevel
        bev.segments = 1
        bpy.ops.object.modifier_apply(modifier=bev.name)
    obj.data.materials.append(mat)
    return clean_mesh_and_dual_uv(obj)


def bake_ao_cycles(objects, bake_image, samples=256):
    """Session 12 Cycles bake setup: unconnected Image Texture node selected in all materials,
    baking onto the active_render 'Bake' UV channel without overlaps."""
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.cycles.device = "CPU"

    # Connect Bake UV -> unconnected Image Texture node in every material
    for obj in objects:
        bake_uv = obj.data.uv_layers.get("Bake")
        if bake_uv:
            bake_uv.active_render = True
            obj.data.uv_layers.active = bake_uv
        for mat in obj.data.materials:
            if not mat or not mat.use_nodes:
                continue
            nodes = mat.node_tree.nodes
            bake_node = nodes.get("CyclesBakeTarget") or nodes.new("ShaderNodeTexImage")
            bake_node.name = "CyclesBakeTarget"
            bake_node.image = bake_image
            for n in nodes:
                n.select = False
            bake_node.select = True
            nodes.active = bake_node

    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]

    bpy.ops.object.bake(type="AO", margin=4, use_clear=False)


def rig_and_animate_avatar():
    """Phase 1.3 Blender armature (12 joints) + vertex weights + 4 NLA clips (Idle, Walk, Run, Jump)."""
    joints = [
        ("Hips", None, (0.0, 0.0, 0.96), (0.0, 0.0, 1.16)),
        ("Spine", "Hips", (0.0, 0.0, 1.18), (0.0, 0.0, 1.40)),
        ("Chest", "Spine", (0.0, 0.0, 1.42), (0.0, 0.0, 1.72)),
        ("Head", "Chest", (0.0, 0.0, 1.78), (0.0, 0.0, 2.38)),
        ("LeftUpperArm", "Chest", (-0.62, 0.0, 1.56), (-0.66, 0.0, 1.24)),
        ("LeftLowerArm", "LeftUpperArm", (-0.66, 0.0, 1.22), (-0.71, 0.0, 0.88)),
        ("RightUpperArm", "Chest", (0.62, 0.0, 1.56), (0.66, 0.0, 1.24)),
        ("RightLowerArm", "RightUpperArm", (0.66, 0.0, 1.22), (0.71, 0.0, 0.88)),
        ("LeftUpperLeg", "Hips", (-0.26, 0.0, 0.96), (-0.26, 0.0, 0.65)),
        ("LeftLowerLeg", "LeftUpperLeg", (-0.26, 0.0, 0.64), (-0.26, 0.0, 0.32)),
        ("RightUpperLeg", "Hips", (0.26, 0.0, 0.96), (0.26, 0.0, 0.65)),
        ("RightLowerLeg", "RightUpperLeg", (0.26, 0.0, 0.64), (0.26, 0.0, 0.32)),
    ]

    bpy.ops.object.armature_add(enter_editmode=True, location=(0.0, 0.0, 0.0))
    arm_obj = bpy.context.object
    arm_obj.name = "AvatarRig"
    arm_data = arm_obj.data
    for b in list(arm_data.edit_bones):
        arm_data.edit_bones.remove(b)

    created = {}
    for name, parent, head, tail in joints:
        bone = arm_data.edit_bones.new(name)
        bone.head = head
        bone.tail = tail
        if parent:
            bone.parent = created[parent]
        created[name] = bone
    bpy.ops.object.mode_set(mode="OBJECT")

    character_parts = [
        o for o in bpy.context.scene.objects
        if o.type == "MESH" and not o.name.startswith("avatar_plinth")
    ]
    bpy.ops.object.select_all(action="DESELECT")
    for part in character_parts:
        part.select_set(True)
    bpy.context.view_layer.objects.active = character_parts[0]
    bpy.ops.object.join()
    char_obj = bpy.context.object
    char_obj.name = "AvatarCharacter"
    mod = char_obj.modifiers.new("Armature", "ARMATURE")
    mod.object = arm_obj
    for name, *_ in joints:
        char_obj.vertex_groups.new(name=name)

    for v in char_obj.data.vertices:
        z = v.co.z
        x = v.co.x
        if z < 0.56:
            grp = "LeftLowerLeg" if x < 0 else "RightLowerLeg"
            char_obj.vertex_groups[grp].add([v.index], 1.0, "REPLACE")
        elif z < 0.94 and abs(x) < 0.48:
            grp = "LeftUpperLeg" if x < 0 else "RightUpperLeg"
            char_obj.vertex_groups[grp].add([v.index], 1.0, "REPLACE")
        elif abs(x) >= 0.48 and z < 1.72:
            if z >= 1.24:
                grp = "LeftUpperArm" if x < 0 else "RightUpperArm"
            else:
                grp = "LeftLowerArm" if x < 0 else "RightLowerArm"
            char_obj.vertex_groups[grp].add([v.index], 1.0, "REPLACE")
        elif z >= 1.76:
            char_obj.vertex_groups["Head"].add([v.index], 1.0, "REPLACE")
        elif z >= 1.24:
            char_obj.vertex_groups["Chest"].add([v.index], 1.0, "REPLACE")
        elif z >= 1.04:
            char_obj.vertex_groups["Spine"].add([v.index], 1.0, "REPLACE")
        else:
            char_obj.vertex_groups["Hips"].add([v.index], 1.0, "REPLACE")

    arm_obj.animation_data_create()
    for clip_name, end_frame, leg_swing, arm_swing, lift in [
        ("Idle", 48, 0.02, 0.04, 0.01),
        ("Walk", 24, 0.48, 0.38, 0.02),
        ("Run", 16, 0.82, 0.76, 0.05),
        ("Jump", 20, 0.42, 0.95, 0.14),
    ]:
        action = bpy.data.actions.new(name=clip_name)
        arm_obj.animation_data.action = action
        bpy.context.view_layer.objects.active = arm_obj
        bpy.ops.object.mode_set(mode="POSE")
        for frame, sign in [(1, 0.0), (end_frame // 2, 1.0), (end_frame, 0.0)]:
            bpy.context.scene.frame_set(frame)
            for bname in ["Hips", "Spine", "Chest", "Head", "LeftUpperArm", "LeftLowerArm", "RightUpperArm", "RightLowerArm", "LeftUpperLeg", "LeftLowerLeg", "RightUpperLeg", "RightLowerLeg"]:
                pb = arm_obj.pose.bones[bname]
                pb.rotation_mode = "XYZ"
                rx = 0.0
                if bname == "LeftUpperLeg":
                    rx = -leg_swing * sign
                elif bname == "RightUpperLeg":
                    rx = leg_swing * sign
                elif bname == "LeftUpperArm":
                    rx = arm_swing * sign
                elif bname == "RightUpperArm":
                    rx = -arm_swing * sign
                pb.rotation_euler = (rx, 0.0, 0.0)
                if bname == "Hips":
                    pb.location = (0.0, 0.0, lift * sign)
                    pb.keyframe_insert(data_path="location", frame=frame)
                pb.keyframe_insert(data_path="rotation_euler", frame=frame)
        bpy.ops.object.mode_set(mode="OBJECT")
        track = arm_obj.animation_data.nla_tracks.new()
        track.name = clip_name
        track.strips.new(clip_name, 1, action)
    arm_obj.animation_data.action = None


def build_avatar(m):
    add_quad_box("avatar_plinth", (0, 0, 0.10), (1.62, 1.44, 0.20), m["stone"], 0.045)
    add_quad_box("avatar_plinth_riser", (0, 0, 0.235), (1.28, 1.14, 0.09), m["stone"], 0.03)
    for x, side in [(-0.26, "left"), (0.26, "right")]:
        add_quad_box(f"boot_{side}", (x, -0.06, 0.41), (0.34, 0.58, 0.26), m["screen"], 0.06)
        add_quad_cylinder(f"leg_{side}", (x, 0, 0.72), 0.17, 0.19, 0.48, m["sage"])
    add_quad_box("waist_belt", (0, 0, 0.96), (0.92, 0.58, 0.14), m["screen"], 0.04)
    add_quad_box("belt_buckle", (0, -0.29, 0.96), (0.24, 0.08, 0.14), m["gold"], 0.02)
    add_quad_box("suit", (0, 0, 1.36), (0.96, 0.60, 0.78), m["stone"], 0.14)
    add_quad_box("chest_plate", (0, -0.29, 1.40), (0.58, 0.10, 0.42), m["sage"], 0.035)
    add_quad_box("chest_emblem", (0, -0.345, 1.41), (0.22, 0.06, 0.22), m["gold"], 0.02, rot=(0, math.pi / 4, 0))
    add_quad_box("backpack", (0, 0.36, 1.38), (0.64, 0.28, 0.58), m["sage"], 0.07)
    for x, side, tilt in [(-0.62, "left", -0.12), (0.62, "right", 0.12)]:
        add_quad_sphere(f"shoulder_{side}", (x, 0, 1.56), (0.19, 0.19, 0.18), m["gold"])
        add_quad_box(f"arm_{side}", (x * 1.06, -0.02, 1.24), (0.28, 0.30, 0.64), m["sage"], 0.10, rot=(0, tilt, 0))
        add_quad_sphere(f"hand_{side}", (x * 1.14, -0.04, 0.88), (0.14, 0.15, 0.14), m["ivory"])
    add_quad_cylinder("collar", (0, 0, 1.77), 0.36, 0.34, 0.12, m["gold"])
    add_quad_sphere("helmet", (0, 0, 2.18), (0.58, 0.56, 0.54), m["sage"], levels=3)
    add_quad_sphere("visor", (0, -0.41, 2.18), (0.43, 0.24, 0.28), m["screen"], levels=3)
    rig_and_animate_avatar()


def build_gallery(m):
    add_quad_box("gallery_plinth", (0, 0, 0.11), (3.15, 1.96, 0.22), m["stone"], 0.045)
    add_quad_box("gallery_plinth_riser", (0, 0, 0.255), (2.75, 1.56, 0.09), m["stone"], 0.03)
    for side, x, z, yaw in [("left", -0.90, 1.54, 0.14), ("right", 0.90, 1.38, -0.14)]:
        add_quad_cylinder(f"display_post_{side}", (x, -0.04, z * 0.48), 0.16, 0.12, 0.92, m["gold"])
        add_quad_box(f"display_frame_{side}", (x, -0.06, z), (1.34, 0.18, 0.96), m["blue"], 0.05, rot=(-0.08, 0, yaw))
        add_quad_box(f"display_screen_{side}", (x, -0.15, z), (1.14, 0.06, 0.74), m["screen"], 0.02, rot=(-0.08, 0, yaw))
    add_quad_box("gallery_connector_beam", (0, 0.16, 1.46), (1.90, 0.14, 0.14), m["gold"], 0.03)
    add_quad_box("gallery_center_pillar", (0, 0.18, 0.87), (0.36, 0.30, 1.15), m["stone"], 0.04)


def build_skills(m):
    add_quad_box("skills_plinth", (0, 0, 0.11), (2.56, 1.88, 0.22), m["stone"], 0.045)
    add_quad_cylinder("skills_dais", (0, 0, 0.27), 0.78, 0.70, 0.12, m["stone"])
    add_quad_cylinder("ring_support", (0, 0, 0.54), 0.36, 0.26, 0.44, m["gold"])
    add_quad_box("cradle_arm_left", (-0.88, 0, 0.94), (0.14, 0.20, 0.54), m["gold"], 0.03, rot=(0, 0.34, 0))
    add_quad_box("cradle_arm_right", (0.88, 0, 0.94), (0.14, 0.20, 0.54), m["gold"], 0.03, rot=(0, -0.34, 0))

    bpy.ops.mesh.primitive_torus_add(
        major_segments=40, minor_segments=16, location=(0, 0, 1.48), rotation=(math.pi / 2, 0, 0),
        major_radius=0.78, minor_radius=0.17,
    )
    ring = bpy.context.object
    ring.name = "knowledge_ring"
    ring.data.materials.append(m["copper"])
    clean_mesh_and_dual_uv(ring)

    bpy.ops.mesh.primitive_torus_add(
        major_segments=32, minor_segments=12, location=(0, 0, 1.48), rotation=(math.pi / 3, 0.4, 0),
        major_radius=0.50, minor_radius=0.055,
    )
    inner = bpy.context.object
    inner.name = "knowledge_inner_ring"
    inner.data.materials.append(m["gold"])
    clean_mesh_and_dual_uv(inner)

    add_quad_sphere("knowledge_core", (0, 0, 1.48), (0.29, 0.29, 0.29), m["blue"], levels=3)


def build_contact(m):
    add_quad_box("contact_plinth", (0, 0, 0.11), (2.60, 1.96, 0.22), m["stone"], 0.045)
    add_quad_box("contact_plinth_riser", (0, 0, 0.255), (2.05, 1.42, 0.09), m["stone"], 0.03)
    for x, side in [(-0.52, "left"), (0.52, "right")]:
        add_quad_cylinder(f"mail_post_{side}", (x, 0.06, 0.58), 0.14, 0.12, 0.62, m["gold"])
    add_quad_box("mail_box", (0, 0, 1.36), (1.88, 0.90, 1.04), m["gold"], 0.12)
    add_quad_box("mail_roof_trim", (0, 0, 1.88), (1.96, 0.96, 0.12), m["stone"], 0.035)
    add_quad_box("mail_slot", (0, -0.44, 1.72), (1.10, 0.08, 0.10), m["screen"], 0.02)
    add_quad_box("envelope", (0, -0.47, 1.28), (1.38, 0.06, 0.72), m["ivory"], 0.02)
    add_quad_box("envelope_fold_left", (-0.31, -0.50, 1.42), (0.74, 0.04, 0.045), m["screen"], 0.01, rot=(0, -0.52, 0))
    add_quad_box("envelope_fold_right", (0.31, -0.50, 1.42), (0.74, 0.04, 0.045), m["screen"], 0.01, rot=(0, 0.52, 0))
    add_quad_cylinder("wax_seal", (0, -0.515, 1.24), 0.12, 0.11, 0.045, m["terracotta"], rot=(math.pi / 2, 0, 0))


def verify_glb_attributes(file_path, asset_id):
    raw = file_path.read_bytes()
    length = struct.unpack_from("<I", raw, 12)[0]
    doc = json.loads(raw[20 : 20 + length])
    if asset_id == "avatar":
        assert len(doc.get("skins", [])) == 1
        anim_names = {a.get("name") for a in doc.get("animations", [])}
        assert {"Idle", "Walk", "Run", "Jump"} <= anim_names
    else:
        assert not doc.get("skins") and not doc.get("animations")
    assert "KHR_draco_mesh_compression" in doc.get("extensionsUsed", [])
    for mesh in doc.get("meshes", []):
        for prim in mesh.get("primitives", []):
            attrs = prim.get("attributes", {})
            assert "TEXCOORD_0" in attrs and "TEXCOORD_1" in attrs


def main():
    maps = build_pbr_textures()
    materials = build_materials(maps)

    bake_img = bpy.data.images.new("baked-lightmap", width=config.bake_size, height=config.bake_size)
    bake_img.colorspace_settings.name = "Non-Color"
    bake_img.filepath_raw = str(root / "textures" / "baked-lightmap.png")
    bake_img.file_format = "PNG"

    records = []
    for asset_id, builder in [
        ("avatar", build_avatar),
        ("gallery", build_gallery),
        ("skills", build_skills),
        ("contact", build_contact),
    ]:
        bpy.ops.object.select_all(action="SELECT")
        bpy.ops.object.delete(use_global=False)
        builder(materials)
        mesh_objects = [o for o in bpy.context.scene.objects if o.type == "MESH"]

        # Bake studio AO onto the non-overlapping Bake (TEXCOORD_1) channel
        bake_ao_cycles(mesh_objects, bake_img, samples=config.samples)

        bpy.ops.object.select_all(action="SELECT")
        triangles = sum(
            sum(len(p.vertices) - 2 for p in o.data.polygons)
            for o in mesh_objects
        )
        quads = sum(sum(1 for p in o.data.polygons if len(p.vertices) == 4) for o in mesh_objects)

        out_file = root / "models" / f"{asset_id}.glb"
        bpy.ops.export_scene.gltf(
            filepath=str(out_file),
            export_format="GLB",
            use_selection=True,
            export_yup=True,
            export_apply=True,
            export_texcoords=True,
            export_normals=True,
            export_tangents=True,
            export_materials="NONE" if config.no_materials else "EXPORT",
            export_skins=asset_id == "avatar",
            export_animations=asset_id == "avatar",
            export_extras=True,
            export_cameras=False,
            export_lights=False,
            export_draco_mesh_compression_enable=True,
            export_draco_mesh_compression_level=6,
            export_draco_position_quantization=14,
            export_draco_normal_quantization=10,
            export_draco_texcoord_quantization=12,
        )
        verify_glb_attributes(out_file, asset_id)
        records.append(
            {
                "id": asset_id,
                "file": f"models/{asset_id}.glb",
                "bytes": out_file.stat().st_size,
                "triangles": triangles,
                "quads": quads,
                "uvChannels": 2,
                "sha256": hashlib.sha256(out_file.read_bytes()).hexdigest(),
                "compression": "draco",
                "units": "metres",
                "up": "+Y",
                "front": "+Z",
            }
        )

    bake_img.save()
    (root / "manifest.json").write_text(
        json.dumps(
            {
                "generator": f"Blender {bpy.app.version_string}",
                "license": "Original project assets; see LICENSE.txt",
                "assets": records,
            },
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    print("ASSET_MANIFEST " + json.dumps(records))


if __name__ == "__main__":
    main()
