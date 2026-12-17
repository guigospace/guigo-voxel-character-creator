# render_previa.py — renderiza as cenas assadas por previa_armas.mjs (Blender sem janela).
#   blender -b --factory-startup -P ferramentas/render_previa.py -- cena1.json cena2.json ...
# Three.js (Y para cima) → Blender (Z para cima): (x, y, z) → (x, -z, y).
import bpy, json, sys, math

def limpar():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)

def material():
    mat = bpy.data.materials.new('voxel')
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    attr = nt.nodes.new('ShaderNodeVertexColor'); attr.layer_name = 'Col'
    nt.links.new(attr.outputs[0], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.9
    return mat

def cena(arq):
    from mathutils import Vector
    d = json.load(open(arq, encoding='utf8'))
    limpar()
    n = d['n']
    vista = d.get('vista', 'frente')
    ang = {'frente': (-0.8, -1.0), 'lado': (-1.0, -0.05), 'esquerda': (1.0, -0.6), 'tras': (0.6, 1.0)}.get(vista, (-0.8, -1.0))
    nrm = math.hypot(*ang); dx, dy = ang[0] / nrm, ang[1] / nrm
    perp = (-dy, dx)          # cópias lado a lado, perpendiculares à direção da câmera
    if perp[0] < 0: perp = (-perp[0], -perp[1])
    mat = material()
    for k in range(n):
        verts, faces, cols = [], [], []
        for m in d['malhas']:
            if m.get('k', 0) != k: continue
            base = len(verts)
            p, c, idx = m['p'], m['c'], m['i']
            for j in range(0, len(p), 3):
                verts.append((p[j], -p[j + 2], p[j + 1]))
                cols.append((c[j], c[j + 1], c[j + 2]))
            for j in range(0, len(idx), 3):
                faces.append((base + idx[j], base + idx[j + 1], base + idx[j + 2]))
        me = bpy.data.meshes.new('q%d' % k)
        me.from_pydata(verts, [], faces)
        ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        for i, cc in enumerate(cols): ca.data[i].color = (cc[0], cc[1], cc[2], 1.0)
        me.materials.append(mat)
        ob = bpy.data.objects.new('q%d' % k, me); bpy.context.scene.collection.objects.link(ob)
        ob.location = (perp[0] * 1.2 * k, perp[1] * 1.2 * k, 0)
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0))
    meio = (perp[0] * 1.2 * (n - 1) / 2, perp[1] * 1.2 * (n - 1) / 2)
    sc = bpy.context.scene
    if sc.world is None: sc.world = bpy.data.worlds.new('mundo')
    sc.world.color = (0.93, 0.94, 0.96)
    sc.render.engine = 'BLENDER_WORKBENCH'
    sh = sc.display.shading
    sh.light = 'STUDIO'; sh.color_type = 'VERTEX'; sh.show_shadows = True; sh.shadow_intensity = 0.35
    sh.show_cavity = True; sh.cavity_type = 'BOTH'
    sc.display.light_direction = (-0.4, -0.5, 0.75)
    sh.background_type = 'VIEWPORT'; sh.background_color = (0.93, 0.94, 0.96)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = max(2.2, 1.2 * n + 0.3)
    alvo = (meio[0], meio[1], 1.0)
    dist = 12
    cam.location = (alvo[0] + dx * dist, alvo[1] + dy * dist, alvo[2] + 0.3 * dist)
    dirv = (alvo[0] - cam.location[0], alvo[1] - cam.location[1], alvo[2] - cam.location[2])
    cam.rotation_euler = Vector(dirv).to_track_quat('-Z', 'Y').to_euler()
    sc.render.resolution_x = int(480 * n)
    sc.render.resolution_y = int(sc.render.resolution_x * 2.5 / cam.data.ortho_scale)
    sc.render.filepath = d['saida']
    bpy.ops.render.render(write_still=True)
    print('[previa]', d['saida'])

