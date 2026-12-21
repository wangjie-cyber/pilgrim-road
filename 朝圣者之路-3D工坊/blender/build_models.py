# -*- coding: utf-8 -*-
"""
朝圣者之路 · ATLAS — Blender 4.2 LTS procedural modelling toolkit
Run:  blender -b -P build_models.py -- [model_id ...]
Exports low-poly stylised GLB models to ./glb/<id>.glb
"""
import bpy, math, os, sys, json
from math import radians

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'glb')
os.makedirs(OUT, exist_ok=True)

# ---------------------------------------------------------------- palette
def _lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
def hexlin(h):
    h = h.lstrip('#')
    return tuple(_lin(int(h[i:i+2], 16) / 255.0) for i in (0, 2, 4))

# name: (hex, roughness, metallic, emissive_hex, emissive_strength)
PALETTE = {
    'ink':       ('#0e1218', 0.86, 0.10, None, 0),
    'slate':     ('#2c3b48', 0.86, 0.08, None, 0),
    'steel':     ('#8ea3b0', 0.42, 0.72, None, 0),
    'silver':    ('#c6d0d6', 0.34, 0.80, None, 0),
    'wood':      ('#5c3e29', 0.95, 0.00, None, 0),
    'wood_lt':   ('#8a623c', 0.94, 0.00, None, 0),
    'canvas':    ('#c2a078', 0.98, 0.00, None, 0),
    'canvas_dk': ('#8a6a4a', 0.98, 0.00, None, 0),
    'cloth':     ('#25343f', 0.96, 0.00, None, 0),
    'cloth_dk':  ('#17222c', 0.96, 0.00, None, 0),
    'teal':      ('#1f4a50', 0.94, 0.00, None, 0),
    'skin':      ('#c99870', 0.90, 0.00, None, 0),
    'skin_dk':   ('#a37450', 0.90, 0.00, None, 0),
    'amber':     ('#ffc46b', 0.45, 0.15, '#ffb04a', 1.1),
    'amber_lt':  ('#ffe2ab', 0.40, 0.00, '#ffd27a', 2.2),
    'cyan':      ('#66f0ff', 0.50, 0.10, '#48d8ee', 0.55),
    'magenta':   ('#ff63d6', 0.55, 0.05, '#e64cc0', 0.45),
    'lime':      ('#a8ff8f', 0.55, 0.05, '#8ce874', 0.35),
    'green':     ('#5f8a5f', 0.95, 0.00, None, 0),
    'green_dk':  ('#32523e', 0.95, 0.00, None, 0),
    'red':       ('#b3261e', 0.84, 0.00, None, 0),
    'red_dk':    ('#7a1512', 0.88, 0.00, None, 0),
    'gold':      ('#e8b04a', 0.34, 0.82, '#e8a23a', 0.25),
    'white':     ('#e8e2d4', 0.90, 0.00, None, 0),
    'snow':      ('#eaf2f8', 0.72, 0.00, None, 0),
    'rock':      ('#4a4f55', 0.95, 0.00, None, 0),
    'rock_dk':   ('#2b2f36', 0.95, 0.00, None, 0),
    'rubber':    ('#15181d', 0.95, 0.00, None, 0),
    'glass':     ('#9fd8e6', 0.15, 0.30, '#7cc8dc', 0.25),
    'orange':    ('#e06a28', 0.72, 0.05, None, 0),
    'olive':     ('#6b7048', 0.94, 0.00, None, 0),
    'water':     ('#3a7a94', 0.22, 0.20, '#2a6a84', 0.2),
    'pink':      ('#ff9ecf', 0.70, 0.00, '#ff8ac4', 0.3),
    'blue':      ('#3f7bd9', 0.62, 0.10, None, 0),
    'yellow':    ('#ffd84a', 0.60, 0.05, '#f0c030', 0.25),
    'chestnut':  ('#8a4b2a', 0.90, 0.00, None, 0),
    'yak':       ('#3a2f2b', 0.96, 0.00, None, 0),
    'adobe':     ('#b0805a', 0.96, 0.00, None, 0),
    'adobe_dk':  ('#8a5f42', 0.96, 0.00, None, 0),
    'straw':     ('#c9a468', 0.98, 0.00, None, 0),
}

_mat_cache = {}
def get_mat(name):
    if name in _mat_cache:
        return _mat_cache[name]
    hexc, rough, metal, em, es = PALETTE[name]
    m = bpy.data.materials.new('M_' + name)
    m.use_nodes = True
    m.use_backface_culling = False
    b = m.node_tree.nodes.get('Principled BSDF')
    r, g, bl = hexlin(hexc)
    b.inputs['Base Color'].default_value = (r, g, bl, 1.0)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if em:
        er, eg, eb = hexlin(em)
        b.inputs['Emission Color'].default_value = (er, eg, eb, 1.0)
        b.inputs['Emission Strength'].default_value = es
    _mat_cache[name] = m
    return m

def reset():
    _mat_cache.clear()
    bpy.ops.wm.read_factory_settings(use_empty=True)

def _finish(ob, name, mat, loc, rot, scale, parent, bevel, smooth):
    ob.name = name
    if ob.data:
        ob.data.name = name
    if parent is not None:
        ob.parent = parent
    ob.location = loc
    ob.rotation_euler = (radians(rot[0]), radians(rot[1]), radians(rot[2]))
    if scale != (1, 1, 1):
        ob.scale = scale
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.select_all(action='DESELECT')
        ob.select_set(True)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    ob.data.materials.append(get_mat(mat))
    if smooth:
        for p in ob.data.polygons:
            p.use_smooth = True
    if bevel and bevel > 0:
        md = ob.modifiers.new('bevel', 'BEVEL')
        md.width = bevel
        md.segments = 1
        md.limit_method = 'ANGLE'
        md.angle_limit = radians(42)
    return ob

def empty(name, loc=(0, 0, 0), rot=(0, 0, 0), parent=None):
    ob = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(ob)
    if parent is not None:
        ob.parent = parent
    ob.location = loc
    ob.rotation_euler = (radians(rot[0]), radians(rot[1]), radians(rot[2]))
    ob.empty_display_size = 0.1
    return ob

def box(name, size, loc=(0, 0, 0), mat='slate', rot=(0, 0, 0), bevel=0.03, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0))
    ob = bpy.context.active_object
    return _finish(ob, name, mat, loc, rot, (size[0], size[1], size[2]), parent, bevel, False)

def cyl(name, r, h, loc=(0, 0, 0), mat='steel', rot=(0, 0, 0), verts=10, r2=None, bevel=0.02, parent=None, smooth=False):
    r2 = r if r2 is None else r2
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=h, location=(0, 0, 0))
    ob = bpy.context.active_object
    return _finish(ob, name, mat, loc, rot, (1, 1, 1), parent, bevel, smooth)

def cone(name, r, h, loc=(0, 0, 0), mat='canvas', rot=(0, 0, 0), verts=8, r2=0.0, bevel=0.0, parent=None, smooth=False):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=h, location=(0, 0, 0))
    ob = bpy.context.active_object
    return _finish(ob, name, mat, loc, rot, (1, 1, 1), parent, bevel, smooth)

def ico(name, r, loc=(0, 0, 0), mat='rock', subdiv=1, scale=(1, 1, 1), parent=None, rot=(0, 0, 0), smooth=False, bevel=0.0):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdiv, radius=r, location=(0, 0, 0))
    ob = bpy.context.active_object
    return _finish(ob, name, mat, loc, rot, scale, parent, bevel, smooth)

def uv(name, r, loc=(0, 0, 0), mat='skin', seg=10, rings=6, scale=(1, 1, 1), parent=None, rot=(0, 0, 0), smooth=False):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, radius=r, location=(0, 0, 0))
    ob = bpy.context.active_object
    return _finish(ob, name, mat, loc, rot, scale, parent, 0, smooth)

def torus(name, R, r, loc=(0, 0, 0), mat='steel', rot=(0, 0, 0), major=14, minor=6, parent=None, smooth=False):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=major, minor_segments=minor, location=(0, 0, 0))
    ob = bpy.context.active_object
    return _finish(ob, name, mat, loc, rot, (1, 1, 1), parent, 0, smooth)

def plane(name, w, h, loc=(0, 0, 0), mat='amber', rot=(0, 0, 0), parent=None):
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0))
    ob = bpy.context.active_object
    return _finish(ob, name, mat, loc, rot, (w, h, 1), parent, 0, False)

def flag_line(parent, x0, x1, y, z, sag, n, w=0.26, h=0.2, prefix='Flag', cols=None):
    """A sagging string of prayer flags along X at depth y."""
    cols = cols or ['amber', 'cyan', 'magenta', 'lime', 'white']
    out = []
    for i in range(n):
        t = i / max(1, n - 1)
        x = x0 + (x1 - x0) * t
        zz = z - sag * (1 - (2 * t - 1) ** 2)
        f = plane(f'{prefix}{i}', w, h, (x, y, zz - h * 0.5), cols[i % len(cols)], rot=(0, 0, (i % 2 - 0.5) * 8), parent=parent)
        out.append(f)
    return out

# ================================================================ MODELS
# Every model is built facing -Y in Blender (=> +Z forward in glTF / Three.js)

def m_pilgrim():
    root = empty('Pilgrim')
    cloth, dark = 'cloth', 'cloth_dk'
    # legs (pivot at hip)
    for side, sx in (('L', -0.115), ('R', 0.115)):
        leg = empty('Leg' + side, (sx, 0, 0.86), parent=root)
        box('Thigh' + side, (0.155, 0.17, 0.44), (0, 0, -0.22), cloth, parent=leg, bevel=0.035)
        box('Shin' + side, (0.13, 0.145, 0.38), (0, 0.005, -0.60), dark, parent=leg, bevel=0.03)
        box('Boot' + side, (0.155, 0.27, 0.12), (0, -0.045, -0.79), 'ink', parent=leg, bevel=0.03)
    # coat
    cyl('CoatHem', 0.40, 0.30, (0, 0, 0.80), cloth, verts=9, r2=0.30, bevel=0.03, parent=root)
    cyl('Torso', 0.30, 0.62, (0, 0, 1.20), cloth, verts=9, r2=0.215, bevel=0.03, parent=root)
    box('Belt', (0.50, 0.38, 0.075), (0, 0, 0.98), 'amber', parent=root, bevel=0.025)
    box('Buckle', (0.09, 0.05, 0.10), (0, -0.19, 0.98), 'gold', parent=root, bevel=0.02)
    # cape / shoulder
    cyl('Cape', 0.40, 0.30, (0, 0.02, 1.43), dark, verts=9, r2=0.19, bevel=0.035, parent=root)
    torus('Scarf', 0.165, 0.05, (0, 0, 1.585), 'amber', parent=root, major=12, minor=6)
    box('ScarfTail', (0.085, 0.04, 0.34), (-0.13, 0.135, 1.42), 'amber', rot=(12, 0, 6), parent=root, bevel=0.015)
    # head
    ico('Head', 0.155, (0, -0.01, 1.72), 'skin', subdiv=1, scale=(0.96, 0.98, 1.05), parent=root)
    box('EyeL', (0.03, 0.02, 0.022), (-0.055, -0.148, 1.735), 'ink', parent=root, bevel=0)
    box('EyeR', (0.03, 0.02, 0.022), (0.055, -0.148, 1.735), 'ink', parent=root, bevel=0)
    box('Nose', (0.032, 0.04, 0.045), (0, -0.158, 1.70), 'skin_dk', parent=root, bevel=0.01)
    # straw hat
    cyl('HatBrim', 0.43, 0.028, (0, 0, 1.845), 'straw', verts=14, bevel=0.01, parent=root)
    cone('HatTop', 0.30, 0.24, (0, 0, 1.965), 'straw', verts=14, bevel=0.015, parent=root)
    cyl('HatBand', 0.225, 0.05, (0, 0, 1.875), 'cloth_dk', verts=14, bevel=0.012, parent=root)
    ico('HatKnob', 0.035, (0, 0, 2.095), 'amber', subdiv=1, parent=root)
    # backpack (back = +Y)
    box('Pack', (0.36, 0.24, 0.44), (0, 0.24, 1.18), 'canvas_dk', parent=root, bevel=0.045)
    box('PackFlap', (0.38, 0.26, 0.10), (0, 0.24, 1.37), 'wood', parent=root, bevel=0.03)
    cyl('Bedroll', 0.095, 0.42, (0, 0.24, 1.48), 'red', rot=(0, 90, 0), verts=9, bevel=0.02, parent=root)
    box('StrapL', (0.045, 0.035, 0.44), (-0.13, -0.16, 1.22), 'wood', rot=(-8, 0, 0), parent=root, bevel=0.01)
    box('StrapR', (0.045, 0.035, 0.44), (0.13, -0.16, 1.22), 'wood', rot=(-8, 0, 0), parent=root, bevel=0.01)
    box('PackLamp', (0.07, 0.05, 0.09), (0.12, 0.37, 1.20), 'amber', parent=root, bevel=0.015)
    # arms (pivot at shoulder)
    armL = empty('ArmL', (-0.295, 0, 1.47), parent=root)
    box('SleeveL', (0.115, 0.125, 0.38), (0, 0, -0.18), cloth, parent=armL, bevel=0.035)
    ico('HandL', 0.062, (0, 0, -0.40), 'skin', subdiv=1, parent=armL)
    armR = empty('ArmR', (0.295, 0, 1.47), parent=root)
    box('SleeveR', (0.115, 0.125, 0.38), (0, 0, -0.18), cloth, parent=armR, bevel=0.035)
    ico('HandR', 0.062, (0, 0, -0.40), 'skin', subdiv=1, parent=armR)
    # staff parented to right arm, hanging from hand
    staff = empty('Staff', (0, 0, -0.40), parent=armR)
    cyl('StaffPole', 0.022, 1.62, (0, -0.02, 0.20), 'wood_lt', verts=7, bevel=0.008, parent=staff)
    torus('StaffRing', 0.045, 0.014, (0.055, -0.02, 0.92), 'gold', rot=(90, 0, 0), major=10, minor=5, parent=staff)
    box('LanternBody', (0.105, 0.105, 0.14), (0.085, -0.02, 0.82), 'amber', parent=staff, bevel=0.02)
    box('LanternCore', (0.075, 0.075, 0.10), (0.085, -0.02, 0.82), 'amber_lt', parent=staff, bevel=0.01)
    cone('LanternCap', 0.10, 0.075, (0.085, -0.02, 0.93), 'ink', verts=6, parent=staff, bevel=0.01)
    box('LanternBase', (0.10, 0.10, 0.03), (0.085, -0.02, 0.74), 'ink', parent=staff, bevel=0.008)

