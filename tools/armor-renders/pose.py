"""
Poses for characters (render.py, a set's "anim"): a frame of one of the game's own animations, with
the held weapon, in place of arms down.

The race's full skeleton is imported as a hidden master armature and posed like the animation
(see retarget). Each bone's move (posed world matrix times rest world inverse) is then copied onto
the bones of the same name in every piece's own armature, so armor and head follow, and the weapon
is hung from the node the game holds it on.

World space here is the game's: the character faces +Y, +X is their right, +Z is up, in game units
(a woman is about 125 tall).
"""
import math
import re

import os
import sys
import bpy
from mathutils import Matrix, Vector

def world(arma, pb):
    return arma.matrix_world @ pb.matrix


def import_skeleton(path):
    before = set(bpy.context.scene.objects)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = None
    # Not "pretty": the bones keep the nif's node transforms, which the WEAPON node needs exactly.
    bpy.ops.import_scene.pynifly(filepath=path, rotate_bones_pretty=False, import_collisions=False,
                                 import_tris=False, import_animations=False)
    new = set(bpy.context.scene.objects) - before
    master = next(o for o in new if o.type == "ARMATURE")
    for o in new:
        o.hide_render = True
    return master


def apply_node_scales(master, path, debug=False):
    """Scale the posed skeleton's bones as its nif scales its nodes, each with everything under it, as
    the game does. LoreRim's skeletons by race (Racial Body Morphs) shrink the female hands to 0.85 and
    nudge the shoulders and spine a few percent; PyNifly's import drops node scale, so without this a
    woman's hands are drawn a sixth too big for her wrists (Ysolda, Camilla). Call it once the pose is
    final, before copy_pose: the worn pieces then take the scale with the move."""
    import io_scene_nifly
    addon = os.path.dirname(io_scene_nifly.__file__)
    if addon not in sys.path:
        sys.path.insert(0, addon)
    from pyn.pynifly import NifFile
    for node in NifFile(path).nodes.values():
        scale = node.transform.scale
        bone = master.pose.bones.get(node.blender_name)
        if bone and abs(scale - 1) > 0.005:
            bone.scale = bone.scale * scale
            if debug:
                print("NODESCALE", bone.name, round(scale, 3))
    bpy.context.view_layer.update()


# Game units: a piece's bone this far from the skeleton's is drawn on the skeleton's, as the game does
# (it skins on the skeleton's bones, not the piece's own). Inigo's FaceGen head is 20+ units off;
# Jordis's gauntlets' hand bones 4.5, which spread the fingers off the grip.
OFF_SKELETON = 1.0

# A piece's own physics bones (an SMP skirt's "Skirt 3_00", a cape's): the game hangs them by cloth
# physics, so they fall straight down whatever the hips do.
HANGING = re.compile(r"skirt|cape|cloak|robe|cloth", re.I)


def hang_upright(arma, b):
    """Carry a physics chain's first bone with its parent's move (Serana's skirt with her pelvis), but
    only the parent's turn about the vertical: a cocked hip would otherwise swing the skirt out
    sideways, as one rigid piece. Its children follow it as they are."""
    p = b.parent
    move = world(arma, p) @ (arma.matrix_world @ p.bone.matrix_local).inverted()
    rest = arma.matrix_world @ b.bone.matrix_local
    f = move.to_3x3() @ Vector((0, 1, 0))
    yaw = Matrix.Rotation(math.atan2(-f.x, f.y), 4, "Z")
    m = yaw @ rest.to_3x3().to_4x4()
    m.translation = move @ rest.translation
    b.matrix = arma.matrix_world.inverted() @ m


def copy_pose(master, armatures):
    """Give each armature's bones the master's move for the bone of the same name, parents first."""
    moves, rests = {}, {}
    for b in master.pose.bones:
        rest = master.matrix_world @ master.data.bones[b.name].matrix_local
        moves[b.name] = world(master, b) @ rest.inverted()
        rests[b.name] = rest
    for arma in armatures:
        if arma is master:
            continue
        bones = sorted(arma.pose.bones, key=lambda b: len(b.parent_recursive))
        depth = None
        for b in bones:
            if b.name not in moves:
                if HANGING.search(b.name) and b.parent and b.parent.name in moves:
                    if depth is not None and len(b.parent_recursive) != depth:
                        bpy.context.view_layer.update()
                    depth = len(b.parent_recursive)
                    hang_upright(arma, b)
                continue
            if depth is not None and len(b.parent_recursive) != depth:
                bpy.context.view_layer.update()
            depth = len(b.parent_recursive)
            rest = arma.matrix_world @ arma.data.bones[b.name].matrix_local
            # A piece whose bone is far from the skeleton's (Inigo's FaceGen head has NPC Head at
            # the origin, the mesh offset to match) is drawn by the game on the skeleton's bone:
            # moved there, its own orientation kept.
            off = rests[b.name].translation - rest.translation
            if off.length > OFF_SKELETON:
                rest = Matrix.Translation(off) @ rest
            b.matrix = arma.matrix_world.inverted() @ (moves[b.name] @ rest)
        bpy.context.view_layer.update()


