# Maqueta de Monte Caliza para la portada de crusol.
# Uso: blender -b -P maqueta.py -- <salida_dir> <d|m> [frames]   (frames: "1,60,110" para prueba; vacío = todos)
# La geometría es la misma de sistemas/lotes/ (eje, hileras, lindero), en unidades del plano * S.
import bpy, bmesh, math, sys, json, os
from mathutils import Vector, Quaternion

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'render')
MODO = argv[1] if len(argv) > 1 else 'd'
SOLO = [int(x) for x in argv[2].split(',')] if len(argv) > 2 and argv[2] else None
NF = 120 if MODO == 'd' else 72

# ---------- geometría del plano ----------
K, RW, DEP_IN, CX, CY, ROT, GR = 4.6, 14, 78, 436, 290, -0.07, math.pi / 180
def eje(t):
    rx = 292 + 16 * math.sin(2 * t + .6); ry = 138 + 10 * math.cos(3 * t)
    x, y = rx * math.cos(t), ry * math.sin(t); c, s = math.cos(ROT), math.sin(ROT)
    return (CX + x * c - y * s, CY + x * s + y * c)
def pt(t, d):
    a, b, p = eje(t - 1e-4), eje(t + 1e-4), eje(t)
    tx, ty = b[0] - a[0], b[1] - a[1]; L = math.hypot(tx, ty)
    return (p[0] + d * ty / L, p[1] - d * tx / L)
def dist(a, b): return math.hypot(b[0] - a[0], b[1] - a[1])
def area(ps):
    s = 0
    for i in range(len(ps)):
        a, b = ps[i], ps[(i + 1) % len(ps)]; s += a[0] * b[1] - b[0] * a[1]
    return abs(s) / 2
LINDERO = [(52,170),(292,44),(606,46),(852,196),(850,340),(724,492),(430,552),(156,506),(26,360),(26,236)]
def hasta_lindero(t):
    o, q = pt(t, RW), pt(t, RW + 1); d = (q[0] - o[0], q[1] - o[1]); best = 400
    for i in range(len(LINDERO)):
        a, b = LINDERO[i], LINDERO[(i + 1) % len(LINDERO)]; ex, ey = b[0] - a[0], b[1] - a[1]
        den = d[0] * ey - d[1] * ex
        if abs(den) < 1e-9: continue
        sd = ((a[0] - o[0]) * ey - (a[1] - o[1]) * ex) / den; u = ((a[0] - o[0]) * d[1] - (a[1] - o[1]) * d[0]) / den
        if sd > 0 and 0 <= u <= 1 and sd < best: best = sd
    return RW + best
def hilera(t0, t1, d1, d2, pesos):
    N = 600; acum = [0]; prev = pt(t0, d1)
    for i in range(1, N + 1):
        p = pt(t0 + (t1 - t0) * i / N, d1); acum.append(acum[-1] + dist(prev, p)); prev = p
    tot = sum(pesos); cortes = [t0]; run = 0; j = 0
    for k in range(len(pesos) - 1):
        run += pesos[k] / tot * acum[N]
        while acum[j] < run: j += 1
        cortes.append(t0 + (t1 - t0) * j / N)
    cortes.append(t1); out = []
    for m in range(len(pesos)):
        ta, tb = cortes[m], cortes[m + 1]; fr, fo = [], []
        for q in range(7):
            t = ta + (tb - ta) * q / 6; fr.append(pt(t, d1)); fo.append(pt(t, d2(t) if callable(d2) else d2))
        poly = fr + fo[::-1]
        out.append(dict(poly=poly, fr=fr, m2=round(area(poly) / (K * K), 1)))
    return out
HILERAS = [
    ('A', 194, 346, RW, hasta_lindero, {2:'vend',7:'vend',5:'apar'}, [1.22,1,1.04,.97,1,1.03,.98,1,1.02,1.2]),
    ('B', 225, 315, -RW, -RW - DEP_IN, {1:'vend',4:'vend',3:'apar'}, [1.12,1,.96,1.04,1,1.1]),
    ('C', 135, 45, -RW, -RW - DEP_IN, {2:'vend',6:'vend',5:'apar'}, [1.1,1.02,1,.97,1,1.12]),
    ('D', 166, 14, RW, hasta_lindero, {3:'vend',8:'vend',9:'vend',4:'apar'}, [1.2,.98,1,1.03,1,1,.97,1.04,1,1.16])]