def m_companion():
    root = empty('Companion')
    cloth, dark = 'teal', 'cloth_dk'
    for side, sx in (('L', -0.11), ('R', 0.11)):
        leg = empty('Leg' + side, (sx, 0, 0.84), parent=root)
        box('Thigh' + side, (0.15, 0.16, 0.42), (0, 0, -0.21), cloth, parent=leg, bevel=0.035)
        box('Boot' + side, (0.15, 0.26, 0.13), (0, -0.04, -0.78), 'ink', parent=leg, bevel=0.03)
    cyl('Robe', 0.42, 0.34, (0, 0, 0.78), cloth, verts=9, r2=0.30, bevel=0.035, parent=root)
    cyl('Torso', 0.30, 0.64, (0, 0, 1.18), cloth, verts=9, r2=0.20, bevel=0.03, parent=root)
    box('Sash', (0.52, 0.40, 0.075), (0, 0, 0.98), 'cyan', parent=root, bevel=0.025)
    box('SashTail', (0.09, 0.04, 0.40), (0.14, -0.19, 0.76), 'cyan', rot=(8, 0, -8), parent=root, bevel=0.015)
    # hooded head
    ico('Head', 0.16, (0, -0.01, 1.68), 'skin', subdiv=1, scale=(0.96, 0.98, 1.02), parent=root)
    uv('Hood', 0.235, (0, 0.035, 1.70), dark, seg=10, rings=6, scale=(1.0, 1.02, 1.12), parent=root)
    uv('HoodBack', 0.20, (0, 0.14, 1.50), dark, seg=8, rings=5, scale=(1.0, 0.8, 0.9), parent=root)
    box('EyeL', (0.03, 0.02, 0.022), (-0.055, -0.152, 1.70), 'ink', parent=root, bevel=0)
    box('EyeR', (0.03, 0.02, 0.022), (0.055, -0.152, 1.70), 'ink', parent=root, bevel=0)
    torus('Scarf', 0.17, 0.052, (0, 0, 1.54), 'cyan', parent=root, major=12, minor=6)
    box('ScarfFront', (0.24, 0.05, 0.12), (0, -0.17, 1.44), 'cyan', rot=(-14, 0, 0), parent=root, bevel=0.02)
    # arms
    armL = empty('ArmL', (-0.285, 0, 1.43), parent=root)
    box('SleeveL', (0.115, 0.12, 0.38), (0, 0, -0.18), cloth, parent=armL, bevel=0.035)
    ico('HandL', 0.06, (0, 0, -0.40), 'skin', subdiv=1, parent=armL)
    armR = empty('ArmR', (0.285, 0, 1.43), parent=root)
    box('SleeveR', (0.115, 0.12, 0.30), (0, -0.03, -0.15), cloth, rot=(-32, 0, 0), parent=armR, bevel=0.035)
    ico('HandR', 0.06, (0, -0.17, -0.27), 'skin', subdiv=1, parent=armR)
    # prayer wheel held in right hand
    wheel = empty('Wheel', (0, -0.17, -0.20), parent=armR)
    cyl('WheelHandle', 0.022, 0.34, (0, 0, -0.08), 'wood', verts=7, bevel=0.008, parent=wheel)
    cyl('WheelDrum', 0.085, 0.17, (0, 0, 0.13), 'gold', verts=12, bevel=0.02, parent=wheel)
    cyl('WheelBand', 0.092, 0.035, (0, 0, 0.13), 'red', verts=12, bevel=0.008, parent=wheel)
    cone('WheelCap', 0.07, 0.07, (0, 0, 0.25), 'gold', verts=8, parent=wheel, bevel=0.01)
    ico('WheelTip', 0.028, (0, 0, 0.30), 'cyan', subdiv=1, parent=wheel)

def m_horse():
    root = empty('Horse')
    coat, dark, acc = 'chestnut', 'ink', 'amber'
    # body
    box('Body', (0.50, 1.30, 0.56), (0, 0.05, 1.08), coat, bevel=0.10, parent=root)
    box('Chest', (0.46, 0.36, 0.58), (0, -0.58, 1.08), coat, bevel=0.10, parent=root)
    box('Rump', (0.48, 0.34, 0.56), (0, 0.60, 1.10), coat, bevel=0.10, parent=root)
    # neck + head
    box('Neck', (0.26, 0.32, 0.72), (0, -0.74, 1.46), coat, rot=(-32, 0, 0), bevel=0.07, parent=root)
    box('Head', (0.23, 0.48, 0.25), (0, -0.98, 1.80), coat, rot=(-24, 0, 0), bevel=0.06, parent=root)
    box('Muzzle', (0.19, 0.20, 0.17), (0, -1.20, 1.72), 'skin_dk', rot=(-24, 0, 0), bevel=0.045, parent=root)
    box('Mane', (0.07, 0.20, 0.62), (0, -0.62, 1.62), dark, rot=(-32, 0, 0), bevel=0.025, parent=root)
    for sx in (-0.085, 0.085):
        cone('Ear' + ('L' if sx < 0 else 'R'), 0.055, 0.16, (sx, -0.86, 2.0), coat, rot=(-10, 0, 0), verts=5, parent=root)
        box('Eye' + ('L' if sx < 0 else 'R'), (0.025, 0.045, 0.045), (sx * 1.15, -1.02, 1.86), dark, bevel=0, parent=root)
    # saddle + blanket
    box('Blanket', (0.62, 0.70, 0.05), (0, 0.06, 1.365), acc, bevel=0.02, parent=root)
    box('Saddle', (0.46, 0.50, 0.12), (0, 0.06, 1.43), 'red_dk', bevel=0.05, parent=root)
    box('SaddleSeat', (0.34, 0.30, 0.08), (0, 0.02, 1.50), 'ink', bevel=0.03, parent=root)
    box('BagL', (0.14, 0.34, 0.30), (-0.34, 0.10, 1.18), 'canvas_dk', bevel=0.04, parent=root)
    box('BagR', (0.14, 0.34, 0.30), (0.34, 0.10, 1.18), 'canvas_dk', bevel=0.04, parent=root)
    # tail
    tail = empty('Tail', (0, 0.78, 1.22), parent=root)
    box('TailHair', (0.11, 0.12, 0.62), (0, 0.05, -0.30), dark, rot=(12, 0, 0), bevel=0.035, parent=tail)
    # legs
    for side, sx in (('L', -0.18), ('R', 0.18)):
        for end, sy, nm in (('F', -0.44, 'LegF' + side), ('B', 0.46, 'LegB' + side)):
            leg = empty(nm, (sx, sy, 0.86), parent=root)
            box('Upper', (0.145, 0.17, 0.46), (0, 0, -0.23), coat, bevel=0.04, parent=leg)
            box('Lower', (0.105, 0.12, 0.42), (0, 0.01, -0.62), coat, bevel=0.03, parent=leg)
            box('Hoof', (0.13, 0.15, 0.10), (0, 0, -0.84), dark, bevel=0.02, parent=leg)

def m_yak():
    root = empty('Yak')
    coat, dark = 'yak', 'ink'
    box('Body', (0.66, 1.36, 0.66), (0, 0.05, 0.98), coat, bevel=0.14, parent=root)
    box('Hump', (0.56, 0.50, 0.26), (0, -0.34, 1.36), coat, bevel=0.10, parent=root)
    box('Skirt', (0.74, 1.10, 0.30), (0, 0.05, 0.68), coat, bevel=0.08, parent=root)
    box('Head', (0.34, 0.42, 0.34), (0, -0.80, 1.08), coat, bevel=0.08, parent=root)
    box('Snout', (0.24, 0.20, 0.22), (0, -1.02, 1.00), 'slate', bevel=0.06, parent=root)
    for sx, side in ((-1, 'L'), (1, 'R')):
        cyl('HornA' + side, 0.05, 0.30, (sx * 0.22, -0.78, 1.30), 'white', rot=(0, sx * 62, 0), verts=6, r2=0.028, parent=root)
        cyl('HornB' + side, 0.032, 0.22, (sx * 0.42, -0.80, 1.44), 'white', rot=(0, sx * 10, 0), verts=6, r2=0.008, parent=root)
        box('Eye' + side, (0.03, 0.05, 0.04), (sx * 0.17, -0.97, 1.14), dark, bevel=0, parent=root)
        box('Ear' + side, (0.14, 0.06, 0.07), (sx * 0.28, -0.74, 1.16), coat, rot=(0, 0, sx * -20), bevel=0.02, parent=root)
    box('Yoke', (0.50, 0.10, 0.10), (0, -0.52, 1.28), 'red', bevel=0.03, parent=root)
    ico('Bell', 0.08, (0, -0.60, 1.14), 'gold', subdiv=1, parent=root)
    tail = empty('Tail', (0, 0.74, 1.10), parent=root)
    box('TailHair', (0.14, 0.14, 0.56), (0, 0.06, -0.26), dark, rot=(10, 0, 0), bevel=0.04, parent=tail)
    ico('Tassel', 0.09, (0, 0.10, -0.58), 'red', subdiv=1, parent=tail)
    for side, sx in (('L', -0.24), ('R', 0.24)):
        for nm, sy in (('LegF' + side, -0.42), ('LegB' + side, 0.44)):
            leg = empty(nm, (sx, sy, 0.70), parent=root)
            box('Upper', (0.19, 0.21, 0.36), (0, 0, -0.18), coat, bevel=0.05, parent=leg)
            box('Hoof', (0.17, 0.19, 0.12), (0, 0, -0.42), dark, bevel=0.03, parent=leg)

def m_bike():
    root = empty('Bike')
    frame = 'teal'
    def wheel(nm, y):
        w = empty(nm, (0, y, 0.345), parent=root)
        torus('Tire', 0.315, 0.045, (0, 0, 0), 'rubber', rot=(0, 90, 0), major=18, minor=6, parent=w)
        torus('Rim', 0.27, 0.018, (0, 0, 0), 'silver', rot=(0, 90, 0), major=18, minor=5, parent=w)
        cyl('Hub', 0.05, 0.10, (0, 0, 0), 'steel', rot=(0, 90, 0), verts=8, parent=w)
        for a in (0, 60, 120):
            box('Spoke', (0.018, 0.53, 0.018), (0, 0, 0), 'silver', rot=(a, 0, 0), bevel=0, parent=w)
        return w
    wheel('WheelF', -0.56)
    wheel('WheelR', 0.56)
    # frame tubes
    box('TopTube', (0.05, 0.80, 0.05), (0, 0.0, 0.86), frame, rot=(-4, 0, 0), bevel=0.015, parent=root)
    box('DownTube', (0.055, 0.92, 0.055), (0, 0.10, 0.60), frame, rot=(40, 0, 0), bevel=0.015, parent=root)
    box('SeatTube', (0.055, 0.06, 0.62), (0, 0.30, 0.70), frame, rot=(-14, 0, 0), bevel=0.015, parent=root)
    box('Fork', (0.05, 0.06, 0.72), (0, -0.50, 0.64), frame, rot=(14, 0, 0), bevel=0.015, parent=root)
    box('ChainStayL', (0.035, 0.56, 0.04), (-0.06, 0.30, 0.36), frame, bevel=0.01, parent=root)
    box('ChainStayR', (0.035, 0.56, 0.04), (0.06, 0.30, 0.36), frame, bevel=0.01, parent=root)
    # handlebar + saddle
    cyl('Stem', 0.03, 0.22, (0, -0.46, 0.99), 'steel', verts=7, parent=root)
    cyl('Handlebar', 0.028, 0.62, (0, -0.46, 1.09), 'steel', rot=(0, 90, 0), verts=7, parent=root)
    for sx in (-0.28, 0.28):
        cyl('Grip', 0.038, 0.13, (sx, -0.46, 1.09), 'ink', rot=(0, 90, 0), verts=7, parent=root)
    box('Saddle', (0.20, 0.34, 0.08), (0, 0.36, 1.02), 'ink', bevel=0.035, parent=root)
    # panniers + rack
    box('Rack', (0.34, 0.50, 0.04), (0, 0.56, 0.76), 'steel', bevel=0.012, parent=root)
    box('PannierL', (0.14, 0.36, 0.30), (-0.25, 0.58, 0.60), 'amber', bevel=0.04, parent=root)
    box('PannierR', (0.14, 0.36, 0.30), (0.25, 0.58, 0.60), 'canvas', bevel=0.04, parent=root)
    box('BarBag', (0.30, 0.20, 0.20), (0, -0.62, 0.94), 'canvas_dk', bevel=0.04, parent=root)
    box('FlagPole', (0.025, 0.025, 0.70), (0.24, 0.66, 1.10), 'wood', bevel=0.008, parent=root)
    plane('BikeFlag', 0.26, 0.16, (0.38, 0.66, 1.34), 'amber', parent=root)

def m_oxcart():
    root = empty('OxCart')
    ox = empty('Ox', (0, -1.15, 0), parent=root)
    coat, dark = 'chestnut', 'ink'
    box('Body', (0.62, 1.20, 0.62), (0, 0, 0.92), coat, bevel=0.12, parent=ox)
    box('Hump', (0.50, 0.42, 0.20), (0, -0.36, 1.26), coat, bevel=0.08, parent=ox)
    box('Head', (0.32, 0.40, 0.32), (0, -0.74, 1.06), coat, bevel=0.08, parent=ox)
    box('Snout', (0.22, 0.18, 0.20), (0, -0.95, 1.00), 'skin_dk', bevel=0.06, parent=ox)
    for sx, side in ((-1, 'L'), (1, 'R')):
        cyl('Horn' + side, 0.045, 0.26, (sx * 0.26, -0.72, 1.28), 'white', rot=(0, sx * 70, 0), verts=6, r2=0.02, parent=ox)
        box('Eye' + side, (0.03, 0.05, 0.04), (sx * 0.16, -0.90, 1.12), dark, bevel=0, parent=ox)
    box('Yoke', (0.56, 0.10, 0.10), (0, -0.46, 1.26), 'wood', bevel=0.03, parent=ox)
    for side, sx in (('L', -0.22), ('R', 0.22)):
        for nm, sy in (('LegF' + side, -0.40), ('LegB' + side, 0.40)):
            leg = empty(nm, (sx, sy, 0.66), parent=ox)
            box('Upper', (0.18, 0.20, 0.36), (0, 0, -0.18), coat, bevel=0.05, parent=leg)
            box('Hoof', (0.16, 0.18, 0.12), (0, 0, -0.42), dark, bevel=0.03, parent=leg)
    # shafts
    for sx in (-0.34, 0.34):
        box('Shaft', (0.06, 1.30, 0.07), (sx, 0.30, 0.74), 'wood', rot=(-6, 0, 0), bevel=0.015, parent=root)
    # cart
    box('Bed', (1.12, 1.62, 0.12), (0, 1.30, 0.68), 'wood', bevel=0.03, parent=root)
    box('SideL', (0.07, 1.62, 0.34), (-0.56, 1.30, 0.88), 'wood_lt', bevel=0.025, parent=root)
    box('SideR', (0.07, 1.62, 0.34), (0.56, 1.30, 0.88), 'wood_lt', bevel=0.025, parent=root)
    box('Front', (1.12, 0.07, 0.34), (0, 0.52, 0.88), 'wood_lt', bevel=0.025, parent=root)
    box('Back', (1.12, 0.07, 0.34), (0, 2.08, 0.88), 'wood_lt', bevel=0.025, parent=root)
    # cargo
    ico('SackA', 0.26, (-0.22, 0.95, 0.98), 'canvas', subdiv=1, scale=(1, 1.1, 0.85), parent=root)
    ico('SackB', 0.24, (0.18, 1.25, 0.96), 'canvas_dk', subdiv=1, scale=(1, 1.0, 0.85), parent=root)
    box('Crate', (0.42, 0.44, 0.36), (0.16, 1.72, 0.94), 'wood_lt', rot=(0, 0, 8), bevel=0.035, parent=root)
    cyl('Barrel', 0.18, 0.42, (-0.28, 1.66, 0.98), 'olive', verts=10, bevel=0.03, parent=root)
    cyl('Roll', 0.11, 0.60, (-0.05, 1.32, 1.24), 'red', rot=(0, 90, 12), verts=8, bevel=0.02, parent=root)
    # wheels
    for side, sx in (('L', -0.66), ('R', 0.66)):
        w = empty('Wheel' + side, (sx, 1.36, 0.44), parent=root)
        torus('Rim', 0.40, 0.055, (0, 0, 0), 'wood', rot=(0, 90, 0), major=16, minor=6, parent=w)
        torus('Iron', 0.445, 0.02, (0, 0, 0), 'ink', rot=(0, 90, 0), major=16, minor=5, parent=w)
        cyl('Hub', 0.09, 0.14, (0, 0, 0), 'wood_lt', rot=(0, 90, 0), verts=8, parent=w)
        for a in (0, 45, 90, 135):
            box('Spoke', (0.04, 0.72, 0.04), (0, 0, 0), 'wood_lt', rot=(a, 0, 0), bevel=0.01, parent=w)

