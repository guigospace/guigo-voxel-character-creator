// casos.mjs — define os casos de teste (motor, cenário, personagem, animação).
// Cada caso: { id, categoria, ... , executar() } onde executar() devolve um resumo serializável
// (usado por instantaneo.mjs) e `construir()` devolve os objetos Three (usado por gerar_todos e colisão).
// Nada aqui usa Math.random: configurações e sementes são fixas.

import { resumoGeometria, resumoObjeto, resumoClipe, resumoNumeros, ant } from './comum.mjs';
// Os ids dos casos usam os valores antigos (em português) para não mudarem com a tradução da configuração.

const N = (n) => Array.from({ length: n }, (_, i) => i);
const chaves = (lista) => lista.map((o) => o[0]);

// ======================================================================================
// MOTOR (voxel.js)
// ======================================================================================
function modeloMisto(V) {
  const v = new V.Voxels();
  v.box(0, 0, 0, 6, 4, 5, (x, y, z) => V.mix('3E7D33', '8FC45A', (x + y + z) / 15));
  v.ellipsoid(8, 6, 2, 5, 4, 3.5, 'A0703A', false, (x, y, z) => (V.noise(x, y, z, 3, 1) - 0.5) * 0.4);
  v.cylinder(-6, 2, 0, 9, 3.2, (x, y, z) => (y % 2 ? 'B9C1CA' : '7D8691'));
  v.line(-2, 0, 8, 6, 9, 14, 2, 0.6, 'C0392B');
  v.box(2, 8, 0, 4, 10, 2, 'FFC23A', true);   // brilho → segundo grupo/material
  return v;
}

export function casosMotor(M) {
  const { V } = M;
  const lista = [];
  const caso = (id, fn) => lista.push({ id: 'motor:' + id, categoria: 'motor', executar: fn });
  const geo = (id, montar, opc) => caso(id, () => {
    const v = montar();
    const g = v.geometry(opc);
    return { voxels: v.cells.size, bounds: v.bounds(), offset: v.offset.join(','), geo: resumoGeometria(g) };
  });
  geo('caixa', () => new V.Voxels().box(0, 0, 0, 4, 8, 4, 'A0703A'));
  geo('caixa-funcao-cor', () => new V.Voxels().box(-3, 0, -2, 5, 6, 7, (x, y, z) => V.mix('2C5E27', 'FFC23A', (x + y + z + 10) / 30)));
  geo('caixa-brilho', () => new V.Voxels().box(0, 0, 0, 3, 3, 3, 'FFF2A6', true));
  geo('elipsoide', () => new V.Voxels().ellipsoid(0, 0, 0, 6, 5, 4, '3E7D33'));
  geo('elipsoide-deformar', () => new V.Voxels().ellipsoid(2, 3, 1, 7, 5, 6, (x, y, z) => V.color([0.2 + (x & 3) / 8, 0.5, 0.3]), false, (x, y, z) => (V.noise(x, y, z, 3, 4) - 0.5) * 0.5));
  geo('cilindro', () => new V.Voxels().cylinder(0, 0, 0, 12, 4.5, '8A8F96'));
  geo('cilindro-raio-funcao', () => new V.Voxels().cylinder(0.5, -0.5, 2, 20, (y) => 3 + 2 * Math.sin(y / 3), (x, y, z) => (y % 3 ? 'A8743E' : 'C08A4E')));
  geo('linha', () => new V.Voxels().line(0, 0, 0, 12, 9, -6, 2, 0.5, 'A0703A'));
  geo('modelo-misto', () => modeloMisto(V));
  geo('modelo-misto-origem-centro', () => modeloMisto(V), { origin: 'center' });
  geo('modelo-misto-origem-nenhuma', () => modeloMisto(V), { origin: 'none' });
  geo('modelo-misto-quantizar0', () => modeloMisto(V), { quantize: 0 });
  geo('modelo-misto-quantizar10', () => modeloMisto(V), { quantize: 10 });
  geo('modelo-misto-tamanho-dobro', () => modeloMisto(V), { size: 2 * V.PIXEL });
  geo('modelo-misto-assarRuido', () => modeloMisto(V), { bakeNoise: 0.04 });
  geo('modelo-misto-assarRuido-origem-centro', () => modeloMisto(V), { bakeNoise: 0.08, origin: 'center' });
  geo('elipsoide-assarRuido', () => new V.Voxels().ellipsoid(0, 0, 0, 6, 5, 4, '3E7D33'), { bakeNoise: 0.04 });
  caso('geometria-vazia', () => {
    try { return { geo: resumoGeometria(new V.Voxels().geometry()) }; } catch (e) { return { erro: e.name + ': ' + e.message }; }
  });
  geo('vazio', () => new V.Voxels().box(0, 0, 0, 1, 1, 1, 'FFFFFF'));
  geo('reduzir2', () => modeloMisto(V).reduce(2));
  geo('reduzir2-tamanho', () => modeloMisto(V).reduce(2), { size: V.PIXEL * 2 });
  geo('reduzir4', () => modeloMisto(V).reduce(4));
  geo('reduzir3-cheio50', () => modeloMisto(V).reduce(3, 0.5));
  caso('reduzir2-voxels', () => {
    const r = modeloMisto(V).reduce(2), itens = [...r.cells.values()].map((e) => [e.x, e.y, e.z, e.color.map((c) => c), e.glow]);
    itens.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
    return { n: itens.length, hash: resumoNumeros(itens) };
  });
  caso('voxels-modelo-misto', () => {
    const itens = [...modeloMisto(V).cells.values()].map((e) => [e.x, e.y, e.z, e.color, e.glow]);
    itens.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
    return { n: itens.length, hash: resumoNumeros(itens) };
  });
  caso('utilitarios', () => {
    const a = V.seededRandom(7), seq = N(12).map(() => a());
    return {
      hash: resumoNumeros(N(20).map((i) => V.hash(i, i * 3, -i, 5))),
      noise: resumoNumeros(N(20).map((i) => V.noise(i * 0.7, i * 1.3, -i * 0.4, 3, 2))),
      seededRandom: resumoNumeros(seq),
      cores: resumoNumeros([V.color('A0703A'), V.color('#fff'), V.color(0x336699), V.mix('FF0000', '0000FF', 0.3), V.darken('A0703A', 0.7)]),
      localPoint: resumoNumeros(((v) => { v.geometry(); return v.localPoint(3, 4, 5).toArray(); })(new V.Voxels().box(0, 0, 0, 8, 8, 8, 'FFFFFF'))),
    };
  });
  return lista;
}

