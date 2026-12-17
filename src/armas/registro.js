// armas/registro.js — registro de armas (básicas e personalizadas), validação, criação da malha
// e encaixe nas mãos de um personagem já criado.
//
//   import { registrarArma, criarArma, equiparArmas } from './armas/index.js';
//   registrarArma({ id: 'minhaEspada', arquetipo: 'espada1M', nome: 'Minha espada',
//                   construir: ({ cor1, cor2 }) => ({ voxels }) });
//   const p = equiparArmas(criarPersonagem(cfg), { ...cfg, armaD: 'minhaEspada' });
//
// Na mão, a arma fica num osso próprio ('ArmaD' / 'ArmaE', filho do antebraço, no centro do punho).
// As animações de arma giram esse osso (o "pulso"); com a rotação zero, a arma segue o encaixe do
// arquétipo. A malha da arma é filha desse osso e leva em userData:
//   { arma, arquetipo, lado, pontos: { nome: THREE.Vector3 (metros, local à malha) }, envelope }
// O arco tem ainda a corda ('CordaSup', 'CordaInf') e a flecha ('Flecha'), animadas pelos clipes.

import * as THREE from 'three';
import { Voxels, materials } from 'guigo-voxel-engine';
import { S } from '../comum.js';
import { ARQUETIPOS, encaixeDoLado } from './arquetipos.js';
import { criarClipes } from '../animacoes/base.js';

/** @typedef {import('./arquetipos.js').Arquetipo} Arquetipo */
/** @typedef {[number, number, number]} Vec3 */

/**
 * @typedef {object} OpcoesArma
 * @property {string} [cor1] metal / lâmina / madeira principal (hex sem #); vazio = cor padrão da arma
 * @property {string} [cor2] detalhe / empunhadura
 * @property {number} [semente] para variações determinísticas
 * @property {number} [assar] variação de cor gravada nos vértices (para exportar GLB)
 */

/**
 * @typedef {object} DefinicaoArma
 * @property {string} id ex.: 'espadaFlamejante'
 * @property {string} arquetipo ex.: 'espada2M' (define encaixe, mãos, envelope e animações)
 * @property {string} nome texto da interface
 * @property {(opcoes: { cor1: string, cor2: string, semente: number }) => { voxels: Voxels }} construir voxels no sistema de encaixe
 * @property {[string, string]} [cores] cores padrão [cor1, cor2]
 * @property {Record<string, Vec3>} [pontos] sobrescreve/acrescenta pontos do arquétipo (voxels)
 * @property {(malha: THREE.Mesh) => void} [aoCriar] ex.: userData para efeitos do jogo
 */

const ARMAS = new Map();
const CORES_PADRAO = ['B9C1CA', '6B4423'];

// ---------------------------------------------------------------------------------------
// validação e registro
// ---------------------------------------------------------------------------------------
const dentroCaixa = (p, min, max) => p[0] >= min[0] && p[1] >= min[1] && p[2] >= min[2] && p[0] <= max[0] && p[1] <= max[1] && p[2] <= max[2];

/**
 * Pontos da arma (padrão do arquétipo + os da definição), em voxels.
 * @param {DefinicaoArma} def
 * @returns {Record<string, Vec3>}
 */
export function pontosDaArma(def) {
  const a = ARQUETIPOS[def.arquetipo];
  return { ...(a ? a.pontos : {}), ...(def.pontos || {}) };
}

/**
 * Confere se uma definição segue o arquétipo. Devolve a lista de erros (vazia = válida).
 * Erros: arquétipo inexistente, construir ausente ou sem voxels, voxels fora do envelope,
 * nenhum voxel na pegada (e na pegada secundária das armas de duas mãos), pontos fora do envelope.
 * @param {DefinicaoArma} def
 * @returns {string[]}
 */