def m_trike():
    root = empty('Trike')
    body, roof = 'red', 'canvas'
    # wheels: front + two rear
    wf = empty('WheelF', (0, -0.78, 0.30), parent=root)
    torus('Tire', 0.28, 0.05, (0, 0, 0), 'rubber', rot=(0, 90, 0), major=16, minor=6, parent=wf)
    cyl('Hub', 0.05, 0.10, (0, 0, 0), 'steel', rot=(0, 90, 0), verts=8, parent=wf)
    for a in (0, 60, 120):
        box('Spoke', (0.016, 0.46, 0.016), (0, 0, 0), 'silver', rot=(a, 0, 0), bevel=0, parent=wf)
    for side, sx in (('L', -0.52), ('R', 0.52)):
        w = empty('Wheel' + side, (sx, 0.52, 0.30), parent=root)
        torus('Tire', 0.28, 0.055, (0, 0, 0), 'rubber', rot=(0, 90, 0), major=16, minor=6, parent=w)
        cyl('Hub', 0.055, 0.12, (0, 0, 0), 'steel', rot=(0, 90, 0), verts=8, parent=w)
        for a in (0, 60, 120):
            box('Spoke', (0.016, 0.46, 0.016), (0, 0, 0), 'silver', rot=(a, 0, 0), bevel=0, parent=w)
    # frame + cargo box
    box('Frame', (0.10, 1.40, 0.08), (0, 0.10, 0.46), 'ink', bevel=0.02, parent=root)
    box('CargoBed', (1.10, 0.92, 0.10), (0, 0.58, 0.60), 'wood', bevel=0.025, parent=root)
    box('CargoL', (0.07, 0.92, 0.44), (-0.53, 0.58, 0.86), body, bevel=0.025, parent=root)
    box('CargoR', (0.07, 0.92, 0.44), (0.53, 0.58, 0.86), body, bevel=0.025, parent=root)
    box('CargoBack', (1.10, 0.07, 0.44), (0, 1.02, 0.86), body, bevel=0.025, parent=root)
    box('CargoFront', (1.10, 0.07, 0.44), (0, 0.14, 0.86), body, bevel=0.025, parent=root)
    box('CrateA', (0.44, 0.46, 0.38), (-0.24, 0.40, 0.86), 'canvas_dk', bevel=0.035, parent=root)
    box('CrateB', (0.40, 0.40, 0.30), (0.24, 0.62, 0.82), 'olive', rot=(0, 0, -8), bevel=0.035, parent=root)
    cyl('Can', 0.14, 0.36, (0.26, 0.30, 0.86), 'steel', verts=10, bevel=0.02, parent=root)
    ico('Sack', 0.24, (-0.2, 0.80, 0.98), 'canvas', subdiv=1, scale=(1, 1.05, 0.8), parent=root)
    # front fork + handlebar + seat
    box('Fork', (0.06, 0.06, 0.86), (0, -0.66, 0.62), 'ink', rot=(14, 0, 0), bevel=0.015, parent=root)
    cyl('Handlebar', 0.028, 0.66, (0, -0.72, 1.06), 'steel', rot=(0, 90, 0), verts=7, parent=root)
    for sx in (-0.3, 0.3):
        cyl('Grip', 0.04, 0.13, (sx, -0.72, 1.06), 'ink', rot=(0, 90, 0), verts=7, parent=root)
    box('SeatPost', (0.06, 0.06, 0.30), (0, -0.30, 0.82), 'ink', bevel=0.015, parent=root)
    box('Saddle', (0.34, 0.32, 0.09), (0, -0.30, 1.00), 'ink', bevel=0.04, parent=root)
    # canopy
    for sx, sy in ((-0.5, -0.24), (0.5, -0.24), (-0.5, 1.0), (0.5, 1.0)):
        cyl('Post', 0.03, 1.10, (sx, sy, 1.42), 'wood', verts=6, parent=root)
    box('Roof', (1.24, 1.44, 0.07), (0, 0.38, 1.99), roof, bevel=0.03, parent=root)
    box('RoofTrim', (1.28, 1.48, 0.035), (0, 0.38, 1.94), 'amber', bevel=0.012, parent=root)
    box('FrontBoard', (1.02, 0.05, 0.40), (0, -0.16, 1.28), 'canvas_dk', rot=(8, 0, 0), bevel=0.02, parent=root)
    plane('TrikeFlag', 0.24, 0.15, (0.30, -0.26, 2.12), 'amber', parent=root)
    cyl('FlagPole', 0.018, 0.46, (0.22, -0.26, 2.08), 'wood', verts=6, parent=root)

def m_tractor():
    root = empty('Tractor')
    red, dark, steel = 'red', 'ink', 'steel'
    box('Chassis', (0.62, 1.70, 0.26), (0, 0.05, 0.66), dark, bevel=0.05, parent=root)
    box('Hood', (0.56, 1.06, 0.52), (0, -0.52, 1.02), red, bevel=0.09, parent=root)
    box('Grille', (0.50, 0.06, 0.38), (0, -1.06, 1.00), dark, bevel=0.03, parent=root)
    for i in range(4):
        box('GrilleBar', (0.42, 0.03, 0.04), (0, -1.10, 0.86 + i * 0.09), steel, bevel=0.01, parent=root)
    box('FenderL', (0.20, 0.86, 0.10), (-0.60, 0.42, 1.12), red, rot=(0, -22, 0), bevel=0.04, parent=root)
    box('FenderR', (0.20, 0.86, 0.10), (0.60, 0.42, 1.12), red, rot=(0, 22, 0), bevel=0.04, parent=root)
    # cab
    box('CabBase', (0.72, 0.62, 0.22), (0, 0.42, 0.92), red, bevel=0.05, parent=root)
    for sx, sy in ((-0.32, 0.16), (0.32, 0.16), (-0.32, 0.70), (0.32, 0.70)):
        cyl('CabPost', 0.032, 0.78, (sx, sy, 1.42), dark, verts=6, parent=root)
    box('CabRoof', (0.82, 0.74, 0.08), (0, 0.43, 1.84), red, bevel=0.035, parent=root)
    box('Windshield', (0.58, 0.04, 0.60), (0, 0.14, 1.44), 'glass', rot=(-8, 0, 0), bevel=0.01, parent=root)
    box('Seat', (0.38, 0.34, 0.12), (0, 0.52, 1.14), dark, bevel=0.04, parent=root)
    box('SeatBack', (0.38, 0.10, 0.42), (0, 0.70, 1.36), dark, bevel=0.04, parent=root)
    cyl('Steering', 0.03, 0.44, (0, 0.22, 1.32), dark, rot=(-32, 0, 0), verts=6, parent=root)
    torus('SteerWheel', 0.16, 0.028, (0, 0.10, 1.50), dark, rot=(-58, 0, 0), major=12, minor=5, parent=root)
    # exhaust
    cyl('Exhaust', 0.045, 0.86, (0.28, -0.72, 1.58), steel, verts=7, parent=root)
    cyl('ExhaustTip', 0.06, 0.10, (0.28, -0.72, 2.02), dark, verts=7, parent=root)
    # headlights
    for sx in (-0.18, 0.18):
        cyl('Headlight', 0.075, 0.07, (sx, -1.08, 1.12), 'amber_lt', rot=(90, 0, 0), verts=10, bevel=0.01, parent=root)
    # wheels: big rear, small front
    for side, sx in (('L', -0.62), ('R', 0.62)):
        w = empty('WheelB' + side, (sx, 0.42, 0.62), parent=root)
        torus('Tire', 0.50, 0.14, (0, 0, 0), 'rubber', rot=(0, 90, 0), major=18, minor=7, parent=w)
        cyl('Hub', 0.22, 0.20, (0, 0, 0), 'amber', rot=(0, 90, 0), verts=12, bevel=0.03, parent=w)
        cyl('HubCap', 0.09, 0.24, (0, 0, 0), 'steel', rot=(0, 90, 0), verts=8, parent=w)
        for a in (0, 45, 90, 135):
            box('Lug', (0.22, 0.08, 0.08), (0, 0, 0), 'red', rot=(a, 0, 0), bevel=0.01, parent=w)
        wf = empty('WheelF' + side, (sx * 0.82, -0.74, 0.36), parent=root)
        torus('Tire', 0.28, 0.085, (0, 0, 0), 'rubber', rot=(0, 90, 0), major=14, minor=6, parent=wf)
        cyl('Hub', 0.12, 0.13, (0, 0, 0), 'amber', rot=(0, 90, 0), verts=10, bevel=0.02, parent=wf)
    box('Step', (0.16, 0.40, 0.05), (-0.50, 0.02, 0.66), steel, bevel=0.015, parent=root)

def m_truck():
    root = empty('Truck')
    body, cream, dark = 'slate', 'canvas', 'ink'
    box('Chassis', (1.10, 3.40, 0.16), (0, 0.10, 0.52), dark, bevel=0.04, parent=root)
    # cab
    box('Cab', (1.22, 1.10, 1.02), (0, -1.22, 1.14), body, bevel=0.10, parent=root)
    box('CabRoof', (1.16, 1.00, 0.10), (0, -1.22, 1.68), 'amber', bevel=0.04, parent=root)
    box('Windshield', (1.02, 0.05, 0.50), (0, -1.76, 1.30), 'glass', rot=(8, 0, 0), bevel=0.015, parent=root)
    box('SideWinL', (0.05, 0.56, 0.40), (-0.61, -1.26, 1.32), 'glass', bevel=0.015, parent=root)
    box('SideWinR', (0.05, 0.56, 0.40), (0.61, -1.26, 1.32), 'glass', bevel=0.015, parent=root)
    box('Bumper', (1.26, 0.14, 0.20), (0, -1.80, 0.66), dark, bevel=0.04, parent=root)
    for sx in (-0.40, 0.40):
        cyl('Lamp', 0.085, 0.08, (sx, -1.82, 0.90), 'amber_lt', rot=(90, 0, 0), verts=10, bevel=0.01, parent=root)
    # cargo box
    box('Cargo', (1.34, 2.10, 1.20), (0, 0.52, 1.24), cream, bevel=0.06, parent=root)
    box('CargoStripe', (1.37, 2.13, 0.18), (0, 0.52, 1.50), 'amber', bevel=0.03, parent=root)
    box('CargoRoof', (1.38, 2.14, 0.07), (0, 0.52, 1.86), body, bevel=0.025, parent=root)
    for sy in (-0.30, 0.52, 1.34):
        box('CargoRib', (1.40, 0.06, 1.10), (0, sy, 1.24), 'canvas_dk', bevel=0.015, parent=root)
    # roof rack + cargo
    box('Rack', (0.90, 1.30, 0.06), (0, 0.30, 1.94), dark, bevel=0.02, parent=root)
    box('RackBox', (0.50, 0.50, 0.26), (-0.18, 0.10, 2.10), 'wood_lt', bevel=0.04, parent=root)
    ico('RackBag', 0.22, (0.22, 0.56, 2.06), 'olive', subdiv=1, scale=(1, 1.1, 0.8), parent=root)
    # spare wheel
    torus('Spare', 0.30, 0.085, (0, 1.60, 1.20), 'rubber', rot=(90, 0, 0), major=16, minor=6, parent=root)
    cyl('SpareHub', 0.14, 0.16, (0, 1.60, 1.20), 'steel', rot=(90, 0, 0), verts=10, parent=root)
    # flag
    cyl('FlagPole', 0.022, 1.10, (-0.62, 1.44, 2.10), 'wood', verts=6, parent=root)
    plane('TruckFlag', 0.48, 0.28, (-0.37, 1.44, 2.48), 'amber', rot=(0, 0, -6), parent=root)
    # wheels (3 axles)
    idx = 0
    for sy in (-1.20, 0.10, 1.14):
        for sx in (-0.62, 0.62):
            idx += 1
            w = empty('Wheel%d' % idx, (sx, sy, 0.40), parent=root)
            torus('Tire', 0.30, 0.11, (0, 0, 0), 'rubber', rot=(0, 90, 0), major=16, minor=6, parent=w)
            cyl('Hub', 0.14, 0.16, (0, 0, 0), 'steel', rot=(0, 90, 0), verts=10, bevel=0.02, parent=w)
            cyl('Cap', 0.06, 0.19, (0, 0, 0), 'amber', rot=(0, 90, 0), verts=8, parent=w)

