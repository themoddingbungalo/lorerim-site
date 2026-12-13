"""
Render one armor set as worn, on a transparent background. Run by render.mjs:

  blender -b --python render.py -- <manifest.json> <set id> <figure index> <out.png>

The pieces are imported with PyNifly onto one armature, the arms are lowered from the bind pose,
shapes textured as bare skin are hidden, and the camera is fitted to what is left.
"""
import json
import math
import sys

import addon_utils
import bpy
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index("--") + 1:]
manifest_path, set_id, figure, out_path = argv[0], argv[1], int(argv[2]), argv[3]
with open(manifest_path, encoding="utf-8") as f:
    manifest = json.load(f)
armor = next(s for s in manifest["sets"] if s["id"] == set_id)
# An item rather than worn armor (a doll): rendered as modelled, no mannequin head.
static = bool(armor.get("static"))

addon_utils.enable("io_scene_nifly", default_set=True, persistent=False)

# Empty scene.
for obj in list(bpy.data.objects):
    bpy.data.objects.remove(obj, do_unlink=True)
scene = bpy.context.scene

# --- Import ---------------------------------------------------------------------------------------
# Each piece gets its own armature, from its own nif's bind pose: pieces whose binds disagree
# (vanilla Chitin's helmet and gloves) are torn apart when made to share one.
for nif in armor["figures"][figure]:
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = None
    bpy.ops.import_scene.pynifly(filepath=nif, rotate_bones_pretty=True, import_collisions=False,
                                 import_tris=False, import_animations=False)
armatures = [o for o in scene.objects if o.type == "ARMATURE"]

# PyNifly's Skyrim shader mixes the nif's emissive colour with a "Glow Map" input that defaults to
# white when the material has no glow map, so any emissive multiplier lit the whole piece grey
# (Daedric came out pale instead of near-black). Without a glow map, emit only the nif's own colour.
for mat in bpy.data.materials:
    if not mat.use_nodes:
        continue
    for node in mat.node_tree.nodes:
        if node.type == "GROUP" and node.node_tree and node.node_tree.name.startswith("SkyrimShader:Default"):
            glow, colour = node.inputs.get("Glow Map"), node.inputs.get("Emission Color")
            if glow and colour and not glow.is_linked:
                glow.default_value = colour.default_value
meshes = [o for o in scene.objects if o.type == "MESH"]

# An item may be modelled lying down (the Hearthfire dolls lie on their backs): "rotate" turns it
# upright, in degrees about X, Y, Z, so it faces the camera like a figure. --rotate x,y,z overrides it.
rotate = armor.get("rotate")
if "--rotate" in argv:
    rotate = [float(v) for v in argv[argv.index("--rotate") + 1].split(",")]
if rotate:
    turn = Matrix.Rotation(math.radians(rotate[2]), 4, "Z") @ Matrix.Rotation(math.radians(rotate[1]), 4, "Y") \
        @ Matrix.Rotation(math.radians(rotate[0]), 4, "X")
    for obj in list(scene.objects):
        if obj.parent is None:
            obj.matrix_world = turn @ obj.matrix_world
    bpy.context.view_layer.update()


def texture_paths(obj):
    paths = []
    for slot in obj.material_slots:
        mat = slot.material
        if not mat or not mat.use_nodes:
            continue
        for node in mat.node_tree.nodes:
            if node.type == "TEX_IMAGE" and node.image:
                paths.append(node.image.filepath.lower().replace("/", "\\"))
    return paths


if "--debug" in argv:
    for obj in meshes:
        print("SHAPE", obj.name, [s.material.name if s.material else None for s in obj.material_slots], texture_paths(obj))
    for arma in armatures:
        print("BONES", arma.name, [b.name for b in arma.data.bones if "arm" in b.name.lower()])

