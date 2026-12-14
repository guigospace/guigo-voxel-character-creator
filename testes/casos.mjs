// casos.mjs — define os casos de teste (motor, cenário, personagem, animação).
// Cada caso: { id, categoria, ... , executar() } onde executar() devolve um resumo serializável
// (usado por instantaneo.mjs) e `construir()` devolve os objetos Three (usado por gerar_todos e colisão).
// Nada aqui usa Math.random: configurações e sementes são fixas.

import { resumoGeometria, resumoObjeto, resumoClipe, resumoNumeros } from './comum.mjs';

const N = (n) => Array.from({ length: n }, (_, i) => i);
const chaves = (lista) => lista.map((o) => o[0]);

// ======================================================================================
// MOTOR (voxel.js)
// ======================================================================================
function modeloMisto(V) {
  const v = new V.Voxels();
  v.caixa(0, 0, 0, 6, 4, 5, (x, y, z) => V.misturar('3E7D33', '8FC45A', (x + y + z) / 15));
  v.elipsoide(8, 6, 2, 5, 4, 3.5, 'A0703A', false, (x, y, z) => (V.ruido(x, y, z, 3, 1) - 0.5) * 0.4);
  v.cilindro(-6, 2, 0, 9, 3.2, (x, y, z) => (y % 2 ? 'B9C1CA' : '7D8691'));
  v.linha(-2, 0, 8, 6, 9, 14, 2, 0.6, 'C0392B');
  v.caixa(2, 8, 0, 4, 10, 2, 'FFC23A', true);   // brilho → segundo grupo/material
  return v;
}

export function casosMotor(M) {
  const { V } = M;
  const lista = [];
  const caso = (id, fn) => lista.push({ id: 'motor:' + id, categoria: 'motor', executar: fn });
  const geo = (id, montar, opc) => caso(id, () => {
    const v = montar();
    const g = v.geometria(opc);
    return { voxels: v.v.size, limites: v.limites(), deslocamento: v.deslocamento.join(','), geo: resumoGeometria(g) };
  });
  geo('caixa', () => new V.Voxels().caixa(0, 0, 0, 4, 8, 4, 'A0703A'));
  geo('caixa-funcao-cor', () => new V.Voxels().caixa(-3, 0, -2, 5, 6, 7, (x, y, z) => V.misturar('2C5E27', 'FFC23A', (x + y + z + 10) / 30)));
  geo('caixa-brilho', () => new V.Voxels().caixa(0, 0, 0, 3, 3, 3, 'FFF2A6', true));
  geo('elipsoide', () => new V.Voxels().elipsoide(0, 0, 0, 6, 5, 4, '3E7D33'));
  geo('elipsoide-deformar', () => new V.Voxels().elipsoide(2, 3, 1, 7, 5, 6, (x, y, z) => V.cor([0.2 + (x & 3) / 8, 0.5, 0.3]), false, (x, y, z) => (V.ruido(x, y, z, 3, 4) - 0.5) * 0.5));
  geo('cilindro', () => new V.Voxels().cilindro(0, 0, 0, 12, 4.5, '8A8F96'));
  geo('cilindro-raio-funcao', () => new V.Voxels().cilindro(0.5, -0.5, 2, 20, (y) => 3 + 2 * Math.sin(y / 3), (x, y, z) => (y % 3 ? 'A8743E' : 'C08A4E')));
  geo('linha', () => new V.Voxels().linha(0, 0, 0, 12, 9, -6, 2, 0.5, 'A0703A'));
  geo('modelo-misto', () => modeloMisto(V));
  geo('modelo-misto-origem-centro', () => modeloMisto(V), { origem: 'centro' });
  geo('modelo-misto-origem-nenhuma', () => modeloMisto(V), { origem: 'nenhuma' });
  geo('modelo-misto-quantizar0', () => modeloMisto(V), { quantizar: 0 });
  geo('modelo-misto-quantizar10', () => modeloMisto(V), { quantizar: 10 });
  geo('modelo-misto-tamanho-dobro', () => modeloMisto(V), { tamanho: 2 * V.PIXEL });
  geo('modelo-misto-assarRuido', () => modeloMisto(V), { assarRuido: 0.04 });
  geo('modelo-misto-assarRuido-origem-centro', () => modeloMisto(V), { assarRuido: 0.08, origem: 'centro' });
  geo('elipsoide-assarRuido', () => new V.Voxels().elipsoide(0, 0, 0, 6, 5, 4, '3E7D33'), { assarRuido: 0.04 });
  caso('geometria-vazia', () => {
    try { return { geo: resumoGeometria(new V.Voxels().geometria()) }; } catch (e) { return { erro: e.name + ': ' + e.message }; }
  });
  geo('vazio', () => new V.Voxels().caixa(0, 0, 0, 1, 1, 1, 'FFFFFF'));
  geo('reduzir2', () => modeloMisto(V).reduzir(2));
  geo('reduzir2-tamanho', () => modeloMisto(V).reduzir(2), { tamanho: V.PIXEL * 2 });
  geo('reduzir4', () => modeloMisto(V).reduzir(4));
  geo('reduzir3-cheio50', () => modeloMisto(V).reduzir(3, 0.5));
  caso('reduzir2-voxels', () => {
    const r = modeloMisto(V).reduzir(2), itens = [...r.v.values()].map((e) => [e.x, e.y, e.z, e.c.map((c) => c), e.g]);
    itens.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
    return { n: itens.length, hash: resumoNumeros(itens) };
  });
  caso('voxels-modelo-misto', () => {
    const itens = [...modeloMisto(V).v.values()].map((e) => [e.x, e.y, e.z, e.c, e.g]);
    itens.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
    return { n: itens.length, hash: resumoNumeros(itens) };
  });
  caso('utilitarios', () => {
    const a = V.aleatorio(7), seq = N(12).map(() => a());
    return {
      hash: resumoNumeros(N(20).map((i) => V.hash(i, i * 3, -i, 5))),
      ruido: resumoNumeros(N(20).map((i) => V.ruido(i * 0.7, i * 1.3, -i * 0.4, 3, 2))),
      aleatorio: resumoNumeros(seq),
      cores: resumoNumeros([V.cor('A0703A'), V.cor('#fff'), V.cor(0x336699), V.misturar('FF0000', '0000FF', 0.3), V.escurecer('A0703A', 0.7)]),
      pontoLocal: resumoNumeros(((v) => { v.geometria(); return v.pontoLocal(3, 4, 5).toArray(); })(new V.Voxels().caixa(0, 0, 0, 8, 8, 8, 'FFFFFF'))),
    };
  });
  return lista;
}