def m_camp():
    root = empty('Camp')
    # ground pad
    cyl('Pad', 2.6, 0.08, (0, 0, -0.04), 'slate', verts=20, bevel=0.03, parent=root)
    # tent
    tent = empty('Tent', (0, 0.3, 0), parent=root)
    cyl('TentBody', 1.42, 1.42, (0, 0, 0.72), 'canvas', verts=4, r2=0.04, rot=(0, 0, 45), bevel=0.02, parent=tent)
    cyl('TentInner', 1.16, 1.18, (0, -0.02, 0.66), 'canvas_dk', verts=4, r2=0.04, rot=(0, 0, 45), bevel=0.015, parent=tent)
    box('Door', (0.52, 0.06, 0.62), (0, -0.84, 0.34), 'ink', rot=(-24, 0, 0), bevel=0.02, parent=tent)
    box('DoorTrim', (0.64, 0.05, 0.08), (0, -0.76, 0.64), 'amber', bevel=0.02, parent=tent)
    box('TentRidge', (0.06, 0.06, 1.24), (0, -0.60, 0.80), 'wood', rot=(-20, 0, 0), bevel=0.015, parent=tent)
    # poles + flag line
    for sx in (-1.55, 1.55):
        cyl('Pole', 0.035, 1.95, (sx, 0.10, 0.98), 'wood', verts=7, bevel=0.01, parent=root)
        ico('PoleTop', 0.06, (sx, 0.10, 1.98), 'amber', subdiv=1, parent=root)
    flag_line(root, -1.42, 1.42, 0.10, 1.72, 0.34, 9, prefix='CampFlag')
    # campfire
    fire = empty('Fire', (1.25, -0.75, 0), parent=root)
    for i in range(9):
        a = i / 9 * math.tau
        ico('Stone%d' % i, 0.15, (math.cos(a) * 0.44, math.sin(a) * 0.44, 0.08), 'rock', subdiv=1, scale=(1.15, 0.95, 0.7), rot=(0, 0, i * 37), parent=fire)
    cyl('LogA', 0.07, 0.60, (0, 0, 0.14), 'wood', rot=(0, 74, 30), verts=6, parent=fire)
    cyl('LogB', 0.07, 0.60, (0, 0, 0.14), 'wood', rot=(0, 74, -40), verts=6, parent=fire)
    cone('Flame1', 0.26, 0.72, (0, 0, 0.46), 'amber', verts=7, parent=fire)
    cone('Flame2', 0.15, 0.48, (0.02, -0.02, 0.42), 'amber_lt', verts=6, parent=fire)
    # crates / supplies
    box('CrateA', (0.50, 0.44, 0.42), (-1.15, -0.62, 0.21), 'wood', rot=(0, 0, 14), bevel=0.04, parent=root)
    box('CrateB', (0.42, 0.38, 0.34), (-1.22, -0.68, 0.60), 'wood_lt', rot=(0, 0, -8), bevel=0.04, parent=root)
    box('CrateC', (0.44, 0.40, 0.34), (-0.72, -0.86, 0.17), 'olive', rot=(0, 0, 24), bevel=0.04, parent=root)
    cyl('Barrel', 0.20, 0.46, (0.48, -0.98, 0.23), 'red_dk', verts=10, bevel=0.03, parent=root)
    cyl('BarrelBand', 0.21, 0.06, (0.48, -0.98, 0.36), 'steel', verts=10, parent=root)
    # lantern post
    cyl('LampPost', 0.04, 1.55, (-0.55, 0.92, 0.78), 'wood', verts=7, parent=root)
    box('LampArm', (0.34, 0.04, 0.04), (-0.40, 0.92, 1.52), 'wood', bevel=0.012, parent=root)
    box('LampBody', (0.14, 0.14, 0.20), (-0.28, 0.92, 1.34), 'amber', bevel=0.025, parent=root)
    box('LampCore', (0.10, 0.10, 0.14), (-0.28, 0.92, 1.34), 'amber_lt', bevel=0.015, parent=root)
    cone('LampCap', 0.13, 0.09, (-0.28, 0.92, 1.48), 'ink', verts=6, parent=root)
    # banner pole with cloth (team name plane added in engine)
    cyl('BannerPole', 0.035, 2.30, (0.95, 1.25, 1.15), 'wood', verts=7, parent=root)
    box('BannerCloth', (0.60, 0.035, 0.90), (0.95, 1.25, 1.62), 'red', bevel=0.01, parent=root)
    box('BannerTrim', (0.62, 0.045, 0.08), (0.95, 1.25, 2.08), 'amber', bevel=0.01, parent=root)

def m_prayerwheel():
    root = empty('PrayerWheel')
    cyl('Base', 0.62, 0.12, (0, 0, 0.06), 'rock_dk', verts=20, bevel=0.03, parent=root)
    cyl('Base2', 0.44, 0.10, (0, 0, 0.17), 'slate', verts=18, bevel=0.03, parent=root)
    cyl('Handle', 0.075, 0.70, (0, 0, 0.58), 'wood', verts=10, bevel=0.02, parent=root)
    torus('HandleRing', 0.10, 0.03, (0, 0, 0.94), 'gold', major=12, minor=5, parent=root)
    drum = empty('Drum', (0, 0, 1.52), parent=root)
    cyl('DrumBody', 0.50, 0.86, (0, 0, 0), 'gold', verts=18, bevel=0.035, parent=drum)
    cyl('DrumBandTop', 0.525, 0.10, (0, 0, 0.34), 'red', verts=18, bevel=0.02, parent=drum)
    cyl('DrumBandMid', 0.53, 0.12, (0, 0, 0.0), 'red_dk', verts=18, bevel=0.02, parent=drum)
    cyl('DrumBandBot', 0.525, 0.10, (0, 0, -0.34), 'red', verts=18, bevel=0.02, parent=drum)
    cyl('DrumCyan', 0.535, 0.035, (0, 0, 0.20), 'cyan', verts=18, bevel=0.008, parent=drum)
    cyl('DrumCyan2', 0.535, 0.035, (0, 0, -0.20), 'cyan', verts=18, bevel=0.008, parent=drum)
    cyl('DrumLid', 0.46, 0.10, (0, 0, 0.47), 'gold', verts=18, bevel=0.025, parent=drum)
    cone('DrumCap', 0.34, 0.26, (0, 0, 0.64), 'gold', verts=14, bevel=0.02, parent=drum)
    ico('DrumTip', 0.09, (0, 0, 0.82), 'amber_lt', subdiv=1, parent=drum)
    # hanging counterweight chain
    chain = empty('Chain', (0.50, 0, 1.24), parent=drum)
    for i in range(5):
        torus('Link%d' % i, 0.035, 0.012, (0.03 * i, 0, -0.05 - i * 0.075), 'steel', rot=(90, 0, i * 40), major=8, minor=4, parent=chain)
    ico('Weight', 0.075, (0.14, 0, -0.44), 'amber', subdiv=1, parent=chain)
    # mantra-style studs around the drum
    for i in range(10):
        a = i / 10 * math.tau
        box('Stud%d' % i, (0.07, 0.07, 0.10), (math.cos(a) * 0.51, math.sin(a) * 0.51, 0.0), 'amber_lt', rot=(0, 0, math.degrees(a)), bevel=0.015, parent=drum)

def m_manistone():
    root = empty('ManiStone')
    stones = [
        (0, 0, 0.20, 0.52, 'rock', (1.2, 1.0, 0.62)),
        (0.22, 0.08, 0.50, 0.34, 'rock_dk', (1.1, 0.9, 0.7)),
        (-0.24, -0.04, 0.46, 0.30, 'rock', (1.0, 1.1, 0.72)),
        (0.02, 0.0, 0.72, 0.26, 'white', (1.1, 0.95, 0.66)),
        (-0.06, 0.05, 0.92, 0.19, 'rock', (1.0, 1.0, 0.7)),
        (0.30, -0.22, 0.14, 0.20, 'rock_dk', (1.0, 1.0, 0.6)),
        (-0.34, 0.18, 0.12, 0.17, 'rock', (1.0, 0.9, 0.62)),
    ]
    for i, (x, y, z, r, m, sc) in enumerate(stones):
        ico('Stone%d' % i, r, (x, y, z), m, subdiv=1, scale=sc, rot=(i * 23, i * 41, i * 17), parent=root)
    box('Paint', (0.26, 0.03, 0.10), (0.02, -0.245, 0.72), 'red', bevel=0.01, parent=root)
    cyl('Post', 0.03, 1.60, (-0.30, 0.12, 0.80), 'wood', verts=6, parent=root)
    for i in range(4):
        plane('ManiFlag%d' % i, 0.22, 0.17, (-0.19 + i * 0.20, 0.12, 1.36 - i * 0.045), ['amber', 'cyan', 'magenta', 'lime'][i], rot=(0, 0, 4), parent=root)

def m_pine():
    root = empty('Pine')
    cyl('Trunk', 0.16, 1.5, (0, 0, 0.75), 'wood', verts=7, r2=0.10, bevel=0.02, parent=root)
    cone('Tier1', 1.10, 1.55, (0, 0, 1.75), 'green_dk', verts=8, bevel=0.02, parent=root)
    cone('Tier2', 0.86, 1.35, (0, 0, 2.55), 'green', verts=8, bevel=0.02, parent=root)
    cone('Tier3', 0.60, 1.15, (0, 0, 3.30), 'green_dk', verts=8, bevel=0.02, parent=root)
    cone('Tier4', 0.34, 0.85, (0, 0, 3.92), 'green', verts=8, bevel=0.015, parent=root)

def m_rock():
    root = empty('Rock')
    ico('R1', 0.62, (0, 0, 0.34), 'rock', subdiv=1, scale=(1.2, 1.0, 0.8), rot=(10, 20, 30), parent=root)
    ico('R2', 0.38, (0.58, 0.14, 0.22), 'rock_dk', subdiv=1, scale=(1.0, 1.1, 0.75), rot=(30, 10, 60), parent=root)
    ico('R3', 0.26, (-0.48, -0.20, 0.16), 'rock', subdiv=1, scale=(1.1, 1.0, 0.7), rot=(0, 40, 10), parent=root)

def m_lantern_post():
    root = empty('LanternPost')
    cyl('Base', 0.16, 0.16, (0, 0, 0.08), 'rock', verts=8, bevel=0.03, parent=root)
    cyl('Post', 0.055, 2.5, (0, 0, 1.35), 'wood', verts=7, r2=0.045, bevel=0.012, parent=root)
    box('Arm', (0.56, 0.06, 0.06), (0.22, 0, 2.52), 'wood', bevel=0.015, parent=root)
    box('LampBody', (0.20, 0.20, 0.30), (0.46, 0, 2.28), 'amber', bevel=0.03, parent=root)
    box('LampCore', (0.14, 0.14, 0.22), (0.46, 0, 2.28), 'amber_lt', bevel=0.02, parent=root)
    cone('LampCap', 0.19, 0.13, (0.46, 0, 2.50), 'ink', verts=6, bevel=0.015, parent=root)
    box('LampBase', (0.22, 0.22, 0.04), (0.46, 0, 2.12), 'ink', bevel=0.01, parent=root)

def m_stele():
    root = empty('Stele')
    # stepped base
    box('Step1', (5.4, 3.6, 0.30), (0, 0, 0.15), 'rock', bevel=0.05, parent=root)
    box('Step2', (4.4, 2.8, 0.28), (0, 0, 0.44), 'rock_dk', bevel=0.05, parent=root)
    box('Step3', (3.4, 2.0, 0.28), (0, 0, 0.72), 'slate', bevel=0.05, parent=root)
    # stele slab
    box('Slab', (1.90, 0.62, 3.90), (0, 0, 2.80), 'slate', bevel=0.09, parent=root)
    box('SlabInset', (1.44, 0.10, 3.20), (0, -0.32, 2.80), 'ink', bevel=0.03, parent=root)
    box('Cap', (2.26, 0.90, 0.26), (0, 0, 4.84), 'rock_dk', bevel=0.07, parent=root)
    box('Cap2', (1.50, 0.66, 0.20), (0, 0, 5.05), 'amber', bevel=0.06, parent=root)
    # golden inscription bars (stylised glyph strokes)
    for i in range(5):
        box('Glyph%d' % i, (0.52 + (i % 2) * 0.22, 0.06, 0.20), (0, -0.385, 3.95 - i * 0.52), 'gold', bevel=0.02, parent=root)
    # lantern niches
    for sx in (-0.86, 0.86):
        box('NicL' if sx < 0 else 'NicR', (0.20, 0.20, 0.34), (sx, -0.30, 1.30), 'amber', bevel=0.03, parent=root)
        box('NicCoreL' if sx < 0 else 'NicCoreR', (0.12, 0.12, 0.24), (sx, -0.34, 1.30), 'amber_lt', bevel=0.015, parent=root)
    # prayer flag poles + flags
    for sx, side in ((-2.5, 'L'), (2.5, 'R')):
        cyl('FlagPole' + side, 0.05, 3.4, (sx, 0.9, 1.9), 'wood', verts=7, r2=0.035, bevel=0.012, parent=root)
        ico('PoleTip' + side, 0.09, (sx, 0.9, 3.66), 'amber', subdiv=1, parent=root)
    flag_line(root, -2.42, -0.95, 0.9, 3.25, 0.25, 5, prefix='FlagL')
    flag_line(root, 0.95, 2.42, 0.9, 3.25, 0.25, 5, prefix='FlagR')

def m_potala():
    root = empty('Potala')
    # rock hill
    box('Hill', (15.0, 7.5, 2.6), (0, 0.4, 1.3), 'rock_dk', bevel=0.5, parent=root)
    box('Hill2', (12.6, 6.2, 1.8), (0, 0.3, 3.2), 'rock', bevel=0.45, parent=root)
    # terraced white palace (back to front)
    box('BaseWall', (11.6, 4.6, 3.2), (0, 0.2, 4.8), 'white', bevel=0.12, parent=root)
    box('BaseTrim', (11.8, 4.8, 0.28), (0, 0.2, 6.35), 'red_dk', bevel=0.06, parent=root)
    box('Tier1', (10.2, 3.8, 2.4), (-0.3, 0.5, 7.4), 'white', bevel=0.12, parent=root)
    box('Tier1Trim', (10.4, 4.0, 0.24), (-0.3, 0.5, 8.55), 'red_dk', bevel=0.05, parent=root)
    box('Tier2', (7.2, 3.0, 2.2), (-1.2, 0.7, 9.7), 'white', bevel=0.12, parent=root)
    box('Tier2Trim', (7.4, 3.2, 0.22), (-1.2, 0.7, 10.75), 'red_dk', bevel=0.05, parent=root)
    # red palace (centre-right)
    box('RedPalace', (4.6, 3.4, 4.2), (1.4, 0.2, 8.8), 'red', bevel=0.14, parent=root)
    box('RedPalaceTop', (4.0, 2.9, 1.5), (1.4, 0.2, 11.5), 'red_dk', bevel=0.12, parent=root)
    # golden roofs
    for cx, cy, cz, w in ((1.4, 0.2, 12.9, 4.6), (1.4, 0.2, 12.3, 3.2), (-1.2, 0.7, 11.5, 5.0)):
        box('GoldRoof', (w, 2.4, 0.30), (cx, cy, cz), 'gold', bevel=0.10, parent=root)
        cyl('GoldTop', w * 0.32, 0.62, (cx, cy, cz + 0.42), 'gold', verts=4, r2=0.08, rot=(0, 0, 45), bevel=0.03, parent=root)
    # window strips (dark)
    for row, (z, w, y) in enumerate(((4.2, 10.6, -2.12), (5.6, 10.6, -2.12), (7.3, 9.2, -1.42), (9.5, 6.2, -0.82))):
        n = int(w / 0.9)
        for i in range(n):
            x = -w / 2 + 0.45 + i * (w - 0.9) / max(1, n - 1)
            box('Win%d_%d' % (row, i), (0.34, 0.08, 0.52), (x - (0.3 if row == 2 else 1.2 if row == 3 else 0), y, z), 'ink', bevel=0.02, parent=root)
    # red palace windows
    for r in range(3):
        for c in range(5):
            box('RWin%d_%d' % (r, c), (0.30, 0.08, 0.56), (1.4 - 1.5 + c * 0.75, -1.54, 7.6 + r * 1.15), 'ink', bevel=0.02, parent=root)
    # stairs
    for i in range(6):
        box('Stair%d' % i, (2.2, 0.42, 0.24), (0, -3.2 - i * 0.34, 3.9 - i * 0.34), 'white', bevel=0.04, parent=root)
    # prayer flags at base
    flag_line(root, -5.0, -2.4, -2.4, 3.4, 0.4, 7, prefix='PotalaFlagL')
    flag_line(root, 2.4, 5.0, -2.4, 3.4, 0.4, 7, prefix='PotalaFlagR')

