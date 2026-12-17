"""
Render one armor set as worn, on a transparent background. Run by render.mjs:

  blender -b --python render.py -- <manifest.json> <set id> <figure index> <out.png>

The pieces are imported with PyNifly onto one armature, the arms are lowered from the bind pose,
shapes textured as bare skin are hidden, and the camera is fitted to what is left.
"""
import json
import math
import os
import re

import numpy as np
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
# A character (stage.mjs "npc"): their own FaceGen head and real skin, not the mannequin.
npc = bool(armor.get("npc"))
# A creature (a pet dog, a mudcrab): its own body and skeleton, no head, no skin tints.
creature = bool(armor.get("creature"))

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
            # A soft-lighting map that is only the placeholder textures\gray.dds (the female vampire
            # boots and gloves) is mixed into the base colour and scattered by PyNifly: a near-black
            # boot came out pale grey. In game it is a faint rim light; leave it out.
            sss = mat.node_tree.nodes.get("Subsurface_Texture")
            if sss and sss.image and os.path.basename(sss.image.filepath.replace("\\", "/")).lower() == "gray.dds":
                for name in ("Subsurface", "Subsurface Str"):
                    socket = node.inputs.get(name)
                    for link in [l for l in mat.node_tree.links if socket and l.to_socket == socket]:
                        mat.node_tree.links.remove(link)
                    if socket:
                        socket.default_value = (0.0, 0.0, 0.0, 1.0)
meshes = [o for o in scene.objects if o.type == "MESH"]

# A creature's coat from its addon's alternate texture sets (stage.mjs "textureSets": shape name ->
# texture paths by slot): each image the nif names for that slot is swapped for the set's.
SLOTS = {"Diffuse": 0, "Normal": 1, "Glow": 2, "RimLighting": 2, "SoftLighting": 2, "HeightMap": 3, "Greyscale": 3,
         "EnvMap": 4, "EnvMask": 5, "FacegenDetail": 6, "InnerLayer": 6, "Specular": 7}
for obj in meshes:
    sets = armor.get("textureSets") or {}
    textures = sets.get(obj.name) or sets.get(obj.name.rsplit(".", 1)[0])  # (Blender's ".001" on a repeated name)
    for slot in obj.material_slots if textures else []:
        mat = slot.material
        if not mat or not mat.use_nodes:
            continue
        for key in [k for k in mat.keys() if k.startswith("BSShaderTextureSet_")]:
            index = SLOTS.get(key[len("BSShaderTextureSet_"):])
            new = index is not None and textures[index]
            if not new:
                continue
            old = mat[key].lower().replace("/", "\\")
            old = old if old.startswith("textures\\") else "textures\\" + old
            for node in mat.node_tree.nodes:
                if node.type == "TEX_IMAGE" and node.image and node.image.filepath.lower().replace("/", "\\").endswith(old):
                    image = bpy.data.images.load(os.path.join(manifest["dataDir"], new), check_existing=True)
                    image.colorspace_settings.name = node.image.colorspace_settings.name
                    node.image = image
                    if "--debug" in argv:
                        print("TEXTURESET", obj.name, key, new)

