/**
 * Registra uma fábrica de clipes, chamada a cada personagem criado.
 * @param {(ctx: object) => Record<string, THREE.AnimationClip>} fabrica
 */
export function registrarClipes(fabrica: (ctx: object) => Record<string, THREE.AnimationClip>): void;
/**
 * Cria todos os clipes registrados para um personagem.
 * @param {THREE.Object3D} raiz grupo do personagem (para saber quais ossos existem)
 * @param {object} m medidas do corpo
 * @param {object} [cfg] configuração (ex.: para variar o Attack conforme a arma)
 */
export function criarClipes(raiz: THREE.Object3D, m: object, cfg?: object): {};
import * as THREE from 'three';