def weapon_node(master, hk=None, name="WEAPON", sheathed=False):
    """Where the game puts a held weapon: the posed WEAPON node (SHIELD for a drawn bow). With an
    animation, the Havok skeleton's own bone (the game drives the node from it), scaled to the
    master's size. A sheathed weapon's node is placed off its parent only, never a hand: an idle with a
    hand resting on the hilt would otherwise carry the sword along when the arm comes from a part."""
    if not hk:
        return world(master, master.pose.bones[name])
    b = next(b for b in hk.pose.bones if b.name.lower() == name.lower())
    # The Havok bone turned as the animation turns it, applied to the nif node's own rest axes (the
    # two skeletons don't agree on the node's axes, only on how far the animation turns it).
    h_rest = hk.matrix_world @ hk.data.bones[b.name].matrix_local
    n_rest = master.matrix_world @ master.data.bones[name].matrix_local
    m = (hk.matrix_world @ b.matrix).to_3x3() @ h_rest.to_3x3().inverted() @ n_rest.to_3x3()
    m = m.to_4x4()
    com = next(b for b in hk.pose.bones if b.name.lower() == "npc com")
    scale = (master.matrix_world @ master.data.bones["NPC COM"].matrix_local).translation.z / \
        (hk.matrix_world @ hk.data.bones[com.name].matrix_local).translation.z
    # Placed off the nearer hand (or its parent) by the animation's offset, so it stays in the hand however the
    # body below was posed (see retarget's legs).
    at = (hk.matrix_world @ b.matrix).translation
    # (A sheathed weapon's node is nearer its own parent, the spine or pelvis, than either hand.)
    hands = [] if sheathed else [x for x in hk.pose.bones if x.name.lower() in ("npc hand.l", "npc hand.r")]
    if b.parent and b.parent.name in master.pose.bones:
        hands.append(b.parent)
    hands = hands or [x for x in hk.pose.bones if x.name.lower() in ("npc hand.l", "npc hand.r")]
    hand = min(hands, key=lambda x: ((hk.matrix_world @ x.matrix).translation - at).length)
    m.translation = world(master, master.pose.bones[hand.name]).translation + \
        (at - (hk.matrix_world @ hand.matrix).translation) * scale
    return m


def hang_weapon(path, master, debug=False, node=None, sheathed=False):
    """Import the weapon and put its root on the node (default the master's posed WEAPON node). Its blood decals are
    hidden, and its scabbard unless it is `sheathed` (carried at the hip or on the back). Returns the visible meshes."""
    before = set(bpy.context.scene.objects)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = None
    bpy.ops.import_scene.pynifly(filepath=path, import_collisions=False, import_tris=False, import_animations=False)
    new = set(bpy.context.scene.objects) - before
    roots = [o for o in new if o.parent is None or o.parent not in new]
    node = node if node is not None else world(master, master.pose.bones["WEAPON"])
    for r in roots:
        r.matrix_world = node @ r.matrix_world
    meshes = []
    for o in new:
        if o.type != "MESH":
            continue
        # Scabbard, blood decals and effects, bounds, and an arrow projectile's flight trail.
        hidden = ("edgeblood", "bloodfx", "bloodlight", "bsbound", "flow", "trail") + (() if sheathed else ("scb",))
        # Blood decals go by many names (ElvenSwordEdge, BloodEffects): also known by their texture.
        bloody = any("\\blood\\" in str(m.get("BSShaderTextureSet_Diffuse", "")).lower().replace("/", "\\")
                     for m in o.data.materials if m)
        if o.name.lower().startswith(hidden) or bloody:
            o.hide_render = True
        else:
            meshes.append(o)
        if debug:
            print("WEAPONSHAPE", o.name, o.hide_render)
    bpy.context.view_layer.update()
    return meshes


# --- A pose from the game's own animations ---------------------------------------------------------
# A set names an animation: "anim" (a .hkx under Data) and "frame" (default its
# last). PyNifly plays it on the game's Havok skeleton; each bone's turn in world space is then put
# on the bone of the same name in the race's nif skeleton (the master above). The nif skeleton has
# nodes the Havok one doesn't (XPMSE's CME nodes between COM and pelvis, for one), which is why the
# animation isn't played on it directly: its keys are relative to the Havok parents.