# A character's race skin (stage.mjs "skinTextures": body part -> texture paths by slot): the game
# draws every skin-shaded shape with its race's skin textures, not those its nif names (Derkeethus's
# body and hands are the human meshes, naming the human textures).
skin_sets = armor.get("skinTextures") or {}
for obj in meshes if skin_sets else []:
    for slot in obj.material_slots:
        mat = slot.material
        shader = getattr(mat, "pyn_shader", None) if mat else None
        if not shader or getattr(shader, "Shader_Type", "") != "Skin_Tint" or not mat.use_nodes:
            continue
        diffuse = mat.get("BSShaderTextureSet_Diffuse", "").lower()
        part = "hands" if "hand" in diffuse else "feet" if ("feet" in diffuse or "foot" in diffuse) else "body"
        textures = skin_sets.get(part) or skin_sets.get("body")
        for key in [k for k in mat.keys() if k.startswith("BSShaderTextureSet_")] if textures else []:
            index = SLOTS.get(key[len("BSShaderTextureSet_"):])
            new = index is not None and textures[index]
            if not new or not mat[key]:
                continue
            old = mat[key].lower().replace("/", "\\")
            old = old if old.startswith("textures\\") else "textures\\" + old
            for node in mat.node_tree.nodes:
                if node.type == "TEX_IMAGE" and node.image and node.image.filepath.lower().replace("/", "\\").endswith(old):
                    image = bpy.data.images.load(os.path.join(manifest["dataDir"], new), check_existing=True)
                    image.colorspace_settings.name = node.image.colorspace_settings.name
                    node.image = image
                    if "--debug" in argv:
                        print("SKINTEXTURE", obj.name, key, new)

# PyNifly loads a texture once and sets its alpha by the first shape that uses it: where an opaque
# shape comes first (the skeever's body), the alpha-tested one sharing it (its whiskers) draws the
# texture's black, as flaps. A creature's alpha-tested shapes get their own copy, with alpha.
for obj in meshes if creature else []:
    for slot in obj.material_slots:
        mat = slot.material
        node = mat and mat.use_nodes and mat.node_tree.nodes.get("Diffuse_Texture")
        if node and node.image and node.image.alpha_mode == "NONE" and \
                any(l.from_node == node and l.from_socket.name == "Alpha" for l in mat.node_tree.links):
            image = bpy.data.images.load(node.image.filepath, check_existing=False)
            image.alpha_mode = "STRAIGHT"
            image.colorspace_settings.name = node.image.colorspace_settings.name
            node.image = image
            if "--debug" in argv:
                print("ALPHA", obj.name, image.filepath)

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
    elif not npc and any("\\actors\\character\\" in p for p in paths):
        to_mannequin(obj)

STRAY = 60.0  # game units from the middle of the head: a head is about 25 across


def drop_stray_vertices(parts):
    """Gore's FaceGen lashes and eye pieces carry vertices about 235 units above the head. They don't
    show in game, but here they stretch the frame and shrink the figure. Drop every vertex further than
    STRAY from the middle of all the head's parts (most of them are the head and hair)."""
    import bmesh
    world = lambda o: np.array([(o.matrix_world @ v.co)[:] for v in o.data.vertices]).reshape(-1, 3)
    mid = np.median(np.concatenate([world(o) for o in parts]), axis=0)
    for obj in parts:
        far = set(np.nonzero(((world(obj) - mid) ** 2).sum(axis=1) > STRAY * STRAY)[0].tolist())
        if not far:
            continue
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.index in far], context="VERTS")
        bm.to_mesh(obj.data)
        bm.free()
        if "--debug" in argv:
            print("STRAY", obj.name, len(far))


# The mannequin wears the vanilla male head, as in game: open helmets and crowns otherwise float
# over an empty collar (Dark Seducer, Akaviri, Ancient Falmer). A piece in the Head slot (Dwarven's
# face mask, Chitin's wrap) replaces the head in game, and the head would poke through it here.
covers_head = (armor.get("coversHead") or [False] * len(armor["figures"]))[figure]
head_nif = armor.get("head") if npc else manifest.get("head")
if head_nif and not covers_head and not static:
    before = set(scene.objects)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = None
    bpy.ops.import_scene.pynifly(filepath=head_nif, rotate_bones_pretty=True, import_collisions=False,
                                 import_tris=False, import_animations=False)
    # Hair under a hood or helmet: the game hides the hair head parts when a worn piece covers the
    # Hair slot (31). stage.mjs names them (`hideHair`); the FaceGen shapes are named after the parts.
    hide_hair = {h.lower() for h in armor.get("hideHair") or []}
    for obj in list(set(scene.objects) - before):
        if obj.type == "MESH" and re.sub(r"\.\d{3}$", "", obj.name).lower() in hide_hair:
            if "--debug" in argv:
                print("HIDEHAIR", obj.name)
            bpy.data.objects.remove(obj, do_unlink=True)
    for obj in set(scene.objects) - before:
        if obj.type == "MESH":
            if not npc:
                to_mannequin(obj)
            meshes.append(obj)
        elif obj.type == "ARMATURE":
            armatures.append(obj)
    if npc:
        drop_stray_vertices([o for o in set(scene.objects) - before if o.type == "MESH"])

