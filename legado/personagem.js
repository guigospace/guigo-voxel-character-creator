// personagem.js — criador de personagens voxel no estilo da Aventureira (Three.js)
//
//   import { criarPersonagem, RACAS, PADRAO } from './personagem.js';
//   const p = criarPersonagem({ ...PADRAO, ...RACAS.elfo.config, cabelo: 'longo' });
//   cena.add(p.grupo);
//   const mixer = new THREE.AnimationMixer(p.grupo);
//   mixer.clipAction(p.clipes.Walk).play();     // Idle, Walk, Run, Attack
//
// A configuração é um objeto simples (salve como JSON). O personagem olha para +Z, mede
// ~1,2 m (baixa), ~1,5 m (média) ou ~1,7 m (alta) e é montado em partes articuladas:
// Quadril > Tronco > Cabeca / BracoD > AntebracoD / BracoE > AntebracoE, Quadril > PernaD / PernaE,
// e, quando existirem, Capa, AsaD, AsaE e Rabo.

import * as THREE from 'three';
import { Voxels, materiais, cor, misturar, escurecer, hash, ruido, PIXEL } from './voxel.js';

const S = PIXEL;

// ======================================================================================
// OPÇÕES
// ======================================================================================
export const OPCOES = {
  cabelos: [['careca', 'Careca'], ['curto', 'Curto'], ['espetado', 'Espetado'], ['chanel', 'Chanel'], ['longo', 'Longo liso'],
    ['rabo', 'Rabo de cavalo'], ['chiquinhas', 'Maria-chiquinha'], ['coque', 'Coque'], ['moicano', 'Moicano'],
    ['cacheado', 'Cacheado volumoso'], ['tranca', 'Trança longa']],
  expressoes: [['neutro', 'Neutro'], ['feliz', 'Feliz'], ['triste', 'Triste'], ['raiva', 'Com raiva'], ['rindo', 'Rindo'], ['surpreso', 'Surpreso']],
  olhos: [['neutro', 'Neutro'], ['simples', 'Simples'], ['amendoado', 'Amendoado'], ['pontinho', 'Pontinho'],
    ['anime', 'Anime'], ['redondo', 'Redondo'], ['felino', 'Felino'], ['feliz', 'Fechados'], ['sereno', 'Sereno']],
  sobrancelhas: [['fina', 'Fina'], ['reta', 'Reta'], ['grossa', 'Grossa'], ['arqueada', 'Arqueada'], ['curta', 'Curta'], ['nenhuma', 'Nenhuma']],
  bocas: [['pequena', 'Pequena'], ['sorriso', 'Sorriso'], ['aberta', 'Aberta'], ['presas', 'Presas'], ['caninos', 'Caninos'],
    ['linha', 'Linha'], ['triste', 'Triste'], ['lingua', 'Língua'], ['dentes', 'Dentes'], ['gato', 'Gato :3']],
  superiores: [['tunica', 'Túnica com colete'], ['camisa', 'Camisa'], ['regata', 'Regata'], ['armadura', 'Armadura'], ['robe', 'Robe'],
    ['gibao', 'Gibão'], ['espartilho', 'Espartilho'], ['peles', 'Peles'], ['tabardo', 'Tabardo'], ['nobre', 'Nobre'], ['manto', 'Manto']],
  inferiores: [['calca', 'Calça'], ['bermuda', 'Bermuda'], ['saiaCurta', 'Saia curta'], ['saiaLonga', 'Saia longa'], ['tanga', 'Tanga'], ['armadura', 'Armadura']],
  sapatos: [['botas', 'Botas'], ['botasAltas', 'Botas altas'], ['sapatos', 'Sapatos'], ['botasMetal', 'Botas de metal'], ['botasPelo', 'Botas de pelo'], ['descalco', 'Descalço']],
  luvas: [['nenhuma', 'Nenhuma'], ['couro', 'Luvas'], ['metal', 'Manoplas'], ['bracadeiras', 'Braçadeiras'], ['longas', 'Luvas longas']],
  cabecas: [['nenhum', 'Nenhum'], ['chapeuMago', 'Chapéu de mago'], ['chapeuCacador', 'Chapéu de caçador'], ['capuz', 'Capuz'],
    ['elmo', 'Elmo'], ['elmoViking', 'Elmo viking'], ['coroa', 'Coroa'], ['bandana', 'Bandana']],
  conjuntos: [['aventureira', 'Aventureira'], ['campones', 'Camponês'], ['cavaleiro', 'Cavaleiro'], ['mago', 'Mago'],
    ['ladino', 'Ladino'], ['vestido', 'Vestido'], ['barbaro', 'Bárbaro'], ['clerigo', 'Clérigo'], ['nobre', 'Nobre'], ['cacador', 'Caçador']],
  alturas: [['baixa', 'Baixa'], ['media', 'Média'], ['alta', 'Alta']],
  larguras: [['estreita', 'Estreita'], ['media', 'Média'], ['larga', 'Larga']],
  bustos: [['pequeno', 'Pequeno'], ['medio', 'Médio'], ['grande', 'Grande']],
  acessorios: [['orelhasElficas', 'Orelhas élficas'], ['orelhasFelinas', 'Orelhas felinas'], ['chifres', 'Chifres'],
    ['chifresCarneiro', 'Chifres de carneiro'], ['asasFada', 'Asas de fada'], ['asasMorcego', 'Asas de morcego'],
    ['raboFelino', 'Rabo felino'], ['raboRaposa', 'Rabo de raposa'], ['raboDragao', 'Rabo de dragão'], ['barba', 'Barba'],
    ['capa', 'Capa'], ['aljava', 'Aljava']],
};
OPCOES.roupas = OPCOES.conjuntos;   // nome antigo

export const PALETAS = {
  pele: ['F6D2BC', 'EDB998', 'C98E6B', '8D5A3E', '5A3A2A', 'F3E6DC', '8FB36A', '5E8C4A', 'C85A54', '7C9CC9', 'B9A6D6', 'A5A9AE'],
  cabelo: ['B5482A', '2B1E1A', '5A3A22', 'C9A15A', 'EEE0B8', 'E8E8EE', '3B3B4A', 'D84A8A', '4A7BD8', '5FBF7A', '8E44AD', 'D63A2F'],
  olhos: ['4E8F4F', '3F6FB5', '7A5230', 'B58A2A', 'C0392B', '8E44AD', '2BB5B0', '333333'],
  roupa: ['3F7D3A', 'A8282C', '2F4F8F', '6B4423', 'E8E2D0', '2B2B33', '7A3E8E', 'C9A227', 'B9C1CA', '1F6F6A', '8B5A2B', '4A3B33'],
};

// Conjuntos prontos: preenchem todas as partes da roupa de uma vez (P/Q = cores 1 e 2 do conjunto)
export const CONJUNTOS = {
  aventureira: { P: '3F7D3A', Q: 'A8282C', superior: ['tunica', 'P', 'Q'], inferior: ['saiaCurta', 'P', '4A3B33'], sapatos: ['botas', '8B5A2B'], luvas: ['bracadeiras', '8B5A2B'], cabeca: ['nenhum'], capa: true },
  campones:   { P: '6B8E23', Q: '6B4423', superior: ['camisa', 'P', 'Q'], inferior: ['calca', 'Q', 'Q'], sapatos: ['sapatos', '3A2E28'], luvas: ['nenhuma'], cabeca: ['nenhum'] },
  cavaleiro:  { P: 'B9C1CA', Q: '2F4F8F', superior: ['armadura', 'P', 'Q'], inferior: ['armadura', 'P', '8C9096'], sapatos: ['botasMetal', '7D8691'], luvas: ['metal', 'B9C1CA'], cabeca: ['elmo', 'B9C1CA', 'A8282C'] },
  mago:       { P: '5B3A8E', Q: 'C9A227', superior: ['robe', 'P', 'Q'], inferior: ['saiaLonga', 'P', 'Q'], sapatos: ['sapatos', '3A2E28'], luvas: ['nenhuma'], cabeca: ['chapeuMago', 'P', 'Q'] },
  ladino:     { P: '2B2B33', Q: 'A8282C', superior: ['gibao', 'P', 'Q'], inferior: ['calca', '1E1E24', '1E1E24'], sapatos: ['botasAltas', '5A3618'], luvas: ['bracadeiras', '8B5A2B'], cabeca: ['nenhum'] },
  vestido:    { P: 'C0507A', Q: 'EFE9DC', superior: ['espartilho', 'P', 'Q'], inferior: ['saiaLonga', 'P', 'Q'], sapatos: ['sapatos', 'Q'], luvas: ['nenhuma'], cabeca: ['nenhum'] },
  barbaro:    { P: '6B4423', Q: '8A6A4A', superior: ['peles', 'P', 'Q'], inferior: ['tanga', 'P', 'P'], sapatos: ['botasPelo', 'Q'], luvas: ['bracadeiras', 'Q'], cabeca: ['nenhum'] },
  clerigo:    { P: 'EFE9DC', Q: 'C9A227', superior: ['tabardo', 'P', 'Q'], inferior: ['saiaLonga', 'P', 'Q'], sapatos: ['sapatos', '8B5A2B'], luvas: ['nenhuma'], cabeca: ['nenhum'] },
  nobre:      { P: '7A1A1F', Q: 'C9A227', superior: ['nobre', 'P', 'Q'], inferior: ['calca', 'Q', 'Q'], sapatos: ['botasAltas', '2A2422'], luvas: ['nenhuma'], cabeca: ['nenhum'] },
  cacador:    { P: '3F6F3A', Q: '6B4A2E', superior: ['manto', 'P', 'Q'], inferior: ['calca', 'Q', 'Q'], sapatos: ['botas', '8B5A2B'], luvas: ['bracadeiras', '8B5A2B'], cabeca: ['chapeuCacador', 'P', 'C0392B'], aljava: true },
};
// Devolve os campos de roupa de um conjunto. P e Q opcionais trocam as duas cores principais.
export function conjunto(nome, P, Q) {
  const c = CONJUNTOS[nome] || CONJUNTOS.aventureira;
  const tr = (v, def) => v === 'P' ? (P || c.P) : v === 'Q' ? (Q || c.Q) : (v || def);
  return {
    conjunto: nome,
    superior: c.superior[0], corSuperior1: tr(c.superior[1]), corSuperior2: tr(c.superior[2], c.Q),
    inferior: c.inferior[0], corInferior1: tr(c.inferior[1]), corInferior2: tr(c.inferior[2], c.Q),
    sapatos: c.sapatos[0], corSapatos: tr(c.sapatos[1], '6B4423'),
    luvas: c.luvas[0], corLuvas: tr(c.luvas[1], '8B5A2B'),
    cabeca: c.cabeca[0], corCabeca1: tr(c.cabeca[1], P || c.P), corCabeca2: tr(c.cabeca[2], Q || c.Q),
    _capa: !!c.capa, _aljava: !!c.aljava,
  };
}
const comConjunto = (nome, P, Q, extra = {}) => {
  const r = conjunto(nome, P, Q), acc = new Set(extra.acessorios || []);
  if (r._capa) acc.add('capa'); if (r._aljava) acc.add('aljava');
  delete r._capa; delete r._aljava;
  return { ...r, ...extra, acessorios: [...acc] };
};