// InstanciasLOD (precisa do THREE.InstancedMesh; usa cena falsa)
export function casosInstancias(M) {
  const { V } = M;
  return [{
    id: 'motor:InstanciasLOD', categoria: 'motor',
    executar() {
      const cena = { add() {} };
      const g = modeloMisto(V).geometria();
      const lod = new V.InstanciasLOD(cena, [{ geometria: g, ate: 10 }, { geometria: modeloMisto(V).reduzir(2).geometria({ tamanho: 2 * V.PIXEL }), ate: 30, sombra: false }, { geometria: null, ate: 60 }]);
      for (let i = 0; i < 12; i++) lod.adicionar(i * 6, 0, (i % 3) * 5, i * 0.5, 1 + (i % 2) * 0.5);
      lod.finalizar();
      const saida = {};
      for (const [nome, cam] of [['perto', [0, 1, 0]], ['meio', [30, 1, 5]], ['longe', [70, 1, 0]]]) {
        lod.atualizar({ x: cam[0], y: cam[1], z: cam[2], distanceTo(p) { return Math.hypot(p.x - cam[0], p.y - cam[1], p.z - cam[2]); } });
        saida[nome] = lod.malhas.map((m) => (m ? m.count + ':' + resumoNumeros(Array.from(m.instanceMatrix.array.slice(0, 16 * m.count))) : 'nulo'));
      }
      return saida;
    },
  }];
}