export function validarArma(def) {
  const erros = [];
  if (!def || typeof def !== 'object') return ['definição ausente'];
  if (!def.id || typeof def.id !== 'string') erros.push('id ausente');
  if (!def.nome) erros.push('nome ausente');
  const a = ARQUETIPOS[def.arquetipo];
  if (!a) { erros.push(`arquétipo inexistente: "${def.arquetipo}" (use ${Object.keys(ARQUETIPOS).join(', ')})`); return erros; }
  if (typeof def.construir !== 'function') { erros.push('construir ausente'); return erros; }
  let voxels;
  try { voxels = def.construir({ cor1: (def.cores || CORES_PADRAO)[0], cor2: (def.cores || CORES_PADRAO)[1], semente: 1 })?.voxels; }
  catch (e) { erros.push('construir falhou: ' + e.message); return erros; }
  if (!voxels || !voxels.cells || !voxels.cells.size) { erros.push('construir não devolveu voxels'); return erros; }
  const { min, max } = a.envelope;
  let fora = 0, exemplo = null, naPegada = false, naSecundaria = false;
  const sec = a.maos === 'duas' && a.pegadaSecundaria;
  for (const { x, y, z } of voxels.cells.values()) {
    if (x < min[0] || y < min[1] || z < min[2] || x + 1 > max[0] || y + 1 > max[1] || z + 1 > max[2]) { fora++; exemplo = exemplo || [x, y, z]; }
    if (x >= a.pegada.min[0] && x < a.pegada.max[0] && y >= a.pegada.min[1] && y < a.pegada.max[1] && z >= a.pegada.min[2] && z < a.pegada.max[2]) naPegada = true;
    if (sec && Math.abs(x + 0.5 - sec[0]) <= 1 && Math.abs(y + 0.5 - sec[1]) <= 2 && Math.abs(z + 0.5 - sec[2]) <= 1) naSecundaria = true;
  }
  if (fora) erros.push(`${fora} voxel(s) fora do envelope de ${a.id} (min ${min.join(',')} / max ${max.join(',')}), ex.: ${exemplo.join(',')}`);
  if (!naPegada) erros.push(`nenhum voxel na pegada (x ${a.pegada.min[0]}..${a.pegada.max[0]}, y ${a.pegada.min[1]}..${a.pegada.max[1]}, z ${a.pegada.min[2]}..${a.pegada.max[2]})`);
  if (sec && !naSecundaria) erros.push(`nenhum voxel na pegada secundária (${sec.join(',')})`);
  for (const [nome, p] of Object.entries(pontosDaArma(def))) {
    if (!Array.isArray(p) || p.length !== 3 || p.some((v) => !Number.isFinite(v))) erros.push(`ponto "${nome}" inválido`);
    else if (!dentroCaixa(p, min, max)) erros.push(`ponto "${nome}" (${p.join(',')}) fora do envelope`);
  }
  return erros;
}

/**
 * Valida e registra uma arma; ela passa a aparecer em listarArmas() (e nas opções do criador).
 * Uma arma com o mesmo id substitui a anterior. Lança um erro com a lista de problemas se for inválida.
 * @param {DefinicaoArma} def
 * @returns {DefinicaoArma}
 */
export function registrarArma(def) {
  const erros = validarArma(def);
  if (erros.length) throw new Error(`arma "${def && def.id}" inválida:\n - ` + erros.join('\n - '));
  ARMAS.set(def.id, def);
  return def;
}

/**
 * Armas registradas (todas ou de um arquétipo), na ordem de registro.
 * @param {string} [idArquetipo]
 * @returns {Array<{ id: string, nome: string, arquetipo: string, maos: string }>}
 */
export function listarArmas(idArquetipo) {
  return [...ARMAS.values()].filter((d) => !idArquetipo || d.arquetipo === idArquetipo)
    .map((d) => ({ id: d.id, nome: d.nome, arquetipo: d.arquetipo, maos: ARQUETIPOS[d.arquetipo].maos }));
}

/**
 * Definição registrada (ou undefined).
 * @param {string} id
 * @returns {DefinicaoArma | undefined}
 */
export function definicaoArma(id) { return ARMAS.get(id); }

// ---------------------------------------------------------------------------------------
// malha da arma
// ---------------------------------------------------------------------------------------
function malhaVoxels(v, assar) {
  const g = v.geometry({ size: S, origin: 'none', bakeNoise: assar || 0 });
  const me = new THREE.Mesh(g, materials(S, assar ? 0 : 0.04));
  me.castShadow = true; me.receiveShadow = true;
  return me;
}