export const PADRAO = {
  nome: 'Personagem', altura: 'media', largura: 'media', seios: true, busto: 'medio', pele: 'F6D2BC',
  cabelo: 'rabo', corCabelo: 'B5482A', expressao: 'neutro', olhos: 'anime', corOlhos: '4E8F4F', sobrancelha: 'fina',
  boca: 'pequena', rubor: true, corAcessorio: '3A2A3A',
  ...comConjunto('aventureira'),
};

export const RACAS = {
  humano:  { nome: 'Humano',  config: { altura: 'media', largura: 'media', pele: 'F6D2BC', ...comConjunto('aventureira') } },
  elfo:    { nome: 'Elfo',    config: { altura: 'alta', largura: 'estreita', pele: 'F3E6DC', cabelo: 'longo', corCabelo: 'EEE0B8', olhos: 'sereno', corOlhos: '2BB5B0', sobrancelha: 'arqueada', ...comConjunto('cacador', '3F7D3A', '6B4423', { acessorios: ['orelhasElficas'] }) } },
  fada:    { nome: 'Fada',    config: { altura: 'baixa', largura: 'estreita', pele: 'F6D2BC', cabelo: 'chiquinhas', corCabelo: 'D84A8A', olhos: 'redondo', corOlhos: '8E44AD', expressao: 'feliz', corAcessorio: 'A8E6FF', ...comConjunto('vestido', '7AC7A0', 'E8E2D0', { acessorios: ['orelhasElficas', 'asasFada'] }) } },
  orc:     { nome: 'Orc',     config: { altura: 'alta', largura: 'larga', seios: false, pele: '6E9A4A', cabelo: 'moicano', corCabelo: '2B1E1A', olhos: 'neutro', corOlhos: 'C0392B', sobrancelha: 'grossa', expressao: 'raiva', boca: 'presas', rubor: false, ...comConjunto('barbaro', '6B4423', '7A6048') } },
  felino:  { nome: 'Felino',  config: { altura: 'media', largura: 'estreita', pele: 'F6D2BC', cabelo: 'curto', corCabelo: 'E89A3C', olhos: 'felino', corOlhos: 'B58A2A', boca: 'gato', ...comConjunto('ladino', '2B2B33', 'A8282C', { acessorios: ['orelhasFelinas', 'raboFelino'] }) } },
  anao:    { nome: 'Anão',    config: { altura: 'baixa', largura: 'larga', seios: false, pele: 'EDB998', cabelo: 'curto', corCabelo: 'B5482A', olhos: 'simples', corOlhos: '7A5230', sobrancelha: 'grossa', boca: 'pequena', rubor: true, ...comConjunto('cavaleiro', 'B9C1CA', '2F4F8F', { acessorios: ['barba'], cabeca: 'elmoViking', corCabeca1: 'B9C1CA', corCabeca2: 'C9A227' }) } },
  demonio: { nome: 'Demônio', config: { altura: 'media', largura: 'media', pele: 'C85A54', cabelo: 'longo', corCabelo: '2B1E1A', olhos: 'felino', corOlhos: 'C9A227', sobrancelha: 'reta', boca: 'caninos', corAcessorio: '2B1E2A', ...comConjunto('nobre', '2B2B33', '7A1A1F', { acessorios: ['chifres', 'raboDragao', 'asasMorcego'] }) } },
};

// Converte configurações antigas (campo "roupa" + corRoupa1/2) para as partes novas
export function normalizar(cfg) {
  const c = { ...PADRAO, ...cfg };
  if (cfg && cfg.roupa && !cfg.superior) {
    const r = conjunto(cfg.roupa, cfg.corRoupa1, cfg.corRoupa2), acc = new Set(c.acessorios || []);
    if (r._capa) acc.add('capa'); if (r._aljava) acc.add('aljava');
    delete r._capa; delete r._aljava; Object.assign(c, r); c.acessorios = [...acc];
  }
  return c;
}

const IDX = (lista, v) => Math.max(0, lista.findIndex(o => o[0] === v));

// ======================================================================================
// MEDIDAS DO CORPO (em voxels de 2,5 cm)
// ======================================================================================
function medidas(cfg) {
  const A = IDX(OPCOES.alturas, cfg.altura), L = IDX(OPCOES.larguras, cfg.largura);
  return {
    perna: [17, 23, 26][A], tronco: [13, 16, 19][A], braco: [14, 17, 19][A],
    tw: [8, 10, 12][L], td: [5, 6, 7][L], pw: [3, 4, 5][L], pd: [3, 4, 5][L], bw: [3, 3, 4][L], bd: [3, 4, 4][L],
  };
}
const faixa = (w) => [-Math.floor(w / 2), -Math.floor(w / 2) + w];

// ======================================================================================
// UTILITÁRIOS
// ======================================================================================
function pintar(v, fn) {
  for (const e of v.v.values()) { const c = fn(e.x, e.y, e.z, e.c); if (c != null) e.c = cor(c); }
}
// ponto dentro de polígono 2D (para asas)
function dentro(px, py, pts) {
  let r = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi)) r = !r;
  }
  return r;
}
function curva(v, pts, r0, r1, c) {          // tubo por uma sequência de pontos
  for (let i = 0; i < pts.length - 1; i++) {
    const t0 = i / (pts.length - 1), t1 = (i + 1) / (pts.length - 1);
    v.linha(...pts[i], ...pts[i + 1], r0 + (r1 - r0) * t0, r0 + (r1 - r0) * t1, typeof c === 'function' ? (x, y, z) => c(x, y, z, t0) : c);
  }
}

// ======================================================================================
// CABEÇA — prisma octogonal (frente plana com rosto em pixels, chanfro de 3 nas 4 quinas)
// coordenadas locais: x -8..8, y 0..16 (queixo→topo), z -7..7 (frente = +7)
// ======================================================================================
const HW = 8, HC = 8, CH = 3, HZ = 7;
const naCabeca = (X, Y) => Math.abs(X) <= HW && Math.abs(Y - HC) <= HW && Math.abs(X) + Math.abs(Y - HC) <= 2 * HW - CH + 1e-9;
const celulaNaCabeca = (x, y, z) => z >= -HZ && z < HZ && naCabeca(x + 0.5, y + 0.5);

function geometriaCabeca(rosto, pele, assar) {
  const P = [], N = [], C = [], I = [];
  const quad = (pts, n, c, f = 1) => {
    const [a, b, d] = pts;
    const cr = [(b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])];
    if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0) pts = pts.slice().reverse();
    const base = P.length / 3;
    for (const p of pts) { P.push(p[0] * S, p[1] * S, p[2] * S); N.push(...n); C.push(c[0] * f, c[1] * f, c[2] * f); }
    if (pts.length === 4) I.push(base, base + 1, base + 2, base, base + 2, base + 3); else I.push(base, base + 1, base + 2);
  };
  const tom = (y) => y < 2 ? escurecer(pele, 0.93) : pele;
  const nz = (x, y, z) => assar ? 1 + (hash(x, y, z, 11) * 2 - 1) * assar : 1;
  // frente e trás
  for (const lado of [1, -1]) {
    const z = lado * HZ;
    for (let y = 0; y < 16; y++) {
      let x = -8;
      while (x < 8) {
        const cs = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
        const ins = cs.map(([a, b]) => naCabeca(a, b));
        const n = ins.filter(Boolean).length;
        if (n < 3) { x++; continue; }
        const c = (lado > 0 && rosto.get(x + ',' + y)) || tom(y);
        if (n === 3) { quad(cs.filter((_, i) => ins[i]).map(([a, b]) => [a, b, z]), [0, 0, lado], c, nz(x, y, lado)); x++; continue; }
        let w = 1;
        if (!assar) while (x + w < 8) {
          const c2 = (lado > 0 && rosto.get((x + w) + ',' + y)) || tom(y);
          const ok = [[x + w + 1, y], [x + w + 1, y + 1]].every(([a, b]) => naCabeca(a, b));
          if (c2 !== c || !ok) break; w++;
        }
        quad([[x, y, z], [x + w, y, z], [x + w, y + 1, z], [x, y + 1, z]], [0, 0, lado], c, nz(x, y, lado));
        x += w;
      }
    }
  }
  // laterais, topo, base (inteiros; com 'assar', célula a célula)
  const passo = assar ? 1 : 14;
  for (let z = -HZ; z < HZ; z += passo) {
    const z2 = Math.min(HZ, z + passo);
    for (let y = HC - (HW - CH); y < HC + (HW - CH); y += assar ? 1 : 10) {
      const y2 = assar ? y + 1 : HC + (HW - CH);
      quad([[HW, y, z], [HW, y2, z], [HW, y2, z2], [HW, y, z2]], [1, 0, 0], tom(y), nz(8, y, z));
      quad([[-HW, y, z], [-HW, y2, z], [-HW, y2, z2], [-HW, y, z2]], [-1, 0, 0], tom(y), nz(-9, y, z));
    }
    for (let x = -(HW - CH); x < HW - CH; x += assar ? 1 : 10) {
      const x2 = assar ? x + 1 : HW - CH;
      quad([[x, 16, z], [x2, 16, z], [x2, 16, z2], [x, 16, z2]], [0, 1, 0], pele, nz(x, 16, z));
      quad([[x, 0, z], [x2, 0, z], [x2, 0, z2], [x, 0, z2]], [0, -1, 0], tom(0), nz(x, -1, z));
    }
  }
  // chanfros
  const k = Math.SQRT1_2;
  for (const sx of [1, -1]) for (const sy of [1, -1]) {
    const n = [sx * k, sy * k, 0];
    const p0 = [sx * HW, HC + sy * (HW - CH)], p1 = [sx * (HW - CH), HC + sy * HW];
    const seg = assar ? CH : 1;
    for (let i = 0; i < seg; i++) {
      const a = [p0[0] + (p1[0] - p0[0]) * i / seg, p0[1] + (p1[1] - p0[1]) * i / seg];
      const b = [p0[0] + (p1[0] - p0[0]) * (i + 1) / seg, p0[1] + (p1[1] - p0[1]) * (i + 1) / seg];
      for (let z = -HZ; z < HZ; z += passo) {
        const z2 = Math.min(HZ, z + passo);
        quad([[a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], z2], [a[0], a[1], z2]], n, sy < 0 ? tom(0) : pele, nz(Math.round(a[0]), Math.round(a[1]), z));
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I); g.addGroup(0, I.length, 0);
  g.computeBoundingBox(); g.computeBoundingSphere(); g.userData.tamanho = S;
  return g;
}

