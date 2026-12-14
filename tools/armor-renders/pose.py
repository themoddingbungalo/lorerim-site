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


def copy_pose(master, armatures):
    """Give each armature's bones the master's move for the bone of the same name, parents first."""
    moves = {}
    for b in master.pose.bones:
        rest = master.matrix_world @ master.data.bones[b.name].matrix_local
        moves[b.name] = world(master, b) @ rest.inverted()
    for arma in armatures:
        if arma is master:
            continue
        bones = sorted(arma.pose.bones, key=lambda b: len(b.parent_recursive))
        depth = None
        for b in bones:
            if b.name not in moves:
                continue
            if depth is not None and len(b.parent_recursive) != depth:
                bpy.context.view_layer.update()
            depth = len(b.parent_recursive)
            rest = arma.matrix_world @ arma.data.bones[b.name].matrix_local
            b.matrix = arma.matrix_world.inverted() @ (moves[b.name] @ rest)
        bpy.context.view_layer.update()


def weapon_node(master, hk=None, name="WEAPON"):
    """Where the game puts a held weapon: the posed WEAPON node (SHIELD for a drawn bow). With an
    animation, the Havok skeleton's own bone (the game drives the node from it), scaled to the
    master's size."""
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
    hands = [x for x in hk.pose.bones if x.name.lower() in ("npc hand.l", "npc hand.r")]
    if b.parent and b.parent.name in master.pose.bones:
        hands.append(b.parent)
    hand = min(hands, key=lambda x: ((hk.matrix_world @ x.matrix).translation - at).length)
    m.translation = world(master, master.pose.bones[hand.name]).translation + \
        (at - (hk.matrix_world @ hand.matrix).translation) * scale
    return m


def hang_weapon(path, master, debug=False, node=None):
    """Import the weapon and put its root on the node (default the master's posed WEAPON node). Its scabbard and blood
    decals are hidden. Returns the weapon's visible meshes."""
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
        # Scabbard, blood decals, bounds, and an arrow projectile's flight trail.
        if o.name.lower().startswith(("scb", "edgeblood", "bsbound", "flow", "trail")):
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
    scene.frame_set(scene.frame_end if frame is None else int(frame))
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


def retarget(master, hk, legs=None, spread=0):
    """Pose the master like the Havok armature: each shared bone turned as the Havok bone turned (in
    world space), placed where its parent's move puts it, except where the animation moves a bone
    off its parent (the COM, and the weapon node, which a bow draw carries into the left hand).

    With legs (a second Havok armature, playing another animation), the hips and legs come from it
    instead, turned about the vertical so the hips face where the first animation's hips face: a
    draw's upper body on a standing pair of legs. "spread" turns each leg out at the hip by that many
    degrees, the feet kept flat, for a little gap between them."""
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
        elif legs and bone.name.lower() in lower_body(legs):
            pass
        elif h.parent and h.parent.name.lower() in {b.name.lower() for b in master.data.bones}:
            # Off its parent by more than the parent's turn explains: take the animation's offset.
            hp = h.parent
            off_now = h_now(h).translation - h_now(hp).translation
            off_rest = turn[hp.name.lower()] @ (h_rest(h).translation - h_rest(hp).translation)
            if (off_now - off_rest).length > 0.5:
                mp = next(b for b in master.data.bones if b.name.lower() == hp.name.lower())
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
