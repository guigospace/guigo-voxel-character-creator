/**
 * Fábrica das animações de ação (Jump, Roll, Hit, Death, Interact, Sit). Exportada para as armas de duas mãos
 * (animations/weapons.js), que refazem esses clipes com as duas mãos na arma. O resultado fica guardado por contexto
 * (createClips passa o mesmo ctx a todas as fábricas). Cada clipe é uma função que o cria (uma vez só) ao ser chamada.
 * @type {import('./base.js').ClipFactory}
 */
export const actionClips: import("./base.js").ClipFactory;