// ======================================================================================
// BUSTO — formato de telhado de duas águas (laterais retas), do topo do tronco até abaixo do peito.
// A superfície copia, pixel a pixel, a estampa da frente do tronco (a roupa continua por cima).
// ======================================================================================
const BUSTOS = { pequeno: 1.5, medio: 2.4, grande: 3.4 };
function geometriaBusto(tx0, tx1, z0, tL, tamanho, corFrente) {
  const W = tx1 - tx0, cx = (tx0 + tx1) / 2, yb = Math.max(3, tL - 10), ay = yb + (tL - yb) * 0.32;
  const d = (BUSTOS[tamanho] || BUSTOS.medio) * (0.8 + W / 50);
  // telhado de duas águas: cumeeira horizontal na altura do peito, laterais retas
  const altura = (x, y) => Math.max(0, Math.min((y - yb) / (ay - yb), (tL - y) / (tL - ay))) * d;
  const P = [], N = [], C = [], st = 0.5, zf = z0 + 0.01;
  const tri = (a, b, c, col) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[2] < 0) { [b, c] = [c, b]; n = n.map(k => -k); }
    const l = Math.hypot(...n) || 1; n = n.map(k => k / l);
    for (const p of [a, b, c]) { P.push(p[0] * S, p[1] * S, p[2] * S); N.push(...n); C.push(...col); }
  };
  for (let x = tx0; x < tx1 - 1e-6; x += st) for (let y = yb; y < tL - 1e-6; y += st) {
    const q = [[x, y], [x + st, y], [x + st, y + st], [x, y + st]].map(([a, b]) => [a, b, zf + altura(a, b)]);
    if (q.every(p => p[2] <= zf + 1e-4)) continue;
    const col = corFrente(Math.floor(x + 1e-6), Math.floor(y + 1e-6));
    // escolhe a diagonal que segue as arestas do telhado
    const hc = zf + altura(x + st / 2, y + st / 2);
    if (Math.abs((q[0][2] + q[2][2]) / 2 - hc) <= Math.abs((q[1][2] + q[3][2]) / 2 - hc)) { tri(q[0], q[1], q[2], col); tri(q[0], q[2], q[3], col); }
    else { tri(q[0], q[1], q[3], col); tri(q[1], q[2], q[3], col); }
  }
  // paredes laterais verticais (fecham as pontas do telhado)
  for (const [xs, nx] of [[tx0, -1], [tx1, 1]]) {
    const colx = nx < 0 ? tx0 : tx1 - 1;
    for (let y = yb; y < tL - 1e-6; y += st) {
      const h0 = altura(xs, y), h1 = altura(xs, y + st);
      if (h0 <= 1e-4 && h1 <= 1e-4) continue;
      const col = escurecer(corFrente(colx, Math.floor(y + 1e-6)), 0.9), n = [nx, 0, 0];
      const quad = [[xs, y, zf], [xs, y + st, zf], [xs, y + st, zf + h1], [xs, y, zf + h0]];
      const ord = nx > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      for (const i of ord) { const p = quad[i]; P.push(p[0] * S, p[1] * S, p[2] * S); N.push(...n); C.push(...col); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex([...Array(P.length / 3).keys()]); g.addGroup(0, P.length / 3, 0);
  g.computeBoundingBox(); g.computeBoundingSphere(); g.userData.tamanho = S;
  return g;
}

// ---------------- rosto ----------------
const OLHOS = {
  //        linhas de cima para baixo; colunas de fora (x=-6) para dentro (x=-3) no olho direito
  neutro:    { y: 7, l: ['LLLL', 'SHDS', 'SDMS'] },
  simples:   { y: 7, l: ['.HD.', '.DD.'] },
  amendoado: { y: 7, l: ['.LLL', 'LSDH', '.SDM'] },
  pontinho:  { y: 6, l: ['..D.', '..D.'] },
  anime:     { y: 8, l: ['LLLL', 'LHDD', 'SDMD', 'SMGM', '.bb.'], cilio: true },
  redondo:   { y: 8, l: ['.LL.', 'LHMD', 'LMGD', 'LDDL', '.LL.'] },
  felino:    { y: 8, l: ['LLLL', 'GGPG', 'MGPG', 'MMPM', '.LL.'], cilio: true },
  feliz:     { y: 7, l: ['.LL.', 'L..L'] },
  sereno:    { y: 7, l: ['LLLL', 'SDMD', 'SMGM', '.bb.'] },
};
// sobrancelhas: [coluna (0 = fora … 3 = dentro), linha acima da base]
const SOBRANCELHAS = {
  fina: [[1, 0], [2, 0]], reta: [[0, 0], [1, 0], [2, 0], [3, 0]],
  grossa: [[0, 0], [1, 0], [2, 0], [3, 0], [1, 1], [2, 1], [3, 1]],
  arqueada: [[0, 0], [1, 1], [2, 1], [3, 0]], curta: [[2, 0], [3, 0]], nenhuma: [],
};
const BOCAS = {
  pequena: [[-1, 1, 'm'], [0, 1, 'm']],
  sorriso: [[-1, 1, 'm'], [0, 1, 'm'], [-2, 2, 'm'], [1, 2, 'm']],
  aberta:  [[-1, 2, 'e'], [0, 2, 'e'], [-1, 1, 'l'], [0, 1, 'l']],
  presas:  [[-2, 1, 'm'], [-1, 1, 'm'], [0, 1, 'm'], [1, 1, 'm'], [-2, 2, 'd'], [1, 2, 'd']],
  caninos: [[-2, 2, 'm'], [-1, 2, 'm'], [0, 2, 'm'], [1, 2, 'm'], [-2, 1, 'd'], [1, 1, 'd']],
  linha:   [[-2, 1, 'm'], [-1, 1, 'm'], [0, 1, 'm'], [1, 1, 'm']],
  triste:  [[-1, 2, 'm'], [0, 2, 'm'], [-2, 1, 'm'], [1, 1, 'm']],
  lingua:  [[-2, 2, 'm'], [-1, 2, 'm'], [0, 2, 'm'], [1, 2, 'm'], [-1, 1, 'l'], [0, 1, 'l']],
  dentes:  [[-2, 2, 'd'], [-1, 2, 'd'], [0, 2, 'd'], [1, 2, 'd'], [-1, 1, 'e'], [0, 1, 'e']],
  gato:    [[-3, 2, 'm'], [-2, 1, 'm'], [-1, 2, 'm'], [0, 2, 'm'], [1, 1, 'm'], [2, 2, 'm']],
  // usadas pelas expressões
  risada:  [[-2, 2, 'e'], [-1, 2, 'e'], [0, 2, 'e'], [1, 2, 'e'], [-2, 1, 'e'], [-1, 1, 'l'], [0, 1, 'l'], [1, 1, 'e'], [-1, 0, 'e'], [0, 0, 'e']],
  bravo:   [[-2, 2, 'm'], [-1, 2, 'm'], [0, 2, 'm'], [1, 2, 'm'], [-2, 1, 'd'], [-1, 1, 'd'], [0, 1, 'd'], [1, 1, 'd']],
  oh:      [[-1, 2, 'e'], [0, 2, 'e'], [-1, 1, 'e'], [0, 1, 'e']],
};
// Como cada expressão altera o rosto
const EXPRESSOES = {
  neutro:   {},
  feliz:    { boca: (b) => (['presas', 'caninos', 'gato', 'dentes', 'lingua'].includes(b) ? b : 'sorriso'), olhos: 'semBaixo' },
  triste:   { boca: () => 'triste', olhos: 'tristes', sob: (c) => (c >= 2 ? 1 : 0) },
  raiva:    { boca: (b) => (b === 'presas' ? 'presas' : 'bravo'), olhos: 'bravos', sob: (c) => (c >= 2 ? -1 : 0) },
  rindo:    { boca: () => 'risada', trocaOlhos: 'feliz', sob: () => 1 },
  surpreso: { boca: () => 'oh', sob: () => 1 },
};
function montarRosto(cfg) {
  const r = new Map(), pele = cor(cfg.pele), iris = cor(cfg.corOlhos), cab = cor(cfg.corCabelo);
  const ex = EXPRESSOES[cfg.expressao] || EXPRESSOES.neutro;
  const pal = {
    L: [0.025, 0.012, 0.008], H: [1, 1, 1], S: [0.88, 0.89, 0.92], P: [0.01, 0.01, 0.01],
    D: escurecer(iris, 0.45), M: iris, G: misturar(iris, 'FFFFFF', 0.45), b: escurecer(pele, 0.62),
  };
  const o = OLHOS[ex.trocaOlhos || cfg.olhos] || OLHOS.anime;
  let linhas = o.l.map(l => [...l]);
  if (linhas.length >= 3) {
    if (ex.olhos === 'semBaixo') linhas = linhas.slice(0, -1);
    if (ex.olhos === 'bravos') { linhas[0][2] = '.'; linhas[0][3] = '.'; linhas[1][2] = 'L'; linhas[1][3] = 'L'; }
    if (ex.olhos === 'tristes') { linhas[0][0] = '.'; linhas[0][1] = '.'; linhas[1][0] = 'L'; linhas[1][1] = 'L'; }
  }
  linhas.forEach((linha, i) => linha.forEach((ch, j) => {
    if (ch === '.') return;
    const y = o.y - i;
    r.set((-6 + j) + ',' + y, pal[ch]); r.set((5 - j) + ',' + y, pal[ch]);
  }));
  if (o.cilio && ex.olhos !== 'bravos' && ex.olhos !== 'tristes') for (const x of [-7, 6]) { r.set(x + ',' + o.y, pal.L); r.set(x + ',' + (o.y + 1), pal.L); }
  const sob = escurecer(misturar(cab, [0.05, 0.03, 0.02], 0.4), 0.9);
  const baseSob = o.y >= 8 ? 10 : 9;
  for (const [c, dy] of SOBRANCELHAS[cfg.sobrancelha] || SOBRANCELHAS.fina) {
    const y = baseSob + dy + (ex.sob ? ex.sob(c) : 0);
    r.set((-6 + c) + ',' + y, sob); r.set((5 - c) + ',' + y, sob);
  }
  if (cfg.rubor || cfg.expressao === 'rindo') for (const x of [-6, -5, 4, 5]) r.set(x + ',3', misturar(pele, 'E8737A', 0.45));
  const bc = { m: escurecer(misturar(pele, 'A0403C', 0.6), 0.9), e: [0.12, 0.02, 0.02], l: cor('D9666E'), d: [0.95, 0.95, 0.92] };
  const boca = ex.boca ? ex.boca(cfg.boca) : cfg.boca;
  for (const [x, y, t] of BOCAS[boca] || BOCAS.pequena) r.set(x + ',' + y, bc[t]);
  return r;
}

// ======================================================================================
// CABELOS (voxels na cabeça). Também recebe orelhas, chifres, barba e presas.
// ======================================================================================
function sdfCab(x, y, z, hx, hy, hz, r) {
  const p = [x + 0.5, y + 0.5 - HC, z + 0.5];
  const q = [Math.abs(p[0]) - (hx - r), Math.abs(p[1]) - (hy - r), Math.abs(p[2]) - (hz - r)];
  return Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(Math.max(q[0], q[1], q[2]), 0) - r;
}
const VIZ26 = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) if (a || b || c) VIZ26.push([a, b, c]);
const encosta = (x, y, z) => VIZ26.some(([a, b, c]) => celulaNaCabeca(x + a, y + b, z + c));
const nuca = (x, y, z) => z <= 0 && y >= 0;   // toda a parte de trás da cabeça

function corDeCabelo(base) {
  base = cor(base);
  const esc = escurecer(base, 0.6), cla = misturar(base, 'FFFFFF', 0.15), bri = misturar(base, 'FFE6C8', 0.42);
  return (x, y, z, fio = 0, ponta = false) => {
    const t = Math.min(1, Math.max(0, (y + 16) / 32));
    let c = t < 0.6 ? misturar(esc, base, t / 0.6) : misturar(base, cla, (t - 0.6) / 0.4);
    if ((y === 12 || y === 13) && z >= -2 && hash(x >> 1, fio, 3) > 0.35) c = misturar(c, bri, 0.65);
    c = escurecer(c, 0.93 + 0.12 * hash(x >> 1, z >> 1, fio));
    return ponta ? escurecer(c, 0.85) : c;
  };
}

function cabeloCasca(H, hc, cond, g = 1) {
  for (let x = -8 - g - 1; x < 8 + g + 1; x++) for (let y = -1; y < 17 + g + 1; y++) for (let z = -HZ - g - 1; z < HZ + g + 1; z++) {
    if (celulaNaCabeca(x, y, z)) continue;
    if (!(sdfCab(x, y, z, 8 + g, 8 + g, 7 + g, 4 + g) <= 0 || encosta(x, y, z))) continue;
    if (cond(x, y, z)) H.set(x, y, z, hc(x, y, z));
  }
}
const lado = (x) => x <= -9 || x >= 8;
function franja(H, hc, mechas, extra = true) {
  mechas.forEach(([x0, w, b], i) => {
    for (let x = x0; x < x0 + w; x++) {
      for (let y = b; y < 17; y++) H.set(x, y, HZ, hc(x, y, HZ, i, y < b + 2));
      if (extra) for (let y = Math.max(b + 2, 13); y < 17; y++) H.set(x, y, HZ + 1, hc(x, y, HZ + 1, i + 3));
    }
  });
}
const FRANJA_CURTA = [[-8, 2, 9], [-6, 2, 12], [-4, 2, 13], [-2, 2, 12], [0, 2, 13], [2, 2, 12], [4, 2, 13], [6, 2, 9]];
const FRANJA_ANIME = [[-8, 2, 5], [-6, 2, 9], [-4, 2, 11], [-2, 2, 10], [0, 2, 7], [2, 2, 11], [4, 2, 9], [6, 2, 5]];
const FRANJA_LADO = [[-8, 2, 6], [-6, 2, 10], [-4, 2, 12], [-2, 2, 13], [0, 2, 13], [2, 2, 14], [4, 2, 14], [6, 2, 11]];

const CABELOS = {
  careca() {},
  curto(H, hc) {
    cabeloCasca(H, hc, (x, y, z) => y >= 14 || nuca(x, y, z) || (lado(x) && y >= 3 && z <= 7));
    franja(H, hc, FRANJA_CURTA);
  },
  espetado(H, hc, cfg) {
    CABELOS.curto(H, hc);
    const sp = [[0, 17, 0, 0, 23, 1], [-4, 17, 1, -7, 22, 3], [4, 17, 1, 7, 22, 3], [-2, 17, -4, -4, 23, -7], [3, 17, -4, 5, 22, -8],
      [0, 15, -7, 0, 18, -13], [-6, 14, -5, -11, 17, -8], [6, 14, -5, 11, 17, -8], [-7, 15, 3, -11, 18, 5], [7, 15, 3, 11, 18, 5], [0, 16, 5, 1, 19, 10]];
    sp.forEach(([a, b, c, d, e, f], i) => H.linha(a, b, c, d, e, f, 2, 0.4, (x, y, z) => hc(x, y, z, i)));
  },
  chanel(H, hc) {
    cabeloCasca(H, hc, (x, y, z) => y >= 13 || nuca(x, y, z) || (lado(x) && y >= 1), 1);
    for (const x of [-9, 8]) for (let y = 1; y < 17; y++) for (let z = -6; z < 8; z++) H.set(x, y, z, hc(x, y, z, 1, y < 3));
    franja(H, hc, [[-8, 2, 2], [-6, 12, 11], [6, 2, 2]]);
  },
  longo(H, hc) {
    cabeloCasca(H, hc, (x, y, z) => y >= 13 || z <= 0 || (lado(x) && y >= 0));
    for (let x = -9; x < 9; x++) {
      const b = -15 + Math.floor(hash(x, 3) * 5);
      for (let y = b; y < 15; y++) H.set(x, y, -HZ - 2, hc(x, y, -HZ - 2, x, y < b + 2));
      if (hash(x, 9) > 0.5) for (let y = b + 3; y < 13; y++) H.set(x, y, -HZ - 3, hc(x, y, -HZ - 3, x + 1, y < b + 5));
    }
    for (const x of [-9, 8]) { const b = -4 + Math.floor(hash(x) * 3); for (let y = b; y < 2; y++) for (let z = -6; z < 2; z++) H.set(x, y, z, hc(x, y, z, 5, y < b + 2)); }
    for (const s of [-1, 1]) for (let y = -6; y < 12; y++) {
      const off = Math.round(Math.sin(y * 0.35)) * s, w = y > 2 ? 3 : 2;
      for (let k = 0; k < w; k++) { const x = s < 0 ? -9 + off + k : 8 + off - k; for (const z of [HZ, HZ + 1]) if (!celulaNaCabeca(x, y, z)) H.set(x, y, z, hc(x, y, z, 7 + s, y < -4)); }
    }
    franja(H, hc, FRANJA_ANIME);
  },
  rabo(H, hc, cfg) {
    cabeloCasca(H, hc, (x, y, z) => y >= 13 || nuca(x, y, z) || (lado(x) && y >= 2 && z <= 7));
    franja(H, hc, FRANJA_ANIME);
    const fita = cor(cfg.corSuperior2);
    H.caixa(-2, 10, -HZ - 3, 2, 13, -HZ - 1, (x, y) => y === 10 ? escurecer(fita, 0.75) : fita);
    for (let y = -14; y < 12; y++) {
      const zc = -HZ - 4 - Math.round(1.6 * Math.sin((12 - y) / 7)), w = y > 4 ? 2 : y > -6 ? 2 : 1;
      H.caixa(-w, y, zc - (y > 4 ? 1 : 0), w, y + 1, zc + 1, (x, yy, z) => hc(x, yy + 6, z, 11, yy < -12));
    }
  },
  chiquinhas(H, hc, cfg) {
    cabeloCasca(H, hc, (x, y, z) => y >= 13 || nuca(x, y, z) || (lado(x) && y >= 2 && z <= 7));
    franja(H, hc, FRANJA_ANIME);
    const fita = cor(cfg.corSuperior2);
    for (const s of [-1, 1]) {
      const xb = s < 0 ? -11 : 9;
      H.caixa(xb, 10, -2, xb + 2, 13, 1, fita);
      for (let y = -12; y < 12; y++) {
        const xc = s * (11 + Math.round(Math.sin((12 - y) / 6) * 1.5)) + (s < 0 ? 0 : -1), w = y > -4 ? 2 : 1;
        H.caixa(xc - w + 1, y, -3, xc + w, y + 1, w > 1 ? 2 : 0, (x, yy, z) => hc(x, yy + 6, z, 4 + s, yy < -10));
      }
    }
  },
  coque(H, hc, cfg) {
    cabeloCasca(H, hc, (x, y, z) => y >= 13 || nuca(x, y, z) || (lado(x) && y >= 2 && z <= 7));
    franja(H, hc, FRANJA_LADO);
    H.elipsoide(0, 15, -8, 4.6, 4.2, 4.6, (x, y, z) => hc(x, y, z, 6), false, (x, y, z) => (ruido(x, y, z, 2, 5) - 0.5) * 0.25);
    H.caixa(-3, 13, -6, 3, 14, -4, cor(cfg.corSuperior2));
  },
  moicano(H, hc) {
    cabeloCasca(H, hc, (x, y, z) => Math.abs(x + 0.5) <= 2.5 && y >= 13);
    for (let x = -2; x < 2; x++) for (let z = -8; z < 7; z++) {
      const h = 21 - Math.abs(z + 1) * 0.35 + (hash(x, z) - 0.5);
      for (let y = 16; y < h; y++) H.set(x, y, z, hc(x, y, z, 2, y > h - 2));
    }
  },
  cacheado(H, hc) {
    H.elipsoide(0, 10, -1, 12.5, 10.5, 11.5, (x, y, z) => {
      if (celulaNaCabeca(x, y, z)) return null;
      if (z >= 5 && y <= 12 && Math.abs(x + 0.5) <= 7.5) return null;
      if (y < 2 && z > -2) return null;
      return hc(x, y, z, (x * 7 + z) & 7);
    }, false, (x, y, z) => (ruido(x, y, z, 2.2, 9) - 0.5) * 0.35);
    cabeloCasca(H, hc, (x, y, z) => y >= 13 || nuca(x, y, z) || (lado(x) && y >= 2));
    franja(H, hc, [[-8, 2, 8], [-6, 2, 11], [-4, 3, 12], [-1, 2, 11], [1, 3, 12], [4, 2, 11], [6, 2, 8]]);
  },
  tranca(H, hc, cfg) {
    cabeloCasca(H, hc, (x, y, z) => y >= 13 || nuca(x, y, z) || (lado(x) && y >= 2 && z <= 7));
    franja(H, hc, FRANJA_LADO);
    for (let y = -17; y < 10; y++) {
      const ph = Math.floor((y + 40) / 2) % 2, xc = ph ? 0 : -1;
      H.caixa(xc - 1, y, -HZ - 3, xc + 2, y + 1, -HZ - 1, (x, yy, z) => (yy % 2 === 0 ? escurecer(hc(x, yy + 6, z, 3), 0.82) : hc(x, yy + 6, z, 3)));
    }
    H.caixa(-2, -18, -HZ - 3, 2, -16, -HZ - 1, cor(cfg.corSuperior2));
    H.elipsoide(-0.5, -20, -HZ - 2, 2, 2.5, 1.5, (x, y, z) => hc(x, y + 6, z, 9, true));
  },
};

// ---------------- acessórios de cabeça ----------------
function acessoriosCabeca(H, cfg, hc) {
  const acc = new Set(cfg.acessorios || []), pele = cor(cfg.pele), ca = cor(cfg.corAcessorio);
  if (acc.has('orelhasElficas')) for (const s of [-1, 1]) for (let k = 0; k < 6; k++) {
    const x = s < 0 ? -9 - k : 8 + k, y0 = 6 + Math.floor(k * 0.6), y1 = 9 + Math.floor(k * 0.9);
    for (let y = y0; y < y1 + (k === 5 ? 1 : 0); y++) for (let z = -2; z < 0; z++)
      H.set(x, y, z, z === -1 && k < 4 && y > y0 && y < y1 - 1 ? misturar(pele, 'D07070', 0.3) : pele);
  }
  if (acc.has('orelhasFelinas')) for (const s of [-1, 1]) for (let k = 0; k < 6; k++) {
    const w = 6 - k, cx = s * 5.5 - 0.5;
    for (let x = Math.round(cx - w / 2); x < Math.round(cx - w / 2) + w; x++) for (let z = -2; z < 1; z++) {
      const borda = x === Math.round(cx - w / 2) || x === Math.round(cx - w / 2) + w - 1 || k >= 4;
      H.set(x, 16 + k, z, z === 0 && !borda ? cor('F2A7B0') : hc(x, 16 + k, z, 9));
    }
  }
  if (acc.has('chifres')) for (const s of [-1, 1])
    curva(H, [[s * 4.5, 15, 3], [s * 5.5, 18, 3], [s * 6.5, 20.5, 0.5], [s * 6.8, 21.5, -2.5], [s * 6.2, 21.8, -5]], 1.9, 0.5,
      (x, y, z, t) => misturar(ca, misturar(ca, 'E8D8C0', 0.6), t));
  if (acc.has('chifresCarneiro')) for (const s of [-1, 1]) {
    const pts = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI * 1.7; pts.push([s * (8.5 + i * 0.22), 12 + 4.2 * Math.cos(a), -0.5 - 4.2 * Math.sin(a)]); }
    curva(H, [[s * 6, 15, 1], ...pts], 2.2, 0.8, (x, y, z, t) => (Math.floor(t * 18) % 2 ? cor('C8B48C') : cor('A8946C')));
  }
  if (acc.has('barba')) {
    for (let x = -8; x < 8; x++) for (let y = -6; y < 9; y++) for (let z = 3; z < HZ + 2; z++) {
      if (celulaNaCabeca(x, y, z)) continue;
      const ax = Math.abs(x + 0.5);
      let ok = false;
      if (y >= 2 && y <= 8 && ax >= 6.5 && z >= HZ && z <= HZ) ok = true;                      // costeletas
      if (y === 3 && ax <= 4.5 && z === HZ) ok = true;                                          // bigode
      if (y <= 2 && y >= 0 && ax >= 2.5 && z >= HZ && z <= HZ) ok = true;                       // lados da boca
      if (y < 0 && ax <= 7.5 - (-y) * 0.7 && z >= HZ - 6 && z <= HZ + 1) ok = true;             // barba abaixo do queixo
      if (ok) H.set(x, y, z, hc(x, y + 14, z, 8, y < -4));
    }
  }
  if (cfg.boca === 'presas') for (const x of [-3, 2]) { H.set(x, 2, HZ, [0.95, 0.94, 0.86]); H.set(x, 3, HZ, [0.95, 0.94, 0.86]); }
}

