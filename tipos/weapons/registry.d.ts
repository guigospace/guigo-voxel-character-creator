/**
 * Pontos da arma (padrão do arquétipo + os da definição), em voxels.
 * @param {WeaponDefinition} def
 * @returns {Record<string, Vec3>}
 */
export function weaponPoints(def: WeaponDefinition): Record<string, Vec3>;
/**
 * Confere se uma definição segue o arquétipo. Devolve a lista de erros (vazia = válida).
 * Erros: arquétipo inexistente, construir ausente ou sem voxels, voxels fora do envelope,
 * nenhum voxel na pegada (e na pegada secundária das armas de duas mãos), pontos fora do envelope.
 * @param {WeaponDefinition} def
 * @returns {string[]}
 */
export function validateWeapon(def: WeaponDefinition): string[];
/**
 * Valida e registra uma arma; ela passa a aparecer em listWeapons() (e nas opções do criador).
 * Uma arma com o mesmo id substitui a anterior. Lança um erro com a lista de problemas se for inválida.
 * @param {WeaponDefinition} def
 * @returns {WeaponDefinition}
 */
export function registerWeapon(def: WeaponDefinition): WeaponDefinition;
/**
 * Armas registradas (todas ou de um arquétipo), na ordem de registro.
 * @param {string} [archetypeId]
 * @returns {Array<{ id: string, name: string, archetype: string, hands: string }>}
 */
export function listWeapons(archetypeId?: string): Array<{
    id: string;
    name: string;
    archetype: string;
    hands: string;
}>;
/**
 * Definição registrada (ou undefined).
 * @param {string} id
 * @returns {WeaponDefinition | undefined}
 */
export function weaponDefinition(id: string): WeaponDefinition | undefined;
/**
 * Cria a malha de uma arma registrada, sozinha (para mostrar no chão, "pegar item", ou prender numa mão).
 * A malha está no sistema de encaixe (origem no centro da pegada, 1 voxel = 2,5 cm).
 * @param {string} id
 * @param {WeaponBuildOptions} [options]
 * @returns {{ mesh: THREE.Mesh, points: Record<string, THREE.Vector3> }} pontos em metros, locais à malha
 */
export function createWeapon(id: string, options?: WeaponBuildOptions): {
    mesh: THREE.Mesh;
    points: Record<string, THREE.Vector3>;
};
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
 * Posição (local ao antebraço, metros) do centro do punho: meio voxel além de userData.hand.
 * @param {THREE.Object3D} forearm
 * @returns {THREE.Vector3}
 */
export function fistCenter(forearm: THREE.Object3D): THREE.Vector3;
/**
 * Rotação fixa da malha da arma dentro do osso ArmaD/ArmaE (eixos do encaixe do arquétipo).
 * @param {Archetype} a
 * @param {'right' | 'left'} side
 * @returns {THREE.Quaternion}
 */
export function mountQuaternion(a: Archetype, side: "right" | "left"): THREE.Quaternion;
/**
 * Prende as armas da configuração nos antebraços (sem refazer os clipes). Tira as armas anteriores.
 * Use antes de criarClipes (é o que a montagem do personagem deve fazer).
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
export namespace WEAPON_KEYS {
    namespace D {
        let weapon: string;
        let archetype: string;
        let color1: string;
        let color2: string;
    }
    namespace E {
        let weapon_1: string;
        export { weapon_1 as weapon };
        let archetype_1: string;
        export { archetype_1 as archetype };
        let color1_1: string;
        export { color1_1 as color1 };
        let color2_1: string;
        export { color2_1 as color2 };
    }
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
export type Archetype = import("./archetypes.js").Archetype;
export type Vec3 = [number, number, number];
export type WeaponBuildOptions = {
    /**
     * metal / lâmina / madeira principal (hex sem #); vazio = cor padrão da arma
     */
    color1?: string;
    /**
     * detalhe / empunhadura
     */
    color2?: string;
    /**
     * para variações determinísticas
     */
    seed?: number;
    /**
     * variação de cor gravada nos vértices (para exportar GLB)
     */
    bake?: number;
};
export type WeaponDefinition = {
    /**
     * ex.: 'espadaFlamejante'
     */
    id: string;
    /**
     * ex.: 'sword2H' (define encaixe, mãos, envelope e animações)
     */
    archetype: string;
    /**
     * texto da interface
     */
    name: string;
    /**
     * voxels no sistema de encaixe
     */
    build: (options: {
        color1: string;
        color2: string;
        seed: number;
    }) => {
        voxels: Voxels;
    };
    /**
     * cores padrão [cor1, cor2]
     */
    colors?: [string, string];
    /**
     * sobrescreve/acrescenta pontos do arquétipo (voxels)
     */
    points?: Record<string, Vec3>;
    /**
     * ex.: userData para efeitos do jogo
     */
    onCreate?: (mesh: THREE.Mesh) => void;
};
import * as THREE from 'three';
import { Voxels } from 'guigo-voxel-engine';