def m_gate():
    root = empty('Gate')
    # marble base
    box('Base', (10.0, 5.0, 1.1), (0, 0, 0.55), 'white', bevel=0.10, parent=root)
    # red wall with gate arch
    box('Wall', (8.6, 3.6, 3.4), (0, 0.2, 2.75), 'red', bevel=0.10, parent=root)
    box('Arch', (1.7, 0.30, 2.2), (0, -1.62, 2.15), 'ink', bevel=0.06, parent=root)
    cyl('ArchTop', 0.85, 0.30, (0, -1.62, 3.25), 'ink', rot=(90, 0, 0), verts=14, parent=root)
    box('WallTop', (8.9, 3.8, 0.30), (0, 0.2, 4.55), 'white', bevel=0.06, parent=root)
    # balustrade
    for i in range(9):
        box('Bal%d' % i, (0.14, 0.14, 0.46), (-3.8 + i * 0.95, -1.55, 4.92), 'white', bevel=0.03, parent=root)
    # hall
    box('Hall', (6.8, 2.6, 1.7), (0, 0.25, 5.65), 'red_dk', bevel=0.08, parent=root)
    for i in range(8):
        cyl('Col%d' % i, 0.15, 2.2, (-2.9 + i * 0.83, -1.08, 5.9), 'red', verts=8, bevel=0.02, parent=root)
    box('HallInner', (6.2, 0.12, 1.5), (0, -1.02, 5.8), 'ink', bevel=0.02, parent=root)
    # double-eave roof
    box('Eave1', (8.2, 3.8, 0.22), (0, 0.25, 7.05), 'gold', bevel=0.08, parent=root)
    box('Eave1b', (7.4, 3.2, 0.30), (0, 0.25, 7.36), 'gold', bevel=0.08, parent=root)
    box('UpperHall', (5.6, 2.2, 0.95), (0, 0.25, 7.9), 'red', bevel=0.06, parent=root)
    box('Eave2', (7.2, 3.3, 0.22), (0, 0.25, 8.48), 'gold', bevel=0.08, parent=root)
    cyl('RoofTop', 3.6, 1.0, (0, 0.25, 9.0), 'gold', verts=4, r2=0.22, rot=(0, 0, 45), bevel=0.05, parent=root)
    ico('RoofPearl', 0.20, (0, 0.25, 9.62), 'gold', subdiv=1, parent=root)
    # lanterns
    for sx in (-2.6, 2.6):
        cyl('Lantern', 0.20, 0.36, (sx, -1.72, 4.0), 'red', verts=8, bevel=0.04, parent=root)
        cyl('LanternGlow', 0.21, 0.10, (sx, -1.72, 4.0), 'amber_lt', verts=8, parent=root)
    # side flag poles
    for sx in (-5.2, 5.2):
        cyl('FlagPole', 0.05, 3.6, (sx, 0, 1.9), 'wood', verts=6, bevel=0.01, parent=root)
        plane('GateFlag', 0.9, 0.55, (sx + (0.5 if sx > 0 else -0.5), 0, 3.1), 'red', rot=(0, 0, 0), parent=root)

def m_minaret():
    root = empty('Minaret')
    box('Base', (8.0, 5.2, 0.5), (0, 0, 0.25), 'adobe_dk', bevel=0.10, parent=root)
    # arched gate: two piers + top + arch
    box('PierL', (2.2, 2.6, 4.2), (-2.9, 0, 2.6), 'adobe', bevel=0.12, parent=root)
    box('PierR', (2.2, 2.6, 4.2), (2.9, 0, 2.6), 'adobe', bevel=0.12, parent=root)
    box('ArchTop', (8.0, 2.6, 1.8), (0, 0, 5.0), 'adobe', bevel=0.12, parent=root)
    cyl('Arch', 1.5, 0.9, (0, 0, 3.9), 'ink', rot=(90, 0, 0), verts=18, parent=root)
    box('GateDark', (3.0, 0.2, 2.4), (0, 0.0, 2.2), 'ink', bevel=0.02, parent=root)
    box('Crenel', (8.2, 2.8, 0.3), (0, 0, 6.0), 'adobe_dk', bevel=0.06, parent=root)
    for i in range(7):
        box('Merlon%d' % i, (0.6, 0.5, 0.5), (-3.3 + i * 1.1, 0, 6.4), 'adobe', bevel=0.08, parent=root)
    # dome
    uv('Dome', 1.55, (0, 0, 6.9), 'blue', seg=14, rings=8, scale=(1, 1, 0.85), parent=root)
    cone('DomeTip', 0.26, 0.9, (0, 0, 8.65), 'gold', verts=8, parent=root)
    ico('DomePearl', 0.16, (0, 0, 9.18), 'gold', subdiv=1, parent=root)
    # minaret tower
    mt = empty('MinaretTower', (3.9, 0.2, 0), parent=root)
    cyl('Shaft', 0.62, 8.4, (0, 0, 4.7), 'adobe', verts=12, r2=0.50, bevel=0.04, parent=mt)
    torus('Balcony', 0.72, 0.12, (0, 0, 6.6), 'adobe_dk', major=14, minor=5, parent=mt)
    cyl('BalconyFloor', 0.80, 0.16, (0, 0, 6.52), 'adobe', verts=14, bevel=0.03, parent=mt)
    for i in range(8):
        a = i / 8 * math.tau
        cyl('Rail%d' % i, 0.04, 0.42, (math.cos(a) * 0.72, math.sin(a) * 0.72, 6.86), 'adobe_dk', verts=5, parent=mt)
    cyl('TopShaft', 0.44, 1.8, (0, 0, 7.5), 'adobe', verts=12, r2=0.40, bevel=0.03, parent=mt)
    uv('TopDome', 0.48, (0, 0, 8.42), 'blue', seg=12, rings=6, scale=(1, 1, 1.15), parent=mt)
    cone('TopTip', 0.10, 0.95, (0, 0, 9.35), 'gold', verts=6, parent=mt)
    # market lanterns
    for i in range(6):
        ico('MLantern%d' % i, 0.17, (-3.0 + i * 1.2, -1.5, 4.3 - abs(i - 2.5) * 0.14), ['amber', 'red', 'amber_lt', 'cyan', 'amber', 'magenta'][i], subdiv=1, parent=root)

def m_lighthouse():
    root = empty('Lighthouse')
    # sea pad
    cyl('Sea', 4.6, 0.16, (0, 0, 0.0), 'water', verts=22, bevel=0.02, parent=root)
    # rocks
    for i, (x, y, r) in enumerate(((-2.4, 0.6, 1.0), (1.8, 1.0, 0.9), (0.6, -1.6, 0.8), (-1.2, -1.4, 0.7))):
        ico('Rock%d' % i, r, (x, y, 0.35), 'rock', subdiv=1, scale=(1.1, 1.0, 0.7), rot=(i * 30, i * 50, 0), parent=root)
    # tower: stacked bands
    bands = [('white', 1.05), ('red', 0.95), ('white', 0.86), ('red', 0.77), ('white', 0.68)]
    z = 0.8
    for i, (m, r) in enumerate(bands):
        cyl('Band%d' % i, r, 1.25, (0, 0, z + 0.62), m, verts=14, r2=r * 0.92, bevel=0.02, parent=root)
        z += 1.25
    cyl('Gallery', 0.92, 0.20, (0, 0, z + 0.1), 'ink', verts=14, bevel=0.03, parent=root)
    for i in range(8):
        a = i / 8 * math.tau
        cyl('GLamp%d' % i, 0.05, 0.5, (math.cos(a) * 0.82, math.sin(a) * 0.82, z + 0.38), 'amber_lt', verts=6, parent=root)
    cyl('LanternRoom', 0.56, 0.82, (0, 0, z + 0.62), 'amber_lt', verts=10, bevel=0.02, parent=root)
    for i in range(6):
        a = i / 6 * math.tau
        cyl('Mullion%d' % i, 0.035, 0.86, (math.cos(a) * 0.58, math.sin(a) * 0.58, z + 0.62), 'ink', verts=5, parent=root)
    cone('Roof', 0.80, 0.78, (0, 0, z + 1.44), 'red', verts=10, bevel=0.03, parent=root)
    ico('Finial', 0.14, (0, 0, z + 1.92), 'gold', subdiv=1, parent=root)
    cyl('Spire', 0.035, 0.7, (0, 0, z + 2.25), 'gold', verts=6, parent=root)
    # palm trees
    for tx, ty, rot in ((-2.9, -0.9, 0), (2.6, -1.2, 40)):
        palm = empty('Palm', (tx, ty, 0.2), parent=root)
        cyl('Trunk1', 0.13, 1.5, (0, 0, 0.75), 'wood', verts=7, r2=0.11, rot=(0, 8, 0), bevel=0.02, parent=palm)
        cyl('Trunk2', 0.11, 1.4, (0.16, 0, 2.1), 'wood', verts=7, r2=0.09, rot=(0, 16, 0), bevel=0.02, parent=palm)
        for k in range(7):
            a = k / 7 * math.tau
            box('Leaf%d' % k, (0.34, 1.7, 0.06), (0.42 + math.cos(a) * 0.78, math.sin(a) * 0.78, 2.86), 'green', rot=(math.degrees(math.sin(a)) * 34, 18, math.degrees(a) - 90), bevel=0.02, parent=palm)
        ico('Coconut', 0.12, (0.42, 0.12, 2.74), 'wood', subdiv=1, parent=palm)

def m_kailash():
    root = empty('Kailash')
    # broad massif base (irregular 7-gon)
    cone('Massif', 27.0, 13.0, (0, 0, 5.5), 'rock_dk', verts=7, bevel=0.5, rot=(0, 0, 12), parent=root)
    # shoulder peaks
    cone('Sub1', 11.5, 18.0, (-14.5, 5.0, 8.0), 'rock', verts=6, bevel=0.4, rot=(0, 0, 15), parent=root)
    cone('Sub2', 10.0, 15.0, (13.5, -3.5, 7.0), 'rock_dk', verts=6, bevel=0.4, rot=(0, 0, 42), parent=root)
    cone('Sub3', 9.0, 13.0, (2.5, 12.5, 6.5), 'rock', verts=6, bevel=0.4, rot=(0, 0, 70), parent=root)
    cone('Sub4', 8.5, 12.0, (-6.0, -12.0, 6.0), 'rock_dk', verts=6, bevel=0.35, rot=(0, 0, 25), parent=root)
    # snow caps on the shoulders
    cone('Sub1Snow', 5.4, 8.5, (-14.5, 5.0, 17.5), 'snow', verts=6, bevel=0.25, rot=(0, 0, 15), parent=root)
    cone('Sub2Snow', 4.6, 7.0, (13.5, -3.5, 15.6), 'snow', verts=6, bevel=0.25, rot=(0, 0, 42), parent=root)
    # main pyramid peak (diamond oriented)
    cone('Main', 17.0, 32.0, (0, 0, 17.0), 'rock', verts=4, rot=(0, 0, 45), bevel=0.5, parent=root)
    # rock strata ledges (subtle, only 2)
    cone('Strata1', 13.6, 1.2, (0, 0, 13.0), 'rock_dk', verts=4, rot=(0, 0, 45), bevel=0.2, parent=root)
    cone('Strata2', 9.0, 1.0, (0, 0, 21.0), 'rock_dk', verts=4, rot=(0, 0, 45), bevel=0.18, parent=root)
    # snow cap + summit
    cone('SnowCap', 10.6, 17.5, (0, 0, 24.2), 'snow', verts=4, rot=(0, 0, 45), bevel=0.35, parent=root)
    cone('SnowTip', 4.4, 9.0, (0, 0, 33.0), 'snow', verts=4, rot=(0, 0, 45), bevel=0.2, parent=root)
    # snow gullies running down each face
    for k in range(4):
        holder = empty('ChuteHolder%d' % k, (0, 0, 0), rot=(0, 0, k * 90 + 45), parent=root)
        box('Chute%d' % k, (1.5, 1.1, 15.0), (0, -6.7, 15.2), 'snow', rot=(-29.0, 0, 0), bevel=0.25, parent=holder)
        box('ChuteB%d' % k, (0.9, 0.9, 8.0), (1.9, -5.2, 19.0), 'snow', rot=(-29.0, 0, 0), bevel=0.2, parent=holder)
    # prayer flags at the base (front)
    flag_line(root, -22.0, -8.0, -19.0, 8.0, 2.0, 10, prefix='KFlagL')
    flag_line(root, 8.0, 22.0, -19.0, 8.0, 2.0, 10, prefix='KFlagR')
    for sx in (-22.2, 22.2):
        cyl('KPol' + ('L' if sx < 0 else 'R'), 0.22, 9.2, (sx, -19.0, 4.6), 'wood', verts=7, bevel=0.03, parent=root)

# ================================================================ NPC MODELS (路上遇到的人)
# 14 位路人，各配一件 Blender 低模；id 与 bundle.js 的 NPCS 一一对应（npc_<id>）
# 所有模型都面向 -Y（=> glTF / Three.js 的 +Z 正前方）