// ======================================================================================
// CABEÇA: chapéus e capacetes (entram no mesmo modelo do cabelo e cortam o que ficaria por cima)
// ======================================================================================
const naFranja = (x, y, z) => (z === HZ || z === HZ + 1) && Math.abs(x + 0.5) <= 7.5 && y < 15;
function cortar(H, yMin, manter) {
  for (const k of [...H.v.keys()]) { const e = H.v.get(k); if (e.y >= yMin && !(manter && manter(e.x, e.y, e.z))) H.v.delete(k); }
}
const CABECAS = {
  nenhum() {},
  chapeuMago(H, c1, c2) {
    cortar(H, 15, naFranja);
    for (let x = -14; x < 14; x++) for (let z = -14; z < 14; z++) {
      const d = Math.hypot(x + 0.5, z + 0.5);
      if (d <= 13.5) H.set(x, 15, z, d > 12.4 ? escurecer(c1, 0.75) : c1);
    }
    for (let y = 16; y < 34; y++) {
      const t = (y - 16) / 18, r = 9.6 * (1 - t) + 0.7, cz = -t * t * 8;
      for (let x = -11; x < 11; x++) for (let z = -18; z < 11; z++)
        if (Math.hypot(x + 0.5, z + 0.5 - cz) <= r) H.set(x, y, z, y <= 17 ? c2 : misturar(escurecer(c1, 0.8), c1, t + 0.2));
    }
    for (const [x, y] of [[3, 21], [2, 22], [4, 22], [3, 23], [3, 22]]) H.set(x, y, Math.round(Math.sqrt(Math.max(0, 9.6 * 9.6 * Math.pow(1 - (y - 16) / 18, 2) - 9))) - 1, c2);
  },
  chapeuCacador(H, c1, c2) {
    cortar(H, 14, naFranja);
    for (let y = 14; y < 23; y++) {
      const t = (y - 14) / 8, rx = 9.9 - t * 6, rz = 10.3 - t * 4.5, cz = -t * 4;
      for (let x = -11; x < 11; x++) for (let z = -16; z < 12; z++) {
        const q = ((x + 0.5) / rx) ** 2 + ((z + 0.5 - cz) / rz) ** 2;
        if (q <= 1) H.set(x, y, z, y === 15 ? escurecer(c1, 0.75) : misturar(escurecer(c1, 0.85), c1, t));
      }
    }
    for (let x = -8; x < 8; x++) for (let z = 8; z < 12; z++) H.set(x, 14 + (z > 9 ? 1 : 0), z, escurecer(c1, 0.8));   // aba da frente
    H.linha(6, 17, -1, 12, 27, -9, 1.1, 0.4, c2);                                                          // pena
    H.linha(6.5, 18, -1.5, 11, 25, -8, 0.6, 0.3, misturar(c2, 'FFFFFF', 0.35));
  },
  capuz(H, c1) {
    cortar(H, 0, naFranja);
    const abertura = (x, y, z) => z >= 4 && Math.abs(x + 0.5) <= 7.5 && y >= 1 && y <= 13;
    for (let x = -12; x < 12; x++) for (let y = -2; y < 22; y++) for (let z = -14; z < 11; z++) {
      if (celulaNaCabeca(x, y, z) || abertura(x, y, z)) continue;
      let ok = sdfCab(x, y, z, 10.5, 10, 9.5, 5) <= 0 && y >= 0;
      if (!ok && y >= 13 && z <= -4) { const t = (y - 13) / 7; ok = Math.hypot(x + 0.5, z + 0.5 + 6 + t * 4) <= 5.5 * (1 - t) && t < 1; }   // ponta
      if (!ok && y < 0 && (Math.abs(x + 0.5) >= 6.5 || z <= -5 || z >= 5) && Math.abs(x + 0.5) <= 10.5 && z >= -9 && z <= 7) ok = true;   // gola
      if (!ok) continue;
      const borda = z >= 3 && Math.abs(x + 0.5) <= 8.5 && y <= 14 && y >= 0;
      H.set(x, y, z, borda ? escurecer(c1, 0.6) : misturar(escurecer(c1, 0.82), c1, (y + 2) / 20));
    }
  },
  elmo(H, c1, c2) {
    cortar(H, 2, (x, y, z) => naFranja(x, y, z) && y <= 11 && Math.abs(x + 0.5) <= 6.5);
    for (let x = -11; x < 11; x++) for (let y = 2; y < 20; y++) for (let z = -11; z < 11; z++) {
      if (celulaNaCabeca(x, y, z) || sdfCab(x, y, z, 10, 9.6, 9.2, 3) > 0) continue;
      const nasal = Math.abs(x + 0.5) < 1 && y >= 5;
      if (z >= 4 && Math.abs(x + 0.5) <= 6.5 && y <= 11 && !nasal) continue;
      const rebite = (y === 4 || y === 13) && (x + z) % 4 === 0;
      H.set(x, y, z, rebite ? misturar(c1, 'FFFFFF', 0.45) : y >= 15 ? misturar(c1, 'FFFFFF', 0.15) : y <= 3 ? escurecer(c1, 0.75) : c1);
    }
    for (let z = -9; z < 7; z++) { const h = 3 - Math.abs(z + 1) * 0.2; for (let y = 18; y < 18 + h; y++) for (const x of [-1, 0]) H.set(x, y, z, escurecer(c2, 0.85 + 0.2 * hash(x, y, z))); }
  },
  elmoViking(H, c1, c2) {
    cortar(H, 11, naFranja);
    for (let x = -11; x < 11; x++) for (let y = 11; y < 20; y++) for (let z = -11; z < 11; z++) {
      if (celulaNaCabeca(x, y, z)) continue;
      if (sdfCab(x, y, z, 10, 10, 9.4, 5) > 0) continue;
      H.set(x, y, z, y <= 12 ? c2 : misturar(c1, 'FFFFFF', (y - 12) * 0.03));
    }
    H.caixa(-1, 5, 7, 1, 12, 9, c1);
    for (const s of [-1, 1]) curva(H, [[s * 9.5, 13, 0], [s * 12.5, 15, 0], [s * 14.5, 19, -1], [s * 15, 23, -2.5]], 2.2, 0.6, (x, y, z, t) => misturar('E9DEC6', 'FFFFFF', t * 0.6));
  },
  coroa(H, c1, c2) {
    for (let x = -9; x < 9; x++) for (let z = -8; z < 8; z++) {
      if (!(x === -9 || x === 8 || z === -8 || z === 7)) continue;
      H.set(x, 16, z, escurecer(c1, 0.8)); H.set(x, 17, z, (x + z) % 4 === 0 ? c2 : c1);
      if ((x + z + 40) % 3 === 0) { H.set(x, 18, z, c1); H.set(x, 19, z, misturar(c1, 'FFFFFF', 0.3)); }
    }
  },
  bandana(H, c1) {
    for (let x = -10; x < 10; x++) for (let y = 12; y < 14; y++) for (let z = -10; z < 10; z++) {
      if (celulaNaCabeca(x, y, z)) continue;
      if (sdfCab(x, y, z, 9, 9, 8, 5) <= 0 || encosta(x, y, z) || H.tem(x, y, z)) H.set(x, y, z, y === 12 ? escurecer(c1, 0.85) : c1);
    }
    H.caixa(-1, 11, -11, 1, 15, -9, escurecer(c1, 0.8));
    H.caixa(-2, 5, -11, -1, 11, -10, c1); H.caixa(1, 6, -11, 2, 11, -10, c1);
  },
};

