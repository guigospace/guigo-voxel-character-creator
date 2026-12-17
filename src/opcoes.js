// opcoes.js — opções do criador, paletas, conjuntos de roupa, raças, padrão, normalizar() e medidas do corpo.
// A configuração do personagem é um objeto simples (salve como JSON); normalizar() abre configs antigas.

import { PADRAO_ARMAS, normalizarArmas } from './armas/registro.js';

// ======================================================================================
// OPÇÕES
// ======================================================================================
export const OPCOES = {
  cabelos: [['careca', 'Careca'], ['curto', 'Curto'], ['espetado', 'Espetado'], ['chanel', 'Chanel'], ['longo', 'Longo liso'],
    ['rabo', 'Rabo de cavalo'], ['chiquinhas', 'Maria-chiquinha'], ['coque', 'Coque'], ['moicano', 'Moicano'],
    ['cacheado', 'Cacheado volumoso'], ['tranca', 'Trança longa'], ['volumoso', 'Longo armado']],
  expressoes: [['neutro', 'Neutro'], ['feliz', 'Feliz'], ['triste', 'Triste'], ['raiva', 'Com raiva'], ['rindo', 'Rindo'], ['surpreso', 'Surpreso'],
    ['babando', 'Babando'], ['malicia', 'Maliciosa'], ['tedio', 'Entediada'], ['loucura', 'Descontrolada']],
  olhos: [['neutro', 'Neutro'], ['simples', 'Simples'], ['amendoado', 'Amendoado'], ['pontinho', 'Pontinho'],
    ['anime', 'Anime'], ['redondo', 'Redondo'], ['felino', 'Felino'], ['feliz', 'Fechados'], ['sereno', 'Sereno'],
    ['cruz', 'Cruz'], ['arregalado', 'Arregalado']],
  sobrancelhas: [['fina', 'Fina'], ['reta', 'Reta'], ['grossa', 'Grossa'], ['arqueada', 'Arqueada'], ['curta', 'Curta'], ['nenhuma', 'Nenhuma']],
  bocas: [['pequena', 'Pequena'], ['sorriso', 'Sorriso'], ['aberta', 'Aberta'], ['presas', 'Presas'], ['caninos', 'Caninos'],
    ['linha', 'Linha'], ['triste', 'Triste'], ['lingua', 'Língua'], ['dentes', 'Dentes'], ['gato', 'Gato :3']],
  superiores: [['tunica', 'Túnica com colete'], ['camisa', 'Camisa'], ['regata', 'Regata'], ['armadura', 'Armadura'], ['robe', 'Robe'],
    ['gibao', 'Gibão'], ['espartilho', 'Espartilho'], ['peles', 'Peles'], ['tabardo', 'Tabardo'], ['nobre', 'Nobre'], ['manto', 'Manto'], ['gotico', 'Gótico (maid)']],
  inferiores: [['calca', 'Calça'], ['bermuda', 'Bermuda'], ['saiaCurta', 'Saia curta'], ['saiaLonga', 'Saia longa'], ['tanga', 'Tanga'], ['armadura', 'Armadura'], ['babados', 'Saia com babados']],
  sapatos: [['botas', 'Botas'], ['botasAltas', 'Botas altas'], ['sapatos', 'Sapatos'], ['botasMetal', 'Botas de metal'], ['botasPelo', 'Botas de pelo'], ['descalco', 'Descalço'], ['salto', 'Salto']],
  luvas: [['nenhuma', 'Nenhuma'], ['couro', 'Luvas'], ['metal', 'Manoplas'], ['bracadeiras', 'Braçadeiras'], ['longas', 'Luvas longas']],
  cabecas: [['nenhum', 'Nenhum'], ['chapeuMago', 'Chapéu de mago'], ['chapeuCacador', 'Chapéu de caçador'], ['capuz', 'Capuz'],
    ['elmo', 'Elmo'], ['elmoViking', 'Elmo viking'], ['coroa', 'Coroa'], ['bandana', 'Bandana']],
  conjuntos: [['aventureira', 'Aventureira'], ['campones', 'Camponês'], ['cavaleiro', 'Cavaleiro'], ['mago', 'Mago'],
    ['ladino', 'Ladino'], ['vestido', 'Vestido'], ['barbaro', 'Bárbaro'], ['clerigo', 'Clérigo'], ['nobre', 'Nobre'], ['cacador', 'Caçador'], ['gotica', 'Gótica']],
  alturas: [['baixa', 'Baixa'], ['media', 'Média'], ['alta', 'Alta']],
  larguras: [['estreita', 'Estreita'], ['media', 'Média'], ['larga', 'Larga']],
  bustos: [['pequeno', 'Pequeno'], ['medio', 'Médio'], ['grande', 'Grande']],
  acessorios: [['orelhasElficas', 'Orelhas élficas'], ['orelhasFelinas', 'Orelhas felinas'], ['chifres', 'Chifres'],
    ['chifresCarneiro', 'Chifres de carneiro'], ['asasFada', 'Asas de fada'], ['asasMorcego', 'Asas de morcego'],
    ['raboFelino', 'Rabo felino'], ['raboRaposa', 'Rabo de raposa'], ['raboDragao', 'Rabo de dragão'], ['barba', 'Barba'],
    ['capa', 'Capa'], ['aljava', 'Aljava'], ['chifresCurvos', 'Chifres curvos'], ['raboDemonio', 'Rabo demoníaco']],
};
/** @type {any} */ (OPCOES).roupas = OPCOES.conjuntos;   // nome antigo (fica fora dos tipos)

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
  gotica:     { P: '47474E', Q: 'B9B9C0', superior: ['gotico', 'P', 'Q'], inferior: ['babados', '3E3E45', '56565E'], sapatos: ['salto', '222226'], luvas: ['couro', 'ECECEF'], cabeca: ['nenhum'] },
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
  // detalhes de rosto (desligados por padrão)
  sardas: false, cicatriz: 'nenhuma', pinturaFacial: 'nenhuma', corPintura: 'B53A2E',
  // armas (sem armas por padrão; ver armas/registro.js)
  ...PADRAO_ARMAS,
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
  // armas: completa os campos e troca arma personalizada não registrada pela básica do mesmo arquétipo
  return normalizarArmas(c);
}