// Corda do arco: duas metades, cada uma um osso na ponta do arco (girar + esticar em Y as leva até a
// mão que puxa). A flecha é outro osso, que anda ao longo de -Z (fica escondida fora do Aim/Attack).
function montarCordaEFlecha(malha, def, opcoes) {
  const a = ARQUETIPOS.arco, p = pontosDaArma(def);
  const sup = p.cordaSup || a.corda.cordaSup, inf = p.cordaInf || a.corda.cordaInf;
  const corCorda = 'E8E2D0';
  for (const [nome, ponta, sinal] of [['CordaSup', sup, -1], ['CordaInf', inf, 1]]) {
    const comp = Math.round(Math.abs(ponta[1]));
    const v = new Voxels();
    // a metade vai da ponta (origem) até o meio do arco (y = 0 do arco); 1 voxel de espessura
    for (let i = 0; i < comp; i++) v.set(0, sinal < 0 ? -1 - i : i, 0, corCorda);
    const g = new THREE.Group(); g.name = nome;
    g.position.set(ponta[0] * S, ponta[1] * S, ponta[2] * S);
    const me = malhaVoxels(v, opcoes.assar); me.position.set(-0.5 * S, 0, -0.5 * S);
    g.add(me); malha.add(g);
  }
  // flecha: deitada ao longo de +Z, com o entalhe na origem do osso
  const F = new Voxels(), haste = '8B5A2B', pena = 'C0392B', ponta = '9AA3AD';
  for (let z = 0; z < 22; z++) F.set(0, 0, z, z < 4 ? escurecerHex(haste) : haste);
  for (const [x, y] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) for (let z = 1; z < 4; z++) F.set(x, y, z, pena);
  F.box(-1, -1, 22, 2, 2, 23, ponta); F.set(0, 0, 23, ponta);
  const fl = new THREE.Group(); fl.name = 'Flecha'; fl.visible = false;
  fl.position.set(0, p.disparo[1] * S, sup[2] * S);
  const mf = malhaVoxels(F, opcoes.assar); mf.position.set(-0.5 * S, -0.5 * S, 0);
  fl.add(mf); malha.add(fl);
}
const escurecerHex = (h) => { const n = parseInt(h, 16); const f = (c) => Math.round(((n >> c) & 255) * 0.7); return ((f(16) << 16) | (f(8) << 8) | f(0)).toString(16).padStart(6, '0'); };

/**
 * Cria a malha de uma arma registrada, sozinha (para mostrar no chão, "pegar item", ou prender numa mão).
 * A malha está no sistema de encaixe (origem no centro da pegada, 1 voxel = 2,5 cm).
 * @param {string} id
 * @param {OpcoesArma} [opcoes]
 * @returns {{ malha: THREE.Mesh, pontos: Record<string, THREE.Vector3> }} pontos em metros, locais à malha
 */
export function criarArma(id, opcoes = {}) {
  const def = ARMAS.get(id);
  if (!def) throw new Error(`arma não registrada: "${id}"`);
  const a = ARQUETIPOS[def.arquetipo];
  const cores = def.cores || CORES_PADRAO;
  const cor1 = opcoes.cor1 || cores[0], cor2 = opcoes.cor2 || cores[1];
  const { voxels } = def.construir({ cor1, cor2, semente: opcoes.semente ?? 1 });
  const malha = malhaVoxels(voxels, opcoes.assar);
  malha.name = 'Arma_' + def.id;
  const pontos = {};
  for (const [n, p] of Object.entries(pontosDaArma(def))) pontos[n] = new THREE.Vector3(p[0] * S, p[1] * S, p[2] * S);
  malha.userData = {
    arma: def.id, arquetipo: a.id, pontos,
    envelope: { min: a.envelope.min.map((v) => v * S), max: a.envelope.max.map((v) => v * S) },
  };
  if (a.id === 'arco') montarCordaEFlecha(malha, def, opcoes);
  if (def.aoCriar) def.aoCriar(malha);
  return { malha, pontos };
}