// ======================================================================================
// CENÁRIO (objetos.js)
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
    const it = [...v.v.values()].map((e) => [e.x, e.y, e.z, e.c, e.g]);
    it.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
    return it;
  };
  for (const [nome, ops] of OBJETOS) {
    ops.forEach((o, i) => {
      lista.push({
        id: `cenario:${nome}:${i}`, categoria: 'cenario',
        construir: () => O.criar(nome, o),
        executar() {
          const r = O[nome](o);                       // fábrica: voxels + tamanho + extras
          const m = O.criar(nome, o);                  // malha pronta
          return { tamanho: r.tamanho, luz: r.luz || null, voxels: r.voxels.v.size, hashVoxels: resumoNumeros(itensVoxels(r.voxels)),
            geo: resumoGeometria(m.geometry), luzLocal: m.userData.luz ? m.userData.luz.toArray() : null };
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
        const f = (l) => l.map((n) => ({ ate: n.ate, sombra: n.sombra, geo: n.geometria ? resumoGeometria(n.geometria) : null }));
        const tenta = (fn) => { try { return f(fn()); } catch (e) { return { erro: e.name + ': ' + e.message }; } };
        return { padrao: tenta(() => O.niveis(nome, o)), custom: tenta(() => O.niveis(nome, o, [[1, 10, true], [3, 30, false], [0, 60, false]])) };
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
  const r = P.conjunto(nome, c1, c2), acc = new Set(extra.acessorios || []);
  if (r._capa) acc.add('capa'); if (r._aljava) acc.add('aljava');
  delete r._capa; delete r._aljava;
  return { ...r, ...extra, acessorios: [...acc] };
}
const ACESSORIOS_TODOS = ['orelhasElficas', 'orelhasFelinas', 'chifres', 'chifresCarneiro', 'asasFada', 'asasMorcego', 'raboFelino', 'raboRaposa', 'raboDragao', 'barba', 'capa', 'aljava'];

// Lista de { id, cfg, assar, depois? }. `depois(p)` roda após criar (ex.: mudarExpressao).
export function configsPersonagem(M) {
  const { P } = M, O = P.OPCOES, lista = [];
  const add = (id, cfg, extra = {}) => lista.push({ id: 'personagem:' + id, cfg, assar: 0, ...extra });
  const base = (o = {}) => ({ ...P.PADRAO, ...o });
  const alt = chaves(O.alturas), lar = chaves(O.larguras);

  // raças
  for (const k of Object.keys(P.RACAS)) add('raca:' + k, base(P.RACAS[k].config));
  // conjuntos × altura × largura
  for (const k of Object.keys(P.CONJUNTOS)) for (const a of alt) for (const l of lar)
    add(`conjunto:${k}:${a}:${l}`, base({ ...comConjunto(P, k), altura: a, largura: l }));
  // cabelo × cabeça (chapéu)
  for (const c of chaves(O.cabelos)) for (const h of chaves(O.cabecas))
    add(`cabelo:${c}:cabeca:${h}`, base({ cabelo: c, cabeca: h, corCabeca1: 'B9C1CA', corCabeca2: 'C9A227' }));
  // expressões × olhos, × boca, × sobrancelha
  for (const e of chaves(O.expressoes)) {
    for (const o of chaves(O.olhos)) add(`rosto:${e}:olhos:${o}`, base({ expressao: e, olhos: o }));
    for (const b of chaves(O.bocas)) add(`rosto:${e}:boca:${b}`, base({ expressao: e, boca: b }));
    for (const s of chaves(O.sobrancelhas)) add(`rosto:${e}:sobrancelha:${s}`, base({ expressao: e, sobrancelha: s }));
  }
  add('rosto:sem-rubor', base({ rubor: false }));
  // acessórios: cada um × altura, e todos juntos
  for (const a of ACESSORIOS_TODOS) for (const h of alt) add(`acessorio:${a}:${h}`, base({ altura: h, acessorios: [a] }));
  add('acessorio:todos', base({ acessorios: ACESSORIOS_TODOS }));
  add('acessorio:barba+presas', base({ acessorios: ['barba'], boca: 'presas' }));
  add('acessorio:chifres+elmo', base({ acessorios: ['chifres', 'barba'], cabeca: 'elmo' }));
  // corpo: altura × largura (conjunto padrão)
  for (const a of alt) for (const l of lar) add(`corpo:${a}:${l}`, base({ altura: a, largura: l }));
  // busto × seios × largura × (túnica, peles)
  for (const b of chaves(O.bustos)) for (const s of [true, false]) for (const l of lar) for (const sup of ['tunica', 'peles'])
    add(`busto:${b}:${s ? 'seios' : 'sem'}:${l}:${sup}`, base({ busto: b, seios: s, largura: l, superior: sup }));
  // componentes de roupa individuais × altura
  const comp = (lista2, campo) => { for (const k of chaves(lista2)) for (const h of alt) add(`${campo}:${k}:${h}`, base({ [campo]: k, altura: h })); };
  comp(O.superiores, 'superior'); comp(O.inferiores, 'inferior'); comp(O.sapatos, 'sapatos'); comp(O.luvas, 'luvas');
  // config antiga (roupa + corRoupa1/2)
  for (const k of Object.keys(P.CONJUNTOS)) add(`antiga:${k}`, { nome: 'Antiga', roupa: k, corRoupa1: 'A8282C', corRoupa2: 'C9A227' });
  // aleatorioConfig com sementes fixas
  for (let s = 1; s <= 40; s++) add(`aleatorio:${s}`, P.aleatorioConfig(s));
  // mudar expressão depois de criado
  for (const e of chaves(O.expressoes)) add(`mudarExpressao:${e}`, base({ olhos: 'redondo' }), { depois: (p) => p.mudarExpressao(e) });
  // 'assar' (ruído gravado nas cores)
  for (const k of Object.keys(P.RACAS)) add(`assar:raca:${k}`, base(P.RACAS[k].config), { assar: 0.04 });
  for (const c of chaves(O.cabelos)) add(`assar:cabelo:${c}`, base({ cabelo: c, cabeca: c === 'curto' ? 'elmo' : 'nenhum' }), { assar: 0.04 });
  for (const e of ['neutro', 'rindo', 'raiva']) add(`assar:expressao:${e}`, base({ expressao: e }), { assar: 0.04 });
  add('assar:todos-acessorios', base({ acessorios: ACESSORIOS_TODOS }), { assar: 0.04 });
  for (const k of ['cavaleiro', 'mago', 'barbaro']) add(`assar:conjunto:${k}`, base(comConjunto(P, k)), { assar: 0.04 });
  return lista;
}

export function casosPersonagem(M) {
  const { P } = M;
  return configsPersonagem(M).map((c) => ({
    id: c.id, categoria: 'personagem', cfg: c.cfg, assar: c.assar,
    construir() { const p = P.criarPersonagem(c.cfg, { assar: c.assar }); if (c.depois) c.depois(p); return p; },
    executar() {
      const p = this.construir();
      const r = resumoObjeto(p.grupo);
      return { ...r, medidas: resumoNumeros(p.medidas), alturaMetros: p.alturaMetros, config: resumoNumeros(p.config) };
    },
  }));
}

// ======================================================================================
// ANIMAÇÕES: altura × largura × conjunto de ossos × clipe
// ======================================================================================
export const CONJUNTOS_DE_OSSOS = {
  base: [], capa: ['capa'], asasFada: ['asasFada'], asasMorcego: ['asasMorcego'], rabo: ['raboFelino'],
  capaAsasFadaRabo: ['capa', 'asasFada', 'raboDragao'], capaAsasMorcegoRabo: ['capa', 'asasMorcego', 'raboRaposa'],
};
export const CLIPES = ['Idle', 'Walk', 'Run', 'Attack'];

export function casosAnimacao(M) {
  const { P } = M, O = P.OPCOES, lista = [];
  for (const a of chaves(O.alturas)) for (const l of chaves(O.larguras)) for (const [nome, acc] of Object.entries(CONJUNTOS_DE_OSSOS)) {
    // conjunto 'campones' não traz capa/aljava; os ossos extras vêm só dos acessórios pedidos
    const cfg = { ...P.PADRAO, ...comConjunto(P, 'campones'), altura: a, largura: l, acessorios: acc };
    lista.push({
      id: `animacao:${a}:${l}:${nome}`, categoria: 'animacao', cfg,
      construir: () => P.criarPersonagem(cfg),
      executar() {
        const p = this.construir(), saida = {};
        for (const c of CLIPES) saida[c] = resumoClipe(p.clipes[c]);
        saida.clipes = Object.keys(p.clipes).join(',');
        saida.ossos = resumoOssos(p.grupo);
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