# PyNifly's face shader (also used for bare skin, below) mixes 10% of the skin's subsurface map into
# its base colour. In linear light that lifts a dark skin to pale grey and hides face paint (Rayya,
# a Redguard, came out grey-green); light skin barely changes. In game the map only tints the
# scattered light, so leave it out of the base colour.
for group in bpy.data.node_groups:
    if group.name.startswith("SkyrimShader:Face"):
        for link in group.links:
            n = link.to_node
            if (link.from_node.type == "GROUP_INPUT" and link.from_socket.name == "Subsurface"
                    and n.type == "MIX" and n.blend_type == "MIX" and not n.inputs["Factor"].is_linked):
                n.inputs["Factor"].default_value = 0.0

# Hair and brows are drawn from grey textures that the game tints with the character's hair colour,
# baked into the FaceGen head as the shader's hairTintColor. PyNifly reads it but doesn't draw it, so
# it's added here as the game does it: the tint, doubled, weighted by the vertex colour's green
# (lerp(1, tint, green)), multiplied into the texture. The game works on gamma-space colours and
# Blender in linear light, so the weighted tint is raised to the power 2.2 before it is applied.
TINT_SCALE = 2.0


def apply_hair_tint(obj):
    for slot in obj.material_slots:
        mat = slot.material
        shader = getattr(mat, "pyn_shader", None) if mat else None
        if not mat or not mat.use_nodes or not shader or getattr(shader, "Shader_Type", "") != "Hair_Tint":
            continue
        # A set's "hairTint" scales it further, where the studio light shows a dark tint lighter than
        # the game does (Katana's black hair comes out grey-brown at the game's strength).
        tint = [min(1.0, c * TINT_SCALE * (armor.get("hairTint") or 1.0)) for c in shader.hairTintColor]
        if all(c >= 0.999 for c in tint):
            continue
        tree = mat.node_tree
        link = next((l for l in tree.links if l.from_node.name == "Diffuse_Texture" and l.from_socket.name == "Color"
                     and l.to_socket.name == "Diffuse"), None)
        if not link:
            continue
        # lerp(white, tint, vertex green), in gamma space
        weight = tree.nodes.new("ShaderNodeMix")
        weight.data_type = "RGBA"
        weight.inputs[6].default_value = (1, 1, 1, 1)
        weight.inputs[7].default_value = (*tint, 1.0)
        colours = obj.data.color_attributes
        if len(colours):
            vc = tree.nodes.new("ShaderNodeVertexColor")
            vc.layer_name = colours[0].name
            split = tree.nodes.new("ShaderNodeSeparateColor")
            tree.links.new(vc.outputs["Color"], split.inputs["Color"])
            tree.links.new(split.outputs["Green"], weight.inputs["Factor"])
        else:
            weight.inputs["Factor"].default_value = 1.0
        linear = tree.nodes.new("ShaderNodeGamma")
        linear.inputs["Gamma"].default_value = 2.2
        tree.links.new(weight.outputs[2], linear.inputs["Color"])
        mix = tree.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.blend_type = "MULTIPLY"
        mix.inputs["Factor"].default_value = 1.0
        to = link.to_socket
        tree.links.remove(link)
        tree.links.new(tree.nodes["Diffuse_Texture"].outputs["Color"], mix.inputs[6])
        tree.links.new(linear.outputs["Color"], mix.inputs[7])
        tree.links.new(mix.outputs[2], to)
        if "--debug" in argv:
            print("HAIRTINT", obj.name, [round(c, 3) for c in tint], "vertex colours" if len(colours) else "no vertex colours")