LOTES = []
for m, t0, t1, d1, d2, est, pesos in HILERAS:
    for k, g in enumerate(hilera(t0 * GR, t1 * GR, d1, d2, pesos)):
        i = k + 1; g.update(id=f'{m}-{i:02d}', st=est.get(i, 'disp')); LOTES.append(g)

S = 0.0125
def V2(p): return ((p[0] - CX) * S, -(p[1] - 298) * S)
def centro(ps): return (sum(p[0] for p in ps) / len(ps), sum(p[1] for p in ps) / len(ps))
def encoger(ps, f):
    c = centro(ps); return [(c[0] + (x - c[0]) * f, c[1] + (y - c[1]) * f) for x, y in ps]
def esc(ps, f, dx=0, dz=0): return [(CX + (x - CX) * f + dx, 298 + (y - 298) * f + dz) for x, y in ps]
def loop(d, n=200): return [pt(i / n * math.tau, d) for i in range(n)]
def elipse(dr, t):  # curva paralela "por dentro" sin cruces en las puntas del circuito
    rx = 292 + 16 * math.sin(2 * t + .6) - dr; ry = 138 + 10 * math.cos(3 * t) - dr
    x, y = rx * math.cos(t), ry * math.sin(t); c, s = math.cos(ROT), math.sin(ROT)
    return (CX + x * c - y * s, CY + x * s + y * c)
def loop_in(dr, n=200): return [elipse(dr, i / n * math.tau) for i in range(n)]

# ---------- escena ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1]

def material(nombre, color, rough=.85, bump=0.0, escala=60, sheen=0, spec=.4, coat=0):
    m = bpy.data.materials.new(nombre); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = srgb(color); b.inputs['Roughness'].default_value = rough
    b.inputs['Specular IOR Level'].default_value = spec
    if sheen: b.inputs['Sheen Weight'].default_value = sheen
    if coat: b.inputs['Coat Weight'].default_value = coat
    if bump:
        tx = nt.nodes.new('ShaderNodeTexNoise'); tx.inputs['Scale'].default_value = escala; tx.inputs['Detail'].default_value = 8
        bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .002
        nt.links.new(tx.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m

def obj_de_caras(nombre, verts, caras, mat, grosor, z0, bevel=0.004, segs=2):
    me = bpy.data.meshes.new(nombre); me.from_pydata(verts, [], caras); me.update()
    ob = bpy.data.objects.new(nombre, me); sc.collection.objects.link(ob)
    ob.data.materials.append(mat); ob.location.z = z0
    so = ob.modifiers.new('grosor', 'SOLIDIFY'); so.thickness = grosor; so.offset = 1; so.use_even_offset = True
    if bevel:
        bv = ob.modifiers.new('bisel', 'BEVEL'); bv.width = bevel; bv.segments = segs; bv.limit_method = 'ANGLE'; bv.angle_limit = math.radians(40)
    return ob

def losa(nombre, pts, z0, h, mat, bevel=0.004):
    vs = [(x, y, 0) for x, y in map(V2, pts)]
    return obj_de_caras(nombre, vs, [list(range(len(vs)))], mat, h, z0, bevel)

def anillo(nombre, ext, inn, z0, h, mat, bevel=0.003):
    n = len(ext); vs = [(*V2(p), 0) for p in ext] + [(*V2(p), 0) for p in inn]
    caras = [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]
    return obj_de_caras(nombre, vs, caras, mat, h, z0, bevel)

def nodos(m): return m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes['Principled BSDF']
def madera(nombre, c1, c2, escala=6):
    m = material(nombre, c1, .78); n, L, b = nodos(m)
    tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.6, .6, 26)
    ns = n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = escala; ns.inputs['Detail'].default_value = 6; ns.inputs['Distortion'].default_value = 1.5
    wv = n.new('ShaderNodeTexWave'); wv.inputs['Scale'].default_value = 1.2; wv.inputs['Distortion'].default_value = 3; wv.inputs['Detail'].default_value = 3
    L.new(tc.outputs['Object'], mp.inputs['Vector']); L.new(mp.outputs['Vector'], wv.inputs['Vector']); L.new(mp.outputs['Vector'], ns.inputs['Vector'])
    mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = srgb(c1); mx.inputs[7].default_value = srgb(c2)
    L.new(wv.outputs['Fac'], mx.inputs['Factor']); L.new(mx.outputs[2], b.inputs['Base Color'])
    bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .08; bp.inputs['Distance'].default_value = .001
    L.new(ns.outputs['Fac'], bp.inputs['Height']); L.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m