def _person(parent, o=None, at=(0, 0, 0)):
    """Generic standing villager facing -Y. Returns the body root empty."""
    o = o or {}
    s = o.get('scale', 1.0)
    coat = o.get('coat', 'cloth'); coat2 = o.get('coat2', 'cloth_dk')
    pants = o.get('pants', 'slate'); skin = o.get('skin', 'skin')
    boot = o.get('boot', 'ink'); belt = o.get('belt', 'wood')
    body = empty('Body', at, parent=parent)
    if s != 1.0:
        body.scale = (s, s, s)
    for i, sx in enumerate((-0.13, 0.13)):
        box('Leg%d' % i, (0.17, 0.19, 0.78), (sx, 0, 0.47), pants, bevel=0.035, parent=body)
        box('Boot%d' % i, (0.18, 0.30, 0.13), (sx, -0.05, 0.065), boot, bevel=0.03, parent=body)
    cyl('Hem', 0.36, 0.46, (0, 0, 0.80), coat, verts=9, r2=0.30, bevel=0.03, parent=body)
    cyl('Torso', 0.30, 0.62, (0, 0, 1.20), coat, verts=9, r2=0.235, bevel=0.03, parent=body)
    box('Belt', (0.50, 0.40, 0.075), (0, 0, 0.99), belt, bevel=0.02, parent=body)
    box('ArmL', (0.15, 0.17, 0.56), (-0.37, 0, 1.18), coat2, rot=(0, 6, 0), bevel=0.03, parent=body)
    box('ArmR', (0.15, 0.17, 0.56), (0.37, 0, 1.18), coat2, rot=(0, -6, 0), bevel=0.03, parent=body)
    ico('HandL', 0.075, (-0.40, -0.02, 0.88), skin, subdiv=1, parent=body)
    ico('HandR', 0.075, (0.40, -0.02, 0.88), skin, subdiv=1, parent=body)
    ico('Head', 0.165, (0, -0.01, 1.70), skin, subdiv=1, scale=(0.96, 0.98, 1.06), parent=body)
    box('EyeL', (0.032, 0.02, 0.024), (-0.058, -0.155, 1.72), 'ink', bevel=0, parent=body)
    box('EyeR', (0.032, 0.02, 0.024), (0.058, -0.155, 1.72), 'ink', bevel=0, parent=body)
    box('Nose', (0.034, 0.045, 0.05), (0, -0.165, 1.685), 'skin_dk', bevel=0.01, parent=body)
    hat = o.get('hat')
    if hat == 'cap':
        hm = o.get('hat_mat', 'blue')
        cyl('Cap', 0.19, 0.12, (0, 0, 1.86), hm, verts=10, bevel=0.02, parent=body)
        box('CapBrim', (0.30, 0.22, 0.035), (0, -0.20, 1.82), hm, bevel=0.015, parent=body)
    elif hat == 'beanie':
        ico('Beanie', 0.185, (0, 0, 1.82), o.get('hat_mat', 'amber'), subdiv=1, scale=(1.0, 1.0, 0.8), parent=body)
    elif hat == 'scarf':
        ico('Scarf', 0.205, (0, 0.015, 1.72), o.get('hat_mat', 'red'), subdiv=1, scale=(1.0, 1.0, 1.05), parent=body)
        ico('Face', 0.15, (0, -0.07, 1.70), skin, subdiv=1, scale=(0.94, 0.9, 1.0), parent=body)
        box('FaceEyeL', (0.03, 0.02, 0.022), (-0.052, -0.205, 1.71), 'ink', bevel=0, parent=body)
        box('FaceEyeR', (0.03, 0.02, 0.022), (0.052, -0.205, 1.71), 'ink', bevel=0, parent=body)
    elif hat == 'helmet':
        hm = o.get('hat_mat', 'cyan')
        ico('Helmet', 0.20, (0, 0, 1.80), hm, subdiv=1, scale=(1.0, 1.08, 0.86), parent=body)
        box('Visor', (0.26, 0.06, 0.07), (0, -0.17, 1.76), 'ink', bevel=0.02, parent=body)
    elif hat == 'bun':
        ico('Hair', 0.175, (0, 0.025, 1.76), 'ink', subdiv=1, scale=(1.0, 1.0, 0.92), parent=body)
        ico('Bun', 0.085, (0, 0.15, 1.86), 'ink', subdiv=1, parent=body)
    elif hat == 'crop':
        ico('Hair', 0.178, (0, 0.02, 1.79), o.get('hat_mat', 'ink'), subdiv=1, scale=(1.02, 1.0, 0.72), parent=body)
    return body

def m_npc_kneeler():
    """磕长头的老人：等身长头，围裙、手板、护膝，额头有一块磨白的茧。"""
    root = empty('NpcKneeler')
    box('Mat', (1.15, 2.3, 0.05), (0, -0.25, 0.03), 'red_dk', bevel=0.02, parent=root)
    box('LegFold', (0.46, 0.56, 0.26), (0, 0.72, 0.19), 'cloth', bevel=0.05, parent=root)
    box('ShinL', (0.2, 0.56, 0.17), (-0.15, 0.92, 0.12), 'cloth_dk', bevel=0.04, parent=root)
    box('ShinR', (0.2, 0.56, 0.17), (0.15, 0.92, 0.12), 'cloth_dk', bevel=0.04, parent=root)
    box('BootL', (0.2, 0.26, 0.18), (-0.15, 1.14, 0.13), 'ink', bevel=0.03, parent=root)
    box('BootR', (0.2, 0.26, 0.18), (0.15, 1.14, 0.13), 'ink', bevel=0.03, parent=root)
    # torso lying forward, chest near the ground
    cyl('Torso', 0.28, 0.86, (0, 0.02, 0.38), 'red', rot=(82, 0, 0), verts=9, r2=0.22, bevel=0.03, parent=root)
    box('BackApron', (0.58, 0.72, 0.05), (0, 0.06, 0.60), 'canvas_dk', rot=(6, 0, 0), bevel=0.02, parent=root)
    # arms stretched forward, hands with wooden pads
    for sx in (-0.27, 0.27):
        box('Arm', (0.15, 0.74, 0.15), (sx, -0.52, 0.17), 'red_dk', rot=(-4, 0, 0), bevel=0.03, parent=root)
        box('Pad', (0.17, 0.22, 0.05), (sx, -0.95, 0.075), 'wood_lt', bevel=0.015, parent=root)
        ico('Hand', 0.075, (sx, -0.86, 0.14), 'skin_dk', subdiv=1, parent=root)
    # head lowered, white forehead mark, grey crown
    ico('Head', 0.16, (0, -0.6, 0.3), 'skin', subdiv=1, scale=(0.96, 1.05, 0.95), parent=root)
    box('Band', (0.3, 0.05, 0.06), (0, -0.7, 0.35), 'white', bevel=0.01, parent=root)
    ico('Crown', 0.15, (0, -0.52, 0.4), 'silver', subdiv=1, scale=(1.0, 0.85, 0.62), parent=root)
    # small bundle of prayer flags beside the mat
    cyl('FlagPole', 0.02, 0.9, (-0.72, 0.6, 0.45), 'wood', verts=5, bevel=0, parent=root)
    flag_line(root, -0.72, -0.2, 0.6, 0.86, 0.1, 3, w=0.14, h=0.11, prefix='KFlag')

def m_npc_blindman():
    """盲人琴师：坐在木箱上拉二胡，墨镜、灰发，面前一只铁皮盒。"""
    root = empty('NpcBlindman')
    box('Crate', (0.56, 0.46, 0.44), (0, 0.16, 0.22), 'wood', bevel=0.03, parent=root)
    box('CrateLid', (0.60, 0.50, 0.06), (0, 0.16, 0.46), 'wood_lt', bevel=0.02, parent=root)
    box('ThighL', (0.17, 0.52, 0.18), (-0.13, -0.18, 0.52), 'cloth', bevel=0.04, parent=root)
    box('ThighR', (0.17, 0.52, 0.18), (0.13, -0.18, 0.52), 'cloth', bevel=0.04, parent=root)
    box('ShinL', (0.15, 0.17, 0.46), (-0.13, -0.41, 0.27), 'cloth_dk', bevel=0.03, parent=root)
    box('ShinR', (0.15, 0.17, 0.46), (0.13, -0.41, 0.27), 'cloth_dk', bevel=0.03, parent=root)
    box('BootL', (0.16, 0.28, 0.11), (-0.13, -0.46, 0.055), 'ink', bevel=0.03, parent=root)
    box('BootR', (0.16, 0.28, 0.11), (0.13, -0.46, 0.055), 'ink', bevel=0.03, parent=root)
    cyl('Hem', 0.33, 0.36, (0, 0.02, 0.68), 'slate', verts=9, r2=0.28, bevel=0.03, parent=root)
    cyl('Torso', 0.28, 0.56, (0, 0.0, 1.04), 'slate', rot=(12, 0, 0), verts=9, r2=0.21, bevel=0.03, parent=root)
    torus('Scarf', 0.17, 0.05, (0, -0.06, 1.3), 'red_dk', major=12, minor=5, parent=root)
    box('ArmL', (0.14, 0.6, 0.14), (-0.3, -0.3, 1.04), 'cloth_dk', rot=(64, 0, 16), bevel=0.03, parent=root)
    box('ArmR', (0.14, 0.58, 0.14), (0.3, -0.28, 1.02), 'cloth_dk', rot=(58, 0, -14), bevel=0.03, parent=root)
    ico('HandL', 0.07, (-0.2, -0.52, 0.96), 'skin_dk', subdiv=1, parent=root)
    ico('HandR', 0.07, (0.24, -0.5, 0.94), 'skin_dk', subdiv=1, parent=root)
    ico('Head', 0.16, (0, -0.1, 1.5), 'skin', subdiv=1, scale=(0.96, 0.98, 1.04), parent=root)
    box('Shades', (0.28, 0.05, 0.085), (0, -0.245, 1.52), 'ink', bevel=0.02, parent=root)
    ico('Hair', 0.165, (0, -0.05, 1.57), 'silver', subdiv=1, scale=(1.0, 0.95, 0.62), parent=root)
    box('CapBrim', (0.3, 0.2, 0.035), (0, -0.24, 1.66), 'slate', rot=(-8, 0, 0), bevel=0.015, parent=root)
    # erhu
    cyl('ErhuNeck', 0.028, 0.9, (0.25, -0.52, 1.12), 'wood', verts=6, bevel=0.01, parent=root)
    cyl('ErhuPeg', 0.035, 0.22, (0.25, -0.52, 1.5), 'wood_lt', rot=(0, 90, 0), verts=6, parent=root)
    cyl('ErhuBox', 0.115, 0.2, (0.25, -0.52, 0.7), 'wood_lt', rot=(90, 0, 0), verts=8, bevel=0.02, parent=root)
    box('ErhuSkin', (0.2, 0.03, 0.2), (0.25, -0.63, 0.7), 'canvas', bevel=0.01, parent=root)
    box('Bow', (0.03, 0.75, 0.03), (0.17, -0.44, 0.92), 'wood_lt', rot=(-16, 0, 8), bevel=0, parent=root)
    # tin with coins
    box('Tin', (0.36, 0.26, 0.12), (-0.18, -0.86, 0.07), 'steel', bevel=0.025, parent=root)
    for i in range(4):
        cyl('Coin%d' % i, 0.035, 0.015, (-0.28 + i * 0.07, -0.88 + (i % 2) * 0.06, 0.14), 'gold', verts=8, bevel=0, parent=root)

def m_npc_dog():
    """瘸腿的流浪狗：三条腿坐着，后腿缠着绷带，脖子上有旧项圈。"""
    root = empty('NpcDog')
    ico('Haunch', 0.28, (0, 0.22, 0.32), 'canvas_dk', subdiv=1, scale=(0.95, 1.05, 0.95), parent=root)
    ico('Chest', 0.24, (0, -0.08, 0.5), 'canvas_dk', subdiv=1, scale=(0.85, 0.9, 1.25), parent=root)
    ico('ChestPatch', 0.19, (0, -0.16, 0.52), 'canvas', subdiv=1, scale=(0.72, 0.72, 1.15), parent=root)
    box('LegFL', (0.11, 0.12, 0.46), (-0.13, -0.22, 0.23), 'canvas', bevel=0.035, parent=root)
    box('LegFR', (0.11, 0.12, 0.46), (0.13, -0.22, 0.23), 'canvas', bevel=0.035, parent=root)
    box('PawFL', (0.13, 0.2, 0.08), (-0.13, -0.27, 0.04), 'canvas_dk', bevel=0.025, parent=root)
    box('PawFR', (0.13, 0.2, 0.08), (0.13, -0.27, 0.04), 'canvas_dk', bevel=0.025, parent=root)
    ico('HipR', 0.19, (0.24, 0.16, 0.3), 'canvas_dk', subdiv=1, scale=(0.7, 0.9, 0.9), parent=root)
    box('LegBL', (0.12, 0.24, 0.14), (-0.22, 0.02, 0.08), 'canvas', bevel=0.035, parent=root)
    torus('Bandage', 0.1, 0.035, (0.25, 0.05, 0.22), 'white', rot=(70, 0, 0), major=10, minor=5, parent=root)
    box('Tail', (0.08, 0.08, 0.36), (0.05, 0.48, 0.44), 'canvas_dk', rot=(-38, 0, 10), bevel=0.03, parent=root)
    ico('TailTip', 0.06, (0.1, 0.62, 0.58), 'canvas', subdiv=1, parent=root)
    ico('Head', 0.175, (0, -0.2, 0.82), 'canvas_dk', subdiv=1, scale=(1.0, 1.05, 0.95), parent=root)
    box('Snout', (0.13, 0.18, 0.11), (0, -0.38, 0.77), 'canvas', bevel=0.03, parent=root)
    ico('Nose', 0.04, (0, -0.47, 0.8), 'ink', subdiv=1, parent=root)
    box('EyeL', (0.03, 0.02, 0.03), (-0.075, -0.345, 0.86), 'ink', bevel=0, parent=root)
    box('EyeR', (0.03, 0.02, 0.03), (0.075, -0.345, 0.86), 'ink', bevel=0, parent=root)
    cone('EarL', 0.075, 0.2, (-0.15, -0.14, 0.9), 'chestnut', verts=6, rot=(0, -32, 0), parent=root)
    cone('EarR', 0.075, 0.2, (0.15, -0.14, 0.9), 'chestnut', verts=6, rot=(0, 32, 0), parent=root)
    torus('Collar', 0.16, 0.035, (0, -0.12, 0.64), 'red', rot=(14, 0, 0), major=12, minor=5, parent=root)
    ico('Tag', 0.035, (0, -0.3, 0.62), 'gold', subdiv=1, parent=root)

def m_npc_oldwoman():
    """转经的老阿妈：红头巾、长裙、背篓，手里握着一只金色手摇转经筒。"""
    root = empty('NpcOldwoman')
    cyl('Skirt', 0.44, 0.92, (0, 0, 0.46), 'cloth_dk', verts=10, r2=0.28, bevel=0.04, parent=root)
    box('Apron', (0.36, 0.05, 0.72), (0, -0.32, 0.52), 'canvas_dk', rot=(-6, 0, 0), bevel=0.02, parent=root)
    cyl('Torso', 0.27, 0.5, (0, 0.03, 1.08), 'teal', rot=(14, 0, 0), verts=9, r2=0.21, bevel=0.03, parent=root)
    cyl('Shawl', 0.34, 0.26, (0, 0.06, 1.34), 'red_dk', rot=(12, 0, 0), verts=9, r2=0.19, bevel=0.03, parent=root)
    box('ArmL', (0.14, 0.5, 0.14), (-0.31, -0.12, 1.12), 'red_dk', rot=(46, 0, 10), bevel=0.03, parent=root)
    box('ArmR', (0.14, 0.54, 0.14), (0.33, -0.2, 1.14), 'red_dk', rot=(52, 0, -12), bevel=0.03, parent=root)
    ico('HandL', 0.07, (-0.26, -0.36, 0.98), 'skin_dk', subdiv=1, parent=root)
    ico('HandR', 0.07, (0.34, -0.44, 1.0), 'skin_dk', subdiv=1, parent=root)
    torus('Beads', 0.1, 0.028, (-0.27, -0.42, 0.9), 'wood', rot=(70, 0, 0), major=10, minor=5, parent=root)
    cyl('WheelHandle', 0.018, 0.5, (0.36, -0.5, 0.92), 'wood', verts=6, bevel=0.005, parent=root)
    cyl('WheelDrum', 0.085, 0.2, (0.36, -0.5, 1.22), 'gold', verts=10, bevel=0.02, parent=root)
    cyl('WheelBand', 0.09, 0.05, (0.36, -0.5, 1.22), 'red', verts=10, bevel=0.01, parent=root)
    ico('WheelTip', 0.03, (0.36, -0.5, 1.35), 'amber', subdiv=1, parent=root)
    cyl('WheelChain', 0.012, 0.24, (0.45, -0.5, 1.18), 'amber', verts=5, bevel=0, parent=root)
    ico('Scarf', 0.2, (0, -0.02, 1.6), 'red', subdiv=1, scale=(1.02, 1.02, 1.02), parent=root)
    ico('Face', 0.145, (0, -0.1, 1.58), 'skin', subdiv=1, scale=(0.94, 0.86, 1.0), parent=root)
    box('EyeL', (0.03, 0.02, 0.02), (-0.055, -0.225, 1.6), 'ink', bevel=0, parent=root)
    box('EyeR', (0.03, 0.02, 0.02), (0.055, -0.225, 1.6), 'ink', bevel=0, parent=root)
    box('ScarfTail', (0.1, 0.04, 0.34), (0.1, 0.16, 1.38), 'red', rot=(16, 0, -6), bevel=0.015, parent=root)
    cyl('Basket', 0.2, 0.36, (0, 0.34, 1.08), 'straw', verts=9, r2=0.24, bevel=0.03, parent=root)
    cyl('BasketRim', 0.25, 0.05, (0, 0.34, 1.27), 'wood_lt', verts=9, bevel=0.015, parent=root)

