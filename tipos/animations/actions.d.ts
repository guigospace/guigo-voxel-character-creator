/**
 * Fábrica das animações de ação (Jump, Roll, DodgeLeft, DodgeRight, Hit, Death, PickUp, Sit, SitChair, Prone, ProneWalk). Exportada para as armas de duas mãos
 * (animations/weapons.js), que refazem esses clipes com as duas mãos na arma. O resultado fica guardado por contexto
 * (createClips passa o mesmo ctx a todas as fábricas). Cada clipe é uma função que o cria (uma vez só) ao ser chamada.
 * @type {import('./base.js').ClipFactory}
 */
export const actionClips: import("./base.js").ClipFactory;
export function proneClip(ctx: any, final: any, walk?: boolean, wrist?: any): THREE.AnimationClip;
import * as THREE from 'three';