def import_animation(skeleton_hkx, anim_hkx, frame=None):
    """The Havok skeleton played to one frame of an animation (hidden)."""
    scene = bpy.context.scene
    before = set(scene.objects)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = None
    # Not "pretty": the bones keep the game's own node transforms, which the weapon node needs exactly.
    bpy.ops.import_scene.pynifly_hkx(filepath=skeleton_hkx, rotate_bones_pretty=False)
    hk = next(o for o in set(scene.objects) - before if o.type == "ARMATURE")
    bpy.context.view_layer.objects.active = hk
    hk.select_set(True)
    bpy.ops.import_scene.pynifly_hkx(filepath=anim_hkx)
    # frame: a frame number, or a fraction of the animation (0.5: halfway); default the last.
    if frame is None:
        frame = scene.frame_end
    elif 0 < float(frame) < 1:
        frame = max(1, round(scene.frame_end * float(frame)))
    scene.frame_set(int(frame))
    # Freeze the pose and drop the animation: another animation imported later moves the timeline.
    basis = {pb.name: pb.matrix_basis.copy() for pb in hk.pose.bones}
    hk.animation_data_clear()
    for pb in hk.pose.bones:
        pb.matrix_basis = basis[pb.name]
    for o in set(scene.objects) - before:
        o.hide_render = True
    bpy.context.view_layer.update()
    return hk


def lower_body(hk):
    """The Havok bones below the waist: COM, pelvis and the legs (not the spine and what hangs on it)."""
    names = {"npc com", "npc pelvis"}
    for b in hk.pose.bones:
        chain = [b] + list(b.parent_recursive)
        lowered = [c.name.lower() for c in chain]
        if "npc pelvis" in lowered and not any(n.startswith("npc spine") for n in lowered):
            names.add(b.name.lower())
    return names


def retarget(master, hk, legs=None, spread=0, parts=()):
    """Pose the master like the Havok armature: each shared bone turned as the Havok bone turned (in
    world space), placed where its parent's move puts it, except where the animation moves a bone
    off its parent (the COM, and the weapon node, which a bow draw carries into the left hand).

    With legs (a second Havok armature, playing another animation), the hips and legs come from it
    instead, turned about the vertical so the hips face where the first animation's hips face: a
    draw's upper body on a standing pair of legs. "spread" turns each leg out at the hip by that many
    degrees, the feet kept flat, for a little gap between them.

    parts are (Havok armature, root bone name) pairs: that bone and everything under it posed as in
    another animation, relative to its parent (a spell idle's left arm on a standing body)."""
    hb = {b.name.lower(): b for b in hk.pose.bones}
    h_now = lambda b: hk.matrix_world @ b.matrix
    h_rest = lambda b: hk.matrix_world @ hk.data.bones[b.name].matrix_local
    rest = lambda b: master.matrix_world @ b.matrix_local
    turn = {k: h_now(b).to_3x3() @ h_rest(b).to_3x3().inverted() for k, b in hb.items()}
    com = hb["npc com"]
    scale = rest(master.data.bones["NPC COM"]).translation.z / h_rest(com).translation.z
    com_now = h_now(com).translation
    if legs:
        lb = {b.name.lower(): b for b in legs.pose.bones}
        l_now = lambda b: legs.matrix_world @ b.matrix
        l_rest = lambda b: legs.matrix_world @ legs.data.bones[b.name].matrix_local
        l_turn = {k: l_now(b).to_3x3() @ l_rest(b).to_3x3().inverted() for k, b in lb.items()}
        fwd = lambda t: (t["npc pelvis"] @ Vector((0, 1, 0))).to_2d()
        yaw = fwd(l_turn).angle_signed(fwd(turn))
        spin = Matrix.Rotation(-yaw, 3, "Z")
        for k in lower_body(legs):
            if k in turn:
                turn[k] = spin @ l_turn[k]
        if spread:
            fwd3 = turn["npc pelvis"] @ Vector((0, 1, 0))
            fwd3 = Vector((fwd3.x, fwd3.y, 0)).normalized()
            for side, sign in (("l", 1), ("r", -1)):
                out = Matrix.Rotation(math.radians(sign * spread), 3, fwd3)
                for b in legs.pose.bones:
                    chain = [c.name.lower() for c in [b] + list(b.parent_recursive)]
                    if f"npc thigh.{side}" in chain and f"npc foot.{side}" not in chain and b.name.lower() in turn:
                        turn[b.name.lower()] = out @ turn[b.name.lower()]
        lc = lb["npc com"]
        com_now = h_rest(com).translation + spin @ (l_now(lc).translation - l_rest(lc).translation)
    from_parts = set()
    for part, root in parts:
        pb = {b.name.lower(): b for b in part.pose.bones}
        p_now = lambda b: part.matrix_world @ b.matrix
        p_rest = lambda b: part.matrix_world @ part.data.bones[b.name].matrix_local
        p_turn = lambda b: p_now(b).to_3x3() @ p_rest(b).to_3x3().inverted()
        top = pb[root.lower()]
        parent = top.parent.name.lower()
        anchor = turn[parent] @ p_turn(top.parent).inverted()
        for b in part.pose.bones:
            if root.lower() in [c.name.lower() for c in [b] + list(b.parent_recursive)] and b.name.lower() in turn:
                turn[b.name.lower()] = anchor @ p_turn(b)
                from_parts.add(b.name.lower())

    new = {}
    for bone in sorted(master.data.bones, key=lambda b: len(b.parent_recursive)):
        r = rest(bone)
        move = new[bone.parent.name] @ rest(bone.parent).inverted() if bone.parent else Matrix.Identity(4)
        h = hb.get(bone.name.lower())
        if not h:
            new[bone.name] = move @ r
            continue
        pos = (move @ r).translation
        if h is com:
            pos = r.translation + (com_now - h_rest(h).translation) * scale
        elif (legs and bone.name.lower() in lower_body(legs)) or bone.name.lower() in from_parts:
            pass  # posed from another animation: the main one's offsets don't apply
        elif h.parent and h.parent.name.lower() in {b.name.lower() for b in master.data.bones}:
            # Off its parent by more than the parent's turn explains: take the animation's offset.
            hp = h.parent
            off_now = h_now(h).translation - h_now(hp).translation
            off_rest = turn[hp.name.lower()] @ (h_rest(h).translation - h_rest(hp).translation)
            if (off_now - off_rest).length > 0.5:
                mp = next(b for b in master.data.bones if b.name.lower() == hp.name.lower())
                if mp.name in new:  # (the nif may nest it above its Havok parent: then keep the chain)
                    pos = new[mp.name].translation + off_now * scale
        m = turn[bone.name.lower()].to_4x4() @ r.to_3x3().to_4x4()
        m.translation = pos
        new[bone.name] = m

    depth = None
    for pb in sorted(master.pose.bones, key=lambda b: len(b.parent_recursive)):
        d = len(pb.parent_recursive)
        if depth is not None and d != depth:
            bpy.context.view_layer.update()
        depth = d
        pb.matrix = master.matrix_world.inverted() @ new[pb.name]
    bpy.context.view_layer.update()