def carton(nombre, c, grano=.06, rough=.9):  # cartón pluma / papel de maqueta: mate, fibra fina
    return material(nombre, c, rough, grano, 900, spec=.25)
def fieltro(nombre, c1, c2):  # pasto de maqueta (flock): color irregular, aterciopelado
    m = material(nombre, c1, 1, sheen=1); n, L, b = nodos(m)
    ns = n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 90; ns.inputs['Detail'].default_value = 10
    mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = srgb(c1); mx.inputs[7].default_value = srgb(c2)
    L.new(ns.outputs['Fac'], mx.inputs['Factor']); L.new(mx.outputs[2], b.inputs['Base Color'])
    fn = n.new('ShaderNodeTexNoise'); fn.inputs['Scale'].default_value = 1400; fn.inputs['Detail'].default_value = 2
    bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .9; bp.inputs['Distance'].default_value = .004
    L.new(fn.outputs['Fac'], bp.inputs['Height']); L.new(bp.outputs['Normal'], b.inputs['Normal'])
    b.inputs['Sheen Tint'].default_value = srgb(c2)
    return m
def espuma(nombre, c1, c2):  # árboles de espuma / liquen
    m = material(nombre, c1, 1); n, L, b = nodos(m)
    vo = n.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 160
    ns = n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 40
    mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = srgb(c1); mx.inputs[7].default_value = srgb(c2)
    L.new(ns.outputs['Fac'], mx.inputs['Factor']); L.new(mx.outputs[2], b.inputs['Base Color'])
    bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 1; bp.inputs['Distance'].default_value = .01
    L.new(vo.outputs['Distance'], bp.inputs['Height']); L.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m

M = dict(
    calle=carton('calle', '#8C8A82', .12), parque=fieltro('pasto', '#5D7F4A', '#7E9A5C'), andador=carton('andador', '#E9E2D2', .05),
    casa=carton('casa', '#F7F5F0', .03, .7), techo=carton('techo', '#ECE8E0', .04, .75),
    poste=material('alfiler', '#C9CCCF', .25, spec=.8), bandera=carton('bandera', '#F2B33D', .03, .8),
    agua=material('acrilico', '#5FA9B5', .04, spec=.8, coat=1), tronco=madera('tronco', '#8A6F4E', '#6E573C'),
    vidrio=material('vidrio', '#26332F', .1, spec=.7))
COPAS = [espuma('copa1', '#3D5C2E', '#5F7F3F'), espuma('copa2', '#4A6A34', '#6C8C47'), espuma('copa3', '#34522C', '#55733B')]

# mesa de trabajo: linóleo verde oscuro, se pierde en la penumbra
bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, -.36)); mesa = bpy.context.object; mesa.name = 'mesa'
mesa.data.materials.append(material('linoleo', '#0C1C17', .62, .05, 300, spec=.35))

# terreno en capas de madera balsa (curvas de nivel, baja hacia el sur)
CAPAS = 5
for i in range(CAPAS):
    f = 1 + (CAPAS - 1 - i) * .022; dz = (CAPAS - 1 - i) * 3.5
    losa('capa%d' % i, esc(LINDERO, f, 0, dz), -.36 + i * .072, .072, madera('balsa%d' % i, '#D8C6A4' if i % 2 else '#CFBB96', '#C4AE88'), .002)
# calles
anillo('circuito', loop(RW + 1), loop(-RW - 1), 0, .014, M['calle'])
def tira(a, b, w):
    dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy); nx, ny = -dy / L * w / 2, dx / L * w / 2
    return [(a[0] + nx, a[1] + ny), (b[0] + nx, b[1] + ny), (b[0] - nx, b[1] - ny), (a[0] - nx, a[1] - ny)]