export const IDX = (lista, v) => Math.max(0, lista.findIndex(o => o[0] === v));

// ======================================================================================
// MEDIDAS DO CORPO (em voxels de 2,5 cm)
// ======================================================================================
export function medidas(cfg) {
  const A = IDX(OPCOES.alturas, cfg.altura), L = IDX(OPCOES.larguras, cfg.largura);
  return {
    perna: [17, 23, 26][A], tronco: [13, 16, 19][A], braco: [14, 17, 19][A],
    tw: [8, 10, 12][L], td: [5, 6, 7][L], pw: [3, 4, 5][L], pd: [3, 4, 5][L], bw: [3, 3, 4][L], bd: [3, 4, 4][L],
  };
}

// opções novas que ficam fora dos sorteios (aleatorioConfig, NPCs): sementes já usadas continuam dando o mesmo personagem
export const FORA_DO_SORTEIO = new Set(['volumoso', 'cruz', 'arregalado', 'gotica']);

// Personagens prontos (configs completas, como um JSON salvo)
export const PERSONAGENS = {
  femmeSoule: { nome: 'Femme Soule', config: {
    ...PADRAO, nome: 'Femme Soule', altura: 'media', largura: 'estreita', seios: true, busto: 'grande', pele: 'FBE9E6',
    cabelo: 'volumoso', corCabelo: 'F8D3DD', corCabelo2: 'E47A9C', corMecha: 'C9C9D2',
    expressao: 'feliz', olhos: 'cruz', corOlhos: '2A2A30', corOlhos2: 'E2344F', sobrancelha: 'fina', boca: 'sorriso', rubor: true,
    corAcessorio: '34343A', corAcessorio2: 'A9A9B1',
    ...comConjunto('gotica', undefined, undefined, { acessorios: ['chifresCurvos', 'raboDemonio'] }),
  } },
};

// Personagem aleatório (útil para NPCs)
export function aleatorioConfig(semente = Math.random() * 1e9) {
  let s = Math.floor(semente) >>> 0 || 1;
  const r = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
  // sorteia só do catálogo clássico: as opções mais novas não mudam os NPCs das sementes já usadas
  const um = (l) => { l = l.filter((o) => !FORA_DO_SORTEIO.has(Array.isArray(o) ? o[0] : o)); return l[Math.floor(r() * l.length)]; };
  const racas = Object.values(RACAS);
  const base = um(racas).config;
  return { ...PADRAO, ...base, nome: 'NPC', seios: r() < 0.5, busto: um(OPCOES.bustos)[0],
    cabelo: um(OPCOES.cabelos)[0], corCabelo: um(PALETAS.cabelo), olhos: um(OPCOES.olhos)[0], corOlhos: um(PALETAS.olhos),
    boca: base.boca || um(['pequena', 'sorriso', 'linha', 'aberta']), sobrancelha: um(OPCOES.sobrancelhas)[0], expressao: 'neutro',
    ...comConjunto(um(OPCOES.conjuntos)[0], um(PALETAS.roupa), um(PALETAS.roupa), { acessorios: (base.acessorios || []).filter(a => a !== 'capa' && a !== 'aljava') }) };
}