def retarget_creature(master, hk):
    """A creature's pose (a dog, a mudcrab): its nif skeleton and the Havok one beside it share bone
    names and rest pose, with no extra nodes in between, so each shared bone simply takes the Havok
    bone's posed place and turn (on the nif bone's own axes); bones the Havok skeleton lacks (the
    nif's root, magic effect nodes) follow their parent."""
    hb = {b.name.lower(): b for b in hk.pose.bones}
    h_now = lambda b: hk.matrix_world @ b.matrix
    h_rest = lambda b: hk.matrix_world @ hk.data.bones[b.name].matrix_local
    rest = lambda b: master.matrix_world @ b.matrix_local
    # Size: rest distances from the root, nif over Havok (1 for the vanilla creatures).
    shared = [(b, hb[b.name.lower()]) for b in master.data.bones if b.name.lower() in hb]
    ratios = sorted(rest(b).translation.length / h_rest(h).translation.length
                    for b, h in shared if h_rest(h).translation.length > 1.0)
    scale = ratios[len(ratios) // 2] if ratios else 1.0
    new = {}
    for bone in sorted(master.data.bones, key=lambda b: len(b.parent_recursive)):
        r = rest(bone)
        h = hb.get(bone.name.lower())
        if not h:
            move = new[bone.parent.name] @ rest(bone.parent).inverted() if bone.parent else Matrix.Identity(4)
            new[bone.name] = move @ r
            continue
        turn = h_now(h).to_3x3() @ h_rest(h).to_3x3().inverted()
        m = (turn @ r.to_3x3()).to_4x4()
        m.translation = h_now(h).translation * scale
        new[bone.name] = m
    depth = None
    for pb in sorted(master.pose.bones, key=lambda b: len(b.parent_recursive)):
        d = len(pb.parent_recursive)
        if depth is not None and d != depth:
            bpy.context.view_layer.update()
        depth = d
        pb.matrix = master.matrix_world.inverted() @ new[pb.name]
    bpy.context.view_layer.update()


def draw_string(bow_meshes, arrow_meshes, bend=12, debug=False):
    """Pull a bow's string back to the arrow's nock. A skinned bow's string is a V whose ends ride
    the limb tips and whose middle hangs on Bow_StringBone1 and 2: moving both bones by the same
    amount carries the middle with them, as the game's bow animation does. The limbs bend back by
    "bend" degrees."""
    bow = next((o for o in bow_meshes if "Bow_StringBone1" in o.vertex_groups), None)
    skin = bow and next((m.object for m in bow.modifiers if m.type == "ARMATURE" and m.object), None)
    if not skin or not arrow_meshes:
        return
    groups = {bow.vertex_groups[n].index for n in ("Bow_StringBone1", "Bow_StringBone2") if n in bow.vertex_groups}
    share = lambda v: sum(g.weight for g in v.groups if g.group in groups)
    mid = [bow.matrix_world @ v.co for v in bow.data.vertices if share(v) > 0.5]
    if not mid:
        return
    # Where the string ties onto a limb it is mostly the limb's, with a little of the string bones'
    # (for the game's small pull): here that little would drag the tie into a wedge, so it goes.
    tied = [v.index for v in bow.data.vertices if 0 < share(v) <= 0.5]
    for g in groups:
        bow.vertex_groups[g].remove(tied)
    mid = sum(mid, Vector()) / len(mid)
    grip = skin.matrix_world @ skin.pose.bones["Bow_MidBone"].head if "Bow_MidBone" in skin.pose.bones else bow.matrix_world.translation
    back = (mid - grip).normalized()
    pts = [o.matrix_world @ v.co for o in arrow_meshes if not o.hide_render for v in o.data.vertices]
    if not pts:
        return
    nock = max(pts, key=lambda p: (p - grip).dot(back))
    delta = nock - mid
    # Bend each limb back toward the string about the bow's own Z axis, at the grip.
    axis = (skin.matrix_world.to_3x3() @ Vector((0, 0, 1))).normalized()
    for name, sign in (("Bow_UpBone1", 1), ("Bow_LoBone1", -1)):
        pb = skin.pose.bones.get(name)
        if pb:
            head = (skin.matrix_world @ pb.matrix).translation
            rot = Matrix.Rotation(math.radians(sign * bend), 4, axis)
            pb.matrix = skin.matrix_world.inverted() @ (Matrix.Translation(head) @ rot @ Matrix.Translation(-head) @ skin.matrix_world @ pb.matrix)
            bpy.context.view_layer.update()
    for name in ("Bow_StringBone1", "Bow_StringBone2"):
        pb = skin.pose.bones.get(name)
        if pb:
            m = skin.matrix_world @ pb.matrix
            m.translation += delta
            pb.matrix = skin.matrix_world.inverted() @ m
    bpy.context.view_layer.update()
    if debug:
        print("STRING pulled", [round(v, 1) for v in delta], "length", round(delta.length, 1))


# --- Placed by hand: a staff planted on the floor --------------------------------------------------
# No animation in the list stands a staff upright on the floor, so for that one thing the right arm
# is solved onto the staff (a two-bone reach, then the fingers closed round the shaft). The rest of
# the body still comes from animations.

def set_world(arma, pb, m):
    pb.matrix = arma.matrix_world.inverted() @ m
    bpy.context.view_layer.update()


def rotate_about(arma, pb, rot, pivot):
    """Turn a bone (and so everything under it) by a world rotation about a world point."""
    swing = Matrix.Translation(pivot) @ rot.to_4x4() @ Matrix.Translation(-pivot)
    set_world(arma, pb, swing @ world(arma, pb))


def stand_upright(master, amount=1.0):
    """Bring the neck back over the base of the spine: a combat or draw pose's forward lean, put on
    standing legs, reads as stooping (Auri, Rayya). The spine turns at its base by `amount` of the
    lean (1: neck straight above the waist); arms, head and what they hold follow."""
    bones = {b.name.lower().split(" [")[0]: b for b in master.pose.bones}
    spine, neck = bones.get("npc spine"), bones.get("npc neck")
    if not spine or not neck:
        return
    base = world(master, spine).translation
    v = world(master, neck).translation - base
    up = Vector((0, 0, 1))
    axis = v.cross(up)
    if axis.length < 1e-6:
        return
    angle = v.angle(up) * amount
    rotate_about(master, spine, Matrix.Rotation(angle, 3, axis.normalized()), base)
    bpy.context.view_layer.update()


def reach_forward(master, degrees):
    """Swing both upper arms forward about the shoulders (about the sideways axis, X: the figure faces
    +Y), the forearms, hands and what they hold following: Vilkas's two-handed axe sat in his coat.
    Both arms turn the same way, so a weapon held in both hands keeps its grip."""
    bones = {b.name.lower().split(" [")[0]: b for b in master.pose.bones}
    rot = Matrix.Rotation(math.radians(degrees), 3, Vector((1, 0, 0)))
    for name in ("npc upperarm.l", "npc upperarm.r"):
        pb = bones.get(name)
        if pb:
            rotate_about(master, pb, rot, world(master, pb).translation)
            bpy.context.view_layer.update()


def point_bone(arma, pb, child, target):
    """Rotate pb about its head so that child's head moves onto the line toward target."""
    head = world(arma, pb).translation
    now = world(arma, child).translation - head
    want = Vector(target) - head
    if now.length < 1e-6 or want.length < 1e-6:
        return
    rotate_about(arma, pb, now.rotation_difference(want).to_matrix(), head)


def two_bone(arma, upper, lower, end, target, pole):
    """Place end's head on target by bending upper and lower, the middle joint toward pole."""
    s = world(arma, upper).translation
    e = world(arma, lower).translation
    w = world(arma, end).translation
    a, b = (e - s).length, (w - e).length
    to = Vector(target) - s
    d = min(to.length, (a + b) * 0.999)
    axis = to.normalized()
    cos_a = max(-1.0, min(1.0, (a * a + d * d - b * b) / (2 * a * d)))
    side = Vector(pole) - axis * axis.dot(Vector(pole))
    side = side.normalized() if side.length > 1e-6 else axis.orthogonal().normalized()
    elbow = s + a * (cos_a * axis + math.sqrt(1 - cos_a * cos_a) * side)
    point_bone(arma, upper, lower, elbow)
    point_bone(arma, lower, end, s + axis * d)


def close_hand(master, side, grip, radius):
    """Bend each finger joint (not the thumb) about the knuckle line until the next joint rests on
    the grip: a cylinder of the given radius along the grip frame's Y axis."""
    pb = master.pose.bones
    origin, axis = grip.translation, (grip.to_3x3() @ Vector((0, 1, 0))).normalized()

    def off_grip(p):
        v = p - origin
        return abs((v - axis * axis.dot(v)).length - radius)

    knuckle = lambda f: pb.get(f"NPC Finger{f}0.{side}")
    if not knuckle(1) or not knuckle(4):
        return
    for finger in (1, 2, 3, 4):
        chain = [b for b in (pb.get(f"NPC Finger{finger}{k}.{side}") for k in range(3)) if b]
        for i, bone in enumerate(chain):
            lateral = (world(master, knuckle(1)).translation - world(master, knuckle(4)).translation).normalized()
            head = world(master, bone).translation
            if i + 1 < len(chain):
                tip = world(master, chain[i + 1]).translation
            else:
                prev = world(master, chain[i - 1]).translation if i else head
                tip = head + (head - prev) * 0.8
            best, best_cost = 0, None
            for deg in range(-100, 101, 5):
                p = (Matrix.Rotation(math.radians(deg), 3, lateral) @ (tip - head)) + head
                cost = off_grip(p) + abs(deg) * 0.002
                if best_cost is None or cost < best_cost:
                    best, best_cost = deg, cost
            if best:
                rotate_about(master, bone, Matrix.Rotation(math.radians(best), 3, lateral), head)


def plant_staff(master, spec):
    """Hold the weapon upright as a staff: the right hand at spec["at"] ([x, y], in front of the
    figure) and height spec["grip"], the forearm level and the wrist straight (the hand carries on
    from the forearm as at rest), the forearm rolled about its own axis until the grip stands upright,
    then the arm swung out spec["swing"] degrees about the shoulder.
    Returns the WEAPON node's frame, made exactly upright, to hang the staff on."""
    pb = master.pose.bones
    upper, fore, hand = pb["NPC UpperArm.R"], pb["NPC Forearm.R"], pb["NPC Hand.R"]
    shoulder = world(master, upper).translation
    a = (world(master, fore).translation - shoulder).length
    b = (world(master, hand).translation - world(master, fore).translation).length
    x, y = spec["at"]
    target = Vector((x, y, spec.get("grip", 90)))
    # The elbow level with the hand, behind it: E = target - b * u, u level, |E - shoulder| = a.
    best = None
    for deg in range(0, 360, 2):
        u = Vector((math.sin(math.radians(deg)), math.cos(math.radians(deg)), 0))
        if u.y < 0.2:  # the forearm points forward, not back past the body
            continue
        elbow = target - u * b
        miss = abs((elbow - shoulder).length - a)
        if best is None or miss < best[0]:
            best = (miss, elbow)
    elbow = best[1]
    point_bone(master, upper, fore, elbow)
    point_bone(master, fore, hand, target)
    # A straight wrist: the hand turned with the forearm exactly as it is at rest.
    rest = lambda bone: master.matrix_world @ master.data.bones[bone.name].matrix_local
    straight = world(master, fore) @ rest(fore).inverted() @ rest(hand)
    straight.translation = world(master, hand).translation
    set_world(master, hand, straight)
    # Roll the forearm about its axis until the grip (the WEAPON node's Y) is as upright as it gets.
    axis = (world(master, hand).translation - world(master, fore).translation).normalized()
    pivot = world(master, fore).translation
    up = Vector((0, 0, 1))
    tilt = lambda: (world(master, pb["WEAPON"]).to_3x3() @ Vector((0, 1, 0))).angle(up)
    best = (tilt(), 0)
    for deg in range(5, 360, 5):
        rotate_about(master, fore, Matrix.Rotation(math.radians(5), 3, axis), pivot)
        best = min(best, (tilt(), deg))
    rotate_about(master, fore, Matrix.Rotation(math.radians(best[1] - 355), 3, axis), pivot)
    # "swing": the whole arm turned out from the shoulder about the vertical, so the forearm stays
    # level, the wrist straight and the staff upright, only further from the body.
    if spec.get("swing"):
        rotate_about(master, upper, Matrix.Rotation(math.radians(-spec["swing"]), 3, "Z"), shoulder)
    node = world(master, pb["WEAPON"])
    close_hand(master, "R", node, spec.get("radius", 1.6))
    # The staff itself stands exactly upright through the grip.
    yaxis = up
    xaxis = (node.to_3x3() @ Vector((1, 0, 0)))
    xaxis = (xaxis - yaxis * xaxis.dot(yaxis)).normalized()
    upright = Matrix((xaxis, yaxis, xaxis.cross(yaxis))).transposed().to_4x4()
    upright.translation = node.translation
    return upright


def stand_on_floor(meshes, floor=0.0):
    """Slide a weapon's objects up or down so its lowest point is on the floor (a staff's foot)."""
    deps = bpy.context.evaluated_depsgraph_get()
    low = min((o.evaluated_get(deps).matrix_world @ v.co).z for o in meshes for v in o.evaluated_get(deps).data.vertices)
    def root(o):
        while o.parent:
            o = o.parent
        return o
    roots = {root(o) for o in meshes}
    for r in roots:
        r.matrix_world = Matrix.Translation((0, 0, floor - low)) @ r.matrix_world
    bpy.context.view_layer.update()


# --- A spell in the hand: a ball of light ---------------------------------------------------------
# The game draws a hand spell as particles, which PyNifly doesn't import: this is drawn instead, a
# glowing core in a soft halo with a light of its colour, above the palm.

def hand_light(master, side, colour=(1.0, 0.85, 0.5), radius=3.0, lift=6.0, energy=3000, arcs=0):
    """A ball of light above a palm: a nearly white core in a halo of the colour. arcs > 0 adds that
    many jagged threads of light around it (lightning), the same every render."""
    centre, normal, _ = palm_frame(master, side)
    at = centre + normal * lift
    out = []
    core = tuple(0.45 * c + 0.55 for c in colour)  # the heart of the light, nearly white
    for name, size, strength, soft, tint in (("orb", radius, 10.0, False, core), ("halo", radius * 2.3, 1.6, True, colour)):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=size, location=at, segments=48, ring_count=24)
        obj = bpy.context.active_object
        obj.name = name
        bpy.ops.object.shade_smooth()
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        nodes, links = mat.node_tree.nodes, mat.node_tree.links
        nodes.clear()
        emit = nodes.new("ShaderNodeEmission")
        emit.inputs["Color"].default_value = (*tint, 1)
        emit.inputs["Strength"].default_value = strength
        result = nodes.new("ShaderNodeOutputMaterial")
        if soft:
            # Bright where the halo faces the camera, fading to nothing at its rim.
            weight = nodes.new("ShaderNodeLayerWeight")
            weight.inputs["Blend"].default_value = 0.5
            fade = nodes.new("ShaderNodeMath")
            fade.operation = "POWER"
            invert = nodes.new("ShaderNodeMath")
            invert.operation = "SUBTRACT"
            invert.inputs[0].default_value = 1.0
            links.new(weight.outputs["Facing"], invert.inputs[1])
            links.new(invert.outputs[0], fade.inputs[0])
            fade.inputs[1].default_value = 2.5
            clear = nodes.new("ShaderNodeBsdfTransparent")
            mix = nodes.new("ShaderNodeMixShader")
            links.new(fade.outputs[0], mix.inputs["Fac"])
            links.new(clear.outputs[0], mix.inputs[1])
            links.new(emit.outputs[0], mix.inputs[2])
            links.new(mix.outputs[0], result.inputs["Surface"])
            if hasattr(mat, "surface_render_method"):
                mat.surface_render_method = "BLENDED"
            else:
                mat.blend_method = "BLEND"
        else:
            links.new(emit.outputs[0], result.inputs["Surface"])
        obj.data.materials.append(mat)
        out.append(obj)
    if arcs:
        out += lightning_arcs(at, radius, colour, arcs)
    light = bpy.data.lights.new("spell", "POINT")
    light.color = colour
    light.energy = energy
    light.shadow_soft_size = radius
    lamp = bpy.data.objects.new("spell", light)
    lamp.location = at
    bpy.context.scene.collection.objects.link(lamp)
    return out