# Skin colour. The face is tinted by its FaceGen tint map (the texture set's FacegenDetail slot, which
# PyNifly doesn't wire), the body by the character's skin colour (passed from the NPC record). The
# game blends both the same way, in gamma space: base * base + 2 * tint * base * (1 - base), so a
# tint of 0.5 leaves the base as it is.
def soft_light(mat, tint_texture=None, tint_colour=None, gain=None):
    tree = mat.node_tree
    link = next((l for l in tree.links if l.from_node.name == "Diffuse_Texture" and l.from_socket.name == "Color"
                 and l.to_socket.name == "Diffuse"), None)
    if not link:
        return False
    nodes, links = tree.nodes, tree.links
    def node(kind, **inputs):
        n = nodes.new(kind)
        for k, v in inputs.items():
            n.inputs[k].default_value = v
        return n
    def vmath(op, a, b):
        n = nodes.new("ShaderNodeVectorMath")
        n.operation = op
        for i, x in enumerate((a, b)):
            if isinstance(x, tuple):
                n.inputs[i].default_value = x
            else:
                links.new(x, n.inputs[i])
        return n.outputs[0]
    to = link.to_socket
    base_gamma = node("ShaderNodeGamma", Gamma=1 / 2.2)
    links.new(tree.nodes["Diffuse_Texture"].outputs["Color"], base_gamma.inputs["Color"])
    b = base_gamma.outputs["Color"]
    if tint_texture:
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(tint_texture, check_existing=True)
        tex.image.colorspace_settings.name = "Non-Color"  # the game reads it as is
        uv = tree.nodes.get("UV_Converter")
        if uv:
            links.new(uv.outputs["Vector"], tex.inputs["Vector"])
        t = tex.outputs["Color"]
    else:
        t = tuple(tint_colour)
    bb = vmath("MULTIPLY", b, b)
    tb = vmath("MULTIPLY", t, b)
    rest = vmath("SUBTRACT", (1.0, 1.0, 1.0), b)
    mix = vmath("MULTIPLY", vmath("MULTIPLY", tb, rest), (2.0, 2.0, 2.0))
    out = vmath("ADD", bb, mix)
    if gain:
        out = vmath("MULTIPLY", out, tuple(gain))
    linear = node("ShaderNodeGamma", Gamma=2.2)
    links.new(out, linear.inputs["Color"])
    links.remove(link)
    links.new(linear.outputs["Color"], to)
    return True


def skin_materials(kind):
    for obj in meshes:
        for slot in obj.material_slots:
            mat = slot.material
            shader = getattr(mat, "pyn_shader", None) if mat else None
            if shader and getattr(shader, "Shader_Type", "") == kind and mat.use_nodes and "Diffuse_Texture" in mat.node_tree.nodes:
                yield mat


def face_tint_path(mat):
    """The head's tint map: the path the nif names, read as the game does (a leading "data\" dropped;
    some Easy NPC heads name one), else the tint at the standard FaceGen path for the head (a face
    mod's nif may name its own plugin's tint, which isn't shipped: Lydia DF)."""
    path = mat.get("BSShaderTextureSet_FacegenDetail")
    if path:
        path = path.lower().replace("/", "\\")
        if path.startswith("data\\"):
            path = path[5:]
        path = os.path.join(manifest["dataDir"], path)
        if os.path.exists(path):
            return path
    head = armor.get("head")
    if head and "\\facegeom\\" in head.lower():
        # meshes\actors\character\facegendata\facegeom\<plugin>\<id>.nif ->
        # textures\actors\character\facegendata\facetint\<plugin>\<id>.dds (Sapphire's face mod names an unshipped tint)
        std = re.sub(r"\\facegeom\\", r"\\facetint\\", head, flags=re.I)[:-4] + ".dds"
        std = re.sub(r"\\meshes\\(actors\\character\\facegendata\\)", r"\\textures\\\1", std, flags=re.I)
        if os.path.exists(std):
            return std
    return None