// ---------------------------------------------------------------------------------------
// configuração
// ---------------------------------------------------------------------------------------
/** Campos de arma da configuração do personagem e seus valores padrão (sem armas). */
export const PADRAO_ARMAS = { armaD: '', armaE: '', arquetipoD: '', arquetipoE: '', corArmaD1: '', corArmaD2: '', corArmaE1: '', corArmaE2: '' };

/**
 * Completa os campos de arma de uma configuração e aplica o fallback: arma personalizada não
 * registrada → a arma básica do mesmo arquétipo (o arquétipo vai salvo em arquetipoD/E), com aviso.
 * O arquétipo salvo é atualizado a partir da arma registrada. Não altera a entrada.
 * @param {object} cfg configuração (pode ser antiga, sem campos de arma)
 * @param {string[]} [avisos] se dado, recebe os avisos (senão eles vão para console.warn)
 * @returns {object} cópia de cfg com armaD, armaE, arquetipoD, arquetipoE, corArmaD1/2, corArmaE1/2
 */
export function normalizarArmas(cfg = {}, avisos) {
  const c = { ...PADRAO_ARMAS, ...cfg };
  const avisar = (m) => (avisos ? avisos.push(m) : console.warn('[armas] ' + m));
  for (const L of ['D', 'E']) {
    const id = c['arma' + L];
    if (!id) { c['arma' + L] = ''; c['arquetipo' + L] = ''; continue; }
    const def = ARMAS.get(id);
    if (def) { c['arquetipo' + L] = def.arquetipo; continue; }
    const arq = c['arquetipo' + L];
    const basica = arq && ARMAS.get(arq) && ARMAS.get(arq).arquetipo === arq ? arq : [...ARMAS.values()].find((d) => d.arquetipo === arq)?.id;
    if (basica) { avisar(`arma "${id}" não registrada: usando a básica "${basica}" (${arq})`); c['arma' + L] = basica; }
    else { avisar(`arma "${id}" não registrada e arquétipo "${arq || '?'}" desconhecido: mão ${L === 'D' ? 'direita' : 'esquerda'} sem arma`); c['arma' + L] = ''; c['arquetipo' + L] = ''; }
  }
  return c;
}

/**
 * Decide o que vai em cada mão: { D: { def, arquetipo } | null, E: … }. Arma de duas mãos vai na
 * direita e a outra arma é ignorada; o arco vai na esquerda e também ocupa a direita (que puxa a corda). Uma arma posta na mão errada (ex.: escudo em
 * armaD) passa para a mão permitida se ela estiver livre; senão é ignorada, com aviso.
 * @param {object} cfg
 * @param {string[]} [avisos]
 * @returns {{ D: { def: DefinicaoArma, arquetipo: Arquetipo } | null, E: { def: DefinicaoArma, arquetipo: Arquetipo } | null }}
 */
export function armasDasMaos(cfg, avisos) {
  const c = normalizarArmas(cfg, avisos);
  const avisar = (m) => (avisos ? avisos.push(m) : console.warn('[armas] ' + m));
  const ladoDe = { D: 'direita', E: 'esquerda' };
  const out = { D: null, E: null };
  const pedidos = ['D', 'E'].map((L) => { const def = ARMAS.get(c['arma' + L]); return def ? { L, def, a: ARQUETIPOS[def.arquetipo] } : null; }).filter(Boolean);
  // arma de duas mãos (e o arco, cuja corda é puxada pela direita) ocupa as duas mãos
  const duas = pedidos.find((p) => p.a.maos === 'duas') || pedidos.find((p) => p.a.id === 'arco');
  if (duas) {
    const outra = pedidos.find((p) => p !== duas);
    if (outra) avisar(`${duas.def.id} ocupa as duas mãos: ${outra.def.id} ignorada`);
    if (duas.a.id === 'arco') out.E = { def: duas.def, arquetipo: duas.a }; else out.D = { def: duas.def, arquetipo: duas.a };
    return out;
  }
  for (const p of pedidos) {
    let L = p.L;
    if (!p.a.maosPermitidas.includes(ladoDe[L])) {
      const outro = L === 'D' ? 'E' : 'D';
      if (p.a.maosPermitidas.includes(ladoDe[outro]) && !pedidos.some((q) => q.L === outro)) { avisar(`${p.def.id} vai na mão ${ladoDe[outro]}`); L = outro; }
      else { avisar(`${p.def.id} não pode ir na mão ${ladoDe[L]}: ignorada`); continue; }
    }
    out[L] = { def: p.def, arquetipo: p.a };
  }
  return out;
}