def _mini_bike(root, x=0.95, y=0.1, rotz=0.12):
    """A smaller, slightly broken bicycle for the student NPC."""
    b = empty('Bike', (x, y, 0), (0, 0, rotz), parent=root)
    for i, wy in enumerate((-0.52, 0.52)):
        torus('Wheel%d' % i, 0.34, 0.045, (0, wy, 0.36), 'rubber', rot=(0, 90, 0), major=14, minor=6, parent=b)
        cyl('Hub%d' % i, 0.05, 0.08, (0, wy, 0.36), 'steel', rot=(0, 90, 0), verts=8, parent=b)
        for k in range(4):
            box('Spoke%d_%d' % (i, k), (0.02, 0.02, 0.62), (0, wy, 0.36), 'silver', rot=(k * 45 + i * 22, 0, 0), bevel=0, parent=b)
    box('TopTube', (0.05, 0.72, 0.05), (0, 0.0, 0.72), 'red', bevel=0.015, parent=b)
    box('DownTube', (0.05, 0.05, 0.62), (0, -0.3, 0.56), 'red', rot=(-38, 0, 0), bevel=0.015, parent=b)
    box('SeatTube', (0.05, 0.05, 0.52), (0, 0.26, 0.6), 'red', rot=(14, 0, 0), bevel=0.015, parent=b)
    box('Fork', (0.05, 0.05, 0.6), (0, -0.46, 0.6), 'steel', rot=(-16, 0, 0), bevel=0.015, parent=b)
    box('Handle', (0.44, 0.05, 0.05), (0, -0.42, 0.94), 'ink', bevel=0.015, parent=b)
    box('Seat', (0.14, 0.28, 0.06), (0, 0.3, 0.9), 'ink', bevel=0.025, parent=b)
    box('SaddleBag', (0.3, 0.34, 0.26), (0, 0.58, 0.74), 'canvas_dk', bevel=0.04, parent=b)
    cyl('FlagPole', 0.015, 0.8, (0.14, 0.62, 1.12), 'wood', verts=5, bevel=0, parent=b)
    plane('Flag', 0.3, 0.2, (0.3, 0.62, 1.4), 'amber', parent=b)
    torus('BrokenChain', 0.16, 0.025, (-0.36, 0.2, 0.03), 'steel', rot=(90, 0, 0), major=10, minor=4, parent=b)

def m_npc_student():
    """骑行的学生：白色头盔、橙色书包，身旁是一辆车链断掉的山地车。"""
    root = empty('NpcStudent')
    body = _person(root, {'scale': 0.95, 'coat': 'blue', 'coat2': 'teal', 'pants': 'slate', 'hat': 'helmet', 'hat_mat': 'white', 'belt': 'ink'})
    box('Pack', (0.36, 0.24, 0.44), (0, 0.25, 1.2), 'orange', parent=body, bevel=0.045)
    box('PackFlap', (0.38, 0.26, 0.09), (0, 0.25, 1.4), 'canvas', parent=body, bevel=0.03)
    _mini_bike(root, 0.95, 0.1, 0.12)

def m_npc_tourist():
    """高反的游客：裹着橙色冲锋衣坐在背包上，蓝色毛线帽，氧气瓶和面罩。"""
    root = empty('NpcTourist')
    box('Pack', (0.52, 0.3, 0.56), (0, 0.42, 0.3), 'slate', bevel=0.05, parent=root)
    cyl('Roll', 0.11, 0.5, (0, 0.42, 0.64), 'teal', rot=(0, 90, 0), verts=9, bevel=0.02, parent=root)
    box('Hips', (0.44, 0.4, 0.26), (0, 0.1, 0.28), 'blue', bevel=0.06, parent=root)
    cyl('Torso', 0.3, 0.6, (0, 0.18, 0.68), 'orange', rot=(-18, 0, 0), verts=9, r2=0.24, bevel=0.04, parent=root)
    box('Zip', (0.07, 0.05, 0.5), (0, -0.02, 0.72), 'white', rot=(-18, 0, 0), bevel=0.01, parent=root)
    box('ThighL', (0.18, 0.6, 0.19), (-0.13, -0.2, 0.2), 'blue', rot=(-8, 0, 0), bevel=0.05, parent=root)
    box('ThighR', (0.18, 0.6, 0.19), (0.13, -0.2, 0.2), 'blue', rot=(-8, 0, 0), bevel=0.05, parent=root)
    box('ShinL', (0.15, 0.17, 0.44), (-0.13, -0.5, 0.3), 'blue', rot=(12, 0, 0), bevel=0.04, parent=root)
    box('ShinR', (0.15, 0.17, 0.44), (0.13, -0.5, 0.3), 'blue', rot=(12, 0, 0), bevel=0.04, parent=root)
    box('BootL', (0.17, 0.3, 0.13), (-0.13, -0.62, 0.075), 'ink', bevel=0.03, parent=root)
    box('BootR', (0.17, 0.3, 0.13), (0.13, -0.62, 0.075), 'ink', bevel=0.03, parent=root)
    box('ArmL', (0.15, 0.5, 0.15), (-0.33, -0.04, 0.76), 'orange', rot=(52, 0, 14), bevel=0.04, parent=root)
    ico('HandL', 0.075, (-0.24, -0.3, 0.86), 'skin', subdiv=1, parent=root)
    box('ArmR', (0.15, 0.5, 0.15), (0.36, 0.16, 0.6), 'orange', rot=(-26, 0, -18), bevel=0.04, parent=root)
    ico('Head', 0.16, (0, 0.1, 1.14), 'skin', subdiv=1, scale=(0.96, 0.98, 1.04), parent=root)
    ico('Beanie', 0.18, (0, 0.12, 1.24), 'blue', subdiv=1, scale=(1.0, 1.0, 0.78), parent=root)
    box('Mask', (0.17, 0.1, 0.12), (0, -0.05, 1.1), 'glass', bevel=0.03, parent=root)
    box('MaskStrap', (0.32, 0.04, 0.035), (0, 0.08, 1.12), 'white', bevel=0.01, parent=root)
    cyl('Tank', 0.13, 0.66, (0.5, -0.05, 0.33), 'lime', verts=10, bevel=0.04, parent=root)
    cyl('TankTop', 0.075, 0.12, (0.5, -0.05, 0.7), 'steel', verts=8, bevel=0.02, parent=root)
    cyl('TankBand', 0.135, 0.07, (0.5, -0.05, 0.42), 'white', verts=10, bevel=0.01, parent=root)
    cyl('Hose1', 0.022, 0.34, (0.42, -0.08, 0.76), 'cyan', rot=(0, 38, 0), verts=6, bevel=0, parent=root)
    cyl('Hose2', 0.022, 0.34, (0.2, -0.08, 0.98), 'cyan', rot=(0, 66, 0), verts=6, bevel=0, parent=root)

def m_npc_monk():
    """赛博僧侣：银灰机械头颅、青色眼灯、胸口发光核心，背后的太阳能板碎了半边。"""
    root = empty('NpcMonk')
    cyl('Skirt', 0.4, 0.7, (0, 0, 0.35), 'red_dk', verts=10, r2=0.3, bevel=0.04, parent=root)
    box('FeetL', (0.17, 0.3, 0.12), (-0.13, -0.06, 0.06), 'steel', bevel=0.03, parent=root)
    box('FeetR', (0.17, 0.3, 0.12), (0.13, -0.06, 0.06), 'steel', bevel=0.03, parent=root)
    cyl('Torso', 0.3, 0.62, (0, 0, 1.02), 'red', verts=9, r2=0.24, bevel=0.03, parent=root)
    box('Sash', (0.08, 0.06, 0.62), (0.12, -0.24, 1.05), 'amber', rot=(0, 0, 24), bevel=0.015, parent=root)
    cyl('Core', 0.1, 0.06, (0, -0.25, 1.16), 'cyan', rot=(90, 0, 0), verts=10, bevel=0.01, parent=root)
    torus('CoreRing', 0.135, 0.025, (0, -0.26, 1.16), 'gold', rot=(90, 0, 0), major=12, minor=5, parent=root)
    box('ArmL', (0.13, 0.5, 0.13), (-0.3, -0.18, 1.02), 'steel', rot=(48, 0, 22), bevel=0.03, parent=root)
    box('ArmR', (0.13, 0.5, 0.13), (0.3, -0.18, 1.02), 'steel', rot=(48, 0, -22), bevel=0.03, parent=root)
    box('HandL', (0.1, 0.22, 0.14), (-0.07, -0.4, 0.96), 'steel', rot=(0, 0, -10), bevel=0.03, parent=root)
    box('HandR', (0.1, 0.22, 0.14), (0.07, -0.4, 0.96), 'steel', rot=(0, 0, 10), bevel=0.03, parent=root)
    torus('Mala', 0.09, 0.03, (0, -0.5, 0.88), 'amber', rot=(74, 0, 0), major=10, minor=5, parent=root)
    ico('Head', 0.165, (0, 0, 1.5), 'silver', subdiv=1, scale=(0.95, 0.92, 1.02), parent=root)
    box('Visor', (0.27, 0.06, 0.085), (0, -0.135, 1.52), 'ink', bevel=0.02, parent=root)
    box('EyeL', (0.05, 0.03, 0.035), (-0.06, -0.165, 1.52), 'cyan', bevel=0.008, parent=root)
    box('EyeR', (0.05, 0.03, 0.035), (0.06, -0.165, 1.52), 'cyan', bevel=0.008, parent=root)
    cyl('Antenna', 0.018, 0.26, (0.1, 0.02, 1.74), 'steel', verts=5, bevel=0, parent=root)
    ico('AntennaTip', 0.045, (0.1, 0.02, 1.88), 'cyan', subdiv=1, parent=root)
    cyl('HaloPost', 0.04, 0.8, (0, 0.28, 1.42), 'steel', rot=(18, 0, 0), verts=6, bevel=0.01, parent=root)
    box('PanelL', (0.62, 0.04, 0.42), (-0.36, 0.42, 1.72), 'blue', rot=(18, 0, -14), bevel=0.02, parent=root)
    box('PanelLGrid', (0.5, 0.02, 0.05), (-0.36, 0.4, 1.72), 'cyan', rot=(18, 0, -14), bevel=0.005, parent=root)
    box('PanelR', (0.3, 0.04, 0.3), (0.3, 0.42, 1.68), 'blue', rot=(18, 0, 18), bevel=0.02, parent=root)
    box('PanelCrack', (0.16, 0.05, 0.08), (0.38, 0.4, 1.62), 'ink', rot=(18, 0, 30), bevel=0.01, parent=root)
    box('RobeTatter', (0.12, 0.04, 0.3), (-0.3, 0.24, 0.9), 'red_dk', rot=(10, 0, 12), bevel=0.015, parent=root)

def m_npc_child():
    """卖手串的孩子：黄色小棉袄、锅盖头，双手举着一盘塑料“菩提”手串。"""
    root = empty('NpcChild')
    body = _person(root, {'scale': 0.64, 'coat': 'yellow', 'coat2': 'amber', 'pants': 'blue', 'belt': 'red', 'hat': 'crop', 'hat_mat': 'ink', 'boot': 'red'})
    box('Tray', (0.44, 0.3, 0.045), (0, -0.42, 0.98), 'wood_lt', bevel=0.015, parent=body)
    for i, (m, x) in enumerate((('red', -0.13), ('amber', 0.0), ('cyan', 0.13))):
        torus('Bracelet%d' % i, 0.055, 0.02, (x, -0.42, 1.03), m, major=10, minor=5, parent=body)
    box('ArmL', (0.13, 0.42, 0.13), (-0.36, -0.22, 1.02), 'yellow', rot=(58, 0, 12), bevel=0.03, parent=body)
    box('ArmR', (0.13, 0.42, 0.13), (0.36, -0.22, 1.02), 'yellow', rot=(58, 0, -12), bevel=0.03, parent=body)
    ico('HandL', 0.07, (-0.3, -0.44, 0.92), 'skin', subdiv=1, parent=body)
    ico('HandR', 0.07, (0.34, -0.44, 1.08), 'skin', subdiv=1, parent=body)
    torus('ShowBracelet', 0.07, 0.022, (0.34, -0.5, 1.2), 'magenta', major=10, minor=5, parent=body)
    ico('BeadA', 0.035, (0.34, -0.56, 1.24), 'amber', subdiv=1, parent=body)

def m_npc_keeper():
    """守路工：橙色反光背心、蓝帽子，手握铁锹，身旁一只锥桶。"""
    root = empty('NpcKeeper')
    body = _person(root, {'scale': 1.0, 'coat': 'orange', 'coat2': 'orange', 'pants': 'slate', 'hat': 'cap', 'hat_mat': 'blue', 'skin': 'skin_dk', 'belt': 'ink'})
    for z in (1.05, 1.28):
        box('Strip', (0.52, 0.05, 0.07), (0, -0.24, z), 'white', bevel=0.01, parent=body)
        box('StripB', (0.52, 0.05, 0.07), (0, 0.24, z), 'white', bevel=0.01, parent=body)
    cyl('ShovelShaft', 0.028, 1.5, (0.46, -0.06, 0.95), 'wood', verts=6, bevel=0.005, parent=body)
    box('ShovelBlade', (0.24, 0.05, 0.34), (0.46, -0.06, 0.14), 'steel', bevel=0.03, parent=body)
    box('ShovelGrip', (0.2, 0.06, 0.06), (0.46, -0.06, 1.72), 'wood', bevel=0.02, parent=body)
    cone('Cone', 0.24, 0.56, (-0.72, -0.1, 0.3), 'orange', verts=8, bevel=0.03, parent=root)
    box('ConeBase', (0.48, 0.48, 0.06), (-0.72, -0.1, 0.03), 'ink', bevel=0.02, parent=root)
    cyl('ConeBand', 0.135, 0.1, (-0.72, -0.1, 0.34), 'white', verts=8, r2=0.1, bevel=0.01, parent=root)