// LODInstances (precisa do THREE.InstancedMesh; usa cena falsa)
export function casosInstancias(M) {
  const { V } = M;
  return [{
    id: 'motor:InstanciasLOD', categoria: 'motor',
    executar() {
      const cena = { add() {} };
      const g = modeloMisto(V).geometry();
      const lod = new V.LODInstances(cena, [{ geometry: g, maxDistance: 10 }, { geometry: modeloMisto(V).reduce(2).geometry({ size: 2 * V.PIXEL }), maxDistance: 30, shadow: false }, { geometry: null, maxDistance: 60 }]);
      for (let i = 0; i < 12; i++) lod.add(i * 6, 0, (i % 3) * 5, i * 0.5, 1 + (i % 2) * 0.5);
      lod.finalize();
      const saida = {};
      for (const [nome, cam] of [['perto', [0, 1, 0]], ['meio', [30, 1, 5]], ['longe', [70, 1, 0]]]) {
        lod.update({ x: cam[0], y: cam[1], z: cam[2], distanceTo(p) { return Math.hypot(p.x - cam[0], p.y - cam[1], p.z - cam[2]); } });
        saida[nome] = lod.meshes.map((m) => (m ? m.count + ':' + resumoNumeros(Array.from(m.instanceMatrix.array.slice(0, 16 * m.count))) : 'nulo'));
      }
      return saida;
    },
  }];
}

// ======================================================================================
// CENÁRIO (objects.js)
// ======================================================================================
const OBJETOS = [
  ['arvore', [{ semente: 1 }, { semente: 2 }, { semente: 7, altura: 30 }]],
  ['pedra', [{ semente: 1 }, { semente: 5, tamanho: 5 }, { semente: 9, tamanho: 12 }]],
  ['caixote', [{}, { lado: 16 }]],
  ['barril', [{}, { altura: 20 }]],
  ['tocha', [{ semente: 1 }, { semente: 4 }]],
  ['cerca', [{}, { vaos: 1 }, { vaos: 5 }]],
  ['tufoGrama', [{ semente: 1 }, { semente: 2 }, { semente: 3 }, { semente: 8 }]],
];

