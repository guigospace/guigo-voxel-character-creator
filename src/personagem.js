// personagem.js — montagem do personagem a partir das partes.
//
//   import { criarPersonagem, RACAS, PADRAO } from 'guigo-voxel-character-creator';
//   const p = criarPersonagem({ ...PADRAO, ...RACAS.elfo.config, cabelo: 'longo' });
//   cena.add(p.grupo);
//   const mixer = new THREE.AnimationMixer(p.grupo);
//   mixer.clipAction(p.clipes.Walk).play();     // Idle, Walk, Run, Attack, Jump, Roll, Hit, Death, Interact, Sit
//   const vida = p.criarVida({ semente: 7 });   // piscar e fala; chame vida.atualizar(dt) a cada quadro
//
// O personagem olha para +Z, mede ~1,2 m (baixa), ~1,5 m (média) ou ~1,7 m (alta) e é montado em ossos:
// Quadril > Tronco > Cabeca / BracoD > AntebracoD / BracoE > AntebracoE, Quadril > PernaD / PernaE,
// e, quando existirem, Capa, AsaD, AsaE e Rabo.

import * as THREE from 'three';
import { S } from './comum.js';
import { normalizar } from './opcoes.js';
import { geometriaCabeca, montarRosto } from './rosto.js';
import { contexto, malhasTronco, parteCapa, partePerna, parteBraco, parteCabeca, partesAsas, parteRabo } from './partes.js';
import { criarClipes } from './animacoes/base.js';
import './animacoes/acoes.js';   // registra Jump, Roll, Hit, Death, Interact e Sit
import { prenderArmas } from './armas/index.js';   // registra as armas básicas e as animações de arma
import { criarVida } from './vida.js';

/** Cria um osso (THREE.Group) com posição em voxels e o pendura no pai. */
function osso(nome, pai, x, y, z) {
  const g = new THREE.Group(); g.name = nome; g.position.set(x * S, y * S, z * S); pai.add(g); return g;
}
/** Cria o osso descrito por uma parte, com suas malhas e filhos (recursivo). */
function montarParte(desc, pai) {
  if (!desc) return null;
  const g = osso(desc.nome, pai, ...desc.pos);
  for (const me of desc.malhas) g.add(me);
  if (desc.mao) g.userData.mao = desc.mao.map((v) => v * S);
  for (const f of desc.filhos || []) montarParte(f, g);
  return g;
}

/**
 * @typedef {object} Personagem
 * @property {THREE.Group} grupo raiz do personagem (adicione à cena)
 * @property {Record<string, THREE.AnimationClip>} clipes Idle, Walk, Run, Attack (e os registrados por outros módulos)
 * @property {object} config configuração normalizada usada
 * @property {object} medidas medidas do corpo em voxels
 * @property {number} alturaMetros altura total aproximada
 * @property {(nome: string) => void} mudarExpressao troca só o rosto (rápido)
 * @property {(opcoes?: { semente?: number, preaquecer?: boolean, piscarAuto?: boolean }) => import('./vida.js').Vida} criarVida
 *   liga piscar automático e fala ao rosto (uma vez por personagem; chamar de novo devolve a mesma)
 */

/**
 * Cria um personagem voxel a partir de uma configuração (JSON). Configurações antigas são normalizadas.
 * @param {object} [cfgEntrada]
 * @param {{ assar?: number }} [opcoes] assar: grava a variação de cor nos vértices (use para exportar GLB)
 * @returns {Personagem}
 */
export function criarPersonagem(cfgEntrada = {}, { assar = 0 } = {}) {
  const cfg = normalizar(cfgEntrada);
  const ctx = contexto(cfg, { assar });
  const { m, tL } = ctx;

  const raiz = new THREE.Group(); raiz.name = cfg.nome || 'Personagem';
  const quadril = osso('Quadril', raiz, 0, m.perna, 0);
  const tronco = osso('Tronco', quadril, 0, 0, 0);

  // a ordem abaixo é a mesma da versão original (os testes de instantâneo dependem dela)
  for (const me of malhasTronco(ctx)) tronco.add(me);
  montarParte(parteCapa(ctx), tronco);
  for (const s of [-1, 1]) montarParte(partePerna(ctx, s), quadril);
  for (const s of [-1, 1]) montarParte(parteBraco(ctx, s), tronco);
  const cabeca = montarParte(parteCabeca(ctx), tronco);
  for (const a of partesAsas(ctx)) montarParte(a, tronco);
  montarParte(parteRabo(ctx), quadril);

  prenderArmas(raiz, cfg, { assar });            // ossos ArmaD/ArmaE (precisam existir antes dos clipes)
  const clipes = criarClipes(raiz, m, cfg);
  const mc = cabeca.getObjectByName('Rosto');
  // troca só o rosto (rápido) — use no jogo para emoções e diálogos
  /** @type {import('./vida.js').Vida | null} */ let vida = null;
  const mudarExpressao = (nome) => {
    cfg.expressao = nome;
    if (vida) { vida.mudarExpressao(nome); return; }
    const g = geometriaCabeca(montarRosto(cfg), ctx.pele, assar);
    mc.geometry.dispose(); mc.geometry = g;
  };
  // criada só quando pedida: NPCs distantes não pagam pelas 12 geometrias do rosto
  const ligarVida = (opcoes = {}) => (vida ??= criarVida(mc, cfg, { pele: ctx.pele, assar, ...opcoes }));
  return { grupo: raiz, clipes, config: cfg, medidas: m, alturaMetros: (m.perna + tL + 2 + 16) * S, mudarExpressao, criarVida: ligarVida };
}