def image_array(image):
    """An image's pixels as the file stores them (gamma space), rows from the bottom, like UVs."""
    a = np.empty(len(image.pixels), dtype=np.float32)
    image.pixels.foreach_get(a)
    return a.reshape(image.size[1], image.size[0], 4)[:, :, :3]


def sample(arr, uvs):
    h, w = arr.shape[:2]
    u = np.clip(((uvs[:, 0] % 1.0) * (w - 1)).astype(int), 0, w - 1)
    v = np.clip(((uvs[:, 1] % 1.0) * (h - 1)).astype(int), 0, h - 1)
    return arr[v, u]


def posed_points(obj):
    """World positions of obj's vertices as drawn: through its skin, posed."""
    ev = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = ev.to_mesh()
    pts = [ev.matrix_world @ v.co for v in mesh.vertices]
    ev.to_mesh_clear()
    return pts


def seam_uvs(obj, keep):
    """UVs of the vertices of obj whose world position (as drawn) passes keep(p)."""
    verts = {i for i, p in enumerate(posed_points(obj)) if keep(p)}
    layer = obj.data.uv_layers.active
    if not layer or not verts:
        return np.empty((0, 2))
    return np.array([layer.data[l.index].uv[:] for l in obj.data.loops if l.vertex_index in verts])


def soft(b, t):
    return b * b + 2 * t * b * (1 - b)


def body_tint():
    """The body's tint and a gain that brings it to the face's colour where they meet. The game tints
    the body with the NPC's skin colour (QNAM) and the head with its tint map, but the two textures
    differ, so they met at a line at the neck. The colour is compared at the seam (the bottom ring of
    the head and the body's skin at the same height) after tinting, and the body is scaled to match."""
    tint = armor.get("skinTint")
    face = next(((o, m) for o in meshes for m in [s.material for s in o.material_slots]
                 if m in set(skin_materials("Face_Tint")) and face_tint_path(m)), None)
    # Skin shapes with a texture to sample (Fish-Smell's tail names one the list doesn't ship).
    bodies = [(o, m) for o in meshes if not o.hide_render for m in [s.material for s in o.material_slots]
              if m in set(skin_materials("Skin_Tint")) and m.node_tree.nodes["Diffuse_Texture"].image]
    if not face or not bodies:
        if "--debug" in argv:
            faces = [(o.name, m.get("BSShaderTextureSet_FacegenDetail"), face_tint_path(m), m.use_nodes and "Diffuse_Texture" in m.node_tree.nodes) for o in meshes for m in [s.material for s in o.material_slots]
                     if m and getattr(getattr(m, "pyn_shader", None), "Shader_Type", "") == "Face_Tint"]
            print("SKINMATCH none: face", bool(face), "bodies", len(bodies), "face-tint shapes", faces)
        return tint, None
    head, face_mat = face
    tint_img = bpy.data.images.load(face_tint_path(face_mat), check_existing=True)
    tint_img.colorspace_settings.name = "Non-Color"
    pts = np.array([p[:] for p in posed_points(head)])
    bottom = pts[:, 2].min()
    ring = pts[pts[:, 2] < bottom + 2.0]
    (x0, y0), (x1, y1) = ring[:, :2].min(0) - 2.0, ring[:, :2].max(0) + 2.0
    near = lambda p, lo, hi: lo <= p.z <= hi and x0 <= p.x <= x1 and y0 <= p.y <= y1
    head_uv = seam_uvs(head, lambda p: near(p, bottom - 1.0, bottom + 2.5))
    face_px = soft(sample(image_array(face_mat.node_tree.nodes["Diffuse_Texture"].image), head_uv),
                   sample(image_array(tint_img), head_uv))
    if not tint:
        tint = list(np.median(sample(image_array(tint_img), head_uv), axis=0))
    body_px = []
    for obj, mat in bodies:
        uv = seam_uvs(obj, lambda p: near(p, bottom - 4.0, bottom + 1.0))
        if len(uv):
            body_px.append(soft(sample(image_array(mat.node_tree.nodes["Diffuse_Texture"].image), uv), np.array(tint)))
    if not body_px:
        # No bare skin at the neck (Calder's armor covers it): match all the skin that shows, his
        # hands, or they stay the grey of the untinted texture. Not a tail: its fur shells (17 of them
        # on a Khajiit) outweigh the skin and are darker, which washed Fish-Smell's arms out to white.
        for obj, mat in [(o, m) for o, m in bodies if "tail" not in o.name.lower()] or bodies:
            uv = seam_uvs(obj, lambda p: True)
            if len(uv):
                body_px.append(soft(sample(image_array(mat.node_tree.nodes["Diffuse_Texture"].image), uv), np.array(tint)))
    if not len(face_px) or not body_px:
        if "--debug" in argv:
            print("SKINMATCH none: face pixels", len(face_px), "body samples", len(body_px))
        return tint, None
    face_out = np.median(face_px, axis=0)
    body_out = np.median(np.concatenate(body_px), axis=0)
    # Kept within reason: a sample of the wrong thing must not wash the body out to white or black.
    gain = [float(min(max(f / max(b, 1e-4), 0.5), 2.0)) for f, b in zip(face_out, body_out)]
    if "--debug" in argv:
        print("SKINMATCH seam", len(face_px), len(body_px[0]), "face", np.round(face_out, 3), "body", np.round(body_out, 3), "gain", np.round(gain, 3))
    return tint, gain


