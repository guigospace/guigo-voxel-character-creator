/** @typedef {import('guigo-voxel-rig').Archetype} Archetype */
/** @typedef {import('guigo-voxel-rig').WeaponDefinition} WeaponDefinition */
/** @typedef {import('guigo-voxel-rig').WeaponBuildOptions} WeaponBuildOptions */
/** @typedef {[number, number, number]} Vec3 */
/**
 * Posição (local ao antebraço, metros) do centro do punho: meio voxel além de userData.hand.
 * É a posição dos encaixes 'maoD' e 'maoE'.
 * @param {THREE.Object3D} forearm
 * @returns {THREE.Vector3}
 */
export function fistCenter(forearm: THREE.Object3D): THREE.Vector3;
/**
 * Completa os campos de arma de uma configuração e aplica o fallback: arma personalizada não
 * registrada → a arma básica do mesmo arquétipo (o arquétipo vai salvo em rightArchetype / leftArchetype), com aviso.
 * O arquétipo salvo é atualizado a partir da arma registrada. Não altera a entrada.
 * @param {object} cfg configuração (pode ser antiga, sem campos de arma)
 * @param {string[]} [warnings] se dado, recebe os avisos (senão eles vão para console.warn)
 * @returns {object} cópia de cfg com rightWeapon, leftWeapon, rightArchetype, leftArchetype, rightWeaponColor1/2, leftWeaponColor1/2
 */
export function normalizeWeapons(cfg?: object, warnings?: string[]): object;
/**
 * Decide o que vai em cada mão: { D: { def, archetype } | null, E: … }. Arma de duas mãos vai na
 * direita e a outra arma é ignorada; o arco vai na esquerda e também ocupa a direita (que puxa a corda). Uma arma posta na mão errada (ex.: escudo em
 * rightWeapon) passa para a mão permitida se ela estiver livre; senão é ignorada, com aviso.
 * @param {object} cfg
 * @param {string[]} [warnings]
 * @returns {{ D: { def: WeaponDefinition, archetype: Archetype } | null, E: { def: WeaponDefinition, archetype: Archetype } | null }}
 */
export function weaponsInHands(cfg: object, warnings?: string[]): {
    D: {
        def: WeaponDefinition;
        archetype: Archetype;
    } | null;
    E: {
        def: WeaponDefinition;
        archetype: Archetype;
    } | null;
};
/**
 * Prende as armas da configuração nos encaixes das mãos ('maoD' / 'maoE', sem refazer os clipes). Tira as armas
 * anteriores das mãos (o que estiver em 'costas' ou 'cintura' fica). Use antes de createClips (é o que a montagem do
 * personagem faz).
 * @param {THREE.Object3D} group raiz do personagem
 * @param {object} cfg configuração com rightWeapon/leftWeapon…
 * @param {{ bake?: number, warnings?: string[] }} [options]
 * @returns {{ D: THREE.Mesh | null, E: THREE.Mesh | null }} malhas presas
 */
export function attachWeapons(group: THREE.Object3D, cfg: object, { bake, warnings }?: {
    bake?: number;
    warnings?: string[];
}): {
    D: THREE.Mesh | null;
    E: THREE.Mesh | null;
};
/**
 * Prende as armas num personagem já criado e refaz os clipes (com as animações de arma).
 * Devolve o mesmo personagem, com `armas` ({ D, E }: malhas) e config atualizada.
 * @template {{ group: THREE.Object3D, measurements: object, config: object, clips: Record<string, THREE.AnimationClip> }} P
 * @param {P} character
 * @param {object} [cfg] campos de arma (padrão: os da própria configuração do personagem)
 * @param {{ bake?: number, warnings?: string[], mixer?: THREE.AnimationMixer }} [options] mixer: num personagem de
 *   createCharacter (que usa character.setPart('weapons', …)), troca as ações dos clipes que mudaram mantendo o tempo
 * @returns {P & { weapons: { D: THREE.Mesh | null, E: THREE.Mesh | null } }}
 */
export function equipWeapons<P extends {
    group: THREE.Object3D;
    measurements: object;
    config: object;
    clips: Record<string, THREE.AnimationClip>;
}>(character: P, cfg?: object, options?: {
    bake?: number;
    warnings?: string[];
    mixer?: THREE.AnimationMixer;
}): P & {
    weapons: {
        D: THREE.Mesh | null;
        E: THREE.Mesh | null;
    };
};
/**
 * Encaixes nomeados do humanoide. As mãos levam as armas da configuração (rightWeapon / leftWeapon); 'costas' e
 * 'cintura' ainda não têm armas guardadas (servem a `mountWeapons` e ao jogo).
 * @type {readonly import('guigo-voxel-rig').SocketDefinition[]}
 */
export const HUMANOID_SOCKETS: readonly import("guigo-voxel-rig").SocketDefinition[];
export namespace HAND_SOCKETS {
    let D: string;
    let E: string;
}
export namespace WEAPON_KEYS {
    export namespace D_1 {
        let weapon: string;
        let archetype: string;
        let color1: string;
        let color2: string;
    }
    export { D_1 as D };
    export namespace E_1 {
        let weapon_1: string;
        export { weapon_1 as weapon };
        let archetype_1: string;
        export { archetype_1 as archetype };
        let color1_1: string;
        export { color1_1 as color1 };
        let color2_1: string;
        export { color2_1 as color2 };
    }
    export { E_1 as E };
}
export namespace WEAPON_DEFAULTS {
    let rightWeapon: string;
    let leftWeapon: string;
    let rightArchetype: string;
    let leftArchetype: string;
    let rightWeaponColor1: string;
    let rightWeaponColor2: string;
    let leftWeaponColor1: string;
    let leftWeaponColor2: string;
}
export type Archetype = import("guigo-voxel-rig").Archetype;
export type WeaponDefinition = import("guigo-voxel-rig").WeaponDefinition;
export type WeaponBuildOptions = import("guigo-voxel-rig").WeaponBuildOptions;
export type Vec3 = [number, number, number];
import * as THREE from 'three';
export { registerWeapon, validateWeapon, listWeapons, weaponDefinition, weaponDefinitions, basicWeapon, createWeapon, weaponPoints, mountQuaternion, mountWeapons } from "guigo-voxel-rig/weapons";