export function casosCenario(M) {
  const { O } = M, lista = [];
  const itensVoxels = (v) => {
    const it = [...v.cells.values()].map((e) => [e.x, e.y, e.z, e.color, e.glow]);
    it.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
    return it;
  };
  for (const [nome, ops] of OBJETOS) {
    ops.forEach((o, i) => {
      lista.push({
        id: `cenario:${nome}:${i}`, categoria: 'cenario',
        build: () => O.create(nome, o),
        executar() {
          const r = O[nome](o);                       // fábrica: voxels + tamanho + extras
          const m = O.create(nome, o);                  // malha pronta
          return { tamanho: r.size, luz: r.light || null, voxels: r.voxels.cells.size, hashVoxels: resumoNumeros(itensVoxels(r.voxels)),
            geo: resumoGeometria(m.geometry), luzLocal: m.userData.light ? m.userData.light.toArray() : null };
        },
      });
    });
  }
  for (const [nome, ops] of OBJETOS) {
    const o = ops[0];
    lista.push({
      id: `cenario:niveis:${nome}`, categoria: 'cenario',
      executar() {
        // Observação: um nível reduzido que fique sem nenhum voxel faz geometria() lançar RangeError
        // (comportamento do código original, registrado como está).
        const f = (l) => l.map((n) => ({ ate: n.maxDistance, sombra: n.shadow, geo: n.geometry ? resumoGeometria(n.geometry) : null }));
        const tenta = (fn) => { try { return f(fn()); } catch (e) { return { erro: e.name + ': ' + e.message }; } };
        return { padrao: tenta(() => O.levels(nome, o)), custom: tenta(() => O.levels(nome, o, [[1, 10, true], [3, 30, false], [0, 60, false]])) };
      },
    });
  }
  return lista;
}

// ======================================================================================
// PERSONAGEM
// ======================================================================================
// Reproduz o comConjunto interno (não exportado) usando a função pública `conjunto`.
function comConjunto(P, nome, c1, c2, extra = {}) {
  const r = P.outfit(nome, c1, c2), acc = new Set(extra.accessories || []);
  if (r._cape) acc.add('cape'); if (r._quiver) acc.add('quiver');
  delete r._cape; delete r._quiver;
  return { ...r, ...extra, accessories: [...acc] };
}
const ACESSORIOS_TODOS = ['elfEars', 'catEars', 'horns', 'ramHorns', 'fairyWings', 'batWings', 'catTail', 'foxTail', 'dragonTail', 'beard', 'cape', 'quiver'];

