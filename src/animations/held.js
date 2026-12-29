// animations/held.js — o que está nas mãos, para os clipes que não são de arma (movimento, gestos, trabalho).
// A fábrica das armas (weapons.js) guarda aqui, por contexto, a pose de segurar e o amostrador que põe a mão secundária
// na pegada. Fica num módulo à parte para base.js poder lê-lo sem importar weapons.js (que importa base.js).

/** @type {WeakMap<object, () => any>} contexto → função que calcula (uma vez) a pose */
export const HELD = new WeakMap();
/**
 * Mãos armadas deste personagem, para os clipes que não são de arma (gestos, trabalho, movimento) respeitarem o que
 * está nas mãos. null sem arma. Vale dentro de um clipe adiado (`Nome: () => clip`): roda depois de todas as fábricas.
 *  - hold: { D?, E? } → ângulos (graus) de Braco, Antebraco e Arma daquele lado na pose de segurar (só os lados armados)
 *  - holdBody: ângulos somados ao corpo na pose de segurar; both: arma de duas mãos; remade: weapons.js refaz com ela os clipes de ação; bow: arco; gun: arma de fogo; short: braço curto
 *  - hands: { D?, E? } → id do arquétipo; solve(lado, alvo) → ângulos do braço armado para um alvo { hand, tip, edge }
 *  - sample(nome, dur, (t) => ({ t, x, y, z, p, sec }), loop): monta o clipe amostrado, com a mão secundária na pegada
 *    (`sec`: 0 = solta, 1 = na arma), as trilhas do arco e os ossos Arma*
 */
export const heldArms = (ctx) => HELD.get(ctx)?.() ?? null;