def apply_skin_tint(obj, body, gain):
    for slot in obj.material_slots:
        mat = slot.material
        shader = getattr(mat, "pyn_shader", None) if mat else None
        if not mat or not mat.use_nodes or not shader:
            continue
        kind = getattr(shader, "Shader_Type", "")
        if kind == "Face_Tint" and mat.get("BSShaderTextureSet_FacegenDetail"):
            path = face_tint_path(mat)
            if path and soft_light(mat, tint_texture=path) and "--debug" in argv:
                print("FACETINT", obj.name, path)
        elif kind == "Skin_Tint" and body:
            if soft_light(mat, tint_colour=body, gain=gain) and "--debug" in argv:
                print("SKINTINT", obj.name, [round(c, 3) for c in body])


def shade_like_face():
    """Draw bare skin with the face's shader group and its specular, so the body is lit like the head
    (PyNifly gives the body its default group and a stronger specular, which drew the neck seam)."""
    face = next((m for m in skin_materials("Face_Tint")), None)
    group = face and next((n for n in face.node_tree.nodes if n.type == "GROUP" and n.node_tree.name.startswith("SkyrimShader:Face")), None)
    if not group:
        return
    for mat in skin_materials("Skin_Tint"):
        node = next((n for n in mat.node_tree.nodes if n.type == "GROUP" and n.node_tree.name.startswith("SkyrimShader:")), None)
        if not node or node.node_tree == group.node_tree:
            continue
        links = [(l.from_socket, l.to_socket.name) for l in mat.node_tree.links if l.to_node == node]
        outs = [(l.from_socket.name, l.to_socket) for l in mat.node_tree.links if l.from_node == node]
        values = {i.name: i.default_value for i in node.inputs if hasattr(i, "default_value") and not i.is_linked}
        node.node_tree = group.node_tree
        for name in ("Specular Str", "Glossiness"):
            if name in group.inputs and name in node.inputs:
                node.inputs[name].default_value = group.inputs[name].default_value
        for frm, name in links:
            if name in node.inputs:
                mat.node_tree.links.new(frm, node.inputs[name])
        for name, to in outs:
            if name in node.outputs:
                mat.node_tree.links.new(node.outputs[name], to)
        if "--debug" in argv:
            print("FACESHADER", mat.name)


