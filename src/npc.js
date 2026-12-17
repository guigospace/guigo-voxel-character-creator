// npc.js — NPCs aleatórios coerentes com a raça e o papel, determinísticos pela semente.
//
//   import { randomNpc, crowd } from './npc.js';
//   const cfg = randomNpc('orc', 42, { papel: 'guarda' });   // mesma semente → mesma configuração
//   const p = createCharacter(cfg);
//   const gente = crowd(50, 7, { racas: ['humano', 'anao'], papeis: ['campones', 'mercador'] });
//
// A configuração devolvida é completa (DEFAULT_CONFIG + raça + papel) e aceita por createCharacter().
// Além dos campos do criador ela traz `raca`, `papel` e `idade` (informativos; o criador os ignora).

import { OPTIONS, PALETTES, DEFAULT_CONFIG, RACES, conjunto, EXCLUDED_FROM_RANDOM } from './options.js';

// ======================================================================================
// Sorteio determinístico
// ======================================================================================
/** Gera o sorteador a partir de uma semente (número ou texto). */
function seededPicker(seed) {
  let h = 2166136261 >>> 0;
  const txt = String(seed);
  for (let i = 0; i < txt.length; i++) { h ^= txt.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  let s = (h ^ 0x9e3779b9) >>> 0 || 1;
  const next = () => {   // mulberry32
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = 0; i < 4; i++) next();   // aquece (sementes pequenas e vizinhas)
  const pick = (list) => list[Math.floor(next() * list.length)];
  /** Escolha com pesos: lista de [valor, peso]. */
  const weighted = (list) => {
    let total = 0; for (const [, p] of list) total += p;
    let x = next() * total;
    for (const [v, p] of list) { x -= p; if (x < 0) return v; }
    return list[list.length - 1][0];
  };
  return { r: next, pick, weighted, chance: (p) => next() < p };
}

const stripAccents = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

// ======================================================================================
// Tabelas por raça
// (listas de [valor, peso] quando o peso importa; listas simples são uniformes)
// ======================================================================================
const GRAY_HAIR = ['E8E8EE', 'D2D2DA', 'B8B8C4', '9A9AA6'];
const HAIR_NATURAL = [['2B1E1A', 5], ['5A3A22', 5], ['B5482A', 2], ['C9A15A', 3], ['EEE0B8', 1.5], ['3B3B4A', 1]];
const HAIR_FANTASY = ['D84A8A', '4A7BD8', '5FBF7A', '8E44AD', 'D63A2F'];
const ALL_HAIRSTYLES = OPTIONS.cabelos.map((c) => c[0]).filter((c) => !EXCLUDED_FROM_RANDOM.has(c));

/**
 * @typedef {object} RaceTable
 * @property {Array} pele tons de pele [cor, peso]
 * @property {Array} altura [valor, peso]
 * @property {Array} largura [valor, peso]
 * @property {number} seios chance de seios (corpo feminino)
 * @property {Array} cabelos [estilo, peso] masculino e feminino
 * @property {Array} corCabelo [cor, peso]
 * @property {Array} olhos estilos de olho [estilo, peso]
 * @property {Array} corOlhos
 * @property {Array} sobrancelha
 * @property {Array} bocas [estilo, peso]
 * @property {string[]} fixos acessórios sempre presentes
 * @property {Array} opcionais acessórios com chance [nome, chance]
 * @property {string[]} cabecasOk chapéus que combinam com a anatomia (chifres e orelhas de gato não cabem sob chapéus)
 * @property {string[]} corAcessorio
 * @property {Array} idades [idade, peso]
 * @property {Array} papeis [papel, peso] papéis mais comuns da raça
 * @property {number} rubor chance de rubor
 * @property {Array} expressoes [expressão, peso]
 */
/** @type {Record<string, RaceTable>} */
const RACE_TABLES = {
  humano: {
    pele: [['F6D2BC', 3], ['EDB998', 3], ['C98E6B', 3], ['8D5A3E', 2.5], ['5A3A2A', 2], ['F3E6DC', 1.5]],
    altura: [['baixa', 2], ['media', 6], ['alta', 2]], largura: [['estreita', 2.5], ['media', 5], ['larga', 2.5]],
    seios: 0.5, cabelos: [...ALL_HAIRSTYLES.filter((c) => c !== 'moicano').map((c) => [c, 1]), ['moicano', 0.3]],
    corCabelo: [...HAIR_NATURAL, ...HAIR_FANTASY.map((c) => [c, 0.12])],
    olhos: [['anime', 2], ['simples', 2], ['amendoado', 2], ['redondo', 1], ['sereno', 1], ['pontinho', 1], ['neutro', 1]],
    corOlhos: ['4E8F4F', '3F6FB5', '7A5230', '7A5230', 'B58A2A', '333333', '333333'],
    sobrancelha: [['fina', 3], ['reta', 3], ['grossa', 2], ['arqueada', 2], ['curta', 1]],
    bocas: [['pequena', 4], ['sorriso', 3], ['linha', 2], ['aberta', 1]],
    fixos: [], opcionais: [['barba', 0.28]],
    cabecasOk: ['nenhum', 'chapeuMago', 'chapeuCacador', 'capuz', 'elmo', 'elmoViking', 'coroa', 'bandana'],
    corAcessorio: ['3A2A3A'], idades: [['jovem', 3], ['adulto', 5], ['idoso', 2]], rubor: 0.6,
    papeis: [['campones', 4], ['mercador', 3], ['guarda', 3], ['nobre', 1.5], ['mago', 1], ['ladino', 1.5], ['clerigo', 1.5], ['cacador', 1.5], ['barbaro', 0.6]],
    expressoes: [['neutro', 7], ['feliz', 1.5], ['triste', 0.5], ['raiva', 0.5], ['surpreso', 0.5]],
  },
  elfo: {
    pele: [['F3E6DC', 4], ['F6D2BC', 3], ['EDB998', 2], ['C98E6B', 1], ['B9A6D6', 0.3]],
    altura: [['media', 3], ['alta', 7]], largura: [['estreita', 7], ['media', 3]],
    seios: 0.5, cabelos: [['longo', 4], ['tranca', 2], ['rabo', 2], ['coque', 1.5], ['chanel', 1], ['curto', 1.5], ['cacheado', 0.3], ['espetado', 0.3]],
    corCabelo: [['EEE0B8', 4], ['C9A15A', 3], ['E8E8EE', 2], ['2B1E1A', 2], ['5A3A22', 2], ['B5482A', 1], ['5FBF7A', 0.3], ['4A7BD8', 0.3]],
    olhos: [['sereno', 4], ['amendoado', 3], ['anime', 1.5], ['simples', 1]],
    corOlhos: ['2BB5B0', '4E8F4F', '3F6FB5', 'B58A2A', '8E44AD', '4E8F4F'],
    sobrancelha: [['arqueada', 4], ['fina', 3], ['reta', 1]],
    bocas: [['pequena', 4], ['linha', 2], ['sorriso', 2]],
    fixos: ['orelhasElficas'], opcionais: [],
    cabecasOk: ['nenhum', 'chapeuMago', 'chapeuCacador', 'capuz', 'coroa', 'bandana', 'elmo'],
    corAcessorio: ['3A2A3A'], idades: [['jovem', 5], ['adulto', 4], ['idoso', 0.6]], rubor: 0.35,
    papeis: [['cacador', 4], ['mago', 3], ['nobre', 2], ['clerigo', 2], ['ladino', 1.5], ['guarda', 1.5], ['mercador', 1], ['campones', 1]],
    expressoes: [['neutro', 8], ['feliz', 1], ['triste', 0.4], ['raiva', 0.3]],
  },
  fada: {
    pele: [['F6D2BC', 3], ['F3E6DC', 3], ['EDB998', 1.5], ['B9A6D6', 1.5], ['7C9CC9', 1], ['8FB36A', 0.8], ['C98E6B', 0.8]],
    altura: [['baixa', 9], ['media', 1]], largura: [['estreita', 8], ['media', 2]],
    seios: 0.6, cabelos: [['chiquinhas', 3], ['rabo', 2], ['chanel', 2], ['coque', 2], ['curto', 2], ['longo', 2], ['cacheado', 1.5], ['espetado', 1]],
    corCabelo: [['D84A8A', 3], ['4A7BD8', 2], ['5FBF7A', 2], ['8E44AD', 2], ['EEE0B8', 2], ['C9A15A', 1.5], ['E8E8EE', 1], ['D63A2F', 0.8]],
    olhos: [['redondo', 4], ['anime', 4], ['sereno', 1], ['feliz', 1.5]],
    corOlhos: ['8E44AD', '2BB5B0', '3F6FB5', '4E8F4F', 'D84A8A'],
    sobrancelha: [['fina', 4], ['arqueada', 2], ['curta', 2]],
    bocas: [['sorriso', 4], ['pequena', 4], ['aberta', 1]],
    fixos: ['orelhasElficas', 'asasFada'], opcionais: [],
    cabecasOk: ['nenhum', 'bandana', 'chapeuMago', 'coroa'],
    corAcessorio: ['A8E6FF', 'FFB6E1', 'C9F5A8', 'FFE8A0', 'D8C2FF'], idades: [['jovem', 6], ['adulto', 4]], rubor: 0.85,
    papeis: [['mago', 3], ['mercador', 2], ['nobre', 1.5], ['clerigo', 2], ['ladino', 1.5], ['cacador', 1.5], ['campones', 2]],
    expressoes: [['feliz', 4], ['neutro', 5], ['surpreso', 1], ['rindo', 1]],
  },
  orc: {
    pele: [['6E9A4A', 4], ['5E8C4A', 3], ['8FB36A', 1.5], ['4F7A3C', 2], ['7B8F55', 1.5], ['A5A9AE', 1]],
    altura: [['alta', 6], ['media', 3.5], ['baixa', 0.5]], largura: [['larga', 7], ['media', 3]],
    seios: 0.15, cabelos: [['moicano', 3], ['careca', 3], ['curto', 2], ['espetado', 2], ['tranca', 1.5], ['longo', 1.5], ['rabo', 1.5], ['cacheado', 0.5]],
    corCabelo: [['2B1E1A', 5], ['3B3B4A', 2], ['5A3A22', 2], ['B5482A', 1], ['E8E8EE', 0.7], ['D63A2F', 0.5]],
    olhos: [['neutro', 4], ['simples', 3], ['pontinho', 2], ['felino', 1]],
    corOlhos: ['C0392B', 'B58A2A', '333333', '4E8F4F', 'C0392B', '7A5230'],
    sobrancelha: [['grossa', 6], ['reta', 3], ['curta', 1]],
    bocas: [['presas', 6], ['caninos', 2], ['linha', 1], ['aberta', 1]],
    fixos: [], opcionais: [],
    cabecasOk: ['nenhum', 'elmo', 'elmoViking', 'bandana', 'capuz'],
    corAcessorio: ['3A2A3A'], idades: [['jovem', 4], ['adulto', 5], ['idoso', 1.5]], rubor: 0.0,
    papeis: [['barbaro', 5], ['guarda', 3], ['campones', 2], ['mercador', 1], ['caçador', 1.5], ['ladino', 1], ['clerigo', 0.5]],
    expressoes: [['neutro', 5], ['raiva', 4], ['rindo', 0.7], ['feliz', 0.4]],
  },
  felino: {
    pele: [['F6D2BC', 3], ['EDB998', 3], ['C98E6B', 3], ['8D5A3E', 2], ['F3E6DC', 1.5], ['A5A9AE', 0.8]],
    altura: [['baixa', 2], ['media', 6], ['alta', 2]], largura: [['estreita', 6], ['media', 4]],
    seios: 0.5, cabelos: [['curto', 4], ['espetado', 2], ['chanel', 2], ['rabo', 2], ['longo', 1.5], ['cacheado', 1.5], ['chiquinhas', 1], ['coque', 0.5]],
    corCabelo: [['E89A3C', 4], ['2B1E1A', 3], ['E8E8EE', 2], ['5A3A22', 2], ['C9A15A', 2], ['8C8C94', 2], ['B5482A', 1]],
    olhos: [['felino', 6], ['amendoado', 2], ['redondo', 1.5], ['anime', 1]],
    corOlhos: ['B58A2A', '4E8F4F', '2BB5B0', '3F6FB5', 'B58A2A'],
    sobrancelha: [['fina', 3], ['reta', 2], ['curta', 2], ['arqueada', 1]],
    bocas: [['gato', 5], ['pequena', 2], ['caninos', 1.5], ['sorriso', 1.5]],
    fixos: ['orelhasFelinas', 'raboFelino'], opcionais: [],
    cabecasOk: ['nenhum', 'bandana'],
    corAcessorio: ['3A2A3A'], idades: [['jovem', 5], ['adulto', 4], ['idoso', 1]], rubor: 0.5,
    papeis: [['ladino', 4], ['mercador', 2.5], ['cacador', 2.5], ['campones', 1.5], ['guarda', 1], ['mago', 1], ['nobre', 0.8], ['clerigo', 0.6]],
    expressoes: [['neutro', 6], ['feliz', 2], ['surpreso', 0.7], ['raiva', 0.4]],
  },
  anao: {
    pele: [['EDB998', 4], ['C98E6B', 3], ['F6D2BC', 3], ['8D5A3E', 1.5], ['F3E6DC', 1], ['5A3A2A', 0.6]],
    altura: [['baixa', 10]], largura: [['larga', 7], ['media', 3]],
    seios: 0.3, cabelos: [['curto', 3], ['tranca', 3], ['longo', 2], ['espetado', 2], ['rabo', 1.5], ['careca', 1.5], ['cacheado', 1.5], ['coque', 0.5]],
    corCabelo: [['B5482A', 4], ['5A3A22', 4], ['2B1E1A', 3], ['C9A15A', 2], ['D63A2F', 1], ['E8E8EE', 0.8]],
    olhos: [['simples', 4], ['neutro', 3], ['pontinho', 2], ['redondo', 1]],
    corOlhos: ['7A5230', '3F6FB5', '4E8F4F', '333333', '7A5230'],
    sobrancelha: [['grossa', 7], ['reta', 2]],
    bocas: [['pequena', 3], ['linha', 3], ['sorriso', 2], ['aberta', 1]],
    fixos: [], opcionais: [],   // a barba é decidida pelo gênero (ver gerar)
    cabecasOk: ['nenhum', 'elmo', 'elmoViking', 'bandana', 'capuz', 'chapeuCacador'],
    corAcessorio: ['3A2A3A'], idades: [['jovem', 3], ['adulto', 5], ['idoso', 2.5]], rubor: 0.7,
    papeis: [['guarda', 4], ['mercador', 3], ['campones', 3], ['barbaro', 1.5], ['clerigo', 1], ['cacador', 1], ['nobre', 0.8], ['mago', 0.5]],
    expressoes: [['neutro', 6], ['feliz', 2], ['raiva', 1], ['rindo', 1]],
  },
  demonio: {
    pele: [['C85A54', 4], ['B5463F', 2.5], ['8B3A3A', 2], ['7A2E4A', 1], ['5A3A2A', 1], ['A5A9AE', 0.8], ['B9A6D6', 0.6]],
    altura: [['media', 5], ['alta', 5]], largura: [['media', 5], ['estreita', 2.5], ['larga', 2.5]],
    seios: 0.5, cabelos: [['longo', 3], ['curto', 2], ['espetado', 2.5], ['moicano', 1], ['tranca', 1.5], ['chanel', 1.5], ['rabo', 1.5], ['careca', 1]],
    corCabelo: [['2B1E1A', 4], ['E8E8EE', 2.5], ['D63A2F', 2], ['8E44AD', 1.5], ['3B3B4A', 2], ['EEE0B8', 0.7]],
    olhos: [['felino', 5], ['amendoado', 2], ['neutro', 2], ['sereno', 1]],
    corOlhos: ['C9A227', 'C0392B', '8E44AD', '2BB5B0', 'C9A227'],
    sobrancelha: [['reta', 3], ['arqueada', 3], ['grossa', 2], ['fina', 1]],
    bocas: [['caninos', 4], ['presas', 2], ['sorriso', 2], ['linha', 1.5]],
    fixos: [], opcionais: [['raboDragao', 0.7], ['asasMorcego', 0.45]],   // os chifres são sorteados abaixo
    cabecasOk: ['nenhum', 'bandana'],
    corAcessorio: ['2B1E2A', '5A3A2A', 'E8E2D0', '7A1A1F', '3B3B4A'], idades: [['jovem', 3], ['adulto', 5], ['idoso', 1.5]], rubor: 0.05,
    papeis: [['nobre', 3], ['ladino', 2.5], ['mago', 2.5], ['guarda', 1.5], ['mercador', 2], ['barbaro', 1.5], ['clerigo', 0.5]],
    expressoes: [['neutro', 6], ['raiva', 2], ['rindo', 1.5], ['feliz', 0.5]],
  },
};

/** Nomes de raça aceitos (com ou sem acento). */
const RACE_ALIASES = { anao: 'anao', 'anão': 'anao', demonio: 'demonio', 'demônio': 'demonio' };
function raceKey(raca) {
  const k = stripAccents(raca);
  return RACE_ALIASES[k] || k;
}

// ======================================================================================
// Papéis: escolhem o conjunto de roupa, as cores e os complementos
// ======================================================================================
/**
 * @typedef {object} RoleTable
 * @property {Array} conjuntos [conjunto, peso]; 'vestido' só vale para corpos com seios
 * @property {string[][]} cores pares [P, Q] para o conjunto
 * @property {Array} cabecas [chapéu, peso]
 * @property {Array} acessorios [acessório, chance]
 * @property {string[]} [cabelos] estilos preferidos (se vazio, o da raça)
 * @property {string} [luvas]
 */
/** @type {Record<string, RoleTable>} */
const ROLES = {
  guarda: {
    conjuntos: [['cavaleiro', 1]],
    cores: [['B9C1CA', '2F4F8F'], ['B9C1CA', 'A8282C'], ['8C9096', '1F6F6A'], ['7D8691', 'C9A227'], ['B9C1CA', '3F6F3A']],
    cabecas: [['elmo', 6], ['nenhum', 4]], acessorios: [['capa', 0.2]], cabelos: ['curto', 'careca', 'espetado', 'rabo', 'chanel'],
  },
  campones: {
    conjuntos: [['campones', 5], ['vestido', 2]],
    cores: [['6B8E23', '6B4423'], ['8A6A4A', '4A3B33'], ['B08A5A', '6B4423'], ['7A8F5A', '5A3A22'], ['A8805A', '4A3B33'], ['9A6B4A', '3A2E28'], ['8C8C6A', '6B4423']],
    cabecas: [['nenhum', 7], ['bandana', 3]], acessorios: [],
  },
  mago: {
    conjuntos: [['mago', 1]],
    cores: [['5B3A8E', 'C9A227'], ['2F4F8F', 'E8E2D0'], ['7A1A1F', 'C9A227'], ['1F6F6A', 'C9A227'], ['2B2B33', '7A3E8E'], ['3B3B6A', 'B9C1CA']],
    cabecas: [['chapeuMago', 7], ['capuz', 1.5], ['nenhum', 1.5]], acessorios: [['barba', 0.35]],
  },
  mercador: {
    conjuntos: [['aventureira', 3], ['campones', 1.5], ['nobre', 0.6], ['vestido', 1.5]],
    cores: [['C9A227', '6B4423'], ['1F6F6A', 'C9A227'], ['A8282C', 'E8E2D0'], ['7A3E8E', 'C9A227'], ['2F4F8F', 'C9A227'], ['B8641F', '4A3B33']],
    cabecas: [['nenhum', 5], ['bandana', 3], ['chapeuCacador', 2]], acessorios: [],
  },
  nobre: {
    conjuntos: [['nobre', 3], ['vestido', 2.5]],
    cores: [['7A1A1F', 'C9A227'], ['2F4F8F', 'C9A227'], ['5B3A8E', 'E8E2D0'], ['1F6F6A', 'C9A227'], ['2B2B33', 'C9A227'], ['C0507A', 'EFE9DC']],
    cabecas: [['nenhum', 8], ['coroa', 2]], acessorios: [],
  },
  ladino: {
    conjuntos: [['ladino', 1]],
    cores: [['2B2B33', 'A8282C'], ['3B3B4A', '2F4F8F'], ['4A3B33', 'C9A227'], ['1E1E24', '1F6F6A'], ['3A2E28', '7A3E8E']],
    cabecas: [['capuz', 4.5], ['bandana', 1.5], ['nenhum', 4]], acessorios: [['capa', 0.35]],
  },
  clerigo: {
    conjuntos: [['clerigo', 1]],
    cores: [['EFE9DC', 'C9A227'], ['EFE9DC', '2F4F8F'], ['E8E2D0', 'A8282C'], ['B9C1CA', 'C9A227'], ['EFE9DC', '3F6F3A']],
    cabecas: [['nenhum', 8.5], ['capuz', 1.5]], acessorios: [],
  },
  cacador: {
    conjuntos: [['cacador', 1]],
    cores: [['3F6F3A', '6B4A2E'], ['5A6B3A', '4A3B33'], ['6B4A2E', '3F6F3A'], ['4A5A3A', '8B5A2B'], ['5E5A3A', '7A3E2E']],
    cabecas: [['chapeuCacador', 5], ['capuz', 2], ['nenhum', 3]], acessorios: [],
  },
  barbaro: {
    conjuntos: [['barbaro', 1]],
    cores: [['6B4423', '8A6A4A'], ['5A3A22', 'A5A9AE'], ['8A6A4A', '4A3B33'], ['4A3B33', 'C85A54'], ['7A5A3A', '3A2E28']],
    cabecas: [['nenhum', 7], ['elmoViking', 3]], acessorios: [],
  },
};
export const NPC_ROLES = Object.keys(ROLES);
export const NPC_RACES = Object.keys(RACE_TABLES);

function roleKey(papel) {
  const k = stripAccents(papel);
  return k === 'camponesa' ? 'campones' : k;
}

// ======================================================================================
// Geração
// ======================================================================================
const NPC_NAMES = {
  humano: [['Al', 'Be', 'Ca', 'Da', 'El', 'Fi', 'Ga', 'Ha', 'Jo', 'Ly', 'Ma', 'Ni', 'Ro', 'Sa', 'Te', 'Vi'], ['ra', 'len', 'mir', 'do', 'ric', 'na', 'ton', 'ria', 'bert', 'sa', 'dre', 'lia'], ['n', 'a', 'o', 'is', 'e', 'th', 'y']],
  elfo: [['Ae', 'Eli', 'Fae', 'Gal', 'Ily', 'Lor', 'Nae', 'Sil', 'Thra', 'Vael'], ['ri', 'ndor', 'la', 'ven', 'thi', 'seth', 'nor'], ['el', 'iel', 'wen', 'ar', 'ion', 'ae']],
  fada: [['Bri', 'Cli', 'Fli', 'Lu', 'Mi', 'Pip', 'Tin', 'Wi', 'Zi'], ['ni', 'bel', 'ki', 'ra', 'ddy', 'lly'], ['a', 'y', 'ie', 'ette', 'i']],
  orc: [['Gru', 'Mog', 'Ur', 'Zug', 'Bol', 'Thok', 'Dro', 'Krag'], ['k', 'gash', 'zog', 'mak', 'th'], ['', 'a', 'ul', 'uk', 'ar']],
  felino: [['Mi', 'Ra', 'Su', 'Ta', 'Ki', 'Nya', 'Za', 'Mau'], ['sha', 'ri', 'ni', 'ka', 'mi', 'zu'], ['', 'a', 'ra', 'ni', 'li']],
  anao: [['Bor', 'Dur', 'Gim', 'Thor', 'Bal', 'Dwa', 'Kaz', 'Nor'], ['in', 'gar', 'dak', 'ri', 'li', 'bur'], ['', 'a', 'in', 'ak', 'li', 'dra']],
  demonio: [['Az', 'Bal', 'Mal', 'Vor', 'Zar', 'Lil', 'Mor', 'Xal'], ['ra', 'za', 'gor', 'thi', 'ka', 'mon'], ['', 'th', 'ax', 'ia', 'eth', 'ok']],
};
function generateName(s, raca) {
  const [a, b, c] = NPC_NAMES[raca] || NPC_NAMES.humano;
  return s.pick(a) + s.pick(b) + s.pick(c);
}

/** Aplica uma preferência sem deixar a lista vazia. */
const prefer = (list, ok) => { const f = list.filter(([v]) => ok.includes(v)); return f.length ? f : list; };

/**
 * Gera uma configuração de NPC coerente com a raça (e o papel). Mesma raça + semente + opções → mesma configuração.
 * @param {string} [raca] 'humano' | 'elfo' | 'fada' | 'orc' | 'felino' | 'anao' | 'demonio' (se omitida, é sorteada)
 * @param {number | string} [seed] semente do sorteio (se omitida, aleatória)
 * @param {{ papel?: string, idade?: 'jovem' | 'adulto' | 'idoso', genero?: 'feminino' | 'masculino', expressao?: string }} [options]
 *   papel: 'guarda' | 'campones' | 'mago' | 'mercador' | 'nobre' | 'ladino' | 'clerigo' | 'cacador' | 'barbaro' (com ou sem acento);
 *   idade e genero forçam o valor (genero 'feminino' = corpo com seios); expressao força a expressão inicial.
 * @returns {Record<string, any>} configuração completa, aceita por criarPersonagem()
 */
export function randomNpc(raca, seed = Math.floor(Math.random() * 4294967296), options = {}) {
  const s = seededPicker(`${seed}`);
  const k = raca ? raceKey(raca) : s.pick(NPC_RACES);
  const T = RACE_TABLES[k];
  if (!T) throw new Error(`npcAleatorio: raça desconhecida "${raca}" (use ${NPC_RACES.join(', ')})`);

  // papel (sempre sorteia, para a sequência não depender de ter sido informado)
  const drawnRole = s.weighted(T.papeis.map(([p, w]) => [roleKey(p), w]));
  let papel = drawnRole;
  if (options.papel) {
    papel = roleKey(options.papel);
    if (!ROLES[papel]) throw new Error(`npcAleatorio: papel desconhecido "${options.papel}" (use ${NPC_ROLES.join(', ')})`);
  }
  const P = ROLES[papel];

  // corpo
  const female = options.genero ? options.genero === 'feminino' : s.chance(T.seios);
  const idade = options.idade || s.weighted(T.idades);
  const old = idade === 'idoso', young = idade === 'jovem';
  const altura = s.weighted(T.altura), largura = s.weighted(T.largura);
  const pele = s.weighted(T.pele);

  // cabelo: o papel pode preferir estilos curtos (elmo, guarda); mulheres ganham estilos mais compridos
  let cabelos = T.cabelos;
  if (P.cabelos) cabelos = prefer(cabelos, P.cabelos);
  if (female) cabelos = cabelos.filter(([c]) => c !== 'moicano' || T === RACE_TABLES.orc).map(([c, w]) => [c, ['longo', 'tranca', 'rabo', 'coque', 'chiquinhas', 'chanel'].includes(c) ? w * 1.6 : c === 'careca' ? w * 0.2 : w]);
  else cabelos = cabelos.map(([c, w]) => [c, ['chiquinhas', 'coque'].includes(c) ? w * 0.2 : w]);
  let cabelo = s.weighted(cabelos);
  let corCabelo = s.weighted(T.corCabelo);
  if (old) {   // cabelos brancos, às vezes só grisalhos; idosos ficam carecas mais vezes
    corCabelo = s.pick(GRAY_HAIR);
    if (s.chance(0.3) && T.cabelos.some(([c]) => c === 'careca' || c === 'curto')) cabelo = s.chance(0.5) ? 'careca' : 'curto';
  } else if (!young && s.chance(0.1)) corCabelo = s.pick(GRAY_HAIR);   // fios prateados precoces

  // chapéu (respeita a anatomia: chifres e orelhas de gato não cabem sob chapéus)
  let cabeca = s.weighted(P.cabecas);
  if (!T.cabecasOk.includes(cabeca)) cabeca = T.cabecasOk.includes('bandana') && cabeca !== 'nenhum' && s.chance(0.4) ? 'bandana' : 'nenhum';

  // conjunto e cores
  const outfitId = s.weighted(P.conjuntos.filter(([c]) => c !== 'vestido' || female));
  const [cP, cQ] = s.pick(P.cores);
  const roupa = conjunto(outfitId, cP, cQ);
  const acc = new Set(T.fixos);
  if (roupa._cape) acc.add('capa');
  if (roupa._quiver) acc.add('aljava');
  delete roupa._cape; delete roupa._quiver;
  for (const [a, p] of T.opcionais) if (s.chance(p)) acc.add(a);
  for (const [a, p] of P.acessorios) if (s.chance(p)) acc.add(a);
  if (k === 'demonio') acc.add(s.chance(0.3) ? 'chifresCarneiro' : 'chifres');

  // barba: anões homens quase sempre; humanos/demônios/orcs às vezes (mais em idosos); nunca em mulheres, fadas e felinos
  const beardOk = !female && k !== 'fada' && k !== 'felino';
  const beardChance = k === 'anao' ? 0.9 : k === 'elfo' ? 0 : k === 'orc' ? (old ? 0.4 : 0.05) : old ? 0.4 : young ? 0.1 : 0.22;
  if (beardOk && s.chance(beardChance)) acc.add('barba');
  if (!beardOk) acc.delete('barba');

  // rosto
  const smiles = ['sorriso', 'pequena', 'aberta'];
  let boca = s.weighted(T.bocas);
  let sobrancelha = s.weighted(T.sobrancelha);
  let expressao = s.weighted(T.expressoes);
  if (old) { if (['aberta', 'sorriso'].includes(boca) && s.chance(0.5)) boca = s.pick(['linha', 'pequena']); if (T.sobrancelha.some(([c]) => c === 'grossa') && s.chance(0.5)) sobrancelha = 'grossa'; }
  if (young && smiles.includes(boca) && s.chance(0.3)) expressao = 'feliz';
  if (options.expressao) expressao = options.expressao;
  const olhos = s.weighted(T.olhos), corOlhos = s.pick(T.corOlhos);
  const rubor = !old && s.chance(T.rubor);
  const corAcessorio = s.pick(T.corAcessorio);
  const busto = s.pick(OPTIONS.bustos)[0];

  // alturas: papéis de guarda tendem a ser mais altos; mercador/mago idosos mais baixos (sutil)
  let alt = altura;
  if (papel === 'guarda' && alt === 'baixa' && k !== 'anao' && k !== 'fada' && s.chance(0.6)) alt = 'media';

  return {
    ...DEFAULT_CONFIG,
    nome: generateName(s, k), raca: k, papel, idade,
    altura: alt, largura, seios: female, busto, pele,
    cabelo, corCabelo, expressao, olhos, corOlhos, sobrancelha, boca, rubor, corAcessorio,
    ...roupa,
    cabeca, corCabeca1: roupa.corCabeca1, corCabeca2: roupa.corCabeca2,
    acessorios: [...acc],
  };
}

/**
 * Gera uma multidão variada (mesma semente → mesma multidão).
 * @param {number} n quantidade
 * @param {number | string} [seed]
 * @param {{ racas?: string[], papeis?: string[], raceWeights?: Record<string, number> }} [options]
 *   racas: raças permitidas (padrão: todas; humanos entram com peso maior); papeis: papéis permitidos (padrão: o mais comum de cada raça).
 * @returns {Record<string, any>[]} lista de configurações
 */
export function crowd(n, seed = Math.floor(Math.random() * 4294967296), { racas, papeis, raceWeights } = {}) {
  const s = seededPicker(`multidao:${seed}`);
  const list = (racas && racas.length ? racas : NPC_RACES).map(raceKey);
  for (const r of list) if (!RACE_TABLES[r]) throw new Error(`multidao: raça desconhecida "${r}"`);
  const weights = list.map((r) => [r, raceWeights?.[r] ?? (r === 'humano' ? 3 : 1)]);
  const out = [];
  for (let i = 0; i < n; i++) {
    const raca = s.weighted(weights);
    const sub = Math.floor(s.r() * 4294967296);
    out.push(randomNpc(raca, sub, { papel: papeis && papeis.length ? s.pick(papeis) : undefined }));
  }
  return out;
}