def palm_frame(master, side):
    """The hand's palm: its centre, the direction out of the palm (forward x index-to-little), and
    the direction the fingers point."""
    pb = master.pose.bones
    hand = world(master, pb[f"NPC Hand.{side}"]).translation
    knuckles = [world(master, pb[f"NPC Finger{f}0.{side}"]).translation for f in (1, 2, 3, 4) if pb.get(f"NPC Finger{f}0.{side}")]
    mid = sum(knuckles, Vector()) / len(knuckles)
    fingers = (mid - hand).normalized()
    across = (knuckles[0] - knuckles[-1]).normalized()
    out = fingers.cross(across).normalized()
    if side == "R":
        out = -out
    return (hand + mid) / 2, out, fingers


def palm_up(master, side, at, elbow=(-1, -0.3, -1), reach=(0.3, 1, 0)):
    """Put a hand at a point, palm up, the fingers pointing along reach: a hand offering a spell."""
    pb = master.pose.bones
    hand = pb[f"NPC Hand.{side}"]
    two_bone(master, pb[f"NPC UpperArm.{side}"], pb[f"NPC Forearm.{side}"], hand, Vector(at), elbow)
    _, out, fingers = palm_frame(master, side)
    want_out = Vector((0, 0, 1))
    want_fingers = Vector(reach)
    want_fingers = (want_fingers - want_out * want_fingers.dot(want_out)).normalized()
    have = Matrix((fingers, out, fingers.cross(out))).transposed()
    want = Matrix((want_fingers, want_out, want_fingers.cross(want_out))).transposed()
    rotate_about(master, hand, want @ have.inverted(), world(master, hand).translation)