wearer = list(meshes)  # tinted after posing (below): the weapons hung then aren't skin

# A piece whose skinning doesn't agree with the armature PyNifly builds for it (Nightingale's boots
# are drawn crossed) would be pulled out of place. Unposed, the skin must reproduce the mesh as
# modelled; where it doesn't, the piece is shown as modelled instead.
SKIN_TOLERANCE = 1.0  # game units
POSED_ARM_TOLERANCE = 10.0  # a posed character's gauntlets and sleeves keep their skin up to this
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
    if error > (armor.get("skinTolerance") or SKIN_TOLERANCE * (2.5 if creature else 1)):
        arms = [g.name for g in obj.vertex_groups if any(k in g.name.lower() for k in ARM)]
        # Posed, a piece on the arms drawn as modelled stays where the arms were at rest (Jordis's
        # and Iona's gauntlets floated beside them). Its bones being off the skeleton's is what moves
        # it at rest; posing puts them on the skeleton's (pose.OFF_SKELETON), as the game does.
        if npc and arms and error < POSED_ARM_TOLERANCE:
            print(f"KEPTSKIN {obj.name}: skin moves it {error:.1f} units at rest; posed on the skeleton's bones")
            continue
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
posed = bool(npc and armor.get("anim") and armor.get("skeleton"))
if posed and creature:
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import pose as poses
    master = poses.import_skeleton(armor["skeleton"])
    poses.retarget_creature(master, poses.import_animation(armor["animSkeleton"], armor["anim"], armor.get("animFrame")))
    poses.copy_pose(master, armatures)