losa('av_monte', tira(pt(math.pi, RW), (24, eje(math.pi)[1]), 2 * RW + 2), 0, .014, M['calle'], .002)
losa('henequen', tira(pt(0, RW), (852, eje(0)[1] + 4), 2 * RW + 2), 0, .014, M['calle'], .002)
# parque, andador, casa club, alberca
losa('parque', loop_in(RW + DEP_IN + 3), 0, .03, M['parque'], .004)
anillo('andador', loop_in(RW + DEP_IN + 13), loop_in(RW + DEP_IN + 18), .03, .006, M['andador'], .001)
def caja(nombre, loc, dim, mat, bevel=.006):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.name = nombre; o.scale = dim
    bpy.ops.object.transform_apply(scale=True); o.data.materials.append(mat)
    if bevel: bv = o.modifiers.new('b', 'BEVEL'); bv.width = bevel; bv.segments = 2
    return o
caja('club', (.15, .05, .03 + .08), (.62, .36, .16), M['casa'])
caja('club_techo', (.15, .05, .03 + .165), (.66, .4, .012), M['techo'], .003)
caja('alberca', (.62, -.02, .035), (.34, .16, .012), M['agua'], .002)

# árboles tipo maqueta: esfera de espuma sobre palito
def arbol(p, r, n):
    x, y = V2(p)
    bpy.ops.mesh.primitive_cylinder_add(radius=.009, depth=.1, location=(x, y, .03 + .05)); bpy.context.object.data.materials.append(M['tronco'])
    tx = bpy.data.textures.get('espuma') or bpy.data.textures.new('espuma', 'CLOUDS'); tx.noise_scale = .02; tx.noise_depth = 5
    for j, (ox, oy, oz, rr) in enumerate([(0, 0, 0, 1), (.45, .2, -.25, .7), (-.35, .3, -.15, .75), (.1, -.42, -.2, .68)]):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=r * rr, location=(x + ox * r, y + oy * r, .03 + .08 + r * .85 + oz * r)); c = bpy.context.object
        c.data.materials.append(COPAS[(n + j) % 3]); bpy.ops.object.shade_smooth()
        dm = c.modifiers.new('d', 'DISPLACE'); dm.texture = tx; dm.strength = r * .4
for i in range(34):
    t = i / 34 * math.tau + .05
    if abs(math.sin(t)) < .35 and -.2 < math.cos(t) < .5: continue
    arbol(elipse(RW + DEP_IN + 8, t), .075 + .025 * math.sin(i * 2.3), i)
for i, p in enumerate([(90,250),(70,320),(120,190),(800,250),(790,310),(700,470),(200,480),(470,520),(600,70),(330,70),(150,440),(760,420)]):
    arbol(p, .09 + .02 * (i % 3), i)

# coches de maqueta sobre el circuito
CARROS = ['#C8453A', '#2F4F6F', '#E7E2D6', '#3B3B3B', '#D9A441', '#6E8C9C']
for i, t in enumerate([.4, 1.3, 2.2, 3.5, 4.4, 5.6]):
    x, y = V2(pt(t, 6 if i % 2 else -6)); a_, b_ = V2(pt(t - .01, 0)), V2(pt(t + .01, 0))
    ang = math.atan2(b_[1] - a_[1], b_[0] - a_[0])
    bpy.ops.object.empty_add(location=(x, y, .014)); g = bpy.context.object; g.rotation_euler.z = ang
    c = caja('carro', (0, 0, .022), (.11, .05, .03), material('carro%d' % i, CARROS[i], .35, coat=.6), .008); c.parent = g
    t_ = caja('cabina', (-.008, 0, .046), (.06, .044, .022), M['vidrio'], .006); t_.parent = g
# lotes
PAPEL = srgb('#F3EFE6'); DEST = dict(disp=srgb('#6E9F80'), apar=srgb('#E3A93E'), vend=srgb('#E8DDD8'))
MEZCLA = dict(disp=.85, apar=.85, vend=.5)
def mezcla(a, b, k): return [a[i] + (b[i] - a[i]) * k for i in range(4)]
def ease3(t): return 4 * t ** 3 if t < .5 else 1 - (-2 * t + 2) ** 3 / 2
def tramo(p, a, b): return min(1, max(0, (p - a) / (b - a)))
def p_de(f): return (f - 1) / (NF - 1)
def f_de(p): return 1 + p * (NF - 1)