// ======================================================================================
// ROUPAS EM PARTES — parte de cima, parte de baixo, sapatos, luvas (a cabeça fica em CABECAS)
// Tokens de cor: S1/S2 = parte de cima, I1/I2 = parte de baixo, Z = sapatos, L = luvas,
// C = couro, M = metal, O = ouro, 'pele', ou um hexadecimal.
// ======================================================================================
const BASE = { C: '8B5A2B', Cd: '5A3618', M: 'B9C1CA', Md: '7D8691', O: 'E8B931', escuro: '3A2E28', branco: 'EFE9DC', pelo: '8A6A4A' };
const SUPERIORES = {
  tunica:     { camisa: 'S1', colete: 'C', gola: 'branco', mangas: 'longa', manga: 'S1', ombreiras: ['M', 1] },
  camisa:     { camisa: 'S1', mangas: 'curta', manga: 'S1', gola: 'S1+' },
  regata:     { camisa: 'S1', mangas: 'nenhuma', decote: true },
  armadura:   { camisa: 'S1', peitoral: true, tabardo: 'S2', emblema: 'O', mangas: 'longa', manga: 'S1', ombreiras: ['S1', 2] },
  robe:       { camisa: 'S1', gola: 'S2', mangas: 'longa', manga: 'S1', punho: 'S2', mangaLarga: true },
  gibao:      { camisa: 'S1', alcas: 'S2', mangas: 'longa', manga: 'S1', cachecol: 'S2' },
  espartilho: { camisa: 'S1', corset: 'S2', mangas: 'curta', manga: 'S1', bufante: true },
  peles:      { camisa: 'pele', faixaSeios: 'S1', mangas: 'nenhuma', ombreiras: ['S2', 2, true] },
  tabardo:    { camisa: 'S1', tabardo: 'S2', emblema: 'O', mangas: 'longa', manga: 'S1' },
  nobre:      { camisa: 'S1', botoes: 'O', mangas: 'longa', manga: 'S1', listras: 'S2', golaAlta: 'branco' },
  manto:      { camisa: 'S1', manto: 'S2', mangas: 'longa', manga: 'S1' },
};
const INFERIORES = {
  calca:     { calca: 'I1', cinto: 'C', fivela: 'O' },
  bermuda:   { calca: 'I1', calcaAte: 0.5, cinto: 'C', fivela: 'O' },
  saiaCurta: { calca: 'I2', saia: ['I1', 0.3], cinto: 'C', fivela: 'O' },
  saiaLonga: { calca: 'pele', saia: ['I1', 0.92, 'I2'], cinto: 'I2' },
  tanga:     { calca: 'pele', saia: ['I1', 0.35], cinto: 'C', fivela: 'O', fivelaGrande: true },
  armadura:  { calca: 'I1', saia: ['I2', 0.25], cinto: 'C', fivela: 'O' },
};
const SAPATOS = {
  botas: { botas: ['Z', 9] }, botasAltas: { botas: ['Z', 12] }, sapatos: { botas: ['Z', 3] },
  botasMetal: { botas: ['Z', 8, 'metal'] }, botasPelo: { botas: ['Z', 8, 'pelo'] }, descalco: { descalco: true },
};
const LUVAS = {
  nenhuma: {}, couro: { luvas: 'L', punhoLuva: true }, metal: { luvas: 'L', punhoLuva: true, luvaGrande: true },
  bracadeiras: { bracadeira: 'L' }, longas: { luvas: 'L', luvaLonga: true },
};
function resolver(nome, cfg) {
  if (!nome) return null;
  const mapa = { S1: cfg.corSuperior1, S2: cfg.corSuperior2, I1: cfg.corInferior1, I2: cfg.corInferior2, Z: cfg.corSapatos, L: cfg.corLuvas };
  const base = nome.replace(/[+-]$/, '');
  if (mapa[base]) {
    if (nome.endsWith('+')) return misturar(mapa[base], 'FFFFFF', 0.25);
    if (nome.endsWith('-')) return escurecer(mapa[base], 0.7);
    return cor(mapa[base]);
  }
  if (nome === 'pele') return cor(cfg.pele);
  return cor(BASE[nome] || nome);
}