def grade(d):
    """Painéis já deslocados no plano da imagem (previa_armas.mjs): câmera ortográfica de frente, um pouco de cima."""
    from mathutils import Vector
    limpar()
    for c in list(bpy.data.curves): bpy.data.curves.remove(c)
    mat = material()
    verts, faces, cols = [], [], []
    for m in d['malhas']:
        base = len(verts)
        p, c, idx = m['p'], m['c'], m['i']
        for j in range(0, len(p), 3):
            verts.append((p[j], -p[j + 2], p[j + 1]))
            cols.append((c[j], c[j + 1], c[j + 2]))
        for j in range(0, len(idx), 3):
            faces.append((base + idx[j], base + idx[j + 1], base + idx[j + 2]))
    me = bpy.data.meshes.new('paineis')
    me.from_pydata(verts, [], faces)
    ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i, cc in enumerate(cols): ca.data[i].color = (cc[0], cc[1], cc[2], 1.0)
    me.materials.append(mat)
    ob = bpy.data.objects.new('paineis', me); bpy.context.scene.collection.objects.link(ob)
    xs = [r['x'] for r in d['rotulos']]; ys = sorted(set(r['y'] for r in d['rotulos']))
    m = d.get('margem', 0.85)
    # a margem cresce até caber tudo o que foi desenhado (uma lâmina comprida de lado sai do painel)
    vx = [v[0] for v in verts] or [0.0]
    x0, x1 = min(min(xs) - m, min(vx) - 0.1), max(max(xs) + m, max(vx) + 0.1)
    vz = [v[2] for v in verts] or [0.0]
    y0, y1 = min(min(ys) - 0.15, min(vz) - 0.1), max(max(ys) + 2.15, max(vz) + 0.1)
    # chão de cada linha e rótulos
    for y in ys:   # linha do chão de cada fileira
        bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, 0, y - 0.012))
        pl = bpy.context.active_object; pl.scale = (x1 - x0, 0.9, 0.02)
    for r in (d['rotulos'] if d.get('textos', True) else []):
        cu = bpy.data.curves.new('t', type='FONT'); cu.body = r['texto']; cu.size = 0.085; cu.align_x = 'CENTER'
        t = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(t)
        t.location = (r['x'], -0.9, r['y'] + 2.02); t.rotation_euler = (math.radians(90), 0, 0)
    sc = bpy.context.scene
    if sc.world is None: sc.world = bpy.data.worlds.new('mundo')
    sc.render.engine = 'BLENDER_WORKBENCH'
    sh = sc.display.shading
    sh.light = 'STUDIO'; sh.color_type = 'VERTEX'; sh.show_shadows = False
    sh.show_cavity = True; sh.cavity_type = 'BOTH'
    try: sc.view_settings.view_transform = 'Standard'
    except TypeError: pass
    sc.display.light_direction = (-0.4, -0.5, 0.75)
    sh.background_type = 'VIEWPORT'; sh.background_color = (0.93, 0.94, 0.96)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = 'ORTHO'
    w, h = x1 - x0, y1 - y0
    cam.data.ortho_scale = max(w, h)
    elev = math.radians(6)
    alvo = Vector(((x0 + x1) / 2, 0, (y0 + y1) / 2))
    cam.location = alvo + Vector((0, -30 * math.cos(elev), 30 * math.sin(elev)))
    cam.rotation_euler = (alvo - cam.location).to_track_quat('-Z', 'Y').to_euler()
    ppm = 230
    sc.render.resolution_x = int(w * ppm); sc.render.resolution_y = int(h * ppm)
    sc.render.filepath = d['saida']
    bpy.ops.render.render(write_still=True)
    print('[previa]', d['saida'])

argv = sys.argv[sys.argv.index('--') + 1:]
for a in argv:
    d = json.load(open(a, encoding='utf8'))
    if d.get('grade'): grade(d)
    else: cena(a)
