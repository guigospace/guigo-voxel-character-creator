// roupas.js — definições das partes de roupa e resolução dos tokens de cor.
import { cor, misturar, escurecer } from 'guigo-voxel-engine';

// ======================================================================================
// ROUPAS EM PARTES — parte de cima, parte de baixo, sapatos, luvas (a cabeça fica em CABECAS)
// Tokens de cor: S1/S2 = parte de cima, I1/I2 = parte de baixo, Z = sapatos, L = luvas,
// C = couro, M = metal, O = ouro, 'pele', ou um hexadecimal.
// ======================================================================================
export const BASE = { C: '8B5A2B', Cd: '5A3618', M: 'B9C1CA', Md: '7D8691', O: 'E8B931', escuro: '3A2E28', branco: 'EFE9DC', pelo: '8A6A4A',
  preto: '1E1E22', cinzaClaro: 'B4B4BA', costura: 'D8D8DE' };
export const SUPERIORES = {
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
  // vestido de maid gótico: blusa clara no peito, cinta preta com cruz, laço com sino, punhos largos costurados
  gotico:     { camisa: 'S1', blusa: 'S2', cinta: 'preto', cruz: 'costura', laco: 'preto', sino: 'cinzaClaro', golaAlta: 'S1',
                costuras: 'costura', mangas: 'longa', manga: 'S1', bufante: true, punho: 'S1', punhoGrande: true },
};
export const INFERIORES = {
  calca:     { calca: 'I1', cinto: 'C', fivela: 'O' },
  bermuda:   { calca: 'I1', calcaAte: 0.5, cinto: 'C', fivela: 'O' },
  saiaCurta: { calca: 'I2', saia: ['I1', 0.3], cinto: 'C', fivela: 'O' },
  saiaLonga: { calca: 'pele', saia: ['I1', 0.92, 'I2'], cinto: 'I2' },
  tanga:     { calca: 'pele', saia: ['I1', 0.35], cinto: 'C', fivela: 'O', fivelaGrande: true },
  armadura:  { calca: 'I1', saia: ['I2', 0.25], cinto: 'C', fivela: 'O' },
  // saia rodada com babados e avental; meias 7/8 costuradas (I2) e canelas claras
  babados:   { calca: 'I2', meiaAte: 0.5, canela: 'cinzaClaro', canelaAte: 0.3, costuraPerna: 'costura',
               saia: ['I1', 0.42, 'I1-'], saiaRodada: true, avental: 'I1-' },
};
export const SAPATOS = {
  botas: { botas: ['Z', 9] }, botasAltas: { botas: ['Z', 12] }, sapatos: { botas: ['Z', 3] },
  botasMetal: { botas: ['Z', 8, 'metal'] }, botasPelo: { botas: ['Z', 8, 'pelo'] }, descalco: { descalco: true },
  salto: { botas: ['Z', 2], salto: true },
};
export const LUVAS = {
  nenhuma: {}, couro: { luvas: 'L', punhoLuva: true }, metal: { luvas: 'L', punhoLuva: true, luvaGrande: true },
  bracadeiras: { bracadeira: 'L' }, longas: { luvas: 'L', luvaLonga: true },
};
export function resolver(nome, cfg) {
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