for i, l in enumerate(LOTES):
    m = carton('lote_' + l['id'], '#F3EFE6', .05); l['mat'] = m
    ob = losa('lote_' + l['id'], encoger(l['poly'], .94), .014, .05, m, .005); l['ob'] = ob
    ob.rotation_euler.z = math.radians(.5 * math.sin(i * 7.3)); ob.location.x += .003 * math.sin(i * 3.1); ob.location.y += .003 * math.cos(i * 5.7)  # hecho a mano
    bsdf = m.node_tree.nodes['Principled BSDF']; col = bsdf.inputs['Base Color']
    a, b = .18 + i * .008, .3 + i * .008
    for k in (0, .25, .5, .75, 1):
        e = 1 - (1 - k) ** 3
        col.default_value = mezcla(PAPEL, DEST[l['st']], e * MEZCLA[l['st']])
        col.keyframe_insert('default_value', frame=round(f_de(a + (b - a) * k) * 100) / 100)
    l['c'] = centro(l['poly']); cx, cy = V2(l['c'])
    ang = math.atan2(-(l['fr'][6][1] - l['fr'][0][1]), l['fr'][6][0] - l['fr'][0][0])
    if l['st'] == 'vend':
        w = min(dist(l['fr'][0], l['fr'][6]) * S * .5, .4)
        bpy.ops.object.empty_add(location=(cx, cy, .064)); g = bpy.context.object; g.rotation_euler.z = ang
        casa = caja('casa_' + l['id'], (0, 0, .08), (w, w * .78, .16), M['casa'], .004); casa.parent = g
        bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=w * .74, depth=.1, location=(0, 0, .21)); t = bpy.context.object
        t.rotation_euler.z = math.pi / 4; t.scale = (1, .8, 1); t.data.materials.append(M['techo']); t.parent = g
        for sx in (-.28, .28):
            v = caja('ven', (sx * w, -w * .39 - .001, .09), (w * .18, .004, .05), M['vidrio'], 0); v.parent = g
        l['extra'] = g
    elif l['st'] == 'apar':
        bpy.ops.object.empty_add(location=(cx, cy, .064)); g = bpy.context.object
        bpy.ops.mesh.primitive_cylinder_add(radius=.007, depth=.34, location=(0, 0, .17)); po = bpy.context.object; po.data.materials.append(M['poste']); po.parent = g
        caja('bandera_' + l['id'], (.08, 0, .29), (.16, .004, .1), M['bandera'], 0).parent = g
        l['extra'] = g
    if l.get('extra'):
        g = l['extra']
        for k in (0, .33, .66, 1):
            e = 1 - (1 - k) ** 3
            s = max(.001, min(1.06, e * 1.1)) if k < 1 else 1
            g.scale = (s, s, s)
            g.keyframe_insert('scale', frame=round(f_de(a + (b - a) * k) * 100) / 100)

D06 = next(l for l in LOTES if l['id'] == 'D-06')
for p_, z in ((.7, .014), (.88, .014 + .12)):
    D06['ob'].location.z = z; D06['ob'].keyframe_insert('location', index=2, frame=f_de(p_))

# ---------- luz y cámara ----------
w = bpy.data.worlds.new('mundo'); sc.world = w; w.use_nodes = True
bg = w.node_tree.nodes['Background']; bg.inputs['Strength'].default_value = .5
env = w.node_tree.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'estudio.hdr'))
w.node_tree.links.new(env.outputs['Color'], bg.inputs['Color'])
bpy.ops.object.light_add(type='SUN', location=(0, 0, 10)); sol = bpy.context.object
sol.data.energy = 2.2; sol.data.angle = math.radians(9); sol.data.color = (1, .9, .74)
sol.rotation_euler = Vector((9, -6, 4.6)).to_track_quat('Z', 'Y').to_euler()  # luz baja desde el noroeste del plano
bpy.ops.object.light_add(type='AREA', location=(6, 6, 4)); fill = bpy.context.object
fill.data.energy = 90
bpy.ops.object.light_add(type='AREA', location=(-5, -6, 8)); caja_luz = bpy.context.object
caja_luz.data.energy = 1900; caja_luz.data.size = 5; caja_luz.data.color = (1, .95, .88)
caja_luz.rotation_euler = (Vector((0, 0, 0)) - caja_luz.location).to_track_quat('-Z', 'Y').to_euler()
bpy.ops.object.light_add(type='SPOT', location=(.5, -1, 11)); foco_mesa = bpy.context.object
foco_mesa.data.energy = 2600; foco_mesa.data.spot_size = math.radians(62); foco_mesa.data.spot_blend = 1; foco_mesa.data.color = (1, .93, .82)
foco_mesa.rotation_euler = (Vector((0, 0, -.4)) - foco_mesa.location).to_track_quat('-Z', 'Y').to_euler(); fill.data.size = 6; fill.data.color = (.75, .88, .82)
fill.rotation_euler = (Vector((0, 0, 0)) - fill.location).to_track_quat('-Z', 'Y').to_euler()