// Lista de { id, cfg, assar, depois? }. `depois(p)` roda após criar (ex.: mudarExpressao).
export function configsPersonagem(M) {
  const { P } = M, O = P.OPTIONS, lista = [];
  const add = (id, cfg, extra = {}) => lista.push({ id: 'personagem:' + id, cfg, bake: 0, ...extra });
  const base = (o = {}) => ({ ...P.DEFAULT_CONFIG, ...o });
  // as peças extras (EXTRA_PARTS) têm os próprios casos, no fim: não entram nos cruzamentos de antes
  const EX = new Set((P.EXTRA_PARTS || []).map(([s, d]) => s + '/' + d.id));
  const chavesDe = (lista, slot) => chaves(lista).filter((id) => !EX.has(slot + '/' + id));
  const alt = chaves(O.heights), lar = chaves(O.widths);
  const H = (a) => ant('height', a), W = (l) => ant('width', l);

  // raças
  for (const k of Object.keys(P.RACES)) add('raca:' + ant('race', k), base(P.RACES[k].config));
  // conjuntos × altura × largura
  for (const k of Object.keys(P.OUTFITS)) if (!P.OUTFITS[k].theme) for (const a of alt) for (const l of lar)
    add(`conjunto:${ant('outfit', k)}:${H(a)}:${W(l)}`, base({ ...comConjunto(P, k), height: a, width: l }));
  // cabelo × cabeça (chapéu)
  for (const c of chavesDe(O.hair, 'hair')) for (const h of chavesDe(O.headwear, 'headwear'))
    add(`cabelo:${ant('hair', c)}:cabeca:${ant('headwear', h)}`, base({ hair: c, headwear: h, headwearColor1: 'B9C1CA', headwearColor2: 'C9A227' }));
  // expressões × olhos, × boca, × sobrancelha
  for (const e of chavesDe(O.expressions, 'expression')) {
    const E = ant('expression', e);
    for (const o of chaves(O.eyes)) add(`rosto:${E}:olhos:${ant('eyes', o)}`, base({ expression: e, eyes: o }));
    for (const b of chavesDe(O.mouths, 'mouth')) add(`rosto:${E}:boca:${ant('mouth', b)}`, base({ expression: e, mouth: b }));
    for (const s of chaves(O.brows)) add(`rosto:${E}:sobrancelha:${ant('brows', s)}`, base({ expression: e, brows: s }));
  }
  add('rosto:sem-rubor', base({ blush: false }));
  // acessórios: cada um × altura, e todos juntos
  for (const a of ACESSORIOS_TODOS) for (const h of alt) add(`acessorio:${ant('accessories', a)}:${H(h)}`, base({ height: h, accessories: [a] }));
  add('acessorio:todos', base({ accessories: ACESSORIOS_TODOS }));
  add('acessorio:barba+presas', base({ accessories: ['beard'], mouth: 'tusks' }));
  add('acessorio:chifres+elmo', base({ accessories: ['horns', 'beard'], headwear: 'helmet' }));
  // corpo: altura × largura (conjunto padrão)
  for (const a of alt) for (const l of lar) add(`corpo:${H(a)}:${W(l)}`, base({ height: a, width: l }));
  // busto × seios × largura × (túnica, peles)
  for (const b of chaves(O.busts)) for (const s of [true, false]) for (const l of lar) for (const sup of ['tunic', 'furs'])
    add(`busto:${ant('bust', b)}:${s ? 'seios' : 'sem'}:${W(l)}:${ant('top', sup)}`, base({ bust: b, breasts: s, width: l, top: sup }));
  // componentes de roupa individuais × altura (o id usa o nome antigo do campo)
  const comp = (lista2, campo, campoAntigo) => {
    for (const k of chavesDe(lista2, campo)) for (const h of alt) add(`${campoAntigo}:${ant(campo, k)}:${H(h)}`, base({ [campo]: k, height: h }));
  };
  comp(O.tops, 'top', 'superior'); comp(O.bottoms, 'bottom', 'inferior'); comp(O.shoes, 'shoes', 'sapatos'); comp(O.gloves, 'gloves', 'luvas');
  // config bem antiga (formato português com roupa + corRoupa1/2): passa por normalize()
  for (const k of Object.keys(P.OUTFITS)) if (!P.OUTFITS[k].theme) add(`antiga:${ant('outfit', k)}`, { nome: 'Antiga', roupa: ant('outfit', k), corRoupa1: 'A8282C', corRoupa2: 'C9A227' });
  // randomConfig com sementes fixas
  for (let s = 1; s <= 40; s++) add(`aleatorio:${s}`, P.randomConfig(s));
  // mudar expressão depois de criado
  for (const e of chavesDe(O.expressions, 'expression')) add(`mudarExpressao:${ant('expression', e)}`, base({ eyes: 'round' }), { depois: (p) => p.setExpression(e) });
  // 'assar' (ruído gravado nas cores)
  for (const k of Object.keys(P.RACES)) add(`assar:raca:${ant('race', k)}`, base(P.RACES[k].config), { bake: 0.04 });
  for (const c of chavesDe(O.hair, 'hair')) add(`assar:cabelo:${ant('hair', c)}`, base({ hair: c, headwear: c === 'short' ? 'helmet' : 'none' }), { bake: 0.04 });
  for (const e of ['neutral', 'laughing', 'angry']) add(`assar:expressao:${ant('expression', e)}`, base({ expression: e }), { bake: 0.04 });
  add('assar:todos-acessorios', base({ accessories: ACESSORIOS_TODOS }), { bake: 0.04 });
  for (const k of ['knight', 'mage', 'barbarian']) add(`assar:conjunto:${ant('outfit', k)}`, base(comConjunto(P, k)), { bake: 0.04 });
  // ---- peças extras: cada uma uma vez (roupas e capas nos três corpos), e as combinações que podem dar problema ----
  if (!EX.size) return lista;
  const CORPOS = [['medium', 'medium'], ['short', 'wide'], ['tall', 'narrow']];
  for (const [slot, d] of P.EXTRA_PARTS) {
    const S = P.SLOTS[slot], campo = S.multi ? { accessories: [d.id] } : { [S.key]: d.id };
    const corpos = ['top', 'bottom', 'shoes', 'gloves', 'cape', 'bodyAccessory', 'tail'].includes(slot) ? CORPOS : CORPOS.slice(0, 1);
    if (d.menu === false) continue;
    for (const [height, width] of corpos) add(`extra:${slot}:${d.id}:${height}`, base({ ...campo, height, width }));
  }
  // peças do topo com a cabeça exposta: a base desce até o canto chanfrado (seatOnHead)
  for (const id of ['catEars', 'horns', 'curvedHorns', 'ramHorns', 'elfEars', 'bunnyEars', 'antlers', 'antennae']) if (P.getPart('headAccessory', id)) for (const hair of ['bald', 'mohawk'])
    add(`extra:topo:${id}:${hair}`, base({ hair, accessories: [id], earrings: 'hoop' }));
  for (const k of Object.keys(P.OUTFITS)) if (P.OUTFITS[k].theme) add(`extra:conjunto:${k}`, base(comConjunto(P, k)));
  for (const [k, ids] of [['scar', P.SCARS.slice(4)], ['facePaint', P.FACE_PAINTS.slice(5)]]) for (const id of ids) add(`extra:${k}:${id}`, base({ [k]: id }));
  const pelo = { furColor: '4A7BD8', furColor2: 'F4EFE8', furMarkColor: '2A2A30', furEarColor: 'F2AEAA', furNoseColor: 'B53A2E', furHornColor: 'C9A227' };
  for (const [slot, d] of P.EXTRA_PARTS) if (slot === 'animalHead') {
    add(`extra:animalHead:${d.id}:cores`, base({ animalHead: d.id, hair: 'bald', expression: 'laughing', accessories: P.ANIMAL_TAILS ? [P.ANIMAL_TAILS[d.id]] : [], ...pelo }));
    add(`extra:animalHead:${d.id}:elmo`, base({ animalHead: d.id, hair: 'long', headwear: 'helmet', expression: 'crying', glasses: 'round' }));
    if (P.getPart('headAccessory', 'gasMask')) {   // peças do rosto moldadas ao focinho
      add(`extra:focinho:${d.id}:brincos`, base({ animalHead: d.id, hair: 'bald', earrings: 'many', accessories: [] }));   // na orelha do animal
      add(`extra:focinho:${d.id}:mascara`, base({ animalHead: d.id, hair: 'bald', glasses: 'square', accessories: ['gasMask'] }));
      add(`extra:focinho:${d.id}:capacete`, base({ animalHead: d.id, hair: 'bald', headwear: 'motoHelmet', mouth: 'tusks', accessories: ['beard', 'headset'] }));
    }
    add(`extra:animalHead:${d.id}:mudarExpressao`, base({ animalHead: d.id, hair: 'bald' }), { depois: (p) => p.setExpression('angry') });
  }
  return lista;
}