// ======================================================================================
// MONTAGEM
// ======================================================================================
export function criarPersonagem(cfgEntrada = {}, { assar = 0 } = {}) {
  const cfg = normalizar(cfgEntrada);
  const m = medidas(cfg);
  const R = { ...(SUPERIORES[cfg.superior] || SUPERIORES.tunica), ...(INFERIORES[cfg.inferior] || INFERIORES.calca),
              ...(SAPATOS[cfg.sapatos] || SAPATOS.botas), ...(LUVAS[cfg.luvas] || LUVAS.nenhuma) };
  const pele = cor(cfg.pele), hc = corDeCabelo(cfg.corCabelo), acc = new Set(cfg.acessorios || []);
  const rr = (n) => resolver(R[n], cfg);
  const mats = materiais(S, assar ? 0 : 0.04);
  const malhaDe = (v) => {
    const g = v.geometria({ tamanho: S, origem: 'nenhuma', assarRuido: assar });
    const me = new THREE.Mesh(g, mats); me.castShadow = true; me.receiveShadow = true; return me;
  };
  const no = (nome, pai, x, y, z) => { const g = new THREE.Group(); g.name = nome; g.position.set(x * S, y * S, z * S); pai.add(g); return g; };

  const raiz = new THREE.Group(); raiz.name = cfg.nome || 'Personagem';
  const quadril = no('Quadril', raiz, 0, m.perna, 0);
  const tronco = no('Tronco', quadril, 0, 0, 0);

  // ---------------- tronco ----------------
  const [tx0, tx1] = faixa(m.tw), [tz0, tz1] = faixa(m.td), tL = m.tronco;
  const T = new Voxels();
  T.caixa(tx0, 0, tz0, tx1, tL, tz1, pele);
  T.caixa(-2, tL, -1, 2, tL + 2, 1, escurecer(pele, 0.94));
  const peitoY0 = Math.max(3, tL - 10) + 1, peitoY1 = tL - 3;
  // ombros: presos ao tronco, cobrem o topo dos braços
  const GAP = 1, [oz0, oz1] = faixa(m.bd);
  const ombroE = tx1 + GAP + m.bw, ombroD = tx0 - GAP - m.bw;
  const ehOmbro = (x) => x < tx0 || x >= tx1;
  T.caixa(tx1, tL - 3, oz0, tx1 + GAP, tL - 2, oz1, pele); T.caixa(tx0 - GAP, tL - 3, oz0, tx0, tL - 2, oz1, pele);
  T.caixa(tx1, tL - 2, oz0, ombroE, tL - 1, oz1, pele); T.caixa(ombroD, tL - 2, oz0, tx0, tL - 1, oz1, pele);
  T.caixa(tx1, tL - 1, oz0, ombroE - 1, tL, oz1, pele); T.caixa(ombroD + 1, tL - 1, oz0, tx0, tL, oz1, pele);
  const frente = (z) => z >= tz1 - 1, costas = (z) => z === tz0;
  const camisa = rr('camisa');
  pintar(T, (x, y, z, c) => {
    if (y >= tL) return R.cachecol && y === tL ? rr('cachecol') : (R.golaAlta ? rr('golaAlta') : null);
    let k = camisa;
    if (k !== pele || R.camisa !== 'pele') k = misturar(escurecer(camisa, 0.85), camisa, y / tL + 0.2);
    if (R.peitoral) { k = Math.abs(x + 0.5) < 1.5 && frente(z) ? misturar(camisa, 'FFFFFF', 0.25) : (y % 4 === 0 ? escurecer(camisa, 0.85) : camisa); }
    if (R.colete && (frente(z) || costas(z)) && y >= 3 && (x < tx0 + 3 || x >= tx1 - 3)) k = rr('colete');
    if (R.colete && frente(z) && y >= 3 && Math.abs(x + 0.5) < 2.5 && y % 2 === 0) k = BASE.branco;
    if (R.corset && frente(z) && y >= 3 && y < tL - 3 && Math.abs(x + 0.5) < 3.5) k = (Math.abs(x + 0.5) < 0.6 && y % 2) ? BASE.branco : rr('corset');
    if (R.tabardo && (frente(z) || costas(z)) && Math.abs(x + 0.5) < 2.6 && y < tL - 1) {
      k = rr('tabardo');
      const cy = Math.round(tL * 0.55);
      if (R.emblema && frente(z) && ((Math.abs(x + 0.5) < 0.6 && Math.abs(y - cy) <= 2) || (y === cy + 1 && Math.abs(x + 0.5) < 1.6))) k = rr('emblema');
    }
    if (R.alcas && (frente(z) || costas(z)) && y >= 3 && (Math.abs((x - tx0) - (y - 3) * (m.tw / tL)) < 1 || Math.abs((tx1 - 1 - x) - (y - 3) * (m.tw / tL)) < 1)) k = rr('alcas');
    if (R.botoes && frente(z) && Math.abs(x + 0.5) < 0.6 && y >= 3 && y % 2 === 1) k = rr('botoes');
    if (R.listras && (x === tx0 + 2 || x === tx1 - 3) && frente(z)) k = rr('listras');
    if (R.manto && y >= tL - 4) k = misturar(rr('manto'), escurecer(rr('manto'), 0.8), (tL - y) / 5);
    if (R.faixaSeios && cfg.seios && y >= peitoY0 - 1 && y < peitoY1) k = rr('faixaSeios');
    if (R.gola && y === tL - 1 && Math.abs(x + 0.5) < 3 && frente(z)) k = rr('gola');
    if (R.decote && frente(z) && y >= tL - 3 && Math.abs(x + 0.5) < 3 - (tL - 1 - y)) k = pele;
    if (y < 3 && y >= 1) { k = rr('cinto') || k; if (R.fivela && frente(z) && Math.abs(x + 0.5) < (R.fivelaGrande ? 2 : 1)) k = rr('fivela'); }
    return k;
  });
  pintar(T, (x, y, z) => {
    if (!ehOmbro(x) || y >= tL) return null;
    if (R.manto) return misturar(rr('manto'), escurecer(rr('manto'), 0.8), (tL - y) / 5);
    if (R.peitoral) return y === tL - 1 ? misturar(camisa, 'FFFFFF', 0.25) : camisa;
    return R.mangas !== 'nenhuma' ? rr('manga') : pele;
  });
  if (R.cachecol) { T.caixa(-3, tL - 1, -2, 3, tL + 1, 2, rr('cachecol')); T.caixa(tx0 + 1, tL - 6, tz1, tx0 + 3, tL - 1, tz1 + 1, escurecer(rr('cachecol'), 0.85)); }
  if (R.golaAlta) T.caixa(-3, tL, -2, 3, tL + 2, 2, (x, y, z) => (Math.abs(x + 0.5) < 2 && Math.abs(z + 0.5) < 1.5 ? null : rr('golaAlta')));
  if (R.manto) T.caixa(ombroD - 1, tL - 4, tz0 - 1, ombroE + 1, tL, tz1 + 1, (x, y, z) => (T.tem(x, y, z) ? null : escurecer(rr('manto'), y === tL - 4 ? 0.8 : 1)));
  if (acc.has('aljava')) {
    const q = rr('C');
    for (let i = 0; i < tL + 4; i++) { const x = Math.round(-3 + i * 0.35), y = 1 + i; T.caixa(x - 1, y, tz0 - 3, x + 2, y + 1, tz0 - 1, i > tL ? null : (i % 5 === 0 ? escurecer(q, 0.7) : q)); }
    for (const [dx, cc] of [[-1, 'E8E2D0'], [1, 'C0392B'], [0, 'E8E2D0']]) T.caixa(Math.round(-3 + (tL) * 0.35) + dx, tL + 1, tz0 - 3, Math.round(-3 + tL * 0.35) + dx + 1, tL + 5, tz0 - 2, cc);
  }
  tronco.add(malhaDe(T));
  if (cfg.seios) {
    const corFrente = (x, y) => { const e = T.obter(x, y, tz1 - 1); return e ? e.c : camisa; };
    const mb = new THREE.Mesh(geometriaBusto(tx0, tx1, tz1, tL, cfg.busto, corFrente), mats);
    mb.castShadow = true; mb.receiveShadow = true; tronco.add(mb);
  }

  // capa
  if (acc.has('capa')) {
    const capa = no('Capa', tronco, 0, tL - 1, tz0);
    const V = new Voxels(), len = Math.round((tL + m.perna) * 0.75), cc = cor(cfg.corSuperior2);
    V.caixa(tx0 + 1, -len, -1, tx1 - 1, 1, 0, (x, y) => (y === -len ? cor(BASE.O) : escurecer(cc, (x % 3 === 0 ? 0.85 : 1) * (0.8 + 0.2 * (y + len) / len))));
    V.caixa(tx0 + 2, -1, -2, tx1 - 2, 2, 0, escurecer(cc, 0.8));
    capa.add(malhaDe(V));
  }

  // ---------------- pernas ----------------
  for (const s of [-1, 1]) {
    const nome = s < 0 ? 'PernaD' : 'PernaE';
    const px = s < 0 ? -1 - Math.floor(m.pw / 2) : 1 + Math.floor(m.pw / 2);
    const perna = no(nome, quadril, px, 0, 0);
    const [lx0, lx1] = [(s < 0 ? -(m.pw + 1) : 1) - px, (s < 0 ? -1 : m.pw + 1) - px];
    const [lz0, lz1] = faixa(m.pd), H = m.perna;
    const V = new Voxels();
    V.caixa(lx0, -H, lz0, lx1, 0, lz1, pele);
    const calca = rr('calca'), bt = R.botas, cb = bt ? resolver(bt[0], cfg) : null, hb = bt ? bt[1] : 0, estilo = bt ? bt[2] : null;
    pintar(V, (x, y, z) => {
      const yy = y + H;
      if (yy < hb) {
        if (estilo === 'pelo') return escurecer(cb, 0.78 + 0.32 * hash(x, y, z, 8));
        if (estilo === 'metal' && yy % 3 === 2) return misturar(cb, 'FFFFFF', 0.3);
        return yy === 0 ? escurecer(cb, 0.55) : misturar(escurecer(cb, 0.8), cb, yy / Math.max(1, hb));
      }
      if (R.descalco && yy < 2) return yy === 0 ? escurecer(pele, 0.88) : pele;
      if (R.calcaAte && yy < H * (1 - R.calcaAte)) return pele;
      return calca ? misturar(escurecer(calca, 0.85), calca, yy / H) : null;
    });
    if (hb) {
      V.caixa(lx0, -H, lz1, lx1, -H + 2, lz1 + 1, (x, y) => (y === -H ? escurecer(cb, 0.55) : cb));
      if (hb > 5) V.caixa(lx0 - (s < 0 ? 1 : 0), -H + hb - 2, lz0 - 1, lx1 + (s > 0 ? 1 : 0), -H + hb, lz1 + 1,
        (x, y, z) => (estilo === 'pelo' ? misturar(cb, 'FFFFFF', 0.25 * hash(x, y, z, 2) + 0.1) : misturar(cb, 'FFFFFF', estilo === 'metal' ? 0.3 : 0.12)));
    } else if (R.descalco) V.caixa(lx0, -H, lz1, lx1, -H + 1, lz1 + 1, pele);
    if (R.saia) {
      const len = Math.round((H + 3) * R.saia[1]), sc = resolver(R.saia[0], cfg), barra = R.saia[2] ? resolver(R.saia[2], cfg) : null;
      const centro = -px;
      const xa = s < 0 ? Math.min(lx0 - 1, tx0 - px - 1) : centro, xb = s < 0 ? centro : Math.max(lx1 + 1, tx1 - px + 1);
      for (let y = 1 - len; y < 1; y++) {
        const ab = Math.min(2, Math.floor((1 - y) / Math.max(4, len / 2)));   // abre conforme desce
        V.caixa(xa - (s < 0 ? ab : 0), y, tz0 - 1 - ab, xb + (s > 0 ? ab : 0), y + 1, tz1 + 1 + ab,
          (x, yy, z) => (barra && yy === 1 - len ? barra : ((x + z) % 3 === 0 ? escurecer(sc, 0.82) : sc)));
      }
    }
    perna.add(malhaDe(V));
  }

  // ---------------- braços ----------------
  const us = Math.round(m.braco * 0.42), fl = m.braco - 2 - us;
  for (const s of [-1, 1]) {
    const lado = s < 0 ? 'D' : 'E';
    const ax0c = s < 0 ? tx0 - GAP - m.bw : tx1 + GAP, ax1c = ax0c + m.bw;
    const px = s < 0 ? ax1c - Math.ceil(m.bw / 2) : ax0c + Math.floor(m.bw / 2);
    const braco = no('Braco' + lado, tronco, px, tL - 2, 0);
    const [ax0, ax1] = [ax0c - px, ax1c - px], [az0, az1] = faixa(m.bd);
    const manga = rr('manga');
    const U = new Voxels();
    U.caixa(ax0, -us, az0, ax1, 0, az1, R.mangas !== 'nenhuma' ? manga : pele);
    if (R.bufante) U.caixa(ax0 - 1, -3, az0 - 1, ax1 + 1, 2, az1 + 1, (x, y, z) => (U.tem(x, y, z) ? manga : misturar(manga, 'FFFFFF', 0.1)));
    if (R.listras) pintar(U, (x, y) => (y % 3 === 0 ? rr('listras') : null));
    if (R.manto) U.caixa(ax0 - 1, -2, az0 - 1, ax1 + 1, 2, az1 + 1, (x, y, z) => escurecer(rr('manto'), y === -2 ? 0.8 : 1));
    if (R.ombreiras) {
      const [oc, tam, pelo] = R.ombreiras, c = resolver(oc, cfg);
      U.caixa(ax0 - 1, -1 - tam, az0 - 1, ax1 + 1, 3, az1 + 1, (x, y, z) => (pelo ? escurecer(c, 0.85 + 0.25 * hash(x, y, z, 4)) : (y === 2 ? misturar(c, 'FFFFFF', 0.35) : y === -1 - tam ? escurecer(c, 0.7) : c)));
      if (tam > 1 && !pelo) U.caixa(s < 0 ? ax0 - 2 : ax1 + 1, -tam, az0, s < 0 ? ax0 - 1 : ax1 + 2, 3, az1, c);
    }
    braco.add(malhaDe(U));
    const ante = no('Antebraco' + lado, braco, 0, -us, 0);
    const F = new Voxels();
    F.caixa(ax0, -fl, az0, ax1, 0, az1, (x, y) => {
      if (y < -fl + 3) return R.luvas ? rr('luvas') : (y === -fl ? escurecer(pele, 0.92) : pele);
      if (R.luvaLonga) return y < -fl + 7 ? rr('luvas') : (R.mangas === 'longa' ? manga : escurecer(rr('luvas'), 0.9));
      return R.mangas === 'longa' ? manga : pele;
    });
    if (R.punho) F.caixa(ax0 - 1, -fl + 3, az0 - 1, ax1 + 1, -fl + 5, az1 + 1, rr('punho'));
    if (R.punhoLuva) F.caixa(ax0 - 1, -fl + 3, az0 - 1, ax1 + 1, -fl + (R.luvaGrande ? 6 : 4), az1 + 1,
      (x, y) => (R.luvaGrande ? (y === -fl + 5 ? misturar(rr('luvas'), 'FFFFFF', 0.3) : rr('luvas')) : escurecer(rr('luvas'), 0.85)));
    if (R.mangaLarga) F.caixa(ax0 - 1, -fl + 5, az0 - 1, ax1 + 1, -fl + 8, az1 + 1, manga);
    if (R.bracadeira) F.caixa(ax0 - (s < 0 ? 1 : 0), -fl + 3, az0 - 1, ax1 + (s > 0 ? 1 : 0), -fl + 8, az1 + 1,
      (x, y) => (y === -fl + 4 || y === -fl + 6 ? escurecer(rr('bracadeira'), 0.75) : rr('bracadeira')));
    ante.add(malhaDe(F));
  }

  // ---------------- cabeça ----------------
  const cabeca = no('Cabeca', tronco, 0, tL + 2, 0);
  const mc = new THREE.Mesh(geometriaCabeca(montarRosto(cfg), pele, assar), mats);
  mc.name = 'Rosto';
  mc.castShadow = true; mc.receiveShadow = true; cabeca.add(mc);
  const H = new Voxels();
  (CABELOS[cfg.cabelo] || CABELOS.curto)(H, hc, cfg);
  acessoriosCabeca(H, cfg, hc);
  (CABECAS[cfg.cabeca] || CABECAS.nenhum)(H, cor(cfg.corCabeca1), cor(cfg.corCabeca2));
  for (const k of [...H.v.keys()]) { const e = H.v.get(k); if (celulaNaCabeca(e.x, e.y, e.z)) H.v.delete(k); }
  if (H.v.size) cabeca.add(malhaDe(H));

  // ---------------- asas ----------------
  const ca = cor(cfg.corAcessorio);
  for (const tipo of ['asasFada', 'asasMorcego']) if (acc.has(tipo)) for (const s of [-1, 1]) {
    const asa = no(s < 0 ? 'AsaD' : 'AsaE', tronco, s * 1, tL - 4, tz0);
    const V = new Voxels();
    if (tipo === 'asasFada') {
      const cl = misturar(ca, 'FFFFFF', 0.45);
      const sup = [[0, 0], [5, 5], [12, 11], [16, 10], [15, 4], [9, 0]], inf = [[0, -1], [7, -2], [11, -6], [9, -11], [4, -9]];
      for (let x = 0; x < 17; x++) for (let y = -12; y < 12; y++) {
        const cx = x + 0.5, cy = y + 0.5, a = dentro(cx, cy, sup), b = dentro(cx, cy, inf);
        if (!a && !b) continue;
        const borda = !dentro(cx + 1, cy, a ? sup : inf) || !dentro(cx - 1, cy, a ? sup : inf) || !dentro(cx, cy + 1, a ? sup : inf) || !dentro(cx, cy - 1, a ? sup : inf);
        const veia = Math.abs(cy - cx * (a ? 0.7 : -0.6)) < 0.6;
        V.set(s * x - (s < 0 ? 1 : 0), y, -1, borda || veia ? ca : cl, true);
      }
    } else {
      const mem = [[0, 0], [10, 8], [18, 5], [17, -1], [14, -3], [12, -8], [8, -5], [5, -9], [2, -4]];
      for (let x = 0; x < 19; x++) for (let y = -10; y < 10; y++) {
        const cx = x + 0.5, cy = y + 0.5;
        if (!dentro(cx, cy, mem)) continue;
        V.set(s * x - (s < 0 ? 1 : 0), y, -1, misturar(ca, 'FFFFFF', 0.08 * hash(x, y)));
      }
      const osso = misturar(ca, 'FFFFFF', 0.3);
      for (const [a, b] of [[[0, 0], [10, 8]], [[10, 8], [18, 5]], [[10, 8], [14, -3]], [[10, 8], [8, -5]], [[10, 8], [2, -4]]])
        V.linha(s * a[0] - (s < 0 ? 1 : 0), a[1], -1, s * b[0] - (s < 0 ? 1 : 0), b[1], -1, 0.6, 0.4, osso);
      V.caixa(s * 10 - (s < 0 ? 1 : 0), 8, -1, s * 10 - (s < 0 ? 1 : 0) + 1, 10, 0, osso);
    }
    asa.add(malhaDe(V));
  }

  // ---------------- rabo ----------------
  const tipoRabo = ['raboFelino', 'raboRaposa', 'raboDragao'].find(t => acc.has(t));
  if (tipoRabo) {
    const rabo = no('Rabo', quadril, 0, 3, tz0);
    const V = new Voxels();
    if (tipoRabo === 'raboFelino')
      curva(V, [[0, 0, -1], [0, -2, -4], [0, 0, -8], [0, 5, -10], [1, 9, -10], [2, 12, -8]], 1.3, 1.1, (x, y, z, t) => hc(x, y, z, 2, t > 0.85));
    else if (tipoRabo === 'raboRaposa') {
      const pts = [[0, -1, -3, 2.2], [0, 0, -6, 3.2], [0, 3, -9, 4], [0, 7, -11, 4], [0, 11, -11, 3.2], [0, 14, -10, 2]];
      for (const [x, y, z, r] of pts) V.elipsoide(x, y, z, r, r, r, (xx, yy, zz) => (yy > 11 ? cor('F4F0E8') : hc(xx, yy, zz, 5)), false, (a, b, c) => (ruido(a, b, c, 2, 3) - 0.5) * 0.3);
    } else {
      const base = acc.has('asasMorcego') || acc.has('chifres') ? ca : pele;
      curva(V, [[0, 0, -1], [0, -4, -5], [0, -10, -10], [0, -m.perna + 3, -15], [0, -m.perna + 1, -22]], 3, 0.8, (x, y, z, t) => (y > -m.perna && (z + y) % 4 === 0 ? escurecer(base, 0.75) : base));
      for (let i = 0; i < 6; i++) { const t = i / 6, z = -3 - t * 17, y = -2 - t * (m.perna - 2); V.caixa(0, Math.round(y + 2.5 - t * 1.5), Math.round(z), 1, Math.round(y + 4 - t * 2), Math.round(z) + 1, escurecer(base, 0.6)); }
    }
    rabo.add(malhaDe(V));
  }

  const clipes = criarClipes(raiz, m);
  // troca só o rosto (rápido) — use no jogo para emoções e diálogos
  const mudarExpressao = (nome) => {
    cfg.expressao = nome;
    const g = geometriaCabeca(montarRosto(cfg), pele, assar);
    mc.geometry.dispose(); mc.geometry = g;
  };
  return { grupo: raiz, clipes, config: cfg, medidas: m, alturaMetros: (m.perna + tL + 2 + 16) * S, mudarExpressao };
}