movil = MODO == 'm'
def T3(x, y, z): return Vector((x, -z, y))  # de coordenadas three.js a Blender
dx, dy = V2(D06['c']); dpos = Vector((dx, dy, 0))
CAMS = [(T3(-1.2, 5.6, 9.4), T3(.2, -.2, .4)), (T3(2.6, 7.4, 6.2), T3(.2, -.1, .2)),
        (dpos + Vector((1.6, -3.2, 2.6)), dpos + Vector((0, 0, .05)))]
for i, f in enumerate([1.6, 1.5, 1.35] if movil else [1.12, 1.1, 1.05]):
    P, Tg = CAMS[i]; CAMS[i] = (Tg + (P - Tg) * f, Tg)
cam_d = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cam_d); sc.collection.objects.link(cam); sc.camera = cam
cam_d.sensor_fit = 'VERTICAL'; cam_d.angle_y = math.radians(44 if movil else 34)
cam_d.shift_x = 0 if movil else -.27
cam_d.shift_y = .2 if movil else 0
cam_d.dof.use_dof = True; cam_d.dof.aperture_fstop = .32 if movil else .26
foco = bpy.data.objects.new('foco', None); sc.collection.objects.link(foco); cam_d.dof.focus_object = foco

pantalla = []
from bpy_extras.object_utils import world_to_camera_view
for f in range(1, NF + 1):
    p = p_de(f); a, b = ease3(tramo(p, .05, .45)), ease3(tramo(p, .55, .9))
    P = CAMS[0][0].lerp(CAMS[1][0], a).lerp(CAMS[2][0], b); Tg = CAMS[0][1].lerp(CAMS[1][1], a).lerp(CAMS[2][1], b)
    cam.location = P; cam.rotation_euler = (Tg - P).to_track_quat('-Z', 'Y').to_euler()
    cam.keyframe_insert('location', frame=f); cam.keyframe_insert('rotation_euler', frame=f)
    foco.location = Tg; foco.keyframe_insert('location', frame=f)
for fc in (cam.animation_data.action.fcurves if hasattr(cam.animation_data.action, 'fcurves') else []):
    for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'

# ---------- render ----------
sc.render.engine = 'CYCLES'
pref = bpy.context.preferences.addons['cycles'].preferences
for tipo in ('HIP', 'NONE'):
    try:
        pref.compute_device_type = tipo; pref.get_devices()
        if tipo == 'NONE' or any(d.type == tipo for d in pref.devices): break
    except Exception: pass
for d in pref.devices: d.use = (d.type != 'CPU') or pref.compute_device_type == 'NONE'
sc.cycles.device = 'GPU' if pref.compute_device_type != 'NONE' else 'CPU'
sc.cycles.samples = 96; sc.cycles.use_adaptive_sampling = True; sc.cycles.use_denoising = True
sc.render.film_transparent = False
sc.render.resolution_x, sc.render.resolution_y = (828, 1472) if movil else (1600, 900)
sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGB'
sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.view_settings.exposure = -.55
sc.frame_start, sc.frame_end = 1, NF
print('DISPOSITIVO', pref.compute_device_type, [d.name for d in pref.devices if d.use])

os.makedirs(bpy.path.abspath(OUT), exist_ok=True)
for f in (SOLO or range(1, NF + 1)):
    sc.frame_set(f)
    co = world_to_camera_view(sc, cam, Vector((dx, dy, .2 + D06['ob'].location.z)))
    pantalla.append([f, round(co.x, 4), round(1 - co.y, 4)])
    sc.render.filepath = os.path.join(OUT, f'f{f:03d}.png')
    bpy.ops.render.render(write_still=True)
    print('CUADRO', f, flush=True)
json.dump(dict(nf=NF, d06=pantalla, m2=D06['m2']), open(os.path.join(OUT, 'datos.json'), 'w'))
