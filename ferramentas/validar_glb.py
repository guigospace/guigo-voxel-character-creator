# validar_glb.py — abre no Blender os GLB de exportar_glb.mjs e confere com o <nome>.json ao lado de cada um.
#   blender --background --factory-startup --python-exit-code 1 --python ferramentas/validar_glb.py -- a.glb b.glb ...
#   (ou `npm run testar:glb`, que exporta e chama este script)
#
# Confere, em cada arquivo:
#  - importa sem erro;
#  - ossos: todos presentes (objetos vazios), com o nome e o pai certos, e nenhum a mais;
#  - malhas: as com nome (Rosto, Arma_*) pelo nome; as outras pelo osso; número de triângulos;
#  - cores por vértice: toda malha tem, variam, e a média é a do personagem;
#  - clipes: mesmos nomes, mesma duração, e, num instante de cada um, cada osso na mesma posição do three.js.
# glTF (Y para cima) → Blender (Z para cima): (x, y, z) → (x, -z, y).
import json, os, sys
import bpy

FPS = 60
TOL_TEMPO = 1e-3     # s
TOL_COR = 0.01       # 0..1, linear (o importador guarda as cores em 8 bits)
TOL_POSICAO = 0.0025 # m (1/10 de voxel; o Blender interpola a rotação de um jeito um pouco diferente do three.js)


def dizer(*a):
    print('[glb]', *a, flush=True)


def media_cor(malha):
    attr = malha.color_attributes[0]
    soma = [0.0, 0.0, 0.0]
    iguais, primeira = True, None
    for laco in malha.loops:
        c = attr.data[laco.index if attr.domain == 'CORNER' else laco.vertex_index].color
        if primeira is None: primeira = tuple(c[:3])
        elif iguais and max(abs(c[k] - primeira[k]) for k in range(3)) > 1e-3: iguais = False
        for k in range(3): soma[k] += c[k]
    return [s / len(malha.loops) for s in soma], iguais


def conferir(arquivo):
    esp = json.load(open(os.path.splitext(arquivo)[0] + '.json', encoding='utf8'))
    erros = []
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cena = bpy.context.scene
    cena.render.fps, cena.render.fps_base = FPS, 1.0   # antes de importar: os tempos viram quadros a este fps
    if bpy.ops.import_scene.gltf(filepath=arquivo) != {'FINISHED'}: return ['a importação não terminou'], ''
    obj = bpy.data.objects
    pai = lambda o: o.parent.name if o.parent else None

    # ossos
    for o in esp['ossos']:
        b = obj.get(o['nome'])
        if b is None: erros.append(f"osso ausente: {o['nome']}")
        elif b.type != 'EMPTY': erros.append(f"{o['nome']} devia ser osso (vazio), é {b.type}")
        elif pai(b) != o['pai']: erros.append(f"{o['nome']}: pai {pai(b)}, devia ser {o['pai']}")
    nomes = {o['nome'] for o in esp['ossos']}
    sobra = [o.name for o in obj if o.type != 'MESH' and o.name not in nomes]
    if sobra: erros.append(f'objetos a mais: {sobra}')

    # malhas e cores
    livres = [o for o in obj if o.type == 'MESH']
    if len(livres) != len(esp['malhas']): erros.append(f"{len(livres)} malhas, deviam ser {len(esp['malhas'])}")
    pior_cor = 0
    for m in esp['malhas']:
        rotulo = m['nome'] or f"malha sem nome em {m['pai']}"
        cand = [o for o in livres if pai(o) == m['pai'] and (o.name == m['nome'] if m['nome'] else True) and len(o.data.polygons) == m['triangulos']]
        if not cand: erros.append(f"{rotulo}: não achei malha com {m['triangulos']} triângulos em {m['pai']}"); continue
        sem = [o for o in cand if not o.data.color_attributes]
        if sem: erros.append(f'{rotulo}: sem cores por vértice'); livres.remove(sem[0]); continue
        dif = lambda o: max(abs(a - b) for a, b in zip(media_cor(o.data)[0], m['cor']))
        o = min(cand, key=dif)
        livres.remove(o)
        d = dif(o); pior_cor = max(pior_cor, d)
        if d > TOL_COR: erros.append(f'{rotulo}: cor média difere em {d:.3f}')
        if media_cor(o.data)[1]: erros.append(f'{rotulo}: todos os vértices têm a mesma cor')

    # clipes: nome, duração e pose
    acoes = {a.name: a for a in bpy.data.actions}
    for n in sorted(set(acoes) ^ set(esp['clipes'])): erros.append(f"clipe {'a mais' if n in acoes else 'ausente'}: {n}")
    ossos = [obj[n] for n in nomes if n in obj]
    # repouso de cada osso, para os que um clipe não anima. Vem do .json: o importador já deixa o primeiro clipe (Idle)
    # aplicado nos objetos, então a pose lida deles não é a de repouso
    repouso = {}
    for o in esp['ossos']:
        (x, y, z), (qx, qy, qz, qw) = o['posicao'], o['rotacao']
        repouso[o['nome']] = ((x, -z, y), (qw, qx, -qz, qy), (1, 1, 1))
    for o in ossos:
        o.rotation_mode = 'QUATERNION'
        if o.animation_data:
            for t in list(o.animation_data.nla_tracks): o.animation_data.nla_tracks.remove(t)
            o.animation_data.action = None
    pior_pos, onde = 0, ''
    for nome, c in esp['clipes'].items():
        a = acoes.get(nome)
        if a is None: continue
        dur = a.frame_range[1] / FPS
        if abs(dur - c['duracao']) > TOL_TEMPO: erros.append(f"{nome}: duração {dur:.4f} s, devia ser {c['duracao']:.4f}")
        for o in ossos:
            o.location, o.rotation_quaternion, o.scale = repouso[o.name]
            slot = next((s for s in a.slots if s.identifier == 'OB' + o.name), None)
            if slot is None:
                if o.animation_data: o.animation_data.action = None
                continue
            ad = o.animation_data or o.animation_data_create()
            ad.action = a; ad.action_slot = slot
        q = c['t'] * FPS
        cena.frame_set(int(q + 1e-6), subframe=max(0.0, q - int(q + 1e-6)))
        bpy.context.view_layer.update()
        for n, (x, y, z) in c['ossos'].items():
            if n not in obj: continue
            p = obj[n].matrix_world.translation
            d = max(abs(p.x - x), abs(p.y + z), abs(p.z - y))
            if d > pior_pos: pior_pos, onde = d, f'{n} em {nome}'
            if d > TOL_POSICAO: erros.append(f'{nome}: {n} a {d * 1000:.1f} mm de onde o three.js o põe (t = {c["t"]:.2f} s)')
    resumo = (f"{len(ossos)} ossos, {len(esp['malhas'])} malhas, {len(acoes)} clipes; maior diferença: "
              f"cor {pior_cor:.4f}, posição {pior_pos * 1000:.2f} mm ({onde})")
    return erros, resumo


arquivos = sys.argv[sys.argv.index('--') + 1:]
dizer('Blender', bpy.app.version_string)
falhas = 0
for arq in arquivos:
    erros, resumo = conferir(arq)
    falhas += len(erros)
    dizer(('ok     ' if not erros else 'FALHOU ') + os.path.basename(arq).ljust(16), resumo)
    for e in erros: dizer('   -', e)
dizer(f'resultado: {len(arquivos)} arquivo(s), {falhas} erro(s)')
sys.exit(1 if falhas or not arquivos else 0)