// ---------------------------------------------------------------------------------------
// encaixe nas mãos
// ---------------------------------------------------------------------------------------
/**
 * Posição (local ao antebraço, metros) do centro do punho: meio voxel além de userData.mao.
 * @param {THREE.Object3D} antebraco
 * @returns {THREE.Vector3}
 */
export function centroDoPunho(antebraco) {
  const m = antebraco.userData.mao || [0, 0, 0];
  return new THREE.Vector3(m[0] + 0.5 * S, m[1] + 0.5 * S, m[2] + 0.5 * S);
}

/**
 * Rotação fixa da malha da arma dentro do osso ArmaD/ArmaE (eixos do encaixe do arquétipo).
 * @param {Arquetipo} a
 * @param {'direita' | 'esquerda'} lado
 * @returns {THREE.Quaternion}
 */
export function quaternionEncaixe(a, lado) {
  const e = encaixeDoLado(a, lado);
  const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(...e.x), new THREE.Vector3(...e.y), new THREE.Vector3(...e.z));
  return new THREE.Quaternion().setFromRotationMatrix(m);
}

/**
 * Prende as armas da configuração nos antebraços (sem refazer os clipes). Tira as armas anteriores.
 * Use antes de criarClipes (é o que a montagem do personagem deve fazer).
 * @param {THREE.Object3D} grupo raiz do personagem
 * @param {object} cfg configuração com armaD/armaE…
 * @param {{ assar?: number, avisos?: string[] }} [opcoes]
 * @returns {{ D: THREE.Mesh | null, E: THREE.Mesh | null }} malhas presas
 */
export function prenderArmas(grupo, cfg, { assar = 0, avisos } = {}) {
  const c = normalizarArmas(cfg, avisos);
  const maos = armasDasMaos(c, avisos);
  const out = { D: null, E: null };
  for (const L of ['D', 'E']) {
    const velho = grupo.getObjectByName('Arma' + L);
    if (velho) { velho.parent.remove(velho); velho.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); }
    const it = maos[L];
    const ante = grupo.getObjectByName('Antebraco' + L);
    if (!it || !ante) continue;
    const lado = L === 'D' ? 'direita' : 'esquerda';
    const { malha } = criarArma(it.def.id, { cor1: c['corArma' + L + '1'], cor2: c['corArma' + L + '2'], assar });
    const pulso = new THREE.Group(); pulso.name = 'Arma' + L;
    pulso.position.copy(centroDoPunho(ante));
    malha.quaternion.copy(quaternionEncaixe(it.arquetipo, lado));
    malha.userData.lado = lado;
    pulso.add(malha); ante.add(pulso);
    out[L] = malha;
  }
  return out;
}

/**
 * Prende as armas num personagem já criado e refaz os clipes (com as animações de arma).
 * Devolve o mesmo personagem, com `armas` ({ D, E }: malhas) e config atualizada.
 * @template {{ grupo: THREE.Object3D, medidas: object, config: object, clipes: Record<string, THREE.AnimationClip> }} P
 * @param {P} personagem
 * @param {object} [cfg] campos de arma (padrão: os da própria configuração do personagem)
 * @param {{ assar?: number, avisos?: string[] }} [opcoes]
 * @returns {P & { armas: { D: THREE.Mesh | null, E: THREE.Mesh | null } }}
 */
export function equiparArmas(personagem, cfg = personagem.config, opcoes = {}) {
  const c = normalizarArmas({ ...personagem.config, ...cfg }, opcoes.avisos);
  const armas = prenderArmas(personagem.grupo, c, opcoes);
  Object.assign(personagem.config, c);
  personagem.clipes = criarClipes(personagem.grupo, personagem.medidas, personagem.config);
  return Object.assign(personagem, { armas });
}