def m_npc_family():
    """朝圣的一家人：母亲背着发烧的婴儿，父亲提着最后半壶水。"""
    root = empty('NpcFamily')
    mom = _person(root, {'scale': 0.9, 'coat': 'red_dk', 'coat2': 'red', 'pants': 'cloth_dk', 'hat': 'scarf', 'hat_mat': 'amber', 'belt': 'canvas'})
    cyl('Skirt', 0.4, 0.6, (0, 0, 0.42), 'cloth_dk', verts=10, r2=0.3, bevel=0.04, parent=mom)
    box('Sling', (0.62, 0.36, 0.5), (0, 0.24, 1.18), 'canvas', bevel=0.08, parent=mom)
    box('SlingStrap', (0.1, 0.04, 0.5), (-0.2, -0.24, 1.2), 'canvas_dk', rot=(0, 0, -12), bevel=0.02, parent=mom)
    ico('BabyHead', 0.1, (0.18, 0.44, 1.4), 'skin', subdiv=1, parent=mom)
    ico('BabyHat', 0.085, (0.18, 0.46, 1.46), 'pink', subdiv=1, scale=(1.0, 1.0, 0.7), parent=mom)
    man = empty('Man', (0.86, 0.12, 0), parent=root)
    _person(man, {'scale': 1.0, 'coat': 'slate', 'coat2': 'teal', 'pants': 'cloth_dk', 'hat': 'beanie', 'hat_mat': 'teal', 'skin': 'skin_dk'})
    box('Pack', (0.36, 0.24, 0.46), (0, 0.26, 1.2), 'canvas_dk', bevel=0.045, parent=man)
    cyl('Bedroll', 0.09, 0.4, (0, 0.26, 1.48), 'red', rot=(0, 90, 0), verts=9, bevel=0.02, parent=man)
    cyl('Flask', 0.1, 0.36, (0.42, -0.24, 0.86), 'steel', verts=9, bevel=0.03, parent=man)
    cyl('FlaskCap', 0.05, 0.08, (0.42, -0.24, 1.08), 'amber', verts=8, bevel=0.01, parent=man)
    box('ArmHold', (0.14, 0.42, 0.14), (0.36, -0.12, 1.06), 'teal', rot=(40, 0, -10), bevel=0.03, parent=man)

def m_npc_photographer():
    """等金山的摄影者：三脚架、相机、毛线帽，跪在路边等一场日照金山。"""
    root = empty('NpcPhotographer')
    for i, (dx, dy) in enumerate(((-0.32, 0.16), (0.32, 0.16), (0.0, -0.3))):
        cyl('Tripod%d' % i, 0.022, 1.18, (dx * 0.55, -0.5 + dy * 0.55, 0.56), 'ink', rot=(dy * 34, -dx * 34, 0), verts=5, bevel=0, parent=root)
    box('TripodHead', (0.14, 0.14, 0.1), (0, -0.5, 1.14), 'ink', bevel=0.02, parent=root)
    box('Camera', (0.26, 0.22, 0.2), (0, -0.52, 1.3), 'ink', bevel=0.03, parent=root)
    cyl('Lens', 0.085, 0.24, (0, -0.72, 1.3), 'steel', rot=(90, 0, 0), verts=10, bevel=0.02, parent=root)
    cyl('LensGlass', 0.07, 0.04, (0, -0.85, 1.3), 'glass', rot=(90, 0, 0), verts=10, bevel=0.01, parent=root)
    box('CamTop', (0.16, 0.12, 0.07), (0, -0.5, 1.44), 'slate', bevel=0.02, parent=root)
    p = empty('Kneeler', (0.62, 0.42, 0), parent=root)
    box('Shin', (0.2, 0.5, 0.18), (0, 0.1, 0.12), 'olive', bevel=0.05, parent=p)
    box('Thigh', (0.22, 0.24, 0.5), (0, -0.18, 0.4), 'olive', rot=(14, 0, 0), bevel=0.05, parent=p)
    cyl('Torso', 0.27, 0.56, (0, -0.26, 0.82), 'olive', rot=(28, 0, 0), verts=9, r2=0.21, bevel=0.03, parent=p)
    box('ArmL', (0.14, 0.56, 0.14), (-0.28, -0.5, 0.94), 'green_dk', rot=(62, 0, 22), bevel=0.03, parent=p)
    box('ArmR', (0.14, 0.56, 0.14), (0.22, -0.5, 0.94), 'green_dk', rot=(62, 0, -30), bevel=0.03, parent=p)
    ico('Head', 0.16, (0, -0.4, 1.24), 'skin', subdiv=1, parent=p)
    ico('Beanie', 0.175, (0, -0.38, 1.32), 'amber', subdiv=1, scale=(1.0, 1.0, 0.78), parent=p)
    box('Scarf', (0.3, 0.3, 0.12), (0, -0.24, 1.1), 'red', bevel=0.04, parent=p)
    box('Bag', (0.4, 0.28, 0.3), (-0.66, 0.36, 0.15), 'canvas_dk', bevel=0.05, parent=root)
    box('BagFlap', (0.42, 0.3, 0.08), (-0.66, 0.36, 0.3), 'wood', bevel=0.02, parent=root)

def m_npc_returner():
    """还愿的男人：青绿外套、红毛线帽，背包上卷着行囊，手腕系着红绳，手里捧着哈达。"""
    root = empty('NpcReturner')
    body = _person(root, {'scale': 1.0, 'coat': 'teal', 'coat2': 'teal', 'pants': 'slate', 'hat': 'beanie', 'hat_mat': 'red_dk', 'belt': 'canvas'})
    box('Pack', (0.38, 0.26, 0.46), (0, 0.27, 1.2), 'canvas_dk', bevel=0.045, parent=body)
    box('PackFlap', (0.4, 0.28, 0.1), (0, 0.27, 1.4), 'wood', bevel=0.03, parent=body)
    cyl('Bedroll', 0.095, 0.44, (0, 0.27, 1.5), 'amber', rot=(0, 90, 0), verts=9, bevel=0.02, parent=body)
    torus('Ribbon', 0.085, 0.028, (0.41, -0.03, 0.92), 'red', rot=(0, 90, 0), major=10, minor=5, parent=body)
    box('RibbonTail', (0.05, 0.03, 0.3), (0.44, -0.1, 0.78), 'red', rot=(14, 0, 8), bevel=0.01, parent=body)
    box('Khata', (0.1, 0.04, 0.52), (0.3, -0.28, 1.06), 'white', rot=(16, 0, -14), bevel=0.015, parent=body)
    box('Khata2', (0.1, 0.04, 0.4), (0.22, -0.3, 0.96), 'white', rot=(24, 0, 8), bevel=0.015, parent=body)
    box('ArmRaise', (0.14, 0.46, 0.14), (0.34, -0.2, 1.14), 'teal', rot=(46, 0, -8), bevel=0.03, parent=body)
    ico('HandRaise', 0.075, (0.3, -0.42, 1.02), 'skin', subdiv=1, parent=body)

def m_npc_teacher():
    """乡小的老师：发髻、眼镜、绿长裙，抱着一摞课本，肩上挎着旧书包。"""
    root = empty('NpcTeacher')
    body = _person(root, {'scale': 0.94, 'coat': 'teal', 'coat2': 'green_dk', 'pants': 'cloth_dk', 'hat': 'bun', 'belt': 'wood'})
    cyl('Skirt', 0.4, 0.62, (0, 0, 0.42), 'green_dk', verts=10, r2=0.3, bevel=0.04, parent=body)
    torus('GlassL', 0.05, 0.012, (-0.062, -0.165, 1.72), 'ink', rot=(90, 0, 0), major=10, minor=4, parent=body)
    torus('GlassR', 0.05, 0.012, (0.062, -0.165, 1.72), 'ink', rot=(90, 0, 0), major=10, minor=4, parent=body)
    box('GlassBridge', (0.04, 0.02, 0.015), (0, -0.17, 1.72), 'ink', bevel=0, parent=body)
    box('ArmL', (0.14, 0.46, 0.14), (-0.3, -0.24, 1.08), 'teal', rot=(58, 0, 16), bevel=0.03, parent=body)
    box('ArmR', (0.14, 0.46, 0.14), (0.3, -0.24, 1.08), 'teal', rot=(58, 0, -16), bevel=0.03, parent=body)
    ico('HandL', 0.07, (-0.26, -0.46, 0.98), 'skin', subdiv=1, parent=body)
    ico('HandR', 0.07, (0.26, -0.46, 0.98), 'skin', subdiv=1, parent=body)
    for i, (m, w) in enumerate((('red', 0.36), ('amber', 0.34), ('cyan', 0.33), ('canvas', 0.35))):
        box('Book%d' % i, (w, 0.26, 0.075), (0, -0.42, 0.9 + i * 0.08), m, rot=(0, 0, (i - 1.5) * 5), bevel=0.015, parent=body)
    box('Satchel', (0.14, 0.34, 0.3), (0.42, 0.08, 0.92), 'wood', bevel=0.04, parent=body)
    box('SatchelStrap', (0.05, 0.04, 0.6), (0.2, -0.2, 1.2), 'wood', rot=(0, 0, -24), bevel=0.01, parent=body)

def m_npc_courier():
    """送药的骑手：黄色头盔、青色工服，电动车后座绑着带白十字的保温药箱。"""
    root = empty('NpcCourier')
    s = empty('Scooter', (-0.86, 0.05, 0), (0, 0, 0.08), parent=root)
    for i, wy in enumerate((-0.56, 0.56)):
        torus('Wheel%d' % i, 0.23, 0.07, (0, wy, 0.23), 'rubber', rot=(0, 90, 0), major=14, minor=6, parent=s)
        cyl('Hub%d' % i, 0.09, 0.06, (0, wy, 0.23), 'steel', rot=(0, 90, 0), verts=8, parent=s)
    box('Deck', (0.22, 0.74, 0.08), (0, 0.0, 0.26), 'cyan', bevel=0.03, parent=s)
    box('RearBody', (0.26, 0.42, 0.26), (0, 0.42, 0.42), 'white', bevel=0.05, parent=s)
    box('Seat', (0.22, 0.42, 0.08), (0, 0.34, 0.58), 'ink', bevel=0.03, parent=s)
    cyl('Stem', 0.035, 0.86, (0, -0.48, 0.66), 'steel', rot=(-14, 0, 0), verts=6, bevel=0.01, parent=s)
    box('Handle', (0.5, 0.05, 0.05), (0, -0.58, 1.08), 'ink', bevel=0.015, parent=s)
    ico('Headlight', 0.08, (0, -0.6, 0.92), 'amber', subdiv=1, parent=s)
    box('MedBox', (0.44, 0.44, 0.44), (0, 0.62, 0.86), 'cyan', bevel=0.05, parent=s)
    box('CrossA', (0.24, 0.07, 0.03), (0, 0.62, 1.09), 'white', bevel=0.01, parent=s)
    box('CrossB', (0.07, 0.24, 0.03), (0, 0.62, 1.09), 'white', bevel=0.01, parent=s)
    box('CrossSideA', (0.03, 0.07, 0.24), (0.225, 0.62, 0.86), 'white', bevel=0.01, parent=s)
    box('CrossSideB', (0.03, 0.24, 0.07), (0.225, 0.62, 0.86), 'white', bevel=0.01, parent=s)
    body = _person(root, {'scale': 0.96, 'coat': 'cyan', 'coat2': 'blue', 'pants': 'slate', 'hat': 'helmet', 'hat_mat': 'yellow', 'belt': 'ink'})
    box('PackSmall', (0.32, 0.2, 0.36), (0, 0.24, 1.18), 'blue', bevel=0.04, parent=body)
    box('Phone', (0.07, 0.03, 0.13), (0.36, -0.22, 1.05), 'ink', bevel=0.01, parent=body)

MODELS = {
    'pilgrim': m_pilgrim, 'companion': m_companion, 'horse': m_horse, 'yak': m_yak,
    'npc_kneeler': m_npc_kneeler, 'npc_blindman': m_npc_blindman, 'npc_dog': m_npc_dog,
    'npc_oldwoman': m_npc_oldwoman, 'npc_student': m_npc_student, 'npc_tourist': m_npc_tourist,
    'npc_monk': m_npc_monk, 'npc_child': m_npc_child, 'npc_keeper': m_npc_keeper,
    'npc_family': m_npc_family, 'npc_photographer': m_npc_photographer, 'npc_returner': m_npc_returner,
    'npc_teacher': m_npc_teacher, 'npc_courier': m_npc_courier,
    'bike': m_bike, 'oxcart': m_oxcart, 'trike': m_trike, 'tractor': m_tractor,
    'truck': m_truck, 'camp': m_camp, 'prayerwheel': m_prayerwheel, 'manistone': m_manistone,
    'pine': m_pine, 'rock': m_rock, 'lanternpost': m_lantern_post,
    'stele': m_stele, 'potala': m_potala, 'gate': m_gate, 'minaret': m_minaret,
    'lighthouse': m_lighthouse, 'kailash': m_kailash,
}

def export(model_id):
    reset()
    MODELS[model_id]()
    bpy.context.view_layer.update()
    path = os.path.join(OUT, model_id + '.glb')
    bpy.ops.export_scene.gltf(
        filepath=path, export_format='GLB', use_selection=False,
        export_apply=True, export_yup=True, export_animations=False,
        export_skins=False, export_morph=False, export_cameras=False,
        export_lights=False, export_materials='EXPORT', export_texcoords=False, export_normals=False,
        export_extras=False,
    )
    tris = 0
    for ob in bpy.data.objects:
        if ob.type == 'MESH':
            tris += sum(len(p.vertices) - 2 for p in ob.data.polygons)
    size = os.path.getsize(path)
    print(f'[ATLAS] exported {model_id}.glb  tris={tris}  bytes={size}')
    return {'id': model_id, 'tris': tris, 'bytes': size}

if __name__ == '__main__':
    argv = sys.argv
    args = argv[argv.index('--') + 1:] if '--' in argv else []
    targets = args if args else list(MODELS.keys())
    stats = []
    for mid in targets:
        if mid not in MODELS:
            print('[ATLAS] unknown model', mid)
            continue
        stats.append(export(mid))
    sp = os.path.join(OUT, '_stats.json')
    old = {}
    if os.path.exists(sp):
        try:
            old = {x['id']: x for x in json.load(open(sp, 'r', encoding='utf-8'))}
        except Exception:
            old = {}
    for s in stats:
        old[s['id']] = s
    json.dump(list(old.values()), open(sp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('[ATLAS] done', len(stats), 'models')