# Shapes with no textures are physics collision bodies (HDT-SMP), never drawn in game. Bare skin
# bundled with an armor (legs under a skirt, arms) is the wearer: drawn as a plain dark mannequin,
# so the armor doesn't float in pieces.
mannequin = bpy.data.materials.new("mannequin")
mannequin.use_nodes = True
bsdf = mannequin.node_tree.nodes["Principled BSDF"]
bsdf.inputs["Base Color"].default_value = (0.004, 0.004, 0.005, 1)
bsdf.inputs["Roughness"].default_value = 0.8
bsdf.inputs["Specular IOR Level"].default_value = 0.15
def to_mannequin(obj):
    for slot in obj.material_slots:
        slot.link = "OBJECT"
        slot.material = mannequin
    if not obj.material_slots:
        obj.data.materials.append(mannequin)
    if "--debug" in argv:
        print("MANNEQUIN", obj.name)


for obj in meshes:
    paths = texture_paths(obj)
    if not paths:
        obj.hide_render = True
    elif any("\\actors\\character\\" in p for p in paths):
        to_mannequin(obj)

# The mannequin wears the vanilla male head, as in game: open helmets and crowns otherwise float
# over an empty collar (Dark Seducer, Akaviri, Ancient Falmer). A piece in the Head slot (Dwarven's
# face mask, Chitin's wrap) replaces the head in game, and the head would poke through it here.
covers_head = (armor.get("coversHead") or [False] * len(armor["figures"]))[figure]
if manifest.get("head") and not covers_head and not static:
    before = set(scene.objects)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = None
    bpy.ops.import_scene.pynifly(filepath=manifest["head"], rotate_bones_pretty=True, import_collisions=False,
                                 import_tris=False, import_animations=False)
    for obj in set(scene.objects) - before:
        if obj.type == "MESH":
            to_mannequin(obj)
            meshes.append(obj)
        elif obj.type == "ARMATURE":
            armatures.append(obj)

# A piece whose skinning doesn't agree with the armature PyNifly builds for it (Nightingale's boots
# are drawn crossed) would be pulled out of place. Unposed, the skin must reproduce the mesh as
# modelled; where it doesn't, the piece is shown as modelled instead.
SKIN_TOLERANCE = 1.0  # game units
ARM = ("upperarm", "forearm", "hand", "finger")  # bone names of the arm chain


def max_skin_error(obj):
    depsgraph = bpy.context.evaluated_depsgraph_get()
    ev = obj.evaluated_get(depsgraph)
    deformed = ev.to_mesh()
    error = max(((ev.matrix_world @ d.co) - (obj.matrix_world @ v.co)).length
                for d, v in zip(deformed.vertices, obj.data.vertices)) if len(obj.data.vertices) else 0.0
    ev.to_mesh_clear()
    return error


bpy.context.view_layer.update()
for obj in meshes:
    skins = [m for m in obj.modifiers if m.type == "ARMATURE"]
    if obj.hide_render or not skins:
        continue
    error = max_skin_error(obj)
    if error > SKIN_TOLERANCE:
        arms = [g.name for g in obj.vertex_groups if any(k in g.name.lower() for k in ARM)]
        print(f"UNSKINNED {obj.name}: skin moves it {error:.1f} units at rest"
              + (f" (it has arm bones {arms[:3]}: it won't follow the arms)" if arms else ""))
        for m in skins:
            obj.modifiers.remove(m)

# --- Pose: arms down ------------------------------------------------------------------------------
# The swing that brings each upper arm down is worked out once, from the first armature that has
# the arm, then applied (about the same shoulder point) to the arm bones of every armature, so the
# gauntlets follow the sleeves.


def arm_bone(name, side):
    n = name.lower()
    return n.endswith(f".{side.lower()}") and any(k in n for k in ARM)


def find(arma, name):
    return next((b for b in arma.pose.bones if b.name.lower() == name.lower()), None)