def lightning_arcs(at, radius, colour, count, seed=7):
    """Thin jagged threads of light from the core outward, each a few kinked segments."""
    import random
    rnd = random.Random(seed)
    curve = bpy.data.curves.new("arcs", "CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = radius * 0.03
    curve.bevel_resolution = 2
    for _ in range(count):
        direction = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized()
        side = direction.orthogonal().normalized()
        steps = 7
        reach = radius * rnd.uniform(2.4, 3.6)
        points = []
        for k in range(steps + 1):
            t = k / steps
            jitter = side * rnd.uniform(-1, 1) * radius * 0.35 * math.sin(math.pi * t) + \
                direction.cross(side) * rnd.uniform(-1, 1) * radius * 0.35 * math.sin(math.pi * t)
            points.append(at + direction * (radius * 0.6 + reach * t) + jitter)
        spline = curve.splines.new("POLY")
        spline.points.add(len(points) - 1)
        for point, co in zip(spline.points, points):
            point.co = (*co, 1)
    obj = bpy.data.objects.new("arcs", curve)
    bpy.context.scene.collection.objects.link(obj)
    mat = bpy.data.materials.new("arcs")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    nodes.clear()
    emit = nodes.new("ShaderNodeEmission")
    emit.inputs["Color"].default_value = (*(0.75 * c + 0.25 for c in colour), 1)
    emit.inputs["Strength"].default_value = 8.0
    result = nodes.new("ShaderNodeOutputMaterial")
    mat.node_tree.links.new(emit.outputs[0], result.inputs["Surface"])
    curve.materials.append(mat)
    bpy.context.view_layer.update()
    return [obj]


def hang_tail(meshes, master, droop=110.0, debug=False):
    """A beast tail whose skin was dropped (its physics bones don't reproduce it at rest) stays as
    modelled, sticking straight out behind. In game, physics lets it hang: carried with the pelvis,
    then bent down evenly along its length, `droop` degrees in all, about its base."""
    tails = [o for o in meshes if o.type == "MESH" and "tail" in o.name.lower()
             and not any(m.type == "ARMATURE" for m in o.modifiers)]
    # A tail still skinned to its tail bones (Derkeethus's) sticks out too: no animation moves those
    # bones. Bake its posed shape, then treat it like the others, from the pelvis's rest frame.
    def tail_weight(o, v):
        names = {g.index: g.name.lower() for g in o.vertex_groups}
        return sum(e.weight for e in v.groups if "tailbone" in names.get(e.group, ""))
    skinned = [o for o in meshes if o.type == "MESH" and any(m.type == "ARMATURE" for m in o.modifiers)
               and any("tailbone" in g.name.lower() for g in o.vertex_groups)]
    if not tails and not skinned:
        return
    pelvis = next((b for b in master.pose.bones if "pelvis" in b.name.lower()), None)
    carry = Matrix()
    if pelvis:
        rest = master.matrix_world @ master.data.bones[pelvis.name].matrix_local
        carry = world(master, pelvis) @ rest.inverted()
    if skinned:
        bpy.context.view_layer.update()
        dg = bpy.context.evaluated_depsgraph_get()
        for o in skinned:
            posed = [v.co.copy() for v in o.evaluated_get(dg).data.vertices]
            if len(posed) != len(o.data.vertices):
                continue
            for m in [m for m in o.modifiers if m.type == "ARMATURE"]:
                o.modifiers.remove(m)
            mw, inv = o.matrix_world, o.matrix_world.inverted()
            for v, c in zip(o.data.vertices, posed):
                v.co = inv @ (carry.inverted() @ (mw @ c))
            tails.append(o)
    # The base and length from the tail itself (a skinned shape may also hold vertices on the body).
    pts = [o.matrix_world @ v.co for o in tails for v in o.data.vertices
           if o not in skinned or tail_weight(o, v) > 0.5]
    front = max(p.y for p in pts)
    near = [p for p in pts if p.y > front - 2.0]
    base = sum(near, Vector()) / len(near)
    length = max(base.y - p.y for p in pts)
    k = math.radians(droop) / length  # curvature: radians per unit along the tail
    for o in tails:
        mw, inv = o.matrix_world, o.matrix_world.inverted()
        for v in o.data.vertices:
            p = mw @ v.co
            s = max(0.0, base.y - p.y)
            a = k * s
            # Straight centre line at s is base - s*Y; bent, it follows an arc down and back.
            centre = base + (Vector((0, -math.sin(a) / k, -(1 - math.cos(a)) / k)) if a else Vector())
            offset = p - (base + Vector((0, -s, 0)))
            bent = centre + Matrix.Rotation(a, 3, "X") @ offset
            v.co = inv @ (carry @ bent)
        o.data.update()
    if debug:
        print(f"TAIL {len(tails)} shapes, base {tuple(round(x, 1) for x in base)}, length {length:.0f}, droop {droop}")
