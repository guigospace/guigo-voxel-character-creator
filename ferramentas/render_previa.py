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

argv = sys.argv[sys.argv.index('--') + 1:]
for a in argv: cena(a)