elif posed:
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import pose as poses
    master = poses.import_skeleton(armor["skeleton"])
    hk = poses.import_animation(armor["animSkeleton"], armor["anim"], armor.get("animFrame"))
    legs = armor.get("legs") and poses.import_animation(armor["animSkeleton"], armor["legs"], armor.get("legsFrame"))
    parts = [(poses.import_animation(armor["animSkeleton"], p["anim"], p.get("frame")), p["root"]) for p in armor.get("parts") or []]
    poses.retarget(master, hk, legs, armor.get("spread") or 0, parts)
    if armor.get("upright"):
        poses.stand_upright(master, armor["upright"])
    if armor.get("reach"):  # `reach`: degrees both arms swing forward at the shoulder
        poses.reach_forward(master, armor["reach"])
    planted = armor.get("plant") and poses.plant_staff(master, armor["plant"])
    # `light`: one ball of light, or a list (J'zargo's fire in both hands).
    lights = armor.get("light") or []
    lights = lights if isinstance(lights, list) else [lights]
    for light in lights:
        if light.get("at"):
            poses.palm_up(master, light.get("hand", "L"), light["at"])
    poses.apply_node_scales(master, armor["skeleton"], debug="--debug" in argv)
    # Skin's normal maps are model-space (_msn): they hold each point's normal as it is in the rest
    # pose, and Blender doesn't turn them with the bones. A raised or turned arm was then lit as if it
    # still hung at the side, which showed as arms and hands greyer or darker than the face (Camilla's
    # folded arms). On a posed figure the body and hands are lit from their own surface instead; the
    # head keeps its map (it stays close to upright, and the map carries the face's detail).
    for obj in meshes:
        for slot in obj.material_slots:
            mat = slot.material
            group = mat and mat.use_nodes and mat.node_tree.nodes.get("SkyrimShader:Default")
            if not group or "MSN" not in group.inputs or not group.inputs["MSN"].default_value:
                continue
            if getattr(getattr(mat, "pyn_shader", None), "Shader_Type", "") == "Face_Tint":
                continue
            for link in [l for l in mat.node_tree.links if l.to_node == group and l.to_socket.name == "Normal"]:
                mat.node_tree.links.remove(link)
            group.inputs["MSN"].default_value = False
            group.inputs["Normal"].default_value = (0.5, 0.5, 1.0, 1.0)
            if "--debug" in argv:
                print("FLATNORMAL", obj.name, mat.name)
    poses.copy_pose(master, armatures)
    poses.hang_tail(meshes, master, armor.get("tailDroop") or 65.0, debug="--debug" in argv)
    held, arrow = [], []
    if armor.get("weapon") and planted:
        held = poses.hang_weapon(armor["weapon"], master, debug="--debug" in argv, node=planted)
        poses.stand_on_floor(held)
    elif armor.get("weapon"):
        held = poses.hang_weapon(armor["weapon"], master, debug="--debug" in argv,
                              node=poses.weapon_node(master, hk, armor.get("weaponNode") or "WEAPON"))
    if armor.get("arrow"):
        arrow = poses.hang_weapon(armor["arrow"], master, debug="--debug" in argv,
                                  node=poses.weapon_node(master, hk, "WEAPON"))
        poses.draw_string(held, arrow, debug="--debug" in argv)
    if armor.get("weaponLeft"):  # a second weapon, dual wielded: on the SHIELD node like a shield
        held += poses.hang_weapon(armor["weaponLeft"], master, debug="--debug" in argv,
                                  node=poses.weapon_node(master, hk, "SHIELD"))
    if armor.get("shield"):  # a shield from the outfit, on the left forearm
        shield = poses.hang_weapon(armor["shield"], master, debug="--debug" in argv,
                                   node=poses.weapon_node(master, hk, "SHIELD"))
        # `shieldOffset`: [x, y, z] world units to move it by (+Y towards the figure's front): a
        # cuirass drawn over the shield's inner rim (Torvar's).
        if armor.get("shieldOffset"):
            for obj in shield:
                obj.matrix_world.translation += Vector(armor["shieldOffset"])
        held += shield
    for carried in armor.get("sheathed") or []:
        held += poses.hang_weapon(carried["model"], master, debug="--debug" in argv, sheathed=True,
                                  node=poses.weapon_node(master, hk, carried["node"], sheathed=True))
    for light in lights if "--no-light" not in argv else []:
        held += poses.hand_light(master, light.get("hand", "L"), tuple(light.get("colour", (1.0, 0.85, 0.5))),
                                 radius=light.get("radius", 3.0), arcs=light.get("arcs", 0), lift=light.get("lift", 6.0))
    meshes.extend(held + arrow)
# Skin and hair colour, matched at the neck as drawn: posing puts a FaceGen head whose bones aren't
# in their rest pose (Remiel's, Inigo's) on the neck, where the seam is compared.
if npc and not creature:
    bpy.context.view_layer.update()
    shade_like_face()
    body, gain = body_tint()
    for obj in wearer:
        apply_hair_tint(obj)
        apply_skin_tint(obj, body, gain)
for side in ([] if posed else ("L", "R")):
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
            print("SIZE", obj.name, obj.hide_render, [round(max(p[k] for p in pts) - min(p[k] for p in pts)) for k in range(3)], "at", [round(min(p[k] for p in pts)) for k in range(3)])
center = (lo + hi) / 2
size = hi - lo

# Skyrim actors face +Y. A three-quarter view from the front left; an item may look down on itself
# instead ("view": the direction to the camera), as a plate of food is best seen from above.
view = Vector(armor.get("view") or (-0.45, 1.0, 0.08)).normalized()
if "--view" in argv:  # a debugging camera: --view x,y,z
    view = Vector([float(v) for v in argv[argv.index("--view") + 1].split(",")]).normalized()
cam_data = bpy.data.cameras.new("cam")
cam_data.lens = 85
cam = bpy.data.objects.new("cam", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
# A creature is long and low: a landscape frame.
res_x, res_y = (1200, 1200) if static else (1400, 1000) if creature else (900, 1400)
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


# A flat item still needs light for its width; a creature as much as a figure its frame would fit.
h = max(size) if static else radius / 0.54 if creature else size.z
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