bpy.context.view_layer.update()
swings = {}
for side in ("L", "R"):
    for arma in armatures:
        upper, fore = find(arma, f"NPC UpperArm.{side}"), find(arma, f"NPC Forearm.{side}")
        if upper and fore:
            head = arma.matrix_world @ upper.head
            direction = (arma.matrix_world @ fore.head - head).normalized()
            out = 1.0 if direction.x > 0 else -1.0
            target = Vector((out * 0.28, 0.0, -1.0)).normalized()
            rot = direction.rotation_difference(target).to_matrix().to_4x4()
            swings[side] = Matrix.Translation(head) @ rot @ Matrix.Translation(-head)
            break

for arma in armatures:
    inv = arma.matrix_world.inverted()
    for side, swing in swings.items():
        for b in arma.pose.bones:
            # Only the top of each arm chain: the bones below it follow.
            if arm_bone(b.name, side) and not (b.parent and arm_bone(b.parent.name, side)):
                b.matrix = inv @ swing @ arma.matrix_world @ b.matrix
    bpy.context.view_layer.update()

# --- Frame ----------------------------------------------------------------------------------------
depsgraph = bpy.context.evaluated_depsgraph_get()
lo = Vector((math.inf,) * 3)
hi = Vector((-math.inf,) * 3)
for obj in meshes:
    if obj.hide_render:
        continue
    ev = obj.evaluated_get(depsgraph)
    mesh = ev.to_mesh()
    for v in mesh.vertices:
        p = ev.matrix_world @ v.co
        lo = Vector(map(min, lo, p))
        hi = Vector(map(max, hi, p))
    ev.to_mesh_clear()
if "--debug" in argv:
    for obj in meshes:
        ev = obj.evaluated_get(depsgraph)
        pts = [ev.matrix_world @ v.co for v in ev.to_mesh().vertices]
        ev.to_mesh_clear()
        if pts:
            print("SIZE", obj.name, obj.hide_render, [round(max(p[k] for p in pts) - min(p[k] for p in pts)) for k in range(3)])
center = (lo + hi) / 2
size = hi - lo

# Skyrim actors face +Y. A three-quarter view from the front left; an item may look down on itself
# instead ("view": the direction to the camera), as a plate of food is best seen from above.
view = Vector(armor.get("view") or (-0.45, 1.0, 0.08)).normalized()
cam_data = bpy.data.cameras.new("cam")
cam_data.lens = 85
cam = bpy.data.objects.new("cam", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
res_x, res_y = (1200, 1200) if static else (900, 1400)
scene.render.resolution_x, scene.render.resolution_y = res_x, res_y
scene.render.resolution_percentage = 100
cam_data.sensor_fit = "VERTICAL"
cam_data.sensor_height = cam_data.sensor_width
fov_y = 2 * math.atan(cam_data.sensor_height / 2 / cam_data.lens)
radius = max(size.z * 0.5, size.x * 0.5 * res_y / res_x, size.y * 0.5 * res_y / res_x) * 1.08
distance = radius / math.tan(fov_y / 2) + max(size.x, size.y) / 2
cam.location = center + view * distance
cam.rotation_euler = (-view).to_track_quat("-Z", "Y").to_euler()
cam_data.clip_end = distance * 4


# --- Light ----------------------------------------------------------------------------------------
def area(name, direction, energy, size_):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = energy
    data.size = size_
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    d = Vector(direction).normalized()
    obj.location = center + d * distance
    obj.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()


h = max(size) if static else size.z  # a flat item still needs light for its width
area("key", (-1.0, 1.0, 0.9), 3.0e6 * (h / 128) ** 2, h * 0.8)
area("fill", (1.0, 0.8, 0.2), 1.2e6 * (h / 128) ** 2, h * 1.2)
area("rim", (0.6, -1.0, 0.6), 3.5e6 * (h / 128) ** 2, h * 0.6)

world = bpy.data.worlds.new("world")
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.16, 0.16, 0.17, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 1.0
scene.world = world

# --- Render ---------------------------------------------------------------------------------------
engines = {e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items}
scene.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in engines else "BLENDER_EEVEE"
scene.render.film_transparent = True
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Base Contrast"
scene.view_settings.exposure = 0.6
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.filepath = out_path
bpy.ops.render.render(write_still=True)
print(f"RENDERED {out_path}")