// ======================================================================================
// ANIMAÇÕES (mesmos nomes da aventureira: Idle, Walk, Run, Attack)
// ======================================================================================
function criarClipes(raiz, m) {
  const tem = (n) => !!raiz.getObjectByName(n);
  const baseY = m.perna * S;
  const q = new THREE.Quaternion(), e = new THREE.Euler();
  function clipe(nome, dur, chaves, loop = true) {
    const nos = new Set(); chaves.forEach(k => Object.keys(k.p).forEach(n => nos.add(n)));
    ['Quadril', 'Tronco', 'Cabeca', 'BracoD', 'BracoE', 'AntebracoD', 'AntebracoE', 'PernaD', 'PernaE', 'Capa', 'AsaD', 'AsaE', 'Rabo'].forEach(n => nos.add(n));
    const tracks = [];
    for (const n of nos) {
      if (!tem(n)) continue;
      const t = [], v = [];
      for (const k of chaves) {
        const r = k.p[n] || [0, 0, 0];
        e.set(THREE.MathUtils.degToRad(r[0]), THREE.MathUtils.degToRad(r[1]), THREE.MathUtils.degToRad(r[2]));
        q.setFromEuler(e); t.push(k.t); v.push(q.x, q.y, q.z, q.w);
      }
      tracks.push(new THREE.QuaternionKeyframeTrack(n + '.quaternion', t, v));
    }
    tracks.push(new THREE.VectorKeyframeTrack('Quadril.position', chaves.map(k => k.t), chaves.flatMap(k => [0, baseY + (k.y || 0), 0])));
    return new THREE.AnimationClip(nome, dur, tracks);
  }
  const asas = (t, rapido) => { const a = Math.sin(t * Math.PI * 2 * (rapido ? 4 : 1.5)) * (rapido ? 28 : 18); return { AsaD: [0, -12 - a, 0], AsaE: [0, 12 + a, 0] }; };
  const rabo = (t, f = 1) => ({ Rabo: [8 * Math.sin(t * Math.PI * 2 * f) + 5, 15 * Math.sin(t * Math.PI * 2 * f + 1), 0] });
  const fada = tem('AsaD') && raiz.getObjectByName('AsaD').children[0]?.geometry.groups.length > 1;
  // Parado
  const idle = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8 * 2, b = Math.sin(i / 8 * Math.PI * 2);
    idle.push({ t, y: -0.006 * (1 - Math.cos(i / 8 * Math.PI * 2)) / 2, p: {
      Tronco: [1.5 * (1 - Math.cos(i / 8 * Math.PI * 2)) / 2, 0, 0], Cabeca: [-1.5 * b, 0, 0],
      BracoD: [-2 * b, 0, -3], BracoE: [2 * b, 0, 3], AntebracoD: [-8, 0, 0], AntebracoE: [-8, 0, 0], Capa: [3 + 2 * b, 0, 0],
      ...asas(t / 2, fada), ...rabo(t / 2) } });
  }
  // Andar e correr
  function passo(dur, perna, braco, ante, sobe, incl, capa, n = 8) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const f = i / n, ph = Math.cos(f * Math.PI * 2), up = Math.abs(Math.sin(f * Math.PI * 2));
      out.push({ t: f * dur, y: sobe * up, p: {
        PernaD: [-perna * ph, 0, 0], PernaE: [perna * ph, 0, 0], BracoD: [braco * ph, 0, -4], BracoE: [-braco * ph, 0, 4],
        AntebracoD: [-ante, 0, 0], AntebracoE: [-ante, 0, 0], Tronco: [incl, 3 * ph, 0], Cabeca: [-incl * 0.5, -3 * ph, 0],
        Capa: [capa + 4 * up, 0, 3 * ph], ...asas(f, fada), ...rabo(f, 1) } });
    }
    return out;
  }
  // Atacar
  const atk = [
    { t: 0, p: { AntebracoD: [-8, 0, 0], AntebracoE: [-8, 0, 0] } },
    { t: 0.25, p: { BracoD: [-140, 0, -35], AntebracoD: [-15, 0, 0], AntebracoE: [-20, 0, 0], Tronco: [-4, 14, 0], Cabeca: [0, -8, 0], Capa: [6, 0, 0] } },
    { t: 0.42, y: -0.02, p: { BracoD: [-45, 0, 0], AntebracoD: [-5, 0, 0], AntebracoE: [-20, 0, 0], Tronco: [8, -14, 0], PernaD: [-18, 0, 0], PernaE: [10, 0, 0], Capa: [16, 0, 0] } },
    { t: 0.58, y: -0.015, p: { BracoD: [-35, 0, 0], AntebracoD: [-10, 0, 0], AntebracoE: [-15, 0, 0], Tronco: [6, -10, 0], PernaD: [-15, 0, 0], PernaE: [8, 0, 0], Capa: [12, 0, 0] } },
    { t: 0.92, p: { AntebracoD: [-8, 0, 0], AntebracoE: [-8, 0, 0] } },
  ];
  return {
    Idle: clipe('Idle', 2, idle),
    Walk: clipe('Walk', 1, passo(1, 28, 17, 12, 0.02, 0, 14)),
    Run: clipe('Run', 0.66, passo(0.66, 45, 40, 70, 0.035, 10, 34)),
    Attack: clipe('Attack', 0.92, atk, false),
  };
}

// Personagem aleatório (útil para NPCs)
export function aleatorioConfig(semente = Math.random() * 1e9) {
  let s = Math.floor(semente) >>> 0 || 1;
  const r = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
  const um = (l) => l[Math.floor(r() * l.length)];
  const racas = Object.values(RACAS);
  const base = um(racas).config;
  return { ...PADRAO, ...base, nome: 'NPC', seios: r() < 0.5, busto: um(OPCOES.bustos)[0],
    cabelo: um(OPCOES.cabelos)[0], corCabelo: um(PALETAS.cabelo), olhos: um(OPCOES.olhos)[0], corOlhos: um(PALETAS.olhos),
    boca: base.boca || um(['pequena', 'sorriso', 'linha', 'aberta']), sobrancelha: um(OPCOES.sobrancelhas)[0], expressao: 'neutro',
    ...comConjunto(um(OPCOES.conjuntos)[0], um(PALETAS.roupa), um(PALETAS.roupa), { acessorios: (base.acessorios || []).filter(a => a !== 'capa' && a !== 'aljava') }) };
}