export function casosPersonagem(M) {
  const { P } = M;
  return configsPersonagem(M).map((c) => ({
    id: c.id, categoria: 'personagem', cfg: c.cfg, bake: c.bake,
    build() { const p = P.createCharacter(c.cfg, { bake: c.bake }); if (c.depois) c.depois(p); return p; },
    executar() {
      const p = this.build();
      const r = resumoObjeto(p.group);
      // medidas com as chaves antigas (perna, tronco, braco): o hash dos instantâneos não muda com a tradução da API
      const { leg: perna, torso: tronco, arm: braco, ...resto } = p.measurements;
      return { ...r, medidas: resumoNumeros({ perna, tronco, braco, ...resto }), alturaMetros: p.heightMeters, config: resumoNumeros(p.config) };
    },
  }));
}

// ======================================================================================
// ANIMAÇÕES: altura × largura × conjunto de ossos × clipe
// ======================================================================================
export const CONJUNTOS_DE_OSSOS = {
  base: [], capa: ['cape'], asasFada: ['fairyWings'], asasMorcego: ['batWings'], rabo: ['catTail'],
  capaAsasFadaRabo: ['cape', 'fairyWings', 'dragonTail'], capaAsasMorcegoRabo: ['cape', 'batWings', 'foxTail'],
};
export const CLIPES = ['Idle', 'Walk', 'Run', 'Attack'];

export function casosAnimacao(M) {
  const { P } = M, O = P.OPTIONS, lista = [];
  for (const a of chaves(O.heights)) for (const l of chaves(O.widths)) for (const [nome, acc] of Object.entries(CONJUNTOS_DE_OSSOS)) {
    // conjunto 'peasant' não traz capa/aljava; os ossos extras vêm só dos acessórios pedidos
    const cfg = { ...P.DEFAULT_CONFIG, ...comConjunto(P, 'peasant'), height: a, width: l, accessories: acc };
    lista.push({
      id: `animacao:${ant('height', a)}:${ant('width', l)}:${nome}`, categoria: 'animacao', cfg,
      build: () => P.createCharacter(cfg),
      executar() {
        const p = this.build(), saida = {};
        for (const c of CLIPES) saida[c] = resumoClipe(p.clips[c]);
        saida.clipes = Object.keys(p.clips).join(',');
        saida.ossos = resumoOssos(p.group);
        return saida;
      },
    });
  }
  return lista;
}
function resumoOssos(raiz) {
  const nomes = [];
  raiz.traverse((o) => { if (o !== raiz && !o.isMesh) nomes.push(o.name); });
  return nomes.join(',');
}
